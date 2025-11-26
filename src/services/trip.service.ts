import { Trip } from '../models';
import { NotFoundError, AuthorizationError } from '../utils/errors';
import { queueManager } from '../queues/queue-manager';
import logger from '../utils/logger';
import { v4 as uuidv4 } from 'uuid';
import { weatherProvider, googleMapsProvider } from '../providers';
import { optimizerAgent } from '../agents';

export class TripService {
  async createTrip(
    userId: string,
    data: {
      destination: string;
      startDate: Date;
      endDate: Date;
      budget: { amount: number; currency: string };
      travelers: number;
      preferences?: Record<string, unknown>;
      constraints?: Record<string, unknown>;
    }
  ): Promise<{ tripId: string; jobId: string }> {
    // Create trip with initial data
    const trip = await Trip.create({
      userId,
      destination: data.destination,
      startDate: data.startDate,
      endDate: data.endDate,
      budget: data.budget,
      travelers: data.travelers,
      preferences: data.preferences || {},
      constraints: data.constraints,
      itinerary: {
        days: [],
        generatedAt: new Date(),
        version: 1,
      },
      status: 'planning',
      notes: [],
      costTracking: {
        planned: data.budget.amount,
        actual: 0,
        currency: data.budget.currency,
        expenses: [],
      },
    });

    logger.info('Trip created', { tripId: trip._id, userId });

    // Queue trip generation job
    const job = await queueManager.tripGenerationQueue.add('generate-trip', {
      userId,
      tripId: trip._id.toString(),
      destination: data.destination,
      startDate: data.startDate,
      endDate: data.endDate,
      budget: data.budget,
      travelers: data.travelers,
      preferences: data.preferences || {},
      constraints: data.constraints,
    });

    return {
      tripId: trip._id.toString(),
      jobId: job.id || '',
    };
  }

  async getTrip(userId: string, tripId: string): Promise<unknown> {
    const trip = await Trip.findById(tripId);
    if (!trip) {
      throw new NotFoundError('Trip not found');
    }

    if (trip.userId !== userId) {
      throw new AuthorizationError('You do not have access to this trip');
    }

    return trip;
  }

  async getUserTrips(userId: string): Promise<unknown[]> {
    const trips = await Trip.find({ userId }).sort({ createdAt: -1 });
    return trips;
  }

  async updateTrip(
    userId: string,
    tripId: string,
    updates: {
      startDate?: Date;
      endDate?: Date;
      budget?: { amount: number; currency: string };
      preferences?: Record<string, unknown>;
    }
  ): Promise<void> {
    const trip = await Trip.findById(tripId);
    if (!trip) {
      throw new NotFoundError('Trip not found');
    }

    if (trip.userId !== userId) {
      throw new AuthorizationError('You do not have access to this trip');
    }

    if (updates.startDate) trip.startDate = updates.startDate;
    if (updates.endDate) trip.endDate = updates.endDate;
    if (updates.budget) trip.budget = updates.budget;
    if (updates.preferences) trip.preferences = { ...trip.preferences, ...updates.preferences };

    await trip.save();
    logger.info('Trip updated', { tripId, userId });
  }

  async optimizeTrip(userId: string, tripId: string): Promise<{ jobId: string }> {
    const trip = await Trip.findById(tripId);
    if (!trip) {
      throw new NotFoundError('Trip not found');
    }

    if (trip.userId !== userId) {
      throw new AuthorizationError('You do not have access to this trip');
    }

    // Run optimization
    const result = await optimizerAgent.execute({
      userId,
      tripId,
      itinerary: trip.itinerary,
    });

    if (result.success && result.data) {
      const optimizedItinerary = (result.data as { optimizedItinerary: unknown }).optimizedItinerary;
      trip.itinerary = optimizedItinerary as typeof trip.itinerary;
      trip.itinerary.optimizedAt = new Date();
      trip.itinerary.version += 1;
      await trip.save();
    }

    logger.info('Trip optimized', { tripId, userId });

    return { jobId: 'optimization-complete' };
  }

  async addNote(
    userId: string,
    tripId: string,
    note: {
      content: string;
      type: 'general' | 'activity' | 'reminder' | 'warning';
      activityId?: string;
    }
  ): Promise<void> {
    const trip = await Trip.findById(tripId);
    if (!trip) {
      throw new NotFoundError('Trip not found');
    }

    if (trip.userId !== userId) {
      throw new AuthorizationError('You do not have access to this trip');
    }

    trip.notes.push({
      id: uuidv4(),
      content: note.content,
      type: note.type,
      activityId: note.activityId,
      createdAt: new Date(),
    });

    await trip.save();
    logger.info('Note added to trip', { tripId, userId });
  }

  async getLiveWeather(userId: string, tripId: string): Promise<unknown> {
    const trip = await Trip.findById(tripId);
    if (!trip) {
      throw new NotFoundError('Trip not found');
    }

    if (trip.userId !== userId) {
      throw new AuthorizationError('You do not have access to this trip');
    }

    // Get destination coordinates
    const places = await googleMapsProvider.searchPlaces(trip.destination);
    if (places.length === 0) {
      throw new NotFoundError('Destination not found');
    }

    const weather = await weatherProvider.getCurrentWeather(places[0].coordinates);
    const forecast = await weatherProvider.getForecast(places[0].coordinates, 5);

    return {
      current: weather,
      forecast,
    };
  }

  async deleteTrip(userId: string, tripId: string): Promise<void> {
    const trip = await Trip.findById(tripId);
    if (!trip) {
      throw new NotFoundError('Trip not found');
    }

    if (trip.userId !== userId) {
      throw new AuthorizationError('You do not have access to this trip');
    }

    await trip.deleteOne();
    logger.info('Trip deleted', { tripId, userId });
  }
}

export const tripService = new TripService();
export default tripService;

