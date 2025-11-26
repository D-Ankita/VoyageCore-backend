import { Response } from 'express';
import { tripService } from '../services';
import { AuthRequest, ApiResponse } from '../types';

export class TripController {
  async createTrip(req: AuthRequest, res: Response): Promise<void> {
    const userId = req.user!.id;
    const tripData = req.body;

    const result = await tripService.createTrip(userId, tripData);

    const response: ApiResponse = {
      success: true,
      data: result,
      message: 'Trip creation started. You will be notified when the itinerary is ready.',
      metadata: {
        timestamp: new Date(),
      },
    };

    res.status(202).json(response);
  }

  async getTrip(req: AuthRequest, res: Response): Promise<void> {
    const userId = req.user!.id;
    const { tripId } = req.params;

    const trip = await tripService.getTrip(userId, tripId);

    const response: ApiResponse = {
      success: true,
      data: trip,
      metadata: {
        timestamp: new Date(),
      },
    };

    res.status(200).json(response);
  }

  async getUserTrips(req: AuthRequest, res: Response): Promise<void> {
    const userId = req.user!.id;

    const trips = await tripService.getUserTrips(userId);

    const response: ApiResponse = {
      success: true,
      data: trips,
      metadata: {
        timestamp: new Date(),
        total: trips.length,
      },
    };

    res.status(200).json(response);
  }

  async updateTrip(req: AuthRequest, res: Response): Promise<void> {
    const userId = req.user!.id;
    const { tripId } = req.params;
    const updates = req.body;

    await tripService.updateTrip(userId, tripId, updates);

    const response: ApiResponse = {
      success: true,
      message: 'Trip updated successfully',
      metadata: {
        timestamp: new Date(),
      },
    };

    res.status(200).json(response);
  }

  async optimizeTrip(req: AuthRequest, res: Response): Promise<void> {
    const userId = req.user!.id;
    const { tripId } = req.params;

    const result = await tripService.optimizeTrip(userId, tripId);

    const response: ApiResponse = {
      success: true,
      data: result,
      message: 'Trip optimization completed',
      metadata: {
        timestamp: new Date(),
      },
    };

    res.status(200).json(response);
  }

  async addNote(req: AuthRequest, res: Response): Promise<void> {
    const userId = req.user!.id;
    const { tripId } = req.params;
    const note = req.body;

    await tripService.addNote(userId, tripId, note);

    const response: ApiResponse = {
      success: true,
      message: 'Note added successfully',
      metadata: {
        timestamp: new Date(),
      },
    };

    res.status(201).json(response);
  }

  async getLiveWeather(req: AuthRequest, res: Response): Promise<void> {
    const userId = req.user!.id;
    const { tripId } = req.params;

    const weather = await tripService.getLiveWeather(userId, tripId);

    const response: ApiResponse = {
      success: true,
      data: weather,
      metadata: {
        timestamp: new Date(),
      },
    };

    res.status(200).json(response);
  }

  async deleteTrip(req: AuthRequest, res: Response): Promise<void> {
    const userId = req.user!.id;
    const { tripId } = req.params;

    await tripService.deleteTrip(userId, tripId);

    const response: ApiResponse = {
      success: true,
      message: 'Trip deleted successfully',
      metadata: {
        timestamp: new Date(),
      },
    };

    res.status(200).json(response);
  }
}

export const tripController = new TripController();
export default tripController;

