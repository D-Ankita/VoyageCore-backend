import OpenAI from 'openai';
import Anthropic from '@anthropic-ai/sdk';
import { GoogleGenerativeAI } from '@google/generative-ai';
import config from '../config';
import logger from '../utils/logger';
import { AIProviderError } from '../utils/errors';
import costTracker from '../utils/cost-tracker';

export interface AIMessage {
  role: 'system' | 'user' | 'assistant';
  content: string;
}

export interface AIResponse {
  content: string;
  tokensUsed: {
    input: number;
    output: number;
  };
  cost: number;
  model: string;
  provider: string;
}

class AIClient {
  private openai: OpenAI;
  private anthropic: Anthropic;
  private google: GoogleGenerativeAI;

  constructor() {
    this.openai = new OpenAI({
      apiKey: config.ai.openai.apiKey,
    });

    this.anthropic = new Anthropic({
      apiKey: config.ai.anthropic.apiKey,
    });

    this.google = new GoogleGenerativeAI(config.ai.google.apiKey);
  }

  async complete(
    messages: AIMessage[],
    options?: {
      provider?: 'openai' | 'anthropic' | 'google';
      model?: string;
      temperature?: number;
      maxTokens?: number;
      jsonMode?: boolean;
    }
  ): Promise<AIResponse> {
    const provider = options?.provider || config.ai.defaultProvider;
    const temperature = options?.temperature || 0.7;
    const maxTokens = options?.maxTokens || 4096;

    try {
      switch (provider) {
        case 'anthropic':
          return await this.completeWithAnthropic(messages, {
            model: options?.model || config.ai.defaultModel,
            temperature,
            maxTokens,
          });
        case 'openai':
          return await this.completeWithOpenAI(messages, {
            model: options?.model || 'gpt-4-turbo-preview',
            temperature,
            maxTokens,
            jsonMode: options?.jsonMode,
          });
        case 'google':
          return await this.completeWithGoogle(messages, {
            model: options?.model || 'gemini-pro',
            temperature,
            maxTokens,
          });
        default:
          throw new AIProviderError('Invalid AI provider', provider);
      }
    } catch (error) {
      logger.error('AI completion error', { error, provider });
      throw new AIProviderError(
        error instanceof Error ? error.message : 'Unknown error',
        provider
      );
    }
  }

  private async completeWithAnthropic(
    messages: AIMessage[],
    options: { model: string; temperature: number; maxTokens: number }
  ): Promise<AIResponse> {
    const systemMessage = messages.find((m) => m.role === 'system')?.content || '';
    const userMessages = messages
      .filter((m) => m.role !== 'system')
      .map((m) => ({
        role: m.role as 'user' | 'assistant',
        content: m.content,
      }));

    const response = await this.anthropic.messages.create({
      model: options.model,
      max_tokens: options.maxTokens,
      temperature: options.temperature,
      system: systemMessage,
      messages: userMessages,
    });

    const content = response.content[0].type === 'text' ? response.content[0].text : '';
    
    const tokensUsed = {
      input: response.usage.input_tokens,
      output: response.usage.output_tokens,
    };

    const cost = this.calculateCost('anthropic', options.model, tokensUsed);

    // Track cost
    costTracker.trackAICall('anthropic', options.model, tokensUsed, cost);

    return {
      content,
      tokensUsed,
      cost,
      model: options.model,
      provider: 'anthropic',
    };
  }

  private async completeWithOpenAI(
    messages: AIMessage[],
    options: { model: string; temperature: number; maxTokens: number; jsonMode?: boolean }
  ): Promise<AIResponse> {
    const response = await this.openai.chat.completions.create({
      model: options.model,
      messages: messages.map((m) => ({
        role: m.role,
        content: m.content,
      })),
      temperature: options.temperature,
      max_tokens: options.maxTokens,
      response_format: options.jsonMode ? { type: 'json_object' } : undefined,
    });

    const content = response.choices[0]?.message?.content || '';
    
    const tokensUsed = {
      input: response.usage?.prompt_tokens || 0,
      output: response.usage?.completion_tokens || 0,
    };

    const cost = this.calculateCost('openai', options.model, tokensUsed);

    // Track cost
    costTracker.trackAICall('openai', options.model, tokensUsed, cost);

    return {
      content,
      tokensUsed,
      cost,
      model: options.model,
      provider: 'openai',
    };
  }

  private async completeWithGoogle(
    messages: AIMessage[],
    options: { model: string; temperature: number; maxTokens: number }
  ): Promise<AIResponse> {
    const model = this.google.getGenerativeModel({ model: options.model });

    const chat = model.startChat({
      generationConfig: {
        temperature: options.temperature,
        maxOutputTokens: options.maxTokens,
      },
    });

    // Combine messages into a single prompt
    const prompt = messages.map((m) => `${m.role}: ${m.content}`).join('\n\n');
    
    const result = await chat.sendMessage(prompt);
    const response = await result.response;
    const content = response.text();

    // Google doesn't provide token counts, estimate
    const tokensUsed = {
      input: Math.ceil(prompt.length / 4),
      output: Math.ceil(content.length / 4),
    };

    const cost = this.calculateCost('google', options.model, tokensUsed);

    // Track cost
    costTracker.trackAICall('google', options.model, tokensUsed, cost);

    return {
      content,
      tokensUsed,
      cost,
      model: options.model,
      provider: 'google',
    };
  }

  private calculateCost(
    provider: string,
    model: string,
    tokens: { input: number; output: number }
  ): number {
    // Simplified cost calculation - update with actual pricing
    const pricing: Record<string, { input: number; output: number }> = {
      'claude-3-5-sonnet-20241022': { input: 0.003, output: 0.015 }, // per 1K tokens
      'gpt-4-turbo-preview': { input: 0.01, output: 0.03 },
      'gemini-pro': { input: 0.00025, output: 0.0005 },
    };

    const modelPricing = pricing[model] || { input: 0.001, output: 0.002 };

    return (
      (tokens.input / 1000) * modelPricing.input +
      (tokens.output / 1000) * modelPricing.output
    );
  }
}

export const aiClient = new AIClient();
export default aiClient;

