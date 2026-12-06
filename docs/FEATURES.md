# Feature status

- Live AI chat: Ollama text generation with food, nutrition and symptom modes. No clinical validation or evidence retrieval pipeline.
- Wellness: deterministic diet, exercise and calm-care templates, saved plans and PDF exports; not live AI generation.
- Profiles: backend accounts, pets and history, subject to server-side plan rules.
- Local demo: passwordless browser-local preview; not an authentication boundary.
- Administration: user management, plan assignment, metrics, activity and post creation; settings/content previews may be browser-local.
- Optional integrations: billing, contact submissions, public blog APIs, password recovery and admin access requests are incomplete and disabled by default.

The plan labels are Pet Pal, Guardian and The Pack, with Guardian Free as the initial signup plan. See `server/src/lib/planLimits.ts` for authoritative restrictions. Billing is not operational. History access limits are not a data retention/deletion policy. Marketing sample content is not evidence of clinical outcomes. Research pages are informational.

All health-related outputs require professional review. In an emergency, seek veterinary care rather than relying on chat or templates.
