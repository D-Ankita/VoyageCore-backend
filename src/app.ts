import express, { Application } from 'express';
import helmet from 'helmet';
import cors from 'cors';
import compression from 'compression';
import morgan from 'morgan';
import 'express-async-errors';
import config from './config';
import { errorHandler, notFoundHandler, apiLimiter } from './middleware';
import logger from './utils/logger';

import routes from './routes';
import whatsappWebhook from './webhook/whatsapp.routes';
import { setupSwagger } from './docs/swagger';

const app: Application = express();

// Security middleware
app.use(helmet());

// CORS
app.use(
  cors({
    origin: config.cors.origin,
    credentials: true,
  })
);

// Body parsing
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// Compression
app.use(compression());

// Logging
if (config.server.env !== 'test') {
  app.use(
    morgan('combined', {
      stream: {
        write: (message: string) => logger.info(message.trim()),
      },
    })
  );
}

// Rate limiting
app.use(`/api/${config.server.apiVersion}`, apiLimiter);

// Swagger documentation
setupSwagger(app);

// Health check
app.get('/health', (req, res) => {
  res.json({
    success: true,
    message: 'VoyageCore Backend is running',
    timestamp: new Date().toISOString(),
    environment: config.server.env,
  });
});

// API routes
app.use(`/api/${config.server.apiVersion}`, routes);

// Webhook routes (no versioning)
app.use('/webhooks/whatsapp', whatsappWebhook);

// 404 handler
app.use(notFoundHandler);

// Error handler (must be last)
app.use(errorHandler);

export default app;

