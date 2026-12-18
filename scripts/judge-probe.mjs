import assert from "node:assert/strict";
const base = process.env.BASE_URL || "http://127.0.0.1:3246";
if (new URL(base).hostname !== "127.0.0.1") throw Error("Loopback required");
const login = await fetch(base + "/api/auth/demo", {
  method: "POST",
  headers: { "content-type": "application/json" },
  body: JSON.stringify({ role: "student" }),
});
const cookie = login.headers.get("set-cookie").split(";")[0];
const urls = [
  "https://example.com/",
  "https://playwright.dev/",
  "https://example.com/not-found",
];
const results = [];
for (const url of urls) {
  const response = await fetch(base + "/api/mcp", {
    method: "POST",
    headers: { cookie, "content-type": "application/json" },
    body: JSON.stringify({
      jsonrpc: "2.0",
      id: 42,
      method: "tools/call",
      params: { name: "probe_web_prototype", arguments: { url } },
    }),
  });
  const data = (await response.json()).result.structuredContent;
  const {
    status,
    httpStatus,
    interactiveCount,
    isStaticShell,
    screenshotDataUrl,
  } = data;
  console.log(
    url,
    status,
    httpStatus,
    interactiveCount,
    isStaticShell,
    screenshotDataUrl.length,
  );
  results.push(data);
}
for (const result of results.slice(0, 3))
  assert.ok(result.screenshotDataUrl.startsWith("data:image/png;base64,iVBOR"));
assert.equal(results[0].isStaticShell, true);
assert.ok(results[1].interactiveCount >= 2);
assert.equal(results[2].httpStatus, 404);
console.log("Public Chromium probes OK");
