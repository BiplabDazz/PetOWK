# Security Policy

## Reporting a Vulnerability

If you discover a security vulnerability, please do **not** open a public GitHub issue.

Please report vulnerabilities confidentially through **GitHub Private Vulnerability Reporting** (`Security` tab -> `Report a vulnerability` on the repository).

## Deployment Checklist

- Never commit `.env` files or secrets.
- Set `COOKIE_SECURE=true` in production behind HTTPS.
- Keep `TRUST_PROXY=false` unless the API runs behind a trusted reverse proxy (set `TRUST_PROXY=1` or an explicit proxy IP/CIDR when behind a single reverse proxy).
- Restrict `CORS_ORIGIN` to your exact frontend domain(s).
- Keep `AI_REQUIRE_AUTH=true` and configure `OLLAMA_ALLOWED_MODELS`.
