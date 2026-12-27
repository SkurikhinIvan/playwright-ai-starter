/**
 * Small, typed wrapper around Playwright's API request context.
 *
 * - Every call shows up as a readable step in the reports.
 * - Responses can be checked against a Zod schema, with a clear message
 *   listing exactly which fields were wrong.
 * - Login tokens are added automatically when you call `withToken()`.
 */
import { expect, type APIRequestContext, type APIResponse } from '@playwright/test';
import type { Endpoint } from './endpoint';
import { step } from '../utils/step';

export interface CallOptions {
  params?: Record<string, string>;
  query?: Record<string, string | number | boolean>;
  body?: unknown;
  /** Expected HTTP status. Defaults to any 2xx. */
  expectStatus?: number;
}

export class ApiClient {
  private token?: string;

  constructor(
    private readonly request: APIRequestContext,
    private readonly baseUrl: string,
  ) {}

  /** Returns a copy of this client that sends "Authorization: Bearer <token>". */
  withToken(token: string): ApiClient {
    const client = new ApiClient(this.request, this.baseUrl);
    client.token = token;
    return client;
  }

  /** Calls an endpoint, checks the status, validates the body and returns it typed. */
  async call<T>(endpoint: Endpoint<T>, options: CallOptions = {}): Promise<T> {
    const response = await this.send(endpoint, options);
    return step(`Check response of "${endpoint.name}"`, async () => {
      if (options.expectStatus !== undefined) {
        expect(response.status(), `${endpoint.method} ${endpoint.path} status`).toBe(options.expectStatus);
      } else {
        expect(
          response.ok(),
          `${endpoint.method} ${endpoint.path} returned ${response.status()}: ${await safeText(response)}`,
        ).toBeTruthy();
      }
      if (response.status() === 204) return undefined as T;
      const json: unknown = await response.json();
      if (!endpoint.responseSchema) return json as T;
      const result = endpoint.responseSchema.safeParse(json);
      if (!result.success) {
        const issues = result.error.issues.map((i) => `  • ${i.path.join('.')}: ${i.message}`).join('\n');
        throw new Error(`Response of "${endpoint.name}" does not match the expected shape:\n${issues}`);
      }
      return result.data;
    });
  }

  /** Sends the request and returns the raw response (use for negative tests). */
  async send(endpoint: Endpoint<unknown>, options: CallOptions = {}): Promise<APIResponse> {
    const url = this.baseUrl.replace(/\/$/, '') + fillParams(endpoint.path, options.params);
    return step(`${endpoint.method} ${endpoint.path} (${endpoint.name})`, () =>
      this.request.fetch(url, {
        method: endpoint.method,
        params: options.query,
        data: options.body,
        headers: {
          Accept: 'application/json',
          ...(this.token ? { Authorization: `Bearer ${this.token}` } : {}),
        },
      }),
    );
  }
}

function fillParams(path: string, params: Record<string, string> = {}): string {
  return path.replace(/:([A-Za-z_]+)/g, (_, key: string) => {
    const value = params[key];
    if (value === undefined) throw new Error(`Missing path parameter ":${key}" for ${path}`);
    return encodeURIComponent(value);
  });
}

async function safeText(response: APIResponse): Promise<string> {
  try {
    return (await response.text()).slice(0, 300);
  } catch {
    return '<no body>';
  }
}
