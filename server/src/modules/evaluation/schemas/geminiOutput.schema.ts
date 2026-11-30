import { z } from 'zod'

export const geminiCriterionZodSchema = z.object({
  criterion: z.string().min(1),
  score: z.number().min(0).max(100),
  explanation: z.string().min(1),
  strengths: z.array(z.string()).default([]),
  actionableImprovements: z.array(z.string()).default([]),
  evidenceExcerpts: z.array(z.string()).default([]),
})

export const geminiCorrectionZodSchema = z.object({
  originalExcerpt: z.string().min(1),
  suggestedCorrection: z.string().min(1),
  explanation: z.string().min(1),
  category: z.enum(['grammar', 'style', 'mechanics', 'vocabulary']),
  severity: z.enum(['error', 'suggestion']),
})

export const geminiPracticeItemZodSchema = z.object({
  title: z.string().min(1),
  description: z.string().min(1),
  targetArea: z.string().min(1),
  suggestedPrompt: z.string().optional(),
})

export const geminiEvaluationOutputZodSchema = z.object({
  evaluationStatus: z.enum(['evaluated', 'insufficient_content', 'non_evaluable']).default('evaluated'),
  evaluabilityReason: z.string().nullable().optional(),
  summary: z.string().min(1),
  criteria: z.array(geminiCriterionZodSchema).default([]),
  strengths: z.array(z.string()).default([]),
  prioritizedImprovements: z.array(z.string()).default([]),
  corrections: z.array(geminiCorrectionZodSchema).default([]),
  practicePlan: z.array(geminiPracticeItemZodSchema).default([]),
})

export type GeminiEvaluationJsonOutput = z.infer<typeof geminiEvaluationOutputZodSchema>

export const GEMINI_RESPONSE_SCHEMA = {
  type: 'object',
  properties: {
    evaluationStatus: {
      type: 'string',
      enum: ['evaluated', 'insufficient_content', 'non_evaluable'],
      description: 'Whether the text contains enough coherent natural language to evaluate against academic rubrics.',
    },
    evaluabilityReason: {
      type: 'string',
      description: 'Detailed explanation if non_evaluable or insufficient_content, or assessment overview if evaluated.',
    },
    summary: {
      type: 'string',
      description: 'Overall qualitative executive summary of the essay quality.',
    },
    criteria: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          criterion: {
            type: 'string',
            description: 'The exact criterion identifier from the prompt (e.g. topic_relevance, grammar, coherence_organization).',
          },
          score: {
            type: 'number',
            description: 'Score from 0 to 100 based strictly on evidence and rubric anchors.',
          },
          explanation: { type: 'string' },
          strengths: { type: 'array', items: { type: 'string' } },
          actionableImprovements: { type: 'array', items: { type: 'string' } },
          evidenceExcerpts: {
            type: 'array',
            items: { type: 'string' },
            description: 'Verbatim quotes directly extracted from the essay.',
          },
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
          originalExcerpt: {
            type: 'string',
            description: 'Exact verbatim excerpt from the student essay containing an issue.',
          },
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
  required: ['evaluationStatus', 'summary', 'criteria', 'strengths', 'prioritizedImprovements', 'corrections', 'practicePlan'],
} as const
