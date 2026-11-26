import type { APIRequestContext, APIResponse } from '@playwright/test';
import type { Credentials } from '../data/users';

export type ShippingMethod = 'standard' | 'express' | 'pickup';

export interface CartItem {
  productId: string;
  qty: number;
}

export interface QuoteRequest {
  items: CartItem[];
  coupon?: string;
  shipping?: ShippingMethod;
}

/**
 * Thin, typed wrapper around the ShopLite REST API.
 * It returns raw APIResponse objects so tests stay in control of assertions
 * (status codes, headers, error contracts), instead of hiding them in helpers.
 */
export class ShopApiClient {
  private token?: string;

  constructor(private readonly request: APIRequestContext) {}

  private headers(): Record<string, string> {
    return this.token ? { Authorization: `Bearer ${this.token}` } : {};
  }

  async login(credentials: Partial<Credentials>): Promise<APIResponse> {
    return this.request.post('/api/auth/login', { data: credentials });
  }

  /** Logs in and keeps the token for the following calls. */
  async authenticate(credentials: Credentials): Promise<this> {
    const res = await this.login(credentials);
    if (!res.ok()) throw new Error(`Login failed for ${credentials.email}: HTTP ${res.status()}`);
    this.token = (await res.json()).token;
    return this;
  }

  withToken(token: string): this {
    this.token = token;
    return this;
  }

  async listProducts(category?: string): Promise<APIResponse> {
    return this.request.get('/api/products', { params: category ? { category } : undefined });
  }

  async getProduct(id: string): Promise<APIResponse> {
    return this.request.get(`/api/products/${encodeURIComponent(id)}`);
  }

  async quote(body: QuoteRequest | Record<string, unknown>): Promise<APIResponse> {
    return this.request.post('/api/cart/quote', { data: body, headers: this.headers() });
  }

  async createOrder(body: QuoteRequest): Promise<APIResponse> {
    return this.request.post('/api/orders', { data: body, headers: this.headers() });
  }

  async getOrder(id: string): Promise<APIResponse> {
    return this.request.get(`/api/orders/${encodeURIComponent(id)}`, { headers: this.headers() });
  }
}
