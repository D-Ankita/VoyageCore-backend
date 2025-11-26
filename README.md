# VoyageCore - AI Trip Planner Backend

A production-quality, backend-heavy AI-agentic trip-planner system built with Node.js, TypeScript, Express, MongoDB, Redis, and BullMQ.

## Features

- 🤖 **AI Agent Pipeline**: 5-agent system for intelligent trip planning
- ✈️ **Flight & Hotel Integration**: Price comparison and booking data
- 🌤️ **Weather Analysis**: Destination weather and seasonal insights
- 📍 **Places & Activities**: Curated recommendations based on preferences
- 💰 **Budget Optimization**: Smart budget-aware itinerary generation
- 🔄 **Queue System**: Asynchronous job processing with BullMQ
- 💾 **Caching**: Redis caching for improved performance
- 📊 **Comprehensive Logging**: Full agent execution tracking
- 🔐 **JWT Authentication**: Secure user authentication
- 📚 **API Documentation**: Swagger/OpenAPI docs

## Tech Stack

- **Runtime**: Node.js
- **Language**: TypeScript
- **Framework**: Express.js
- **Database**: MongoDB (Mongoose)
- **Cache/Queue**: Redis + BullMQ
- **Authentication**: JWT
- **Documentation**: Swagger

## Project Structure

```
src/
├── config/          # Configuration management
├── db/             # Database connections (MongoDB, Redis)
├── models/         # MongoDB models
├── types/          # TypeScript types and DTOs
├── services/       # Business logic services
├── agents/         # AI agent pipeline
├── queues/         # BullMQ queue definitions
├── workers/        # Background workers
├── controllers/    # Request handlers
├── routes/         # API routes
├── middleware/     # Express middleware
├── utils/          # Utility functions
└── server.ts       # Application entry point
```

## Installation

1. **Clone the repository**
   ```bash
   git clone <repository-url>
   cd voyagecore
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Set up environment variables**
   ```bash
   cp .env.example .env
   # Edit .env with your configuration
   ```

4. **Start MongoDB and Redis**
   ```bash
   # MongoDB
   mongod

   # Redis
   redis-server
   ```

5. **Build the project**
   ```bash
   npm run build
   ```

6. **Start the server**
   ```bash
   npm start
   ```

   Or for development with hot reload:
   ```bash
   npm run dev
   ```

## Environment Variables

Create a `.env` file with the following variables:

```env
# Server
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

# OpenAI (for future AI enhancements)
OPENAI_API_KEY=

# External APIs (optional)
WEATHER_API_KEY=
FLIGHT_API_KEY=
HOTEL_API_KEY=
PLACES_API_KEY=
```

## API Documentation

Once the server is running, access the Swagger API documentation at:

```
http://localhost:3000/api-docs
```

## API Endpoints

### Trip Management

- `POST /trip/create` - Create a new trip
- `GET /trip/:id` - Get trip by ID
- `GET /trip` - Get all user trips
- `PUT /trip/:id` - Update trip
- `DELETE /trip/:id` - Delete trip
- `POST /trip/:id/optimize` - Re-optimize trip

### User Management

- `POST /user/register` - Register new user
- `POST /user/login` - Login user
- `GET /user/:id/preferences` - Get user preferences
- `PUT /user/:id/preferences` - Update preferences

### Health Check

- `GET /health` - Health check endpoint

## Agent Pipeline

The system uses a 5-agent pipeline for trip planning:

1. **Destination Analyzer**: Analyzes weather, season, and popularity
2. **Flight + Hotel Price**: Fetches pricing data
3. **Itinerary Generator**: Creates day-by-day plans
4. **Constraint Validator**: Validates budget and time constraints
5. **Optimizer**: Optimizes itinerary for cost and time

## Usage Example

### 1. Register a User

```bash
curl -X POST http://localhost:3000/user/register \
  -H "Content-Type: application/json" \
  -d '{
    "email": "user@example.com",
    "password": "password123",
    "firstName": "John",
    "lastName": "Doe"
  }'
```

### 2. Login

```bash
curl -X POST http://localhost:3000/user/login \
  -H "Content-Type: application/json" \
  -d '{
    "email": "user@example.com",
    "password": "password123"
  }'
```

### 3. Create a Trip

```bash
curl -X POST http://localhost:3000/trip/create \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer <your-jwt-token>" \
  -d '{
    "destination": "Paris",
    "startDate": "2024-06-01",
    "endDate": "2024-06-05",
    "budget": 2000,
    "preferences": {
      "culture": true,
      "food": ["French", "Italian"],
      "nature": false
    },
    "passengers": 2
  }'
```

### 4. Get Trip Status

```bash
curl -X GET http://localhost:3000/trip/<trip-id> \
  -H "Authorization: Bearer <your-jwt-token>"
```

## Development

### Scripts

- `npm run build` - Build TypeScript to JavaScript
- `npm start` - Start production server
- `npm run dev` - Start development server with hot reload
- `npm run watch` - Watch mode for TypeScript compilation

### Code Style

- TypeScript strict mode enabled
- No `any` types allowed
- Async/await for all async operations
- Modular, clean architecture
- Comprehensive error handling

## Testing

```bash
npm test
```

## Production Deployment

1. Set `NODE_ENV=production`
2. Use strong JWT secret
3. Configure MongoDB replica set
4. Set up Redis cluster
5. Use process manager (PM2)
6. Set up monitoring and alerting

## Architecture

See [ARCHITECTURE.md](./ARCHITECTURE.md) for detailed system architecture documentation.

## License

ISC

## Contributing

Contributions are welcome! Please read the contributing guidelines first.

---

**Built with ❤️ for intelligent trip planning**

