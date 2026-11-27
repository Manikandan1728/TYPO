import { render, screen, within } from '@testing-library/react'
import { createMemoryRouter, RouterProvider } from 'react-router-dom'
import { describe, expect, it } from 'vitest'
import { RootLayout } from '../components/layout/RootLayout'
import { HomePage } from '../pages/HomePage'
import { WritingStudioPage } from '../pages/WritingStudioPage'
import { TypingArenaPage } from '../pages/TypingArenaPage'
import { NotFoundPage } from '../pages/NotFoundPage'

function renderRoute(path: string) {
  const router = createMemoryRouter(
    [
      {
        element: <RootLayout />,
        children: [
          { index: true, element: <HomePage /> },
          { path: 'writing', element: <WritingStudioPage /> },
          { path: 'arena', element: <TypingArenaPage /> },
          { path: '*', element: <NotFoundPage /> },
        ],
      },
    ],
    { initialEntries: [path] },
  )
  return render(<RouterProvider router={router} />)
}

describe('Routing', () => {
  it('renders the home page at /', () => {
    renderRoute('/')
    expect(screen.getByText(/WORD/)).toBeInTheDocument()
    expect(screen.getByText(/PACE/)).toBeInTheDocument()
  })

  it('renders the Writing Studio page at /writing', () => {
    renderRoute('/writing')
    expect(screen.getByRole('heading', { name: 'Writing Studio' })).toBeInTheDocument()
  })

  it('renders the Typing Arena page at /arena', () => {
    renderRoute('/arena')
    expect(screen.getByRole('heading', { name: 'Typing Arena' })).toBeInTheDocument()
  })

  it('renders 404 for unknown routes', () => {
    renderRoute('/unknown')
    expect(screen.getByText(/This page doesn/)).toBeInTheDocument()
  })
})

describe('Navigation', () => {
  it('shows the header with nav links', () => {
    renderRoute('/')
    const header = screen.getByRole('banner')
    expect(within(header).getByText('wordpace')).toBeInTheDocument()
  })

  it('shows the footer with copyright', () => {
    renderRoute('/')
    expect(screen.getByText(/Crafted for writers/)).toBeInTheDocument()
  })
})
