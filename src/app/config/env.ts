import { z } from 'zod';

const envSchema = z.object({
  VITE_API_BASE_URL: z
    .string()
    .trim()
    .min(1, 'VITE_API_BASE_URL is required')
    .refine(
      (value) => value.startsWith('/') || /^https?:\/\//i.test(value),
      'VITE_API_BASE_URL must be an absolute URL or a root-relative path',
    ),
  VITE_API_MODE: z.enum(['mock', 'live']).default('mock'),
  VITE_APP_NAME: z.string().trim().min(1).default('Coffee POS'),
});

const parsed = envSchema.safeParse(import.meta.env);

if (!parsed.success) {
  const issues = parsed.error.issues
    .map((issue) => `${issue.path.join('.') || 'environment'}: ${issue.message}`)
    .join('\n');

  throw new Error(`Invalid environment configuration:\n${issues}`);
}

export const env = {
  ...parsed.data,
  VITE_API_BASE_URL: parsed.data.VITE_API_BASE_URL.replace(/\/+$/, ''),
} as const;

export const isMockApi = env.VITE_API_MODE === 'mock';
