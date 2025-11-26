import { BaseAgent } from './base-agent';
import { AgentContext, AgentResult } from '../types';
import { flightProvider, hotelProvider, currencyProvider } from '../providers';

const SYSTEM_PROMPT = `You are a pricing analysis expert for VoyageCore.

Your role is to analyze and provide pricing information for:
- Flights (if available)
- Hotels and accommodations
- Currency conversion rates
- Budget allocation recommendations
- Cost-saving tips

Provide pricing insights in structured JSON format.

Response format:
{
  "flights": {
    "available": boolean,
    "averagePrice": number,
    "currency": "string",
    "recommendations": ["string"]
  },
  "hotels": {
    "available": boolean,
    "averagePricePerNight": number,
    "currency": "string",
    "recommendations": ["string"]
  },
  "budgetAllocation": {
    "accommodation": number,
    "food": number,
    "activities": number,
    "transport": number,
    "miscellaneous": number
  },
  "currencyInfo": {
    "local": "string",
    "exchangeRate": number,
    "tips": ["string"]
  }
}`;

export class PricingAgent extends BaseAgent {
  constructor() {
    super('PricingAgent', SYSTEM_PROMPT);
  }

  async execute(context: AgentContext): Promise<AgentResult> {
    // Try to get real pricing data
    let flightData = null;
    let hotelData = null;
    let currencyData = null;

    try {
      // Attempt to get currency conversion
      currencyData = await currencyProvider.convert(
        context.budget.currency,
        'USD',
        context.budget.amount
      );
    } catch (error) {
      // Continue without currency data
    }

    const prompt = `Analyze pricing for a trip to ${context.destination}

Travel dates: ${context.dateRange.start.toDateString()} to ${context.dateRange.end.toDateString()}
Number of travelers: ${context.travelers}
Total budget: ${context.budget.amount} ${context.budget.currency}
Travel style: ${context.preferences.travelStyle || 'moderate'}

${currencyData ? `Exchange rate: 1 ${currencyData.from} = ${currencyData.rate} ${currencyData.to}` : ''}

Provide comprehensive pricing analysis and budget allocation recommendations.`;

    return await this.executeWithAI(prompt, {
      userId: context.userId,
      tripId: context.tripId,
      jsonMode: true,
      temperature: 0.5,
    });
  }
}

export const pricingAgent = new PricingAgent();

