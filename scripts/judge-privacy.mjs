import assert from "node:assert/strict";
const base = process.env.BASE_URL || "http://127.0.0.1:3246";
if (new URL(base).hostname !== "127.0.0.1" || !process.env.JUDGE_TEST)
  throw Error("Use JUDGE_TEST=1 with a disposable loopback server");
const headers = { "content-type": "application/json" };
async function api(path, data, method = "POST") {
  const r = await fetch(base + "/api/" + path, {
    method,
    headers,
    body: JSON.stringify(data),
  });
  assert.equal(r.status, 200, path);
  if (path === "auth/demo")
    headers.cookie = r.headers.get("set-cookie").split(";")[0];
  return r.json();
}
await api("auth/demo", { role: "organizer" });
const { round } = await api("judge/rounds", {
  competitionId: "demo-3",
  name: "Anonymous threshold QA",
  preset: "Hackathon",
});
const draftText = "Khảo sát câu lạc bộ về bài nộp PDF và mentor";
const roundId = round.id;
for (const n of [1, 2, 2, 3, 4, 5, 6]) {
  const { submission } = await api("judge/submissions", {
    roundId,
    teamName: "Test " + n,
    title: "Threshold sample",
    text: draftText,
  });
  await api(
    "judge/evaluate",
    {
      submissionId: submission.id,
      decision: "pending",
      feedback: "QA",
      scores: [3, 3, 3, 3, 3],
      optInShowcase: true,
    },
    "PATCH",
  );
  const { similarity } = await api("judge/stress-test", {
    roundId,
    draftText,
    poolCount: 200,
  });
  assert.equal(similarity.count, n);
  assert.equal(similarity.locked, n < 5);
  assert.equal(similarity.percent, n < 5 ? undefined : 100);
  const heat = await api("judge/heatmap?roundId=" + roundId, undefined, "GET");
  assert.equal(heat.locked, n < 5);
  console.log(
    "Distinct teams",
    n,
    "locked",
    similarity.locked,
    "heatmap",
    heat.stats.length,
  );
}
const a = await api("judge/heatmap", { roundId });
const page = async () =>
  await (await fetch(base + "/competition/demo-3/pool")).text();
assert.ok(!(await page()).includes(a.id));
await api("judge/heatmap", { roundId, publishId: a.id });
assert.ok((await page()).includes(a.id));
console.log("Private draft and explicit publication OK");
