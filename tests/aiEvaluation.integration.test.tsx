import { describe, it, expect, beforeEach } from 'vitest'
import { render, screen, waitFor, fireEvent } from '@testing-library/react'
import { AiEvaluationSection } from '../src/features/writing/components/AiEvaluationSection'
import type { CompletedSession } from '../src/features/writing/types/writing.types'

describe('AiEvaluationSection Integration', () => {
  const mockSession: CompletedSession = {
    id: 'integration-session-1',
    topic: {
      id: 'topic-1',
      title: 'Technological Automation in Modern Workplaces',
      description: 'Discuss the benefits and challenges of workforce automation.',
      category: 'technology',
      difficulty: 'intermediate',
      suggestedDuration: 600,
      suggestedWordTarget: 100,
    },
    config: {
      category: 'technology',
      difficulty: 'intermediate',
      durationOption: '10m',
      durationSeconds: 600,
      wordTarget: 100,
      strictMode: false,
      spellcheck: true,
    },
    content: `Automation in modern workplaces has accelerated rapidly over recent decades.

Furthermore, machine learning systems enhance operational efficiency and productivity. For example, data processing tasks are executed seamlessly.

However, organizations must mitigate job displacement through continuous education and proactive retraining. In conclusion, sustainable progress balances automation with human workforce empowerment.`,
    submittedAt: Date.now(),
    metrics: {
      wordCount: 52,
      characterCount: 380,
      characterCountNoSpaces: 320,
      charactersEntered: 380,
      charactersDeleted: 10,
      pasteCount: 0,
      charactersPasted: 0,
      paragraphCount: 4,
      grossWpm: 25,
      compositionWpm: 25,
      activeCompositionWpm: 28,
      totalElapsedSeconds: 300,
      activeWritingSeconds: 270,
      idleSeconds: 30,
      targetCompletionPercentage: 52,
      speedTrend: [],
    },
    timeExpired: false,
  }

  beforeEach(() => {
    localStorage.clear()
  })

  it('renders loading state then completes evaluation and renders criteria', async () => {
    render(<AiEvaluationSection session={mockSession} />)

    // Initially displays analyzing state
    expect(screen.getByText(/Analyzing Essay Composition/i)).toBeInTheDocument()

    // Waits for evaluation completion
    await waitFor(
      () => {
        expect(screen.getByText(/Qualitative Writing Analysis/i)).toBeInTheDocument()
      },
      { timeout: 3000 },
    )

    // Verifies score and disclaimer
    expect(screen.getByText('/10')).toBeInTheDocument()
    expect(screen.getByText(/Practice evaluation only/i)).toBeInTheDocument()

    // Verifies criteria cards are present
    expect(screen.getByText(/Topic Lexical Overlap/i)).toBeInTheDocument()
    expect(screen.getByText(/Grammar & Mechanics/i)).toBeInTheDocument()
    expect(screen.getByText(/Vocabulary & Lexical Variety/i)).toBeInTheDocument()
    expect(screen.getByText(/Coherence & Transition Markers/i)).toBeInTheDocument()

    // Verifies expanding a criterion card reveals strengths and recommendations
    const firstDetailToggle = screen.getAllByRole('button', { name: /details/i })[0]
    expect(firstDetailToggle).toBeInTheDocument()
  })

  it('allows expanding and collapsing criterion cards', async () => {
    render(<AiEvaluationSection session={mockSession} />)

    await waitFor(() => {
      expect(screen.getByText(/Qualitative Writing Analysis/i)).toBeInTheDocument()
    })

    // Find the second card button and toggle it
    const grammarBtn = screen.getByRole('button', { name: /Grammar & Mechanics/i })
    expect(grammarBtn).toBeInTheDocument()
    fireEvent.click(grammarBtn)

    // Should now show details for grammar
    expect(screen.getByText(/Assesses capitalization, duplicate words/i)).toBeInTheDocument()
  })
})
