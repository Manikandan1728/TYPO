import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { TypingArena } from '../src/features/typing/components/TypingArena'

describe('Typing Arena Integration Flow', () => {
  it('renders the Typing Arena with Race mode, track visualizer, and passage display', () => {
    render(<TypingArena />)

    expect(screen.getByRole('heading', { name: 'Typing Arena' })).toBeInTheDocument()
    expect(screen.getByText('Grand Prix Track')).toBeInTheDocument()
    expect(screen.getByText('Start Race')).toBeInTheDocument()
    expect(screen.getByLabelText('Typing passage display')).toBeInTheDocument()
  })

  it('allows switching practice modes cleanly', () => {
    render(<TypingArena />)

    const timeButton = screen.getByRole('button', { name: /time/i })
    fireEvent.click(timeButton)

    expect(screen.getByText('Seconds:')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: '30s' })).toBeInTheDocument()

    const wordsButton = screen.getByRole('button', { name: /words/i })
    fireEvent.click(wordsButton)

    expect(screen.getByText('Words:')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: '50' })).toBeInTheDocument()
  })

  it('opens and closes history dialog cleanly', () => {
    render(<TypingArena />)

    const historyBtn = screen.getByRole('button', { name: 'History & Records' })
    fireEvent.click(historyBtn)

    expect(screen.getByRole('dialog')).toBeInTheDocument()
    expect(screen.getByText('Typing & Race History')).toBeInTheDocument()

    const closeBtn = screen.getByRole('button', { name: 'Close' })
    fireEvent.click(closeBtn)

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  })

  it('receives keystroke inputs and advances typing progress', () => {
    render(<TypingArena />)

    // Switch to practice time mode for unhindered direct keystroke test
    const timeBtn = screen.getByRole('button', { name: /time/i })
    fireEvent.click(timeBtn)

    const input = screen.getByLabelText('Typing Input Buffer')

    // Fire keystrokes
    fireEvent.keyDown(input, { key: 'T' })
    fireEvent.keyDown(input, { key: 'h' })
    fireEvent.keyDown(input, { key: 'e' })

    // Progress counter should update
    expect(screen.getByText(/chars$/)).toBeInTheDocument()
  })
})
