import { Queue, QueueOptions } from 'bullmq';
import { redisClient } from '../config/redis';
import logger from '../utils/logger';

const connection = redisClient.getClient();

const defaultQueueOptions: QueueOptions = {
  connection,
  defaultJobOptions: {
    attempts: 3,
    backoff: {
      type: 'exponential',
      delay: 2000,
    },
    removeOnComplete: {
      count: 100,
      age: 24 * 3600, // 24 hours
    },
    removeOnFail: {
      count: 500,
      age: 7 * 24 * 3600, // 7 days
    },
  },
};

class QueueManager {
  public tripGenerationQueue: Queue;
  public priceMonitoringQueue: Queue;
  public weatherAlertQueue: Queue;
  public optimizationQueue: Queue;

  constructor() {
    this.tripGenerationQueue = new Queue('trip-generation', defaultQueueOptions);
    this.priceMonitoringQueue = new Queue('price-monitoring', defaultQueueOptions);
    this.weatherAlertQueue = new Queue('weather-alert', defaultQueueOptions);
    this.optimizationQueue = new Queue('optimization', defaultQueueOptions);

    this.setupEventListeners();
  }

  private setupEventListeners(): void {
    const queues = [
      this.tripGenerationQueue,
      this.priceMonitoringQueue,
      this.weatherAlertQueue,
      this.optimizationQueue,
    ];

    queues.forEach((queue) => {
      queue.on('error', (error) => {
        logger.error(`Queue ${queue.name} error:`, error);
      });

      queue.on('waiting', (jobId) => {
        logger.debug(`Job ${jobId} is waiting in queue ${queue.name}`);
      });

      queue.on('active', (job) => {
        logger.info(`Job ${job.id} is now active in queue ${queue.name}`);
      });

      queue.on('completed', (job) => {
        logger.info(`Job ${job.id} completed in queue ${queue.name}`);
      });

      queue.on('failed', (job, error) => {
        logger.error(`Job ${job?.id} failed in queue ${queue.name}:`, error);
      });
    });
  }

  async closeAll(): Promise<void> {
    await Promise.all([
      this.tripGenerationQueue.close(),
      this.priceMonitoringQueue.close(),
      this.weatherAlertQueue.close(),
      this.optimizationQueue.close(),
    ]);
    logger.info('All queues closed');
  }

  async getQueueStats(): Promise<Record<string, unknown>> {
    const queues = {
      tripGeneration: this.tripGenerationQueue,
      priceMonitoring: this.priceMonitoringQueue,
      weatherAlert: this.weatherAlertQueue,
      optimization: this.optimizationQueue,
    };

    const stats: Record<string, unknown> = {};

    for (const [name, queue] of Object.entries(queues)) {
      const [waiting, active, completed, failed] = await Promise.all([
        queue.getWaitingCount(),
        queue.getActiveCount(),
        queue.getCompletedCount(),
        queue.getFailedCount(),
      ]);

      stats[name] = {
        waiting,
        active,
        completed,
        failed,
      };
    }

    return stats;
  }
}

export const queueManager = new QueueManager();
export default queueManager;

