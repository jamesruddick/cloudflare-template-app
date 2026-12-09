import { createBrowserRouter, RouterProvider } from 'react-router';
import { Layout } from '@/components/Layout';
import { RouteCrashPage } from '@/pages/ErrorPage';
import { Home } from '@/pages/Home';
import { NotFound } from '@/pages/NotFound';

const router = createBrowserRouter([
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
]);

export function App() {
  return <RouterProvider router={router} />;
}
