import { Worker, Job } from 'bullmq';
import { config } from '../config';
import { logger } from '../utils/logger';
import { AgentRunner } from '../agents/AgentRunner';
import { Trip } from '../models/Trip';
import { TripPlanningJobData } from '../queues/tripPlanningQueue';
import mongoose from 'mongoose';

let tripPlanningWorker: Worker<TripPlanningJobData> | null = null;

export const startTripPlanningWorker = (): void => {
  if (tripPlanningWorker) {
    logger.warn('Trip planning worker already started');
    return;
  }

  tripPlanningWorker = new Worker<TripPlanningJobData>(
    config.queue.name,
    async (job: Job<TripPlanningJobData>) => {
      logger.info(`Processing trip planning job: ${job.id} for trip ${job.data.tripId}`);

      try {
        const tripId = new mongoose.Types.ObjectId(job.data.tripId);

        // Update trip status to processing
        await Trip.findByIdAndUpdate(tripId, {
          'status.status': 'processing',
          'status.progress': 10,
          'status.message': 'Starting agent pipeline...',
        });

        // Run agent pipeline
        const agentRunner = new AgentRunner();
        const result = await agentRunner.runPipeline(tripId, {
          origin: job.data.origin,
          destination: job.data.destination,
          startDate: job.data.startDate,
          endDate: job.data.endDate,
          budget: job.data.budget,
          preferences: job.data.preferences,
          passengers: job.data.passengers,
        });

        // Update trip with results
        await Trip.findByIdAndUpdate(tripId, {
          itinerary: result.optimizedItinerary,
          totalCost: result.totalCost,
          status: {
            status: 'completed',
            progress: 100,
            message: 'Trip planning completed successfully',
          },
        });

        logger.info(`Trip planning completed for trip ${job.data.tripId}`);
        return result;
      } catch (error) {
        logger.error(`Trip planning failed for trip ${job.data.tripId}:`, error);

        // Update trip status to failed
        const tripId = new mongoose.Types.ObjectId(job.data.tripId);
        await Trip.findByIdAndUpdate(tripId, {
          'status.status': 'failed',
          'status.message': error instanceof Error ? error.message : 'Unknown error',
        });

        throw error;
      }
    },
    {
      connection: {
        host: config.redis.host,
        port: config.redis.port,
        password: config.redis.password,
      },
      concurrency: 2, // Process 2 jobs concurrently
      limiter: {
        max: 10,
        duration: 60000, // Max 10 jobs per minute
      },
    }
  );

  tripPlanningWorker.on('completed', (job) => {
    logger.info(`Trip planning job ${job.id} completed`);
  });

  tripPlanningWorker.on('failed', (job, error) => {
    logger.error(`Trip planning job ${job?.id} failed:`, error);
  });

  tripPlanningWorker.on('error', (error) => {
    logger.error('Trip planning worker error:', error);
  });

  logger.info('Trip planning worker started');
};

export const stopTripPlanningWorker = async (): Promise<void> => {
  if (tripPlanningWorker) {
    await tripPlanningWorker.close();
    tripPlanningWorker = null;
    logger.info('Trip planning worker stopped');
  }
};

