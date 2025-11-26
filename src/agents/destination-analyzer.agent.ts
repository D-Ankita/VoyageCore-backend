import { BaseAgent } from './base-agent';
import { AgentContext, AgentResult, DestinationAnalysis } from '../types';
import { googleMapsProvider, weatherProvider } from '../providers';

const SYSTEM_PROMPT = `You are a destination analysis expert for VoyageCore, an AI travel planning platform.

Your role is to analyze travel destinations and provide comprehensive insights including:
- Best time to visit based on weather and seasons
- Climate information and what to expect
- Local currency and exchange considerations
- Primary language(s) spoken
- Visa requirements and entry regulations
- Safety and security information
- Top highlights and must-see attractions
- Cultural considerations and local customs

Provide accurate, up-to-date information in a structured JSON format.

Response format:
{
  "destination": "string",
  "insights": {
    "bestTimeToVisit": "string",
    "climate": "string",
    "localCurrency": "string",
    "language": "string",
    "visaRequirements": "string",
    "safety": "string",
    "highlights": ["string"]
  },
  "recommendations": ["string"]
}`;

export class DestinationAnalyzerAgent extends BaseAgent {
  constructor() {
    super('DestinationAnalyzer', SYSTEM_PROMPT);
  }

  async execute(context: AgentContext): Promise<AgentResult> {
    const prompt = `Analyze the destination: ${context.destination}

Travel dates: ${context.dateRange.start.toDateString()} to ${context.dateRange.end.toDateString()}
Number of travelers: ${context.travelers}
Budget: ${context.budget.amount} ${context.budget.currency}

Provide a comprehensive destination analysis with all relevant information for planning this trip.`;

    // Get weather forecast if possible
    try {
      const places = await googleMapsProvider.searchPlaces(context.destination);
      if (places.length > 0) {
        const weather = await weatherProvider.getCurrentWeather(places[0].coordinates);
        // Weather data can inform the analysis
      }
    } catch (error) {
      // Continue without weather data
    }

    return await this.executeWithAI(prompt, {
      userId: context.userId,
      tripId: context.tripId,
      jsonMode: true,
      temperature: 0.7,
    });
  }
}

export const destinationAnalyzerAgent = new DestinationAnalyzerAgent();

