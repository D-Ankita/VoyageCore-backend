import { AgentInput, AgentOutput } from '../types';
import { logger } from '../utils/logger';
import { AgentRunLog } from '../models/AgentRunLog';
import mongoose from 'mongoose';

export abstract class BaseAgent {
  protected abstract agentName: string;
  protected readonly timeout: number = 30000; // 30 seconds
  protected readonly maxRetries: number = 3;

  /**
   * Execute the agent with input data
   */
  async execute(
    input: AgentInput,
    tripId: mongoose.Types.ObjectId
  ): Promise<AgentOutput> {
    const startTime = Date.now();
    let logEntry: mongoose.Document | null = null;

    try {
      // Create log entry
      logEntry = await AgentRunLog.create({
        tripId,
        agentName: this.agentName,
        status: 'running',
        input,
      });

      logger.info(`[${this.agentName}] Starting execution for trip ${tripId}`);

      // Execute with timeout and retry logic
      const output = await this.executeWithRetry(input);

      const executionTime = Date.now() - startTime;

      // Update log entry
      if (logEntry) {
        await AgentRunLog.findByIdAndUpdate(logEntry._id, {
          status: 'completed',
          output: output.data,
          executionTime,
          metadata: output.metadata,
        });
      }

      logger.info(
        `[${this.agentName}] Completed in ${executionTime}ms for trip ${tripId}`
      );

      return output;
    } catch (error) {
      const executionTime = Date.now() - startTime;
      const errorMessage = error instanceof Error ? error.message : 'Unknown error';

      logger.error(`[${this.agentName}] Error:`, error);

      // Update log entry
      if (logEntry) {
        await AgentRunLog.findByIdAndUpdate(logEntry._id, {
          status: 'failed',
          error: errorMessage,
          executionTime,
        });
      }

      throw error;
    }
  }

  /**
   * Execute with retry logic
   */
  private async executeWithRetry(input: AgentInput): Promise<AgentOutput> {
    let lastError: Error | null = null;

    for (let attempt = 1; attempt <= this.maxRetries; attempt++) {
      try {
        return await this.executeWithTimeout(input);
      } catch (error) {
        lastError = error instanceof Error ? error : new Error('Unknown error');
        logger.warn(
          `[${this.agentName}] Attempt ${attempt}/${this.maxRetries} failed:`,
          lastError.message
        );

        if (attempt < this.maxRetries) {
          // Exponential backoff
          await new Promise((resolve) => setTimeout(resolve, 1000 * attempt));
        }
      }
    }

    throw lastError || new Error('Max retries exceeded');
  }

  /**
   * Execute with timeout
   */
  private async executeWithTimeout(input: AgentInput): Promise<AgentOutput> {
    return Promise.race([
      this.run(input),
      new Promise<AgentOutput>((_, reject) =>
        setTimeout(() => reject(new Error('Agent execution timeout')), this.timeout)
      ),
    ]);
  }

  /**
   * Abstract method to be implemented by each agent
   */
  protected abstract run(input: AgentInput): Promise<AgentOutput>;
}

