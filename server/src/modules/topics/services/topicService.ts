import { GoogleGenAI } from '@google/genai'
import { config } from '../../../config/env.js'
import type { ValidatedTopicGenerateRequest } from '../../evaluation/schemas/evaluation.schema.js'

export interface GeneratedTopicResult {
  id: string
  title: string
  description: string
  category: string
  difficulty: string
  suggestedDuration: number
  suggestedWordTarget: number
  writingGuidance: string[]
  isAiGenerated: boolean
}

export class TopicService {
  private readonly aiClient: GoogleGenAI | null = null

  constructor() {
    if (config.isGeminiConfigured && config.GEMINI_API_KEY) {
      this.aiClient = new GoogleGenAI({ apiKey: config.GEMINI_API_KEY })
    }
  }

  isAvailable(): boolean {
    return this.aiClient !== null || config.AI_PROVIDER === 'mock'
  }

  async generateTopic(request: ValidatedTopicGenerateRequest): Promise<GeneratedTopicResult> {
    if (config.AI_PROVIDER === 'mock' || !this.aiClient) {
      return {
        id: `topic_ai_${Date.now()}`,
        title: `The Future of ${request.category.toUpperCase()} and Digital Innovation`,
        description: `Examine how emerging digital paradigms are transforming contemporary practice in ${request.category}. Consider ethical implications and long-term societal outcomes.`,
        category: request.category,
        difficulty: request.difficulty,
        suggestedDuration: request.difficulty === 'beginner' ? 600 : request.difficulty === 'intermediate' ? 1200 : 1800,
        suggestedWordTarget: request.difficulty === 'beginner' ? 200 : request.difficulty === 'intermediate' ? 350 : 500,
        writingGuidance: [
          'State a clear and defensible central thesis in your introductory section.',
          'Support claims with concrete analytical reasoning and plausible examples.',
          'Synthesize your conclusion by reflecting on future outlooks.',
        ],
        isAiGenerated: true,
      }
    }

    const prompt = `Generate a thought-provoking, original essay topic for the following category and difficulty:
Category: ${request.category}
Difficulty: ${request.difficulty}
Keywords: ${request.keywords?.join(', ') || 'none'}

Return ONLY a valid JSON object matching:
{
  "title": "string",
  "description": "string (1-2 sentences outlining the essay prompt)",
  "suggestedDurationMinutes": number,
  "suggestedWordTarget": number,
  "writingGuidance": ["string", "string", "string"]
}`

    const response = await this.aiClient.models.generateContent({
      model: config.AI_MODEL || 'gemini-2.5-flash',
      contents: prompt,
      config: {
        responseMimeType: 'application/json',
        temperature: 0.7,
      },
    })

    const text = response.text
    if (!text) throw new Error('Empty response from AI topic generator')

    const parsed = JSON.parse(text)
    return {
      id: `topic_ai_${Date.now()}`,
      title: parsed.title,
      description: parsed.description,
      category: request.category,
      difficulty: request.difficulty,
      suggestedDuration: (parsed.suggestedDurationMinutes || 20) * 60,
      suggestedWordTarget: parsed.suggestedWordTarget || 350,
      writingGuidance: parsed.writingGuidance || [],
      isAiGenerated: true,
    }
  }
}

export const topicService = new TopicService()
