import { BaseAgent } from './BaseAgent';
import {
  AgentInput,
  AgentOutput,
  ItineraryGeneratorInput,
  ItineraryGeneratorOutput,
  DayPlan,
  Activity,
} from '../types';
import { PlacesService } from '../services/PlacesService';
import { logger } from '../utils/logger';

export class ItineraryGeneratorAgent extends BaseAgent {
  protected agentName = 'ItineraryGenerator';
  private placesService: PlacesService;

  constructor() {
    super();
    this.placesService = new PlacesService();
  }

  protected async run(input: AgentInput): Promise<AgentOutput> {
    const data = input as ItineraryGeneratorInput;

    logger.info(
      `Generating itinerary for ${data.destination} (${data.duration} days)`
    );

    // Get available places/activities
    const places = await this.placesService.getPlaces(data.destination, data.preferences);

    // Filter activities based on preferences
    const filteredActivities = this.filterActivitiesByPreferences(
      data.availableActivities || [],
      data.preferences
    );

    // Generate day-by-day itinerary
    const itinerary = this.generateDayPlans(
      data.destination,
      data.duration,
      filteredActivities,
      places
    );

    // Calculate total cost
    const totalCost = itinerary.reduce((sum, day) => sum + day.totalCost, 0);

    // Generate recommendations
    const recommendations = this.generateRecommendations(
      data.destination,
      data.duration,
      data.preferences
    );

    const output: ItineraryGeneratorOutput = {
      itinerary,
      totalCost,
      recommendations,
    };

    return {
      success: true,
      data: output,
      metadata: {
        destination: data.destination,
        duration: data.duration,
        activitiesCount: filteredActivities.length,
        generatedAt: new Date().toISOString(),
      },
    };
  }

  private filterActivitiesByPreferences(
    activities: Activity[],
    preferences: ItineraryGeneratorInput['preferences']
  ): Activity[] {
    if (!preferences) return activities;

    return activities.filter((activity) => {
      if (preferences.food && preferences.food.length > 0 && activity.type === 'food') {
        return true;
      }
      if (preferences.nature && activity.type === 'nature') return true;
      if (preferences.nightlife && activity.type === 'nightlife') return true;
      if (preferences.culture && activity.type === 'culture') return true;
      if (preferences.adventure && activity.type === 'adventure') return true;
      if (preferences.relaxation && activity.type === 'relaxation') return true;

      // Include if no specific preferences or activity matches general categories
      return true;
    });
  }

  private generateDayPlans(
    destination: string,
    duration: number,
    activities: Activity[],
    places: unknown[]
  ): DayPlan[] {
    const itinerary: DayPlan[] = [];
    const startDate = new Date();
    startDate.setDate(startDate.getDate() + 1); // Start tomorrow

    // Distribute activities across days
    const activitiesPerDay = Math.ceil(activities.length / duration);
    let activityIndex = 0;

    for (let day = 1; day <= duration; day++) {
      const currentDate = new Date(startDate);
      currentDate.setDate(currentDate.getDate() + day - 1);

      const dayActivities: Activity[] = [];
      let dayCost = 0;

      // Assign 2-4 activities per day
      const numActivities = Math.min(
        2 + Math.floor(Math.random() * 3),
        activities.length - activityIndex
      );

      for (let i = 0; i < numActivities && activityIndex < activities.length; i++) {
        const activity = activities[activityIndex];
        dayActivities.push({
          ...activity,
          startTime: `${9 + i * 2}:00`,
          endTime: `${11 + i * 2}:00`,
        });
        dayCost += activity.cost;
        activityIndex++;
      }

      itinerary.push({
        day,
        date: currentDate.toISOString().split('T')[0],
        activities: dayActivities,
        totalCost: dayCost,
        notes: this.generateDayNotes(day, destination, dayActivities),
      });
    }

    return itinerary;
  }

  private generateDayNotes(day: number, destination: string, activities: Activity[]): string {
    const activityTypes = activities.map((a) => a.type).join(', ');
    return `Day ${day} in ${destination}: Explore ${activityTypes} activities. Remember to stay hydrated and take breaks.`;
  }

  private generateRecommendations(
    destination: string,
    duration: number,
    preferences: ItineraryGeneratorInput['preferences']
  ): string[] {
    const recommendations: string[] = [];

    recommendations.push(`Plan for ${duration} days in ${destination}`);
    recommendations.push('Book accommodations in advance');
    recommendations.push('Check local weather forecast');

    if (preferences?.food && preferences.food.length > 0) {
      recommendations.push('Make restaurant reservations for popular dining spots');
    }

    if (preferences?.adventure) {
      recommendations.push('Ensure you have appropriate gear for adventure activities');
    }

    if (preferences?.culture) {
      recommendations.push('Research local customs and cultural sites');
    }

    recommendations.push('Keep some flexibility in your schedule for spontaneous discoveries');

    return recommendations;
  }
}

