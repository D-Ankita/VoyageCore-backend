import { User } from '../models';
import { UserPreferences } from '../types';
import { NotFoundError } from '../utils/errors';
import logger from '../utils/logger';

export class UserService {
  async getProfile(userId: string): Promise<{
    id: string;
    email: string;
    name: string;
    phoneNumber?: string;
    preferences: UserPreferences;
    createdAt: Date;
  }> {
    const user = await User.findById(userId);
    if (!user) {
      throw new NotFoundError('User not found');
    }

    return {
      id: user._id.toString(),
      email: user.email,
      name: user.name,
      phoneNumber: user.phoneNumber,
      preferences: user.preferences,
      createdAt: user.createdAt,
    };
  }

  async updateProfile(
    userId: string,
    updates: {
      name?: string;
      phoneNumber?: string;
    }
  ): Promise<void> {
    const user = await User.findById(userId);
    if (!user) {
      throw new NotFoundError('User not found');
    }

    if (updates.name) user.name = updates.name;
    if (updates.phoneNumber !== undefined) user.phoneNumber = updates.phoneNumber;

    await user.save();
    logger.info('User profile updated', { userId });
  }

  async updatePreferences(userId: string, preferences: Partial<UserPreferences>): Promise<void> {
    const user = await User.findById(userId);
    if (!user) {
      throw new NotFoundError('User not found');
    }

    user.preferences = {
      ...user.preferences,
      ...preferences,
    };

    await user.save();
    logger.info('User preferences updated', { userId });
  }

  async getDeviceHistory(userId: string): Promise<unknown[]> {
    const user = await User.findById(userId);
    if (!user) {
      throw new NotFoundError('User not found');
    }

    return user.deviceHistory;
  }

  async deleteAccount(userId: string): Promise<void> {
    const user = await User.findById(userId);
    if (!user) {
      throw new NotFoundError('User not found');
    }

    await user.deleteOne();
    logger.info('User account deleted', { userId });
  }
}

export const userService = new UserService();
export default userService;

