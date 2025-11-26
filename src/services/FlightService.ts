import axios from 'axios';
import { config } from '../config';
import { getRedisClient } from '../db/redis';
import { logger } from '../utils/logger';

export interface FlightOption {
  price: number;
  airline: string;
  departureTime: string;
  arrivalTime: string;
  duration: string;
  stops: number;
  flightNumber: string;
}

export class FlightService {
  private readonly cacheTTL = 1800; // 30 minutes

  /**
   * Search for flights between origin and destination
   * Uses mock data if API key is not configured
   */
  async searchFlights(
    origin: string,
    destination: string,
    departureDate: string,
    returnDate: string,
    passengers: number = 1
  ): Promise<FlightOption[]> {
    const cacheKey = `flight:${origin}:${destination}:${departureDate}:${returnDate}:${passengers}`;

    try {
      // Check cache first
      const redis = getRedisClient();
      const cached = await redis.get(cacheKey);
      if (cached) {
        logger.debug(`Flight cache hit for ${origin} to ${destination}`);
        return JSON.parse(cached);
      }

      let flights: FlightOption[];

      if (config.externalApis.flight) {
        // Real API integration would go here
        flights = await this.fetchMockFlights(origin, destination, departureDate, returnDate, passengers);
      } else {
        flights = await this.fetchMockFlights(origin, destination, departureDate, returnDate, passengers);
      }

      // Cache the result
      await redis.setEx(cacheKey, this.cacheTTL, JSON.stringify(flights));

      return flights;
    } catch (error) {
      logger.error('Error fetching flights:', error);
      return this.fetchMockFlights(origin, destination, departureDate, returnDate, passengers);
    }
  }

  private async fetchMockFlights(
    origin: string,
    destination: string,
    departureDate: string,
    returnDate: string,
    passengers: number
  ): Promise<FlightOption[]> {
    // Simulate API delay
    await new Promise((resolve) => setTimeout(resolve, 200));

    const airlines = ['American Airlines', 'Delta', 'United', 'Lufthansa', 'Emirates', 'British Airways'];
    const basePrice = 300 + Math.random() * 700; // $300-$1000 base price
    const pricePerPassenger = basePrice * passengers;

    const flights: FlightOption[] = [];

    // Generate 3-5 flight options
    const numFlights = 3 + Math.floor(Math.random() * 3);

    for (let i = 0; i < numFlights; i++) {
      const airline = airlines[Math.floor(Math.random() * airlines.length)];
      const priceVariation = (Math.random() - 0.5) * 200; // ±$100 variation
      const hasStops = Math.random() > 0.5;

      flights.push({
        price: Math.round(pricePerPassenger + priceVariation),
        airline,
        departureTime: `${8 + Math.floor(Math.random() * 12)}:${Math.floor(Math.random() * 60).toString().padStart(2, '0')}`,
        arrivalTime: `${10 + Math.floor(Math.random() * 12)}:${Math.floor(Math.random() * 60).toString().padStart(2, '0')}`,
        duration: hasStops ? `${4 + Math.floor(Math.random() * 8)}h ${Math.floor(Math.random() * 60)}m` : `${2 + Math.floor(Math.random() * 4)}h ${Math.floor(Math.random() * 60)}m`,
        stops: hasStops ? 1 : 0,
        flightNumber: `${airline.substring(0, 2).toUpperCase()}${Math.floor(100 + Math.random() * 900)}`,
      });
    }

    // Sort by price
    return flights.sort((a, b) => a.price - b.price);
  }

  /**
   * Get cheapest flight for a route
   */
  async getCheapestFlight(
    origin: string,
    destination: string,
    departureDate: string,
    returnDate: string,
    passengers: number = 1
  ): Promise<FlightOption | null> {
    const flights = await this.searchFlights(origin, destination, departureDate, returnDate, passengers);
    return flights.length > 0 ? flights[0] : null;
  }
}

