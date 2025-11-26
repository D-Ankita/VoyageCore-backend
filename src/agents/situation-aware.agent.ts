import { BaseAgent } from './base-agent';
import { AgentResult } from '../types';
import { weatherProvider } from '../providers';

const SYSTEM_PROMPT = `You are a real-time situation awareness expert for VoyageCore.

Your role is to provide live, context-aware travel assistance based on:
- Current location and time
- Real-time weather conditions
- Live traffic and transit updates
- Current itinerary status
- User's immediate needs and queries
- Safety and emergency situations

Provide actionable, immediate responses to travelers' real-time needs.

Response format:
{
  "response": "string",
  "suggestions": ["string"],
  "alerts": ["string"],
  "nextSteps": ["string"],
  "urgent": boolean
}`;

export class SituationAwareAgent extends BaseAgent {
  constructor() {
    super('SituationAware', SYSTEM_PROMPT);
  }

  async execute(context: {
    userId: string;
    tripId?: string;
    currentLocation?: { lat: number; lng: number };
    currentTime: Date;
    query: string;
    itineraryContext?: string;
    weatherData?: unknown;
  }): Promise<AgentResult> {
    let weatherInfo = '';
    
    if (context.currentLocation) {
      try {
        const weather = await weatherProvider.getCurrentWeather(context.currentLocation);
        weatherInfo = `\n\nCurrent Weather:
- Temperature: ${weather.temperature}°C (feels like ${weather.feelsLike}°C)
- Condition: ${weather.condition}
- Humidity: ${weather.humidity}%
- Wind Speed: ${weather.windSpeed} m/s`;
      } catch (error) {
        // Continue without weather
      }
    }

    const prompt = `Current Situation:
Time: ${context.currentTime.toLocaleString()}
${context.currentLocation ? `Location: ${context.currentLocation.lat}, ${context.currentLocation.lng}` : 'Location: Not provided'}
${weatherInfo}

${context.itineraryContext ? `Current Itinerary Context:\n${context.itineraryContext}` : ''}

User Query: ${context.query}

Provide immediate, actionable assistance based on the current situation.`;

    return await this.executeWithAI(prompt, {
      userId: context.userId,
      tripId: context.tripId,
      jsonMode: true,
      temperature: 0.7,
    });
  }
}

export const situationAwareAgent = new SituationAwareAgent();

