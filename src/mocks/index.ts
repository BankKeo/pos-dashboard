import type { AxiosInstance } from 'axios';

import { createMockAdapter } from './adapter';

/**
 * Installs the in-browser example API. Only used when VITE_API_MODE=mock.
 * The adapter is loaded dynamically so mock fixtures are not part of the
 * live-API production bundle.
 */
export function installMockApi(api: AxiosInstance): void {
  api.defaults.adapter = createMockAdapter();
}
