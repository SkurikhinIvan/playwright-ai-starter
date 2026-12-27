import { z } from 'zod';

export const ProductSchema = z.object({
  id: z.string(),
  name: z.string().min(1),
  price: z.number().nonnegative(),
  in_stock: z.boolean(),
  is_rental: z.boolean(),
  category: z.object({ id: z.string(), name: z.string() }),
  brand: z.object({ id: z.string(), name: z.string() }),
});

export const ProductPageSchema = z.object({
  current_page: z.number().int().positive(),
  last_page: z.number().int().positive(),
  per_page: z.number().int().positive(),
  total: z.number().int().nonnegative(),
  data: z.array(ProductSchema),
});

export const BrandSchema = z.object({ id: z.string(), name: z.string(), slug: z.string() });

export const LoginResponseSchema = z.object({
  access_token: z.string().min(20),
  token_type: z.string().optional(),
  expires_in: z.number().optional(),
});

export const AddressSchema = z.object({
  street: z.string(),
  city: z.string(),
  state: z.string().nullable().optional(),
  country: z.string(),
  postal_code: z.string().nullable().optional(),
});

export const UserSchema = z.object({
  id: z.string(),
  first_name: z.string(),
  last_name: z.string(),
  email: z.email(),
  address: AddressSchema.partial().optional(),
});

export type Product = z.infer<typeof ProductSchema>;
export type User = z.infer<typeof UserSchema>;
