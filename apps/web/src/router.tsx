import { createBrowserRouter, Navigate } from 'react-router-dom';
import App from './App';

export const router = createBrowserRouter([
  {
    path: '/',
    element: <App />,
    children: [
      { index: true, element: <Navigate to="/dashboard" replace /> },
      {
        path: 'dashboard',
        lazy: async () => {
          const { default: DashboardPage } = await import('@/pages/DashboardPage');
          return { Component: DashboardPage };
        },
      },
    ],
  },
  {
    path: '/login',
    lazy: async () => {
      const { default: LoginPage } = await import('@/pages/auth/LoginPage');
      return { Component: LoginPage };
    },
  },
  {
    path: '/register',
    lazy: async () => {
      const { default: RegisterPage } = await import('@/pages/auth/RegisterPage');
      return { Component: RegisterPage };
    },
  },
]);
