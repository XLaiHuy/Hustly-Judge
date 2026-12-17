import { chromium } from "playwright";
import JSZip from "jszip";
import assert from "node:assert/strict";
const browser = await chromium.launch({ channel: "chrome" });
try {
  const page = await browser.newPage({
    baseURL: "http://127.0.0.1:3217",
    viewport: { width: 1380, height: 890 },
    deviceScaleFactor: 0.65,
  });
  page.setDefaultTimeout(6000);
  for (const path of [
    "/welcome",
    "/",
    "/competition/demo-1/pool",
    "/auth/login",
  ]) {
    await page.goto(path);
    await page.waitForLoadState("networkidle");
    await page.screenshot({
      path:
        "../output/playwright/live-" +
        (path.split("/").pop() || "feed") +
        ".png",
      scale: "device",
    });
  }
  await page
    .getByRole("button", { name: "Quick Demo Login: Organizer" })
    .click();
  await page.waitForURL("http://127.0.0.1:3217/");
  await page.goto("/create-competition");
  await page.waitForLoadState("networkidle");
  await page.screenshot({
    path: "../output/playwright/live-wizard.png",
    scale: "device",
  });
  const doc = new JSZip();
  doc.file(
    "word/document.xml",
    '<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:body><w:p><w:r><w:t>Demo Orbit</w:t></w:r></w:p></w:body></w:document>',
  );
  await page.setContent("<h1>Demo Orbit</h1><p>Round 1</p>");
  for (const [name, buffer, mimeType] of [
    [
      "demo.docx",
      await doc.generateAsync({ type: "nodebuffer" }),
      "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    ],
    ["demo.pdf", await page.pdf(), "application/pdf"],
  ]) {
    const res = await page.request.post("/api/competitions/autofill", {
      multipart: { file: { name, buffer, mimeType } },
    });
    const body = await res.json();
    console.log(name, res.status(), body.mode, body.values?.title, body.error);
    assert.equal(body.values?.title, "Demo Orbit");
  }
} finally {
  await browser.close();
}
