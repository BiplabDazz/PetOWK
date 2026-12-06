# HTTP API reference

Base URL in development: `http://localhost:8080`. JSON request bodies, cookie-based authentication. Browser clients use `credentials: include`. All paths below are implemented in the supplied server, not an OpenAPI contract or tested compatibility guarantee.

| Method | Path | Access | Input / result |
| --- | --- | --- | --- |
| GET | /health | Public | `{ok: true}` |
| POST | /auth/signup | Public | email, password, optional full_name; user + cookie |
| POST | /auth/signin | Public | email, password; user + cookie |
| POST | /auth/signout | Public | Revokes current cookie session |
| GET | /auth/session | Public | user or null |
| GET | /profiles/me | User | Current profile |
| PUT | /profiles/me | User | full_name, preferences; no self-assigned plan |
| GET | /pets | Owner/admin | query profile_id; array |
| PUT | /pets | Owner/admin | query profile_id; body pets array updates retained records and removes omitted records |
| GET | /chat/sessions | Owner/admin | query profile_id, optional limit (default 12, max 100) |
| POST | /chat/sessions | Owner/admin | profile_id, optional pet_id, mode, title |
| PATCH | /chat/sessions/:id | Owner/admin | last_activity |
| GET | /chat/sessions/:id/messages | Owner/admin | Message array |
| POST | /chat/sessions/:id/messages | Owner/admin | optional id, role, content, optional timestamp |
| GET | /plans/:type | Owner/admin | type diet/exercise/mental; query profile_id, limit (default 6, max 50) |
| POST | /plans/:type | Owner/admin | query profile_id; pet_name, plan_data, form_snapshot |
| POST | /ai/generate | User by default | prompt, optional model and mode; response string |
| GET | /admin/users | Admin | User directory |
| GET | /admin/metrics | Admin | Counts |
| GET | /admin/activity | Admin | Seven-day activity |
| POST | /admin/actions | Admin | type and action arguments |
| POST | /admin/posts | Admin | title, content, optional excerpt/status/author_id |

Admin actions: `send_reset` (email; creates and returns manual token, no redemption), `ban_user` (userId; revokes sessions), `delete_user` (userId; destructive), `set_plan` (userId, plan). Allowed plan labels: Pet Pal, Guardian, The Pack, Guardian Free. Blog status: draft or published.

Typical errors: 400 invalid input, 401 unauthorized, 403 forbidden, 404 missing/unknown route, 409 duplicate signup, 500 internal error, 502 Ollama failure. Some invalid inputs may surface as server errors due to limited validation.

## Development examples (Bash)

```bash
curl http://localhost:8080/health
curl -c cookies.txt -H 'Content-Type: application/json' \
  -d '{"email":"dev@example.com","password":"disposable-demo-password"}' \
  http://localhost:8080/auth/signup
curl -b cookies.txt http://localhost:8080/profiles/me
curl -b cookies.txt -H 'Content-Type: application/json' -H 'X-Requested-With: XMLHttpRequest' \
  -d '{"prompt":"Provide a general pet food safety reminder.","mode":"food"}' \
  http://localhost:8080/ai/generate
curl -b cookies.txt -H 'X-Requested-With: XMLHttpRequest' -X POST http://localhost:8080/auth/signout
rm cookies.txt
```

Use only disposable local credentials. Cookie jars are sensitive. On Windows use `curl.exe` and adapt shell quoting.

## Not implemented

Frontend clients refer to `/auth/password/request`, `/auth/password/reset`, `/blog/posts`, `/blog/posts/:slug`, `/contact`, `/billing/*`, `/admin/billing/*`, `/admin/request-access`, `/admin/access-requests*` and `/admin/contact-messages*`. These have no corresponding mounted routes in the supplied backend. Do not advertise these as working integrations.

Mutating cookie-authenticated requests require a trusted Origin/Referer or an explicit X-Requested-With header when neither is present. Plan restrictions apply to chat modes, history and wellness operations. Rate limits may return 429. See source for exact validation.
