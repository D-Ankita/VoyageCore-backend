import { v4 as uuidv4 } from 'uuid';
import logger from '../utils/logger';
import { AILog } from '../models';
import aiClient, { AIMessage, AIResponse } from '../integrations/ai-client';
import { AgentResult } from '../types';

export abstract class BaseAgent {
  protected agentName: string;
  protected systemPrompt: string;
  protected maxRetries: number = 3;
  protected timeout: number = 60000; // 60 seconds

  constructor(agentName: string, systemPrompt: string) {
    this.agentName = agentName;
    this.systemPrompt = systemPrompt;
  }

  protected async executeWithAI(
    userPrompt: string,
    options?: {
      userId?: string;
      tripId?: string;
      jsonMode?: boolean;
      temperature?: number;
      maxTokens?: number;
    }
  ): Promise<AgentResult> {
    const startTime = Date.now();
    let attempt = 0;

    while (attempt < this.maxRetries) {
      try {
        const messages: AIMessage[] = [
          {
            role: 'system',
            content: this.systemPrompt,
          },
          {
            role: 'user',
            content: userPrompt,
          },
        ];

        const response: AIResponse = await aiClient.complete(messages, {
          jsonMode: options?.jsonMode,
          temperature: options?.temperature,
          maxTokens: options?.maxTokens,
        });

        const executionTime = Date.now() - startTime;

        // Log to database
        await this.logExecution({
          userId: options?.userId || 'system',
          tripId: options?.tripId,
          prompt: userPrompt,
          response: response.content,
          tokensUsed: response.tokensUsed,
          cost: response.cost,
          provider: response.provider,
          model: response.model,
          executionTime,
          success: true,
        });

        // Parse JSON if jsonMode is enabled
        let data: unknown = response.content;
        if (options?.jsonMode) {
          try {
            data = JSON.parse(response.content);
          } catch (error) {
            logger.warn('Failed to parse JSON response', {
              agent: this.agentName,
              error,
            });
          }
        }

        return {
          success: true,
          data,
          tokensUsed: response.tokensUsed,
          cost: response.cost,
          executionTime,
        };
      } catch (error) {
        attempt++;
        logger.error(`${this.agentName} execution failed (attempt ${attempt})`, {
          error,
          attempt,
        });

        if (attempt >= this.maxRetries) {
          const executionTime = Date.now() - startTime;
          const errorMessage = error instanceof Error ? error.message : 'Unknown error';

          await this.logExecution({
            userId: options?.userId || 'system',
            tripId: options?.tripId,
            prompt: userPrompt,
            response: '',
            tokensUsed: { input: 0, output: 0 },
            cost: 0,
            provider: 'unknown',
            model: 'unknown',
            executionTime,
            success: false,
            error: errorMessage,
          });

          return {
            success: false,
            error: errorMessage,
            executionTime,
          };
        }

        // Exponential backoff
        await this.sleep(Math.pow(2, attempt) * 1000);
      }
    }

    return {
      success: false,
      error: 'Max retries exceeded',
      executionTime: Date.now() - startTime,
    };
  }

  private async logExecution(data: {
    userId: string;
    tripId?: string;
    prompt: string;
    response: string;
    tokensUsed: { input: number; output: number };
    cost: number;
    provider: string;
    model: string;
    executionTime: number;
    success: boolean;
    error?: string;
  }): Promise<void> {
    try {
      await AILog.create({
        userId: data.userId,
        tripId: data.tripId,
        agentName: this.agentName,
        provider: data.provider,
        model: data.model,
        input: {
          prompt: data.prompt,
          tokens: data.tokensUsed.input,
        },
        output: {
          response: data.response,
          tokens: data.tokensUsed.output,
        },
        cost: data.cost,
        executionTime: data.executionTime,
        success: data.success,
        error: data.error,
      });
    } catch (error) {
      logger.error('Failed to log AI execution', { error });
    }
  }

  private sleep(ms: number): Promise<void> {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }

  abstract execute(context: unknown): Promise<AgentResult>;
}

