import { BaseProvider } from './base-provider';
import config from '../config';
import { CurrencyConversion } from '../types';

interface ExchangeRateResponse {
  success: boolean;
  timestamp: number;
  base: string;
  date: string;
  rates: Record<string, number>;
}

class CurrencyProvider extends BaseProvider {
  constructor() {
    super(
      'https://api.exchangerate-api.com/v4',
      'ExchangeRate',
      config.cache.ttl.currency
    );
  }

  async convert(from: string, to: string, amount: number): Promise<CurrencyConversion> {
    const cacheKey = cacheService.generateKey('currency', from, to);

    const response = await this.request<ExchangeRateResponse>(
      {
        url: `/latest/${from}`,
        method: 'GET',
      },
      cacheKey
    );

    const rate = response.rates[to];
    if (!rate) {
      throw new Error(`Exchange rate not found for ${from} to ${to}`);
    }

    return {
      from,
      to,
      rate,
      amount,
      converted: amount * rate,
      timestamp: new Date(response.timestamp * 1000),
    };
  }

  async getExchangeRates(base: string): Promise<Record<string, number>> {
    const cacheKey = cacheService.generateKey('currency', 'rates', base);

    const response = await this.request<ExchangeRateResponse>(
      {
        url: `/latest/${base}`,
        method: 'GET',
      },
      cacheKey
    );

    return response.rates;
  }

  async getSupportedCurrencies(): Promise<string[]> {
    const rates = await this.getExchangeRates('USD');
    return Object.keys(rates);
  }
}

export const currencyProvider = new CurrencyProvider();
export default currencyProvider;

