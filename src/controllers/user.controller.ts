import { Response } from 'express';
import { userService } from '../services';
import { AuthRequest, ApiResponse } from '../types';

export class UserController {
  async getProfile(req: AuthRequest, res: Response): Promise<void> {
    const userId = req.user!.id;

    const profile = await userService.getProfile(userId);

    const response: ApiResponse = {
      success: true,
      data: profile,
      metadata: {
        timestamp: new Date(),
      },
    };

    res.status(200).json(response);
  }

  async updateProfile(req: AuthRequest, res: Response): Promise<void> {
    const userId = req.user!.id;
    const { name, phoneNumber } = req.body;

    await userService.updateProfile(userId, { name, phoneNumber });

    const response: ApiResponse = {
      success: true,
      message: 'Profile updated successfully',
      metadata: {
        timestamp: new Date(),
      },
    };

    res.status(200).json(response);
  }

  async updatePreferences(req: AuthRequest, res: Response): Promise<void> {
    const userId = req.user!.id;
    const preferences = req.body;

    await userService.updatePreferences(userId, preferences);

    const response: ApiResponse = {
      success: true,
      message: 'Preferences updated successfully',
      metadata: {
        timestamp: new Date(),
      },
    };

    res.status(200).json(response);
  }

  async getDeviceHistory(req: AuthRequest, res: Response): Promise<void> {
    const userId = req.user!.id;

    const devices = await userService.getDeviceHistory(userId);

    const response: ApiResponse = {
      success: true,
      data: devices,
      metadata: {
        timestamp: new Date(),
      },
    };

    res.status(200).json(response);
  }

  async deleteAccount(req: AuthRequest, res: Response): Promise<void> {
    const userId = req.user!.id;

    await userService.deleteAccount(userId);

    const response: ApiResponse = {
      success: true,
      message: 'Account deleted successfully',
      metadata: {
        timestamp: new Date(),
      },
    };

    res.status(200).json(response);
  }
}

export const userController = new UserController();
export default userController;

