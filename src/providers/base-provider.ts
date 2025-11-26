import axios, { AxiosInstance, AxiosRequestConfig } from 'axios';
import logger from '../utils/logger';
import { ExternalAPIError } from '../utils/errors';
import cacheService from '../utils/cache';

export abstract class BaseProvider {
  protected client: AxiosInstance;
  protected providerName: string;
  protected cacheTTL?: number;

  constructor(
    baseURL: string,
    providerName: string,
    cacheTTL?: number,
    defaultHeaders?: Record<string, string>
  ) {
    this.providerName = providerName;
    this.cacheTTL = cacheTTL;

    this.client = axios.create({
      baseURL,
      timeout: 30000,
      headers: {
        'Content-Type': 'application/json',
        ...defaultHeaders,
      },
    });

    // Request interceptor
    this.client.interceptors.request.use(
      (config) => {
        logger.debug(`${this.providerName} API Request`, {
          method: config.method,
          url: config.url,
        });
        return config;
      },
      (error) => {
        logger.error(`${this.providerName} Request Error`, error);
        return Promise.reject(error);
      }
    );

    // Response interceptor
    this.client.interceptors.response.use(
      (response) => {
        logger.debug(`${this.providerName} API Response`, {
          status: response.status,
          url: response.config.url,
        });
        return response;
      },
      (error) => {
        const errorMessage = error.response?.data?.message || error.message;
        logger.error(`${this.providerName} Response Error`, {
          message: errorMessage,
          status: error.response?.status,
          url: error.config?.url,
        });
        throw new ExternalAPIError(errorMessage, this.providerName);
      }
    );
  }

  protected async request<T>(
    config: AxiosRequestConfig,
    cacheKey?: string
  ): Promise<T> {
    // Check cache first
    if (cacheKey && this.cacheTTL) {
      const cached = await cacheService.get<T>(cacheKey);
      if (cached) {
        logger.debug(`Cache hit for ${this.providerName}`, { cacheKey });
        return cached;
      }
    }

    // Make request
    const response = await this.client.request<T>(config);

    // Cache result
    if (cacheKey && this.cacheTTL) {
      await cacheService.set(cacheKey, response.data, this.cacheTTL);
    }

    return response.data;
  }
}

