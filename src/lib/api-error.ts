import { isAxiosError } from 'axios';
import type { FieldValues, Path, UseFormSetError } from 'react-hook-form';

import type { ApiErrorBody, ApiErrorDetail } from '@/types/api';

export interface NormalizedApiError {
  status?: number;
  code: string;
  message: string;
  details: ApiErrorDetail[];
}

export function normalizeApiError(error: unknown): NormalizedApiError {
  if (isAxiosError<ApiErrorBody>(error)) {
    if (error.code === 'ERR_CANCELED') {
      return {
        code: 'REQUEST_CANCELED',
        message: 'The request was canceled.',
        details: [],
      };
    }

    const body = error.response?.data;

    if (body?.error) {
      return {
        status: error.response?.status,
        code: body.error.code,
        message: body.error.message,
        details: body.error.details ?? [],
      };
    }

    if (!error.response) {
      return {
        code: 'NETWORK_ERROR',
        message: 'Unable to reach the API. Check your connection and try again.',
        details: [],
      };
    }

    return {
      status: error.response.status,
      code: 'HTTP_ERROR',
      message: error.message || 'The request failed.',
      details: [],
    };
  }

  if (error instanceof Error) {
    return {
      code: 'UNKNOWN_ERROR',
      message: error.message,
      details: [],
    };
  }

  return {
    code: 'UNKNOWN_ERROR',
    message: 'Something went wrong. Please try again.',
    details: [],
  };
}

export function getApiErrorMessage(error: unknown, fallback = 'Something went wrong.'): string {
  const normalized = normalizeApiError(error);

  return normalized.message || fallback;
}

export function getApiFieldErrors(error: unknown): Record<string, string[]> {
  const normalized = normalizeApiError(error);
  const fieldErrors: Record<string, string[]> = {};

  for (const detail of normalized.details) {
    const message = detail.message.trim();

    if (!detail.path || !message) {
      continue;
    }

    const messages = fieldErrors[detail.path] ?? [];
    messages.push(message);
    fieldErrors[detail.path] = messages;
  }

  return fieldErrors;
}

export function applyApiFieldErrors<T extends FieldValues>(
  error: unknown,
  setError: UseFormSetError<T>,
): boolean {
  const fieldErrors = getApiFieldErrors(error);
  const entries = Object.entries(fieldErrors);

  for (const [path, messages] of entries) {
    const message = messages[0];

    if (message) {
      setError(path as Path<T>, { type: 'server', message });
    }
  }

  return entries.length > 0;
}

export function getApiErrorStatus(error: unknown): number | undefined {
  return isAxiosError(error) ? error.response?.status : undefined;
}
