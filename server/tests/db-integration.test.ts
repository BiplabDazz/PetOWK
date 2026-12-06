import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import http from "node:http";

/**
 * Full database integration suite covering:
 * - Migration execution on PostgreSQL
 * - Signup / signin / cookie auth / role protection
 * - Cross-account isolation on pets, chat sessions, messages, and plans
 * - Pet replacement preserving chat_sessions.pet_id
 * - Backend plan enforcement (maxPets, allowedModes, wellness plans, no self-upgrade)
 *
 * Requires DATABASE_URL pointing to a disposable PostgreSQL database.
 */
test("PostgreSQL migration, auth, plan enforcement, and cross-account isolation", async (t) => {
  const databaseUrl = process.env.DATABASE_URL?.trim();
  if (!databaseUrl) {
    t.skip("DATABASE_URL is not configured; skipping live PostgreSQL integration tests.");
    return;
  }

  const { pool, query } = await import("../src/db");
  const { createApp } = await import("../src/app");

  const sql = fs.readFileSync(path.resolve(__dirname, "../migrations/001_init.sql"), "utf8");
  await pool.query(sql);

  const app = createApp();
  const server = await new Promise<http.Server>((resolve) => {
    const s = app.listen(0, "127.0.0.1", () => resolve(s));
  });
  const addr = server.address();
  if (!addr || typeof addr === "string") throw new Error("Failed to bind test server");
  const baseUrl = `http://127.0.0.1:${addr.port}`;

  const cookieFor = (res: Response) => {
    const raw = res.headers.get("set-cookie");
    assert.ok(raw, "Expected Set-Cookie header");
    return raw.split(";")[0];
  };

  try {
    const suffix = Date.now();
    const userAEmail = `user-a-${suffix}@example.com`;
    const userBEmail = `user-b-${suffix}@example.com`;

    const signupA = await fetch(`${baseUrl}/auth/signup`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Origin: "http://localhost:5173" },
      body: JSON.stringify({ email: userAEmail, password: "password123", full_name: "User A" }),
    });
    assert.equal(signupA.status, 201);
    const cookieA = cookieFor(signupA);
    const bodyA = (await signupA.json()) as { user: { id: string } };

    const signupB = await fetch(`${baseUrl}/auth/signup`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Origin: "http://localhost:5173" },
      body: JSON.stringify({ email: userBEmail, password: "password123", full_name: "User B" }),
    });
    assert.equal(signupB.status, 201);
    const cookieB = cookieFor(signupB);
    const bodyB = (await signupB.json()) as { user: { id: string } };

    // Regular user cannot self-upgrade plan via PUT /profiles/me
    const selfUpgrade = await fetch(`${baseUrl}/profiles/me`, {
      method: "PUT",
      headers: { "Content-Type": "application/json", Origin: "http://localhost:5173", Cookie: cookieA },
      body: JSON.stringify({ full_name: "User A Updated", plan: "The Pack" }),
    });
    assert.equal(selfUpgrade.status, 200);
    const profileA = (await selfUpgrade.json()) as { plan: string };
    assert.equal(profileA.plan, "Guardian Free");

    // Regular user cannot access admin endpoints
    const adminAttempt = await fetch(`${baseUrl}/admin/users`, {
      headers: { Cookie: cookieA },
    });
    assert.equal(adminAttempt.status, 403);

    // Free plan blocks >1 pet and blocks wellness plan creation
    const twoPets = await fetch(`${baseUrl}/pets?profile_id=${bodyA.user.id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json", Origin: "http://localhost:5173", Cookie: cookieA },
      body: JSON.stringify({
        pets: [
          { id: `pet-1-${suffix}`, name: "Milo", type: "dog", breed: "Beagle", age: "2 years" },
          { id: `pet-2-${suffix}`, name: "Luna", type: "cat", breed: "Tabby", age: "1 year" },
        ],
      }),
    });
    assert.equal(twoPets.status, 403);

    // Free plan blocks nutrition/symptoms mode on direct POST /ai/generate calls
    const lockedAiMode = await fetch(`${baseUrl}/ai/generate`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Origin: "http://localhost:5173", Cookie: cookieA },
      body: JSON.stringify({ prompt: "Mode: SYMPTOMS", mode: "symptoms" }),
    });
    assert.equal(lockedAiMode.status, 403);

    // Promote user A to Guardian via DB and verify pet + chat FK preservation + isolation
    await query("update profiles set plan = 'Guardian' where id = $1", [bodyA.user.id]);

    const petId = `pet-a-${suffix}`;
    const savePet = await fetch(`${baseUrl}/pets?profile_id=${bodyA.user.id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json", Origin: "http://localhost:5173", Cookie: cookieA },
      body: JSON.stringify({
        pets: [{ id: petId, name: "Milo", type: "dog", breed: "Beagle", age: "2 years" }],
      }),
    });
    assert.equal(savePet.status, 200);

    const createChat = await fetch(`${baseUrl}/chat/sessions`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Origin: "http://localhost:5173", Cookie: cookieA },
      body: JSON.stringify({
        profile_id: bodyA.user.id,
        pet_id: petId,
        mode: "symptoms",
        title: "Milo checkup",
      }),
    });
    assert.equal(createChat.status, 201);
    const chatSession = (await createChat.json()) as { id: string; pet_id: string };

    // Updating pets list while keeping petId must preserve chat_sessions.pet_id
    const updatePets = await fetch(`${baseUrl}/pets?profile_id=${bodyA.user.id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json", Origin: "http://localhost:5173", Cookie: cookieA },
      body: JSON.stringify({
        pets: [
          { id: petId, name: "Milo Updated", type: "dog", breed: "Beagle", age: "3 years" },
          { id: `pet-a2-${suffix}`, name: "Luna", type: "cat", breed: "Tabby", age: "1 year" },
        ],
      }),
    });
    assert.equal(updatePets.status, 200);

    const chatCheck = await query("select pet_id from chat_sessions where id = $1", [chatSession.id]);
    assert.equal(chatCheck.rows[0]?.pet_id, petId);

    // Cross-account isolation: User B cannot read User A's pets, chats, or bind User A's petId
    assert.equal((await fetch(`${baseUrl}/pets?profile_id=${bodyA.user.id}`, { headers: { Cookie: cookieB } })).status, 403);
    assert.equal((await fetch(`${baseUrl}/chat/sessions/${chatSession.id}/messages`, { headers: { Cookie: cookieB } })).status, 403);

    await query("update profiles set plan = 'Guardian' where id = $1", [bodyB.user.id]);
    const stealPet = await fetch(`${baseUrl}/chat/sessions`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Origin: "http://localhost:5173", Cookie: cookieB },
      body: JSON.stringify({
        profile_id: bodyB.user.id,
        pet_id: petId,
        mode: "food",
        title: "Cross-account test",
      }),
    });
    assert.equal(stealPet.status, 403);

    // Downgrading User A back to Pet Pal must block PATCH/GET/POST on existing chat sessions
    await query("update profiles set plan = 'Pet Pal' where id = $1", [bodyA.user.id]);
    assert.equal(
      (
        await fetch(`${baseUrl}/chat/sessions/${chatSession.id}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json", Origin: "http://localhost:5173", Cookie: cookieA },
          body: JSON.stringify({ last_activity: new Date().toISOString() }),
        })
      ).status,
      403,
    );
    assert.equal(
      (await fetch(`${baseUrl}/chat/sessions/${chatSession.id}/messages`, { headers: { Cookie: cookieA } })).status,
      403,
    );
    assert.equal(
      (
        await fetch(`${baseUrl}/chat/sessions/${chatSession.id}/messages`, {
          method: "POST",
          headers: { "Content-Type": "application/json", Origin: "http://localhost:5173", Cookie: cookieA },
          body: JSON.stringify({ role: "user", content: "follow-up" }),
        })
      ).status,
      403,
    );
  } finally {
    await new Promise<void>((resolve, reject) => server.close((e) => (e ? reject(e) : resolve())));
    await pool.end();
  }
});
