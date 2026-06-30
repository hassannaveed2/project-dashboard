import { createBrowserRouter, Navigate } from 'react-router-dom';
import App from './App';
import AppShell from '@/components/layout/AppShell';
import AdminLayout from '@/components/layout/AdminLayout';
import LoginPage from '@/pages/auth/LoginPage';
import RegisterPage from '@/pages/auth/RegisterPage';
import DashboardPage from '@/pages/DashboardPage';
import AdminAnalyticsPage from '@/pages/admin/AdminAnalyticsPage';
import AdminUsersPage from '@/pages/admin/AdminUsersPage';
import AdminProjectsPage from '@/pages/admin/AdminProjectsPage';
import AdminSettingsPage from '@/pages/admin/AdminSettingsPage';

export const router = createBrowserRouter([
  { path: '/login', element: <LoginPage /> },
  { path: '/register', element: <RegisterPage /> },
  {
    path: '/',
    element: <App />,
    children: [
      {
        element: <AppShell />,
        children: [
          { index: true, element: <Navigate to="/dashboard" replace /> },
          { path: 'dashboard', element: <DashboardPage /> },
          {
            path: 'projects/:id',
            lazy: async () => {
              const { default: ProjectLayout } = await import('@/pages/project/ProjectLayout');
              return { Component: ProjectLayout };
            },
            children: [
              { index: true, element: <Navigate to="board" replace /> },
              {
                path: 'board',
                lazy: async () => {
                  const { default: BoardPage } = await import('@/pages/project/BoardPage');
                  return { Component: BoardPage };
                },
              },
              {
                path: 'list',
                lazy: async () => {
                  const { default: ListPage } = await import('@/pages/project/ListPage');
                  return { Component: ListPage };
                },
              },
              {
                path: 'calendar',
                lazy: async () => {
                  const { default: CalendarPage } = await import('@/pages/project/CalendarPage');
                  return { Component: CalendarPage };
                },
              },
              {
                path: 'progress',
                lazy: async () => {
                  const { default: ProgressPage } = await import('@/pages/project/ProgressPage');
                  return { Component: ProgressPage };
                },
              },
            ],
          },
          {
            path: 'admin',
            element: <AdminLayout />,
            children: [
              { index: true, element: <Navigate to="analytics" replace /> },
              { path: 'analytics', element: <AdminAnalyticsPage /> },
              { path: 'users',     element: <AdminUsersPage /> },
              { path: 'projects',  element: <AdminProjectsPage /> },
              { path: 'settings',  element: <AdminSettingsPage /> },
            ],
          },
        ],
      },
    ],
  },
]);
