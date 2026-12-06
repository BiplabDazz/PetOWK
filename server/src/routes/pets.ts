import { Router } from "express";
import { randomUUID } from "crypto";
import { pool, query } from "../db";
import { getProfilePlanLimits, isPlainObject, isValidUuid } from "../lib/planLimits";
import { requireAuth } from "../middleware/auth";

const router = Router();
const MAX_UNLIMITED_PETS = 100;

const sanitizeText = (value: unknown, maxLen: number) =>
  typeof value === "string" ? value.trim().slice(0, maxLen) : "";

router.get("/", requireAuth, async (req, res, next) => {
  try {
    const profileId = String(req.query.profile_id ?? "");
    if (!profileId || !isValidUuid(profileId)) {
      return res.status(400).json({ error: "Valid profile_id is required" });
    }
    if (profileId !== req.user!.id && req.user!.role !== "admin") {
      return res.status(403).json({ error: "Forbidden" });
    }
    const result = await query(
      `select id, name, type, breed, age, emoji, notes
       from pets where profile_id = $1 order by created_at asc`,
      [profileId],
    );
    return res.json(result.rows);
  } catch (error) {
    return next(error);
  }
});

router.put("/", requireAuth, async (req, res) => {
  const profileId = String(req.query.profile_id ?? "");
  if (!profileId || !isValidUuid(profileId)) {
    return res.status(400).json({ error: "Valid profile_id is required" });
  }
  if (profileId !== req.user!.id && req.user!.role !== "admin") {
    return res.status(403).json({ error: "Forbidden" });
  }
  if (!Array.isArray(req.body?.pets)) {
    return res.status(400).json({ error: "pets array is required" });
  }

  const rawPets = req.body.pets as unknown[];
  if (rawPets.length > MAX_UNLIMITED_PETS) {
    return res.status(400).json({ error: `Cannot store more than ${MAX_UNLIMITED_PETS} pets` });
  }

  if (req.user!.role !== "admin") {
    const limits = await getProfilePlanLimits(profileId);
    if (typeof limits.maxPets === "number" && rawPets.length > limits.maxPets) {
      return res.status(403).json({
        error: `Plan limit reached: your current plan allows up to ${limits.maxPets} pet profile${limits.maxPets === 1 ? "" : "s"}.`,
      });
    }
  }

  const normalizedPets: Array<{
    id: string;
    name: string;
    type: string;
    breed: string;
    age: string;
    emoji: string | null;
    notes: string | null;
  }> = [];

  for (const item of rawPets) {
    if (!isPlainObject(item)) {
      return res.status(400).json({ error: "Each pet entry must be an object" });
    }
    const name = sanitizeText(item.name, 80);
    const type = sanitizeText(item.type, 40);
    const breed = sanitizeText(item.breed, 80);
    const age = sanitizeText(item.age, 40);
    if (!name || !type || !breed || !age) {
      return res.status(400).json({ error: "Each pet requires name, type, breed, and age" });
    }
    const rawId = sanitizeText(item.id, 128);
    const emoji = sanitizeText(item.emoji, 16) || null;
    const notes = sanitizeText(item.notes, 1000) || null;
    normalizedPets.push({
      id: rawId || `${profileId}-${randomUUID()}`,
      name,
      type,
      breed,
      age,
      emoji,
      notes,
    });
  }

  const client = await pool.connect();
  try {
    await client.query("begin");
    const keptIds: string[] = [];

    // Upsert retained/new pets instead of deleting all rows so chat_sessions.pet_id remains intact.
    for (const pet of normalizedPets) {
      let targetId = pet.id;
      const conflict = await client.query(
        "select 1 from pets where id = $1 and profile_id <> $2",
        [targetId, profileId],
      );
      if (conflict.rows.length) {
        targetId = `${profileId}-${randomUUID()}`;
      }
      await client.query(
        `insert into pets (id, profile_id, name, type, breed, age, emoji, notes)
         values ($1, $2, $3, $4, $5, $6, $7, $8)
         on conflict (id) do update
         set name = excluded.name,
             type = excluded.type,
             breed = excluded.breed,
             age = excluded.age,
             emoji = excluded.emoji,
             notes = excluded.notes
         where pets.profile_id = $2`,
        [targetId, profileId, pet.name, pet.type, pet.breed, pet.age, pet.emoji, pet.notes],
      );
      keptIds.push(targetId);
    }

    if (keptIds.length === 0) {
      await client.query("delete from pets where profile_id = $1", [profileId]);
    } else {
      const placeholders = keptIds.map((_, idx) => `$${idx + 2}`).join(", ");
      await client.query(
        `delete from pets where profile_id = $1 and id not in (${placeholders})`,
        [profileId, ...keptIds],
      );
    }

    await client.query("commit");
    return res.json({ ok: true });
  } catch {
    await client.query("rollback").catch(() => undefined);
    return res.status(500).json({ error: "Failed to save pets" });
  } finally {
    client.release();
  }
});

export default router;
