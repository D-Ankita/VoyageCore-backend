import swaggerUi from 'swagger-ui-express';
import { Application } from 'express';

const swaggerDocument = {
  openapi: '3.0.0',
  info: {
    title: 'VoyageCore Backend API',
    version: '1.0.0',
    description: 'AI-powered travel planning platform API documentation',
    contact: {
      name: 'API Support',
      email: 'support@voyagecore.com',
    },
  },
  servers: [
    {
      url: 'http://localhost:3000/api/v1',
      description: 'Development server',
    },
  ],
  tags: [
    { name: 'Auth', description: 'Authentication endpoints' },
    { name: 'User', description: 'User management endpoints' },
    { name: 'Trip', description: 'Trip planning and management endpoints' },
  ],
  components: {
    securitySchemes: {
      bearerAuth: {
        type: 'http',
        scheme: 'bearer',
        bearerFormat: 'JWT',
      },
    },
    schemas: {
      Error: {
        type: 'object',
        properties: {
          success: { type: 'boolean', example: false },
          error: {
            type: 'object',
            properties: {
              code: { type: 'string' },
              message: { type: 'string' },
            },
          },
        },
      },
      User: {
        type: 'object',
        properties: {
          id: { type: 'string' },
          email: { type: 'string', format: 'email' },
          name: { type: 'string' },
          phoneNumber: { type: 'string' },
          preferences: { type: 'object' },
          createdAt: { type: 'string', format: 'date-time' },
        },
      },
      Trip: {
        type: 'object',
        properties: {
          _id: { type: 'string' },
          userId: { type: 'string' },
          destination: { type: 'string' },
          startDate: { type: 'string', format: 'date' },
          endDate: { type: 'string', format: 'date' },
          budget: {
            type: 'object',
            properties: {
              amount: { type: 'number' },
              currency: { type: 'string' },
            },
          },
          travelers: { type: 'number' },
          status: {
            type: 'string',
            enum: ['planning', 'confirmed', 'active', 'completed', 'cancelled'],
          },
          itinerary: { type: 'object' },
        },
      },
    },
  },
  paths: {
    '/auth/register': {
      post: {
        tags: ['Auth'],
        summary: 'Register a new user',
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                required: ['email', 'password', 'name'],
                properties: {
                  email: { type: 'string', format: 'email' },
                  password: { type: 'string', minLength: 8 },
                  name: { type: 'string' },
                  phoneNumber: { type: 'string' },
                },
              },
            },
          },
        },
        responses: {
          201: {
            description: 'User registered successfully',
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  properties: {
                    success: { type: 'boolean' },
                    data: {
                      type: 'object',
                      properties: {
                        user: { $ref: '#/components/schemas/User' },
                        accessToken: { type: 'string' },
                        refreshToken: { type: 'string' },
                      },
                    },
                  },
                },
              },
            },
          },
          400: { description: 'Validation error', content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } } },
        },
      },
    },
    '/auth/login': {
      post: {
        tags: ['Auth'],
        summary: 'Login user',
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                required: ['email', 'password'],
                properties: {
                  email: { type: 'string', format: 'email' },
                  password: { type: 'string' },
                },
              },
            },
          },
        },
        responses: {
          200: { description: 'Login successful' },
          401: { description: 'Invalid credentials' },
        },
      },
    },
    '/user/profile': {
      get: {
        tags: ['User'],
        summary: 'Get user profile',
        security: [{ bearerAuth: [] }],
        responses: {
          200: {
            description: 'User profile',
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  properties: {
                    success: { type: 'boolean' },
                    data: { $ref: '#/components/schemas/User' },
                  },
                },
              },
            },
          },
          401: { description: 'Unauthorized' },
        },
      },
      put: {
        tags: ['User'],
        summary: 'Update user profile',
        security: [{ bearerAuth: [] }],
        requestBody: {
          content: {
            'application/json': {
              schema: {
                type: 'object',
                properties: {
                  name: { type: 'string' },
                  phoneNumber: { type: 'string' },
                },
              },
            },
          },
        },
        responses: {
          200: { description: 'Profile updated' },
        },
      },
    },
    '/trip': {
      post: {
        tags: ['Trip'],
        summary: 'Create a new trip',
        security: [{ bearerAuth: [] }],
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                required: ['destination', 'startDate', 'endDate', 'budget', 'travelers'],
                properties: {
                  destination: { type: 'string' },
                  startDate: { type: 'string', format: 'date' },
                  endDate: { type: 'string', format: 'date' },
                  budget: {
                    type: 'object',
                    properties: {
                      amount: { type: 'number' },
                      currency: { type: 'string' },
                    },
                  },
                  travelers: { type: 'number' },
                  preferences: { type: 'object' },
                  constraints: { type: 'object' },
                },
              },
            },
          },
        },
        responses: {
          202: { description: 'Trip creation started' },
          400: { description: 'Validation error' },
        },
      },
      get: {
        tags: ['Trip'],
        summary: 'Get all user trips',
        security: [{ bearerAuth: [] }],
        responses: {
          200: {
            description: 'List of trips',
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  properties: {
                    success: { type: 'boolean' },
                    data: {
                      type: 'array',
                      items: { $ref: '#/components/schemas/Trip' },
                    },
                  },
                },
              },
            },
          },
        },
      },
    },
    '/trip/{tripId}': {
      get: {
        tags: ['Trip'],
        summary: 'Get trip by ID',
        security: [{ bearerAuth: [] }],
        parameters: [
          {
            name: 'tripId',
            in: 'path',
            required: true,
            schema: { type: 'string' },
          },
        ],
        responses: {
          200: { description: 'Trip details' },
          404: { description: 'Trip not found' },
        },
      },
      put: {
        tags: ['Trip'],
        summary: 'Update trip',
        security: [{ bearerAuth: [] }],
        parameters: [
          {
            name: 'tripId',
            in: 'path',
            required: true,
            schema: { type: 'string' },
          },
        ],
        requestBody: {
          content: {
            'application/json': {
              schema: {
                type: 'object',
                properties: {
                  startDate: { type: 'string', format: 'date' },
                  endDate: { type: 'string', format: 'date' },
                  budget: { type: 'object' },
                  preferences: { type: 'object' },
                },
              },
            },
          },
        },
        responses: {
          200: { description: 'Trip updated' },
        },
      },
      delete: {
        tags: ['Trip'],
        summary: 'Delete trip',
        security: [{ bearerAuth: [] }],
        parameters: [
          {
            name: 'tripId',
            in: 'path',
            required: true,
            schema: { type: 'string' },
          },
        ],
        responses: {
          200: { description: 'Trip deleted' },
        },
      },
    },
    '/trip/{tripId}/optimize': {
      put: {
        tags: ['Trip'],
        summary: 'Optimize trip itinerary',
        security: [{ bearerAuth: [] }],
        parameters: [
          {
            name: 'tripId',
            in: 'path',
            required: true,
            schema: { type: 'string' },
          },
        ],
        responses: {
          200: { description: 'Trip optimized' },
        },
      },
    },
    '/trip/{tripId}/weather/live': {
      get: {
        tags: ['Trip'],
        summary: 'Get live weather for trip destination',
        security: [{ bearerAuth: [] }],
        parameters: [
          {
            name: 'tripId',
            in: 'path',
            required: true,
            schema: { type: 'string' },
          },
        ],
        responses: {
          200: { description: 'Weather information' },
        },
      },
    },
  },
};

export const setupSwagger = (app: Application): void => {
  app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(swaggerDocument));
};

export default setupSwagger;

