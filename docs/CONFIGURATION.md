# Configuration

Copy each `.env.example` to `.env` in its package directory. Never commit actual credentials. Vite variables are public build-time configuration, not secret storage.


### `server/.env` (see `server/.env.example`)

| Variable | Description | Default |
| --- | --- | --- |
| `PORT` | API listen port | `8080` |
| `TRUST_PROXY` | Express `trust proxy` setting (`false`, `true`, hop count, or CIDR) | `false` |
| `DATABASE_URL` | PostgreSQL connection string | — |
| `CORS_ORIGIN` | Allowed frontend origin(s), comma-separated | `http://localhost:5173` |
| `COOKIE_NAME` | Session cookie name | `petowk_session` |
| `COOKIE_SECURE` | Set `true` over HTTPS in production | `false` |
| `COOKIE_DOMAIN` | Optional cookie domain | — |
| `SESSION_TTL_DAYS` | Session lifetime in days | `14` |
| `HASH_ROUNDS` | bcrypt salt rounds | `10` |
| `OLLAMA_URL` | Ollama server base URL | `http://localhost:11434` |
| `OLLAMA_MODEL` | Default Ollama model | `gpt-oss:latest` |
| `OLLAMA_ALLOWED_MODELS` | Comma-separated allowlist of selectable Ollama models | `OLLAMA_MODEL` |
| `OLLAMA_TIMEOUT_MS` | Ollama fetch timeout in ms | `30000` |
| `OLLAMA_MAX_CONCURRENCY` | Max concurrent in-flight Ollama requests | `4` |
| `AI_REQUIRE_AUTH` | Require login for `/ai/generate` | `true` |
| `AI_MAX_PROMPT_CHARS` | Max prompt length for `/ai/generate` | `8000` |
| `AUTH_RATE_LIMIT_WINDOW_MS` | Auth rate-limit window in ms | `900000` |
| `AUTH_RATE_LIMIT_MAX` | Max auth attempts per window per IP | `15` |
| `AI_RATE_LIMIT_WINDOW_MS` | AI rate-limit window in ms | `60000` |
| `AI_RATE_LIMIT_MAX` | Max AI requests per window per user/IP | `20` |

### `frontend/.env` (see `frontend/.env.example`)

| Variable | Description | Default |
| --- | --- | --- |
| `VITE_API_BASE_URL` | Backend API base URL | `""` (local demo mode) |
| `VITE_ORG_NAME` | Organization name shown in About/Footer | `Your Organization` |
| `VITE_CONTACT_EMAIL` | Public support/contact email | `support@example.com` |
| `VITE_RESEARCH_EMAIL` | Research Lab contact email | `research@example.com` |
| `VITE_OFFICE_ADDRESS` | Address displayed on About/Contact/Footer | `123 Open Source Way...` |
| `VITE_OFFICE_HOURS` | Support hours text | `Monday - Friday 09:00 - 17:00 UTC` |
| `VITE_APP_DOMAIN` | Domain label printed in exported PDFs | `example.com` |
| `VITE_ADMIN_REQUEST_DOMAIN` | Optional email domain allowed to request admin access | `""` |
| `VITE_DEFAULT_PROFILE_ID` | Fallback profile ID in local demo mode | `demo-profile` |
| `VITE_ENABLE_BILLING` | Enable optional billing/Razorpay API calls | `false` |
| `VITE_ENABLE_CONTACT_API` | Enable optional contact inbox API calls | `false` |
| `VITE_ENABLE_BLOG_API` | Enable optional blog CMS API calls | `false` |
| `VITE_ENABLE_PASSWORD_RESET` | Enable optional self-service password reset calls | `false` |
| `VITE_ENABLE_ADMIN_ACCESS_REQUESTS` | Enable optional admin access request calls | `false` |


The default model is always included in the allowlist. An unset server `OLLAMA_URL` disables live inference; the example supplies localhost. Keep optional integration switches off unless you implement corresponding APIs.
