import { Trip, ITrip } from '../models/Trip';
import { CreateTripDto, UpdateTripDto } from '../types/dto';
import { addTripPlanningJob } from '../queues/tripPlanningQueue';
import { logger } from '../utils/logger';
import mongoose from 'mongoose';

export class TripService {
  /**
   * Create a new trip and queue it for planning
   */
  async createTrip(userId: string, tripData: CreateTripDto): Promise<ITrip> {
    try {
      const trip = new Trip({
        userId: new mongoose.Types.ObjectId(userId),
        destination: tripData.destination,
        startDate: new Date(tripData.startDate),
        endDate: new Date(tripData.endDate),
        budget: tripData.budget,
        preferences: tripData.preferences,
        passengers: tripData.passengers || 1,
        status: {
          status: 'pending',
          progress: 0,
          message: 'Trip created, waiting for planning...',
        },
      });

      const savedTrip = await trip.save();

      // Queue the trip for planning
      await addTripPlanningJob({
        tripId: savedTrip._id.toString(),
        origin: 'Unknown', // Could be extracted from user profile or request
        destination: tripData.destination,
        startDate: tripData.startDate,
        endDate: tripData.endDate,
        budget: tripData.budget,
        preferences: tripData.preferences,
        passengers: tripData.passengers || 1,
      });

      logger.info(`Trip created and queued: ${savedTrip._id}`);
      return savedTrip;
    } catch (error) {
      logger.error('Error creating trip:', error);
      throw error;
    }
  }

  /**
   * Get trip by ID
   */
  async getTripById(tripId: string, userId: string): Promise<ITrip | null> {
    try {
      const trip = await Trip.findOne({
        _id: new mongoose.Types.ObjectId(tripId),
        userId: new mongoose.Types.ObjectId(userId),
      }).populate('userId', 'email firstName lastName');

      return trip;
    } catch (error) {
      logger.error('Error fetching trip:', error);
      throw error;
    }
  }

  /**
   * Get all trips for a user with pagination, filtering, and sorting
   */
  async getUserTrips(
    userId: string,
    options: {
      page?: number;
      limit?: number;
      sort?: string; // e.g., "createdAt", "-createdAt", "budget", "-budget"
      status?: 'pending' | 'processing' | 'completed' | 'failed';
      destination?: string;
      minBudget?: number;
      maxBudget?: number;
    } = {}
  ): Promise<{
    trips: ITrip[];
    total: number;
    page: number;
    limit: number;
    totalPages: number;
    hasNext: boolean;
    hasPrev: boolean;
  }> {
    try {
      const page = options.page || 1;
      const limit = Math.min(options.limit || 10, 100); // Max 100 per page
      const skip = (page - 1) * limit;

      // Build query
      const query: any = { userId: new mongoose.Types.ObjectId(userId) };

      if (options.status) {
        query['status.status'] = options.status;
      }

      if (options.destination) {
        query.destination = { $regex: options.destination, $options: 'i' };
      }

      if (options.minBudget !== undefined || options.maxBudget !== undefined) {
        query.budget = {};
        if (options.minBudget !== undefined) {
          query.budget.$gte = options.minBudget;
        }
        if (options.maxBudget !== undefined) {
          query.budget.$lte = options.maxBudget;
        }
      }

      // Build sort object
      let sortObj: any = { createdAt: -1 }; // Default sort
      if (options.sort) {
        const sortField = options.sort.startsWith('-') ? options.sort.substring(1) : options.sort;
        const sortOrder = options.sort.startsWith('-') ? -1 : 1;
        sortObj = { [sortField]: sortOrder };
      }

      const [trips, total] = await Promise.all([
        Trip.find(query)
          .sort(sortObj)
          .skip(skip)
          .limit(limit)
          .populate('userId', 'email firstName lastName'),
        Trip.countDocuments(query),
      ]);

      const totalPages = Math.ceil(total / limit);

      return {
        trips,
        total,
        page,
        limit,
        totalPages,
        hasNext: page < totalPages,
        hasPrev: page > 1,
      };
    } catch (error) {
      logger.error('Error fetching user trips:', error);
      throw error;
    }
  }

  /**
   * Update trip
   */
  async updateTrip(tripId: string, userId: string, updateData: UpdateTripDto): Promise<ITrip | null> {
    try {
      const trip = await Trip.findOneAndUpdate(
        {
          _id: new mongoose.Types.ObjectId(tripId),
          userId: new mongoose.Types.ObjectId(userId),
        },
        {
          ...updateData,
          ...(updateData.startDate && { startDate: new Date(updateData.startDate) }),
          ...(updateData.endDate && { endDate: new Date(updateData.endDate) }),
        },
        { new: true, runValidators: true }
      );

      return trip;
    } catch (error) {
      logger.error('Error updating trip:', error);
      throw error;
    }
  }

  /**
   * Delete trip
   */
  async deleteTrip(tripId: string, userId: string): Promise<boolean> {
    try {
      const result = await Trip.deleteOne({
        _id: new mongoose.Types.ObjectId(tripId),
        userId: new mongoose.Types.ObjectId(userId),
      });

      return result.deletedCount > 0;
    } catch (error) {
      logger.error('Error deleting trip:', error);
      throw error;
    }
  }

  /**
   * Re-optimize an existing trip
   */
  async optimizeTrip(tripId: string, userId: string): Promise<ITrip | null> {
    try {
      const trip = await Trip.findOne({
        _id: new mongoose.Types.ObjectId(tripId),
        userId: new mongoose.Types.ObjectId(userId),
      });

      if (!trip) {
        return null;
      }

      // Reset status and queue for re-planning
      trip.status = {
        status: 'pending',
        progress: 0,
        message: 'Re-optimizing trip...',
      };
      await trip.save();

      await addTripPlanningJob({
        tripId: trip._id.toString(),
        origin: 'Unknown',
        destination: trip.destination,
        startDate: trip.startDate.toISOString().split('T')[0],
        endDate: trip.endDate.toISOString().split('T')[0],
        budget: trip.budget,
        preferences: trip.preferences,
        passengers: trip.passengers || 1,
      });

      return trip;
    } catch (error) {
      logger.error('Error optimizing trip:', error);
      throw error;
    }
  }
}

