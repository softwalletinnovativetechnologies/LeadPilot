# LeadPilot AI Sales Assistant Configuration

LeadPilot features a robust, environment-configured AI service layer supporting leading LLM providers (OpenAI GPT and Anthropic Claude) with fallback intelligence, complete tenant isolation (`organizationId` scoping), and advisory-only guardrails.

## Environment Variables

Configure the following variables in your backend `.env` file (`backend/.env`):

```env
# AI Provider Selection: 'openai' or 'anthropic'
AI_PROVIDER=openai

# API Credentials (Keep exclusively on the backend)
OPENAI_API_KEY=your_openai_api_key_here
ANTHROPIC_API_KEY=your_anthropic_api_key_here

# AI Model Selection (Optional)
AI_MODEL=gpt-4o-mini
# or for Anthropic: AI_MODEL=claude-3-5-sonnet-20241022
```

## Security & Tenant Isolation

1. **Backend Exclusivity**: All API keys and LLM requests are executed strictly on the backend service layer (`backend/src/services/aiService.js`). Credentials are never exposed to the frontend.
2. **Tenant Isolation**: Every AI request verifies the requesting user's `organizationId` against database records. Organizations cannot access or query another tenant's CRM data.
3. **Advisory Guardrails**: AI recommendations (scoring, summaries, next best actions, email drafts) are advisory. Consequential CRM actions (such as sending emails or updating records) always require explicit user approval.
4. **Missing Information**: The AI never hallucinates or invents missing customer information; missing attributes are explicitly highlighted.
