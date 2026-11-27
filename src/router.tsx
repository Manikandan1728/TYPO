import { createBrowserRouter } from 'react-router-dom'
import { RootLayout } from './components/layout/RootLayout'
import { HomePage } from './pages/HomePage'
import { WritingStudioPage } from './pages/WritingStudioPage'
import { TypingArenaPage } from './pages/TypingArenaPage'
import { NotFoundPage } from './pages/NotFoundPage'

export const router = createBrowserRouter([
  {
    element: <RootLayout />,
    children: [
      { index: true, element: <HomePage /> },
      { path: 'writing', element: <WritingStudioPage /> },
      { path: 'arena', element: <TypingArenaPage /> },
      { path: '*', element: <NotFoundPage /> },
    ],
  },
])
