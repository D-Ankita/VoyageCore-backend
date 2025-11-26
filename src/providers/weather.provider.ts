import { BaseProvider } from './base-provider';
import config from '../config';
import { WeatherInfo, WeatherAlert } from '../types';

interface OpenWeatherResponse {
  main: {
    temp: number;
    feels_like: number;
    humidity: number;
  };
  weather: Array<{
    main: string;
    description: string;
    icon: string;
  }>;
  wind: {
    speed: number;
  };
  rain?: {
    '1h'?: number;
  };
  alerts?: Array<{
    event: string;
    description: string;
    start: number;
    end: number;
  }>;
}

interface OpenWeatherForecastResponse {
  list: Array<{
    dt: number;
    main: {
      temp: number;
      feels_like: number;
      humidity: number;
    };
    weather: Array<{
      main: string;
      description: string;
      icon: string;
    }>;
    wind: {
      speed: number;
    };
    pop: number;
  }>;
}

class WeatherProvider extends BaseProvider {
  constructor() {
    super(
      'https://api.openweathermap.org/data/2.5',
      'OpenWeather',
      config.cache.ttl.weather
    );
  }

  async getCurrentWeather(location: { lat: number; lng: number }): Promise<WeatherInfo> {
    const cacheKey = cacheService.generateKey(
      'weather',
      'current',
      String(location.lat),
      String(location.lng)
    );

    const response = await this.request<OpenWeatherResponse>(
      {
        url: '/weather',
        method: 'GET',
        params: {
          lat: location.lat,
          lon: location.lng,
          appid: config.providers.weather.openWeather.apiKey,
          units: 'metric',
        },
      },
      cacheKey
    );

    return this.normalizeWeather(response);
  }

  async getForecast(
    location: { lat: number; lng: number },
    days: number = 5
  ): Promise<WeatherInfo[]> {
    const cacheKey = cacheService.generateKey(
      'weather',
      'forecast',
      String(location.lat),
      String(location.lng),
      String(days)
    );

    const response = await this.request<OpenWeatherForecastResponse>(
      {
        url: '/forecast',
        method: 'GET',
        params: {
          lat: location.lat,
          lon: location.lng,
          appid: config.providers.weather.openWeather.apiKey,
          units: 'metric',
          cnt: days * 8, // 8 forecasts per day (3-hour intervals)
        },
      },
      cacheKey
    );

    // Group by day and return one forecast per day
    const dailyForecasts: WeatherInfo[] = [];
    const seenDates = new Set<string>();

    for (const item of response.list) {
      const date = new Date(item.dt * 1000).toDateString();
      if (!seenDates.has(date)) {
        seenDates.add(date);
        dailyForecasts.push({
          temperature: item.main.temp,
          feelsLike: item.main.feels_like,
          condition: item.weather[0].main,
          humidity: item.main.humidity,
          windSpeed: item.wind.speed,
          precipitation: item.pop * 100, // Convert to percentage
          icon: item.weather[0].icon,
        });

        if (dailyForecasts.length >= days) break;
      }
    }

    return dailyForecasts;
  }

  async getWeatherAlerts(location: { lat: number; lng: number }): Promise<WeatherAlert[]> {
    try {
      const response = await this.request<OpenWeatherResponse>({
        url: '/weather',
        method: 'GET',
        params: {
          lat: location.lat,
          lon: location.lng,
          appid: config.providers.weather.openWeather.apiKey,
          units: 'metric',
        },
      });

      if (response.alerts) {
        return response.alerts.map((alert) => ({
          severity: this.determineSeverity(alert.event),
          event: alert.event,
          description: alert.description,
          start: new Date(alert.start * 1000),
          end: new Date(alert.end * 1000),
        }));
      }

      return [];
    } catch (error) {
      return [];
    }
  }

  private normalizeWeather(data: OpenWeatherResponse): WeatherInfo {
    return {
      temperature: data.main.temp,
      feelsLike: data.main.feels_like,
      condition: data.weather[0].main,
      humidity: data.main.humidity,
      windSpeed: data.wind.speed,
      precipitation: data.rain?.['1h'] || 0,
      icon: data.weather[0].icon,
    };
  }

  private determineSeverity(event: string): 'low' | 'medium' | 'high' {
    const lowerEvent = event.toLowerCase();
    if (lowerEvent.includes('extreme') || lowerEvent.includes('severe')) {
      return 'high';
    }
    if (lowerEvent.includes('moderate') || lowerEvent.includes('warning')) {
      return 'medium';
    }
    return 'low';
  }
}

export const weatherProvider = new WeatherProvider();
export default weatherProvider;

