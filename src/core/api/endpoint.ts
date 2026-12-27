/**
 * One API endpoint, described as plain data.
 *
 * Describe it once, then call it from any test with the typed API client
 * (see ApiClient.call): the path, the method and the response check live in one place.
 */
import type { z } from 'zod';

export type HttpMethod = 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';

export interface Endpoint<TResponse = unknown> {
  /** Short name shown in reports, e.g. "List products". */
  name: string;
  method: HttpMethod;
  /** Path with :params, e.g. "/products/:id". */
  path: string;
  /** Does this call need a login token? */
  auth?: 'none' | 'user' | 'admin';
  /** Zod schema the response must match. */
  responseSchema?: z.ZodType<TResponse>;
  description?: string;
}

/** Helper that keeps full type information when defining endpoints. */
export function defineEndpoint<T>(endpoint: Endpoint<T>): Endpoint<T> {
  return endpoint;
}
