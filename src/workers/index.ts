import { tripGenerationWorker } from './trip-generation.worker';
import { priceMonitoringWorker } from './price-monitoring.worker';
import { weatherAlertWorker } from './weather-alert.worker';
import logger from '../utils/logger';

export const workers = [
  tripGenerationWorker,
  priceMonitoringWorker,
  weatherAlertWorker,
];

export async function startWorkers(): Promise<void> {
  logger.info('Starting all workers...');
  // Workers start automatically when instantiated
  logger.info(`${workers.length} workers started successfully`);
}

export async function stopWorkers(): Promise<void> {
  logger.info('Stopping all workers...');
  await Promise.all(workers.map((worker) => worker.close()));
  logger.info('All workers stopped');
}

// Graceful shutdown
process.on('SIGTERM', async () => {
  await stopWorkers();
  process.exit(0);
});

process.on('SIGINT', async () => {
  await stopWorkers();
  process.exit(0);
});

// Start workers if this file is run directly
if (require.main === module) {
  startWorkers().catch((error) => {
    logger.error('Failed to start workers:', error);
    process.exit(1);
  });
}

export { tripGenerationWorker, priceMonitoringWorker, weatherAlertWorker };

