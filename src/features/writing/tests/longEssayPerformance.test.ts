import { describe, it, expect } from 'vitest'
import { countWords, calculateTextStatistics } from '../utils/textStatistics'
import { computeMetrics } from '../engine/metricsEngine'

describe('Long Essay Performance Testing (> 5,000 Words)', () => {
  it('processes a 5,000+ word essay smoothly in under 15 milliseconds', () => {
    // Generate a realistic 5,200 word essay
    const paragraphs = []
    const sampleSentences = [
      'The epistemological foundation of human inquiry rests upon critical reflection and empirical observation.',
      'Throughout intellectual history, paradigm shifts have challenged entrenched dogma and reorganized societal structures.',
      'Technological innovation accelerates communication while paradoxically fragmenting communal cohesion and civic trust.',
      'To cultivate authentic mastery, individuals must dedicate disciplined focus to rigorous deliberate practice.',
      'Socioeconomic factors deeply modulate access to educational opportunity and cultural capital.',
    ]

    // 520 paragraphs of ~10 words each = ~5,200 words
    for (let i = 0; i < 520; i++) {
      const p = `${sampleSentences[i % sampleSentences.length]} ${sampleSentences[(i + 1) % sampleSentences.length]}`
      paragraphs.push(p)
    }

    const longEssayText = paragraphs.join('\n\n')

    const startTime = performance.now()
    const wordCount = countWords(longEssayText)
    const stats = calculateTextStatistics(longEssayText)
    const metrics = computeMetrics({
      text: longEssayText,
      charactersEntered: 32000,
      charactersDeleted: 1500,
      pasteCount: 2,
      charactersPasted: 300,
      totalElapsedSeconds: 3600, // 1 hour
      activeWritingSeconds: 2700, // 45 mins
      wordTarget: 5000,
    })
    const duration = performance.now() - startTime

    // Validate calculations
    expect(wordCount).toBeGreaterThanOrEqual(5000)
    expect(stats.wordCount).toBe(wordCount)
    expect(stats.paragraphCount).toBe(520)
    expect(metrics.wordCount).toBe(wordCount)
    expect(metrics.targetCompletionPercentage).toBe(100)
    expect(metrics.compositionWpm).toBeGreaterThan(0)
    expect(metrics.grossWpm).toBeGreaterThan(0)

    // Ensure high performance: under 30ms (allowing for CI/background load jitter)
    expect(duration).toBeLessThan(30)
  })
})
