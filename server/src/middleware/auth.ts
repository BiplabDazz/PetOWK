import type { Request, Response, NextFunction } from "express";
import { CONFIG } from "../config";
import { query } from "../db";
import { isValidUuid } from "../lib/planLimits";

export type SessionUser = {
  id: string;
  email: string;
  full_name: string | null;
  role: string;
};

const getSessionId = (req: Request) => req.cookies?.[CONFIG.COOKIE_NAME] as string | undefined;

export const getSessionUser = async (req: Request): Promise<SessionUser | null> => {
  const sessionId = getSessionId(req);
  if (!sessionId || !isValidUuid(sessionId)) return null;
  const result = await query(
    `select s.expires_at, u.id, u.email, u.full_name, u.role, u.status
     from sessions s
     join users u on u.id = s.user_id
     where s.id = $1`,
    [sessionId],
  );
  if (!result.rows.length) return null;
  const row = result.rows[0] as {
    expires_at: string;
    id: string;
    email: string;
    full_name: string | null;
    role: string;
    status: string;
  };
  if (new Date(row.expires_at).getTime() < Date.now() || row.status === "banned") {
    await query("delete from sessions where id = $1", [sessionId]);
    return null;
  }
  return {
    id: row.id,
    email: row.email,
    full_name: row.full_name,
    role: row.role,
  };
};

export const requireAuth = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const user = await getSessionUser(req);
    if (!user) {
      return res.status(401).json({ error: "Unauthorized" });
    }
    req.user = user;
    return next();
  } catch {
    return res.status(500).json({ error: "Auth check failed" });
  }
};

export const requireAdmin = (req: Request, res: Response, next: NextFunction) => {
  if (!req.user) {
    return res.status(401).json({ error: "Unauthorized" });
  }
  if (req.user.role !== "admin") {
    return res.status(403).json({ error: "Forbidden" });
  }
  return next();
};
