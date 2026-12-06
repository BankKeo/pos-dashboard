import { z } from 'zod';

export const codeField = z
  .string()
  .trim()
  .min(1, 'Code is required')
  .max(50, 'Code must be at most 50 characters')
  .regex(/^[A-Za-z0-9_-]+$/, 'Code may only contain letters, numbers, dashes and underscores');

export const optionalText = (max: number, label?: string) =>
  z
    .string()
    .trim()
    .max(max, `${label ?? 'Text'} must be at most ${max} characters`);

export const requiredText = (max: number, label: string) =>
  z.string().trim().min(1, `${label} is required`).max(max);

export function optionalEmailField(label = 'Email') {
  return z
    .string()
    .trim()
    .max(254)
    .refine(
      (value) => !value || z.email().safeParse(value).success,
      `Invalid ${label.toLowerCase()}`,
    );
}

export const optionalPhoneField = z.string().trim().max(30);
export const optionalUrlField = z.string().trim().max(500);

export function optionalMoneyField(label = 'Amount') {
  return z
    .string()
    .trim()
    .refine(
      (value) => !value || /^\d{1,10}(\.\d{1,2})?$/.test(value),
      `${label} must have at most 2 decimal places`,
    );
}

export function requiredMoneyField(label = 'Amount') {
  return z
    .string()
    .trim()
    .min(1, `${label} is required`)
    .regex(/^\d{1,10}(\.\d{1,2})?$/, `${label} must be a valid amount`);
}

export function requiredRateField(label = 'Value') {
  return z
    .string()
    .trim()
    .min(1, `${label} is required`)
    .regex(/^\d{1,8}(\.\d{1,4})?$/, `${label} must be a valid number`);
}

export function optionalRateField(label = 'Rate') {
  return z
    .string()
    .trim()
    .refine(
      (value) => !value || /^\d{1,8}(\.\d{1,4})?$/.test(value),
      `${label} must be a valid number`,
    );
}

export const optionalQuantityField = z
  .string()
  .trim()
  .refine(
    (value) => !value || /^\d{1,14}(\.\d{1,4})?$/.test(value),
    'Quantity must be a valid number',
  );

export const requiredQuantityField = z
  .string()
  .trim()
  .min(1, 'Quantity is required')
  .regex(/^\d{1,14}(\.\d{1,4})?$/, 'Quantity must be a valid number');

export const optionalDateField = z.string().trim();
