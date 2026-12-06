# PetOWK API (Postgres)

This backend provides the API consumed by the Vite frontend. It uses Express + PostgreSQL with HTTP-only cookie-based sessions, CSRF/origin validation, rate limiting, and backend plan enforcement.

## Prerequisites

- **Node.js** 22.12+ on the 22.x release line (or a compatible maintained release)
- **PostgreSQL** 14+

## Quick start

1. Install dependencies:
   ```sh
   npm ci
   ```

2. Create a Postgres database and set environment variables:
   ```sh
   cp .env.example .env
   ```

3. Run migrations:
   ```sh
   npm run migrate
   ```

4. Start the API:
   ```sh
   npm run dev
   ```

The API will run on `http://localhost:8080` by default.

## Environment variables

- `DATABASE_URL` (required) — PostgreSQL connection string
- `CORS_ORIGIN` — comma-separated frontend origins (default: `http://localhost:5173`)
- `COOKIE_NAME` — session cookie name (default: `petowk_session`)
- `COOKIE_SECURE` — set `true` in production over HTTPS
- `COOKIE_DOMAIN` — optional cookie domain for custom domains
- `SESSION_TTL_DAYS` — session lifetime in days (default: `14`)
- `HASH_ROUNDS` — bcrypt salt rounds (default: `10`)
- `PORT` — server port (default: `8080`)
- `TRUST_PROXY` — Express `trust proxy` setting (`false`, `true`, hop count, or CIDR; default: `false`)
- `OLLAMA_URL` — self-hosted Ollama base URL (e.g., `http://localhost:11434`)
- `OLLAMA_MODEL` — default Ollama model to use (e.g., `gpt-oss:latest`)
- `OLLAMA_ALLOWED_MODELS` — comma-separated allowlist of Ollama models clients may request (defaults to `OLLAMA_MODEL`)
- `OLLAMA_TIMEOUT_MS` — timeout in milliseconds for Ollama requests (default: `30000`)
- `OLLAMA_MAX_CONCURRENCY` — maximum concurrent in-flight Ollama requests (default: `4`)
- `AI_REQUIRE_AUTH` — require an authenticated session for `/ai/generate` (default: `true`)
- `AI_MAX_PROMPT_CHARS` — maximum prompt length accepted by `/ai/generate` (default: `8000`)
- `AUTH_RATE_LIMIT_WINDOW_MS` — auth rate-limit window in ms (default: `900000`)
- `AUTH_RATE_LIMIT_MAX` — max auth attempts per window per IP (default: `15`)
- `AI_RATE_LIMIT_WINDOW_MS` — AI rate-limit window in ms (default: `60000`)
- `AI_RATE_LIMIT_MAX` — max AI requests per window per user/IP (default: `20`)

## Admin users

To promote an existing user to admin:
```sql
update users set role = 'admin' where email = 'admin@example.com';
```

## Production notes

- Enable HTTPS and set `COOKIE_SECURE=true`.
- Set `CORS_ORIGIN` to your exact frontend domain(s).
- Keep `AI_REQUIRE_AUTH=true` and configure `OLLAMA_ALLOWED_MODELS`.
- Password recovery is incomplete; implementing token redemption and delivery is required before enabling it.
- Migration loads `.env` and uses the existing PostgreSQL client. See root documentation for full setup.
