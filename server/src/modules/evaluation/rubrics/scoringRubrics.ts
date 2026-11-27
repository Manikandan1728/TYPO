export interface RubricCriterionConfig {
  criterion: string
  title: string
  weightPercentage: number // e.g. 25 for 25%
  description: string
}

export interface WritingRubric {
  id: string
  version: string
  name: string
  category: string
  criteria: RubricCriterionConfig[]
}

/**
 * Standard Argumentative & General Essay Rubric (Weights total exactly 100%)
 */
export const ARGUMENTATIVE_RUBRIC: WritingRubric = {
  id: 'rubric-arg-v1',
  version: '1.0.0',
  name: 'Standard Argumentative & Analytical Rubric',
  category: 'argumentative',
  criteria: [
    {
      criterion: 'relevance',
      title: 'Topic Relevance & Semantic Focus',
      weightPercentage: 25,
      description: 'Depth of thematic engagement, addressing the central prompt question without tangential digression.',
    },
    {
      criterion: 'grammar',
      title: 'Contextual Grammar & Mechanics',
      weightPercentage: 20,
      description: 'Syntactic accuracy, punctuation control, subject-verb agreement, and distinction between stylistic choices and true grammatical errors.',
    },
    {
      criterion: 'coherence',
      title: 'Coherence & Logical Flow',
      weightPercentage: 15,
      description: 'Inter-paragraph connectivity, cohesive transitions, and logical progression of reasoning.',
    },
    {
      criterion: 'argument',
      title: 'Argument Quality & Evidence Development',
      weightPercentage: 15,
      description: 'Strength of claims, dialectical reasoning, counter-argument consideration, and grounding in plausible evidence.',
    },
    {
      criterion: 'vocabulary',
      title: 'Vocabulary & Lexical Appropriateness',
      weightPercentage: 10,
      description: 'Precision of word choice, contextual appropriateness, and avoidance of superficial thesaurus-stuffing.',
    },
    {
      criterion: 'organization',
      title: 'Structure & Rhetorical Organization',
      weightPercentage: 10,
      description: 'Effective pacing, introduction of thesis, structured developmental sections, and purposeful conclusion.',
    },
    {
      criterion: 'task_fulfilment',
      title: 'Task Fulfilment & Completion',
      weightPercentage: 5,
      description: 'Thoroughness of response, response to all prompt requirements, and developmental completeness.',
    },
  ],
}

/**
 * Narrative & Descriptive Rubric: Avoids penalizing creative writing for lacking argumentative structure.
 * (Weights total exactly 100%)
 */
export const NARRATIVE_RUBRIC: WritingRubric = {
  id: 'rubric-narrative-v1',
  version: '1.0.0',
  name: 'Narrative & Descriptive Writing Rubric',
  category: 'narrative',
  criteria: [
    {
      criterion: 'relevance',
      title: 'Theme & Creative Focus',
      weightPercentage: 20,
      description: 'Engagement with the core prompt theme, mood, or character trajectory.',
    },
    {
      criterion: 'grammar',
      title: 'Grammar & Stylistic Mechanics',
      weightPercentage: 20,
      description: 'Syntactic flow, deliberate sentence pacing, dialogue punctuation, and mechanical control.',
    },
    {
      criterion: 'vocabulary',
      title: 'Sensory Imagery & Evocative Lexicon',
      weightPercentage: 20,
      description: 'Vivid imagery, figurative devices, sensory descriptions, and precise evocative phrasing.',
    },
    {
      criterion: 'coherence',
      title: 'Narrative Arc & Scene Transitions',
      weightPercentage: 15,
      description: 'Temporal continuity, effective scene pacing, and natural transitions across narrative moments.',
    },
    {
      criterion: 'organization',
      title: 'Pacing & Narrative Architecture',
      weightPercentage: 15,
      description: 'Development of exposition, rising narrative engagement, climax or insight, and resolution.',
    },
    {
      criterion: 'task_fulfilment',
      title: 'Story Completion & Depth',
      weightPercentage: 10,
      description: 'Full narrative development, character or environmental depth, and closure.',
    },
  ],
}

export function getRubricForCategory(category: string): WritingRubric {
  if (category === 'narrative' || category === 'descriptive') {
    return NARRATIVE_RUBRIC
  }
  return ARGUMENTATIVE_RUBRIC
}

/**
 * Validates that any rubric strictly sums to 100% total weight.
 */
export function validateRubricWeights(rubric: WritingRubric): boolean {
  const sum = rubric.criteria.reduce((acc, c) => acc + c.weightPercentage, 0)
  return Math.abs(sum - 100) < 0.001
}
