import assert from "node:assert/strict";
import { chromium } from "playwright";
import { guardedProxy } from "../src/features/judge-engine/probeGuard.ts";
import { createServer } from "node:http";
import { once } from "node:events";
// A local canary must never receive the second hop.
let hits = 0;
const canary = createServer((req, res) => {
  hits++;
  res.end("private");
});
canary.listen(0, "127.0.0.1");
await once(canary, "listening");
try {
  for (const protocol of ["http", "https"]) {
    const controller = new AbortController();
    const proxy = await guardedProxy(controller.signal);
    const browser = await chromium.launch({
      channel: process.env.CHROME_CHANNEL || "chrome",
      proxy: { server: proxy.server, bypass: "<-loopback>" },
    });
    try {
      const page = await browser.newPage();
      await page.route("https://redirect.test/", (route) =>
        route.fulfill({
          status: 302,
          headers: {
            Location:
              protocol + "://127.0.0.1:" + canary.address().port + "/private",
          },
        }),
      );
      await assert.rejects(
        page.goto("https://redirect.test/", { timeout: 5000 }),
      );
      assert.equal(proxy.blocked(), true);
      assert.equal(hits, 0);
      console.log(
        "302 to " + protocol + " loopback blocked, 0 canary requests",
      );
    } finally {
      await browser.close();
      controller.abort();
    }
  }
} finally {
  canary.close();
}
