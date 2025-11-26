import { logger } from './logger';

/**
 * Metrics Service - Observability and monitoring
 * 
 * This service provides metrics collection for:
 * - Request latency
 * - External API call rates and failures
 * - Cache hit/miss rates
 * - Job processing times
 * - Error rates
 * 
 * Can be integrated with Prometheus, OpenTelemetry, or other monitoring tools
 */

export interface MetricLabels {
  [key: string]: string | number;
}

export class MetricsService {
  private static instance: MetricsService;
  private metrics: Map<string, number> = new Map();
  private counters: Map<string, number> = new Map();
  private histograms: Map<string, number[]> = new Map();

  private constructor() {
    // Initialize default metrics
    this.initializeMetrics();
  }

  public static getInstance(): MetricsService {
    if (!MetricsService.instance) {
      MetricsService.instance = new MetricsService();
    }
    return MetricsService.instance;
  }

  /**
   * Initialize default metrics
   */
  private initializeMetrics(): void {
    // Request metrics
    this.counters.set('http_requests_total', 0);
    this.counters.set('http_requests_errors_total', 0);
    
    // External API metrics
    this.counters.set('external_api_calls_total', 0);
    this.counters.set('external_api_errors_total', 0);
    
    // Cache metrics
    this.counters.set('cache_hits_total', 0);
    this.counters.set('cache_misses_total', 0);
    
    // Job metrics
    this.counters.set('jobs_processed_total', 0);
    this.counters.set('jobs_failed_total', 0);
    
    // Agent metrics
    this.counters.set('agent_executions_total', 0);
    this.counters.set('agent_errors_total', 0);
  }

  /**
   * Increment a counter metric
   */
  incrementCounter(name: string, labels?: MetricLabels, value: number = 1): void {
    const key = this.buildKey(name, labels);
    const current = this.counters.get(key) || 0;
    this.counters.set(key, current + value);
    logger.debug(`Metric incremented: ${key} = ${current + value}`);
  }

  /**
   * Record a histogram value (for latency, duration, etc.)
   */
  recordHistogram(name: string, value: number, labels?: MetricLabels): void {
    const key = this.buildKey(name, labels);
    const values = this.histograms.get(key) || [];
    values.push(value);
    this.histograms.set(key, values);
    
    // Keep only last 1000 values to prevent memory issues
    if (values.length > 1000) {
      this.histograms.set(key, values.slice(-1000));
    }
  }

  /**
   * Set a gauge value
   */
  setGauge(name: string, value: number, labels?: MetricLabels): void {
    const key = this.buildKey(name, labels);
    this.metrics.set(key, value);
  }

  /**
   * Get counter value
   */
  getCounter(name: string, labels?: MetricLabels): number {
    const key = this.buildKey(name, labels);
    return this.counters.get(key) || 0;
  }

  /**
   * Get histogram statistics
   */
  getHistogramStats(name: string, labels?: MetricLabels): {
    count: number;
    sum: number;
    avg: number;
    min: number;
    max: number;
  } {
    const key = this.buildKey(name, labels);
    const values = this.histograms.get(key) || [];
    
    if (values.length === 0) {
      return { count: 0, sum: 0, avg: 0, min: 0, max: 0 };
    }

    const sum = values.reduce((a, b) => a + b, 0);
    const avg = sum / values.length;
    const min = Math.min(...values);
    const max = Math.max(...values);

    return { count: values.length, sum, avg, min, max };
  }

  /**
   * Build metric key with labels
   */
  private buildKey(name: string, labels?: MetricLabels): string {
    if (!labels || Object.keys(labels).length === 0) {
      return name;
    }
    const labelStr = Object.entries(labels)
      .map(([k, v]) => `${k}="${v}"`)
      .join(',');
    return `${name}{${labelStr}}`;
  }

  /**
   * Get all metrics in Prometheus format
   */
  getPrometheusFormat(): string {
    const lines: string[] = [];

    // Counters
    this.counters.forEach((value, key) => {
      lines.push(`# TYPE ${key.split('{')[0]} counter`);
      lines.push(`${key} ${value}`);
    });

    // Gauges
    this.metrics.forEach((value, key) => {
      lines.push(`# TYPE ${key.split('{')[0]} gauge`);
      lines.push(`${key} ${value}`);
    });

    // Histograms (as summaries)
    this.histograms.forEach((values, key) => {
      if (values.length > 0) {
        const stats = this.getHistogramStats(key.split('{')[0]);
        lines.push(`# TYPE ${key.split('{')[0]} summary`);
        lines.push(`${key}_count ${stats.count}`);
        lines.push(`${key}_sum ${stats.sum}`);
        lines.push(`${key}_avg ${stats.avg}`);
        lines.push(`${key}_min ${stats.min}`);
        lines.push(`${key}_max ${stats.max}`);
      }
    });

    return lines.join('\n');
  }

  /**
   * Get metrics summary
   */
  getSummary(): {
    counters: Record<string, number>;
    gauges: Record<string, number>;
    histograms: Record<string, ReturnType<typeof this.getHistogramStats>>;
  } {
    const counters: Record<string, number> = {};
    const gauges: Record<string, number> = {};
    const histograms: Record<string, ReturnType<typeof this.getHistogramStats>> = {};

    this.counters.forEach((value, key) => {
      counters[key] = value;
    });

    this.metrics.forEach((value, key) => {
      gauges[key] = value;
    });

    this.histograms.forEach((values, key) => {
      if (values.length > 0) {
        histograms[key] = this.getHistogramStats(key.split('{')[0]);
      }
    });

    return { counters, gauges, histograms };
  }

  /**
   * Reset all metrics (useful for testing)
   */
  reset(): void {
    this.metrics.clear();
    this.counters.clear();
    this.histograms.clear();
    this.initializeMetrics();
  }
}

export const metrics = MetricsService.getInstance();

