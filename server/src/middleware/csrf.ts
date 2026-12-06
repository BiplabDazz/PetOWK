import type { NextFunction, Request, Response } from "express";
import { CONFIG } from "../config";

const SAFE_METHODS = new Set(["GET", "HEAD", "OPTIONS"]);

const parseOrigin = (value?: string): string | null => {
  if (!value) return null;
  try {
    return new URL(value).origin;
  } catch {
    return null;
  }
};

export const createCsrfProtection = (allowedOrigins: string[]) => {
  const allowedSet = new Set(
    allowedOrigins.map((origin) => parseOrigin(origin)).filter((origin): origin is string => Boolean(origin)),
  );

  return (req: Request, res: Response, next: NextFunction) => {
    if (SAFE_METHODS.has(req.method.toUpperCase())) {
      return next();
    }

    const originHeader = req.get("origin");
    if (originHeader) {
      const parsed = parseOrigin(originHeader);
      if (!parsed || (allowedSet.size > 0 && !allowedSet.has(parsed))) {
        return res.status(403).json({ error: "CSRF check failed: untrusted origin" });
      }
      return next();
    }

    const refererHeader = req.get("referer");
    if (refererHeader) {
      const parsed = parseOrigin(refererHeader);
      if (!parsed || (allowedSet.size > 0 && !allowedSet.has(parsed))) {
        return res.status(403).json({ error: "CSRF check failed: untrusted referer" });
      }
      return next();
    }

    // If a session cookie is attached without Origin/Referer (e.g. stripped-referer form POST),
    // require an explicit AJAX header that plain HTML forms cannot send.
    const hasSessionCookie = Boolean(req.cookies?.[CONFIG.COOKIE_NAME]);
    if (hasSessionCookie && !req.get("x-requested-with")) {
      return res.status(403).json({ error: "CSRF check failed: missing origin or X-Requested-With header" });
    }

    return next();
  };
};
