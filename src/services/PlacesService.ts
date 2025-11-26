import axios from 'axios';
import { config } from '../config';
import { getRedisClient } from '../db/redis';
import { logger } from '../utils/logger';
import { Activity } from '../types';

export interface Place {
  name: string;
  type: string;
  location: string;
  rating: number;
  cost: number;
  description: string;
  openingHours?: string;
}

export class PlacesService {
  private readonly cacheTTL = 7200; // 2 hours

  /**
   * Get popular places/attractions in a destination
   * Uses mock data if API key is not configured
   */
  async getPlaces(destination: string, preferences?: {
    food?: string[];
    nature?: boolean;
    nightlife?: boolean;
    culture?: boolean;
    adventure?: boolean;
    relaxation?: boolean;
  }): Promise<Place[]> {
    const cacheKey = `places:${destination}:${JSON.stringify(preferences || {})}`;

    try {
      // Check cache first
      const redis = getRedisClient();
      const cached = await redis.get(cacheKey);
      if (cached) {
        logger.debug(`Places cache hit for ${destination}`);
        return JSON.parse(cached);
      }

      let places: Place[];

      if (config.externalApis.places) {
        // Real API integration would go here
        places = await this.fetchMockPlaces(destination, preferences);
      } else {
        places = await this.fetchMockPlaces(destination, preferences);
      }

      // Cache the result
      await redis.setEx(cacheKey, this.cacheTTL, JSON.stringify(places));

      return places;
    } catch (error) {
      logger.error('Error fetching places:', error);
      return this.fetchMockPlaces(destination, preferences);
    }
  }

  private async fetchMockPlaces(
    destination: string,
    preferences?: {
      food?: string[];
      nature?: boolean;
      nightlife?: boolean;
      culture?: boolean;
      adventure?: boolean;
      relaxation?: boolean;
    }
  ): Promise<Place[]> {
    // Simulate API delay
    await new Promise((resolve) => setTimeout(resolve, 100));

    const allPlaces: Place[] = [];

    // Culture places
    if (!preferences || preferences.culture !== false) {
      allPlaces.push(
        {
          name: `${destination} Museum`,
          type: 'museum',
          location: 'City Center',
          rating: 4.5,
          cost: 15,
          description: 'Explore the rich history and culture',
          openingHours: '9:00 AM - 5:00 PM',
        },
        {
          name: 'Historic Old Town',
          type: 'historic',
          location: 'Downtown',
          rating: 4.7,
          cost: 0,
          description: 'Walk through historic streets and architecture',
        }
      );
    }

    // Nature places
    if (!preferences || preferences.nature !== false) {
      allPlaces.push(
        {
          name: 'National Park',
          type: 'nature',
          location: 'Outskirts',
          rating: 4.8,
          cost: 10,
          description: 'Beautiful natural landscapes and hiking trails',
          openingHours: '6:00 AM - 8:00 PM',
        },
        {
          name: 'Botanical Gardens',
          type: 'nature',
          location: 'City Park',
          rating: 4.4,
          cost: 8,
          description: 'Stunning gardens and plant collections',
        }
      );
    }

    // Food places
    if (!preferences || preferences.food?.length !== 0) {
      allPlaces.push(
        {
          name: 'Local Food Market',
          type: 'food',
          location: 'Market District',
          rating: 4.6,
          cost: 25,
          description: 'Experience local cuisine and flavors',
          openingHours: '8:00 AM - 8:00 PM',
        },
        {
          name: 'Fine Dining Restaurant',
          type: 'food',
          location: 'Upscale District',
          rating: 4.9,
          cost: 80,
          description: 'Gourmet dining experience',
          openingHours: '6:00 PM - 11:00 PM',
        }
      );
    }

    // Nightlife places
    if (!preferences || preferences.nightlife !== false) {
      allPlaces.push(
        {
          name: 'Rooftop Bar',
          type: 'nightlife',
          location: 'Downtown',
          rating: 4.3,
          cost: 30,
          description: 'Stunning views and cocktails',
          openingHours: '6:00 PM - 2:00 AM',
        },
        {
          name: 'Live Music Venue',
          type: 'nightlife',
          location: 'Entertainment District',
          rating: 4.5,
          cost: 20,
          description: 'Local bands and vibrant atmosphere',
          openingHours: '8:00 PM - 1:00 AM',
        }
      );
    }

    // Adventure places
    if (!preferences || preferences.adventure !== false) {
      allPlaces.push(
        {
          name: 'Adventure Park',
          type: 'adventure',
          location: 'Outskirts',
          rating: 4.7,
          cost: 45,
          description: 'Ziplining, rock climbing, and outdoor activities',
          openingHours: '9:00 AM - 6:00 PM',
        }
      );
    }

    // Relaxation places
    if (!preferences || preferences.relaxation !== false) {
      allPlaces.push(
        {
          name: 'Spa & Wellness Center',
          type: 'relaxation',
          location: 'Resort Area',
          rating: 4.8,
          cost: 100,
          description: 'Massage, sauna, and relaxation treatments',
          openingHours: '10:00 AM - 8:00 PM',
        },
        {
          name: 'Beach',
          type: 'relaxation',
          location: 'Coast',
          rating: 4.6,
          cost: 0,
          description: 'Beautiful beach for sunbathing and swimming',
        }
      );
    }

    return allPlaces;
  }

  /**
   * Convert places to activities for itinerary
   */
  placesToActivities(places: Place[], day: number, date: string): Activity[] {
    return places.map((place, index) => ({
      name: place.name,
      type: place.type,
      location: place.location,
      startTime: `${9 + index * 2}:00`,
      endTime: `${11 + index * 2}:00`,
      cost: place.cost,
      description: place.description,
    }));
  }
}

