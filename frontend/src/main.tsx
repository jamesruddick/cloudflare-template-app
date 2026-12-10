import { StrictMode } from 'react';
import { createRoot, hydrateRoot } from 'react-dom/client';
import { createBrowserRouter, RouterProvider } from 'react-router';
import { routes } from '@/App';
import { ErrorBoundary } from '@/components/ErrorBoundary';

const rootElement = document.getElementById('root');
if (!rootElement) {
  throw new Error('Root element #root not found');
}

const app = (
  <StrictMode>
    <ErrorBoundary>
      <RouterProvider router={createBrowserRouter(routes)} />
    </ErrorBoundary>
  </StrictMode>
);

if (rootElement.hasAttribute('data-ssr')) hydrateRoot(rootElement, app);
else createRoot(rootElement).render(app);
