/**
 * Toolshop API endpoints, described once as data.
 * Tests call them through the typed API client: api.call(toolshopEndpoints.getProduct, ...).
 */
import { z } from 'zod';
import { defineEndpoint } from '@core/api/endpoint';
import { BrandSchema, LoginResponseSchema, ProductPageSchema, ProductSchema, UserSchema } from './schemas';

export const toolshopEndpoints = {
  listProducts: defineEndpoint({
    name: 'List products',
    method: 'GET',
    path: '/products',
    responseSchema: ProductPageSchema,
  }),
  getProduct: defineEndpoint({
    name: 'Get product by id',
    method: 'GET',
    path: '/products/:id',
    responseSchema: ProductSchema,
  }),
  searchProducts: defineEndpoint({
    name: 'Search products',
    method: 'GET',
    path: '/products/search',
    responseSchema: ProductPageSchema,
  }),
  listBrands: defineEndpoint({
    name: 'List brands',
    method: 'GET',
    path: '/brands',
    responseSchema: z.array(BrandSchema),
  }),
  register: defineEndpoint({
    name: 'Register user',
    method: 'POST',
    path: '/users/register',
    responseSchema: UserSchema,
  }),
  login: defineEndpoint({
    name: 'Log in',
    method: 'POST',
    path: '/users/login',
    responseSchema: LoginResponseSchema,
  }),
  me: defineEndpoint({
    name: 'Current user',
    method: 'GET',
    path: '/users/me',
    auth: 'user',
    responseSchema: UserSchema,
  }),
  deleteUser: defineEndpoint({
    name: 'Delete user (admin)',
    method: 'DELETE',
    path: '/users/:id',
    auth: 'admin',
  }),
};
