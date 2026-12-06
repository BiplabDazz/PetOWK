# PetOWK Web App

Frontend web application for the PetOWK companion care platform, built with Vite, React, TypeScript, Tailwind CSS, and shadcn/ui.

## Prerequisites

- **Node.js** 22.12+ on the 22.x release line (or a compatible maintained release) and npm

## Setup

```sh
npm ci
cp .env.example .env
npm run dev
```

## Build

```sh
npm run build
```

Output is written to `dist/`.

## Environment Variables

See `.env.example` for all supported `VITE_*` variables. If `VITE_API_BASE_URL` is not set, the app runs in passwordless browser-local demonstration mode.

See the root [README.md](../README.md) for full-stack setup instructions.
