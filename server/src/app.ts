import express, { type NextFunction, type Request, type Response } from "express";
import cors from "cors";
import cookieParser from "cookie-parser";
import { CONFIG } from "./config";
import { createCsrfProtection } from "./middleware/csrf";
import authRoutes from "./routes/auth";
import profileRoutes from "./routes/profiles";
import petsRoutes from "./routes/pets";
import chatRoutes from "./routes/chat";
import plansRoutes from "./routes/plans";
import adminRoutes from "./routes/admin";
import healthRoutes from "./routes/health";
import aiRoutes from "./routes/ai";

export const createApp = () => {
  const app = express();

  const origins = CONFIG.CORS_ORIGIN.split(",")
    .map((origin) => origin.trim())
    .filter(Boolean);

  app.disable("x-powered-by");
  app.set("trust proxy", CONFIG.TRUST_PROXY);
  app.use((_req, res, next) => {
    res.setHeader("X-Content-Type-Options", "nosniff");
    res.setHeader("X-Frame-Options", "DENY");
    res.setHeader("Referrer-Policy", "no-referrer");
    next();
  });
  app.use(cors({ origin: origins, credentials: true }));
  app.use(express.json({ limit: "2mb" }));
  app.use(cookieParser());
  app.use(createCsrfProtection(origins));

  app.use("/health", healthRoutes);
  app.use("/auth", authRoutes);
  app.use("/profiles", profileRoutes);
  app.use("/pets", petsRoutes);
  app.use("/chat", chatRoutes);
  app.use("/plans", plansRoutes);
  app.use("/ai", aiRoutes);
  app.use("/admin", adminRoutes);

  app.use((_req, res) => {
    res.status(404).json({ error: "Not found" });
  });

  app.use((err: unknown, _req: Request, res: Response, _next: NextFunction) => {
    if (err instanceof SyntaxError && "status" in err && (err as { status?: number }).status === 400) {
      return res.status(400).json({ error: "Invalid JSON payload" });
    }
    console.error("[api] Unhandled error:", err);
    return res.status(500).json({ error: "Internal server error" });
  });

  return app;
};
