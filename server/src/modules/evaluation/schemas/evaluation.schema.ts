import { z } from 'zod'

export const evaluationRequestSchema = z.object({
  sessionId: z.string().min(1, 'Session ID is required'),
  essayText: z.string().min(10, 'Essay text must be at least 10 characters').max(20000, 'Essay text exceeds maximum length of 20,000 characters'),
  topicTitle: z.string().min(1, 'Topic title is required'),
  topicDescription: z.string().default(''),
  category: z.enum([
    'general',
    'argumentative',
    'analytical',
    'descriptive',
    'narrative',
    'technology',
    'education',
    'society',
    'environment',
    'exam',
    'science',
    'business',
    'ielts',
    'toefl',
    'gre',
    'writing_arena',
    'arena',
  ]),
  difficulty: z.enum(['beginner', 'intermediate', 'advanced']),
  rubricId: z.string().optional(),
  mode: z.enum(['quick', 'deep_ai']).default('deep_ai'),
})

export type ValidatedEvaluationRequest = z.infer<typeof evaluationRequestSchema>

export const topicGenerateRequestSchema = z.object({
  category: z.enum([
    'general',
    'argumentative',
    'analytical',
    'descriptive',
    'narrative',
    'technology',
    'education',
    'society',
    'environment',
    'exam',
    'science',
    'business',
    'ielts',
    'toefl',
    'gre',
    'writing_arena',
    'arena',
  ]),
  difficulty: z.enum(['beginner', 'intermediate', 'advanced']),
  keywords: z.array(z.string()).optional(),
})

export type ValidatedTopicGenerateRequest = z.infer<typeof topicGenerateRequestSchema>
