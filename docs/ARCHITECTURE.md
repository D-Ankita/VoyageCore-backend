# VoyageCore Architecture

## System Overview

VoyageCore is an AI-agentic trip-planner backend system built with Node.js, TypeScript, Express, MongoDB, Redis, and BullMQ. The system provides intelligent trip planning through a multi-agent pipeline that analyzes destinations, prices flights and hotels, generates itineraries, validates constraints, and optimizes plans.

---

## Architecture Diagram

```
┌─────────────────────────────────────────────────────────────────┐
│                         Client Applications                       │
│                    (Web, Mobile, API Consumers)                  │
└────────────────────────────┬────────────────────────────────────┘
                             │
                             │ HTTP/REST
                             │
┌────────────────────────────▼────────────────────────────────────┐
│                      Express.js Server                           │
│  ┌──────────────────────────────────────────────────────────┐  │
│  │  Middleware Layer                                         │  │
│  │  - Authentication (JWT)                                    │  │
│  │  - Error Handling                                         │  │
│  │  - Logging                                                │  │
│  │  - Request Validation                                      │  │
│  └──────────────────────────────────────────────────────────┘  │
│  ┌──────────────────────────────────────────────────────────┐  │
│  │  Controllers Layer                                        │  │
│  │  - TripController                                         │  │
│  │  - UserController                                         │  │
│  └──────────────────────────────────────────────────────────┘  │
│  ┌──────────────────────────────────────────────────────────┐  │
│  │  Services Layer                                           │  │
│  │  - TripService                                            │  │
│  │  - UserService                                            │  │
│  │  - WeatherService                                         │  │
│  │  - FlightService                                          │  │
│  │  - HotelService                                           │  │
│  │  - PlacesService                                          │  │
│  └──────────────────────────────────────────────────────────┘  │
└────────────────────────────┬────────────────────────────────────┘
                             │
        ┌────────────────────┼────────────────────┐
        │                    │                    │
        ▼                    ▼                    ▼
┌──────────────┐    ┌──────────────┐    ┌──────────────┐
│   MongoDB    │    │    Redis     │    │   BullMQ     │
│              │    │              │    │              │
│ - Users      │    │ - Caching    │    │ - Job Queue  │
│ - Trips      │    │ - Session    │    │ - Workers    │
│ - Preferences│    │              │    │              │
│ - Logs       │    │              │    │              │
└──────────────┘    └──────────────┘    └──────┬───────┘
                                                │
                                                ▼
                                    ┌──────────────────────┐
                                    │  Agent Pipeline     │
                                    │                      │
                                    │  1. Destination      │
                                    │     Analyzer        │
                                    │  2. Flight+Hotel     │
                                    │     Price            │
                                    │  3. Itinerary        │
                                    │     Generator        │
                                    │  4. Constraint       │
                                    │     Validator        │
                                    │  5. Optimizer        │
                                    └──────────────────────┘
```

---

## Component Architecture

### 1. API Layer (Express.js)

**Routes:**
- `/trip/*` - Trip management endpoints
- `/user/*` - User management endpoints
- `/health` - Health check endpoint
- `/api-docs` - Swagger API documentation

**Middleware:**
- Authentication (JWT-based)
- Error handling
- Request logging
- CORS & Security (Helmet)
- Rate limiting (Redis-based, per endpoint)
- Metrics collection (HTTP metrics, API calls, cache hits)

### 2. Service Layer

**TripService:**
- Create, read, update, delete trips
- Queue trip planning jobs
- Optimize existing trips
- Advanced pagination with filtering and sorting

**UserService:**
- User registration and authentication
- User preferences management
- JWT token generation

**LLMService:**
- Provider-agnostic AI/LLM interface
- Supports OpenAI, Claude, Gemini (extensible)
- Automatic fallback mechanisms
- Cost and usage tracking

**External API Services:**
- **WeatherService**: Fetch weather data (with Redis caching)
- **FlightService**: Search flights (with Redis caching)
- **HotelService**: Search hotels (with Redis caching)
- **PlacesService**: Get places/attractions (with Redis caching)

**LLM Service (AI Provider Abstraction):**
- **LLMService**: Unified interface for multiple AI providers (OpenAI, Claude, Gemini)
- Provider-agnostic design allows easy swapping
- Fallback mechanisms and error handling
- Cost tracking and usage monitoring

### 3. Agent Pipeline

The system uses a 5-agent pipeline for intelligent trip planning:

1. **Destination Analyzer Agent**
   - Analyzes destination weather, season, popularity
   - Provides insights and recommendations
   - Input: destination, travel dates
   - Output: weather data, popularity score, insights

2. **Flight + Hotel Price Agent**
   - Fetches flight and hotel prices
   - Calculates total estimated costs
   - Input: origin, destination, dates, passengers
   - Output: flight options, hotel options, total cost

3. **Itinerary Generator Agent**
   - Generates day-by-day itinerary
   - Filters activities based on preferences
   - Input: destination, duration, preferences, budget
   - Output: day plans with activities

4. **Constraint Validator Agent**
   - Validates budget constraints
   - Checks time overlaps
   - Validates preferences
   - Input: itinerary, budget, preferences
   - Output: validation results, violations, suggestions

5. **Optimizer Agent**
   - Optimizes activity order by location
   - Suggests cost optimizations
   - Identifies time gaps
   - Input: itinerary, preferences, budget
   - Output: optimized itinerary, improvements, cost savings

### 4. Queue System (BullMQ)

**Trip Planning Queue:**
- Processes trip planning jobs asynchronously
- Retry logic with exponential backoff
- Job status tracking
- Failed job handling

**Worker:**
- Processes jobs from the queue
- Runs agent pipeline
- Updates trip status in MongoDB
- Handles errors and retries

### 5. Data Layer

**MongoDB Collections:**
- **Users**: User accounts and authentication
- **Trips**: Trip plans and itineraries
- **Preferences**: User travel preferences
- **PricingSnapshots**: Historical pricing data
- **AgentRunLogs**: Agent execution logs

**Redis Usage:**
- Caching weather data (1 hour TTL)
- Caching flight data (30 minutes TTL)
- Caching hotel data (30 minutes TTL)
- Caching places data (2 hours TTL)
- BullMQ connection

---

## Data Flow

### Trip Creation Flow

```
1. User creates trip via POST /trip/create
   ↓
2. TripService creates trip document in MongoDB
   ↓
3. Trip status set to "pending"
   ↓
4. Job added to BullMQ queue
   ↓
5. Worker picks up job
   ↓
6. Worker runs Agent Pipeline:
   a. Destination Analyzer → weather, popularity
   b. Flight+Hotel Price → pricing data
   c. Itinerary Generator → day plans
   d. Constraint Validator → validation
   e. Optimizer → final optimization
   ↓
7. Results saved to MongoDB
   ↓
8. Trip status updated to "completed"
```

### Agent Execution Flow

```
Agent.execute()
   ↓
Create AgentRunLog (status: running)
   ↓
Execute with retry logic (max 3 attempts)
   ↓
Execute with timeout (30 seconds)
   ↓
Update AgentRunLog (status: completed/failed)
   ↓
Return structured output
```

---

## API Endpoints

### Trip Endpoints

| Method | Endpoint | Description | Auth Required | Rate Limited |
|--------|----------|-------------|---------------|--------------|
| POST | `/trip/create` | Create new trip | Yes | Yes (5/15min) |
| GET | `/trip/:id` | Get trip by ID | Yes | Yes |
| GET | `/trip` | Get user's trips (with pagination, filtering, sorting) | Yes | Yes |
| PUT | `/trip/:id` | Update trip | Yes | Yes |
| DELETE | `/trip/:id` | Delete trip | Yes | Yes |
| POST | `/trip/:id/optimize` | Re-optimize trip | Yes | Yes |

**Query Parameters for GET /trip:**
- `page` - Page number (default: 1)
- `limit` - Items per page (default: 10, max: 100)
- `sort` - Sort field and direction (e.g., `-createdAt`, `budget`)
- `status` - Filter by status (`pending`, `processing`, `completed`, `failed`)
- `destination` - Filter by destination (partial match)
- `minBudget` - Minimum budget filter
- `maxBudget` - Maximum budget filter

### User Endpoints

| Method | Endpoint | Description | Auth Required | Rate Limited |
|--------|----------|-------------|---------------|--------------|
| POST | `/user/register` | Register new user | No | Yes (5/15min) |
| POST | `/user/login` | Login user | No | Yes (5/15min) |
| GET | `/user/:id/preferences` | Get user preferences | Yes | Yes |
| PUT | `/user/:id/preferences` | Update preferences | Yes | Yes |

### System Endpoints

| Method | Endpoint | Description | Auth Required |
|--------|----------|-------------|---------------|
| GET | `/health` | Health check | No |
| GET | `/metrics` | Prometheus metrics | No |
| GET | `/metrics/summary` | JSON metrics summary | No |
| GET | `/api-docs` | Swagger API documentation | No |

---

## Technology Stack

### Core Technologies
- **Node.js**: Runtime environment
- **TypeScript**: Type-safe development (strict mode, no `any`)
- **Express.js**: Web framework
- **MongoDB**: Primary database
- **Mongoose**: MongoDB ODM
- **Redis**: Caching and queue backend
- **BullMQ**: Job queue system

### Supporting Libraries
- **JWT**: Authentication
- **bcryptjs**: Password hashing
- **Winston**: Logging
- **Swagger**: API documentation
- **Helmet**: Security headers
- **CORS**: Cross-origin resource sharing
- **OpenAI SDK**: LLM integration (with abstraction layer)

### Architecture Patterns
- **LLM Provider Abstraction**: Unified interface for multiple AI providers
- **DTOs/Types**: Strongly typed request/response interfaces in `src/types/`
- **Rate Limiting**: Redis-based sliding window rate limiting
- **Observability**: Metrics collection (Prometheus-compatible)

---

## Security Features

1. **JWT Authentication**: Token-based authentication for protected routes
2. **Password Hashing**: bcryptjs for secure password storage
3. **Helmet**: Security headers middleware
4. **Input Validation**: Request validation middleware
5. **Error Handling**: Centralized error handling without exposing internals
6. **Rate Limiting**: 
   - Trip creation: 5 requests per 15 minutes per user
   - Authentication: 5 attempts per 15 minutes per email/IP
   - General API: 100 requests per 15 minutes
   - Redis-based sliding window implementation
7. **Abuse Protection**: Prevents brute force attacks and API abuse

---

## Scalability Considerations

1. **Horizontal Scaling**: Stateless API servers can be scaled horizontally
2. **Queue System**: Background jobs can be distributed across multiple workers
3. **Caching**: Redis caching reduces external API calls
4. **Database Indexing**: MongoDB indexes on frequently queried fields
5. **Connection Pooling**: MongoDB and Redis connection pooling

---

## Error Handling

- **Centralized Error Handler**: All errors go through a single error handler
- **Structured Error Responses**: Consistent error response format
- **Logging**: All errors logged with context
- **Agent Retry Logic**: Agents retry failed operations up to 3 times
- **Queue Retry**: Failed jobs retry with exponential backoff

---

## Monitoring & Logging

- **Winston Logger**: Structured logging with different log levels
- **Agent Run Logs**: All agent executions logged to MongoDB
- **Job Status Tracking**: Queue job status tracked in BullMQ
- **Health Check Endpoint**: `/health` for service monitoring
- **Metrics Collection**:
  - HTTP request latency and error rates
  - External API call rates and failures
  - Cache hit/miss rates
  - Job processing times
  - Agent execution metrics
- **Metrics Endpoints**:
  - `/metrics` - Prometheus-compatible format
  - `/metrics/summary` - JSON summary of all metrics
- **Observability**: Ready for integration with Prometheus, OpenTelemetry, or other monitoring tools

---

## Future Enhancements

1. **Real API Integrations**: Replace mock services with real APIs
2. **Machine Learning**: Add ML models for better recommendations
3. **Real-time Updates**: WebSocket support for real-time trip updates
4. **Multi-language Support**: Internationalization
5. **Advanced Analytics**: Trip analytics and insights
6. **Social Features**: Share trips, collaborative planning
7. **Mobile App**: Native mobile applications

---

## Configuration & Environment

The system uses environment-based configuration with a centralized config module (`src/config/index.ts`).

### Environment Variables

Create a `.env` file with the following variables:

```env
# Server Configuration
PORT=3000
NODE_ENV=development

# MongoDB
MONGODB_URI=mongodb://localhost:27017/voyagecore

# Redis
REDIS_HOST=localhost
REDIS_PORT=6379
REDIS_PASSWORD=

# JWT
JWT_SECRET=your-super-secret-jwt-key
JWT_EXPIRES_IN=7d

# LLM Provider
LLM_PROVIDER=openai
LLM_DEFAULT_MODEL=gpt-3.5-turbo
OPENAI_API_KEY=your-openai-api-key

# External APIs
WEATHER_API_KEY=
FLIGHT_API_KEY=
HOTEL_API_KEY=
PLACES_API_KEY=

# Rate Limiting
RATE_LIMITING_ENABLED=true
RATE_LIMIT_TRIP_WINDOW_MS=900000
RATE_LIMIT_TRIP_MAX=5

# Queue
QUEUE_NAME=trip-planning-queue
```

### Configuration Module

The `src/config/` module provides:
- Type-safe configuration interface
- Environment variable loading with defaults
- Support for dev/stage/prod environments
- Validation of required settings

## Development Setup

1. Install dependencies: `npm install`
2. Set up environment variables (create `.env` from template above)
3. Start MongoDB and Redis
4. Build TypeScript: `npm run build`
5. Start server: `npm start`
6. Access API docs: `http://localhost:3000/api-docs`
7. Check metrics: `http://localhost:3000/metrics`

---

## Production Deployment

1. Set `NODE_ENV=production`
2. Use strong JWT secret
3. Configure MongoDB replica set
4. Set up Redis cluster
5. Use process manager (PM2)
6. Set up monitoring and alerting
7. Configure load balancer
8. Set up CI/CD pipeline

---

## Additional Resources

- **Enhancements Documentation**: See `ENHANCEMENTS.md` for detailed information on:
  - LLM Provider Abstraction
  - Configuration System
  - DTOs/Types
  - Rate Limiting
  - Observability & Metrics
  - Pagination & Filtering

---

**Last Updated**: 2024
**Version**: 1.0.0

