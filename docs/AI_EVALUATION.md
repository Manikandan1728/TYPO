# AI & NLP Essay Evaluation Architecture

Wordpace Phase 2 introduces intelligent qualitative essay evaluation. It assesses writing through explainable natural language processing, lexical analysis, structural coherence metrics, and exam-oriented rubrics.

## 1. Architectural Principles

1. **Client-Side Privacy & Offline Capability**:
   - The default provider is `LocalNlpEvaluationProvider` (`Wordpace Local NLP Engine`), which runs client-side in TypeScript with zero latency and zero credential dependencies.
   - All evaluation processing operates entirely in memory and is persisted locally in the browser's `localStorage` alongside the user's completed essay session.
2. **Zero Secret Exposure**:
   - No private API keys, backend AI credentials, or server-side SDKs are bundled into the client distribution.
   - The remote gateway provider (`ApiEvaluationProvider`) connects to an optional backend `/api/evaluate` endpoint. When absent or unconfigured, it falls back seamlessly to the local NLP engine.
3. **Resilient State & Data Safety**:
   - Evaluation failures never cause essay loss or prevent submission.
   - The active draft is deleted only after the completed session is verified in persistence. If evaluation encounters an error, the essay remains safe and the user is provided a non-destructive "Retry Evaluation" action.
4. **Practice Disclaimer Integrity**:
   - All exam-oriented evaluations (IELTS/TOEFL-style band estimations) strictly display the mandatory disclaimer:
     > *"Practice evaluation only. Does not represent official exam scoring."*

---

## 2. Evaluation Dimensions (7 Criteria)

Each criterion is evaluated on a 1.0 to 10.0 scale and assigned a qualitative tier:
- **Exemplary** (8.5 – 10.0)
- **Proficient** (7.0 – 8.4)
- **Developing** (5.0 – 6.9)
- **Needs Work** (1.0 – 4.9)

### 1. Topic Relevance & Focus (`relevance`)
- **Metric**: Jaccard and cosine keyword overlap between the prompt title/description and the essay content (excluding common English stopwords).
- **Feedback**: Highlights explicitly matched prompt themes and points out omitted core concepts.

### 2. Task Fulfilment & Completion (`task_fulfilment`)
- **Metric**: Length adherence ratio against target word count and paragraph count (rewarding standard multi-paragraph structure: introduction, body, conclusion).
- **Feedback**: Detailed feedback on whether word length meets the prompt target and encourages paragraph structuring.

### 3. Grammar & Mechanics (`grammar`)
- **Metric**: Syntactic and mechanical heuristics, including consecutive duplicate words ("the the"), lowercase sentence boundaries, run-on sentences (> 38 words), and paragraph terminal punctuation.
- **Feedback**: Contextual excerpts indicating where sentence boundaries or mechanics require refinement.

### 4. Vocabulary & Lexical Variety (`vocabulary`)
- **Metric**: Type-Token Ratio (TTR = unique words / total words) and identification of academic vocabulary from a curated formal lexicon.
- **Feedback**: Quantifies TTR percentage and extracts recognized academic lexemes found in the essay.

### 5. Coherence & Cohesion (`coherence`)
- **Metric**: Cohesive device density across 6 rhetorical categories: addition, contrast, causation, exemplification, sequence, and conclusion.
- **Feedback**: Lists detected transition words and suggests inter-paragraph transitions where flow is abrupt.

### 6. Structure & Organization (`organization`)
- **Metric**: Essay architecture, paragraph count, and average sentence length (pacing).
- **Feedback**: Evaluates readability pacing and balance between concise and complex sentences.

### 7. Argument Quality & Reasoning (`argument`)
- **Metric**: Dialectical reasoning heuristics: balancing causation connectors ("therefore", "consequently") with contrast devices ("however", "in contrast") and concrete examples ("for instance").
- **Feedback**: Constructive guidance on addressing counter-arguments and bolstering claims with empirical evidence.

---

## 3. Exam Band Mapping

In Exam Practice mode, overall scores out of 10 are mapped to IELTS-style bands in 0.5 increments:
$$\text{Band} = \text{clamp}\left(1.0, 9.0, \text{round}_{0.5}\left(\frac{\text{Score}}{10} \times 9.0\right)\right)$$

| Overall Score / 10 | Exam Band Equivalent |
|---|---|
| 9.5 – 10.0 | Band 9.0 (Expert) |
| 8.5 – 9.4 | Band 8.0 – 8.5 (Very Good) |
| 7.0 – 8.4 | Band 6.5 – 7.5 (Good / Competent) |
| 5.0 – 6.9 | Band 4.5 – 6.0 (Modest) |
| < 5.0 | Band 1.0 – 4.0 (Limited) |
