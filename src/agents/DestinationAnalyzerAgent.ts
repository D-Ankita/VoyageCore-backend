import { BaseAgent } from './BaseAgent';
import {
  AgentInput,
  AgentOutput,
  DestinationAnalyzerInput,
  DestinationAnalyzerOutput,
} from '../types';
import { WeatherService } from '../services/WeatherService';
import { logger } from '../utils/logger';

export class DestinationAnalyzerAgent extends BaseAgent {
  protected agentName = 'DestinationAnalyzer';
  private weatherService: WeatherService;

  constructor() {
    super();
    this.weatherService = new WeatherService();
  }

  protected async run(input: AgentInput): Promise<AgentOutput> {
    const data = input as DestinationAnalyzerInput;

    logger.info(`Analyzing destination: ${data.destination}`);

    // Get weather information
    const seasonalWeather = await this.weatherService.getSeasonalWeather(
      data.destination,
      data.travelDates.start,
      data.travelDates.end
    );

    // Determine popularity score (mock calculation)
    const popularityScore = this.calculatePopularityScore(
      data.destination,
      seasonalWeather.season
    );

    // Generate insights
    const insights = this.generateInsights(data.destination, seasonalWeather);

    const output: DestinationAnalyzerOutput = {
      weather: {
        averageTemp: seasonalWeather.averageTemp,
        conditions: seasonalWeather.conditions,
        season: seasonalWeather.season,
      },
      popularity: {
        score: popularityScore,
        peakSeason: this.getPeakSeason(data.destination),
        recommendations: this.getRecommendations(data.destination, seasonalWeather.season),
      },
      bestTimeToVisit: this.getBestTimeToVisit(data.destination),
      insights,
    };

    return {
      success: true,
      data: output,
      metadata: {
        destination: data.destination,
        analyzedAt: new Date().toISOString(),
      },
    };
  }

  private calculatePopularityScore(destination: string, season: string): number {
    // Mock popularity calculation
    const baseScore = 70;
    const seasonMultiplier = season === 'Summer' ? 1.2 : season === 'Winter' ? 0.8 : 1.0;
    const randomVariation = Math.random() * 20 - 10; // -10 to +10

    return Math.min(100, Math.max(0, Math.round(baseScore * seasonMultiplier + randomVariation)));
  }

  private getPeakSeason(destination: string): string {
    // Mock peak season determination
    const seasons = ['Spring', 'Summer', 'Fall', 'Winter'];
    return seasons[Math.floor(Math.random() * seasons.length)];
  }

  private getBestTimeToVisit(destination: string): string {
    // Mock best time to visit
    return 'April to June and September to November';
  }

  private getRecommendations(destination: string, season: string): string[] {
    const recommendations: string[] = [];

    if (season === 'Summer') {
      recommendations.push('Pack light clothing and sunscreen');
      recommendations.push('Book accommodations in advance');
    } else if (season === 'Winter') {
      recommendations.push('Bring warm clothing');
      recommendations.push('Check for seasonal closures');
    }

    recommendations.push(`Visit ${destination} during ${season} for optimal weather`);
    recommendations.push('Consider travel insurance for unexpected changes');

    return recommendations;
  }

  private generateInsights(
    destination: string,
    weather: { averageTemp: number; conditions: string; season: string }
  ): string[] {
    return [
      `${destination} experiences ${weather.conditions.toLowerCase()} conditions during ${weather.season}`,
      `Average temperature: ${weather.averageTemp}°C`,
      `This is a ${weather.averageTemp > 20 ? 'warm' : 'cool'} destination for your travel dates`,
      'Consider local festivals and events during your visit',
    ];
  }
}

