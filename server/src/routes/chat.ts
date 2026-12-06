import { Router } from "express";
import { randomUUID } from "crypto";
import { query } from "../db";
import { getProfilePlanLimits, isValidUuid, type ChatMode } from "../lib/planLimits";
import { requireAuth } from "../middleware/auth";

const router = Router();
const ALLOWED_MODES = new Set<ChatMode>(["food", "nutrition", "symptoms"]);
const ALLOWED_ROLES = new Set(["user", "assistant"]);

type SessionRecord = {
  id: string;
  profile_id: string;
  mode: ChatMode;
  last_activity: string;
};

const clampLimit = (value: unknown, fallback: number, max = 100) => {
  const parsed = Number(value);
  if (!Number.isFinite(parsed) || parsed < 1) return fallback;
  return Math.min(Math.floor(parsed), max);
};

const getSessionRecord = async (sessionId: string): Promise<SessionRecord | null> => {
  if (!isValidUuid(sessionId)) return null;
  const result = await query(
    "select id, profile_id, mode, last_activity from chat_sessions where id = $1",
    [sessionId],
  );
  if (!result.rows.length) return null;
  return result.rows[0] as SessionRecord;
};

const authorizeSessionAccess = async (
  sessionId: string,
  userId: string,
  userRole: string,
): Promise<{ status: number; error: string } | { session: SessionRecord }> => {
  const session = await getSessionRecord(sessionId);
  if (!session) {
    return { status: 403, error: "Forbidden" };
  }
  if (session.profile_id !== userId && userRole !== "admin") {
    return { status: 403, error: "Forbidden" };
  }
  if (userRole !== "admin") {
    const limits = await getProfilePlanLimits(session.profile_id);
    if (limits.chatHistoryDays === 0) {
      return { status: 403, error: "Chat history persistence requires Guardian or The Pack" };
    }
    if (!limits.allowedModes.includes(session.mode)) {
      return { status: 403, error: "Upgrade required for this chat mode" };
    }
    if (typeof limits.chatHistoryDays === "number") {
      const cutoffMs = Date.now() - limits.chatHistoryDays * 86400000;
      if (new Date(session.last_activity).getTime() < cutoffMs) {
        return { status: 403, error: "Chat session is outside your plan history window" };
      }
    }
  }
  return { session };
};

router.get("/sessions", requireAuth, async (req, res, next) => {
  try {
    const profileId = String(req.query.profile_id ?? "");
    const limit = clampLimit(req.query.limit, 12);
    if (!profileId || !isValidUuid(profileId)) {
      return res.status(400).json({ error: "Valid profile_id is required" });
    }
    if (profileId !== req.user!.id && req.user!.role !== "admin") {
      return res.status(403).json({ error: "Forbidden" });
    }

    if (req.user!.role !== "admin") {
      const limits = await getProfilePlanLimits(profileId);
      if (limits.chatHistoryDays === 0) {
        return res.json([]);
      }
      if (typeof limits.chatHistoryDays === "number") {
        const result = await query(
          `select id, title, pet_id, mode, last_activity
           from chat_sessions
           where profile_id = $1
             and last_activity >= now() - make_interval(days => $3)
           order by last_activity desc
           limit $2`,
          [profileId, limit, limits.chatHistoryDays],
        );
        return res.json(result.rows);
      }
    }

    const result = await query(
      `select id, title, pet_id, mode, last_activity
       from chat_sessions
       where profile_id = $1
       order by last_activity desc
       limit $2`,
      [profileId, limit],
    );
    return res.json(result.rows);
  } catch (error) {
    return next(error);
  }
});

router.post("/sessions", requireAuth, async (req, res, next) => {
  try {
    const { profile_id, pet_id, mode, title } = req.body ?? {};
    const profileId = String(profile_id ?? "");
    const modeValue = String(mode ?? "") as ChatMode;
    const titleValue = typeof title === "string" ? title.trim().slice(0, 200) : "";

    if (!profileId || !isValidUuid(profileId) || !modeValue || !titleValue) {
      return res.status(400).json({ error: "Valid profile_id, mode, and title are required" });
    }
    if (!ALLOWED_MODES.has(modeValue)) {
      return res.status(400).json({ error: "Invalid chat mode" });
    }
    if (profileId !== req.user!.id && req.user!.role !== "admin") {
      return res.status(403).json({ error: "Forbidden" });
    }

    if (req.user!.role !== "admin") {
      const limits = await getProfilePlanLimits(profileId);
      if (!limits.allowedModes.includes(modeValue)) {
        return res.status(403).json({ error: "Upgrade required for this chat mode" });
      }
      if (limits.chatHistoryDays === 0) {
        return res.status(403).json({ error: "Chat history persistence requires Guardian or The Pack" });
      }
    }

    let normalizedPetId: string | null = null;
    if (pet_id !== undefined && pet_id !== null && String(pet_id).trim() !== "") {
      normalizedPetId = String(pet_id).trim();
      const petOwnership = await query(
        "select id from pets where id = $1 and profile_id = $2",
        [normalizedPetId, profileId],
      );
      if (!petOwnership.rows.length) {
        return res.status(403).json({ error: "Pet does not belong to this profile" });
      }
    }

    const id = randomUUID();
    const result = await query(
      `insert into chat_sessions (id, profile_id, pet_id, mode, title, last_activity)
       values ($1, $2, $3, $4, $5, now())
       returning id, title, pet_id, mode, last_activity`,
      [id, profileId, normalizedPetId, modeValue, titleValue],
    );
    return res.status(201).json(result.rows[0]);
  } catch (error) {
    return next(error);
  }
});

router.patch("/sessions/:id", requireAuth, async (req, res, next) => {
  try {
    const sessionId = req.params.id;
    const access = await authorizeSessionAccess(sessionId, req.user!.id, req.user!.role);
    if ("error" in access) {
      return res.status(access.status).json({ error: access.error });
    }

    const { last_activity } = req.body ?? {};
    let normalizedActivity: string | null = null;
    if (last_activity !== undefined && last_activity !== null) {
      const parsed = new Date(String(last_activity));
      if (Number.isNaN(parsed.getTime())) {
        return res.status(400).json({ error: "Invalid last_activity timestamp" });
      }
      normalizedActivity = parsed.toISOString();
    }
    const result = await query(
      `update chat_sessions
       set last_activity = coalesce($2, last_activity)
       where id = $1
       returning id, title, pet_id, mode, last_activity`,
      [sessionId, normalizedActivity],
    );
    return res.json(result.rows[0]);
  } catch (error) {
    return next(error);
  }
});

router.get("/sessions/:id/messages", requireAuth, async (req, res, next) => {
  try {
    const sessionId = req.params.id;
    const access = await authorizeSessionAccess(sessionId, req.user!.id, req.user!.role);
    if ("error" in access) {
      return res.status(access.status).json({ error: access.error });
    }
    const result = await query(
      `select id, role, content, timestamp
       from chat_messages
       where session_id = $1
       order by timestamp asc`,
      [sessionId],
    );
    return res.json(result.rows);
  } catch (error) {
    return next(error);
  }
});

router.post("/sessions/:id/messages", requireAuth, async (req, res, next) => {
  try {
    const sessionId = req.params.id;
    const access = await authorizeSessionAccess(sessionId, req.user!.id, req.user!.role);
    if ("error" in access) {
      return res.status(access.status).json({ error: access.error });
    }
    const { id, role, content, timestamp } = req.body ?? {};
    const roleValue = String(role ?? "");
    const contentValue = typeof content === "string" ? content.trim() : "";
    if (!ALLOWED_ROLES.has(roleValue) || !contentValue || contentValue.length > 20000) {
      return res.status(400).json({ error: "Valid role and content are required" });
    }
    let normalizedTimestamp: string | null = null;
    if (timestamp !== undefined && timestamp !== null) {
      const parsed = new Date(String(timestamp));
      if (Number.isNaN(parsed.getTime())) {
        return res.status(400).json({ error: "Invalid timestamp" });
      }
      normalizedTimestamp = parsed.toISOString();
    }
    const messageId =
      typeof id === "string" && id.trim() ? `${sessionId}:${id.trim().slice(0, 64)}` : randomUUID();
    await query(
      `insert into chat_messages (id, session_id, role, content, timestamp)
       values ($1, $2, $3, $4, coalesce($5, now()))`,
      [messageId, sessionId, roleValue, contentValue, normalizedTimestamp],
    );
    return res.status(201).json({ ok: true });
  } catch (error) {
    return next(error);
  }
});

export default router;
