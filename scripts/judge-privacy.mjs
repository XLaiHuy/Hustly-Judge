import assert from "node:assert/strict";
const base = process.env.BASE_URL || "http://127.0.0.1:3246";
if (new URL(base).hostname !== "127.0.0.1" || process.env.JUDGE_TEST !== "1")
  throw Error("Disposable local server required");
const headers = { "content-type": "application/json" };
async function api(path, data) {
  const r = await fetch(base + "/api/" + path, {
    method: data ? "POST" : "GET",
    headers,
    body: JSON.stringify(data),
  });
  assert.equal(r.status, 200, path);
  if (path === "auth/demo")
    headers.cookie = r.headers.get("set-cookie").split(";")[0];
  return r.json();
}
await api("auth/demo", { role: "organizer" });
const competitionId = "qa-privacy";
const current = (await api("judge/rounds?competitionId=" + competitionId))
  .round;
const { round } = await api("judge/rounds", {
  competitionId,
  roundId: current?.id,
  preset: "Hackathon",
});
const roundId = round.id;
for (const n of [1, 2, 2, 3, 4, 5, 6]) {
  await api("judge/submissions", {
    roundId,
    teamName: "Independent " + n,
    title: "Example",
    text: "XYZ",
  });
  const heat = await api("judge/heatmap?roundId=" + roundId);
  assert.ok(heat.stats.every((x) => x.affectedCount >= 5));
  assert.equal(heat.locked, n < 5);
  const run = await api("judge/stress-test", {
    roundId,
    draftText: "XYZ",
    poolCount: 99,
  });
  assert.equal(run.similarity.locked, true);
  assert.equal(run.similarity.percent, undefined);
  assert.ok(!JSON.stringify(run).includes("Independent"));
}
const a = await api("judge/heatmap", { roundId });
assert.match(a.round, /^judge-draft/);
const published = await api("judge/heatmap", {
  roundId,
  publishId: a.id,
  audienceScope: "approved_teams",
});
assert.equal(published.recipientCount, 0);
const page = await (await fetch(base + "/competition/qa-privacy/pool")).text();
assert.ok(!page.includes(a.id));
console.log("Distinct teams, private drafts and audience isolation OK");
