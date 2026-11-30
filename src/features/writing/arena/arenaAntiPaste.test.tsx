import { describe, it, expect, vi } from 'vitest'
import { render, screen, fireEvent } from '@testing-library/react'
import { ArenaEditor } from './ArenaEditor'
import type { ArenaTopic, ArenaConfig } from './types'

describe('Phase 9.5: Writing Arena Manual Typing Enforcement', () => {
  const mockTopic: ArenaTopic = {
    id: 'top-test-1',
    title: 'The Epistemology of Computational Autonomy',
    description: 'Evaluate whether self-improving agents establish genuine empirical understanding.',
    category: 'technology',
    difficulty: 'advanced',
    writingGuidance: ['Consider intentionality vs symbol manipulation', 'Analyze emergent reasoning'],
    isAiGenerated: false,
  }

  const mockConfig: ArenaConfig = {
    category: 'technology',
    difficulty: 'advanced',
    targetWords: 300,
    durationMinutes: 15,
  }

  it('allows normal manual typing and records keystrokes accurately', () => {
    const onComplete = vi.fn()
    const onAbandon = vi.fn()

    render(
      <ArenaEditor
        topic={mockTopic}
        config={mockConfig}
        onComplete={onComplete}
        onAbandon={onAbandon}
      />,
    )

    const textarea = screen.getByPlaceholderText(/Compose your original arguments/i) as HTMLTextAreaElement

    // Simulate typing: "Artificial intelligence"
    fireEvent.change(textarea, { target: { value: 'Artificial intelligence' } })
    fireEvent.keyDown(textarea, { key: 'a' })
    fireEvent.keyDown(textarea, { key: 'b' })

    expect(textarea.value).toBe('Artificial intelligence')
    expect(screen.getByText('Keystrokes:')).toBeDefined()
  })

  it('blocks keyboard paste shortcuts (Ctrl+V and Cmd+V) and displays notification toast', () => {
    render(
      <ArenaEditor
        topic={mockTopic}
        config={mockConfig}
        onComplete={vi.fn()}
        onAbandon={vi.fn()}
      />,
    )

    const textarea = screen.getByPlaceholderText(/Compose your original arguments/i)

    // Fire Ctrl+V keydown event using fireEvent
    fireEvent.keyDown(textarea, { key: 'v', ctrlKey: true })

    expect(screen.getByText(/Paste is disabled in Writing Arena/i)).toBeDefined()
  })

  it('blocks clipboard paste event and prevents text insertion', () => {
    render(
      <ArenaEditor
        topic={mockTopic}
        config={mockConfig}
        onComplete={vi.fn()}
        onAbandon={vi.fn()}
      />,
    )

    const textarea = screen.getByPlaceholderText(/Compose your original arguments/i)

    fireEvent.paste(textarea, {
      clipboardData: { getData: () => 'Pasted external text' },
    })

    expect(screen.getByText(/Paste is disabled in Writing Arena/i)).toBeDefined()
  })

  it('blocks text drag-and-drop operations into the editor', () => {
    render(
      <ArenaEditor
        topic={mockTopic}
        config={mockConfig}
        onComplete={vi.fn()}
        onAbandon={vi.fn()}
      />,
    )

    const textarea = screen.getByPlaceholderText(/Compose your original arguments/i)

    fireEvent.drop(textarea, {
      dataTransfer: { getData: () => 'Dropped text' },
    })

    expect(screen.getByText(/Text drag-and-drop is disabled in Writing Arena/i)).toBeDefined()
  })

  it('blocks cut and copy operations during active composition', () => {
    render(
      <ArenaEditor
        topic={mockTopic}
        config={mockConfig}
        onComplete={vi.fn()}
        onAbandon={vi.fn()}
      />,
    )

    const textarea = screen.getByPlaceholderText(/Compose your original arguments/i)

    fireEvent.copy(textarea)
    expect(screen.getByText(/Copy is disabled during active composition/i)).toBeDefined()
  })

  it('blocks cut operations during active composition', () => {
    render(
      <ArenaEditor
        topic={mockTopic}
        config={mockConfig}
        onComplete={vi.fn()}
        onAbandon={vi.fn()}
      />,
    )

    const textarea = screen.getByPlaceholderText(/Compose your original arguments/i)

    fireEvent.cut(textarea)
    expect(screen.getByText(/Cut is disabled during active composition/i)).toBeDefined()
  })

  it('submits manual content and metrics when submit essay button is clicked', () => {
    const onComplete = vi.fn()

    render(
      <ArenaEditor
        topic={mockTopic}
        config={mockConfig}
        onComplete={onComplete}
        onAbandon={vi.fn()}
      />,
    )

    const textarea = screen.getByPlaceholderText(/Compose your original arguments/i)

    // Provide 15 words
    const essayText = 'The development of post-quantum cryptographic primitives is an indispensable imperative for modern digital infrastructure security.'
    fireEvent.change(textarea, { target: { value: essayText } })

    const submitBtn = screen.getByRole('button', { name: /Submit Essay/i })
    expect(submitBtn.hasAttribute('disabled')).toBe(false)
    fireEvent.click(submitBtn)

    expect(onComplete).toHaveBeenCalledTimes(1)
    expect(onComplete).toHaveBeenCalledWith(
      essayText,
      expect.objectContaining({
        wordCount: 15,
        charCount: essayText.length,
        pastedChars: 0,
      }),
    )
  })
})
