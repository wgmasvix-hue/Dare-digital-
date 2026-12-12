# DARA AI on Vercel

DARE's browser app calls `/api/edge-function/dara-ai`. This is a Vercel serverless function; it does not require the Supabase Edge Function runtime.

## Required server-side environment variable

Set at least one of these in **Vercel → Project → Settings → Environment Variables**:

- `DEEPSEEK_API_KEY` — preferred provider; uses the DeepSeek Chat API.
- `GEMINI_API_KEY` — fallback provider; uses Gemini 2.5 Flash.

For automatic provider selection, configure both. DARA tries DeepSeek first and falls back to Gemini if DeepSeek is unavailable. These keys must be server-side variables only: do not prefix them with `VITE_` and do not expose them in browser code.

## Supabase

Supabase URL and anon key remain relevant to authentication, profiles, and data features. DARA AI requests no longer depend on those variables being present, so a missing Supabase configuration must not prevent the AI endpoint from responding.

## Verify after deployment

1. Open the deployed DARE site.
2. Open the browser developer tools Network panel.
3. Send a short message to DARA.
4. Confirm `POST /api/edge-function/dara-ai` returns HTTP 200 with a non-empty `reply`.
5. If it returns HTTP 503, inspect the response `error` and confirm that at least one server-side provider key is configured for the Production environment.

Never commit real API keys, service-role keys, or signing credentials to GitHub.
