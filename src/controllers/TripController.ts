import { Request, Response, NextFunction } from 'express';
import { TripService } from '../services/TripService';
import { CreateTripDto, UpdateTripDto } from '../types/dto';
import { ApiResponse } from '../types';
import { AppError } from '../middleware/errorHandler';
import { AuthRequest } from '../middleware/auth';

const tripService = new TripService();

export class TripController {
  /**
   * Create a new trip
   * POST /trip/create
   */
  async createTrip(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      if (!req.userId) {
        throw new AppError('User not authenticated', 401);
      }

      const tripData: CreateTripDto = {
        userId: req.userId,
        ...req.body,
      };

      const trip = await tripService.createTrip(req.userId, tripData);

      const response: ApiResponse<typeof trip> = {
        success: true,
        data: trip,
        message: 'Trip created successfully',
      };

      res.status(201).json(response);
    } catch (error) {
      next(error);
    }
  }

  /**
   * Get trip by ID
   * GET /trip/:id
   */
  async getTrip(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      if (!req.userId) {
        throw new AppError('User not authenticated', 401);
      }

      const { id } = req.params;
      const trip = await tripService.getTripById(id, req.userId);

      if (!trip) {
        throw new AppError('Trip not found', 404);
      }

      const response: ApiResponse<typeof trip> = {
        success: true,
        data: trip,
      };

      res.json(response);
    } catch (error) {
      next(error);
    }
  }

  /**
   * Get all trips for user with pagination, filtering, and sorting
   * GET /trip?page=1&limit=10&sort=-createdAt&status=completed&destination=Paris&minBudget=1000&maxBudget=5000
   */
  async getUserTrips(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      if (!req.userId) {
        throw new AppError('User not authenticated', 401);
      }

      const options = {
        page: req.query.page ? parseInt(req.query.page as string) : undefined,
        limit: req.query.limit ? parseInt(req.query.limit as string) : undefined,
        sort: req.query.sort as string | undefined,
        status: req.query.status as 'pending' | 'processing' | 'completed' | 'failed' | undefined,
        destination: req.query.destination as string | undefined,
        minBudget: req.query.minBudget ? parseFloat(req.query.minBudget as string) : undefined,
        maxBudget: req.query.maxBudget ? parseFloat(req.query.maxBudget as string) : undefined,
      };

      const result = await tripService.getUserTrips(req.userId, options);

      const response: ApiResponse<typeof result> = {
        success: true,
        data: result,
      };

      res.json(response);
    } catch (error) {
      next(error);
    }
  }

  /**
   * Update trip
   * PUT /trip/:id
   */
  async updateTrip(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      if (!req.userId) {
        throw new AppError('User not authenticated', 401);
      }

      const { id } = req.params;
      const updateData: UpdateTripDto = req.body;

      const trip = await tripService.updateTrip(id, req.userId, updateData);

      if (!trip) {
        throw new AppError('Trip not found', 404);
      }

      const response: ApiResponse<typeof trip> = {
        success: true,
        data: trip,
        message: 'Trip updated successfully',
      };

      res.json(response);
    } catch (error) {
      next(error);
    }
  }

  /**
   * Delete trip
   * DELETE /trip/:id
   */
  async deleteTrip(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      if (!req.userId) {
        throw new AppError('User not authenticated', 401);
      }

      const { id } = req.params;
      const deleted = await tripService.deleteTrip(id, req.userId);

      if (!deleted) {
        throw new AppError('Trip not found', 404);
      }

      const response: ApiResponse<null> = {
        success: true,
        message: 'Trip deleted successfully',
      };

      res.json(response);
    } catch (error) {
      next(error);
    }
  }

  /**
   * Optimize trip
   * POST /trip/:id/optimize
   */
  async optimizeTrip(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      if (!req.userId) {
        throw new AppError('User not authenticated', 401);
      }

      const { id } = req.params;
      const trip = await tripService.optimizeTrip(id, req.userId);

      if (!trip) {
        throw new AppError('Trip not found', 404);
      }

      const response: ApiResponse<typeof trip> = {
        success: true,
        data: trip,
        message: 'Trip optimization started',
      };

      res.json(response);
    } catch (error) {
      next(error);
    }
  }
}

