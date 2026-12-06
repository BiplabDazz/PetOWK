import { Router } from "express";
import { query } from "../db";
import { isPlainObject } from "../lib/planLimits";
import { requireAuth } from "../middleware/auth";

const router = Router();

router.get("/me", requireAuth, async (req, res, next) => {
  try {
    const userId = req.user!.id;
    const result = await query(
      "select id, full_name, plan, preferences from profiles where id = $1",
      [userId],
    );
    if (!result.rows.length) {
      await query(
        `insert into profiles (id, full_name, plan, preferences)
         values ($1, $2, $3, $4)`,
        [userId, req.user!.full_name ?? null, "Guardian Free", JSON.stringify({})],
      );
      return res.json({
        id: userId,
        full_name: req.user!.full_name ?? null,
        plan: "Guardian Free",
        preferences: {},
      });
    }
    return res.json(result.rows[0]);
  } catch (error) {
    return next(error);
  }
});

router.put("/me", requireAuth, async (req, res, next) => {
  try {
    const userId = req.user!.id;
    // Plan changes are restricted to admin/billing flows and cannot be self-assigned here.
    const { full_name, preferences } = req.body ?? {};
    let normalizedName: string | null = null;
    if (full_name !== undefined && full_name !== null) {
      if (typeof full_name !== "string") {
        return res.status(400).json({ error: "full_name must be a string" });
      }
      normalizedName = full_name.trim().slice(0, 120);
    }

    let serializedPreferences: string | null = null;
    if (preferences !== undefined && preferences !== null) {
      if (!isPlainObject(preferences)) {
        return res.status(400).json({ error: "preferences must be an object" });
      }
      serializedPreferences = JSON.stringify(preferences);
    }

    const result = await query(
      `update profiles
       set full_name = coalesce($2, full_name),
           preferences = coalesce($3::jsonb, preferences),
           updated_at = now()
       where id = $1
       returning id, full_name, plan, preferences`,
      [userId, normalizedName, serializedPreferences],
    );
    return res.json(result.rows[0]);
  } catch (error) {
    return next(error);
  }
});

export default router;
