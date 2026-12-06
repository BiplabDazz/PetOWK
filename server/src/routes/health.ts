import { Router } from "express";
import { CONFIG } from "../config";

const router = Router();

router.get("/", (_req, res) => {
  res.json({
    ok: true,
    features: {
      auth: true,
      profiles: true,
      pets: true,
      chat: true,
      plans: true,
      ai: Boolean(CONFIG.OLLAMA_URL),
      billing: false,
      contact: false,
      blog: false,
      passwordReset: false,
      adminAccessRequests: false,
    },
  });
});

export default router;
