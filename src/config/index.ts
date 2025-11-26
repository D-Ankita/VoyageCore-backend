import dotenv from 'dotenv';

dotenv.config();

export interface Config {
  server: {
    port: number;
    env: string;
  };
  mongodb: {
    uri: string;
  };
  redis: {
    host: string;
    port: number;
    password?: string;
  };
  jwt: {
    secret: string;
    expiresIn: string;
  };
  openai: {
    apiKey: string;
  };
  llm: {
    provider: 'openai' | 'claude' | 'gemini';
    defaultModel?: string;
  };
  externalApis: {
    weather?: string;
    flight?: string;
    hotel?: string;
    places?: string;
  };
  queue: {
    name: string;
  };
  rateLimiting: {
    enabled: boolean;
    tripCreationWindowMs: number;
    tripCreationMaxRequests: number;
  };
}

export const config: Config = {
  server: {
    port: parseInt(process.env.PORT || '3000', 10),
    env: process.env.NODE_ENV || 'development',
  },
  mongodb: {
    uri: process.env.MONGODB_URI || 'mongodb://localhost:27017/voyagecore',
  },
  redis: {
    host: process.env.REDIS_HOST || 'localhost',
    port: parseInt(process.env.REDIS_PORT || '6379', 10),
    password: process.env.REDIS_PASSWORD,
  },
  jwt: {
    secret: process.env.JWT_SECRET || 'your-super-secret-jwt-key-change-in-production',
    expiresIn: process.env.JWT_EXPIRES_IN || '7d',
  },
  openai: {
    apiKey: process.env.OPENAI_API_KEY || '',
  },
  llm: {
    provider: (process.env.LLM_PROVIDER as 'openai' | 'claude' | 'gemini') || 'openai',
    defaultModel: process.env.LLM_DEFAULT_MODEL || 'gpt-3.5-turbo',
  },
  externalApis: {
    weather: process.env.WEATHER_API_KEY,
    flight: process.env.FLIGHT_API_KEY,
    hotel: process.env.HOTEL_API_KEY,
    places: process.env.PLACES_API_KEY,
  },
  queue: {
    name: process.env.QUEUE_NAME || 'trip-planning-queue',
  },
  rateLimiting: {
    enabled: process.env.RATE_LIMITING_ENABLED !== 'false',
    tripCreationWindowMs: parseInt(process.env.RATE_LIMIT_TRIP_WINDOW_MS || '900000', 10), // 15 minutes
    tripCreationMaxRequests: parseInt(process.env.RATE_LIMIT_TRIP_MAX || '5', 10),
  },
};

