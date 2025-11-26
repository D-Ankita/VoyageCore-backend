import { BaseAgent } from './base-agent';
import { AgentContext, AgentResult, ItineraryGeneration } from '../types';
import { googleMapsProvider, weatherProvider } from '../providers';

const SYSTEM_PROMPT = `You are an expert itinerary generator for VoyageCore.

Create detailed, day-by-day travel itineraries that include:
- Daily activities with specific timings
- Mix of attractions, restaurants, and experiences
- Realistic travel times between locations
- Cost estimates for each activity
- Accommodation suggestions
- Transportation details

Consider:
- Travel pace (relaxed, moderate, packed)
- Budget constraints
- Weather conditions
- Opening hours and best times to visit
- Logical geographical flow to minimize travel time

Response format:
{
  "itinerary": {
    "days": [
      {
        "day": number,
        "date": "string",
        "activities": [
          {
            "id": "string",
            "name": "string",
            "type": "attraction|restaurant|transport|accommodation|custom",
            "location": {
              "name": "string",
              "address": "string",
              "coordinates": { "lat": number, "lng": number }
            },
            "startTime": "HH:mm",
            "endTime": "HH:mm",
            "duration": number,
            "cost": number,
            "description": "string"
          }
        ],
        "estimatedCost": number
      }
    ],
    "generatedAt": "string",
    "version": 1
  },
  "summary": "string",
  "highlights": ["string"],
  "warnings": ["string"]
}`;

export class ItineraryGeneratorAgent extends BaseAgent {
  constructor() {
    super('ItineraryGenerator', SYSTEM_PROMPT);
  }

  async execute(context: AgentContext): Promise<AgentResult> {
    // Get popular places in the destination
    let placesInfo = '';
    try {
      const places = await googleMapsProvider.searchPlaces(context.destination);
      if (places.length > 0) {
        placesInfo = `\n\nTop attractions found:\n${places.slice(0, 10).map((p) => `- ${p.name} (Rating: ${p.rating || 'N/A'})`).join('\n')}`;
      }
    } catch (error) {
      // Continue without places data
    }

    const durationDays = Math.ceil(
      (context.dateRange.end.getTime() - context.dateRange.start.getTime()) / (1000 * 60 * 60 * 24)
    );

    const prompt = `Generate a comprehensive ${durationDays}-day itinerary for ${context.destination}

Trip Details:
- Start Date: ${context.dateRange.start.toDateString()}
- End Date: ${context.dateRange.end.toDateString()}
- Duration: ${durationDays} days
- Travelers: ${context.travelers}
- Budget: ${context.budget.amount} ${context.budget.currency} (${Math.round(context.budget.amount / durationDays)} per day)

Preferences:
- Travel Style: ${context.preferences.travelStyle || 'moderate'}
- Pace: ${context.preferences.pace || 'moderate'}
- Interests: ${context.preferences.interests?.join(', ') || 'general sightseeing'}
- Dietary: ${context.preferences.dietary?.join(', ') || 'none specified'}

${context.constraints?.mustVisit ? `Must Visit: ${context.constraints.mustVisit.join(', ')}` : ''}
${context.constraints?.avoid ? `Avoid: ${context.constraints.avoid.join(', ')}` : ''}
${placesInfo}

Generate a detailed, realistic, and well-paced itinerary with specific activities, timings, and cost estimates.`;

    return await this.executeWithAI(prompt, {
      userId: context.userId,
      tripId: context.tripId,
      jsonMode: true,
      temperature: 0.8,
      maxTokens: 8000,
    });
  }
}

export const itineraryGeneratorAgent = new ItineraryGeneratorAgent();

