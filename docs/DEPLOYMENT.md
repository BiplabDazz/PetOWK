# Deployment and privacy

This snapshot is not ready for an unrestricted public service. Publishing source and hosting an application are different decisions. Resolve the security and safety issues in SECURITY.md before public deployment.

## Build

Run `npm ci` and `npm run build` separately in `server/` and `frontend/`. Run `npm start` from `server/` for the compiled API. Serve `frontend/dist/` through a static web server with fallback to `index.html` for client-side routes. Vite preview is a development preview, not a production server. Build success has not been independently verified.

Prefer a single HTTPS origin with a reverse proxy mapping `/api/` to the API (strip the prefix), and set `VITE_API_BASE_URL=/api` when building. Alternatively use compatible same-site frontend/API hosts with exact CORS configuration. Do not assume cross-site cookies will work with SameSite=Lax. Configure `COOKIE_SECURE=true`. Restrict access to PostgreSQL and Ollama. Keep `TRUST_PROXY=false` for direct deployments; configure only trusted proxy topology when required. Existing in-memory rate limits, concurrency caps, timeouts, model allowlists, CSRF checks and security headers need deployment-specific validation. Review request validation and use shared rate limiting for multi-instance deployments. Do not expose Vite's development server.

## Privacy

The platform can collect email, name, IP, user agent, pet profiles, chat messages and wellness snapshots. Prompts include selected pet details and are transmitted to the configured Ollama service. Some data is stored in browser localStorage even in normal flows. External fonts/images and optional checkout script contact third parties when loaded. Self-hosting is not a guarantee of anonymity or zero third-party traffic.

Define retention and deletion policies, encrypt transport and backups, restrict database/admin access, avoid logging secrets, and inform users of processing. Use synthetic data for public demonstrations. No compliance certification is claimed. Back up PostgreSQL and test restoration; do not commit backups or session files.
