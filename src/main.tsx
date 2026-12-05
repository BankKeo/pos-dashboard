import { StrictMode } from 'react';

import { RouterProvider } from '@tanstack/react-router';
import { createRoot } from 'react-dom/client';

import { env, isMockApi } from '@/app/config/env';
import { AppProvider } from '@/app/providers/app-provider';
import { router } from '@/app/router';
import { api } from '@/lib/axios';
import '@/styles/globals.css';

async function bootstrap() {
  if (isMockApi) {
    const { installMockApi } = await import('@/mocks');
    installMockApi(api);
  }

  document.title = `${env.VITE_APP_NAME} Admin`;

  const rootElement = document.getElementById('root');

  if (!rootElement) {
    throw new Error('Root element not found');
  }

  createRoot(rootElement).render(
    <StrictMode>
      <AppProvider>
        <RouterProvider router={router} />
      </AppProvider>
    </StrictMode>,
  );
}

void bootstrap();
