import { Router, type NextFunction, type Request, type Response } from "express";
import { CONFIG } from "../config";
import { getProfilePlanLimits, type ChatMode } from "../lib/planLimits";
import { requireAuth } from "../middleware/auth";
import { createRateLimiter } from "../middleware/rateLimit";

const router = Router();
const ALLOWED_CHAT_MODES = new Set<ChatMode>(["food", "nutrition", "symptoms"]);
let activeAiRequests = 0;

const aiRateLimiter = createRateLimiter({
  name: "ai",
  windowMs: CONFIG.AI_RATE_LIMIT_WINDOW_MS,
  max: CONFIG.AI_RATE_LIMIT_MAX,
  keyGenerator: (req) => req.user?.id || req.ip || "unknown",
});

const maybeRequireAuth = (req: Request, res: Response, next: NextFunction) => {
  if (!CONFIG.AI_REQUIRE_AUTH) {
    return next();
  }
  return requireAuth(req, res, next);
};

const inferModeFromPrompt = (prompt: string): ChatMode => {
  const match = prompt.match(/^\s*mode:\s*(food|nutrition|symptoms)\b/im);
  if (match) {
    return match[1].toLowerCase() as ChatMode;
  }
  return "food";
};

router.post("/generate", maybeRequireAuth, aiRateLimiter, async (req, res, next) => {
  const { prompt, model, mode } = req.body ?? {};
  if (!prompt || typeof prompt !== "string" || !prompt.trim()) {
    return res.status(400).json({ error: "prompt is required" });
  }
  if (prompt.length > CONFIG.AI_MAX_PROMPT_CHARS) {
    return res.status(400).json({
      error: `prompt exceeds maximum length (${CONFIG.AI_MAX_PROMPT_CHARS} chars)`,
    });
  }

  let requestedMode: ChatMode;
  if (mode !== undefined && mode !== null) {
    const normalized = String(mode).trim().toLowerCase() as ChatMode;
    if (!ALLOWED_CHAT_MODES.has(normalized)) {
      return res.status(400).json({ error: "Invalid chat mode" });
    }
    requestedMode = normalized;
  } else {
    requestedMode = inferModeFromPrompt(prompt);
  }

  if (req.user && req.user.role !== "admin") {
    try {
      const limits = await getProfilePlanLimits(req.user.id);
      if (!limits.allowedModes.includes(requestedMode)) {
        return res.status(403).json({ error: "Upgrade required for this AI chat mode" });
      }
    } catch (error) {
      return next(error);
    }
  }

  if (!CONFIG.OLLAMA_URL) {
    return res.status(500).json({ error: "OLLAMA_URL is not configured" });
  }

  let selectedModel = CONFIG.OLLAMA_MODEL;
  if (model !== undefined) {
    if (typeof model !== "string" || !model.trim()) {
      return res.status(400).json({ error: "model must be a non-empty string" });
    }
    selectedModel = model.trim();
    if (!CONFIG.OLLAMA_ALLOWED_MODELS.includes(selectedModel)) {
      return res.status(400).json({
        error: "Requested model is not in the server allowlist",
        allowed_models: CONFIG.OLLAMA_ALLOWED_MODELS,
      });
    }
  }

  if (activeAiRequests >= CONFIG.OLLAMA_MAX_CONCURRENCY) {
    res.setHeader("Retry-After", "5");
    return res.status(503).json({
      error: "AI service is currently at capacity. Please retry shortly.",
    });
  }

  activeAiRequests += 1;
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), CONFIG.OLLAMA_TIMEOUT_MS);

  try {
    const endpoint = `${CONFIG.OLLAMA_URL.replace(/\/$/, "")}/api/generate`;
    const response = await fetch(endpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      signal: controller.signal,
      body: JSON.stringify({
        model: selectedModel,
        prompt,
        stream: false,
      }),
    });

    if (!response.ok) {
      const errorText = await response.text();
      return res.status(502).json({ error: errorText || "Ollama request failed" });
    }

    const data = (await response.json()) as { response?: string };
    if (!data?.response) {
      return res.status(502).json({ error: "Ollama did not return any text" });
    }
    return res.json({ response: data.response.trim() });
  } catch (error) {
    if (error instanceof Error && error.name === "AbortError") {
      return res.status(504).json({ error: "Ollama request timed out" });
    }
    return res.status(502).json({ error: "Unable to reach Ollama" });
  } finally {
    clearTimeout(timeout);
    activeAiRequests = Math.max(0, activeAiRequests - 1);
  }
});

export default router;
