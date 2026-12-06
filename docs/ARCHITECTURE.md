# Architecture

```mermaid
flowchart LR
  B[React browser UI] -->|JSON and session cookie| A[Express API]
  A -->|Parameterized queries| P[(PostgreSQL)]
  A -->|Text prompt / api/generate| O[Ollama]
  B -->|Preview and selected cached state| L[Browser localStorage]
  B --> R[Client-side PDF generation]
```

The frontend builds pet-specific chat prompts in `ChatInterface.tsx`. Express validates prompt length and optionally requires authentication, forwards a non-streaming request to Ollama, and returns response text. There is no retrieval pipeline or veterinary evidence verification in this path. Wellness pages create predefined results locally and can save snapshots through the API. Session cookies are HTTP-only, SameSite=Lax and optionally Secure. The database stores session UUIDs and expiry; bcrypt hashes backend passwords.

## Repository map

- `frontend/src/pages`: public, dashboard, wellness, research, blog and admin pages.
- `frontend/src/components`: chat, pet manager, authentication and reusable UI.
- `frontend/src/lib`: HTTP clients, plan limits, configuration, Markdown and local settings.
- `frontend/src/context`: authentication state.
- `frontend/src/hooks`: profile, pet, settings and admin hooks.
- `server/src/app.ts`: Express middleware and route mounts; `index.ts` starts the server.
- `server/src/config.ts`, `db.ts`: environment and PostgreSQL pool.
- `server/src/middleware/auth.ts`: session and role enforcement.
- `server/src/routes`: health, auth, profiles, pets, chat, plans, AI and admin.
- `server/migrations/001_init.sql`: initial schema.

## Data model

| Table | Purpose |
| --- | --- |
| users | Email, bcrypt hash, role, status, activity |
| profiles | User-linked preferences and plan |
| sessions | Session UUID, expiry, IP and user agent |
| pets | Profile-linked species, breed, age, notes |
| chat_sessions | Profile, optional pet, mode, title, activity |
| chat_messages | Session-linked text, role and timestamp |
| diet_plans / exercise_plans / mental_plans | JSON plan results and form snapshots |
| posts | Blog content and publication status |
| password_resets | Reset token and expiry; no complete redemption flow |

Most user-linked records cascade on user/profile deletion. Pet replacement updates retained records and removes omitted pets; retained chat-to-pet associations are preserved. The API is not a complete data export or retention system.

The API includes CSRF origin checks, in-memory rate limits, model allowlisting, timeouts, concurrency caps and plan restrictions. These controls are not a clinical validation or security certification.
