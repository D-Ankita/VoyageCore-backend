import { Worker, Job } from 'bullmq';
import { redisClient } from '../config/redis';
import logger from '../utils/logger';
import { PriceMonitoringJobData } from '../types';
import { flightProvider, hotelProvider } from '../providers';

const connection = redisClient.getClient();

async function processPriceMonitoring(job: Job<PriceMonitoringJobData>): Promise<void> {
  const { tripId, flights, hotels } = job.data;

  logger.info('Starting price monitoring', { tripId, flightCount: flights.length, hotelCount: hotels.length });

  try {
    const priceChanges: Array<{ type: string; id: string; oldPrice?: number; newPrice?: number }> = [];

    // Monitor flight prices
    for (const flightId of flights) {
      try {
        const price = await flightProvider.getFlightPrice(flightId);
        if (price !== null) {
          // Compare with cached price and detect changes
          // Implementation would check cache and notify on significant changes
          priceChanges.push({
            type: 'flight',
            id: flightId,
            newPrice: price,
          });
        }
      } catch (error) {
        logger.warn('Failed to get flight price', { flightId, error });
      }
    }

    // Monitor hotel prices
    for (const hotelId of hotels) {
      try {
        const hotel = await hotelProvider.getHotelDetails(hotelId);
        if (hotel) {
          priceChanges.push({
            type: 'hotel',
            id: hotelId,
            newPrice: hotel.pricePerNight,
          });
        }
      } catch (error) {
        logger.warn('Failed to get hotel price', { hotelId, error });
      }
    }

    // If significant price changes detected, notify user
    // Implementation would use notification service

    logger.info('Price monitoring complete', { tripId, changes: priceChanges.length });
  } catch (error) {
    logger.error('Price monitoring failed', { tripId, error });
    throw error;
  }
}

export const priceMonitoringWorker = new Worker('price-monitoring', processPriceMonitoring, {
  connection,
  concurrency: 5,
});

priceMonitoringWorker.on('completed', (job) => {
  logger.info(`Price monitoring job ${job.id} completed`);
});

priceMonitoringWorker.on('failed', (job, error) => {
  logger.error(`Price monitoring job ${job?.id} failed:`, error);
});

export default priceMonitoringWorker;

