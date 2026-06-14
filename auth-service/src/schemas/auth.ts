import { z } from 'zod';

export const loginSchema = z.object({
  email: z.string().trim().email().max(180).transform((value) => value.toLowerCase()),
  password: z.string().min(12).max(128),
});

export type LoginInput = z.infer<typeof loginSchema>;
