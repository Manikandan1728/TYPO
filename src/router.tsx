import { createBrowserRouter } from 'react-router-dom'
import { RootLayout } from './components/layout/RootLayout'
import { HomePage } from './pages/HomePage'
import { NotFoundPage } from './pages/NotFoundPage'

export const router = createBrowserRouter([
  {
    element: <RootLayout />,
    children: [
      { index: true, element: <HomePage /> },
      {
        path: 'writing',
        lazy: async () => {
          const { WritingStudioPage } = await import('./pages/WritingStudioPage')
          return { Component: WritingStudioPage }
        },
      },
      {
        path: 'arena',
        lazy: async () => {
          const { TypingArenaPage } = await import('./pages/TypingArenaPage')
          return { Component: TypingArenaPage }
        },
      },
      { path: '*', element: <NotFoundPage /> },
    ],
  },
])
