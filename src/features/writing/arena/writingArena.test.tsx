import { describe, it, expect, vi } from 'vitest'
import { render, screen, fireEvent } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { ArenaRadarChart } from './ArenaRadarChart'
import { ArenaSetupModal } from './ArenaSetupModal'
import { ArenaTopicCard } from './ArenaTopicCard'
import { ArenaReportModal } from './ArenaReportModal'
import type { ArenaCriterionResult, ArenaTopic, ArenaConfig, ArenaMetrics, ArenaEvaluationResult } from './types'

describe('AI Writing Arena Frontend Components (Phase 9.1)', () => {
  describe('ArenaRadarChart', () => {
    const mockCriteria: ArenaCriterionResult[] = [
      { criterion: 'topic_relevance', title: 'Topic Relevance', scoreOutOfTen: 9, scorePercentage: 90, weightPercentage: 20, tier: 'exemplary', explanation: '', strengths: [], actionableImprovements: [] },
      { criterion: 'grammar', title: 'Grammar', scoreOutOfTen: 8, scorePercentage: 80, weightPercentage: 15, tier: 'proficient', explanation: '', strengths: [], actionableImprovements: [] },
      { criterion: 'coherence_organization', title: 'Coherence', scoreOutOfTen: 8.5, scorePercentage: 85, weightPercentage: 15, tier: 'exemplary', explanation: '', strengths: [], actionableImprovements: [] },
      { criterion: 'argument_quality', title: 'Argument Quality', scoreOutOfTen: 7.5, scorePercentage: 75, weightPercentage: 15, tier: 'proficient', explanation: '', strengths: [], actionableImprovements: [] },
      { criterion: 'vocabulary', title: 'Vocabulary', scoreOutOfTen: 7, scorePercentage: 70, weightPercentage: 10, tier: 'proficient', explanation: '', strengths: [], actionableImprovements: [] },
      { criterion: 'clarity', title: 'Clarity', scoreOutOfTen: 8, scorePercentage: 80, weightPercentage: 10, tier: 'proficient', explanation: '', strengths: [], actionableImprovements: [] },
      { criterion: 'idea_development', title: 'Idea Dev', scoreOutOfTen: 7.8, scorePercentage: 78, weightPercentage: 10, tier: 'proficient', explanation: '', strengths: [], actionableImprovements: [] },
      { criterion: 'spelling_punctuation', title: 'Mechanics', scoreOutOfTen: 9.5, scorePercentage: 95, weightPercentage: 5, tier: 'exemplary', explanation: '', strengths: [], actionableImprovements: [] },
    ]

    it('renders radar chart SVG polygon with all 8 vertices', () => {
      const { container } = render(<ArenaRadarChart criteria={mockCriteria} size={300} />)
      const polygon = container.querySelector('polygon[fill="rgba(198, 244, 50, 0.2)"]')
      expect(polygon).toBeDefined()
      expect(polygon?.getAttribute('points')?.split(' ')).toHaveLength(8)
    })
  })

  describe('ArenaSetupModal', () => {
    it('computes target composition WPM accurately from words and duration', () => {
      const onConfirm = vi.fn()
      render(
        <ArenaSetupModal
          isOpen={true}
          initialConfig={{ targetWords: 300, durationMinutes: 15, category: 'technology', difficulty: 'intermediate' }}
          onConfirm={onConfirm}
        />,
      )

      // 300 words / 15 minutes = 20 WPM
      expect(screen.getByText('20')).toBeDefined()
      expect(screen.getByText('Required Composition Cadence')).toBeDefined()
    })

    it('displays high speed warning when target composition WPM >= 45', () => {
      render(
        <ArenaSetupModal
          isOpen={true}
          initialConfig={{ targetWords: 500, durationMinutes: 10, category: 'technology', difficulty: 'advanced' }}
          onConfirm={vi.fn()}
        />,
      )

      // 500 words / 10 minutes = 50 WPM >= 45
      expect(screen.getByText(/High target speed/i)).toBeDefined()
    })

    it('displays manual typing integrity notice in setup modal', () => {
      render(
        <ArenaSetupModal
          isOpen={true}
          initialConfig={{ targetWords: 300, durationMinutes: 15, category: 'technology', difficulty: 'intermediate' }}
          onConfirm={vi.fn()}
        />,
      )

      expect(screen.getByText(/Manual Typing Integrity/i)).toBeDefined()
      expect(screen.getByText(/Manual typing only\. Clipboard and external text insertion are disabled/i)).toBeDefined()
    })

    it('submits selected parameters on form submit', () => {
      const onConfirm = vi.fn()
      render(
        <ArenaSetupModal
          isOpen={true}
          initialConfig={{ targetWords: 250, durationMinutes: 10, category: 'science', difficulty: 'intermediate' }}
          onConfirm={onConfirm}
        />,
      )

      const submitBtn = screen.getByRole('button', { name: /Generate AI Topic & Start/i })
      fireEvent.click(submitBtn)

      expect(onConfirm).toHaveBeenCalledTimes(1)
      expect(onConfirm).toHaveBeenCalledWith(
        expect.objectContaining({
          targetWords: 250,
          durationMinutes: 10,
          category: 'science',
        }),
      )
    })
  })

  describe('ArenaTopicCard', () => {
    const mockTopic: ArenaTopic = {
      id: 'top-1',
      title: 'Quantum Supremacy and Asymmetric Cryptography',
      description: 'Analyze whether post-quantum algorithms will neutralize current threats.',
      category: 'science',
      difficulty: 'advanced',
      writingGuidance: ['Examine RSA vulnerabilities', 'Propose lattice-based mitigation'],
      isAiGenerated: true,
    }

    const mockConfig: ArenaConfig = {
      category: 'science',
      difficulty: 'advanced',
      targetWords: 400,
      durationMinutes: 20,
    }

    it('renders topic title, guidance, and triggers sprint start', () => {
      const onStart = vi.fn()
      render(
        <ArenaTopicCard
          topic={mockTopic}
          config={mockConfig}
          regenerationsLeft={3}
          isRegenerating={false}
          onRegenerate={vi.fn()}
          onStart={onStart}
          onReconfigure={vi.fn()}
        />,
      )

      expect(screen.getByText('Quantum Supremacy and Asymmetric Cryptography')).toBeDefined()
      expect(screen.getByText('Examine RSA vulnerabilities')).toBeDefined()

      const startBtn = screen.getByRole('button', { name: /Begin Writing Sprint/i })
      fireEvent.click(startBtn)
      expect(onStart).toHaveBeenCalledTimes(1)
    })
  })

  describe('ArenaReportModal', () => {
    const mockTopic: ArenaTopic = {
      id: 'top-1',
      title: 'Autonomous Systems Liability',
      description: 'Liability in AI decision systems.',
      category: 'technology',
      difficulty: 'intermediate',
      writingGuidance: [],
      isAiGenerated: true,
    }

    const mockConfig: ArenaConfig = {
      category: 'technology',
      difficulty: 'intermediate',
      targetWords: 300,
      durationMinutes: 15,
    }

    const mockMetrics: ArenaMetrics = {
      wordCount: 312,
      charCount: 1850,
      keystrokes: 1950,
      backspaces: 45,
      pastedChars: 0,
      elapsedSeconds: 780,
      remainingSeconds: 120,
      compositionWpm: 24,
      grossWpm: 30,
      targetWpm: 20,
      accuracy: 97,
      wpmTimeline: [],
    }

    const mockEvaluation: ArenaEvaluationResult = {
      id: 'eval-1',
      overallScoreOutOfTen: 8.8,
      overallSummary: 'Exceptional thesis formulation and syntactic cadence.',
      criteria: [
        { criterion: 'topic_relevance', title: 'Topic Relevance', scoreOutOfTen: 9, scorePercentage: 90, weightPercentage: 20, tier: 'exemplary', explanation: 'Strong focus.', strengths: ['Thematic alignment'], actionableImprovements: [] },
      ],
      corrections: [],
      practicePlan: [
        { title: 'Dialectical Drill', description: 'Counter-argument drill.', targetArea: 'Argument Quality' },
      ],
      providerLabel: 'TYPO AI',
      modelIdentifier: 'gemini-2.5-flash',
      processingTimeMs: 100,
    }

    it('renders holistic score 88/100 and proficiency tier for general category', () => {
      render(
        <MemoryRouter>
          <ArenaReportModal
            topic={mockTopic}
            config={mockConfig}
            metrics={mockMetrics}
            evaluation={mockEvaluation}
            onRestart={vi.fn()}
          />
        </MemoryRouter>,
      )

      expect(screen.getByText('88')).toBeDefined()
      expect(screen.getAllByText(/exemplary/i).length).toBeGreaterThanOrEqual(1)
    })

    it('renders official estimated exam band for IELTS category', () => {
      render(
        <MemoryRouter>
          <ArenaReportModal
            topic={{ ...mockTopic, category: 'ielts' }}
            config={{ ...mockConfig, category: 'ielts' }}
            metrics={mockMetrics}
            evaluation={mockEvaluation}
            onRestart={vi.fn()}
          />
        </MemoryRouter>,
      )

      expect(screen.getByText('88')).toBeDefined()
      expect(screen.getByText('Est. IELTS Band')).toBeDefined()
      expect(screen.getByText('8.0')).toBeDefined() // (8.8/10) * 9 = 7.92 rounded to nearest 0.5 -> 8.0
    })

    it('renders Content Not Evaluable card and hides rubric scores for non-evaluable submission', () => {
      const nonEvaluableEvaluation: ArenaEvaluationResult = {
        id: 'eval-noneval-1',
        evaluationStatus: 'non_evaluable',
        isEvaluable: false,
        evaluabilityReason: 'The submission consists of random keyboard mashing with no recognizable English words.',
        overallScoreOutOfTen: null,
        overallSummary: 'The submission consists of random keyboard mashing with no recognizable English words.',
        criteria: [],
        corrections: [],
        practicePlan: [],
        providerLabel: 'TYPO Evaluability Gateway',
        modelIdentifier: 'gemini-2.5-flash',
        processingTimeMs: 15,
      }

      render(
        <MemoryRouter>
          <ArenaReportModal
            topic={mockTopic}
            config={mockConfig}
            metrics={mockMetrics}
            evaluation={nonEvaluableEvaluation}
            onRestart={vi.fn()}
          />
        </MemoryRouter>,
      )

      expect(screen.getAllByText(/Not Evaluable/i).length).toBeGreaterThanOrEqual(1)
      expect(screen.getAllByText(/random keyboard mashing/i).length).toBeGreaterThanOrEqual(1)
      expect(screen.queryByText('/100')).toBeNull()
      expect(screen.getByText('Speed & Composition Cadence')).toBeDefined()
    })
  })
})
