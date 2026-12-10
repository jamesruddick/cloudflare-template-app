import type { RouteObject } from 'react-router';
import { Layout } from '@/components/Layout';
import { RouteCrashPage } from '@/pages/ErrorPage';
import { Home } from '@/pages/Home';
import { NotFound } from '@/pages/NotFound';

export const routes: RouteObject[] = [
  {
    element: <Layout />,
    errorElement: <RouteCrashPage standalone />,
    children: [
      {
        errorElement: <RouteCrashPage />,
        children: [
          { index: true, element: <Home /> },
          { path: '*', element: <NotFound /> },
        ],
      },
    ],
  },
];
