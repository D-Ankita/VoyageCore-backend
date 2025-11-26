import { User, IUser } from '../models/User';
import { Preference } from '../models/Preference';
import { RegisterUserDto, LoginUserDto, UpdatePreferencesDto } from '../types/dto';
import jwt from 'jsonwebtoken';
import { config } from '../config';
import { logger } from '../utils/logger';
import mongoose from 'mongoose';

export interface AuthResult {
  user: IUser;
  token: string;
}

export class UserService {
  /**
   * Register a new user
   */
  async register(userData: RegisterUserDto): Promise<AuthResult> {
    try {
      // Check if user already exists
      const existingUser = await User.findOne({ email: userData.email.toLowerCase() });
      if (existingUser) {
        throw new Error('User with this email already exists');
      }

      // Create user
      const user = new User({
        email: userData.email.toLowerCase(),
        password: userData.password,
        firstName: userData.firstName,
        lastName: userData.lastName,
      });

      const savedUser = await user.save();

      // Create default preferences
      await Preference.create({
        userId: savedUser._id,
        food: [],
        nature: false,
        nightlife: false,
        culture: false,
        adventure: false,
        relaxation: false,
        budget: 0,
      });

      // Generate JWT token
      const token = this.generateToken(savedUser._id.toString());

      logger.info(`User registered: ${savedUser.email}`);
      return { user: savedUser, token };
    } catch (error) {
      logger.error('Error registering user:', error);
      throw error;
    }
  }

  /**
   * Login user
   */
  async login(loginData: LoginUserDto): Promise<AuthResult> {
    try {
      const user = await User.findOne({ email: loginData.email.toLowerCase() });
      if (!user) {
        throw new Error('Invalid email or password');
      }

      const isPasswordValid = await user.comparePassword(loginData.password);
      if (!isPasswordValid) {
        throw new Error('Invalid email or password');
      }

      // Generate JWT token
      const token = this.generateToken(user._id.toString());

      logger.info(`User logged in: ${user.email}`);
      return { user, token };
    } catch (error) {
      logger.error('Error logging in user:', error);
      throw error;
    }
  }

  /**
   * Get user by ID
   */
  async getUserById(userId: string): Promise<IUser | null> {
    try {
      const user = await User.findById(new mongoose.Types.ObjectId(userId));
      return user;
    } catch (error) {
      logger.error('Error fetching user:', error);
      throw error;
    }
  }

  /**
   * Get user preferences
   */
  async getUserPreferences(userId: string) {
    try {
      const preferences = await Preference.findOne({
        userId: new mongoose.Types.ObjectId(userId),
      });

      return preferences;
    } catch (error) {
      logger.error('Error fetching user preferences:', error);
      throw error;
    }
  }

  /**
   * Update user preferences
   */
  async updatePreferences(userId: string, preferencesData: UpdatePreferencesDto) {
    try {
      const preferences = await Preference.findOneAndUpdate(
        { userId: new mongoose.Types.ObjectId(userId) },
        preferencesData,
        { new: true, upsert: true, runValidators: true }
      );

      // Also update user preferences if they exist
      await User.findByIdAndUpdate(userId, {
        preferences: preferencesData,
      });

      return preferences;
    } catch (error) {
      logger.error('Error updating preferences:', error);
      throw error;
    }
  }

  /**
   * Generate JWT token
   */
  private generateToken(userId: string): string {
    return jwt.sign({ userId }, config.jwt.secret, {
      expiresIn: config.jwt.expiresIn,
    });
  }
}

