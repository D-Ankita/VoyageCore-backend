import { BaseAgent } from './BaseAgent';
import {
  AgentInput,
  AgentOutput,
  ConstraintValidatorInput,
  ConstraintValidatorOutput,
  DayPlan,
} from '../types';
import { logger } from '../utils/logger';

export class ConstraintValidatorAgent extends BaseAgent {
  protected agentName = 'ConstraintValidator';

  protected async run(input: AgentInput): Promise<AgentOutput> {
    const data = input as ConstraintValidatorInput;

    logger.info('Validating itinerary constraints');

    const violations: ConstraintValidatorOutput['violations'] = [];
    const suggestions: string[] = [];

    // Validate budget
    const totalCost = data.itinerary.reduce((sum, day) => sum + day.totalCost, 0);
    if (totalCost > data.budget) {
      violations.push({
        type: 'budget',
        message: `Total cost ($${totalCost}) exceeds budget ($${data.budget})`,
        severity: 'error',
      });
      suggestions.push('Consider reducing number of activities or choosing cheaper options');
    } else if (totalCost > data.budget * 0.9) {
      violations.push({
        type: 'budget',
        message: `Total cost ($${totalCost}) is close to budget limit ($${data.budget})`,
        severity: 'warning',
      });
      suggestions.push('Consider setting aside some buffer for unexpected expenses');
    }

    // Validate time constraints
    data.itinerary.forEach((day, index) => {
      // Check for overlapping activities
      const sortedActivities = [...day.activities].sort(
        (a, b) => a.startTime.localeCompare(b.startTime)
      );

      for (let i = 0; i < sortedActivities.length - 1; i++) {
        const current = sortedActivities[i];
        const next = sortedActivities[i + 1];

        if (current.endTime >= next.startTime) {
          violations.push({
            type: 'time',
            message: `Day ${day.day}: Activity "${current.name}" overlaps with "${next.name}"`,
            severity: 'error',
          });
          suggestions.push(`Adjust timing for activities on day ${day.day}`);
        }
      }

      // Check for too many activities in a day
      if (day.activities.length > 6) {
        violations.push({
          type: 'time',
          message: `Day ${day.day}: Too many activities (${day.activities.length}) may be exhausting`,
          severity: 'warning',
        });
        suggestions.push(`Consider reducing activities on day ${day.day} for a more relaxed pace`);
      }
    });

    // Validate preferences
    if (data.preferences) {
      const allActivityTypes = new Set(
        data.itinerary.flatMap((day) => day.activities.map((a) => a.type))
      );

      if (data.preferences.nature && !allActivityTypes.has('nature')) {
        violations.push({
          type: 'preference',
          message: 'No nature activities found despite preference',
          severity: 'warning',
        });
        suggestions.push('Consider adding nature-related activities to your itinerary');
      }

      if (data.preferences.culture && !allActivityTypes.has('culture')) {
        violations.push({
          type: 'preference',
          message: 'No cultural activities found despite preference',
          severity: 'warning',
        });
        suggestions.push('Consider adding cultural sites or museums to your itinerary');
      }
    }

    const isValid = violations.filter((v) => v.severity === 'error').length === 0;

    const output: ConstraintValidatorOutput = {
      isValid,
      violations,
      suggestions,
    };

    return {
      success: true,
      data: output,
      metadata: {
        totalCost,
        budget: data.budget,
        violationsCount: violations.length,
        validatedAt: new Date().toISOString(),
      },
    };
  }
}

