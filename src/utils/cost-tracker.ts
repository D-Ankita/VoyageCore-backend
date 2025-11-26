import logger from './logger';
import config from '../config';

export interface CostRecord {
  timestamp: Date;
  service: string;
  operation: string;
  cost: number;
  currency: string;
  metadata?: Record<string, unknown>;
}

class CostTracker {
  private costs: CostRecord[] = [];
  private enabled: boolean;

  constructor() {
    this.enabled = config.costTracking.enabled;
  }

  track(record: CostRecord): void {
    if (!this.enabled) return;

    this.costs.push(record);
    
    logger.info('Cost tracked', {
      service: record.service,
      operation: record.operation,
      cost: record.cost,
      currency: record.currency,
    });
  }

  trackAICall(provider: string, model: string, tokens: { input: number; output: number }, cost: number): void {
    this.track({
      timestamp: new Date(),
      service: 'AI',
      operation: `${provider}-${model}`,
      cost,
      currency: 'USD',
      metadata: {
        provider,
        model,
        inputTokens: tokens.input,
        outputTokens: tokens.output,
      },
    });
  }

  trackExternalAPI(provider: string, endpoint: string, cost: number): void {
    this.track({
      timestamp: new Date(),
      service: 'External API',
      operation: `${provider}-${endpoint}`,
      cost,
      currency: 'USD',
      metadata: {
        provider,
        endpoint,
      },
    });
  }

  getTotalCost(from?: Date, to?: Date): number {
    let filteredCosts = this.costs;

    if (from) {
      filteredCosts = filteredCosts.filter((c) => c.timestamp >= from);
    }

    if (to) {
      filteredCosts = filteredCosts.filter((c) => c.timestamp <= to);
    }

    return filteredCosts.reduce((sum, record) => sum + record.cost, 0);
  }

  getCostsByService(service: string, from?: Date, to?: Date): number {
    let filteredCosts = this.costs.filter((c) => c.service === service);

    if (from) {
      filteredCosts = filteredCosts.filter((c) => c.timestamp >= from);
    }

    if (to) {
      filteredCosts = filteredCosts.filter((c) => c.timestamp <= to);
    }

    return filteredCosts.reduce((sum, record) => sum + record.cost, 0);
  }

  getCostReport(): Record<string, number> {
    const report: Record<string, number> = {};

    for (const record of this.costs) {
      const key = `${record.service}-${record.operation}`;
      report[key] = (report[key] || 0) + record.cost;
    }

    return report;
  }

  clearOldRecords(olderThan: Date): void {
    this.costs = this.costs.filter((c) => c.timestamp > olderThan);
    logger.info('Old cost records cleared', { olderThan });
  }
}

export const costTracker = new CostTracker();
export default costTracker;

