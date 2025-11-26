import express, { Express } from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import swaggerUi from 'swagger-ui-express';
import swaggerJsdoc from 'swagger-jsdoc';
import { config } from './config';
import { logger } from './utils/logger';
import { connectMongoDB } from './db/mongodb';
import { connectRedis } from './db/redis';
import { startTripPlanningWorker } from './workers/tripPlanningWorker';
import tripRoutes from './routes/tripRoutes';
import userRoutes from './routes/userRoutes';
import { errorHandler, notFoundHandler } from './middleware/errorHandler';
import { metricsMiddleware } from './middleware/metricsMiddleware';
import { rateLimiters } from './middleware/rateLimiter';
import { metrics } from './utils/metrics';

const app: Express = express();

// Swagger configuration
const swaggerOptions = {
  definition: {
    openapi: '3.0.0',
    info: {
      title: 'VoyageCore API',
      version: '1.0.0',
      description: 'AI-agentic trip-planner backend API',
      contact: {
        name: 'VoyageCore Support',
      },
    },
    servers: [
      {
        url: `http://localhost:${config.server.port}`,
        description: 'Development server',
      },
    ],
    components: {
      securitySchemes: {
        bearerAuth: {
          type: 'http',
          scheme: 'bearer',
          bearerFormat: 'JWT',
        },
      },
    },
    security: [
      {
        bearerAuth: [],
      },
    ],
  },
  apis: ['./src/routes/*.ts'],
};

const swaggerSpec = swaggerJsdoc(swaggerOptions);

// Middleware
app.use(helmet());
app.use(cors());
app.use(morgan('combined', { stream: { write: (message) => logger.info(message.trim()) } }));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Metrics middleware (collect HTTP metrics)
app.use(metricsMiddleware);

// Swagger documentation
app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(swaggerSpec));

// Health check
app.get('/health', (req, res) => {
  res.json({
    status: 'ok',
    timestamp: new Date().toISOString(),
    service: 'voyagecore',
  });
});

// Metrics endpoint (Prometheus format)
app.get('/metrics', (req, res) => {
  res.set('Content-Type', 'text/plain');
  res.send(metrics.getPrometheusFormat());
});

// Metrics summary (JSON format)
app.get('/metrics/summary', (req, res) => {
  res.json({
    success: true,
    data: metrics.getSummary(),
  });
});

// Routes with rate limiting
app.use('/trip', rateLimiters.general, tripRoutes);
app.use('/user', rateLimiters.general, userRoutes);

// Apply specific rate limiters to sensitive endpoints
// Note: These will be applied in the route files as well

// Error handling
app.use(notFoundHandler);
app.use(errorHandler);

// Initialize database connections and start server
const startServer = async (): Promise<void> => {
  try {
    // Connect to MongoDB
    logger.info('Connecting to MongoDB...');
    await connectMongoDB();

    // Connect to Redis
    logger.info('Connecting to Redis...');
    await connectRedis();

    // Start background workers
    logger.info('Starting background workers...');
    startTripPlanningWorker();

    // Start Express server
    app.listen(config.server.port, () => {
      logger.info(`🚀 VoyageCore server running on port ${config.server.port}`);
      logger.info(`📚 API documentation available at http://localhost:${config.server.port}/api-docs`);
      logger.info(`🏥 Health check available at http://localhost:${config.server.port}/health`);
    });
  } catch (error) {
    logger.error('Failed to start server:', error);
    process.exit(1);
  }
};

// Handle unhandled promise rejections
process.on('unhandledRejection', (error: Error) => {
  logger.error('Unhandled promise rejection:', error);
  process.exit(1);
});

// Handle uncaught exceptions
process.on('uncaughtException', (error: Error) => {
  logger.error('Uncaught exception:', error);
  process.exit(1);
});

// Graceful shutdown
process.on('SIGTERM', () => {
  logger.info('SIGTERM received, shutting down gracefully...');
  process.exit(0);
});

process.on('SIGINT', () => {
  logger.info('SIGINT received, shutting down gracefully...');
  process.exit(0);
});

// Start the server
startServer();

