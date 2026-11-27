export interface GeminiEvaluationJsonOutput {
  summary: string
  criteria: Array<{
    criterion: string
    score: number // 0 to 100
    explanation: string
    strengths: string[]
    actionableImprovements: string[]
    evidenceExcerpts: string[]
  }>
  strengths: string[]
  prioritizedImprovements: string[]
  corrections: Array<{
    originalExcerpt: string
    suggestedCorrection: string
    explanation: string
    category: 'grammar' | 'style' | 'mechanics' | 'vocabulary'
    severity: 'error' | 'suggestion'
  }>
  practicePlan: Array<{
    title: string
    description: string
    targetArea: string
    suggestedPrompt?: string
  }>
}

export const GEMINI_RESPONSE_SCHEMA = {
  type: 'object',
  properties: {
    summary: {
      type: 'string',
      description: 'Overall qualitative executive summary of the essay.',
    },
    criteria: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          criterion: { type: 'string' },
          score: { type: 'number', description: 'Score from 0 to 100' },
          explanation: { type: 'string' },
          strengths: { type: 'array', items: { type: 'string' } },
          actionableImprovements: { type: 'array', items: { type: 'string' } },
          evidenceExcerpts: { type: 'array', items: { type: 'string' } },
        },
        required: ['criterion', 'score', 'explanation', 'strengths', 'actionableImprovements'],
      },
    },
    strengths: {
      type: 'array',
      items: { type: 'string' },
      description: 'Key writing strengths demonstrated across the essay.',
    },
    prioritizedImprovements: {
      type: 'array',
      items: { type: 'string' },
      description: 'Top prioritized areas for improvement.',
    },
    corrections: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          originalExcerpt: { type: 'string', description: 'Exact verbatim excerpt from the student essay' },
          suggestedCorrection: { type: 'string' },
          explanation: { type: 'string' },
          category: { type: 'string', enum: ['grammar', 'style', 'mechanics', 'vocabulary'] },
          severity: { type: 'string', enum: ['error', 'suggestion'] },
        },
        required: ['originalExcerpt', 'suggestedCorrection', 'explanation', 'category', 'severity'],
      },
    },
    practicePlan: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          title: { type: 'string' },
          description: { type: 'string' },
          targetArea: { type: 'string' },
          suggestedPrompt: { type: 'string' },
        },
        required: ['title', 'description', 'targetArea'],
      },
    },
  },
  required: ['summary', 'criteria', 'strengths', 'prioritizedImprovements', 'corrections', 'practicePlan'],
} as const
