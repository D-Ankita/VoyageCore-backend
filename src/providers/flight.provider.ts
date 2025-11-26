import { BaseProvider } from './base-provider';
import config from '../config';
import { FlightResult } from '../types';

// Note: This is a simplified implementation
// In production, you would integrate with Amadeus or Kiwi API properly

interface FlightSearchParams {
  origin: string;
  destination: string;
  departureDate: string;
  returnDate?: string;
  adults: number;
  currency?: string;
}

class FlightProvider extends BaseProvider {
  constructor() {
    super(
      'https://api.kiwi.com',
      'Kiwi Flights',
      config.cache.ttl.flights,
      {
        'apikey': config.providers.flights.kiwi.apiKey,
      }
    );
  }

  async searchFlights(params: FlightSearchParams): Promise<FlightResult[]> {
    const cacheKey = cacheService.generateKey(
      'flights',
      params.origin,
      params.destination,
      params.departureDate,
      params.returnDate || '',
      String(params.adults)
    );

    try {
      const response = await this.request<{ data: unknown[] }>(
        {
          url: '/v2/search',
          method: 'GET',
          params: {
            fly_from: params.origin,
            fly_to: params.destination,
            date_from: params.departureDate,
            date_to: params.departureDate,
            return_from: params.returnDate,
            return_to: params.returnDate,
            adults: params.adults,
            curr: params.currency || 'USD',
            limit: 10,
          },
        },
        cacheKey
      );

      // Normalize response (simplified - actual Kiwi response is more complex)
      return this.normalizeFlights(response.data);
    } catch (error) {
      // Return empty array if API fails (graceful degradation)
      return [];
    }
  }

  async getFlightPrice(flightId: string): Promise<number | null> {
    try {
      // In production, implement actual flight price lookup
      return null;
    } catch (error) {
      return null;
    }
  }

  private normalizeFlights(data: unknown[]): FlightResult[] {
    // Simplified normalization - adapt based on actual API response
    return data.map((item: any) => ({
      id: item.id || '',
      airline: item.airlines?.[0] || 'Unknown',
      flightNumber: item.flight_no || '',
      origin: item.flyFrom || '',
      destination: item.flyTo || '',
      departure: new Date(item.dTime * 1000),
      arrival: new Date(item.aTime * 1000),
      duration: item.duration?.total || 0,
      price: item.price || 0,
      currency: item.currency || 'USD',
      bookingUrl: item.deep_link || '',
    }));
  }
}

export const flightProvider = new FlightProvider();
export default flightProvider;

