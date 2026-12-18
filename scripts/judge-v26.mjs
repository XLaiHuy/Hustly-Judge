import assert from "node:assert/strict";
import { hasOpenGap } from "../src/features/judge-engine/feedback.ts";
assert(
  hasOpenGap(
    "31/37 hoàn thành. Tuy nhiên, đội chưa cung cấp bằng chứng về tải.",
  ),
);
assert(hasOpenGap("31/37 succeeded, but the sample size is insufficient."));
assert(!hasOpenGap("31/37 hoàn thành. Kết quả đối chứng đã giải đáp câu hỏi."));
const base = process.env.BASE_URL ?? "http://127.0.0.1:3217";
assert.equal(new URL(base).hostname, "127.0.0.1");
let cookie = "";
async function api(path, data, auth = true) {
  const response = await fetch(base + "/api/" + path, {
    headers: { cookie: auth ? cookie : "", "content-type": "application/json" },
    method: data ? "POST" : "GET",
    body: data && JSON.stringify(data),
  });
  assert.equal(response.status, 200, path);
  if (path === "auth/demo")
    cookie = response.headers.get("set-cookie").split(";")[0];
  return response.json();
}
for (const [i, count] of [3, 2, 2, 0, 0, 2].entries()) {
  const id = "demo-" + (i + 1);
  const { items } = await api("judge/showcase?competitionId=" + id);
  assert.equal(items.length, count, id + " showcase");
  for (const item of items) {
    if (i === 2) {
      assert(item.redacted);
      for (const k of [
        "summary",
        "repoUrl",
        "slideOrDriveUrl",
        "demoUrl",
        "screenshot",
      ])
        assert(!(k in item));
      continue;
    }
    assert(!item.redacted);
    assert(
      Object.values(item.summary).every(
        (v) => v.length >= 110 && v.split(/[.!?](?:\s|$)/).length >= 4,
      ),
      item.title,
    );
    if (!i) {
      assert.match(item.demoUrl, /^https?:\/\//);
      assert.match(item.repoUrl, /^https:\/\/github.com\//);
    }
    if (i === 1) assert.match(item.slideOrDriveUrl, /^https?:\/\//);
  }
}
await api("auth/demo", { role: "judge" });
for (const [i, count] of [12, 6, 5, 3, 5, 5].entries()) {
  const id = "demo-" + (i + 1);
  const { rounds } = await api("judge/rounds?competitionId=" + id);
  assert.equal(rounds.length, i === 0 ? 2 : 1);
  for (const r of rounds) {
    const { round, role } = await api("judge/rounds?desk&id=" + r.id);
    assert.equal(role, "JUDGE");
    assert(round.briefText && round.quickPicksJson.some((q) => q.selected));
    assert.equal(
      round.rubricJson.reduce((n, c) => n + c.weight, 0),
      100,
    );
  }
  const { submissions } = await api(
    "judge/submissions?roundId=" + rounds[0].id,
  );
  assert.equal(submissions.length, count, id);
  for (const s of submissions) {
    assert.equal(Object.keys(s.structuredDossierJson).length, 4);
    for (const v of Object.values(s.structuredDossierJson))
      assert(v.length >= 110 && v.split(/[.!?](?:\s|$)/).length >= 4, s.title);
    for (const d of s.review.aiCriteriaDetailsJson)
      assert(!d.ruleCitation.includes(d.suggestedFix));
  }
  if (i === 3)
    assert((await api("judge/heatmap?roundId=" + rounds[0].id)).locked);
}
await api("auth/demo", { role: "student" });
for (const question of [
  "",
  "[Câu hỏi phản biện #3]: Có bao nhiêu cảnh báo nhầm?\n[Phản biện của đội]: Trong 37 ca ngẫu nhiên có 2/37 cảnh báo nhầm.",
]) {
  const draftText =
    "Đội thử trợ lý nộp bài với 37 đội trong 2 tuần. Mỗi nhóm đo thời gian tìm liên kết.";
  const x = await api("judge/stress-test", {
    roundId: "research-2026",
    draftText,
    question,
  });
  assert(x.similarity.locked);
  assert.equal(x.questions.length, 5);
  assert(x.executiveSummary.conclusion);
  assert.equal(x.executiveSummary.highlights.length, 2);
  assert.equal(x.executiveSummary.risks.length, 2);
  if (question) {
    assert.equal(typeof x.defenseResolved, "boolean");
    assert.match(x.answer, /2\/37/);
  }
  for (const d of x.criteriaBreakdown) {
    assert(!d.ruleCitation.includes(d.suggestedFix));
    assert(d.weight > 0);
    if (d.score <= 3) assert(d.fatalFlaws.length > 0, "Explain low scores");
  }
}
console.log(
  "Six contests, rich submissions, redaction, privacy, executive and inline reviews OK",
);

const form = new FormData();
form.set("roundId", "hack-2026");
form.set(
  "draftText",
  "Trợ lý đăng ký lớp học được kiểm tra qua bộ dữ liệu mô phỏng.",
);
form.set(
  "question",
  "[Câu hỏi phản biện #5]: Khi 100 đội truy cập thì chi phí tăng bao nhiêu?\n[Phản biện của đội]: Đội thử 2/37 tài khoản với chi phí 500 đồng.",
);
const reply = await (
  await fetch(base + "/api/judge/stress-test", {
    method: "POST",
    headers: { cookie },
    body: form,
  })
).json();
assert.equal(
  typeof reply.defenseResolved,
  "boolean",
  "Multipart defense must be recognized",
);
assert.match(reply.answer, /2\/37/);
console.log("Multipart defense with CRLF OK");
