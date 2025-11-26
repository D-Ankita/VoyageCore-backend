import { BaseProvider } from './base-provider';
import config from '../config';
import { PlaceDetails } from '../types';

interface GooglePlaceResponse {
  result: {
    place_id: string;
    name: string;
    formatted_address: string;
    geometry: {
      location: {
        lat: number;
        lng: number;
      };
    };
    rating?: number;
    price_level?: number;
    types?: string[];
    photos?: Array<{
      photo_reference: string;
    }>;
    opening_hours?: {
      open_now: boolean;
      periods?: Array<{
        open: { day: number; time: string };
        close: { day: number; time: string };
      }>;
    };
    reviews?: Array<{
      author_name: string;
      rating: number;
      text: string;
      time: number;
    }>;
  };
}

interface GooglePlacesSearchResponse {
  results: Array<{
    place_id: string;
    name: string;
    formatted_address: string;
    geometry: {
      location: {
        lat: number;
        lng: number;
      };
    };
    rating?: number;
    types?: string[];
  }>;
}

interface GoogleDistanceMatrixResponse {
  rows: Array<{
    elements: Array<{
      distance: {
        value: number;
        text: string;
      };
      duration: {
        value: number;
        text: string;
      };
      status: string;
    }>;
  }>;
}

class GoogleMapsProvider extends BaseProvider {
  constructor() {
    super(
      'https://maps.googleapis.com/maps/api',
      'Google Maps',
      config.cache.ttl.places
    );
  }

  async searchPlaces(query: string, location?: string): Promise<PlaceDetails[]> {
    const cacheKey = cacheService.generateKey('places', 'search', query, location || '');

    const params: Record<string, string> = {
      query,
      key: config.providers.googleMaps.apiKey,
    };

    if (location) {
      params.location = location;
    }

    const response = await this.request<GooglePlacesSearchResponse>(
      {
        url: '/place/textsearch/json',
        method: 'GET',
        params,
      },
      cacheKey
    );

    return response.results.map(this.normalizePlace);
  }

  async getPlaceDetails(placeId: string): Promise<PlaceDetails> {
    const cacheKey = cacheService.generateKey('places', 'details', placeId);

    const response = await this.request<GooglePlaceResponse>(
      {
        url: '/place/details/json',
        method: 'GET',
        params: {
          place_id: placeId,
          key: config.providers.googleMaps.apiKey,
          fields: 'place_id,name,formatted_address,geometry,rating,price_level,types,photos,opening_hours,reviews',
        },
      },
      cacheKey
    );

    return this.normalizePlaceDetails(response.result);
  }

  async getDistance(
    origins: string[],
    destinations: string[],
    mode: 'driving' | 'walking' | 'transit' = 'driving'
  ): Promise<{ distance: number; duration: number }> {
    const response = await this.request<GoogleDistanceMatrixResponse>({
      url: '/distancematrix/json',
      method: 'GET',
      params: {
        origins: origins.join('|'),
        destinations: destinations.join('|'),
        mode,
        key: config.providers.googleMaps.apiKey,
      },
    });

    const element = response.rows[0]?.elements[0];
    if (element && element.status === 'OK') {
      return {
        distance: element.distance.value, // meters
        duration: element.duration.value, // seconds
      };
    }

    throw new Error('Unable to calculate distance');
  }

  async getNearbyPlaces(
    location: { lat: number; lng: number },
    radius: number,
    type?: string
  ): Promise<PlaceDetails[]> {
    const cacheKey = cacheService.generateKey(
      'places',
      'nearby',
      `${location.lat},${location.lng}`,
      String(radius),
      type || ''
    );

    const params: Record<string, string | number> = {
      location: `${location.lat},${location.lng}`,
      radius,
      key: config.providers.googleMaps.apiKey,
    };

    if (type) {
      params.type = type;
    }

    const response = await this.request<GooglePlacesSearchResponse>(
      {
        url: '/place/nearbysearch/json',
        method: 'GET',
        params,
      },
      cacheKey
    );

    return response.results.map(this.normalizePlace);
  }

  private normalizePlace(place: GooglePlacesSearchResponse['results'][0]): PlaceDetails {
    return {
      placeId: place.place_id,
      name: place.name,
      address: place.formatted_address,
      coordinates: {
        lat: place.geometry.location.lat,
        lng: place.geometry.location.lng,
      },
      rating: place.rating,
      types: place.types,
    };
  }

  private normalizePlaceDetails(place: GooglePlaceResponse['result']): PlaceDetails {
    return {
      placeId: place.place_id,
      name: place.name,
      address: place.formatted_address,
      coordinates: {
        lat: place.geometry.location.lat,
        lng: place.geometry.location.lng,
      },
      rating: place.rating,
      priceLevel: place.price_level,
      types: place.types,
      photos: place.photos?.map((p) => p.photo_reference),
      openingHours: place.opening_hours
        ? {
            openNow: place.opening_hours.open_now,
            periods: place.opening_hours.periods,
          }
        : undefined,
      reviews: place.reviews?.map((r) => ({
        author: r.author_name,
        rating: r.rating,
        text: r.text,
        time: new Date(r.time * 1000),
      })),
    };
  }
}

export const googleMapsProvider = new GoogleMapsProvider();
export default googleMapsProvider;

