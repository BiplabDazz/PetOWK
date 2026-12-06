# PetOWK

![License: MIT](https://img.shields.io/badge/License-MIT-green.svg) ![React](https://img.shields.io/badge/React-18-61DAFB) ![TypeScript](https://img.shields.io/badge/TypeScript-3178C6) ![Ollama](https://img.shields.io/badge/AI-Ollama-black) ![Status](https://img.shields.io/badge/status-development%20preview-orange)

**A self-hostable companion animal care and wellness platform.**

> Development preview: runtime verification and veterinary review are outstanding. Not intended for clinical or production use.

PetOWK is an open-source, AI-powered companion animal care platform covering food safety, nutrition analysis, symptom triage, and template-based wellness worksheets (diet, exercise, and calm-care).

> **Educational Disclaimer**: PetOWK is for educational and wellness-planning purposes only and does **not** provide veterinary diagnosis, prescriptions, or replace licensed veterinary care.

## Architecture

- **`frontend/`**: Vite + React + TypeScript + Tailwind CSS + shadcn/ui web application (`http://localhost:5173`)
- **`server/`**: Express + TypeScript + PostgreSQL API with HTTP-only session cookies, CSRF origin validation, rate limiting, backend plan enforcement, and an Ollama AI proxy (`http://localhost:8080`)

## Features

- **AI Vet Chat (`/chat`)**: Powered by a self-hosted Ollama LLM via `POST /ai/generate` with specialized modes (`food`, `nutrition`, `symptoms`) tailored to each saved pet's profile.
- **Template-Based Wellness Planners** *(deterministic templates, not live AI)*:
  - Diet Plan Generator (`/wellness/diet-plan`)
  - Exercise Plan Generator (`/wellness/exercise-plan`)
  - Mental Health & Support (`/wellness/mental-health`)
- **Pet Profiles & Guardian Dashboard (`/dashboard`)**: Manage companion profiles, view saved plans, and export PDF summaries.
- **Admin Console (`/admin`, `/admin/login`)**: User directory, plan assignment, metrics, activity charts, site settings, and content preview.
- **Local Demo Mode**: When `VITE_API_BASE_URL` is omitted, the frontend runs in a passwordless browser-local demonstration mode using `localStorage` (no passwords are stored or verified in local mode).

## Prerequisites

- **Node.js** 22.12+ on the 22.x release line (or a compatible maintained release; required by Vite 7) and npm
- **PostgreSQL** 14+ (required for running `server/` with persistent auth, pets, chats, and plans)
- **Ollama** (optional, required for live AI chat responses via `/ai/generate`)

## Quick Start

Create an empty PostgreSQL database and a database role with permission to create the schema first. Install an Ollama model that matches your server configuration for live chat. On Windows PowerShell, use `Copy-Item .env.example .env` instead of `cp` if needed.

### 1. Start the Backend (`server/`)

```sh
cd server
npm ci
cp .env.example .env
# Edit .env with your DATABASE_URL, OLLAMA_URL, and OLLAMA_ALLOWED_MODELS
npm run migrate
npm run dev
```

The API starts on `http://localhost:8080`.

### 2. Start the Frontend (`frontend/`)

```sh
cd frontend
npm ci
cp .env.example .env
# Ensure VITE_API_BASE_URL=http://localhost:8080
npm run dev
```

The web app starts on `http://localhost:5173`.

## Environment Variables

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

## Creating an Admin User

Sign up normally via the UI, then promote the account in PostgreSQL:

```sql
update users set role = 'admin' where email = 'admin@example.com';
```

## Optional / Planned Integrations

The frontend includes UI scaffolding for Razorpay billing, contact inbox submissions, dynamic blog CMS, self-service password recovery, and staff admin access requests. These integrations are disabled by default (`VITE_ENABLE_*=false`) because the core open-source `server/` implements health checks, auth (`/auth`), profiles (`/profiles`), pets (`/pets`), chat (`/chat`), wellness plans (`/plans`), Ollama AI proxy (`/ai`), and core admin endpoints (`/admin/users`, `/admin/metrics`, `/admin/activity`, `/admin/actions`, `/admin/posts`).

## Third-Party Assets & Fonts

- **UI Components & Icons**: `shadcn/ui` + `lucide-react` (MIT / ISC).
- **Fonts**: `Outfit` and `DM Sans` loaded from Google Fonts (SIL Open Font License).
- **Photography**: Stock pet photography URLs in marketing cards and sample blog posts are served from Unsplash (`images.unsplash.com`, Unsplash License). Project brand assets live in `frontend/public/` (`petOWKlogo.png`, `petowkicon.png`, `placeholder.svg`).

## Contributing & Security

- See [CONTRIBUTING.md](CONTRIBUTING.md) to get started with contributions.
- See [SECURITY.md](SECURITY.md) for reporting vulnerabilities.
- Licensed under the [MIT License](LICENSE).

## Documentation

- [Installation](docs/INSTALLATION.md)
- [Configuration](docs/CONFIGURATION.md)
- [Architecture](docs/ARCHITECTURE.md)
- [API reference](docs/API.md)
- [Feature status](docs/FEATURES.md)
- [Deployment and privacy](docs/DEPLOYMENT.md)
- [Testing](docs/TESTING.md)

## Release status

The source has undergone static review; clean builds, live PostgreSQL/Ollama tests and dependency audits are not independently confirmed. CI is configured to run build and test checks after upload. See [CHANGELOG.md](CHANGELOG.md).

Maintainers: see [release checklist](docs/RELEASE_CHECKLIST.md).
