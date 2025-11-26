import { User } from '../models';
import { generateToken, generateRefreshToken, verifyRefreshToken } from '../middleware/auth';
import { AuthenticationError, ConflictError, ValidationError } from '../utils/errors';
import logger from '../utils/logger';

export class AuthService {
  async register(data: {
    email: string;
    password: string;
    name: string;
    phoneNumber?: string;
  }): Promise<{
    user: {
      id: string;
      email: string;
      name: string;
    };
    accessToken: string;
    refreshToken: string;
  }> {
    // Check if user already exists
    const existingUser = await User.findOne({ email: data.email.toLowerCase() });
    if (existingUser) {
      throw new ConflictError('User with this email already exists');
    }

    // Create user
    const user = await User.create({
      email: data.email.toLowerCase(),
      password: data.password,
      name: data.name,
      phoneNumber: data.phoneNumber,
      preferences: {},
      deviceHistory: [],
    });

    logger.info('User registered successfully', { userId: user._id, email: user.email });

    // Generate tokens
    const tokenPayload = {
      id: user._id.toString(),
      email: user.email,
      name: user.name,
    };

    const accessToken = generateToken(tokenPayload);
    const refreshToken = generateRefreshToken(tokenPayload);

    return {
      user: {
        id: user._id.toString(),
        email: user.email,
        name: user.name,
      },
      accessToken,
      refreshToken,
    };
  }

  async login(
    email: string,
    password: string,
    deviceInfo?: {
      deviceId: string;
      deviceType: string;
      ipAddress: string;
    }
  ): Promise<{
    user: {
      id: string;
      email: string;
      name: string;
    };
    accessToken: string;
    refreshToken: string;
  }> {
    // Find user
    const user = await User.findOne({ email: email.toLowerCase() });
    if (!user) {
      throw new AuthenticationError('Invalid email or password');
    }

    // Verify password
    const isPasswordValid = await user.comparePassword(password);
    if (!isPasswordValid) {
      throw new AuthenticationError('Invalid email or password');
    }

    // Update device history
    if (deviceInfo) {
      const deviceIndex = user.deviceHistory.findIndex(
        (d) => d.deviceId === deviceInfo.deviceId
      );

      if (deviceIndex >= 0) {
        user.deviceHistory[deviceIndex].lastLogin = new Date();
        user.deviceHistory[deviceIndex].ipAddress = deviceInfo.ipAddress;
      } else {
        user.deviceHistory.push({
          deviceId: deviceInfo.deviceId,
          deviceType: deviceInfo.deviceType,
          lastLogin: new Date(),
          ipAddress: deviceInfo.ipAddress,
        });
      }

      await user.save();
    }

    logger.info('User logged in successfully', { userId: user._id, email: user.email });

    // Generate tokens
    const tokenPayload = {
      id: user._id.toString(),
      email: user.email,
      name: user.name,
    };

    const accessToken = generateToken(tokenPayload);
    const refreshToken = generateRefreshToken(tokenPayload);

    return {
      user: {
        id: user._id.toString(),
        email: user.email,
        name: user.name,
      },
      accessToken,
      refreshToken,
    };
  }

  async refreshAccessToken(refreshToken: string): Promise<{ accessToken: string }> {
    try {
      const payload = verifyRefreshToken(refreshToken);

      // Verify user still exists
      const user = await User.findById(payload.id);
      if (!user) {
        throw new AuthenticationError('User not found');
      }

      const accessToken = generateToken({
        id: payload.id,
        email: payload.email,
        name: payload.name,
      });

      return { accessToken };
    } catch (error) {
      throw new AuthenticationError('Invalid refresh token');
    }
  }
}

export const authService = new AuthService();
export default authService;

