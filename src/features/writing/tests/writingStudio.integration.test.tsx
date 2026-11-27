import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import { createMemoryRouter, RouterProvider } from 'react-router-dom'
import { describe, it, expect, beforeEach } from 'vitest'
import { RootLayout } from '../../../components/layout/RootLayout'
import { WritingStudioPage } from '../../../pages/WritingStudioPage'

function renderWritingStudio() {
  const router = createMemoryRouter(
    [
      {
        element: <RootLayout />,
        children: [{ path: '/writing', element: <WritingStudioPage /> }],
      },
    ],
    { initialEntries: ['/writing'] },
  )
  return render(<RouterProvider router={router} />)
}

describe('Writing Studio Integration Flow', () => {
  beforeEach(() => {
    localStorage.clear()
  })

  it('renders the session setup view with initial topic and category options', async () => {
    renderWritingStudio()

    expect(screen.getByText('Intelligent Writing Studio')).toBeInTheDocument()
    expect(screen.getByText('Configure Your Writing Session')).toBeInTheDocument()
    expect(screen.getByText('1. Writing Category')).toBeInTheDocument()
    expect(screen.getByText('2. Difficulty Level')).toBeInTheDocument()
    expect(screen.getByText('3. Session Duration')).toBeInTheDocument()
    expect(screen.getByText(/Start Writing Session/)).toBeInTheDocument()
  })

  it('allows starting a writing session and entering the editor', async () => {
    renderWritingStudio()

    const startBtn = screen.getByText(/Start Writing Session/)
    fireEvent.click(startBtn)

    await waitFor(() => {
      expect(
        screen.getByPlaceholderText(/Begin composing your essay here/),
      ).toBeInTheDocument()
    })

    expect(screen.getByText(/Submit Essay/)).toBeInTheDocument()
    expect(screen.getByText(/Reset/)).toBeInTheDocument()
  })

  it('updates live word count as user types', async () => {
    renderWritingStudio()

    const startBtn = screen.getByText(/Start Writing Session/)
    fireEvent.click(startBtn)

    const textarea = await screen.findByPlaceholderText(/Begin composing your essay here/)
    fireEvent.change(textarea, {
      target: { value: 'This is my first test paragraph about technology.' },
    })

    // 8 words entered
    await waitFor(() => {
      expect(screen.getAllByText('8').length).toBeGreaterThan(0)
    })
  })

  it('toggles focus mode cleanly', async () => {
    renderWritingStudio()

    const startBtn = screen.getByText(/Start Writing Session/)
    fireEvent.click(startBtn)

    const focusBtn = await screen.findByRole('button', { name: /Focus Mode/i })
    fireEvent.click(focusBtn)

    expect(screen.getByText(/Exit Focus/i)).toBeInTheDocument()
  })

  it('prevents submitting an empty essay and displays error modal', async () => {
    renderWritingStudio()

    const startBtn = screen.getByText(/Start Writing Session/)
    fireEvent.click(startBtn)

    const submitBtn = await screen.findByRole('button', { name: /Submit Essay/i })
    fireEvent.click(submitBtn)

    await waitFor(() => {
      expect(screen.getByText('Cannot Submit')).toBeInTheDocument()
      expect(screen.getByText(/Empty essays cannot be submitted/)).toBeInTheDocument()
    })
  })

  it('submits a complete essay, displays performance report, and saves to history', async () => {
    renderWritingStudio()

    const startBtn = screen.getByText(/Start Writing Session/)
    fireEvent.click(startBtn)

    const textarea = await screen.findByPlaceholderText(/Begin composing your essay here/)
    const comprehensiveEssay = `Artificial intelligence is rapidly reshaping the contours of human labor and intellectual creation.
While automation has historically displaced manual tasks, modern neural systems challenge cognitive professions.
Educators must adapt by fostering critical discernment, ethical reflection, and deep synthesis.
This essay meets the word threshold comfortably and demonstrates full lifecycle testing.`

    fireEvent.change(textarea, { target: { value: comprehensiveEssay } })

    const submitBtn = screen.getByRole('button', { name: /Submit Essay/i })
    fireEvent.click(submitBtn)

    // Report should appear
    await waitFor(() => {
      expect(screen.getByText('Writing Studio Report')).toBeInTheDocument()
      expect(screen.getByText('Performance Analytics')).toBeInTheDocument()
      expect(screen.getByText('Session Velocity & Discipline')).toBeInTheDocument()
      expect(screen.getByText(/Practice Another Topic/)).toBeInTheDocument()
    })

    // Navigate to History
    const historyBtn = screen.getByRole('button', { name: 'Writing History' })
    fireEvent.click(historyBtn)

    await waitFor(() => {
      expect(screen.getByText('Writing Session History')).toBeInTheDocument()
      expect(screen.getByText(/Locally preserved essays/)).toBeInTheDocument()
    })
  })
})
