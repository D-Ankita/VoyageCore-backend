import dotenv from 'dotenv';
import path from 'path';

dotenv.config();

interface Config {
  server: {
    port: number;
    env: string;
    apiVersion: string;
  };
  database: {
    uri: string;
    testUri: string;
  };
  redis: {
    host: string;
    port: number;
    password?: string;
  };
  jwt: {
    secret: string;
    expiresIn: string;
    refreshSecret: string;
    refreshExpiresIn: string;
  };
  ai: {
    openai: {
      apiKey: string;
    };
    anthropic: {
      apiKey: string;
    };
    google: {
      apiKey: string;
    };
    defaultProvider: 'openai' | 'anthropic' | 'google';
    defaultModel: string;
  };
  providers: {
    googleMaps: {
      apiKey: string;
    };
    weather: {
      openWeather: {
        apiKey: string;
      };
      tomorrowIo: {
        apiKey: string;
      };
      defaultProvider: 'openweather' | 'tomorrow';
    };
    currency: {
      apiKey: string;
    };
    flights: {
      amadeus: {
        apiKey: string;
        apiSecret: string;
      };
      kiwi: {
        apiKey: string;
      };
    };
    hotels: {
      booking: {
        apiKey: string;
      };
    };
  };
  whatsapp: {
    twilio: {
      accountSid: string;
      authToken: string;
      whatsappNumber: string;
    };
    webhookSecret: string;
  };
  rateLimit: {
    windowMs: number;
    maxRequests: number;
  };
  cache: {
    ttl: {
      places: number;
      weather: number;
      flights: number;
      hotels: number;
      currency: number;
    };
  };
  logging: {
    level: string;
    filePath: string;
  };
  cors: {
    origin: string;
  };
  costTracking: {
    enabled: boolean;
  };
}

const config: Config = {
  server: {
    port: parseInt(process.env.PORT || '3000', 10),
    env: process.env.NODE_ENV || 'development',
    apiVersion: process.env.API_VERSION || 'v1',
  },
  database: {
    uri: process.env.MONGODB_URI || 'mongodb://localhost:27017/voyagecore',
    testUri: process.env.MONGODB_TEST_URI || 'mongodb://localhost:27017/voyagecore-test',
  },
  redis: {
    host: process.env.REDIS_HOST || 'localhost',
    port: parseInt(process.env.REDIS_PORT || '6379', 10),
    password: process.env.REDIS_PASSWORD,
  },
  jwt: {
    secret: process.env.JWT_SECRET || 'your-super-secret-jwt-key-change-in-production',
    expiresIn: process.env.JWT_EXPIRES_IN || '7d',
    refreshSecret: process.env.REFRESH_TOKEN_SECRET || 'your-refresh-token-secret',
    refreshExpiresIn: process.env.REFRESH_TOKEN_EXPIRES_IN || '30d',
  },
  ai: {
    openai: {
      apiKey: process.env.OPENAI_API_KEY || '',
    },
    anthropic: {
      apiKey: process.env.ANTHROPIC_API_KEY || '',
    },
    google: {
      apiKey: process.env.GOOGLE_AI_API_KEY || '',
    },
    defaultProvider: (process.env.DEFAULT_AI_PROVIDER as 'openai' | 'anthropic' | 'google') || 'anthropic',
    defaultModel: process.env.DEFAULT_MODEL || 'claude-3-5-sonnet-20241022',
  },
  providers: {
    googleMaps: {
      apiKey: process.env.GOOGLE_MAPS_API_KEY || '',
    },
    weather: {
      openWeather: {
        apiKey: process.env.OPENWEATHER_API_KEY || '',
      },
      tomorrowIo: {
        apiKey: process.env.TOMORROW_IO_API_KEY || '',
      },
      defaultProvider: (process.env.DEFAULT_WEATHER_PROVIDER as 'openweather' | 'tomorrow') || 'openweather',
    },
    currency: {
      apiKey: process.env.EXCHANGE_RATE_API_KEY || '',
    },
    flights: {
      amadeus: {
        apiKey: process.env.AMADEUS_API_KEY || '',
        apiSecret: process.env.AMADEUS_API_SECRET || '',
      },
      kiwi: {
        apiKey: process.env.KIWI_API_KEY || '',
      },
    },
    hotels: {
      booking: {
        apiKey: process.env.BOOKING_API_KEY || '',
      },
    },
  },
  whatsapp: {
    twilio: {
      accountSid: process.env.TWILIO_ACCOUNT_SID || '',
      authToken: process.env.TWILIO_AUTH_TOKEN || '',
      whatsappNumber: process.env.TWILIO_WHATSAPP_NUMBER || '',
    },
    webhookSecret: process.env.WHATSAPP_WEBHOOK_SECRET || '',
  },
  rateLimit: {
    windowMs: parseInt(process.env.RATE_LIMIT_WINDOW_MS || '900000', 10),
    maxRequests: parseInt(process.env.RATE_LIMIT_MAX_REQUESTS || '100', 10),
  },
  cache: {
    ttl: {
      places: parseInt(process.env.CACHE_TTL_PLACES || '86400', 10),
      weather: parseInt(process.env.CACHE_TTL_WEATHER || '3600', 10),
      flights: parseInt(process.env.CACHE_TTL_FLIGHTS || '1800', 10),
      hotels: parseInt(process.env.CACHE_TTL_HOTELS || '1800', 10),
      currency: parseInt(process.env.CACHE_TTL_CURRENCY || '3600', 10),
    },
  },
  logging: {
    level: process.env.LOG_LEVEL || 'info',
    filePath: process.env.LOG_FILE_PATH || path.join(__dirname, '../../logs/app.log'),
  },
  cors: {
    origin: process.env.CORS_ORIGIN || 'http://localhost:3001',
  },
  costTracking: {
    enabled: process.env.TRACK_API_COSTS === 'true',
  },
};

export default config;

