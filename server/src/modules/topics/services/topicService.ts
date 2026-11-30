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
      this.aiClient = new GoogleGenAI({ apiKey: config.GEMINI_API_KEY, apiVersion: 'v1beta' })
    }
  }

  isAvailable(): boolean {
    return this.aiClient !== null || config.AI_PROVIDER === 'mock'
  }

  async generateTopic(request: ValidatedTopicGenerateRequest): Promise<GeneratedTopicResult> {
    if (config.AI_PROVIDER === 'mock' || !this.aiClient) {
      const curatedTopics: Record<string, { title: string; desc: string }> = {
        technology: {
          title: 'Autonomous Systems and Algorithmic Accountability',
          desc: 'Evaluate how legal and ethical liability should be distributed when autonomous AI models make critical societal decisions.',
        },
        science: {
          title: 'Quantum Supremacy and the Future of Cryptographic Security',
          desc: 'Analyze the potential for quantum computing to render modern asymmetric encryption obsolete and how cyber defense must evolve.',
        },
        education: {
          title: 'Generative AI and the Redefinition of Critical Thinking in Universities',
          desc: 'Examine whether traditional academic assessments must transform from static essay writing toward interactive dialectical defenses.',
        },
        business: {
          title: 'Decentralized Monetary Systems and Central Bank Digital Currencies',
          desc: 'Assess whether blockchain-based decentralized finance poses a stabilizing hedge or systemic risk to traditional sovereign banking.',
        },
        society: {
          title: 'Algorithmic Content Feeds and the Fragmentation of Civic Consensus',
          desc: 'Explore the psychological and sociopolitical consequences of predictive curation engines on democratic discourse and polarization.',
        },
        environment: {
          title: 'Atmospheric Geoengineering and the Geopolitics of Solar Radiation Management',
          desc: 'Debate the ecological risks, ethical boundaries, and international governance challenges of planetary solar radiation deflection.',
        },
        ielts: {
          title: 'IELTS Academic Task 2: Global Urbanization vs Rural Depopulation',
          desc: 'Some assert that rapid urban migration causes irreparable societal harms, while others believe cities are essential engines of human progress. Discuss both views and give your opinion.',
        },
        toefl: {
          title: 'TOEFL Independent Writing: Remote Collaboration vs Physical Proximity',
          desc: 'Do you agree or disagree that distributed remote communication tools foster superior innovation compared to colocated workplace teams? Give reasons and examples.',
        },
        gre: {
          title: 'GRE Issue Task: The Practical Utility of Pure Scientific Inquiry',
          desc: 'Claim: Government funding for scientific research should prioritize immediate technological applications over fundamental theoretical exploration. Discuss your perspective.',
        },
        general: {
          title: 'The Interplay Between Human Intuition and Machine Rationality',
          desc: 'Investigate the boundaries where heuristic human intuition outperforms computational logic, and where synergy is most beneficial.',
        },
      }

      const selected = curatedTopics[request.category.toLowerCase()] || {
        title: `The Future of ${request.category.toUpperCase()} and Digital Transformation`,
        desc: `Examine how emerging computational and cultural paradigms are altering contemporary practices in ${request.category}. Discuss ethical imperatives and long-term societal outcomes.`,
      }

      return {
        id: `topic_ai_${Date.now()}`,
        title: selected.title,
        description: selected.desc,
        category: request.category,
        difficulty: request.difficulty,
        suggestedDuration: request.difficulty === 'beginner' ? 600 : request.difficulty === 'intermediate' ? 1200 : 1800,
        suggestedWordTarget: request.difficulty === 'beginner' ? 200 : request.difficulty === 'intermediate' ? 350 : 500,
        writingGuidance: [
          'State a clear, nuanced central thesis in your opening paragraph.',
          'Develop coherent supporting arguments backed by reasoned examples and empirical analogies.',
          'Address plausible counter-arguments or opposing perspectives before concluding.',
          'Maintain purposeful sentence cadence and precise, contextual vocabulary.',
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

    try {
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
      // Enforce strict bounds on duration and word targets (5 to 60 minutes, 100 to 1000 words)
      const rawMinutes = typeof parsed.suggestedDurationMinutes === 'number' ? parsed.suggestedDurationMinutes : 20
      const clampedMinutes = Math.max(5, Math.min(60, rawMinutes))
      const rawWordTarget = typeof parsed.suggestedWordTarget === 'number' ? parsed.suggestedWordTarget : 350
      const clampedWordTarget = Math.max(100, Math.min(1000, rawWordTarget))

      return {
        id: `topic_ai_${Date.now()}`,
        title: parsed.title || `Perspectives on ${request.category.toUpperCase()}`,
        description: parsed.description || 'Analyze the foundational implications and provide reasoned arguments.',
        category: request.category,
        difficulty: request.difficulty,
        suggestedDuration: clampedMinutes * 60,
        suggestedWordTarget: clampedWordTarget,
        writingGuidance: Array.isArray(parsed.writingGuidance) ? parsed.writingGuidance : [],
        isAiGenerated: true,
      }
    } catch (err) {
      console.warn('Live Gemini topic generation encountered an issue, falling back to curated topic catalog:', err)
      const curatedTopics: Record<string, { title: string; desc: string }> = {
        technology: {
          title: 'Autonomous Systems and Algorithmic Accountability',
          desc: 'Evaluate how legal and ethical liability should be distributed when autonomous AI models make critical societal decisions.',
        },
        science: {
          title: 'Quantum Supremacy and the Future of Cryptographic Security',
          desc: 'Analyze the potential for quantum computing to render modern asymmetric encryption obsolete and how cyber defense must evolve.',
        },
        education: {
          title: 'Generative AI and the Redefinition of Critical Thinking in Universities',
          desc: 'Examine whether traditional academic assessments must transform from static essay writing toward interactive dialectical defenses.',
        },
        business: {
          title: 'Decentralized Monetary Systems and Central Bank Digital Currencies',
          desc: 'Assess whether blockchain-based decentralized finance poses a stabilizing hedge or systemic risk to traditional sovereign banking.',
        },
        society: {
          title: 'Algorithmic Content Feeds and the Fragmentation of Civic Consensus',
          desc: 'Explore the psychological and sociopolitical consequences of predictive curation engines on democratic discourse and polarization.',
        },
        environment: {
          title: 'Atmospheric Geoengineering and the Geopolitics of Solar Radiation Management',
          desc: 'Debate the ecological risks, ethical boundaries, and international governance challenges of planetary solar radiation deflection.',
        },
        ielts: {
          title: 'IELTS Academic Task 2: Global Urbanization vs Rural Depopulation',
          desc: 'Some assert that rapid urban migration causes irreparable societal harms, while others believe cities are essential engines of human progress. Discuss both views and give your opinion.',
        },
        toefl: {
          title: 'TOEFL Independent Writing: Remote Learning vs Campus Instruction',
          desc: 'Do you agree or disagree that virtual classroom technology provides an equivalent educational depth to physical university attendance? Use specific reasons and examples.',
        },
        gre: {
          title: 'GRE Issue Task: Scientific Exploration vs Immediate Social Welfare',
          desc: 'Governments should prioritize funding for research that addresses pressing social problems over exploration into theoretical and abstract scientific frontiers.',
        },
        philosophy: {
          title: 'Determinism, Moral Agency, and Consciousness in Machine Minds',
          desc: 'If machine intelligence achieves self-reflective reasoning, evaluate whether moral agency and legal rights can be logically withheld.',
        },
        literature: {
          title: 'Dystopian Literature as a Diagnostic Lens for Modern Technocracy',
          desc: 'Analyze how 20th-century speculative fiction anticipated contemporary questions of surveillance, language manipulation, and behavioral engineering.',
        },
      }

      const selected = curatedTopics[request.category] || curatedTopics.technology
      return {
        id: `topic_ai_${Date.now()}`,
        title: selected.title,
        description: selected.desc,
        category: request.category,
        difficulty: request.difficulty,
        suggestedDuration: request.difficulty === 'beginner' ? 600 : request.difficulty === 'intermediate' ? 1200 : 1800,
        suggestedWordTarget: request.difficulty === 'beginner' ? 200 : request.difficulty === 'intermediate' ? 350 : 500,
        writingGuidance: [
          'State a clear, nuanced central thesis in your opening paragraph.',
          'Develop coherent supporting arguments backed by reasoned examples and empirical analogies.',
          'Address plausible counter-arguments or opposing perspectives before concluding.',
          'Maintain purposeful sentence cadence and precise, contextual vocabulary.',
        ],
        isAiGenerated: true,
      }
    }
  }
}

export const topicService = new TopicService()
