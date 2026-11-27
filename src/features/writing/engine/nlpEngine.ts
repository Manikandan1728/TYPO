import type {
  EvaluationCriterionFeedback,
  EvaluationLexicalMetrics,
  EvaluationRequest,
  EvaluationResult,
  ScoreTier,
} from '../types/aiEvaluation.types'

/**
 * Common English stopwords for lexical overlap extraction.
 */
const STOPWORDS = new Set([
  'a', 'about', 'above', 'after', 'again', 'against', 'all', 'am', 'an', 'and', 'any', 'are', 'aren',
  'as', 'at', 'be', 'because', 'been', 'before', 'being', 'below', 'between', 'both', 'but', 'by',
  'can', 'could', 'did', 'do', 'does', 'doing', 'down', 'during', 'each', 'few', 'for', 'from',
  'further', 'had', 'has', 'have', 'having', 'he', 'her', 'here', 'hers', 'herself', 'him', 'himself',
  'his', 'how', 'i', 'if', 'in', 'into', 'is', 'it', 'its', 'itself', 'just', 'me', 'more', 'most',
  'my', 'myself', 'no', 'nor', 'not', 'now', 'of', 'off', 'on', 'once', 'only', 'or', 'other', 'our',
  'ours', 'ourselves', 'out', 'over', 'own', 'same', 'she', 'should', 'so', 'some', 'such', 'than',
  'that', 'the', 'their', 'theirs', 'them', 'themselves', 'then', 'there', 'these', 'they', 'this',
  'those', 'through', 'to', 'too', 'under', 'until', 'up', 'very', 'was', 'we', 'were', 'what', 'when',
  'where', 'which', 'while', 'who', 'whom', 'why', 'with', 'would', 'you', 'your', 'yours', 'yourself',
])

/**
 * Common formal discourse markers / cohesive devices categorized by rhetorical function.
 * Note: These are heuristic indicators of transitional flow, not proof of deep logical cohesion.
 */
const TRANSITION_WORDS: Record<string, string[]> = {
  addition: ['furthermore', 'moreover', 'in addition', 'additionally', 'besides', 'further'],
  contrast: ['however', 'nevertheless', 'on the other hand', 'in contrast', 'conversely', 'nonetheless', 'despite', 'whereas', 'although'],
  causation: ['consequently', 'therefore', 'as a result', 'thus', 'hence', 'accordingly'],
  exemplification: ['for example', 'for instance', 'specifically', 'to illustrate', 'namely'],
  sequence: ['firstly', 'secondly', 'thirdly', 'subsequently', 'finally', 'initially'],
  conclusion: ['in conclusion', 'to summarize', 'overall', 'ultimately', 'in summary'],
}

/**
 * Formal and analytical vocabulary terms commonly found in structured essays.
 */
const ACADEMIC_VOCABULARY = new Set([
  'accelerate', 'accumulate', 'adequate', 'advocate', 'aggregate', 'allocate', 'ambiguous', 'anticipate',
  'arbitrary', 'articulate', 'ascertain', 'assert', 'attribute', 'augment', 'autonomous', 'catalyst',
  'coherent', 'collaborate', 'commensurate', 'comprehensive', 'concur', 'concurrent', 'confine',
  'conform', 'consensus', 'consequent', 'constitute', 'constrain', 'contemporary', 'contradict',
  'correlation', 'counterpart', 'culminate', 'deficiency', 'delineate', 'demonstrate', 'depict',
  'derive', 'deteriorate', 'deviate', 'differentiate', 'diminish', 'discern', 'disparity', 'disseminate',
  'distort', 'divergent', 'diversify', 'elucidate', 'empirical', 'enhance', 'encompass', 'equitable',
  'eradicate', 'escalate', 'exemplify', 'exert', 'expedite', 'explicit', 'facilitate', 'fluctuate',
  'fundamental', 'generate', 'hierarchy', 'hypothesize', 'illustrate', 'implication', 'implicit',
  'inadvertent', 'incentive', 'incompatible', 'incorporate', 'indicate', 'indispensable', 'inherent',
  'innovative', 'insurmountable', 'integrate', 'intermittent', 'intrinsic', 'invariable', 'invoke',
  'isolate', 'judicious', 'juxtapose', 'lucid', 'magnitude', 'manifest', 'meticulous', 'mitigate',
  'necessitate', 'negligible', 'paradox', 'paramount', 'perceive', 'pervasive', 'plausible', 'potential',
  'pragmatic', 'precedent', 'preclude', 'predominant', 'profound', 'proliferate', 'prominent', 'qualitative',
  'quantitative', 'rationalize', 'reciprocal', 'reconcile', 'refine', 'reinforce', 'relinquish', 'resilient',
  'scrutinize', 'simultaneous', 'subsequent', 'substantial', 'substantiate', 'succinct', 'sufficient',
  'surmount', 'sustainable', 'tangible', 'tenet', 'ubiquitous', 'unprecedented', 'utilize', 'validate',
  'viable', 'vulnerable',
])

export interface NlpAnalysis {
  words: string[]
  uniqueWords: Set<string>
  sentences: string[]
  paragraphs: string[]
  lexicalMetrics: EvaluationLexicalMetrics
  cohesiveMarkersFound: { category: string; marker: string }[]
  academicWordsFound: string[]
  keywordOverlapScore: number
  relevanceKeywordsFound: string[]
  grammarIssuesDetected: { rule: string; context: string }[]
}

/**
 * Counts syllables approximately for English words.
 */
function countSyllables(word: string): number {
  const clean = word.toLowerCase().replace(/[^a-z]/g, '')
  if (clean.length <= 3) return 1
  const modified = clean
    .replace(/(?:[^laeiouy]|ed|es|e)$/, '')
    .replace(/^y/, '')
  const matches = modified.match(/[aeiouy]{1,2}/g)
  return matches ? Math.max(1, matches.length) : 1
}

/**
 * Calculates Flesch-Kincaid Reading Ease.
 * Formula: 206.835 - 1.015 * (total_words / total_sentences) - 84.6 * (total_syllables / total_words)
 */
function calculateReadingEase(totalWords: number, totalSentences: number, totalSyllables: number): number {
  if (totalWords === 0 || totalSentences === 0) return 0
  const asl = totalWords / totalSentences
  const asw = totalSyllables / totalWords
  const score = 206.835 - 1.015 * asl - 84.6 * asw
  return Math.max(0, Math.min(100, Math.round(score * 10) / 10))
}

/**
 * Analyzes raw text into tokens, sentences, paragraphs, and linguistic markers.
 */
export function analyzeEssayText(content: string, topicTitle: string, topicDescription: string): NlpAnalysis {
  const rawParagraphs = content.split(/\n\s*\n/).map((p) => p.trim()).filter((p) => p.length > 0)
  const paragraphs = rawParagraphs.length > 0 ? rawParagraphs : [content.trim()]

  // Sentence split (punctuation followed by whitespace or end of string)
  const sentences = content
    .split(/(?<=[.!?])\s+/)
    .map((s) => s.trim())
    .filter((s) => s.length > 0)

  // Tokenization (words)
  const words = (content.match(/\b[A-Za-z0-9'-]+\b/g) || []).map((w) => w.toLowerCase())
  const uniqueWords = new Set(words)

  let totalSyllables = 0
  for (const w of words) {
    totalSyllables += countSyllables(w)
  }

  // Lexical diversity (TTR). Note: TTR naturally decreases as text length increases.
  const typeTokenRatio = words.length > 0 ? Math.round((uniqueWords.size / words.length) * 100) / 100 : 0

  // Sentence length
  const averageSentenceLength =
    sentences.length > 0 ? Math.round((words.length / sentences.length) * 10) / 10 : 0

  // Readability
  const readabilityScore = calculateReadingEase(words.length, sentences.length, totalSyllables)

  // Academic Vocabulary
  const academicWordsFound = Array.from(uniqueWords).filter((w) => ACADEMIC_VOCABULARY.has(w))

  // Discourse / Cohesive Markers
  const lowerContent = content.toLowerCase()
  const cohesiveMarkersFound: { category: string; marker: string }[] = []
  let transitionWordCount = 0

  for (const [category, markers] of Object.entries(TRANSITION_WORDS)) {
    for (const marker of markers) {
      const regex = new RegExp(`\\b${marker}\\b`, 'gi')
      const matches = lowerContent.match(regex)
      if (matches) {
        cohesiveMarkersFound.push({ category, marker })
        transitionWordCount += matches.length
      }
    }
  }

  // Topic Lexical Overlap via Keyword Extraction
  // (Clearly marked as lexical overlap; does not claim deep semantic comprehension)
  const promptTokens = `${topicTitle} ${topicDescription}`
    .toLowerCase()
    .match(/\b[a-z]{3,}\b/g) || []
  const promptKeywords = Array.from(new Set(promptTokens.filter((t) => !STOPWORDS.has(t))))

  const essayContentWords = new Set(words.filter((w) => !STOPWORDS.has(w)))
  const relevanceKeywordsFound = promptKeywords.filter((kw) => essayContentWords.has(kw))
  const keywordOverlapScore =
    promptKeywords.length > 0 ? Math.round((relevanceKeywordsFound.length / promptKeywords.length) * 100) / 100 : 1

  // Heuristic grammar / mechanics checks
  const grammarIssuesDetected: { rule: string; context: string }[] = []

  // Check 1: Duplicate adjacent words (e.g. "the the")
  const duplicateWordMatch = content.match(/\b([a-zA-Z]+)\s+\1\b/i)
  if (duplicateWordMatch) {
    grammarIssuesDetected.push({
      rule: 'Repeated word',
      context: `"${duplicateWordMatch[0]}" appears consecutively`,
    })
  }

  // Check 2: Lowercase sentence starts
  for (const sent of sentences) {
    if (sent.length > 1 && /^[a-z]/.test(sent)) {
      grammarIssuesDetected.push({
        rule: 'Capitalization',
        context: `Sentence starts with lowercase: "${sent.slice(0, 25)}..."`,
      })
      break
    }
  }

  // Check 3: Missing terminal punctuation in paragraphs
  for (const para of paragraphs) {
    if (para.length > 20 && !/[.!?]"?$/.test(para)) {
      grammarIssuesDetected.push({
        rule: 'Terminal punctuation',
        context: `Paragraph ends without terminal punctuation: "...${para.slice(-20)}"`,
      })
      break
    }
  }

  const lexicalMetrics: EvaluationLexicalMetrics = {
    typeTokenRatio,
    averageSentenceLength,
    advancedWordCount: academicWordsFound.length,
    readabilityScore,
    transitionWordCount,
  }

  return {
    words,
    uniqueWords,
    sentences,
    paragraphs,
    lexicalMetrics,
    cohesiveMarkersFound,
    academicWordsFound,
    keywordOverlapScore,
    relevanceKeywordsFound,
    grammarIssuesDetected,
  }
}

function tierFromScore(score: number): ScoreTier {
  if (score >= 8.5) return 'exemplary'
  if (score >= 7.0) return 'proficient'
  if (score >= 5.0) return 'developing'
  return 'needs_work'
}

/**
 * Converts a score into an educational practice descriptor without falsely claiming official exam scoring.
 */
export function getPracticeDescriptor(overallScoreOutOfTen: number): string {
  if (overallScoreOutOfTen >= 8.5) return 'Advanced Practice Proficiency'
  if (overallScoreOutOfTen >= 7.0) return 'Competent Practice Proficiency'
  if (overallScoreOutOfTen >= 5.0) return 'Developing Practice Level'
  return 'Foundational Practice Level'
}

/**
 * Backward-compatible helper for legacy test compatibility.
 * Returns clearly labelled Wordpace practice descriptors.
 */
export function calculateExamBand(overallScoreOutOfTen: number): string {
  return getPracticeDescriptor(overallScoreOutOfTen)
}

/**
 * Core explainable rule-based evaluation engine (Quick Analysis mode).
 */
export function evaluateEssayLocally(request: EvaluationRequest): EvaluationResult {
  const startTime = performance.now()
  const { essayContent, topicTitle, topicDescription, targetWordCount, category } = request
  const analysis = analyzeEssayText(essayContent, topicTitle, topicDescription)
  const wordCount = analysis.words.length

  // Category-specific structural adjustment: narrative/descriptive essays are not penalized for non-tripartite structures
  const isNarrativeOrDescriptive = category === 'narrative' || category === 'descriptive'

  // 1. Task Fulfilment
  let taskScore = 7.0
  const taskStrengths: string[] = []
  const taskImprovements: string[] = []

  const lengthRatio = targetWordCount > 0 ? wordCount / targetWordCount : 1.0
  if (lengthRatio >= 0.9 && lengthRatio <= 1.5) {
    taskScore += 2.0
    taskStrengths.push(`Met target length requirements (${wordCount} words against ${targetWordCount} target).`)
  } else if (lengthRatio < 0.6) {
    taskScore -= 3.0
    taskImprovements.push(`Significantly under target length (${wordCount}/${targetWordCount} words). Elaborate your arguments with supporting details.`)
  } else if (lengthRatio < 0.9) {
    taskScore -= 1.0
    taskImprovements.push(`Slightly under target length. Expanding on key points will bolster thoroughness.`)
  } else {
    taskScore += 1.0
    taskStrengths.push(`Exceeded target word count with substantial depth.`)
  }

  if (analysis.paragraphs.length >= (isNarrativeOrDescriptive ? 2 : 3)) {
    taskScore += 0.5
    taskStrengths.push(`Clearly organized into multi-paragraph composition (${analysis.paragraphs.length} paragraphs).`)
  } else {
    taskScore -= 1.5
    taskImprovements.push(
      isNarrativeOrDescriptive
        ? `Use multiple paragraphs to separate scene transitions and narrative pacing.`
        : `Single or two-paragraph structure lacks standard essay division (introduction, body, conclusion).`,
    )
  }
  taskScore = Math.max(1, Math.min(10, Math.round(taskScore * 10) / 10))

  // 2. Lexical Topic Overlap
  let relScore = 6.0
  const relStrengths: string[] = []
  const relImprovements: string[] = []

  if (analysis.keywordOverlapScore >= 0.5) {
    relScore += 3.0
    relStrengths.push(`Direct lexical overlap with prompt terms: ${analysis.relevanceKeywordsFound.slice(0, 4).join(', ')}.`)
  } else if (analysis.keywordOverlapScore >= 0.25) {
    relScore += 1.5
    relStrengths.push(`Addressed core prompt terms (${analysis.relevanceKeywordsFound.slice(0, 3).join(', ')}).`)
    relImprovements.push(`Deepen focus on specific prompt terms from the description to avoid tangential remarks.`)
  } else {
    relScore -= 2.0
    relImprovements.push(`Limited lexical overlap with prompt vocabulary. Ensure you explicitly reference and analyze the designated topic.`)
  }
  relScore = Math.max(1, Math.min(10, Math.round(relScore * 10) / 10))

  // 3. Grammar & Mechanics (Heuristic)
  let gramScore = 8.5
  const gramStrengths: string[] = []
  const gramImprovements: string[] = []

  if (analysis.grammarIssuesDetected.length === 0) {
    gramStrengths.push('Clean punctuation and capitalization across inspected sentences.')
  } else {
    for (const issue of analysis.grammarIssuesDetected) {
      gramScore -= 1.2
      gramImprovements.push(`${issue.rule}: ${issue.context}`)
    }
  }

  if (analysis.sentences.length > 0) {
    // Label long sentences as potentially dense/difficult to read, rather than strictly grammatical run-ons
    const veryLongSentences = analysis.sentences.filter((s) => s.split(/\s+/).length > 38)
    if (veryLongSentences.length > 1) {
      gramScore -= 0.8
      gramImprovements.push(`Detected ${veryLongSentences.length} long sentences exceeding 38 words. Consider breaking them into shorter clauses for clarity.`)
    } else {
      gramStrengths.push('Controlled sentence boundaries without excessively long constructions.')
    }
  }
  gramScore = Math.max(1, Math.min(10, Math.round(gramScore * 10) / 10))

  // 4. Vocabulary & Lexical Variety
  let vocabScore = 6.0
  const vocabStrengths: string[] = []
  const vocabImprovements: string[] = []

  if (analysis.lexicalMetrics.typeTokenRatio >= 0.55) {
    vocabScore += 2.0
    vocabStrengths.push(`High lexical diversity (Type-Token Ratio: ${analysis.lexicalMetrics.typeTokenRatio}), demonstrating wide vocabulary range.`)
  } else if (analysis.lexicalMetrics.typeTokenRatio >= 0.42) {
    vocabScore += 1.0
    vocabStrengths.push(`Balanced vocabulary variety throughout the essay.`)
  } else {
    vocabScore -= 1.0
    vocabImprovements.push(`Noticeable repetition of common words (Type-Token Ratio: ${analysis.lexicalMetrics.typeTokenRatio}). Employ varied synonyms.`)
  }

  if (analysis.academicWordsFound.length >= 6) {
    vocabScore += 1.5
    vocabStrengths.push(`Effective incorporation of precise formal terms: ${analysis.academicWordsFound.slice(0, 5).join(', ')}.`)
  } else if (analysis.academicWordsFound.length >= 2) {
    vocabScore += 0.5
    vocabStrengths.push(`Used formal terms like "${analysis.academicWordsFound.slice(0, 3).join(', ')}".`)
    vocabImprovements.push(`Incorporate more domain-specific and analytical terminology to strengthen academic tone.`)
  } else {
    vocabImprovements.push(`Elevate vocabulary by utilizing more precise analytical and academic phrasing where appropriate.`)
  }
  vocabScore = Math.max(1, Math.min(10, Math.round(vocabScore * 10) / 10))

  // 5. Coherence & Cohesion (Transition Markers)
  let cohScore = 6.0
  const cohStrengths: string[] = []
  const cohImprovements: string[] = []

  if (analysis.lexicalMetrics.transitionWordCount >= 5) {
    cohScore += 2.5
    cohStrengths.push(`Frequent use of logical transition words (${analysis.lexicalMetrics.transitionWordCount} cohesive markers detected).`)
  } else if (analysis.lexicalMetrics.transitionWordCount >= 2) {
    cohScore += 1.0
    cohStrengths.push(`Used transition markers such as "${analysis.cohesiveMarkersFound.slice(0, 3).map((m) => m.marker).join(', ')}".`)
    cohImprovements.push(`Increase transitional phrases between paragraphs to smooth logical progressions.`)
  } else {
    cohScore -= 1.5
    cohImprovements.push(`Few cohesive markers detected. Employ transitional words (e.g., 'furthermore', 'consequently', 'in contrast') to connect ideas.`)
  }
  cohScore = Math.max(1, Math.min(10, Math.round(cohScore * 10) / 10))

  // 6. Organization & Structure
  let orgScore = 6.5
  const orgStrengths: string[] = []
  const orgImprovements: string[] = []

  if (analysis.paragraphs.length >= 4) {
    orgScore += 2.5
    orgStrengths.push(
      isNarrativeOrDescriptive
        ? `Well-paced multi-paragraph composition (${analysis.paragraphs.length} paragraphs).`
        : `Well-structured format with distinct introduction, body paragraphs, and conclusion.`,
    )
  } else if (analysis.paragraphs.length >= (isNarrativeOrDescriptive ? 2 : 3)) {
    orgScore += 1.5
    orgStrengths.push(`Standard paragraph organization with structured thematic sections.`)
  } else {
    orgScore -= 2.0
    orgImprovements.push(`Organize your ideas into distinct thematic paragraphs with clear focus.`)
  }

  if (analysis.lexicalMetrics.averageSentenceLength >= 14 && analysis.lexicalMetrics.averageSentenceLength <= 26) {
    orgStrengths.push(`Optimal average sentence length (${analysis.lexicalMetrics.averageSentenceLength} words/sentence) facilitating readable pacing.`)
  } else if (analysis.lexicalMetrics.averageSentenceLength > 26) {
    orgImprovements.push(`Average sentence length is dense (${analysis.lexicalMetrics.averageSentenceLength} words/sentence). Vary sentence structures.`)
  } else {
    orgImprovements.push(`Sentences are relatively brief (${analysis.lexicalMetrics.averageSentenceLength} words/sentence). Combine related clauses with conjunctions.`)
  }
  orgScore = Math.max(1, Math.min(10, Math.round(orgScore * 10) / 10))

  // 7. Argument Quality & Idea Development
  let argScore = 6.5
  const argStrengths: string[] = []
  const argImprovements: string[] = []

  const contrastCount = analysis.cohesiveMarkersFound.filter((m) => m.category === 'contrast').length
  const causationCount = analysis.cohesiveMarkersFound.filter((m) => m.category === 'causation').length
  const exampleCount = analysis.cohesiveMarkersFound.filter((m) => m.category === 'exemplification').length

  if (contrastCount > 0 && causationCount > 0) {
    argScore += 2.0
    argStrengths.push(`Synthesizes causal relationships and counter-arguments effectively.`)
  } else if (causationCount > 0 || exampleCount > 0) {
    argScore += 1.0
    argStrengths.push(`Presents reasoned arguments supported by examples or cause-and-effect reasoning.`)
    argImprovements.push(`Consider contrasting perspectives or counter-arguments to demonstrate dialectical reasoning.`)
  } else {
    argImprovements.push(
      isNarrativeOrDescriptive
        ? `Enrich your ideas with more descriptive imagery and sensory details.`
        : `Strengthen argument validity by providing empirical examples and examining counter-arguments.`,
    )
  }
  argScore = Math.max(1, Math.min(10, Math.round(argScore * 10) / 10))

  const criteria: EvaluationCriterionFeedback[] = [
    {
      criterion: 'relevance',
      title: 'Topic Lexical Overlap',
      scoreOutOfTen: relScore,
      tier: tierFromScore(relScore),
      explanation: `Measures lexical overlap between essay tokens and prompt keywords. Heuristic measure; does not capture semantic understanding.`,
      strengths: relStrengths,
      actionableImprovements: relImprovements,
      examplesFound: analysis.relevanceKeywordsFound.slice(0, 5),
    },
    {
      criterion: 'task_fulfilment',
      title: 'Task Fulfilment & Completion',
      scoreOutOfTen: taskScore,
      tier: tierFromScore(taskScore),
      explanation: `Measures development thoroughness, adherence to length targets, and response completeness.`,
      strengths: taskStrengths,
      actionableImprovements: taskImprovements,
    },
    {
      criterion: 'grammar',
      title: 'Grammar & Mechanics (Heuristic)',
      scoreOutOfTen: gramScore,
      tier: tierFromScore(gramScore),
      explanation: `Assesses capitalization, duplicate words, terminal punctuation, and sentence pacing. For deep contextual grammar, run Deep AI Analysis.`,
      strengths: gramStrengths,
      actionableImprovements: gramImprovements,
    },
    {
      criterion: 'vocabulary',
      title: 'Vocabulary & Lexical Variety',
      scoreOutOfTen: vocabScore,
      tier: tierFromScore(vocabScore),
      explanation: `Examines lexical diversity (Type-Token Ratio) and presence of formal vocabulary terms.`,
      strengths: vocabStrengths,
      actionableImprovements: vocabImprovements,
      examplesFound: analysis.academicWordsFound.slice(0, 6),
    },
    {
      criterion: 'coherence',
      title: 'Coherence & Transition Markers',
      scoreOutOfTen: cohScore,
      tier: tierFromScore(cohScore),
      explanation: `Tracks explicit transitional words across rhetorical categories. Transition count indicates connective phrasing, not verified argument cohesion.`,
      strengths: cohStrengths,
      actionableImprovements: cohImprovements,
      examplesFound: analysis.cohesiveMarkersFound.slice(0, 5).map((m) => m.marker),
    },
    {
      criterion: 'organization',
      title: 'Structure & Organization',
      scoreOutOfTen: orgScore,
      tier: tierFromScore(orgScore),
      explanation: `Analyzes essay architecture, paragraph divisions, and sentence pacing.`,
      strengths: orgStrengths,
      actionableImprovements: orgImprovements,
    },
    {
      criterion: 'argument',
      title: 'Argument Quality & Reasoning',
      scoreOutOfTen: argScore,
      tier: tierFromScore(argScore),
      explanation: `Assesses presence of causal connectors, examples, and contrastive viewpoints.`,
      strengths: argStrengths,
      actionableImprovements: argImprovements,
    },
  ]

  const totalScore = criteria.reduce((sum, c) => sum + c.scoreOutOfTen, 0)
  const overallScoreOutOfTen = Math.round((totalScore / criteria.length) * 10) / 10

  let overallSummary = ''
  if (overallScoreOutOfTen >= 8.5) {
    overallSummary = `Exemplary heuristic assessment. Your essay demonstrates strong lexical variety, solid paragraphing, and consistent connective vocabulary.`
  } else if (overallScoreOutOfTen >= 7.0) {
    overallSummary = `Proficient composition. Your essay delivers clear coherence and appropriate length, with minor opportunities to refine lexical variety and paragraph transitions.`
  } else if (overallScoreOutOfTen >= 5.5) {
    overallSummary = `Developing essay. Expanding your supporting details, paragraph divisions, and cohesive devices will substantially elevate your score.`
  } else {
    overallSummary = `Foundational attempt. Focus on organizing your essay into clear paragraphs, engaging more directly with the prompt keywords, and elaborating on each idea.`
  }

  const durationMs = Math.round(performance.now() - startTime)

  return {
    sessionId: request.sessionId,
    mode: 'quick',
    evaluatedAt: Date.now(),
    evaluatorVersion: 'nlp-v2.1.0',
    providerType: 'local_nlp',
    providerLabel: 'Wordpace Quick Analysis (Local NLP Engine)',
    overallScoreOutOfTen,
    overallBandScore: category === 'exam' ? getPracticeDescriptor(overallScoreOutOfTen) : undefined,
    overallSummary,
    lexicalMetrics: {
      ...analysis.lexicalMetrics,
      measuredDurationMs: durationMs,
    },
    criteria,
    limitations: [
      'Heuristic evaluation relies on surface-level keyword frequency, token counts, and pattern rules.',
      'Does not evaluate semantic meaning, factual accuracy, or persuasive nuance.',
      'For context-aware semantic evaluation and verified corrections, select Deep AI Analysis.',
    ],
    disclaimer: 'Practice evaluation only. Does not represent official exam scoring.',
    processingTimeMs: durationMs,
  }
}
