# AI Provider Setup & LLM Integration — TYPO

This document details configuration and architecture for TYPO's live Gemini LLM integration and the AI Writing Arena.

---

## 1. Google Gemini API Configuration

TYPO uses the official `@google/genai` SDK with `gemini-2.5-flash` for high-speed, cost-effective essay diagnostics and topic generation.

1. Obtain an API key from [Google AI Studio](https://aistudio.google.com/).
2. Add your key to `server/.env`:

```env
AI_PROVIDER="gemini"
AI_MODEL="gemini-2.5-flash"
GEMINI_API_KEY="AIzaSyYourGeminiApiKeyHere"
```

### 1.1 Development & Mock Fallback
If `GEMINI_API_KEY` is omitted or `AI_PROVIDER="mock"`, TYPO uses deterministic mock evaluation and curated fallback topic generation. Automated test suites and offline local environments run without requiring live network access or external credentials.

---

## 2. AI Writing Arena (`/writing/arena`)

The **AI Writing Arena** challenges users to compose original arguments in real time against an AI-generated topic.

### 2.1 Topic Generation
Topics are generated via `POST /api/v1/topics/generate` supporting 11 disciplines:
- Technology
- Education
- Science
- Environment
- Society
- Business & Economics
- General Knowledge
- IELTS Academic (Task 2 simulation)
- TOEFL iBT (Independent writing)
- GRE Issue Task (Dialectical analysis)
- Narrative / Creative Craft

### 2.2 8-Dimension Evaluation Rubric
Essays submitted to the AI Writing Arena are evaluated against an 8-dimension rubric whose weights strictly sum to 100%:

| Dimension | Weight | Description |
|-----------|--------|-------------|
| **Topic Relevance** | 20% | Semantic adherence to prompt, thematic depth, avoidance of digressions |
| **Grammar** | 15% | Syntactic precision, clause variety, tense consistency, mechanical control |
| **Coherence & Organization** | 15% | Paragraph connectivity, rhetorical progression, logical sequencing |
| **Argument Quality** | 15% | Persuasiveness, depth of reasoning, handling of counter-perspectives |
| **Vocabulary** | 10% | Lexical range, contextual precision, avoidance of repetitive diction |
| **Clarity** | 10% | Readability, directness, elimination of convoluted phrasing |
| **Idea Development** | 10% | Analytical elaboration, supporting evidence, empirical analogies |
| **Spelling & Punctuation** | 5% | Orthographic correctness, proper punctuation, mechanical accuracy |

### 2.3 Composition Speed vs Transcription Speed
The editor tracks:
- **Composition WPM:** $\frac{\text{original words typed}}{\text{elapsed minutes}}$ (excluding pasted text)
- **Gross WPM:** $\frac{\text{keystrokes} / 5}{\text{elapsed minutes}}$
- **Target Cadence:** $\frac{\text{target words}}{\text{sprint duration minutes}}$
- **Pasted Character Isolation:** Pasted text is tracked separately and excluded from composition speed calculations.
