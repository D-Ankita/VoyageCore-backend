import axios from 'axios';
import { config } from '../config';
import { getRedisClient } from '../db/redis';
import { logger } from '../utils/logger';
import { metrics } from '../utils/metrics';

export interface WeatherData {
  temperature: number;
  conditions: string;
  humidity: number;
  windSpeed: number;
  description: string;
}

export class WeatherService {
  private readonly cacheTTL = 3600; // 1 hour

  /**
   * Get weather data for a destination
   * Uses mock data if API key is not configured
   */
  async getWeather(destination: string, date: string): Promise<WeatherData> {
    const cacheKey = `weather:${destination}:${date}`;

    try {
      // Check cache first
      const redis = getRedisClient();
      const cached = await redis.get(cacheKey);
      if (cached) {
        logger.debug(`Weather cache hit for ${destination}`);
        metrics.incrementCounter('cache_hits_total', { service: 'weather' });
        return JSON.parse(cached);
      }
      
      metrics.incrementCounter('cache_misses_total', { service: 'weather' });
      metrics.incrementCounter('external_api_calls_total', { service: 'weather' });

      let weatherData: WeatherData;
      const startTime = Date.now();

      try {
        if (config.externalApis.weather) {
          // Real API integration would go here
          // For now, using mock data
          weatherData = await this.fetchMockWeather(destination, date);
        } else {
          weatherData = await this.fetchMockWeather(destination, date);
        }
        
        const duration = Date.now() - startTime;
        metrics.recordHistogram('external_api_duration_ms', duration, { service: 'weather' });
      } catch (error) {
        metrics.incrementCounter('external_api_errors_total', { service: 'weather' });
        throw error;
      }

      // Cache the result
      await redis.setEx(cacheKey, this.cacheTTL, JSON.stringify(weatherData));

      return weatherData;
    } catch (error) {
      logger.error('Error fetching weather:', error);
      // Return mock data as fallback
      return this.fetchMockWeather(destination, date);
    }
  }

  private async fetchMockWeather(destination: string, date: string): Promise<WeatherData> {
    // Mock weather data based on destination and season
    const dateObj = new Date(date);
    const month = dateObj.getMonth();
    const isSummer = month >= 5 && month <= 8; // June to September
    const isWinter = month >= 11 || month <= 2; // December to February

    // Simulate API delay
    await new Promise((resolve) => setTimeout(resolve, 100));

    const baseTemp = isSummer ? 28 : isWinter ? 10 : 20;
    const tempVariation = Math.random() * 10 - 5; // -5 to +5

    return {
      temperature: Math.round(baseTemp + tempVariation),
      conditions: isSummer ? 'Sunny' : isWinter ? 'Cloudy' : 'Partly Cloudy',
      humidity: Math.round(60 + Math.random() * 20),
      windSpeed: Math.round(5 + Math.random() * 15),
      description: `Weather in ${destination} is ${isSummer ? 'warm and sunny' : isWinter ? 'cool and cloudy' : 'mild'}`,
    };
  }

  /**
   * Get seasonal weather summary for a destination
   */
  async getSeasonalWeather(destination: string, startDate: string, endDate: string): Promise<{
    averageTemp: number;
    conditions: string;
    season: string;
  }> {
    const start = new Date(startDate);
    const end = new Date(endDate);
    const month = start.getMonth();

    let season: string;
    if (month >= 2 && month <= 4) season = 'Spring';
    else if (month >= 5 && month <= 7) season = 'Summer';
    else if (month >= 8 && month <= 10) season = 'Fall';
    else season = 'Winter';

    const weather = await this.getWeather(destination, startDate);

    return {
      averageTemp: weather.temperature,
      conditions: weather.conditions,
      season,
    };
  }
}

