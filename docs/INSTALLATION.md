# Installation

Install Node.js 22.12+ (22.x or compatible maintained release), npm and PostgreSQL 14+. Install Ollama for live AI chat. Create a disposable local database and a database role with schema creation permissions. Clone the repository or extract the source ZIP.

## Backend

```sh
cd server
npm ci
cp .env.example .env
```

Edit `.env` with your database connection string. PowerShell users can use `Copy-Item .env.example .env`. Set `OLLAMA_URL`, `OLLAMA_MODEL` and `OLLAMA_ALLOWED_MODELS` to match your Ollama installation. Use `ollama list` to check installed models; pull your chosen model with `ollama pull MODEL` (replace MODEL with an available model name). Model hardware requirements vary.

```sh
npm run migrate
npm run dev
```

The migration reads `.env` using dotenv and applies the initial schema through the existing PostgreSQL client. It does not require the psql executable. Check http://localhost:8080/health.

## Frontend (second terminal, repository root)

```sh
cd frontend
npm ci
cp .env.example .env
npm run dev
```

Set `VITE_API_BASE_URL=http://localhost:8080` before starting Vite. Open http://localhost:5173. To use the passwordless local demonstration instead, leave the API URL empty. Do not use real personal data in demo mode.

## Administrator

Register a local account and run the following SQL against your own database as an authorized database administrator:

```sql
UPDATE users SET role = 'admin' WHERE email = 'admin@example.com';
```

Replace the example address with your own account. Sign in again. Do not expose admin functionality publicly without reviewing authorization and operational controls.
