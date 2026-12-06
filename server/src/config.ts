import dotenv from "dotenv";

dotenv.config();

const parsePositiveInt = (raw: string | undefined, fallback: number) => {
  const parsed = Number(raw);
  return Number.isFinite(parsed) && parsed > 0 ? Math.floor(parsed) : fallback;
};

const parseTrustProxy = (raw: string | undefined): boolean | number | string => {
  const trimmed = (raw ?? "").trim();
  if (!trimmed || trimmed.toLowerCase() === "false") return false;
  if (trimmed.toLowerCase() === "true") return true;
  if (/^\d+$/.test(trimmed)) return Number(trimmed);
  return trimmed;
};

const defaultModel = (process.env.OLLAMA_MODEL ?? "gpt-oss:latest").trim() || "gpt-oss:latest";
const allowedModelsRaw = (process.env.OLLAMA_ALLOWED_MODELS ?? "").trim();
const allowedModels = allowedModelsRaw
  ? allowedModelsRaw
      .split(",")
      .map((model) => model.trim())
      .filter(Boolean)
  : [defaultModel];

if (!allowedModels.includes(defaultModel)) {
  allowedModels.push(defaultModel);
}

export const CONFIG = {
  PORT: parsePositiveInt(process.env.PORT, 8080),
  TRUST_PROXY: parseTrustProxy(process.env.TRUST_PROXY),
  DATABASE_URL: process.env.DATABASE_URL ?? "",
  CORS_ORIGIN: process.env.CORS_ORIGIN ?? "http://localhost:5173",
  COOKIE_NAME: process.env.COOKIE_NAME ?? "petowk_session",
  COOKIE_SECURE: (process.env.COOKIE_SECURE ?? "false").toLowerCase() === "true",
  COOKIE_DOMAIN: process.env.COOKIE_DOMAIN || undefined,
  SESSION_TTL_DAYS: parsePositiveInt(process.env.SESSION_TTL_DAYS, 14),
  HASH_ROUNDS: parsePositiveInt(process.env.HASH_ROUNDS, 10),
  OLLAMA_URL: process.env.OLLAMA_URL ?? "",
  OLLAMA_MODEL: defaultModel,
  OLLAMA_ALLOWED_MODELS: allowedModels,
  OLLAMA_TIMEOUT_MS: parsePositiveInt(process.env.OLLAMA_TIMEOUT_MS, 30000),
  OLLAMA_MAX_CONCURRENCY: parsePositiveInt(process.env.OLLAMA_MAX_CONCURRENCY, 4),
  AI_REQUIRE_AUTH: (process.env.AI_REQUIRE_AUTH ?? "true").toLowerCase() === "true",
  AI_MAX_PROMPT_CHARS: parsePositiveInt(process.env.AI_MAX_PROMPT_CHARS, 8000),
  AUTH_RATE_LIMIT_WINDOW_MS: parsePositiveInt(process.env.AUTH_RATE_LIMIT_WINDOW_MS, 15 * 60 * 1000),
  AUTH_RATE_LIMIT_MAX: parsePositiveInt(process.env.AUTH_RATE_LIMIT_MAX, 15),
  AI_RATE_LIMIT_WINDOW_MS: parsePositiveInt(process.env.AI_RATE_LIMIT_WINDOW_MS, 60 * 1000),
  AI_RATE_LIMIT_MAX: parsePositiveInt(process.env.AI_RATE_LIMIT_MAX, 20),
};
