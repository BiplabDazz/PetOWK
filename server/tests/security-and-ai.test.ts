import test from "node:test";
import assert from "node:assert/strict";
import http from "node:http";
import express from "express";
import cookieParser from "cookie-parser";
import { createCsrfProtection } from "../src/middleware/csrf";
import { createRateLimiter } from "../src/middleware/rateLimit";
import { getPlanLimits, isValidUuid, normalizePlanName } from "../src/lib/planLimits";
import { renderMarkdownToHtml } from "../../frontend/src/lib/markdown";

const startServer = (app: express.Express) =>
  new Promise<{ server: http.Server; baseUrl: string }>((resolve) => {
    const server = app.listen(0, "127.0.0.1", () => {
      const address = server.address();
      if (!address || typeof address === "string") {
        throw new Error("Unexpected server address");
      }
      resolve({ server, baseUrl: `http://127.0.0.1:${address.port}` });
    });
  });

const closeServer = (server: http.Server) =>
  new Promise<void>((resolve, reject) => {
    server.close((err) => (err ? reject(err) : resolve()));
  });

test("markdown renderer escapes HTML attributes and blocks javascript: URLs", () => {
  const xssAttempt =
    '[click](https://example.com"onmouseover="alert(1)) [bad](javascript:alert(1)) <script>alert(1)</script>';
  const html = renderMarkdownToHtml(xssAttempt);
  assert.equal(html.includes("<script>"), false);
  assert.equal(html.includes("javascript:"), false);
  assert.equal(html.includes('onmouseover="alert(1)"'), false);
  assert.ok(html.includes("&lt;script&gt;alert(1)&lt;/script&gt;"));

  const safe = renderMarkdownToHtml("**Bold** [PetOWK](https://example.com/guide)");
  assert.ok(safe.includes("<strong>Bold</strong>"));
  assert.ok(safe.includes('href="https://example.com/guide"'));
});

test("planLimits enforces expected tier restrictions", () => {
  const free = getPlanLimits("Guardian Free");
  assert.equal(free.maxPets, 1);
  assert.equal(free.chatHistoryDays, 0);
  assert.equal(free.allowPdfPlans, false);
  assert.deepEqual(free.allowedModes, ["food"]);

  const guardian = getPlanLimits("Guardian");
  assert.equal(guardian.maxPets, 3);
  assert.equal(guardian.chatHistoryDays, 30);
  assert.equal(guardian.allowPdfPlans, true);
  assert.deepEqual(guardian.allowedModes, ["food", "nutrition", "symptoms"]);

  assert.equal(normalizePlanName("unknown"), "Pet Pal");
  assert.equal(isValidUuid("550e8400-e29b-41d4-a716-446655440000"), true);
  assert.equal(isValidUuid("not-a-uuid"), false);
});

test("CSRF middleware blocks untrusted origins and cookie-only requests without X-Requested-With", async () => {
  const app = express();
  app.use(cookieParser());
  app.use(createCsrfProtection(["http://localhost:5173"]));
  app.post("/mutate", (_req, res) => res.json({ ok: true }));
  app.get("/read", (_req, res) => res.json({ ok: true }));

  const { server, baseUrl } = await startServer(app);
  try {
    const safeGet = await fetch(`${baseUrl}/read`);
    assert.equal(safeGet.status, 200);

    const untrustedOrigin = await fetch(`${baseUrl}/mutate`, {
      method: "POST",
      headers: { Origin: "https://evil.example" },
    });
    assert.equal(untrustedOrigin.status, 403);

    const cookieWithoutOriginOrAjax = await fetch(`${baseUrl}/mutate`, {
      method: "POST",
      headers: { Cookie: "petowk_session=550e8400-e29b-41d4-a716-446655440000" },
    });
    assert.equal(cookieWithoutOriginOrAjax.status, 403);

    const trustedOrigin = await fetch(`${baseUrl}/mutate`, {
      method: "POST",
      headers: { Origin: "http://localhost:5173" },
    });
    assert.equal(trustedOrigin.status, 200);

    const ajaxHeader = await fetch(`${baseUrl}/mutate`, {
      method: "POST",
      headers: {
        Cookie: "petowk_session=550e8400-e29b-41d4-a716-446655440000",
        "X-Requested-With": "XMLHttpRequest",
      },
    });
    assert.equal(ajaxHeader.status, 200);
  } finally {
    await closeServer(server);
  }
});

test("rate limiter returns 429 after max requests", async () => {
  const app = express();
  app.use(createRateLimiter({ name: "test", windowMs: 10_000, max: 2 }));
  app.get("/ping", (_req, res) => res.json({ ok: true }));

  const { server, baseUrl } = await startServer(app);
  try {
    assert.equal((await fetch(`${baseUrl}/ping`)).status, 200);
    assert.equal((await fetch(`${baseUrl}/ping`)).status, 200);
    const blocked = await fetch(`${baseUrl}/ping`);
    assert.equal(blocked.status, 429);
    assert.ok(blocked.headers.get("retry-after"));
  } finally {
    await closeServer(server);
  }
});

test("Express app defaults trust proxy to false and enforces unauthenticated 401 and invalid JSON 400", async () => {
  process.env.AI_REQUIRE_AUTH = "true";
  const { createApp } = await import("../src/app");
  const app = createApp();
  assert.equal(app.get("trust proxy"), false);
  const { server, baseUrl } = await startServer(app);

  try {
    const health = await fetch(`${baseUrl}/health`);
    assert.equal(health.status, 200);
    const healthJson = (await health.json()) as { ok: boolean; features: Record<string, boolean> };
    assert.equal(healthJson.ok, true);
    assert.equal(healthJson.features.billing, false);

    const unauthAi = await fetch(`${baseUrl}/ai/generate`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Origin: "http://localhost:5173" },
      body: JSON.stringify({ prompt: "hello" }),
    });
    assert.equal(unauthAi.status, 401);

    const unauthAdmin = await fetch(`${baseUrl}/admin/users`);
    assert.equal(unauthAdmin.status, 401);

    const unauthProfile = await fetch(`${baseUrl}/profiles/me`);
    assert.equal(unauthProfile.status, 401);

    const unauthPets = await fetch(`${baseUrl}/pets?profile_id=550e8400-e29b-41d4-a716-446655440000`);
    assert.equal(unauthPets.status, 401);

    const malformedJson = await fetch(`${baseUrl}/auth/signin`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Origin: "http://localhost:5173" },
      body: "{bad json",
    });
    assert.equal(malformedJson.status, 400);
  } finally {
    await closeServer(server);
  }
});

test("AI route enforces model allowlist, prompt limit, concurrency cap, timeout, and proxy response", async () => {
  let delayMs = 0;
  const mockOllama = http.createServer((req, res) => {
    if (req.url === "/api/generate" && req.method === "POST") {
      let body = "";
      req.on("data", (chunk) => {
        body += chunk;
      });
      req.on("end", () => {
        setTimeout(() => {
          if (res.writableEnded) return;
          const parsed = JSON.parse(body || "{}") as { model?: string; prompt?: string };
          res.writeHead(200, { "Content-Type": "application/json" });
          res.end(JSON.stringify({ response: `Mock reply for ${parsed.model}` }));
        }, delayMs);
      });
      return;
    }
    res.writeHead(404);
    res.end();
  });

  await new Promise<void>((resolve) => mockOllama.listen(0, "127.0.0.1", () => resolve()));
  const ollamaAddr = mockOllama.address();
  if (!ollamaAddr || typeof ollamaAddr === "string") throw new Error("Failed to bind mock Ollama");
  const mockOllamaUrl = `http://127.0.0.1:${ollamaAddr.port}`;

  const { CONFIG } = await import("../src/config");
  CONFIG.AI_REQUIRE_AUTH = false;
  CONFIG.OLLAMA_URL = mockOllamaUrl;
  CONFIG.OLLAMA_MODEL = "allowed-model:latest";
  CONFIG.OLLAMA_ALLOWED_MODELS = ["allowed-model:latest"];
  CONFIG.AI_MAX_PROMPT_CHARS = 500;
  CONFIG.OLLAMA_TIMEOUT_MS = 200;
  CONFIG.OLLAMA_MAX_CONCURRENCY = 1;

  const { createApp } = await import("../src/app");
  const app = createApp();
  const { server, baseUrl } = await startServer(app);

  try {
    const disallowedModel = await fetch(`${baseUrl}/ai/generate`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Origin: "http://localhost:5173" },
      body: JSON.stringify({ prompt: "Say ok", model: "unapproved-model:latest" }),
    });
    assert.equal(disallowedModel.status, 400);

    const invalidMode = await fetch(`${baseUrl}/ai/generate`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Origin: "http://localhost:5173" },
      body: JSON.stringify({ prompt: "Say ok", mode: "diagnosis" }),
    });
    assert.equal(invalidMode.status, 400);

    const tooLong = await fetch(`${baseUrl}/ai/generate`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Origin: "http://localhost:5173" },
      body: JSON.stringify({ prompt: "a".repeat(501) }),
    });
    assert.equal(tooLong.status, 400);

    const okRes = await fetch(`${baseUrl}/ai/generate`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Origin: "http://localhost:5173" },
      body: JSON.stringify({ prompt: "Are carrots safe?", model: "allowed-model:latest" }),
    });
    assert.equal(okRes.status, 200);
    const okJson = (await okRes.json()) as { response?: string };
    assert.equal(okJson.response, "Mock reply for allowed-model:latest");

    // Concurrency cap test: hold first request for 120ms and send a second concurrently
    delayMs = 120;
    const req1Promise = fetch(`${baseUrl}/ai/generate`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Origin: "http://localhost:5173" },
      body: JSON.stringify({ prompt: "First" }),
    });
    await new Promise((r) => setTimeout(r, 20));
    const req2 = await fetch(`${baseUrl}/ai/generate`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Origin: "http://localhost:5173" },
      body: JSON.stringify({ prompt: "Second" }),
    });
    assert.equal(req2.status, 503);
    assert.equal((await req1Promise).status, 200);

    // Timeout test: mock delays 350ms > 200ms configured timeout -> 504
    delayMs = 350;
    const timeoutRes = await fetch(`${baseUrl}/ai/generate`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Origin: "http://localhost:5173" },
      body: JSON.stringify({ prompt: "Slow request" }),
    });
    assert.equal(timeoutRes.status, 504);
  } finally {
    await closeServer(server);
    await new Promise<void>((resolve, reject) => mockOllama.close((e) => (e ? reject(e) : resolve())));
  }
});
