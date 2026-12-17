import assert from "node:assert/strict";
import { chromium } from "playwright";
import JSZip from "jszip";
import { mkdir } from "node:fs/promises";
const base = process.env.BASE_URL || "http://127.0.0.1:3246";
if (new URL(base).hostname !== "127.0.0.1" || !process.env.JUDGE_TEST)
  throw Error("Use JUDGE_TEST=1 with a disposable loopback server");
const browser = await chromium.launch({
  channel: process.env.CHROME_CHANNEL || "chrome",
});
try {
  const page = await browser.newPage({
    viewport: { width: 1440, height: 1000 },
    baseURL: base,
  });
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.setDefaultTimeout(9000);
  const path = "output/playwright/";
  await mkdir(path, { recursive: true });
  async function api(
    route,
    data,
    status = 200,
    method = data ? "POST" : "GET",
  ) {
    const res = await page.request.fetch("/api/" + route, { data, method });
    assert.equal(
      res.status(),
      status,
      route +
        " " +
        (res.status() === status ? "" : (await res.text()).slice(0, 140)),
    );
    return res.json();
  }
  async function rpc(method, name, args) {
    const res = await api("mcp", {
      jsonrpc: "2.0",
      id: 0,
      method,
      params: name ? { name, arguments: args } : {},
    });
    assert.equal(res.id, 0);
    assert.equal(res.jsonrpc, "2.0");
    assert.ok(res.result && !res.result.isError, JSON.stringify(res.error));
    return res.result.structuredContent ?? res.result;
  }
  assert.ok((await api("feature/health")).modules.includes("judge-engine"));
  await api("judge/submissions", undefined, 401);
  assert.equal((await api("judge/rounds")).round.quickPickToken, undefined);
  assert.equal((await rpc("initialize")).serverInfo.name, "hustly-judge");
  assert.equal((await rpc("tools/list")).tools.length, 3);
  for (const url of [
    "http://127.0.0.1:3000",
    "http://169.254.169.254",
    "http://[::1]",
    "http://[::ffff:10.0.0.1]",
    "http://localhost",
    "file:///",
    "http://0.0.0.0",
    "http://10.0.0.1",
    "http://172.23.0.2",
    "http://192.168.1.1",
    "https://[fc00::1]",
  ])
    assert.equal(
      (await rpc("tools/call", "probe_web_prototype", { url })).status,
      "blocked_ssrf",
      url,
    );
  console.log("SSRF direct, IPv6, metadata, protocols OK");
  await page.setContent(
    ["Insight survey", "Prototype demo", "Budget plan"]
      .map((text) => '<p style="break-after:page">' + text + "</p>")
      .join(""),
  );
  const pdf = await page.pdf();
  const evidence = await rpc("tools/call", "extract_rubric_evidence", {
    textOrPdfBase64: pdf.toString("base64"),
    rubric: ["Insight", "Prototype", "Budget"],
  });
  assert.deepEqual(
    evidence.chunks.map((c) => [c.pageNumber, c.snippetText]),
    [
      [1, "Insight survey"],
      [2, "Prototype demo"],
      [3, "Budget plan"],
    ],
  );
  assert.deepEqual(
    evidence.chunksByCriterion.map((c) => c.chunkKey),
    ["p1_1", "p2_1", "p3_1"],
  );
  console.log("MCP PDF quotes and pages OK");
  const draftText = "Chatbot PDF tự đọc Google Drive cá nhân";
  const stress = await rpc("tools/call", "stress_test_draft", { draftText });
  assert.equal(stress.mode, "manual");
  assert.equal(stress.cliche, true);
  assert.match(stress.dataPolicy, /Rủi ro/);
  assert.equal(stress.questions.length, 3);
  for (const smallPool of [true, false]) {
    const r = await page.request.post("/api/judge/stress-test", {
      headers: { Accept: "text/event-stream" },
      data: { draftText, smallPool, poolCount: 99 },
    });
    assert.match(r.headers()["content-type"], /text\/event-stream/);
    const events = (await r.text()).trim().split("\n\n");
    assert.ok(events.some((x) => x.startsWith("event: chunk")));
    const result = JSON.parse(events.at(-1).split("\ndata: ")[1]);
    assert.equal(result.mode, "manual");
    assert.equal(result.similarity.locked, smallPool);
    assert.equal("percent" in result.similarity, !smallPool);
    assert.equal(result.similarity.count, smallPool ? 3 : 12);
    assert.ok(!JSON.stringify(result).includes("Team Nova"));
    console.log("SSE", events.length, result.similarity);
  }
  await api("auth/demo", { role: "organizer" });
  const roundId = "hack-2026";
  const { round } = await api("judge/rounds?desk&id=" + roundId);
  const caseRun = await api("judge/stress-test", {
    roundId: "case-2026",
    draftText: "Giảm giá TikTok Shop",
    poolCount: 120,
  });
  assert.ok(caseRun.similarity.locked && caseRun.cliche);
  assert.ok(!("percent" in caseRun.similarity));
  assert.match(caseRun.quickFixes[0].value, /ngân sách/);
  const clarified = await api("judge/stress-test", {
    draftText,
    question: "Nhóm bỏ chatbot và không đọc Drive cá nhân.",
  });
  assert.equal(clarified.cliche, false);
  assert.ok(!clarified.dataPolicy.startsWith("Rủi ro"));
  assert.equal(
    (await api("judge/probe", { url: "http://169.254.169.254" })).status,
    "blocked_ssrf",
  );
  const added = await api("judge/submissions", {
    roundId: "case-2026",
    teamName: "Team QA",
    title: "Memo",
    text: "Insight từ khảo sát 100 khách hàng. Ngân sách 10 triệu.",
    demoUrl: "http://127.0.0.1:3000",
  });
  assert.equal(added.submission.review.decision, "pending");
  assert.equal(added.mode, "manual");
  assert.ok(
    (
      await api(
        "judge/submissions?roundId=case-2026&search=QA&flag=broken_demo",
      )
    ).submissions.some((s) => s.id === added.submission.id),
  );
  assert.equal(
    (await api("judge/probe", { submissionId: added.submission.id })).status,
    "blocked_ssrf",
  );
  assert.equal(
    (
      await api("judge/stress-test", {
        draftText: "Insight",
        roundId: "case-2026",
      })
    ).similarity.count,
    0,
  );
  await api(
    "judge/evaluate",
    {
      submissionId: added.submission.id,
      scores: [6, 2, 1, 4],
      decision: "not_selected",
      feedback: "QA",
      optInShowcase: true,
    },
    400,
    "PATCH",
  );
  await api(
    "judge/evaluate",
    {
      submissionId: added.submission.id,
      scores: [5, 2, 1, 4],
      decision: "not_selected",
      feedback: "QA",
      optInShowcase: true,
    },
    200,
    "PATCH",
  );
  assert.equal(
    (await api("judge/submissions?showcase=1&competitionId=demo-2")).items
      .length,
    0,
  );
  assert.equal(
    (
      await api("judge/stress-test", {
        draftText: "Insight",
        roundId: "case-2026",
      })
    ).similarity.count,
    1,
  );
  console.log("Case, defense, probe, review range and opt-in eligibility OK");
  const rubric = [
    { name: "Kịch bản", weight: 40 },
    { name: "Bối cảnh", weight: 30 },
    { name: "Âm thanh", weight: 30 },
  ];
  await api("judge/rounds", { roundId, rubric: rubric.slice(1) }, 400);
  const custom = await api("judge/rounds", {
    roundId: "film-2026",
    preset: "Custom",
    rubric,
    generate: true,
  });
  assert.equal(custom.round.personasJson.length, 3);
  assert.equal(custom.round.quickPicksJson.length, 6);
  const qp = "judge/quick-pick/" + custom.round.quickPickToken;
  const quickPicks = [
    { label: "Kiểm tra nguồn nhạc", selected: true },
    { label: "Ẩn", selected: false },
  ];
  await api(qp, { quickPicks }, 200, "PATCH");
  assert.deepEqual(
    (await api("judge/rounds?id=film-2026")).round.quickPicksJson,
    quickPicks.slice(0, 1),
  );
  const doc = new JSZip();
  doc.file(
    "word/document.xml",
    '<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:body><w:p><w:r><w:t>Scene A</w:t><w:br w:type="page"/><w:t>Scene B</w:t></w:r></w:p></w:body></w:document>',
  );
  const upload = await page.request.post("/api/judge/submissions", {
    multipart: {
      roundId: "film-2026",
      teamName: "Team Movie",
      title: "Film",
      file: {
        name: "sample.docx",
        mimeType:
          "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
        buffer: await doc.generateAsync({ type: "nodebuffer" }),
      },
    },
  });
  assert.equal(upload.status(), 200);
  const movie = (await api("judge/submissions?roundId=film-2026"))
    .submissions[0];
  assert.equal(movie.chunks[1].pageNumber, 2);
  assert.equal(movie.review.decision, "pending");
  assert.equal((await api("judge/heatmap?roundId=film-2026")).locked, true);
  assert.equal((await api("judge/heatmap?roundId=" + roundId)).locked, false);
  assert.ok(
    (await api("judge/heatmap", { roundId })).round.startsWith("judge-draft/"),
  );
  console.log("Round, quick picks, DOCX, heatmap and draft OK");
  const button = (name) => page.getByRole("button", { name, exact: true });
  await page.goto("/organizer/judge-desk");
  await page.locator(".q-row").filter({ hasText: "Team Nova" }).click();
  await page.screenshot({ path: path + "judge-desk.png", fullPage: true });
  await button("Insight · 20%").click();
  assert.equal(await page.locator(".passage.cited").getAttribute("id"), "p1_2");
  await page
    .locator(".seg-15")
    .first()
    .getByRole("button", { name: "1", exact: true })
    .click();
  await page.locator("#fbInput").fill("Nhận xét QA");
  await page.locator(".rail-right input[type=checkbox]").check();
  await button("Chọn vào Top N").click();
  await page.getByText(/Đã lưu đánh giá/).waitFor();
  assert.ok(
    (await api("judge/submissions?showcase=1&competitionId=demo-1")).items.some(
      (x) => x.teamName === "Team Nova",
    ),
  );
  await button("Nhật ký quét & MCP").click();
  await button("/mcp").click();
  await page.getByText("POST /api/mcp").waitFor();
  await button("/feedback").click();
  await button("Nhảy tới dẫn chứng").waitFor({ timeout: 35000 });
  await button("Điền vào ô nhận xét").click();
  assert.match(await page.locator("#fbInput").inputValue(), /Dẫn chứng/);
  await button("Thang điểm & Lưu ý").click();
  await button("Sửa").first().click();
  await page.getByLabel("Sửa lưu ý").fill("Lưu ý mới");
  await button("Lưu").click();
  await page.getByText("Lưu ý mới").waitFor();
  await page.keyboard.press("Escape");
  await page.setViewportSize({ width: 390, height: 844 });
  await page.screenshot({ path: path + "judge-mobile.png", fullPage: true });
  assert.ok(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  );
  await api("auth/demo", { role: "student" });
  await api("judge/submissions", undefined, 403);
  await page.setViewportSize({ width: 1440, height: 1000 });
  await page.goto("/competition/demo-1/pool?tab=judge-stress-test");
  await button("Soi bài trước giờ nộp").click();
  await page.getByText("Áp dụng vào hồ sơ").waitFor();
  await page.screenshot({ path: path + "preflight.png", fullPage: true });
  await button("Áp dụng vào hồ sơ").click();
  assert.match(await page.locator("#stuDraft").inputValue(), /opt-in/);
  await page
    .getByText(/Thủ công · Chưa phát hiện yêu cầu đọc Drive cá nhân/)
    .waitFor();
  await page.setViewportSize({ width: 390, height: 844 });
  await page.screenshot({
    path: path + "preflight-mobile.png",
    fullPage: true,
  });
  assert.ok(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  );
  await page
    .locator(".pool-tab")
    .filter({ hasText: "Thư viện bài làm" })
    .click();
  await page.locator(".lib-card").filter({ hasText: "Team Nova" }).waitFor();
  await api("auth/demo", { role: "organizer" });
  await api(
    "judge/evaluate",
    {
      submissionId: "sub_01",
      scores: [4, 4, 2, 4, 4],
      decision: "pending",
      feedback: "QA",
      optInShowcase: false,
    },
    200,
    "PATCH",
  );
  assert.ok(
    !(
      await api("judge/submissions?showcase=1&competitionId=demo-1")
    ).items.some((x) => x.teamName === "Team Nova"),
  );
  assert.equal(round.categoryType, "Hackathon");
  assert.deepEqual(errors, []);
  console.log(
    "Judge Desk, MCP drawer, approval, Pre-Flight, library and mobile OK",
  );
} finally {
  await browser.close();
}
