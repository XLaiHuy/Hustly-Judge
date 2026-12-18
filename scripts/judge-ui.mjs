import { chromium } from "playwright";
import assert from "node:assert/strict";
import { mkdir } from "node:fs/promises";
const baseURL = process.env.BASE_URL || "http://127.0.0.1:3246";
if (new URL(baseURL).hostname !== "127.0.0.1" || process.env.JUDGE_TEST !== "1")
  throw Error("Use disposable local server");
const browser = await chromium.launch({
  channel: process.env.CHROME_CHANNEL || "chrome",
});
try {
  const page = await browser.newPage({
    baseURL,
    viewport: { width: 1366, height: 900 },
  });
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.setDefaultTimeout(12000);
  await mkdir("output/playwright", { recursive: true });
  await page.goto("/auth/login?callbackUrl=/organizer/judge-desk");
  await page.getByRole("button", { name: "Judge demo" }).click();
  await page.locator(".queue button").first().waitFor();
  assert.ok(await page.getByLabel("Category", { exact: true }).isDisabled());
  const api = async (path, data, method = "POST") => {
    const res = await page.request.fetch("/api/" + path, { method, data });
    assert.ok(res.ok(), path + " " + res.status());
    return res.json();
  };
  await api("auth/demo", { role: "organizer" });
  const save = async (name) => {
    assert.equal(await page.locator("header.platform-header").count(), 1);
    assert.equal(await page.locator(".judge .header").count(), 0);
    assert.ok(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    );
    await page.screenshot({
      path: "output/playwright/" + name + ".png",
      fullPage: true,
    });
  };
  const toggle = async () => {
    const lang = await page.locator("html").getAttribute("lang");
    await page.getByLabel("EN/VI", { exact: true }).click();
    await page
      .locator('html[lang="' + (lang === "en" ? "vi" : "en") + '"]')
      .waitFor();
  };
  const button = (name) => page.getByRole("button", { name, exact: true });
  await api("settings", { lang: "EN", theme: "Dark" }, "PATCH");
  for (const url of [
    "/",
    "/projects",
    "/your-activities",
    "/competition/demo-1/pool?tab=rounds",
    "/organizer/competitions/demo-1",
    "/organizer/judge-desk?competitionId=demo-1",
  ]) {
    await page.goto(url);
    await page.locator("html.dark").waitFor();
    assert.equal(await page.locator("header.platform-header").count(), 1);
    assert.equal(
      await page
        .locator("body")
        .evaluate(
          (b) => getComputedStyle(b).backgroundAttachment.split(",")[0],
        ),
      "fixed",
    );
    await toggle();
    await page
      .locator(".platform-header nav")
      .getByText("Bàn chấm thi")
      .waitFor();
    if (url.includes("pool")) {
      await page.locator(".composer").waitFor();
      await save("review-vi");
      await button("Thư viện bài làm").click();
      await page.locator(".libitem").first().waitFor();
      await save("library-vi");
    }
    if (url.includes("judge-desk")) {
      await page
        .locator(".queue button")
        .filter({ hasText: "Team Nova" })
        .click();
      await page.locator(".criterion-title").first().click();
      await save("desk-vi");
      await button("Trợ lý giám khảo").click();
      await button("Gợi ý 3 câu hỏi vấn đáp").click();
      await page.locator("dialog .mode-tag").waitFor();
      await page.keyboard.press("Escape");
      await button("Thang điểm, Đề bài & Lưu ý").click();
      await button("Đề bài").click();
      assert.ok(
        (await page.locator("dialog textarea").inputValue()).includes(
          "Google Drive",
        ),
      );
      await page.keyboard.press("Escape");
      await button("Lỗi hay gặp cả giải").click();
      await button("Soạn thông báo").waitFor();
      await page.keyboard.press("Escape");
    }
    await toggle();
    console.log(url, "shared header, background and VI/EN OK");
  }
  await api("settings", { theme: "Light" }, "PATCH");
  await page.goto("/competition/demo-1/pool?tab=rounds");
  await page.locator("html.light .composer").waitFor();
  await save("review-light");
  await api("settings", { theme: "Dark" }, "PATCH");
  await page.context().clearCookies();
  await page.goto("/auth/login");
  await button("Team Echo demo").click();
  await page.waitForURL("**/pool?tab=rounds#consent");
  await button("Approve publication").waitFor();
  await save("consent-preview");
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
