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

  await api("mcp", { jsonrpc: "2.0", method: "tools/list", id: 1 }, 401);
  await api("auth/demo", { role: "judge" });
  const { target } = await import("../src/features/judge-engine/probeGuard.ts");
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
    await assert.rejects(target(url));
  console.log("SSRF direct, IPv6, metadata, protocols OK");
  const draftText = "Chatbot PDF tự đọc Google Drive cá nhân";
  const stress = await rpc("tools/call", "stress_test_draft", { draftText });
  assert.equal(stress.mode, "manual");

  assert.equal(stress.questions.length, 5);
  assert.ok(
    stress.criteriaBreakdown.some((x) =>
      x.fatalFlaws.some((f) => f.includes("Drive")),
    ),
  );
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
    assert.ok(
      smallPool ? result.similarity.count === 3 : result.similarity.count >= 12,
    );
    assert.ok(!JSON.stringify(result).includes("Team Nova"));
    console.log("SSE", events.length, result.similarity);
  }
  await api("auth/demo", { role: "organizer" });
  const roundId = "hack-2026";
  const { round } = await api("judge/rounds?desk&id=" + roundId);

  const login = (role) => api("auth/demo", { role });
  const real = round.competitionRoundId;
  const names = [
    "Case Competition",
    "Pitch / Startup",
    "Research / Paper",
    "Debate / MUN",
    "Thiết kế / Sáng tạo",
    "Hackathon",
  ];
  for (const preset of names) {
    const start = performance.now();
    const data = await api("judge/rounds", { roundId, preset });
    const ms = performance.now() - start;
    assert.equal(data.round.categoryType, preset);
    assert.equal(
      data.round.allowedInputs.includes("github_repo"),
      preset === "Hackathon",
    );
    console.log(preset, Math.round(ms), "ms");
    assert.ok(ms < 200);
  }
  const film = (await api("judge/rounds?competitionId=qa-film")).round;
  const custom = await api("judge/rounds", {
    competitionId: "qa-film",
    roundId: film?.id,
    preset: "Thiết kế / Sáng tạo",
    generate: true,
  });
  const filmId = custom.round.id;
  assert.equal(custom.round.personasJson.length, 3);
  assert.equal(custom.round.quickPicksJson.length, 6);
  const qp = "judge/quick-pick/" + custom.round.quickPickToken;
  const quickPicks = [
    { label: "Kiểm tra nguồn nhạc", selected: true },
    { label: "Ẩn", selected: false },
  ];
  await api(qp, { quickPicks }, 200, "PATCH");
  assert.deepEqual(
    (await api("judge/rounds?id=" + filmId)).round.quickPicksJson,
    quickPicks.slice(0, 1),
  );
  const doc = new JSZip();
  doc.file(
    "word/document.xml",
    '<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:body><w:p><w:r><w:t>Scene A</w:t><w:br w:type="page"/><w:t>Scene B</w:t></w:r></w:p></w:body></w:document>',
  );
  const upload = await page.request.post("/api/judge/submissions", {
    multipart: {
      roundId: filmId,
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
  const movie = (await api("judge/submissions?roundId=" + filmId))
    .submissions[0];
  assert.equal(movie.chunks[1].pageNumber, 2);
  assert.equal(movie.review.decision, "pending");
  assert.equal((await api("judge/heatmap?roundId=" + filmId)).locked, true);

  const teams = "competitions/demo-1/teams",
    manage = "competitions/demo-1/manage";
  const entryName = "QA-" + crypto.randomUUID().slice(0, 8);
  const creds = {
    email: entryName + "@example.org",
    password: crypto.randomUUID(),
  };
  const student = () => api("auth/login", creds);
  await api("auth/signup", { ...creds, name: entryName, role: "STUDENT" });
  const team = await api(teams, {
    action: "apply",
    name: entryName,
    slogan: "Synthetic entry",
  });
  const submit = {
    action: "submit",
    roundId: real,
    notes:
      "Insight from a survey. Unique demo solution. Evidence from 20 samples. Six week plan.",
  };
  await api(teams, submit, 403);
  await api("judge/submissions?roundId=" + roundId, undefined, 403);
  const pool = "/competition/demo-1/pool?tab=rounds";
  const btn = (name) => page.getByRole("button", { name, exact: true });
  const snap = async (name) => {
    assert.equal(await page.locator("header.platform-header").count(), 1);
    assert.ok(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    );
    await page.screenshot({ path: path + name + ".png", fullPage: true });
  };
  await page.goto(pool);
  await page.locator(".composer").waitFor();
  assert.ok(await btn("Official submission").isDisabled());
  await snap("welcome");
  await page.getByLabel("EN/VI", { exact: true }).click();
  await btn("Nộp bài chính thức").waitFor();
  await page.getByLabel("EN/VI", { exact: true }).click();
  await btn("Official submission").waitFor();
  await page.setViewportSize({ width: 390, height: 844 });
  await snap("preflight-mobile");
  await page.setViewportSize({ width: 1440, height: 1000 });
  await api("judge/stress-test", { draftText: "Pending team", roundId });
  await login("organizer");
  await api(manage, { action: "review", teamId: team.id, value: "Approved" });
  await student();
  await page.reload();
  await page.locator(".composer textarea").fill(submit.notes);
  const png = await page.locator(".composer").screenshot();
  await page.locator(".composer input[type=file]").setInputFiles([
    { name: "slide.png", mimeType: "image/png", buffer: png },
    {
      name: "demo.txt",
      mimeType: "text/plain",
      buffer: Buffer.from("Insight. Evidence from 20 synthetic samples."),
    },
  ]);
  await btn("Add links").click();
  await page.getByLabel("Demo URL").fill("https://playwright.dev/");
  const response = page.waitForResponse((r) =>
    r.url().includes("/judge/stress-test"),
  );
  await btn("Send").click();
  const transcript = await (await response).text();
  const report = JSON.parse(
    transcript.trim().split("\n\n").at(-1).split("\ndata: ")[1],
  );
  assert.equal(report.questions.length, 5);
  assert.equal(report.vision.length, 1);
  assert.ok(report.criteriaBreakdown.every((x) => x.ruleCitation));
  assert.equal(report.criteriaBreakdown.length, round.rubricJson.length);
  assert.ok(report.probe.interactiveCount >= 2);
  await snap("preflight");
  await btn("Transfer draft and links to official submission →").click();
  assert.equal(
    await page.locator("dialog textarea").inputValue(),
    submit.notes,
  );
  assert.equal(
    await page.locator("dialog input[type=url]").first().inputValue(),
    "https://playwright.dev/",
  );
  assert.ok(!(await page.locator("dialog input[type=checkbox]").isChecked()));
  const saved = page.waitForResponse(
    (r) => r.url().endsWith("/teams") && r.request().method() === "POST",
    { timeout: 45000 },
  );
  await btn("Confirm submission").click();
  const first = await saved;
  assert.ok(first.ok());
  assert.ok(first.request().postDataJSON().file.startsWith("data:text/plain"));
  await page.getByText(/Version history.*v1/).waitFor();
  await page.waitForLoadState("domcontentloaded");
  const second = await api(teams, submit);
  assert.equal(second.versionNumber, 2);
  assert.ok(!second.syncPending);
  console.log("Pending, approved, draft with image and demo, v1/v2 OK");
  await login("judge");
  const desk = "/organizer/judge-desk?competitionId=demo-1&roundId=" + roundId;
  await page.goto(desk);
  const mine = page.locator(".queue button").filter({ hasText: entryName });
  await mine.click();
  assert.equal(await mine.count(), 1);
  assert.ok(await page.getByLabel("Category", { exact: true }).isDisabled());
  await page.locator(".criterion-title").first().click();
  await page.locator(".scale").first().getByText("5").click();
  await page.locator(".jgrid textarea").fill("QA review");
  const judged = page.waitForResponse((r) => r.url().endsWith("/evaluate"));
  await btn("Save scores").click();
  const grade = await (await judged).json();
  assert.equal(grade.gradedByUserId, "demo-judge");
  const submissionId = grade.submissionId;
  assert.equal(
    (
      await page.request.get(
        "/api/judge/attachment?submissionId=" + submissionId,
      )
    ).status(),
    200,
  );
  const evaluation = {
    submissionId,
    decision: "selected_top_n",
    scores: [5, 5, 4, 4, 4],
    feedback: "QA",
  };
  await api("judge/evaluate", evaluation, 403, "PATCH");
  await api("judge/rounds", { roundId, topN: 1 }, 403);
  await api(
    "judge/showcase",
    { roundId, showcasePublished: false },
    403,
    "PATCH",
  );
  await student();
  await api(teams, submit, 409);
  await api("judge/attachment?submissionId=" + submissionId, undefined, 403);
  const member = await browser.newContext({
    baseURL: base,
    storageState: await page.context().storageState(),
  });
  async function notificationCount() {
    const res = await member.request.get("/api/notifications");
    assert.equal(res.status(), 200);
    return (await res.json()).length;
  }
  await login("organizer");
  const nominate = (showcaseBadge, status = 200) =>
    api("judge/consent", { submissionId, showcaseBadge }, status);
  const changeBadge = (showcaseBadge, status = 200) =>
    api("judge/showcase", { submissionId, showcaseBadge }, status, "PATCH");
  const beforeNomination = await notificationCount();
  for (let i = 0; i < 2; i++) {
    assert.equal(
      (await nominate("highlight")).teamConsentStatus,
      "pending_team",
    );
    assert.equal(await notificationCount(), beforeNomination + 1);
  }
  for (const badge of ["top_n", "winner", "runner_up"]) {
    await nominate(badge, 409);
    await changeBadge(badge, 409);
  }
  await nominate("reference");
  await changeBadge("highlight");
  await changeBadge("reference");
  assert.equal(await notificationCount(), beforeNomination + 1);
  const evaluate = (decision) =>
    api("judge/evaluate", { ...evaluation, decision }, 200, "PATCH");
  const beforeGrade = await notificationCount();
  for (let i = 0; i < 2; i++) {
    await evaluate("selected_top_n");
    assert.equal(await notificationCount(), beforeGrade + 1);
  }
  await member.close();
  const retained = await evaluate("not_selected");
  assert.equal(retained.showcaseBadge, "reference");
  assert.equal(retained.optInShowcase, true);
  for (const decision of ["not_selected", "pending"]) {
    await evaluate("selected_top_n");
    await nominate("top_n");
    await changeBadge("winner");
    const cleared = await evaluate(decision);
    assert.equal(cleared.showcaseBadge, "none");
    assert.equal(cleared.optInShowcase, false);
    await nominate("runner_up", 409);
  }
  console.log("Badge eligibility, demotion and member notification counts OK");
  await page.goto(desk);
  await mine.click();
  const badgeSelect = page.getByLabel("Library badge", { exact: true });
  assert.deepEqual(
    await badgeSelect.evaluate((select) =>
      [...select.options].filter((o) => o.disabled).map((o) => o.value),
    ),
    ["top_n", "winner", "runner_up"],
  );
  await page.locator(".criterion-title").first().click();
  await page.getByPlaceholder("Review instruction").fill("Verify cost");
  const checked = page.waitForResponse((r) => r.url().endsWith("/recheck"));
  await btn("Recheck this criterion").click();
  assert.equal((await (await checked).json()).results[0].details.length, 1);
  await snap("judge-desk");
  const chosen = page.waitForResponse((r) => r.url().endsWith("/evaluate"));
  await btn("Select for Top 8").click();
  assert.equal((await (await chosen).json()).decision, "selected_top_n");
  await badgeSelect.locator('option[value="winner"]:enabled').waitFor({
    state: "attached",
  });
  await page.setViewportSize({ width: 390, height: 844 });
  await snap("judge-mobile");
  await page.setViewportSize({ width: 1440, height: 1000 });
  await api(manage, { action: "judge", score: 99, teamId: team.id }, 403);
  for (const audienceScope of ["approved_teams", "round_submitters"]) {
    const a = await api(manage, {
      action: "announce",
      targetRoundId: real,
      audienceScope,
      message: "QA " + entryName,
    });
    assert.ok(a.recipientCount >= 13);
    assert.equal(a.readers.length, 0);
    console.log(audienceScope, a.recipientCount);
  }
  await api(
    "judge/showcase",
    { roundId, showcasePublished: false },
    200,
    "PATCH",
  );
  assert.equal(
    (await api("judge/consent", { submissionId, showcaseBadge: "highlight" }))
      .teamConsentStatus,
    "pending_team",
  );
  await api("judge/consent", { submissionId, action: "approve" }, 403, "PATCH");
  await student();
  await api(teams, { action: "read" });
  await page.goto(pool + "#consent");
  const approved = page.waitForResponse((r) => r.url().endsWith("/consent"));
  await btn("Approve publication").click();
  assert.ok((await approved).ok());
  const publicItem = async () =>
    (
      await (
        await fetch(base + "/api/judge/showcase?competitionId=demo-1")
      ).json()
    ).items.find((x) => x.id === submissionId);
  const hidden = await publicItem();
  assert.ok(hidden.redacted && !hidden.summary && !hidden.screenshot);
  assert.ok(!("advancing" in hidden));
  await api("judge/showcase", { submissionId }, 403);
  await login("organizer");
  await page.goto("/organizer/competitions/demo-1#4");
  await page
    .getByText(/1\/\d+ read/)
    .first()
    .waitFor();
  await api(
    "judge/showcase",
    { roundId, showcasePublished: true },
    200,
    "PATCH",
  );
  const item = await publicItem();
  assert.equal(Object.keys(item.summary).length, 4);
  assert.ok(!("rawText" in item) && !("score" in item));
  await student();
  await page.goto("/competition/demo-1/pool#4");
  await page.locator(".libitem").filter({ hasText: entryName }).click();
  await page.locator("[name=progressNote]").fill("Synthetic pilot complete");
  const updated = page.waitForResponse(
    (r) => r.url().endsWith("/showcase") && r.request().method() === "PATCH",
  );
  await btn("Update project (after event)").click();
  assert.ok((await updated).ok());
  await btn("Promote to Hustly Projects").click();
  await page.getByText("Open project", { exact: false }).first().waitFor();
  const promoted = (await api("judge/showcase", { submissionId }))
    .promotedProjectId;
  assert.ok(promoted);
  await page.goto("/projects/" + promoted);
  await page
    .getByText(/Synthetic pilot complete/)
    .first()
    .waitFor();
  await api("judge/consent", { submissionId, action: "revoke" }, 200, "PATCH");
  assert.equal(await publicItem(), undefined);
  await login("organizer");
  await api("judge/sync", { action: "reopen", submissionId });
  await student();
  assert.equal(
    (await api(teams, { ...submit, teamOptInShowcase: true })).versionNumber,
    3,
  );
  await login("organizer");
  const newest = (
    await api("judge/submissions?roundId=" + roundId + "&search=" + entryName)
  ).submissions;
  assert.equal(newest.length, 1);
  assert.equal(newest[0].teamConsentStatus, "approved");
  await api("judge/consent", {
    submissionId: newest[0].id,
    showcaseBadge: "reference",
  });
  assert.equal(
    (
      await api("judge/showcase?badge=reference&competitionId=demo-1")
    ).items.find((x) => x.id === newest[0].id)?.advancing,
    false,
  );
  await api("judge/consent", {
    submissionId: newest[0].id,
    showcaseBadge: "none",
  });
  await api(manage, { action: "share", email: creds.email, role: "VIEWER" });
  await student();
  await api("judge/submissions?roundId=" + roundId);
  await api(
    "judge/evaluate",
    { ...evaluation, decision: "pending" },
    403,
    "PATCH",
  );
  await api(manage, { action: "announce", message: "Forbidden" }, 403);
  await login("organizer");
  await api(manage, { action: "share", email: creds.email, role: "ADMIN" });
  await student();
  await api("judge/rounds", { roundId, topN: 8 });
  await api("judge/recheck", { roundId: filmId, confirm: true }, 403);
  await login("organizer");
  const brief = await page.request.post("/api/judge/rounds", {
    multipart: {
      roundId: filmId,
      file: {
        name: "brief.txt",
        mimeType: "text/plain",
        buffer: Buffer.from("Kịch bản cần ghi nguồn.\nHình ảnh phải rõ ràng."),
      },
    },
  });
  assert.ok(brief.ok());
  assert.equal((await brief.json()).round.briefChunksJson.length, 2);
  const preview = await page.request.post("/api/judge/rounds", {
    multipart: {
      roundId: filmId,
      generate: "true",
      preview: "true",
      briefText: "Bản nháp chưa lưu",
    },
  });
  assert.ok(preview.ok());
  assert.equal((await preview.json()).round.briefText, "Bản nháp chưa lưu");
  const stored = await api("judge/rounds?desk=1&id=" + filmId);
  assert.equal(stored.round.briefChunksJson.length, 2);
  const rechecked = await api("judge/recheck", {
    roundId: filmId,
    confirm: true,
  });
  assert.ok(rechecked.results.every((x) => x.details.length === 3));
  assert.deepEqual(errors, []);
  console.log(
    "RBAC, lock, human grade, announcements, consent, lifecycle, promotion and reopen OK",
  );
  await page.goto("about:blank");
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
  assert.equal(evidence.chunks.length, 3);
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
} finally {
  await browser.close();
}
