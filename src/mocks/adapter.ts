import {
  AxiosError,
  AxiosHeaders,
  CanceledError,
  type AxiosAdapter,
  type AxiosResponse,
  type GenericAbortSignal,
  type InternalAxiosRequestConfig,
} from 'axios';

import type { ApiErrorBody } from '@/types/api';
import { handleMockRequest, MockHttpError } from './handlers';

const STATUS_TEXT: Record<number, string> = {
  200: 'OK',
  201: 'Created',
  204: 'No Content',
  400: 'Bad Request',
  401: 'Unauthorized',
  403: 'Forbidden',
  404: 'Not Found',
  409: 'Conflict',
  422: 'Unprocessable Entity',
  500: 'Internal Server Error',
};

function parseBody(data: unknown): unknown {
  if (typeof data !== 'string') {
    return data;
  }

  try {
    return JSON.parse(data) as unknown;
  } catch {
    return data;
  }
}

function normalizePath(config: InternalAxiosRequestConfig): string {
  const url = config.url ?? '';

  if (/^https?:\/\//i.test(url)) {
    return new URL(url).pathname.replace(/^\/api\/v\d+/i, '');
  }

  return url.split('?')[0] ?? '/';
}

function getAuthorization(config: InternalAxiosRequestConfig): string | undefined {
  const header = config.headers.get('Authorization');

  return typeof header === 'string' ? header : undefined;
}

function wait(ms: number, signal: GenericAbortSignal | undefined): Promise<void> {
  return new Promise((resolve, reject) => {
    if (signal?.aborted) {
      reject(new CanceledError('Request canceled'));
      return;
    }

    const timeout = window.setTimeout(() => {
      signal?.removeEventListener?.('abort', onAbort);
      resolve();
    }, ms);

    const onAbort = () => {
      window.clearTimeout(timeout);
      reject(new CanceledError('Request canceled'));
    };

    signal?.addEventListener?.('abort', onAbort);
  });
}

function createResponse(
  config: InternalAxiosRequestConfig,
  status: number,
  data: unknown,
): AxiosResponse {
  return {
    data,
    status,
    statusText: STATUS_TEXT[status] ?? 'OK',
    headers: new AxiosHeaders(),
    config,
  };
}

export function createMockAdapter(): AxiosAdapter {
  return async (config: InternalAxiosRequestConfig) => {
    await wait(180 + Math.random() * 320, config.signal);

    try {
      const result = handleMockRequest({
        method: (config.method ?? 'get').toLowerCase(),
        path: normalizePath(config),
        params: (config.params ?? {}) as Record<string, unknown>,
        body: parseBody(config.data),
        authorization: getAuthorization(config),
      });

      return createResponse(config, result.status, result.data);
    } catch (error) {
      if (error instanceof MockHttpError) {
        const body: ApiErrorBody = {
          error: {
            code: error.code,
            message: error.message,
            requestId: crypto.randomUUID(),
            details: error.details,
          },
        };

        throw new AxiosError(
          error.message,
          error.code,
          config,
          undefined,
          createResponse(config, error.status, body),
        );
      }

      throw error;
    }
  };
}
