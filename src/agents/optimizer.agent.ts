import { BaseAgent } from './base-agent';
import { AgentResult, Itinerary } from '../types';

const SYSTEM_PROMPT = `You are an itinerary optimization expert for VoyageCore.

Your role is to optimize travel itineraries by:
- Minimizing travel time between locations
- Optimizing activity sequencing based on opening hours
- Balancing daily budgets
- Adjusting pace to avoid exhaustion
- Grouping geographically close activities
- Considering weather patterns
- Improving cost efficiency

Provide optimization suggestions and an optimized itinerary.

Response format:
{
  "optimized": boolean,
  "improvements": [
    {
      "type": "routing|timing|cost|pace",
      "description": "string",
      "impact": "low|medium|high",
      "savings": { "time": number, "cost": number }
    }
  ],
  "optimizedItinerary": { ... },
  "summary": "string"
}`;

export class OptimizerAgent extends BaseAgent {
  constructor() {
    super('OptimizerAgent', SYSTEM_PROMPT);
  }

  async execute(context: {
    userId: string;
    tripId?: string;
    itinerary: Itinerary;
    optimizationGoals?: string[];
  }): Promise<AgentResult> {
    const itineraryJson = JSON.stringify(context.itinerary, null, 2);

    const prompt = `Optimize the following travel itinerary:

${itineraryJson}

Optimization Goals: ${context.optimizationGoals?.join(', ') || 'minimize travel time, optimize costs, improve pacing'}

Analyze the itinerary and provide:
1. Key optimization opportunities
2. Specific improvements with impact assessment
3. An optimized version of the itinerary
4. Summary of improvements made`;

    return await this.executeWithAI(prompt, {
      userId: context.userId,
      tripId: context.tripId,
      jsonMode: true,
      temperature: 0.6,
      maxTokens: 8000,
    });
  }
}

export const optimizerAgent = new OptimizerAgent();

