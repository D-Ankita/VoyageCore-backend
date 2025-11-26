import { Request, Response, NextFunction } from 'express';
import { UserService } from '../services/UserService';
import { RegisterUserDto, LoginUserDto, UpdatePreferencesDto } from '../types/dto';
import { ApiResponse } from '../types';
import { AppError } from '../middleware/errorHandler';
import { AuthRequest } from '../middleware/auth';

const userService = new UserService();

export class UserController {
  /**
   * Register a new user
   * POST /user/register
   */
  async register(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const userData: RegisterUserDto = req.body;
      const result = await userService.register(userData);

      const response: ApiResponse<typeof result> = {
        success: true,
        data: result,
        message: 'User registered successfully',
      };

      res.status(201).json(response);
    } catch (error) {
      next(error);
    }
  }

  /**
   * Login user
   * POST /user/login
   */
  async login(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const loginData: LoginUserDto = req.body;
      const result = await userService.login(loginData);

      const response: ApiResponse<typeof result> = {
        success: true,
        data: result,
        message: 'Login successful',
      };

      res.json(response);
    } catch (error) {
      next(error);
    }
  }

  /**
   * Get user preferences
   * GET /user/:id/preferences
   */
  async getPreferences(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      if (!req.userId) {
        throw new AppError('User not authenticated', 401);
      }

      const { id } = req.params;
      if (id !== req.userId) {
        throw new AppError('Unauthorized', 403);
      }

      const preferences = await userService.getUserPreferences(id);

      const response: ApiResponse<typeof preferences> = {
        success: true,
        data: preferences,
      };

      res.json(response);
    } catch (error) {
      next(error);
    }
  }

  /**
   * Update user preferences
   * PUT /user/:id/preferences
   */
  async updatePreferences(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      if (!req.userId) {
        throw new AppError('User not authenticated', 401);
      }

      const { id } = req.params;
      if (id !== req.userId) {
        throw new AppError('Unauthorized', 403);
      }

      const preferencesData: UpdatePreferencesDto = req.body;
      const preferences = await userService.updatePreferences(id, preferencesData);

      const response: ApiResponse<typeof preferences> = {
        success: true,
        data: preferences,
        message: 'Preferences updated successfully',
      };

      res.json(response);
    } catch (error) {
      next(error);
    }
  }
}

