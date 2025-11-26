import { BaseAgent } from './base-agent';
import { AgentResult, UserPreferences, Itinerary } from '../types';

const SYSTEM_PROMPT = `You are a personalization expert for VoyageCore.

Your role is to filter and adapt itineraries based on user's personal preferences:
- Travel style (budget, moderate, luxury)
- Interests (culture, food, adventure, relaxation, etc.)
- Pace (relaxed, moderate, packed)
- Dietary restrictions
- Accommodation preferences
- Past trip patterns and feedback

Provide personalized recommendations and adjustments.

Response format:
{
  "adjustments": [
    {
      "type": "string",
      "description": "string",
      "reason": "string"
    }
  ],
  "personalizedItinerary": { ... },
  "insights": ["string"]
}`;

export class PreferencesFilterAgent extends BaseAgent {
  constructor() {
    super('PreferencesFilter', SYSTEM_PROMPT);
  }

  async execute(context: {
    userId: string;
    tripId?: string;
    itinerary: Itinerary;
    userPreferences: UserPreferences;
    pastTrips?: string[];
  }): Promise<AgentResult> {
    const itineraryJson = JSON.stringify(context.itinerary, null, 2);

    const prompt = `Personalize the following itinerary based on user preferences:

Itinerary:
${itineraryJson}

User Preferences:
- Travel Style: ${context.userPreferences.travelStyle || 'moderate'}
- Interests: ${context.userPreferences.interests?.join(', ') || 'general'}
- Pace: ${context.userPreferences.pace || 'moderate'}
- Accommodation: ${context.userPreferences.accommodation || 'hotel'}
- Dietary: ${context.userPreferences.dietary?.join(', ') || 'none'}
- Language: ${context.userPreferences.language || 'not specified'}

${context.pastTrips ? `Past Trips: ${context.pastTrips.join(', ')}` : ''}

Analyze and adjust the itinerary to better match the user's preferences and past behavior.`;

    return await this.executeWithAI(prompt, {
      userId: context.userId,
      tripId: context.tripId,
      jsonMode: true,
      temperature: 0.7,
      maxTokens: 8000,
    });
  }
}

export const preferencesFilterAgent = new PreferencesFilterAgent();

