import axios from 'axios';
import { config } from '../config';
import { getRedisClient } from '../db/redis';
import { logger } from '../utils/logger';

export interface HotelOption {
  name: string;
  price: number;
  rating: number;
  location: string;
  amenities: string[];
  checkIn: string;
  checkOut: string;
}

export class HotelService {
  private readonly cacheTTL = 1800; // 30 minutes

  /**
   * Search for hotels in a destination
   * Uses mock data if API key is not configured
   */
  async searchHotels(
    destination: string,
    checkIn: string,
    checkOut: string,
    guests: number = 1
  ): Promise<HotelOption[]> {
    const cacheKey = `hotel:${destination}:${checkIn}:${checkOut}:${guests}`;

    try {
      // Check cache first
      const redis = getRedisClient();
      const cached = await redis.get(cacheKey);
      if (cached) {
        logger.debug(`Hotel cache hit for ${destination}`);
        return JSON.parse(cached);
      }

      let hotels: HotelOption[];

      if (config.externalApis.hotel) {
        // Real API integration would go here
        hotels = await this.fetchMockHotels(destination, checkIn, checkOut, guests);
      } else {
        hotels = await this.fetchMockHotels(destination, checkIn, checkOut, guests);
      }

      // Cache the result
      await redis.setEx(cacheKey, this.cacheTTL, JSON.stringify(hotels));

      return hotels;
    } catch (error) {
      logger.error('Error fetching hotels:', error);
      return this.fetchMockHotels(destination, checkIn, checkOut, guests);
    }
  }

  private async fetchMockHotels(
    destination: string,
    checkIn: string,
    checkOut: string,
    guests: number
  ): Promise<HotelOption[]> {
    // Simulate API delay
    await new Promise((resolve) => setTimeout(resolve, 150));

    const hotelNames = [
      'Grand Plaza Hotel',
      'Seaside Resort',
      'City Center Inn',
      'Luxury Suites',
      'Budget Stay Hotel',
      'Boutique Hotel',
      'Mountain View Lodge',
      'Riverside Hotel',
    ];

    const amenities = ['WiFi', 'Pool', 'Gym', 'Spa', 'Restaurant', 'Bar', 'Parking', 'Room Service'];
    const locations = ['Downtown', 'Airport', 'Beach', 'City Center', 'Suburbs'];

    const hotels: HotelOption[] = [];
    const numNights = Math.ceil(
      (new Date(checkOut).getTime() - new Date(checkIn).getTime()) / (1000 * 60 * 60 * 24)
    );

    // Generate 4-6 hotel options
    const numHotels = 4 + Math.floor(Math.random() * 3);

    for (let i = 0; i < numHotels; i++) {
      const basePrice = 50 + Math.random() * 200; // $50-$250 per night
      const priceVariation = (Math.random() - 0.5) * 50;
      const nightlyPrice = Math.round(basePrice + priceVariation);
      const totalPrice = nightlyPrice * numNights * guests;

      const selectedAmenities = amenities
        .sort(() => Math.random() - 0.5)
        .slice(0, 3 + Math.floor(Math.random() * 3));

      hotels.push({
        name: hotelNames[Math.floor(Math.random() * hotelNames.length)],
        price: totalPrice,
        rating: Math.round((3 + Math.random() * 2) * 10) / 10, // 3.0 to 5.0
        location: `${locations[Math.floor(Math.random() * locations.length)]}, ${destination}`,
        amenities: selectedAmenities,
        checkIn,
        checkOut,
      });
    }

    // Sort by price
    return hotels.sort((a, b) => a.price - b.price);
  }

  /**
   * Get cheapest hotel for a destination
   */
  async getCheapestHotel(
    destination: string,
    checkIn: string,
    checkOut: string,
    guests: number = 1
  ): Promise<HotelOption | null> {
    const hotels = await this.searchHotels(destination, checkIn, checkOut, guests);
    return hotels.length > 0 ? hotels[0] : null;
  }
}

