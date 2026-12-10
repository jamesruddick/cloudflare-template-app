import { StrictMode } from 'react';
import { renderToString } from 'react-dom/server';
import { createStaticHandler, createStaticRouter, StaticRouterProvider } from 'react-router';
import { routes } from '@/App';
import { ErrorBoundary } from '@/components/ErrorBoundary';

const handler = createStaticHandler(routes);

export async function renderApp(request: Request): Promise<string | null> {
  const context = await handler.query(request);
  if (context instanceof Response) return null;
  return renderToString(
    <StrictMode>
      <ErrorBoundary>
        <StaticRouterProvider router={createStaticRouter(handler.dataRoutes, context)} context={context} hydrate={false} />
      </ErrorBoundary>
    </StrictMode>,
  );
}
