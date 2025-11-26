import { BaseAgent } from './BaseAgent';
import {
  AgentInput,
  AgentOutput,
  FlightHotelPriceInput,
  FlightHotelPriceOutput,
} from '../types';
import { FlightService } from '../services/FlightService';
import { HotelService } from '../services/HotelService';
import { logger } from '../utils/logger';

export class FlightHotelPriceAgent extends BaseAgent {
  protected agentName = 'FlightHotelPrice';
  private flightService: FlightService;
  private hotelService: HotelService;

  constructor() {
    super();
    this.flightService = new FlightService();
    this.hotelService = new HotelService();
  }

  protected async run(input: AgentInput): Promise<AgentOutput> {
    const data = input as FlightHotelPriceInput;

    logger.info(
      `Fetching flight and hotel prices: ${data.origin} to ${data.destination}`
    );

    // Fetch flights and hotels in parallel
    const [flights, hotels] = await Promise.all([
      this.flightService.searchFlights(
        data.origin,
        data.destination,
        data.dates.departure,
        data.dates.return,
        data.passengers
      ),
      this.hotelService.searchHotels(
        data.destination,
        data.dates.departure,
        data.dates.return,
        data.passengers
      ),
    ]);

    // Calculate total estimated cost
    const cheapestFlight = flights.length > 0 ? flights[0] : null;
    const cheapestHotel = hotels.length > 0 ? hotels[0] : null;

    const flightCost = cheapestFlight ? cheapestFlight.price : 0;
    const hotelCost = cheapestHotel ? cheapestHotel.price : 0;
    const totalEstimatedCost = flightCost + hotelCost;

    const output: FlightHotelPriceOutput = {
      flights: flights.slice(0, 5).map((f) => ({
        price: f.price,
        airline: f.airline,
        departureTime: f.departureTime,
        arrivalTime: f.arrivalTime,
        duration: f.duration,
      })),
      hotels: hotels.slice(0, 5).map((h) => ({
        name: h.name,
        price: h.price,
        rating: h.rating,
        location: h.location,
      })),
      totalEstimatedCost,
    };

    return {
      success: true,
      data: output,
      metadata: {
        origin: data.origin,
        destination: data.destination,
        passengers: data.passengers,
        flightOptions: flights.length,
        hotelOptions: hotels.length,
        analyzedAt: new Date().toISOString(),
      },
    };
  }
}

