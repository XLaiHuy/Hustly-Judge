import assert from "node:assert/strict";
const base = process.env.BASE_URL || "http://127.0.0.1:3000";
async function check(path, body, status = 200) {
  const res = await fetch(
    base + path,
    body === undefined
      ? {}
      : {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(body),
        },
  );
  assert.equal(res.status, status, path);
  console.log(status, path);
  return path.startsWith("/api/") ? res.json() : res.text();
}
assert.equal((await check("/api/health")).database, true);
assert.equal((await check("/api/feature/health")).ok, true);
const items = await check("/api/competitions");
assert.ok(items.length >= 6);
const id = "demo-1";
assert.equal((await check("/api/competitions/" + id)).id, id);
for (const path of [
  "/",
  "/welcome",
  "/?c=" + id,
  "/projects",
  "/your-activities",
  "/create-competition",
  "/c/" + id,
  "/competition/" + id + "/pool",
  "/feature-demo",
  "/feature-demo?id=" + id,
])
  assert.ok((await check(path)).includes("<main"));
await check("/api/competitions/not-found", undefined, 404);
await check("/api/competitions", {}, 401);
const ai = await check("/api/ai/smoke", {});
console.log("AI", ai.mode);
if (ai.mode === "live") assert.equal(ai.data.ok, true);
else assert.equal(ai.mode, "manual");
await check("/api/competitions/" + id + "/teams");
await check("/api/projects");
