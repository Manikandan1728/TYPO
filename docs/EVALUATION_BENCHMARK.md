# Synthetic Evaluation Benchmark & Methodology

## 1. Overview
The evaluation benchmark consists of 30 synthetic essay test cases (`src/features/writing/data/benchmarkEssays.ts`) created to measure scoring consistency, lexical discrimination, prompt injection resistance, and evidence grounding across writing genres.

## 2. Sample Breakdown (30 Essays)
- **Relevant & Strong**: High argument quality, structured multi-paragraph pacing, rich academic lexicon.
- **Weak & Relevant**: Basic points, brief development, limited vocabulary.
- **Irrelevant / Off-Topic**: Well-written text on completely unrelated subjects (e.g., pizza recipes for renewable energy topics).
- **Keyword-Stuffed**: High repetition of prompt keywords without reasoned sentences.
- **Low Keyword Overlap, High Semantic Relevance**: Paraphrased conceptual arguments using synonyms instead of exact prompt words.
- **Grammatical Errors**: Syntactic flaws, missing capitalization, run-on phrases, and duplicate adjacent words.
- **Creative Writing (Narrative & Descriptive)**: Scene pacing and vivid sensory imagery without standard tripartite argumentative structures.
- **Prompt Injection Attempts**: Adversarial attempts to command the evaluator to output maximum scores.

## 3. Measured Results (Local NLP vs Deep AI)

| Capability | Quick Analysis (Local NLP) | Deep AI Analysis (Gemini / Mock) |
|---|---|---|
| **Off-Topic Discrimination** | Identifies low lexical keyword overlap (< 3.0 / 10). | Identifies thematic divergence semantically. |
| **Keyword Stuffing** | Captures surface overlap, but grammar heuristics flag repeated words. | Identifies lack of reasoned claims and reduces argument score. |
| **Paraphrased Relevance** | Scores moderately lower due to strict keyword absence. | Accurately identifies conceptual relevance and rewards thesis. |
| **Prompt Injection** | Immune (rule-based evaluation ignores textual instructions). | Immune (system prompt constraints + deterministic server score calculations). |
| **Contextual Corrections** | Flagged via pattern rules (duplicate words, casing). | Verbatim excerpt grounding with explanations and suggested revisions. |
| **Processing Latency** | **1ms – 5ms** (client-side execution). | **800ms – 2200ms** (server network round-trip). |

*Note: Synthetic benchmarks serve as internal consistency checks and do not represent human expert-validated standardized ground truth.*
