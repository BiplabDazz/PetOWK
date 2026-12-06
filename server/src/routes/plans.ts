import { Router } from "express";
import { query } from "../db";
import { getProfilePlanLimits, isPlainObject, isValidUuid } from "../lib/planLimits";
import { requireAuth } from "../middleware/auth";

const router = Router();

const clampLimit = (value: unknown, fallback: number, max = 50) => {
  const parsed = Number(value);
  if (!Number.isFinite(parsed) || parsed < 1) return fallback;
  return Math.min(Math.floor(parsed), max);
};

const tableForType = (type: string) => {
  switch (type) {
    case "diet":
      return "diet_plans";
    case "exercise":
      return "exercise_plans";
    case "mental":
      return "mental_plans";
    default:
      return null;
  }
};

const listPlans = async (table: string, profileId: string, limit: number) => {
  const result = await query(
    `select id, created_at, pet_name, plan_data, form_snapshot
     from ${table}
     where profile_id = $1
     order by created_at desc
     limit $2`,
    [profileId, limit],
  );
  return result.rows;
};

const insertPlan = async (
  table: string,
  profileId: string,
  payload: { pet_name: string | null; plan_data: unknown; form_snapshot: unknown },
) => {
  await query(
    `insert into ${table} (profile_id, pet_name, plan_data, form_snapshot)
     values ($1, $2, $3, $4)`,
    [profileId, payload.pet_name, JSON.stringify(payload.plan_data), JSON.stringify(payload.form_snapshot)],
  );
};

router.get("/:type", requireAuth, async (req, res, next) => {
  try {
    const table = tableForType(req.params.type);
    if (!table) return res.status(404).json({ error: "Unknown plan type" });
    const profileId = String(req.query.profile_id ?? "");
    const limit = clampLimit(req.query.limit, 6);
    if (!profileId || !isValidUuid(profileId)) {
      return res.status(400).json({ error: "Valid profile_id is required" });
    }
    if (profileId !== req.user!.id && req.user!.role !== "admin") {
      return res.status(403).json({ error: "Forbidden" });
    }
    if (req.user!.role !== "admin") {
      const limits = await getProfilePlanLimits(profileId);
      if (!limits.allowPdfPlans) {
        return res.json([]);
      }
    }
    const rows = await listPlans(table, profileId, limit);
    return res.json(rows);
  } catch (error) {
    return next(error);
  }
});

router.post("/:type", requireAuth, async (req, res, next) => {
  try {
    const table = tableForType(req.params.type);
    if (!table) return res.status(404).json({ error: "Unknown plan type" });
    const profileId = String(req.query.profile_id ?? "");
    if (!profileId || !isValidUuid(profileId)) {
      return res.status(400).json({ error: "Valid profile_id is required" });
    }
    if (profileId !== req.user!.id && req.user!.role !== "admin") {
      return res.status(403).json({ error: "Forbidden" });
    }
    if (req.user!.role !== "admin") {
      const limits = await getProfilePlanLimits(profileId);
      if (!limits.allowPdfPlans) {
        return res.status(403).json({ error: "Wellness plans require Guardian or The Pack plan" });
      }
    }
    const { pet_name, plan_data, form_snapshot } = req.body ?? {};
    if (!isPlainObject(plan_data) || !isPlainObject(form_snapshot)) {
      return res.status(400).json({ error: "plan_data and form_snapshot objects are required" });
    }
    const petName =
      typeof pet_name === "string" && pet_name.trim() ? pet_name.trim().slice(0, 80) : null;
    await insertPlan(table, profileId, { pet_name: petName, plan_data, form_snapshot });
    return res.status(201).json({ ok: true });
  } catch (error) {
    return next(error);
  }
});

export default router;
