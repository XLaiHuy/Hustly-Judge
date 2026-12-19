import { chromium } from "playwright";
import { spawn } from "node:child_process";
import assert from "node:assert/strict";
if (
  new URL(process.env.DATABASE_URL || "postgresql://localhost").pathname !==
  "/platform_test"
)
  throw Error("Use a dedicated platform_test PostgreSQL database");
const url = "http://127.0.0.1:3229";
const server = spawn(
  process.execPath,
  ["node_modules/next/dist/bin/next", "start", "-H", "127.0.0.1", "-p", "3229"],
  { stdio: "inherit", windowsHide: true },
);
let browser;
try {
  browser = await chromium.launch({ channel: "chrome" });
  const page = await browser.newPage({ baseURL: url });
  page.setDefaultTimeout(6500);
  page.on("pageerror", (e) => console.log(e.message));
  page.on("response", (r) => {
    if (r.url().includes("/api/"))
      console.log(r.request().method(), r.url().split(url)[1], r.status());
  });
  const click = (name) =>
    page.getByRole("button", { name, exact: true }).first().click();
  const field = (label, v) => page.getByLabel(label).first().fill(v);
  const go = async (path) => {
    let r = (await page.goto(path)) ?? (await page.reload());
    console.log(path, r.status());
    assert.ok(r.ok());
    await page.waitForLoadState("networkidle");
  };
  const see = async (text) =>
    page.getByText(text, { exact: false }).first().waitFor();
  const email = "qa" + Date.now() + "@example.org",
    password = crypto.randomUUID();
  for (let i = 0; i < 50; i++) {
    if (await fetch(url + "/api/health").catch(() => null)) break;
    await new Promise((r) => setTimeout(r, 300));
  }
  await go("/auth/signup");
  await field("Full name", "Sample User");
  await field("Email", email);
  await field("Password", password);
  await click("Sign up");
  await click("Avatar menu");
  await click("Log out");
  await see("Login");
  await go("/auth/login");
  await field("Email", email);
  await field("Password", password);
  await click("Login");
  await page.waitForURL(url + "/");
  await page.reload();
  await click("Avatar menu");
  await page.getByRole("link", { name: "Profile", exact: true }).click();
  await see("Profile strength 8%");
  await click("Edit profile");
  await field("Bio", "Hello world");
  await click("Save profile");
  await see("Profile strength 17%");
  await page.reload();
  await see("Hello world");
  console.log(page.url(), "profile OK");
  await click("Avatar menu");
  await click("Settings");
  await page.getByLabel("Theme").selectOption("Light");
  await page.locator("html.light").waitFor();
  await click("Save settings");
  await page.waitForEvent("load");
  await page.locator("html.light").waitFor();
  console.log("Phase 1 OK");
  await go("/?c=demo-1");
  await page
    .getByRole("link", { name: "Register", exact: true })
    .first()
    .click();
  await page.waitForURL("**/competition/demo-1/apply");
  const team = "Orbit " + Date.now();
  await field("Team name", team);
  await field("Team slogan", "One planet");
  await click("Next");
  await click("Submit application");
  await see(team);
  await go("/competition/demo-1/pool");
  await see(team);
  await click("Discussion");
  await field("New topic", team + " topic");
  await click("Post topic");
  await page
    .getByRole("heading", { name: team + " topic", exact: true })
    .waitFor();
  await click("Rounds & submit");
  assert.ok(
    await page
      .getByRole("button", { name: "Official submission" })
      .isDisabled(),
  );
  console.log("Pending registration is blocked");
  const org = await browser.newPage({ baseURL: url });
  org.setDefaultTimeout(8000);
  const api = async (ctx, path, data, method = "POST", expected = 200) => {
    const res = await ctx.request.fetch(url + "/api/" + path, { method, data });
    console.log(method, path, res.status());
    assert.equal(
      res.status(),
      expected,
      await res.text().then((x) => x.slice(0, 100)),
    );
    return res.json();
  };
  await api(org, "auth/demo", { role: "organizer" });
  const date = (n) =>
    new Date(Date.now() + n * 86400000).toISOString().slice(0, 16);
  const event = {
    title: "Test " + team,
    host: "Sample Lab",
    description: "Learning",
    type: "Hackathon",
    category: "Technology & Engineering",
    sub: "AI",
    start: date(1),
    end: date(8),
    appStart: date(-1),
    deadline: date(3),
    hostType: "University",
    location: "Online",
    format: "Online",
    audience: "Everyone",
    template: "Team competition",
  };
  const draft = await api(org, "competitions", event);
  await org.goto("/create-competition?draft=" + draft.id);
  await org.reload();
  assert.equal(
    await org.getByLabel("Title*", { exact: true }).first().inputValue(),
    event.title,
  );
  const published = await api(
    org,
    "competitions",
    { ...event, id: draft.id, action: "publish" },
    "PATCH",
  );
  await org.goto("/c/" + published.id + "?edit=true");
  await org.waitForLoadState("networkidle");
  await org.getByLabel("Heading font").selectOption("Sora");
  await org.getByLabel("Background effect").selectOption("Grid");
  await org.getByLabel("Theme color").fill("#acf123");
  await org.getByText("Save theme").click();
  await org.waitForURL("**/c/" + published.id);
  const guest = await browser.newPage({ baseURL: url });
  await guest.goto("/c/" + published.id);
  await guest.locator(".fx3").waitFor({ timeout: 5000 });
  assert.ok(
    (await guest.locator(".event").getAttribute("style")).includes("Sora"),
  );
  assert.ok(
    (await guest.locator(".event").getAttribute("style")).includes("#acf123"),
  );
  await org.goto("/organizer");
  await org.getByText(event.title, { exact: false }).first().waitFor();
  await org.goto("/organizer/competitions/demo-1");
  const manage = "competitions/demo-1/manage";
  const action = async (data) => api(org, manage, data);
  await org.getByText("Applicants & Teams").click();
  const entry = org.locator("section").filter({ hasText: team }).first();
  await Promise.all([
    org.waitForEvent("load"),
    entry.getByText("Approve", { exact: true }).click(),
  ]);
  await org.getByRole("button", { name: /^Approved ·/ }).click();
  await entry.getByText(team + " · Approved", { exact: true }).waitFor();
  await page.reload();
  await checkReviewHistory(page);
  await click("Official submission");
  await field("Summary", team + " revision");
  await field("Public slides / Drive", "https://example.org/work");
  const submitted = page.waitForResponse(
    (r) => r.url().endsWith("/teams") && r.request().method() === "POST",
  );
  await click("Confirm submission");
  assert.ok((await submitted).ok());
  await org.reload();
  await org.getByText("Submissions & Judging").click();
  await entry.getByText("Open on Judge Desk").waitFor();
  const reviewed = (
    await api(
      org,
      "judge/submissions?roundId=hack-2026&search=" + encodeURIComponent(team),
      undefined,
      "GET",
    )
  ).submissions.find((x) => x.teamName === team);
  await api(
    org,
    "judge/evaluate",
    {
      submissionId: reviewed.id,
      scores: [5, 4, 5, 4, 5],
      decision: "selected_top_n",
      feedback: "Excellent",
    },
    "PATCH",
  );
  await org.reload();
  await org.getByText("Advancing Teams").click();
  await entry.getByText("Score 93", { exact: false }).waitFor();
  await action({ action: "announce", message: team + " notice" });
  await org.getByText("Prizes & Certificates").click();
  await entry.getByLabel("Award").selectOption("Finalist");
  await entry.getByText("Issue certificate").click();
  await entry.getByText(team + " · Finalist").waitFor();
  await go("/competition/demo-1/pool#1");
  await page.getByRole("button", { name: /Version history/ }).click();
  await see("Score 93");
  await see("Advancing");
  await page.keyboard.press("Escape");
  await click("Announcements");
  await see(team + " notice");
  await click("Notifications");
  await see("Orbit AI Challenge 2026 · Finalist");
  await click("Avatar menu");
  await page.getByRole("link", { name: "Profile", exact: true }).click();
  await see("Certificate · Finalist");
  console.log("Phase 3 OK");
  const projectTitle = "Lab " + team;
  const project = await api(org, "projects", {
    title: projectTitle,
    type: "Product",
    description: "Demo project",
    duration: "1-2 weeks",
    privacy: "Public",
    recruiting: "Open now",
    roles: ["Engineer", "Designer"].map((title) => ({
      title,
      skills: "React",
      description: "Build it",
      needed: 1,
    })),
  });
  await go("/projects");
  await field("Search projects", projectTitle);
  await page
    .locator(".project-card")
    .getByText(projectTitle, { exact: true })
    .click();
  await field("Message", "Ready to build");
  await click("Apply for role");
  await see("PENDING");
  await org.goto("/projects/" + project.id);
  await org.waitForLoadState("networkidle");
  await org.getByRole("button", { name: "Accept", exact: true }).click();
  await org.getByText("ACCEPTED", { exact: false }).waitFor();
  await org.goto("/your-activities");
  await org.getByRole("button", { name: "Projects", exact: true }).click();
  await org.getByText(projectTitle, { exact: false }).first().waitFor();
  await go("/your-activities");
  await click("Projects");
  await see(projectTitle + " · Active");
  await page.locator("a.panel").filter({ hasText: "ACCEPTED" }).waitFor();
  await click("Avatar menu");
  await page.getByRole("link", { name: "Profile", exact: true }).click();
  await see(projectTitle);
  console.log("Phase 4 OK");
  guest.setDefaultTimeout(6500);
  await api(guest, "competitions", {}, "POST", 401);
  await api(page, "competitions", {}, "POST", 403);
  await api(page, "users/demo-organizer", { name: "Invalid" }, "PATCH", 403);
  await api(
    page,
    "competitions/demo-1/teams",
    { action: "apply", name: team, slogan: "Duplicate" },
    "POST",
    409,
  );
  await api(
    page,
    "competitions/demo-1/manage",
    { action: "announce", message: "Denied" },
    "POST",
    403,
  );
  const txt = await org.request.post(url + "/api/competitions/autofill", {
    multipart: {
      file: {
        name: "demo.txt",
        mimeType: "text/plain",
        buffer: Buffer.from("Demo text\n2027-01-01\nRound 1\nteam@example.org"),
      },
    },
  });
  assert.equal(txt.status(), 200);
  assert.equal((await txt.json()).values.title, "Demo text");
  console.log("autofill TXT OK");
  const notes = page.getByRole("button", { name: "Notifications" });
  await notes.click();
  await Promise.all([
    page.waitForEvent("load"),
    page.locator(".popover .notice").first().click(),
  ]);
  await page.waitForLoadState("networkidle");
  await go("/welcome");
  await see("Where students");
  await go("/");
  await page.getByLabel("Sort", { exact: true }).selectOption("Newest");
  await page.getByLabel("Has Prize").check();
  await page.getByLabel("Has Prize").uncheck();
  const items = await api(guest, "competitions", undefined, "GET");
  assert.ok(!items.some((x) => x.status === "DRAFT"));
  await page
    .getByRole("button", { name: "Show more (4)", exact: true })
    .click();
  for (const category of new Set(items.map((c) => c.category))) {
    const count = await page
      .locator(".filters label")
      .filter({ has: page.getByTitle(category, { exact: true }) })
      .locator("small")
      .first()
      .textContent();
    assert.equal(
      Number(count),
      items.filter((c) => c.category === category).length,
    );
  }
  await guest.goto("/feature-demo");
  await guest.waitForURL("**/competition/demo-1/pool?tab=rounds");
  await guest.locator(".preflight .composer").waitFor();
  for (const route of [
    "/",
    "/?c=demo-1",
    "/c/demo-1",
    "/competition/demo-1/pool",
  ]) {
    await guest.goto(route);
    assert.equal(
      await guest
        .locator('a[href^="/feature-demo"], a[href="/api/feature/health"]')
        .count(),
      0,
    );
  }
  await guest.goto("/c/demo-1");
  await guest.getByRole("link", { name: "Review your draft →" }).click();
  await guest.waitForURL("**/competition/demo-1/pool?tab=rounds");
  await guest.locator(".preflight .composer").waitFor();
  const health = await api(guest, "feature/health", undefined, "GET");
  assert.ok(health.ok && health.modules.includes("feature-slot"));
  await guest.goto("/c/demo-1");
  await guest.getByRole("link", { name: "Register", exact: true }).click();
  await guest.waitForURL("**/auth/login?callbackUrl=/competition/demo-1/apply");
  await guest
    .getByRole("button", { name: "Quick Demo Login: Student" })
    .click();
  await guest.waitForURL("**/competition/demo-1/apply");
  const external = await api(org, "competitions", {
    ...event,
    action: "publish",
    mode: "External link",
    external: "https://example.org/register",
  });
  await guest.goto("/c/" + external.id);
  assert.equal(
    await guest
      .locator('a[href="https://example.org/register"]')
      .getAttribute("target"),
    "_blank",
  );
  await guest.setViewportSize({ width: 390, height: 844 });
  for (const path of [
    "/",
    "/welcome",
    "/projects",
    "/c/demo-1",
    "/competition/demo-1/pool",
  ]) {
    await guest.goto(path);
    await guest.waitForLoadState("networkidle");
    console.log(
      "mobile",
      path,
      await guest.locator("body").boundingBox(),
      await guest.evaluate(() => document.documentElement.scrollWidth),
    );
  }
  console.log("Phase 5 OK");
  const actionPath = "competitions/" + published.id + "/teams";
  const second = await api(page, actionPath, {
    action: "create",
    name: team,
    spots: 1,
    looking: ["React"],
  });
  await api(guest, actionPath, {
    action: "match",
    university: "Orbit",
    domain: "CS",
    specialization: "Mobile",
    skills: ["React"],
    looking: ["AI"],
  });
  await api(guest, actionPath, { action: "join", id: second.id });
  await api(page, actionPath, { action: "Accept", id: "demo-student" });
  await api(page, actionPath, {
    action: "apply",
    name: team,
    slogan: "New team",
  });
  await api(
    guest,
    actionPath,
    { action: "apply", name: team, slogan: "Duplicate" },
    "POST",
    409,
  );
  const topic = await api(guest, actionPath, {
    action: "topic",
    body: "Test discussion",
    category: "Tips",
  });
  await api(page, actionPath, { action: "vote", id: topic.id });
  await api(page, actionPath, {
    action: "reply",
    id: topic.id,
    body: "Helpful",
  });
  const manageNew = "competitions/" + published.id + "/manage";
  await api(org, manageNew, { action: "share", role: "VIEWER", email });
  await api(
    page,
    manageNew,
    { action: "announce", message: "Unauthorized" },
    "POST",
    403,
  );
  await api(org, "judge/sync", { action: "reopen", submissionId: reviewed.id });
  const sample = await api(page, "competitions/demo-1", undefined, "GET");
  await api(page, "competitions/demo-1/teams", {
    action: "submit",
    roundId: sample.rounds[0].id,
    file:
      "data:application/pdf;base64," +
      (await org.pdf({ pageRanges: "1" })).toString("base64"),
    notes: "PDF revision",
  });
  await org.goto("/organizer/competitions/demo-1");
  await org.getByText("Applicants & Teams").click();
  const csv = org.waitForEvent("download");
  await org.getByText("Export CSV").click();
  assert.equal((await csv).suggestedFilename(), "applicants.csv");
  await org.goto("/create-competition");
  await org.waitForLoadState("networkidle");
  await org.getByLabel("Title*", { exact: true }).fill("Draft " + team);
  await org.getByText("Save draft").click();
  await org.waitForURL("**/create-competition?draft=*");
  await org.reload();
  assert.equal(
    await org.getByLabel("Title*", { exact: true }).inputValue(),
    "Draft " + team,
  );
  await org.goto("/projects?create=1");
  await org.waitForLoadState("networkidle");
  await org.getByLabel("Title*", { exact: true }).fill("Browser project");
  await org.getByLabel("Description*", { exact: true }).fill("Sample");
  await org
    .getByLabel("Project type*", { exact: false })
    .last()
    .selectOption("Product");
  await org
    .getByLabel("Duration*", { exact: false })
    .last()
    .selectOption("1-2 weeks");
  await org.getByRole("button", { name: "Next", exact: true }).click();
  await org.getByLabel("Role title").fill("Developer");
  await org.getByLabel("Required skills").fill("React");
  await org
    .getByLabel("Description", { exact: true })
    .fill("Build a prototype");
  await org
    .getByRole("button", { name: "Create Project", exact: true })
    .last()
    .click();
  await org.waitForURL("**/projects/*");
  console.log("Additional workflows OK");
  await (await import("./questions.mjs")).questions(org, page);
} finally {
  await browser?.close();
  server.kill();
}

async function checkReviewHistory(page) {
  const path = "/api/judge/stress-test";
  const input = page.locator(".preflight .composer textarea");
  const previous = page.locator(".run-history button");
  const button = (name) =>
    page.getByRole("button", { name, exact: true }).first();
  const history = async () => {
    const response = await page.request.get(path + "?roundId=hack-2026");
    assert.equal(response.status(), 200);
    return (await response.json()).runs;
  };
  async function submit(text) {
    await input.fill(text);
    const [response] = await Promise.all([
      page.waitForResponse(
        (r) => r.url().endsWith(path) && r.request().method() === "POST",
        { timeout: 60000 },
      ),
      button("Send").click(),
    ]);
    assert.equal(response.status(), 200);
    await response.finished();
    await page.locator(".run-history .selected").waitFor();
  }
  const a = "Trial A: 14 of 21 students scheduled a study session.";
  const b = "Trial B: 12 volunteers verified accessible routes on campus.";
  const c = "Trial C: We collected 68 books for reuse in the library.";
  const answer = "14 students confirmed their session in our September survey.";
  const question = "Which evidence would help explain the remaining 7 cases?";
  await input.waitFor();
  assert.equal((await history()).length, 0);
  await submit(a);
  await button("Answer this").click();
  await page.locator(".defense textarea").fill(answer);
  await button("Send defense").click();
  await page
    .locator(".defense .team-answer")
    .filter({ hasText: answer })
    .waitFor({ timeout: 60000 });
  await submit(question);
  await page.getByText(question, { exact: true }).waitFor();
  await button("+ New review").click();
  await submit(b);
  await previous.nth(1).click();
  let reads = 0;
  const track = (r) => {
    if (r.method() === "GET" && new URL(r.url()).pathname === path) reads++;
  };
  page.on("request", track);
  await page.waitForTimeout(10000);
  page.off("request", track);
  assert.equal(reads, 0, "history must stay idle across clock ticks");
  assert.equal(await previous.nth(1).getAttribute("class"), "selected");
  await page
    .locator(".defense .team-answer")
    .filter({ hasText: answer })
    .waitFor();
  await page.getByText(question, { exact: true }).waitFor();
  await button("+ New review").click();
  await input.pressSequentially(c, { delay: 70 });
  assert.equal(await input.inputValue(), c);
  assert.equal(await page.locator(".run-history .selected").count(), 0);
  await button("Send").click();
  await page.locator(".run-history button").nth(3).waitFor({ timeout: 60000 });
  await page.reload();
  await previous.nth(3).waitFor();
  const runs = await history();
  assert.equal(new Set(runs.map((r) => r.id)).size, 3);
  assert.deepEqual(
    runs.map((r) => r.teamDraftText),
    [c, b, a],
  );
  assert.deepEqual(runs[0].chat, []);
  assert.deepEqual(runs[1].chat, []);
  assert.equal(runs[2].chat[0], question);
  assert.equal(runs[2].defenseReplies["1"].userReply, answer);
  console.log("Three independent reviews and 10 seconds idle OK");
}
