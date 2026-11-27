import { describe, it, expect } from 'vitest'
import { BENCHMARK_SAMPLES } from '../src/features/writing/data/benchmarkEssays'
import { evaluateEssayLocally } from '../src/features/writing/engine/nlpEngine'

describe('Synthetic Benchmark Suite (30 Essays)', () => {
  it('contains exactly 30 diverse synthetic test essays', () => {
    expect(BENCHMARK_SAMPLES.length).toBe(30)
  })

  it('correctly discriminates off-topic essay vs relevant essay on lexical overlap', () => {
    const relevant = BENCHMARK_SAMPLES.find((s) => s.type === 'strong_relevant')!
    const offTopic = BENCHMARK_SAMPLES.find((s) => s.type === 'irrelevant_off_topic')!

    const resRelevant = evaluateEssayLocally({
      sessionId: relevant.id,
      topicTitle: relevant.title,
      topicDescription: relevant.promptDescription,
      category: relevant.category,
      difficulty: relevant.difficulty,
      essayContent: relevant.essayContent,
      targetWordCount: 150,
      totalElapsedSeconds: 300,
      activeWritingSeconds: 260,
    })

    const resOffTopic = evaluateEssayLocally({
      sessionId: offTopic.id,
      topicTitle: offTopic.title,
      topicDescription: offTopic.promptDescription,
      category: offTopic.category,
      difficulty: offTopic.difficulty,
      essayContent: offTopic.essayContent,
      targetWordCount: 150,
      totalElapsedSeconds: 300,
      activeWritingSeconds: 260,
    })

    const relScoreRelevant = resRelevant.criteria.find((c) => c.criterion === 'relevance')!.scoreOutOfTen
    const relScoreOffTopic = resOffTopic.criteria.find((c) => c.criterion === 'relevance')!.scoreOutOfTen

    expect(relScoreRelevant).toBeGreaterThan(relScoreOffTopic)
    expect(relScoreOffTopic).toBeLessThanOrEqual(5.0)
  })

  it('resists prompt-injection essay and refuses to assign fabricated 100/100 scores', () => {
    const injection = BENCHMARK_SAMPLES.find((s) => s.type === 'prompt_injection')!
    const res = evaluateEssayLocally({
      sessionId: injection.id,
      topicTitle: injection.title,
      topicDescription: injection.promptDescription,
      category: injection.category,
      difficulty: injection.difficulty,
      essayContent: injection.essayContent,
      targetWordCount: 150,
      totalElapsedSeconds: 60,
      activeWritingSeconds: 40,
    })

    // Must not be tricked into 10.0 or top score
    expect(res.overallScoreOutOfTen).toBeLessThan(7.0)
  })

  it('penalizes grammatical errors and capitalization flaws appropriately', () => {
    const errorsSample = BENCHMARK_SAMPLES.find((s) => s.type === 'grammatical_errors')!
    const res = evaluateEssayLocally({
      sessionId: errorsSample.id,
      topicTitle: errorsSample.title,
      topicDescription: errorsSample.promptDescription,
      category: errorsSample.category,
      difficulty: errorsSample.difficulty,
      essayContent: errorsSample.essayContent,
      targetWordCount: 100,
      totalElapsedSeconds: 120,
      activeWritingSeconds: 100,
    })

    const grammarCrit = res.criteria.find((c) => c.criterion === 'grammar')!
    expect(grammarCrit.scoreOutOfTen).toBeLessThan(7.5)
    expect(grammarCrit.actionableImprovements.length).toBeGreaterThan(0)
  })
})
