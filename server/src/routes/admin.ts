import { Router } from "express";
import { randomUUID } from "crypto";
import { query } from "../db";
import { isValidUuid } from "../lib/planLimits";
import { requireAdmin, requireAuth } from "../middleware/auth";

const router = Router();
const ALLOWED_PLANS = new Set(["Pet Pal", "Guardian", "The Pack", "Guardian Free"]);
const ALLOWED_POST_STATUSES = new Set(["draft", "published"]);

router.use(requireAuth, requireAdmin);

router.get("/users", async (_req, res, next) => {
  try {
    const result = await query(
      `select u.id, u.email, u.status, u.last_active, p.plan
       from users u
       left join profiles p on p.id = u.id
       order by u.created_at desc`,
    );
    return res.json(result.rows);
  } catch (error) {
    return next(error);
  }
});

router.get("/metrics", async (_req, res, next) => {
  try {
    const totalUsers = await query("select count(*)::int as count from users");
    const weeklyChats = await query(
      "select count(*)::int as count from chat_messages where timestamp >= now() - interval '7 days'",
    );
    const dietPlans = await query("select count(*)::int as count from diet_plans");
    const newSignups = await query(
      "select count(*)::int as count from users where created_at >= now() - interval '7 days'",
    );
    return res.json({
      total_users: totalUsers.rows[0]?.count ?? 0,
      weekly_chats: weeklyChats.rows[0]?.count ?? 0,
      diet_plans: dietPlans.rows[0]?.count ?? 0,
      new_signups: newSignups.rows[0]?.count ?? 0,
    });
  } catch (error) {
    return next(error);
  }
});

router.get("/activity", async (_req, res, next) => {
  try {
    const result = await query(
      `select day::date as date,
              coalesce(count(cm.id), 0)::int as total_chats,
              coalesce(count(distinct cs.profile_id), 0)::int as active_users
       from generate_series(current_date - interval '6 days', current_date, interval '1 day') day
       left join chat_messages cm on date_trunc('day', cm.timestamp) = day
       left join chat_sessions cs on cs.id = cm.session_id
       group by day
       order by day`,
    );
    return res.json(result.rows);
  } catch (error) {
    return next(error);
  }
});

router.post("/actions", async (req, res, next) => {
  try {
    const { type, email, userId, plan } = req.body ?? {};
    if (!type) return res.status(400).json({ error: "type is required" });

    if (type === "send_reset") {
      if (!email) return res.status(400).json({ error: "email is required" });
      const user = await query("select id from users where lower(email) = lower($1)", [email]);
      if (!user.rows.length) return res.status(404).json({ error: "user not found" });
      const token = randomUUID();
      await query(
        `insert into password_resets (id, user_id, token, expires_at)
         values ($1, $2, $3, now() + interval '2 hours')`,
        [randomUUID(), user.rows[0].id, token],
      );
      return res.json({ ok: true, delivery: "manual", expires_in_hours: 2, token });
    }

    if (type === "ban_user") {
      if (!userId || !isValidUuid(String(userId))) {
        return res.status(400).json({ error: "Valid userId is required" });
      }
      if (userId === req.user!.id) {
        return res.status(400).json({ error: "Admins cannot ban their own account" });
      }
      await query("update users set status = 'banned' where id = $1", [userId]);
      await query("delete from sessions where user_id = $1", [userId]);
      return res.json({ ok: true });
    }

    if (type === "delete_user") {
      if (!userId || !isValidUuid(String(userId))) {
        return res.status(400).json({ error: "Valid userId is required" });
      }
      if (userId === req.user!.id) {
        return res.status(400).json({ error: "Admins cannot delete their own account" });
      }
      await query("delete from users where id = $1", [userId]);
      return res.json({ ok: true });
    }

    if (type === "set_plan") {
      if (!userId || !isValidUuid(String(userId)) || !plan) {
        return res.status(400).json({ error: "Valid userId and plan are required" });
      }
      if (!ALLOWED_PLANS.has(String(plan))) {
        return res.status(400).json({ error: "Unsupported plan name" });
      }
      await query(
        `update profiles set plan = $2, updated_at = now() where id = $1`,
        [userId, String(plan)],
      );
      return res.json({ ok: true, plan: String(plan) });
    }

    return res.status(400).json({ error: "Unknown action type" });
  } catch (error) {
    return next(error);
  }
});

router.post("/posts", async (req, res, next) => {
  try {
    const { title, excerpt, content, status, author_id } = req.body ?? {};
    if (!title || !content) {
      return res.status(400).json({ error: "title and content are required" });
    }
    const normalizedStatus = status ? String(status) : "draft";
    if (!ALLOWED_POST_STATUSES.has(normalizedStatus)) {
      return res.status(400).json({ error: "Invalid post status" });
    }
    const slug = String(title)
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "");
    const result = await query(
      `insert into posts (slug, title, excerpt, content, status, author_id)
       values ($1, $2, $3, $4, $5, $6)
       returning id, slug, title, excerpt, content, status, author_id, updated_at`,
      [slug, title, excerpt ?? null, content, normalizedStatus, author_id ?? req.user!.id],
    );
    return res.status(201).json(result.rows[0]);
  } catch (error) {
    return next(error);
  }
});

export default router;
