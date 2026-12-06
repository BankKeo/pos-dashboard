import type { components, paths } from './openapi';

export type ApiSchemas = components['schemas'];
export type Schema<K extends keyof ApiSchemas> = ApiSchemas[K];
export type ApiPaths = paths;
