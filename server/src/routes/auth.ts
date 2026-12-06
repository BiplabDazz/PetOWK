import { Router } from "express";
import bcrypt from "bcryptjs";
import { randomUUID } from "crypto";
import { CONFIG } from "../config";
import { query } from "../db";
import { getSessionUser } from "../middleware/auth";
import { createRateLimiter } from "../middleware/rateLimit";

const router = Router();
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const authRateLimiter = createRateLimiter({
  name: "auth",
  windowMs: CONFIG.AUTH_RATE_LIMIT_WINDOW_MS,
  max: CONFIG.AUTH_RATE_LIMIT_MAX,
});

const baseCookieOptions = () => ({
  httpOnly: true,
  sameSite: "lax" as const,
  secure: CONFIG.COOKIE_SECURE,
  domain: CONFIG.COOKIE_DOMAIN,
  path: "/",
});

const sessionCookieOptions = () => ({
  ...baseCookieOptions(),
  maxAge: CONFIG.SESSION_TTL_DAYS * 86400000,
});

const createSession = async (
  userId: string,
  reqMeta: { ip?: string; userAgent?: string },
) => {
  const sessionId = randomUUID();
  const expiresAt = new Date(Date.now() + CONFIG.SESSION_TTL_DAYS * 86400000);
  await query(
    `insert into sessions (id, user_id, expires_at, ip, user_agent)
     values ($1, $2, $3, $4, $5)`,
    [sessionId, userId, expiresAt.toISOString(), reqMeta.ip ?? null, reqMeta.userAgent ?? null],
  );
  return sessionId;
};

router.post("/signup", authRateLimiter, async (req, res, next) => {
  try {
    const { email, password, full_name } = req.body ?? {};
    const normalizedEmail = String(email ?? "").trim().toLowerCase();
    const rawPassword = String(password ?? "");
    const normalizedName =
      typeof full_name === "string" && full_name.trim() ? full_name.trim().slice(0, 120) : null;

    if (!normalizedEmail || normalizedEmail.length > 254 || !EMAIL_REGEX.test(normalizedEmail)) {
      return res.status(400).json({ error: "A valid email address is required." });
    }
    if (rawPassword.length < 6 || rawPassword.length > 128) {
      return res.status(400).json({ error: "Password must be between 6 and 128 characters." });
    }

    const existing = await query("select id from users where lower(email) = lower($1)", [normalizedEmail]);
    if (existing.rows.length) {
      return res.status(409).json({ error: "Email already registered." });
    }

    const hash = await bcrypt.hash(rawPassword, CONFIG.HASH_ROUNDS);
    const userId = randomUUID();
    await query(
      `insert into users (id, email, password_hash, full_name)
       values ($1, $2, $3, $4)`,
      [userId, normalizedEmail, hash, normalizedName],
    );
    await query(
      `insert into profiles (id, full_name, plan, preferences)
       values ($1, $2, $3, $4)`,
      [
        userId,
        normalizedName,
        "Guardian Free",
        JSON.stringify({ notifications: true, autoSync: true, darkMode: false }),
      ],
    );

    const sessionId = await createSession(userId, {
      ip: req.ip,
      userAgent: req.get("user-agent") ?? undefined,
    });
    res.cookie(CONFIG.COOKIE_NAME, sessionId, sessionCookieOptions());
    return res.status(201).json({
      user: { id: userId, email: normalizedEmail, full_name: normalizedName, role: "user" },
    });
  } catch (error) {
    return next(error);
  }
});

router.post("/signin", authRateLimiter, async (req, res, next) => {
  try {
    const { email, password } = req.body ?? {};
    const normalizedEmail = String(email ?? "").trim().toLowerCase();
    const rawPassword = String(password ?? "");

    if (!normalizedEmail || normalizedEmail.length > 254 || !EMAIL_REGEX.test(normalizedEmail) || !rawPassword) {
      return res.status(400).json({ error: "Valid email and password are required." });
    }

    const result = await query(
      `select id, email, password_hash, full_name, role, status
       from users where lower(email) = lower($1)`,
      [normalizedEmail],
    );
    if (!result.rows.length) {
      return res.status(401).json({ error: "Invalid email or password." });
    }

    const row = result.rows[0] as {
      id: string;
      email: string;
      password_hash: string;
      full_name: string | null;
      role: string;
      status: string;
    };
    if (row.status === "banned") {
      return res.status(403).json({ error: "Account is banned." });
    }
    const ok = await bcrypt.compare(rawPassword, row.password_hash);
    if (!ok) {
      return res.status(401).json({ error: "Invalid email or password." });
    }

    await query("update users set last_active = now() where id = $1", [row.id]);
    const sessionId = await createSession(row.id, {
      ip: req.ip,
      userAgent: req.get("user-agent") ?? undefined,
    });
    res.cookie(CONFIG.COOKIE_NAME, sessionId, sessionCookieOptions());
    return res.json({
      user: { id: row.id, email: row.email, full_name: row.full_name, role: row.role },
    });
  } catch (error) {
    return next(error);
  }
});

router.post("/signout", async (req, res, next) => {
  try {
    const sessionId = req.cookies?.[CONFIG.COOKIE_NAME];
    if (sessionId) {
      await query("delete from sessions where id = $1", [sessionId]);
    }
    res.clearCookie(CONFIG.COOKIE_NAME, baseCookieOptions());
    return res.json({ ok: true });
  } catch (error) {
    return next(error);
  }
});

router.get("/session", async (req, res, next) => {
  try {
    const user = await getSessionUser(req);
    if (!user) {
      return res.json({ user: null });
    }
    return res.json({
      user: { id: user.id, email: user.email, full_name: user.full_name, role: user.role },
    });
  } catch (error) {
    return next(error);
  }
});

export default router;
