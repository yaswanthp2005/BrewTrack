import { createBrowserRouter, Navigate } from 'react-router-dom'

import { RootLayout } from '@/components/layout/root-layout'
import { HomePage } from '@/routes/home-page'

export const router = createBrowserRouter([
  {
    path: '/',
    element: <RootLayout />,
    children: [
      {
        index: true,
        element: <HomePage />,
      },
      {
        path: '*',
        element: <Navigate to="/" replace />,
      },
    ],
  },
])