import { Queue } from 'bullmq';
import { config } from '../config';
import { getRedisClient } from '../db/redis';
import { logger } from '../utils/logger';

export interface TripPlanningJobData {
  tripId: string;
  origin: string;
  destination: string;
  startDate: string;
  endDate: string;
  budget: number;
  preferences: {
    food?: string[];
    nature?: boolean;
    nightlife?: boolean;
    culture?: boolean;
    adventure?: boolean;
    relaxation?: boolean;
  };
  passengers?: number;
}

let tripPlanningQueue: Queue<TripPlanningJobData> | null = null;

export const getTripPlanningQueue = (): Queue<TripPlanningJobData> => {
  if (!tripPlanningQueue) {
    const redisClient = getRedisClient();
    
    tripPlanningQueue = new Queue<TripPlanningJobData>(config.queue.name, {
      connection: {
        host: config.redis.host,
        port: config.redis.port,
        password: config.redis.password,
      },
      defaultJobOptions: {
        attempts: 3,
        backoff: {
          type: 'exponential',
          delay: 2000,
        },
        removeOnComplete: {
          age: 3600, // Keep completed jobs for 1 hour
          count: 100, // Keep last 100 completed jobs
        },
        removeOnFail: {
          age: 86400, // Keep failed jobs for 24 hours
        },
      },
    });

    logger.info('Trip planning queue initialized');
  }

  return tripPlanningQueue;
};

export const addTripPlanningJob = async (data: TripPlanningJobData): Promise<string> => {
  const queue = getTripPlanningQueue();
  const job = await queue.add('plan-trip', data, {
    jobId: `trip-${data.tripId}`,
  });

  logger.info(`Added trip planning job: ${job.id} for trip ${data.tripId}`);
  return job.id!;
};

