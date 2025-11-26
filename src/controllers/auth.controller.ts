import { Request, Response } from 'express';
import { authService } from '../services';
import { ApiResponse } from '../types';

export class AuthController {
  async register(req: Request, res: Response): Promise<void> {
    const { email, password, name, phoneNumber } = req.body;

    const result = await authService.register({
      email,
      password,
      name,
      phoneNumber,
    });

    const response: ApiResponse = {
      success: true,
      data: result,
      message: 'User registered successfully',
      metadata: {
        timestamp: new Date(),
      },
    };

    res.status(201).json(response);
  }

  async login(req: Request, res: Response): Promise<void> {
    const { email, password } = req.body;
    
    // Extract device info from headers if available
    const deviceInfo = {
      deviceId: req.headers['x-device-id'] as string || 'unknown',
      deviceType: req.headers['user-agent'] as string || 'unknown',
      ipAddress: req.ip || 'unknown',
    };

    const result = await authService.login(email, password, deviceInfo);

    const response: ApiResponse = {
      success: true,
      data: result,
      message: 'Login successful',
      metadata: {
        timestamp: new Date(),
      },
    };

    res.status(200).json(response);
  }

  async refreshToken(req: Request, res: Response): Promise<void> {
    const { refreshToken } = req.body;

    const result = await authService.refreshAccessToken(refreshToken);

    const response: ApiResponse = {
      success: true,
      data: result,
      message: 'Token refreshed successfully',
      metadata: {
        timestamp: new Date(),
      },
    };

    res.status(200).json(response);
  }
}

export const authController = new AuthController();
export default authController;

