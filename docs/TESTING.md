# Testing guide

Automated tests are included in `server/tests`. Run `npm test` from `server/` after `npm ci`. Set DATABASE_URL to a disposable PostgreSQL database in the process environment to exercise database integration tests; otherwise the integration suite skips. Never target production. The AI tests use a mock upstream; test live Ollama separately. The following manual checks are proposed, not completed tests.

## Build and static checks

- Frontend: `npm ci`, `npm run lint`, `npm run build`, and optionally `npx tsc --noEmit -p tsconfig.app.json`.
- Server: `npm ci`, `npm run build`.
- Run dependency audits in both packages and review findings rather than blindly upgrading.

## Manual acceptance

1. Initialize an empty database; confirm schema creation and API health.
2. Register, sign in, refresh, sign out; verify invalid credentials and expired session handling.
3. Use two normal accounts and one admin; ensure normal users cannot read/write other accounts' pets, plans or chat, or call admin routes. Verify pet ownership when creating chat sessions.
4. Add/edit pets; confirm persistence and check chat linkage after replacing pets.
5. Test an installed Ollama model, unavailable model, unauthenticated request and oversized prompt. Verify timeout/rate-limit behavior .
6. Generate each template plan, save/reload, and test permitted PDF exports. Review content with a qualified veterinarian.
7. Test admin metrics, role restrictions and actions only on disposable users. Verify unsupported endpoints return a clear unavailable state in the UI.
8. Test desktop/mobile layout, navigation, deep-link refresh, accessibility and error states.
9. Test HTML sanitization, cookie/CORS/CSRF behavior, quota enforcement and malformed request handling .
10. Scan the exact staged Git tree for secrets, private assets and generated files before pushing.

Record OS, Node/npm/PostgreSQL versions, model, command output and pass/fail results. Never include private user data in issue reports.
