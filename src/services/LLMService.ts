import { config } from '../config';
import { logger } from '../utils/logger';
import OpenAI from 'openai';

export interface LLMRequest {
  prompt: string;
  systemPrompt?: string;
  temperature?: number;
  maxTokens?: number;
  model?: string;
}

export interface LLMResponse {
  content: string;
  model: string;
  usage?: {
    promptTokens: number;
    completionTokens: number;
    totalTokens: number;
  };
}

export type LLMProvider = 'openai' | 'claude' | 'gemini';

/**
 * LLMService - Abstraction layer for different LLM providers
 * 
 * This service provides a unified interface for interacting with different
 * AI/LLM providers (OpenAI, Claude, Gemini). This abstraction allows for:
 * - Easy provider swapping
 * - Consistent error handling
 * - Rate limiting per provider
 * - Cost tracking
 * - Fallback mechanisms
 */
export class LLMService {
  private provider: LLMProvider;
  private openaiClient: OpenAI | null = null;

  constructor(provider: LLMProvider = 'openai') {
    this.provider = provider;
    this.initializeProvider();
  }

  /**
   * Initialize the selected LLM provider
   */
  private initializeProvider(): void {
    switch (this.provider) {
      case 'openai':
        if (config.openai.apiKey) {
          this.openaiClient = new OpenAI({
            apiKey: config.openai.apiKey,
          });
          logger.info('OpenAI client initialized');
        } else {
          logger.warn('OpenAI API key not configured, using mock responses');
        }
        break;
      case 'claude':
        // Future: Initialize Anthropic client
        logger.warn('Claude provider not yet implemented, using mock responses');
        break;
      case 'gemini':
        // Future: Initialize Google Gemini client
        logger.warn('Gemini provider not yet implemented, using mock responses');
        break;
      default:
        logger.warn(`Unknown provider: ${this.provider}, using mock responses`);
    }
  }

  /**
   * Generate a completion using the configured LLM provider
   */
  async generateCompletion(request: LLMRequest): Promise<LLMResponse> {
    try {
      switch (this.provider) {
        case 'openai':
          return await this.generateOpenAI(request);
        case 'claude':
          return await this.generateClaude(request);
        case 'gemini':
          return await this.generateGemini(request);
        default:
          return this.generateMock(request);
      }
    } catch (error) {
      logger.error(`LLM generation failed (provider: ${this.provider}):`, error);
      // Fallback to mock response on error
      return this.generateMock(request);
    }
  }

  /**
   * Generate completion using OpenAI
   */
  private async generateOpenAI(request: LLMRequest): Promise<LLMResponse> {
    if (!this.openaiClient) {
      return this.generateMock(request);
    }

    try {
      const response = await this.openaiClient.chat.completions.create({
        model: request.model || 'gpt-3.5-turbo',
        messages: [
          ...(request.systemPrompt
            ? [{ role: 'system' as const, content: request.systemPrompt }]
            : []),
          { role: 'user' as const, content: request.prompt },
        ],
        temperature: request.temperature || 0.7,
        max_tokens: request.maxTokens || 1000,
      });

      return {
        content: response.choices[0]?.message?.content || '',
        model: response.model,
        usage: response.usage
          ? {
              promptTokens: response.usage.prompt_tokens,
              completionTokens: response.usage.completion_tokens,
              totalTokens: response.usage.total_tokens,
            }
          : undefined,
      };
    } catch (error) {
      logger.error('OpenAI API error:', error);
      throw error;
    }
  }

  /**
   * Generate completion using Claude (Anthropic)
   * TODO: Implement when Anthropic SDK is added
   */
  private async generateClaude(request: LLMRequest): Promise<LLMResponse> {
    logger.warn('Claude provider not implemented, using mock');
    return this.generateMock(request);
  }

  /**
   * Generate completion using Gemini (Google)
   * TODO: Implement when Google Gemini SDK is added
   */
  private async generateGemini(request: LLMRequest): Promise<LLMResponse> {
    logger.warn('Gemini provider not implemented, using mock');
    return this.generateMock(request);
  }

  /**
   * Generate mock response (fallback)
   */
  private generateMock(request: LLMRequest): LLMResponse {
    logger.debug('Using mock LLM response');
    return {
      content: `Mock response for: ${request.prompt.substring(0, 50)}...`,
      model: `${this.provider}-mock`,
    };
  }

  /**
   * Switch provider at runtime
   */
  switchProvider(provider: LLMProvider): void {
    this.provider = provider;
    this.initializeProvider();
    logger.info(`Switched LLM provider to: ${provider}`);
  }

  /**
   * Get current provider
   */
  getProvider(): LLMProvider {
    return this.provider;
  }
}

// Singleton instance
let llmServiceInstance: LLMService | null = null;

/**
 * Get LLM service instance (singleton)
 */
export const getLLMService = (provider?: LLMProvider): LLMService => {
  if (!llmServiceInstance) {
    llmServiceInstance = new LLMService(provider);
  }
  return llmServiceInstance;
};

