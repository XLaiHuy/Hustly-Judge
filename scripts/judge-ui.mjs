import { chromium } from "playwright";
import assert from "node:assert/strict";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { pathToFileURL } from "node:url";

import postcss from "postcss";

// Compare source declarations before browser layout and cascade are applied.
async function checkScopedCss() {
  const html = await readFile("prototypes/ai-ui-preview.html", "utf8");
  const source = postcss.parse(html.split("<style>")[1].split("</style>")[0]);
  const scoped = postcss.parse(
    await readFile("src/features/judge-engine/components/judge.css", "utf8"),
  );
  const rules = [];
  scoped.walkRules((rule) => {
    if (rule.parent.name === "keyframes") return;
    for (const selector of rule.selectors) {
      assert.match(selector, /^\.judge(?:\s|$)/);
      rules.push({ selector, rule });
    }
  });
  // Fontsource names the variable version "Inter Variable", Google Fonts uses "Inter".
  const normalize = (value) =>
    value.replace('"Inter Variable"', '"Inter"').replace(/\s+/g, " ");
  let count = 0;
  source.walkRules((sourceRule) => {
    if (sourceRule.parent.name === "keyframes") return;
    for (const original of sourceRule.selectors) {
      const expected = ["body", ":root"].includes(original)
        ? ".judge"
        : ".judge " + original;
      const declarations = sourceRule.nodes.filter((n) => n.type === "decl");
      assert.ok(
        rules.some(
          ({ selector, rule }) =>
            selector === expected &&
            sourceRule.parent.params === rule.parent.params &&
            declarations.every((d) =>
              rule.nodes.some(
                (n) =>
                  n.prop === d.prop &&
                  n.important === d.important &&
                  normalize(n.value) === normalize(d.value),
              ),
            ),
        ),
        "Missing prototype styles for " + expected,
      );
      count++;
    }
  });
  console.log("Scoped prototype selectors", count);
}
await checkScopedCss();

const baseURL = process.env.BASE_URL || "http://127.0.0.1:3246";
if (new URL(baseURL).hostname !== "127.0.0.1")
  throw Error("Use a local demo server");
const out = "output/playwright/judge-repo/";
await mkdir(out, { recursive: true });
const browser = await chromium.launch({
  channel: process.env.CHROME_CHANNEL || "chrome",
  // Rasterize the entire gradient on CPU for reproducible full-frame captures.
  args: ["--disable-gpu", "--disable-partial-raster"],
});
const viewport = { width: 1440, height: 900 };
const capture = { viewport, reducedMotion: "reduce" };
try {
  const p = await browser.newPage({ ...capture, baseURL });
  const errors = [];
  p.on("pageerror", (err) => errors.push(err.message));
  p.setDefaultTimeout(10000);
  const snap = async (page, name) => {
    await page.evaluate(() => document.fonts.ready);
    // Wait for the view transition and the backdrop blur to finish painting.
    await page.waitForTimeout(650);
    await page.screenshot({
      path: out + name + ".png",
      animations: "disabled",
    });
    assert.ok(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
      name + " overflow",
    );
  };
  const hidden = async () => {
    assert.equal(
      await p
        .locator('a[href*="/feature-demo"],a[href="/api/feature/health"]')
        .count(),
      0,
    );
    assert.doesNotMatch(
      await p.locator("body").innerText(),
      /Check API health|Kiểm tra trạng thái API|Tính năng thử nghiệm|Explore feature demo|Feature demo|Extension slots|Vị trí tích hợp tiện ích|feature-slot/i,
    );
  };
  const login = async (role) =>
    assert.ok(
      (await p.request.post("/api/auth/demo", { data: { role } })).ok(),
    );
  const button = (name) => p.getByRole("button", { name, exact: true });
  const pool = "/competition/demo-1/pool?tab=rounds";
  const desk = "/organizer/judge-desk";
  const go = async (path) => assert.ok((await p.goto(path)).ok(), path);
  const css = async (selector, prop) =>
    p
      .locator(selector)
      .first()
      .evaluate((el, key) => getComputedStyle(el)[key], prop);
  const check = async (selector, prop, val) =>
    assert.equal(await css(selector, prop), val, selector + " " + prop);
  const bounds = async (selector) => p.locator(selector).first().boundingBox();
  // Check the actual glyph provider as well as the CSS family declaration.
  const cdp = await p.context().newCDPSession(p);
  await cdp.send("DOM.enable");
  await cdp.send("CSS.enable");
  const typography = {};
  async function verifyFont(selector, family = "Inter Variable") {
    const style = await p
      .locator(selector)
      .first()
      .evaluate(async (el) => {
        await document.fonts.ready;
        const s = getComputedStyle(el);
        return {
          font: s.fontFamily,
          weight: s.fontWeight,
          size: s.fontSize,
          lineHeight: s.lineHeight,
          spacing: s.letterSpacing,
        };
      });
    assert.equal(
      style.font.split(",")[0].replaceAll('"', ""),
      family,
      selector,
    );
    const { root } = await cdp.send("DOM.getDocument");
    const { nodeId } = await cdp.send("DOM.querySelector", {
      nodeId: root.nodeId,
      selector,
    });
    const { fonts } = await cdp.send("CSS.getPlatformFontsForNode", { nodeId });
    assert.ok(
      fonts.some(
        (f) =>
          f.isCustomFont &&
          f.glyphCount > 0 &&
          f.familyName.startsWith(family.split(" ")[0]),
      ),
      JSON.stringify({ selector, fonts }),
    );
    typography[selector] = { ...style, fonts };
  }
  async function verifyOption2(panel) {
    const surface = await p
      .locator(".judge")
      .first()
      .evaluate((el) => {
        const s = getComputedStyle(el);
        return {
          background: s.backgroundColor,
          gradients: s.backgroundImage,
          accent: s.getPropertyValue("--brand").trim(),
          radii: ["sm", "md", "lg"].map((k) =>
            s.getPropertyValue("--r-" + k).trim(),
          ),
        };
      });
    assert.equal(surface.background, "rgb(19, 19, 23)");
    assert.equal(surface.accent, "#d48266");
    assert.deepEqual(surface.radii, ["8px", "10px", "14px"]);
    assert.equal(surface.gradients.match(/radial-gradient/g)?.length, 3);
    await check(".judge", "fontSize", "14px");
    await check(".judge", "lineHeight", "21px");
    await check(".judge", "fontVariantNumeric", "tabular-nums");
    await check(".judge h1", "fontWeight", "650");
    await check(".judge h1", "lineHeight", "26px");
    await check(".judge h1", "letterSpacing", "-0.5px");
    await check(panel, "backdropFilter", "blur(20px)");
    await check(panel, "borderRadius", "14px");
    typography[panel] = {
      ...surface,
      blur: await css(panel, "backdropFilter"),
    };
  }
  await go("/");
  await snap(p, "home");
  await verifyFont(".platform-header nav a");
  await verifyFont("footer a");
  await hidden();
  await p.locator("footer").scrollIntoViewIfNeeded();
  await snap(p, "footer");
  await go("/?c=demo-1");
  await p.locator("dialog[open]").first().waitFor();
  await hidden();
  await go("/c/demo-1");
  const link = p.getByRole("link", { name: "Soi bài trước khi nộp →" });
  assert.equal(await link.getAttribute("href"), pool);
  await snap(p, "detail");
  await hidden();
  await link.click();
  await p.waitForURL(baseURL + pool);
  await p.locator(".stu-right").waitFor();
  await snap(p, "student");
  await verifyOption2(".stu-split");
  for (const selector of [
    ".judge .brand span",
    "#stuPageHeading",
    ".stu-left strong",
    "#stuCheckBtn",
    ".rubric-crit-card strong",
  ])
    await verifyFont(selector);
  await hidden();
  assert.equal(await p.locator(".pool-tab.active").count(), 1);
  assert.equal(
    await p
      .locator(".pool-tab")
      .filter({ hasText: "Thư viện bài làm" })
      .count(),
    1,
  );
  console.log(
    "Student",
    await bounds(".stu-split"),
    await bounds(".stu-right"),
  );
  await check(".stu-split", "gridTemplateColumns", "380px 1010px");
  await check(".stu-right", "minHeight", "600px");
  await check("#stuCheckBtn", "backgroundColor", "rgb(212, 130, 102)");
  await check("#stuCheckBtn", "height", "36px");
  await check("#stuUrl", "borderTopWidth", "1px");
  await p.locator("#swapCaseBtn").click();
  await p.getByText("Case Marketing", { exact: true }).waitFor();
  await p.locator("#swapCaseBtn").click();
  await p.locator("#stuRepo").waitFor();
  await go("/competition/demo-1/pool?tab=judge-stress-test");
  await p.locator(".stu-split").waitFor();
  await go("/feature-demo");
  await p.waitForURL(baseURL + pool);
  await login("student");
  await go("/feature-demo?id=demo-2");
  await p.waitForURL(baseURL + "/competition/demo-2/pool?tab=rounds");
  await p.locator(".stu-split").waitFor();
  await go("/");
  await p.locator("button.avatar").click();
  assert.equal(await p.locator('a[href="' + desk + '"]').count(), 0);
  await login("organizer");
  await go("/organizer");
  assert.equal(
    await p.getByRole("link", { name: "Judge Desk →" }).getAttribute("href"),
    desk,
  );
  await p.locator("button.avatar").click();
  assert.equal(
    await p
      .getByRole("link", { name: "Bàn chấm thi (Judge Desk)" })
      .getAttribute("href"),
    desk,
  );
  await go("/organizer/competitions/demo-2");
  await p.getByRole("link", { name: "Chấm bài (Judge Desk)" }).click();
  await p.locator("#btcView h1").waitFor();
  assert.equal(await p.locator("#btcView h1").textContent(), "Case Marketing");
  await go("/feature-demo?id=demo-2");
  await p.waitForURL(baseURL + desk);
  await p.locator("#weightedTrack").waitFor();
  await snap(p, "desk");
  await verifyOption2(".desk-split");
  for (const selector of [
    ".judge .nav-link",
    "#btcView h1",
    "#docTitle",
    ".q-row strong",
    ".score-num",
    ".crit-card strong",
    "#approveBtn",
  ])
    await verifyFont(selector);
  await check(".score-num", "letterSpacing", "-0.64px");
  await check(".crit-card strong", "fontWeight", "650");
  await hidden();

  await check(".desk-split", "gridTemplateColumns", "288px 710px 392px");
  const approve = await bounds("#approveBtn");
  assert.ok(
    approve.y + approve.height <= viewport.height,
    "Decision below fold",
  );
  await check("#weightedTrack", "height", "6px");
  await check("#approveBtn", "backgroundColor", "rgb(243, 242, 240)");
  assert.equal(await p.locator(".weighted-seg").count(), 5);
  assert.equal(await p.locator(".seg-15 button").count(), 25);
  assert.equal(await p.locator("#totalScoreTxt").textContent(), "72");
  const ref = await browser.newPage(capture);
  // Use the same local font files in both pages, independently of CDN availability.
  const faces = [];
  for (const [dir, sheet] of [
    ["@fontsource-variable/inter", "index"],
    ["@fontsource/jetbrains-mono", "400"],
    ["@fontsource/jetbrains-mono", "500"],
  ]) {
    const css = await readFile(
      "node_modules/" + dir + "/" + sheet + ".css",
      "utf8",
    );
    faces.push(
      css
        .replaceAll("'Inter Variable'", "'Inter'")
        .replaceAll("./files/", "https://fonts.gstatic.com/" + dir + "/files/"),
    );
  }
  await ref.route("https://fonts.googleapis.com/**", (r) =>
    r.fulfill({ contentType: "text/css", body: faces.join("\n") }),
  );
  await ref.route("https://fonts.gstatic.com/**", (r) =>
    r.fulfill({
      path: "node_modules" + new URL(r.request().url()).pathname,
      headers: { "Access-Control-Allow-Origin": "*" },
    }),
  );
  await ref.goto(pathToFileURL("prototypes/ai-ui-preview.html").href);
  await snap(ref, "reference-desk");
  const measurements = [];
  async function compare(selectors) {
    for (const selector of selectors) {
      const get = (page) =>
        page
          .locator(selector)
          .first()
          .evaluate((el) => {
            const r = el.getBoundingClientRect(),
              s = getComputedStyle(el);
            return [r.x, r.y, r.width, r.height]
              .map((v) => Math.round(v * 100) / 100)
              .concat(
                s.backgroundColor,
                s.fontFamily.replace('"Inter Variable"', "Inter"),
                s.fontWeight,
                s.lineHeight,
                s.letterSpacing,
                s.fontSize,
                s.color,
                s.borderRadius,
              );
          });
      const [actual, expected] = await Promise.all([get(p), get(ref)]);
      const matches = JSON.stringify(actual) === JSON.stringify(expected);
      measurements.push({ selector, actual, expected, matches });
      if (!matches)
        console.log(
          "Difference",
          selector,
          actual.slice(0, 4),
          expected.slice(0, 4),
          actual.slice(4).filter((x, i) => x !== expected[4 + i]),
        );
    }
  }
  await compare([
    ".header",
    ".brand",
    "#openWorkbenchBtn",
    "#presetSelect",
    "#openRubricBtn",
    ".desk-split",
    ".rail-left",
    "#qSearch",
    ".q-row",
    ".canvas-center",
    "#docTitle",
    ".probe-bar",
    ".page-block",
    ".passage",
    ".rail-right",
    ".score-summary",
    ".weighted-track",
    ".crit-card",
    ".crit-card strong",
    ".seg-15",
    ".seg-15 button",
    "#fbInput",
    "#approveBtn",
  ]);
  const first = await p.locator(".q-row").count();
  await p.locator("#queueFilterPills button").nth(1).click();
  assert.ok((await p.locator(".q-row").count()) < first);
  await p.locator("#queueFilterPills button").first().click();
  await p.locator("#qSearch").fill("Nova");
  assert.equal(await p.locator(".q-row").count(), 1);
  await p.locator("#qSearch").fill("");
  await p
    .locator(".crit-card")
    .nth(1)
    .getByRole("button", { name: "5", exact: true })
    .click();
  await p.locator("#p1_2.cited").waitFor();
  assert.equal(await p.locator("#totalScoreTxt").textContent(), "76");
  assert.equal(
    await p
      .locator(".weighted-seg")
      .nth(1)
      .evaluate((el) => el.style.width),
    "20%",
  );
  await p.locator("#openWorkbenchBtn").click();
  await check(".drawer", "width", "450px");
  await snap(p, "drawer");
  await button("Mở rộng").click();
  await p.waitForFunction(
    () => document.querySelector(".drawer")?.offsetWidth === 720,
  );
  await button("/mcp").click();
  await p.locator("pre.json").waitFor();
  await verifyFont("pre.json", "JetBrains Mono");
  await writeFile(out + "typography.json", JSON.stringify(typography, null, 2));
  await p.keyboard.press("Escape");
  for (const id of ["openRubricBtn", "openHeatmapBtn", "addPdfBtn"]) {
    await p.locator("#" + id).click();
    await check(".modal", "width", "650px");
    if (id === "openRubricBtn") await snap(p, "rubric");
    await p.keyboard.press("Escape");
    await p.locator("dialog[open]").waitFor({ state: "detached" });
  }
  // Start both reference views from a fresh navigation, as with the app.
  await ref.reload();
  await ref.locator("#roleStuBtn").click();
  await snap(ref, "reference-student");
  await go(pool);
  await p.locator(".stu-split").waitFor();
  await p.evaluate(() => document.fonts.ready);
  await p.waitForTimeout(450);
  await compare([
    "#stuPageHeading",
    "#swapCaseBtn",
    ".pool-tabs",
    ".stu-split",
    ".stu-left",
    "#stuDraft",
    "#stuUrl",
    "#stuRepo",
    "#stuCheckBtn",
    ".stu-right",
    ".tier1-strip",
    ".mini-check",
    ".sub-tabs",
    ".rubric-panel",
    ".rubric-crit-card",
    ".copilot-compose",
    "#stuChatInput",
    ".copilot-compose .btn-brand",
  ]);
  await writeFile(
    out + "comparison.json",
    JSON.stringify(measurements, null, 2),
  );
  console.log(
    "Matched boxes and styles",
    measurements.filter((x) => x.matches).length,
    "/",
    measurements.length,
  );
  // In a separate page, match the prototype's input data without editing the DOM,
  // the reference, or the database. The live screenshots above use the full API.
  const fixture = await browser.newPage({
    baseURL,
    ...capture,
    storageState: await p.context().storageState(),
  });
  fixture.setDefaultTimeout(10000);
  const teams = await ref.evaluate(() =>
    submissions.map(({ id, flag }) => ({ id, flag })),
  );
  const librarySize = Number(await ref.locator("#libCountBadge").textContent());
  await fixture.route("**/api/judge/submissions?*", async (route) => {
    const url = new URL(route.request().url());
    if (url.searchParams.has("showcase")) {
      return route.fulfill({
        json: { items: Array.from({ length: librarySize }, () => ({})) },
      });
    }
    const response = await route.fetch();
    const data = await response.json();
    const flags = {
      borderline: "borderline_top_n",
      missing: "missing_evidence",
      similar: "similar_content",
    };
    data.submissions = teams.map(({ id, flag }) => ({
      ...data.submissions.find((entry) => entry.id === id),
      triageReasons: [flags[flag]],
    }));
    return route.fulfill({ response, json: data });
  });
  await fixture.goto(desk);
  await fixture.locator("#weightedTrack").waitFor();
  await snap(fixture, "fixture-desk");
  await fixture.goto(pool);
  await fixture.locator(".stu-right").waitFor();
  await fixture
    .locator("#libCountBadge")
    .filter({ hasText: String(librarySize) })
    .waitFor();
  await snap(fixture, "fixture-student");
  await fixture.close();
  // Compare all pixels including counts, with no masks or color tolerance.
  const pixels = {};
  for (const screen of ["desk", "student", "fixture-desk", "fixture-student"]) {
    const images = await Promise.all(
      [screen, "reference-" + screen.replace("fixture-", "")].map(
        async (name) =>
          (await readFile(out + name + ".png")).toString("base64"),
      ),
    );
    pixels[screen] = await p.evaluate(async (images) => {
      const [a, b] = await Promise.all(
        images.map(async (src) => {
          const img = new Image();
          img.src = "data:image/png;base64," + src;
          await img.decode();
          const canvas = new OffscreenCanvas(img.width, img.height);
          const context = canvas.getContext("2d");
          context.drawImage(img, 0, 0);
          return new Uint32Array(
            context.getImageData(0, 0, img.width, img.height).data.buffer,
          );
        }),
      );
      if (a.length !== b.length) throw Error("Mismatched viewport");
      let different = 0;
      for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) different++;
      return {
        different,
        total: a.length,
        percentEqual: 100 * (1 - different / a.length),
      };
    }, images);
  }
  console.log("Unmasked pixels", pixels);
  await writeFile(out + "pixels.json", JSON.stringify(pixels, null, 2));
  for (const screen of ["fixture-desk", "fixture-student"]) {
    assert.equal(pixels[screen].different, 0, screen + " pixel mismatch");
  }
  assert.deepEqual(
    measurements.filter((x) => !x.matches),
    [],
  );
  const health = await (await p.request.get("/api/feature/health")).json();
  assert.ok(
    health.ok &&
      health.modules.includes("feature-slot") &&
      health.modules.includes("judge-engine"),
  );
  if (process.env.JUDGE_TEST === "1") {
    const stream = p.waitForResponse((r) =>
      r.url().endsWith("/api/judge/stress-test"),
    );
    await p.locator("#stuCheckBtn").click();
    const response = await stream;
    assert.match(response.headers()["content-type"], /text\/event-stream/);
    assert.match(await response.text(), /event: result/);
    await p.locator("#stuChatInput").fill("Cần thêm bằng chứng gì?");
    await button("Gửi").click();
    await p.locator(".hist-item.user").waitFor();
    await p.locator(".hist-item.user + .hist-item .muted").waitFor();
    await snap(p, "student-sse");
  }
  await p.setViewportSize({ width: 390, height: 844 });
  for (const path of [desk, pool]) {
    await go(path);
    await p.waitForSelector(path === desk ? "#weightedTrack" : "#stuCheckBtn");
    await snap(p, path === desk ? "desk-mobile" : "student-mobile");
  }
  assert.deepEqual(errors, []);
  console.log("Judge native UI OK");
} finally {
  await browser.close();
}
