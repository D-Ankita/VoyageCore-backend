import { BaseAgent } from './BaseAgent';
import {
  AgentInput,
  AgentOutput,
  OptimizerInput,
  OptimizerOutput,
  DayPlan,
  Activity,
} from '../types';
import { logger } from '../utils/logger';

export class OptimizerAgent extends BaseAgent {
  protected agentName = 'Optimizer';

  protected async run(input: AgentInput): Promise<AgentOutput> {
    const data = input as OptimizerInput;

    logger.info('Optimizing itinerary');

    const improvements: string[] = [];
    let costSavings = 0;
    const timeOptimizations: string[] = [];

    // Create optimized copy of itinerary
    const optimizedItinerary: DayPlan[] = data.itinerary.map((day) => ({
      ...day,
      activities: [...day.activities],
    }));

    // Optimize by grouping activities by location
    optimizedItinerary.forEach((day) => {
      const locationGroups = this.groupByLocation(day.activities);
      const optimized = this.optimizeActivityOrder(locationGroups);

      if (optimized.length !== day.activities.length) {
        timeOptimizations.push(
          `Day ${day.day}: Reordered activities to minimize travel time between locations`
        );
        day.activities = optimized;
      }
    });

    // Optimize costs
    const originalCost = data.itinerary.reduce((sum, day) => sum + day.totalCost, 0);
    optimizedItinerary.forEach((day) => {
      // Suggest cheaper alternatives for expensive activities
      day.activities.forEach((activity) => {
        if (activity.cost > 50) {
          const potentialSavings = activity.cost * 0.2; // 20% savings potential
          costSavings += potentialSavings;
          improvements.push(
            `Consider cheaper alternatives for "${activity.name}" (potential savings: $${potentialSavings.toFixed(2)})`
          );
        }
      });
    });

    // Optimize time gaps
    optimizedItinerary.forEach((day) => {
      const gaps = this.findTimeGaps(day.activities);
      if (gaps.length > 0) {
        timeOptimizations.push(
          `Day ${day.day}: Found ${gaps.length} time gaps that could be filled with additional activities`
        );
      }
    });

    // Update total costs
    optimizedItinerary.forEach((day) => {
      day.totalCost = day.activities.reduce((sum, activity) => sum + activity.cost, 0);
    });

    const optimizedCost = optimizedItinerary.reduce((sum, day) => sum + day.totalCost, 0);
    const actualCostSavings = originalCost - optimizedCost;

    if (actualCostSavings > 0) {
      improvements.push(`Total cost reduced by $${actualCostSavings.toFixed(2)}`);
    }

    // Add general improvements
    improvements.push('Consider booking activities in advance for better prices');
    improvements.push('Look for combo tickets or city passes for multiple attractions');

    const output: OptimizerOutput = {
      optimizedItinerary,
      improvements,
      costSavings: actualCostSavings,
      timeOptimizations,
    };

    return {
      success: true,
      data: output,
      metadata: {
        originalCost,
        optimizedCost,
        improvementsCount: improvements.length,
        optimizedAt: new Date().toISOString(),
      },
    };
  }

  private groupByLocation(activities: Activity[]): Map<string, Activity[]> {
    const groups = new Map<string, Activity[]>();

    activities.forEach((activity) => {
      const location = activity.location;
      if (!groups.has(location)) {
        groups.set(location, []);
      }
      groups.get(location)!.push(activity);
    });

    return groups;
  }

  private optimizeActivityOrder(locationGroups: Map<string, Activity[]>): Activity[] {
    const optimized: Activity[] = [];
    const locations = Array.from(locationGroups.keys());

    // Simple optimization: group activities by location
    locations.forEach((location) => {
      const activities = locationGroups.get(location) || [];
      optimized.push(...activities);
    });

    return optimized;
  }

  private findTimeGaps(activities: Activity[]): Array<{ start: string; end: string }> {
    const gaps: Array<{ start: string; end: string }> = [];
    const sorted = [...activities].sort((a, b) => a.startTime.localeCompare(b.startTime));

    for (let i = 0; i < sorted.length - 1; i++) {
      const currentEnd = sorted[i].endTime;
      const nextStart = sorted[i + 1].startTime;

      if (currentEnd < nextStart) {
        gaps.push({ start: currentEnd, end: nextStart });
      }
    }

    return gaps;
  }
}

