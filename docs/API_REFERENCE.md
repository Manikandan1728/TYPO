# Backend API Reference (v1)

Base URL: `http://127.0.0.1:3001` (proxied via `/api` in development)

## Endpoints

### 1. `GET /api/v1/health`
Checks server status, uptime, and AI provider configuration.

#### Response (200 OK)
```json
{
  "status": "ok",
  "version": "1.0.0",
  "uptimeSeconds": 124,
  "aiProvider": {
    "name": "gemini",
    "model": "gemini-2.5-flash",
    "configured": true,
    "mode": "deep_ai_ready"
  }
}
```

---

### 2. `POST /api/v1/evaluations`
Submits an essay for server-side Deep AI Evaluation using the configured rubric.

#### Request Headers
- `Content-Type: application/json`
- `X-Request-Id: <optional uuid>`

#### Request Body
```json
{
  "sessionId": "session-123",
  "essayText": "Artificial intelligence in modern medicine...",
  "topicTitle": "AI in Healthcare",
  "topicDescription": "Analyze the impact on clinical diagnostics.",
  "category": "analytical",
  "difficulty": "advanced",
  "mode": "deep_ai"
}
```

#### Response (200 OK)
```json
{
  "id": "eval_1740000000_abc123",
  "sessionId": "session-123",
  "mode": "deep_ai",
  "evaluatedAt": 1740000000,
  "evaluatorVersion": "gemini-v2.1.0",
  "providerType": "live_api",
  "providerLabel": "Google Gemini (gemini-2.5-flash)",
  "modelIdentifier": "gemini-2.5-flash",
  "rubricVersion": "1.0.0",
  "promptVersion": "v2.1.0",
  "overallScoreOutOfTen": 8.4,
  "overallSummary": "Demonstrates nuanced medical analysis with clear clinical evidence...",
  "criteria": [
    {
      "criterion": "relevance",
      "title": "Topic Relevance & Semantic Focus",
      "scoreOutOfTen": 8.5,
      "scorePercentage": 85,
      "weightPercentage": 25,
      "tier": "exemplary",
      "explanation": "Directly tackles diagnostic AI adoption...",
      "strengths": ["Strong domain focus"],
      "actionableImprovements": ["Elaborate on regulatory considerations"]
    }
  ],
  "corrections": [
    {
      "originalExcerpt": "AI have altered diagnostics",
      "suggestedCorrection": "AI has altered diagnostics",
      "explanation": "Subject-verb agreement.",
      "category": "grammar",
      "severity": "error",
      "startIndex": 10,
      "endIndex": 37
    }
  ],
  "practicePlan": [
    {
      "title": "Subject-Verb Precision",
      "description": "Practice collective singular nouns in formal writing.",
      "targetArea": "Grammar"
    }
  ],
  "disclaimer": "Practice evaluation only. Does not represent official exam scoring.",
  "processingTimeMs": 1420
}
```

---

### 3. `POST /api/v1/topics/generate`
Generates an AI essay prompt for study practice.

#### Request Body
```json
{
  "category": "technology",
  "difficulty": "intermediate"
}
```

#### Response (200 OK)
```json
{
  "id": "topic_ai_1740000000",
  "title": "The Ethical Governance of Autonomous Agents",
  "description": "Analyze accountability frameworks for autonomous systems.",
  "category": "technology",
  "difficulty": "intermediate",
  "suggestedDuration": 1200,
  "suggestedWordTarget": 350,
  "writingGuidance": ["State a clear thesis", "Examine liability"],
  "isAiGenerated": true
}
```
