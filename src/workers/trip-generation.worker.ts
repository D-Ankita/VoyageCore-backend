import { Worker, Job } from 'bullmq';
import { redisClient } from '../config/redis';
import logger from '../utils/logger';
import { TripGenerationJobData } from '../types';
import { Trip } from '../models';
import {
  destinationAnalyzerAgent,
  pricingAgent,
  itineraryGeneratorAgent,
  constraintValidatorAgent,
  optimizerAgent,
  preferencesFilterAgent,
} from '../agents';
import { v4 as uuidv4 } from 'uuid';

const connection = redisClient.getClient();

async function processTripGeneration(job: Job<TripGenerationJobData>): Promise<void> {
  const { userId, tripId, destination, startDate, endDate, budget, travelers, preferences, constraints } = job.data;

  logger.info('Starting trip generation', { tripId, userId, destination });

  try {
    // Update trip status
    await Trip.findByIdAndUpdate(tripId, {
      status: 'planning',
    });

    // Step 1: Analyze destination
    await job.updateProgress(10);
    const destinationAnalysis = await destinationAnalyzerAgent.execute({
      userId,
      tripId,
      destination,
      dateRange: { start: new Date(startDate), end: new Date(endDate) },
      budget,
      travelers,
      preferences,
      constraints,
    });

    logger.info('Destination analysis complete', { tripId });

    // Step 2: Get pricing information
    await job.updateProgress(25);
    const pricingAnalysis = await pricingAgent.execute({
      userId,
      tripId,
      destination,
      dateRange: { start: new Date(startDate), end: new Date(endDate) },
      budget,
      travelers,
      preferences,
      constraints,
    });

    logger.info('Pricing analysis complete', { tripId });

    // Step 3: Generate itinerary
    await job.updateProgress(50);
    const itineraryResult = await itineraryGeneratorAgent.execute({
      userId,
      tripId,
      destination,
      dateRange: { start: new Date(startDate), end: new Date(endDate) },
      budget,
      travelers,
      preferences,
      constraints,
    });

    if (!itineraryResult.success || !itineraryResult.data) {
      throw new Error('Failed to generate itinerary');
    }

    logger.info('Itinerary generation complete', { tripId });

    // Step 4: Validate constraints
    await job.updateProgress(70);
    const validation = await constraintValidatorAgent.execute({
      userId,
      tripId,
      itinerary: (itineraryResult.data as { itinerary: any }).itinerary,
      constraints: {
        mustVisit: constraints?.mustVisit,
        avoid: constraints?.avoid,
        budget,
        accessibility: constraints?.accessibility,
      },
    });

    logger.info('Constraint validation complete', { tripId });

    // Step 5: Optimize itinerary
    await job.updateProgress(85);
    const optimization = await optimizerAgent.execute({
      userId,
      tripId,
      itinerary: (itineraryResult.data as { itinerary: any }).itinerary,
    });

    logger.info('Optimization complete', { tripId });

    // Step 6: Apply personal preferences
    await job.updateProgress(95);
    const personalized = await preferencesFilterAgent.execute({
      userId,
      tripId,
      itinerary: optimization.success && optimization.data
        ? (optimization.data as { optimizedItinerary: any }).optimizedItinerary
        : (itineraryResult.data as { itinerary: any }).itinerary,
      userPreferences: preferences,
    });

    // Step 7: Save final itinerary
    const finalItinerary = personalized.success && personalized.data
      ? (personalized.data as { personalizedItinerary: any }).personalizedItinerary
      : optimization.success && optimization.data
      ? (optimization.data as { optimizedItinerary: any }).optimizedItinerary
      : (itineraryResult.data as { itinerary: any }).itinerary;

    await Trip.findByIdAndUpdate(tripId, {
      itinerary: finalItinerary,
      status: 'confirmed',
      costTracking: {
        planned: budget.amount,
        actual: 0,
        currency: budget.currency,
        expenses: [],
      },
    });

    await job.updateProgress(100);
    logger.info('Trip generation complete', { tripId });
  } catch (error) {
    logger.error('Trip generation failed', { tripId, error });
    
    await Trip.findByIdAndUpdate(tripId, {
      status: 'cancelled',
    });
    
    throw error;
  }
}

export const tripGenerationWorker = new Worker('trip-generation', processTripGeneration, {
  connection,
  concurrency: 2,
  limiter: {
    max: 5,
    duration: 60000, // 5 jobs per minute
  },
});

tripGenerationWorker.on('completed', (job) => {
  logger.info(`Trip generation job ${job.id} completed`);
});

tripGenerationWorker.on('failed', (job, error) => {
  logger.error(`Trip generation job ${job?.id} failed:`, error);
});

export default tripGenerationWorker;

