import { BaseAgent } from './base-agent';
import { AgentResult, Itinerary } from '../types';

const SYSTEM_PROMPT = `You are a constraint validation expert for VoyageCore.

Your role is to validate itineraries against user constraints and requirements:
- Verify all "must visit" locations are included
- Ensure "avoid" locations are excluded
- Check budget compliance
- Validate accessibility requirements
- Verify timing and logistics are realistic
- Check for conflicts or issues

Provide validation results in structured JSON format.

Response format:
{
  "valid": boolean,
  "violations": [
    {
      "type": "string",
      "severity": "low|medium|high",
      "description": "string",
      "suggestion": "string"
    }
  ],
  "warnings": ["string"],
  "score": number (0-100)
}`;

export class ConstraintValidatorAgent extends BaseAgent {
  constructor() {
    super('ConstraintValidator', SYSTEM_PROMPT);
  }

  async execute(context: {
    userId: string;
    tripId?: string;
    itinerary: Itinerary;
    constraints: {
      mustVisit?: string[];
      avoid?: string[];
      budget: { amount: number; currency: string };
      accessibility?: boolean;
    };
  }): Promise<AgentResult> {
    const totalCost = context.itinerary.days.reduce(
      (sum, day) => sum + day.estimatedCost,
      0
    );

    const activities = context.itinerary.days.flatMap((day) =>
      day.activities.map((a) => a.name)
    );

    const prompt = `Validate the following itinerary against constraints:

Total Itinerary Cost: ${totalCost}
Budget: ${context.constraints.budget.amount} ${context.constraints.budget.currency}

Activities Included: ${activities.join(', ')}

Constraints:
${context.constraints.mustVisit ? `Must Visit: ${context.constraints.mustVisit.join(', ')}` : 'None'}
${context.constraints.avoid ? `Must Avoid: ${context.constraints.avoid.join(', ')}` : 'None'}
${context.constraints.accessibility ? 'Accessibility Required: Yes' : ''}

Validate the itinerary and identify any violations, warnings, or issues. Provide a validation score.`;

    return await this.executeWithAI(prompt, {
      userId: context.userId,
      tripId: context.tripId,
      jsonMode: true,
      temperature: 0.3,
    });
  }
}

export const constraintValidatorAgent = new ConstraintValidatorAgent();

