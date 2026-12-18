import assert from "node:assert/strict";
const base = process.env.BASE_URL || "http://127.0.0.1:3246";
if (new URL(base).hostname !== "127.0.0.1" || process.env.JUDGE_TEST !== "1")
  throw Error("Disposable local server required");
const headers = { "Content-Type": "application/json" };
const send = (path, data, extra = {}) =>
  fetch(base + "/api/" + path, {
    method: "POST",
    headers: { ...headers, ...extra },
    body: JSON.stringify(data),
  });
const rpc = (name, args, h) =>
  send(
    "mcp",
    {
      id: 7,
      jsonrpc: "2.0",
      method: name ? "tools/call" : "tools/list",
      params: { name, arguments: args },
    },
    h,
  );
assert.equal((await rpc()).status, 401);
assert.equal(
  (await rpc(null, null, { Authorization: "Bearer invalid" })).status,
  401,
);
if (process.env.MCP_API_KEY?.trim())
  assert.equal(
    (
      await rpc(null, null, {
        Authorization: "Bearer " + process.env.MCP_API_KEY,
      })
    ).status,
    200,
  );
const account = await send("auth/signup", {
  name: "Security QA",
  role: "STUDENT",
  email: crypto.randomUUID() + "@example.org",
  password: crypto.randomUUID(),
});
const h = { cookie: account.headers.get("set-cookie").split(";")[0] };
assert.equal((await rpc(null, null, h)).status, 200);
const probe = "probe_web_prototype",
  extract = "extract_rubric_evidence",
  url = "http://127.0.0.1/";
assert.equal((await rpc(probe, { url, roundId: "hack-2026" }, h)).status, 403);
for (let i = 0; i < 6; i++) {
  const r =
    i < 5
      ? await rpc(probe, { url }, h)
      : await rpc("stress_test_draft", { draftText: "QA", demoUrl: url }, h);
  assert.equal(r.status, 200);
  const data = (await r.json()).result.structuredContent;
  assert.equal((data.probe ?? data).status, "blocked_ssrf");
}
for (const [name, args, n] of [
  [probe, { url }, 0],
  [extract, { textOrPdfBase64: "Insight" }, 20],
]) {
  for (let i = 0; i < n; i++)
    assert.equal((await rpc(name, args, h)).status, 200);
  const r = await rpc(name, args, h);
  assert.equal(r.status, 429);
  assert.ok(Number(r.headers.get("retry-after")) > 0);
  console.log(name, "429, Retry-After", r.headers.get("retry-after"));
}
console.log("MCP auth, round access, SSRF and quotas OK");
