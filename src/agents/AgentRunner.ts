import { DestinationAnalyzerAgent } from './DestinationAnalyzerAgent';
import { FlightHotelPriceAgent } from './FlightHotelPriceAgent';
import { ItineraryGeneratorAgent } from './ItineraryGeneratorAgent';
import { ConstraintValidatorAgent } from './ConstraintValidatorAgent';
import { OptimizerAgent } from './OptimizerAgent';
import {
  DestinationAnalyzerInput,
  FlightHotelPriceInput,
  ItineraryGeneratorInput,
  ConstraintValidatorInput,
  OptimizerInput,
  DayPlan,
  TripPreferences,
} from '../types';
import { logger } from '../utils/logger';
import mongoose from 'mongoose';

export interface AgentPipelineResult {
  destinationAnalysis: unknown;
  flightHotelPrices: unknown;
  itinerary: DayPlan[];
  validation: unknown;
  optimizedItinerary: DayPlan[];
  totalCost: number;
}

export class AgentRunner {
  private destinationAnalyzer: DestinationAnalyzerAgent;
  private flightHotelPrice: FlightHotelPriceAgent;
  private itineraryGenerator: ItineraryGeneratorAgent;
  private constraintValidator: ConstraintValidatorAgent;
  private optimizer: OptimizerAgent;

  constructor() {
    this.destinationAnalyzer = new DestinationAnalyzerAgent();
    this.flightHotelPrice = new FlightHotelPriceAgent();
    this.itineraryGenerator = new ItineraryGeneratorAgent();
    this.constraintValidator = new ConstraintValidatorAgent();
    this.optimizer = new OptimizerAgent();
  }

  /**
   * Run the complete agent pipeline
   */
  async runPipeline(
    tripId: mongoose.Types.ObjectId,
    params: {
      origin: string;
      destination: string;
      startDate: string;
      endDate: string;
      budget: number;
      preferences: TripPreferences;
      passengers?: number;
    }
  ): Promise<AgentPipelineResult> {
    logger.info(`Starting agent pipeline for trip ${tripId}`);

    try {
      // Step 1: Destination Analyzer
      logger.info('Step 1: Running Destination Analyzer Agent');
      const destinationInput: DestinationAnalyzerInput = {
        destination: params.destination,
        travelDates: {
          start: params.startDate,
          end: params.endDate,
        },
      };
      const destinationResult = await this.destinationAnalyzer.execute(destinationInput, tripId);
      const destinationAnalysis = destinationResult.data;

      // Step 2: Flight + Hotel Price Agent
      logger.info('Step 2: Running Flight + Hotel Price Agent');
      const flightHotelInput: FlightHotelPriceInput = {
        origin: params.origin,
        destination: params.destination,
        dates: {
          departure: params.startDate,
          return: params.endDate,
        },
        passengers: params.passengers || 1,
      };
      const flightHotelResult = await this.flightHotelPrice.execute(flightHotelInput, tripId);
      const flightHotelPrices = flightHotelResult.data;

      // Step 3: Itinerary Generator
      logger.info('Step 3: Running Itinerary Generator Agent');
      const duration = Math.ceil(
        (new Date(params.endDate).getTime() - new Date(params.startDate).getTime()) /
          (1000 * 60 * 60 * 24)
      );

      const itineraryInput: ItineraryGeneratorInput = {
        destination: params.destination,
        duration,
        preferences: params.preferences,
        budget: params.budget,
        availableActivities: [], // Will be populated by PlacesService
      };
      const itineraryResult = await this.itineraryGenerator.execute(itineraryInput, tripId);
      const itineraryData = itineraryResult.data as {
        itinerary: DayPlan[];
        totalCost: number;
        recommendations: string[];
      };
      let itinerary = itineraryData.itinerary;

      // Step 4: Constraint Validator
      logger.info('Step 4: Running Constraint Validator Agent');
      const validatorInput: ConstraintValidatorInput = {
        itinerary,
        budget: params.budget,
        preferences: params.preferences,
      };
      const validatorResult = await this.constraintValidator.execute(validatorInput, tripId);
      const validation = validatorResult.data;

      // If validation fails, log warnings but continue
      const validationData = validation as { isValid: boolean; violations: unknown[] };
      if (!validationData.isValid) {
        logger.warn('Itinerary validation found issues:', validationData.violations);
      }

      // Step 5: Optimizer
      logger.info('Step 5: Running Optimizer Agent');
      const optimizerInput: OptimizerInput = {
        itinerary,
        preferences: params.preferences,
        budget: params.budget,
      };
      const optimizerResult = await this.optimizer.execute(optimizerInput, tripId);
      const optimizerData = optimizerResult.data as OptimizerInput & {
        optimizedItinerary: DayPlan[];
        costSavings: number;
      };
      const optimizedItinerary = optimizerData.optimizedItinerary || itinerary;

      // Calculate final total cost
      const totalCost = optimizedItinerary.reduce((sum, day) => sum + day.totalCost, 0);

      logger.info(`Agent pipeline completed for trip ${tripId}`);

      return {
        destinationAnalysis,
        flightHotelPrices,
        itinerary: optimizedItinerary,
        validation,
        optimizedItinerary,
        totalCost,
      };
    } catch (error) {
      logger.error(`Agent pipeline failed for trip ${tripId}:`, error);
      throw error;
    }
  }
}

