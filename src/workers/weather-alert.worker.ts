import { Worker, Job } from 'bullmq';
import { redisClient } from '../config/redis';
import logger from '../utils/logger';
import { WeatherAlertJobData } from '../types';
import { weatherProvider, googleMapsProvider } from '../providers';
import { Trip } from '../models';

const connection = redisClient.getClient();

async function processWeatherAlert(job: Job<WeatherAlertJobData>): Promise<void> {
  const { tripId, userId, destination, dates } = job.data;

  logger.info('Starting weather alert check', { tripId, userId, destination });

  try {
    // Get destination coordinates
    const places = await googleMapsProvider.searchPlaces(destination);
    if (places.length === 0) {
      logger.warn('No places found for destination', { destination });
      return;
    }

    const location = places[0].coordinates;

    // Check for weather alerts
    const alerts = await weatherProvider.getWeatherAlerts(location);

    if (alerts.length > 0) {
      logger.info('Weather alerts found', { tripId, alertCount: alerts.length });

      // High severity alerts - notify immediately
      const highSeverityAlerts = alerts.filter((a) => a.severity === 'high');
      if (highSeverityAlerts.length > 0) {
        // Implementation would send immediate notification
        logger.warn('High severity weather alerts', {
          tripId,
          alerts: highSeverityAlerts.map((a) => a.event),
        });
      }

      // Update trip with weather warnings
      const trip = await Trip.findById(tripId);
      if (trip) {
        const notes = alerts.map((alert) => ({
          id: `weather-${Date.now()}-${Math.random()}`,
          content: `Weather Alert: ${alert.event} - ${alert.description}`,
          type: 'warning' as const,
          createdAt: new Date(),
        }));

        trip.notes.push(...notes);
        await trip.save();
      }
    }

    // Get forecast for upcoming dates
    const forecast = await weatherProvider.getForecast(location, dates.length);
    
    // Check for unfavorable conditions
    const unfavorable = forecast.filter(
      (f) => f.temperature < 5 || f.temperature > 40 || f.precipitation > 50
    );

    if (unfavorable.length > 0) {
      logger.info('Unfavorable weather conditions detected', {
        tripId,
        unfavorableCount: unfavorable.length,
      });
    }

    logger.info('Weather alert check complete', { tripId });
  } catch (error) {
    logger.error('Weather alert check failed', { tripId, error });
    throw error;
  }
}

export const weatherAlertWorker = new Worker('weather-alert', processWeatherAlert, {
  connection,
  concurrency: 3,
});

weatherAlertWorker.on('completed', (job) => {
  logger.info(`Weather alert job ${job.id} completed`);
});

weatherAlertWorker.on('failed', (job, error) => {
  logger.error(`Weather alert job ${job?.id} failed:`, error);
});

export default weatherAlertWorker;

