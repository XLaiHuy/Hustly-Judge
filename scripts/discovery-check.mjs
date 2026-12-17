import { chromium } from "playwright";
import { spawn } from "node:child_process";
import assert from "node:assert/strict";
import { PrismaClient } from "@prisma/client";
if (
  new URL(process.env.DATABASE_URL || "postgresql://localhost").pathname !==
  "/discovery_qa"
)
  throw Error("Requires discovery_qa, a disposable test DB");
const db = new PrismaClient();
const baseURL = "http://127.0.0.1:3230";
const server = spawn(
  process.execPath,
  ["node_modules/next/dist/bin/next", "start", "-H", "127.0.0.1", "-p", "3230"],
  { stdio: "inherit", windowsHide: true },
);
let browser;
try {
  const id = "demo-student";
  await db.notification.updateMany({
    where: {
      dedupe: { in: ["discovery-demo-student0", "discovery-demo-student1"] },
    },
    data: { read: false },
  });
  const role = await db.projectRole.findFirstOrThrow({
    where: { projectId: "sample-project-0" },
  });
  await db.projectApplication.deleteMany({
    where: { userId: id, role: { projectId: "sample-project-0" } },
  });
  await db.projectFollow.deleteMany({
    where: { userId: id, projectId: "sample-project-1" },
  });
  browser = await chromium.launch({ channel: "chrome" });
  const page = await browser.newPage({
    baseURL,
    viewport: { width: 1440, height: 980 },
    deviceScaleFactor: 0.75,
  });
  page.setDefaultTimeout(6500);
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (msg) => {
    if (msg.type() === "error") console.log(msg.text().slice(0, 130));
  });
  const click = (x) =>
    page.getByRole("button", { name: x, exact: true }).first().click();
  const see = (x) => page.getByText(x, { exact: false }).first().waitFor();
  const go = async (path) => {
    assert.equal((await page.goto(path)).status(), 200);
    await page.waitForLoadState("networkidle");
  };
  const shot = (name) =>
    page.screenshot({
      path: "../output/playwright/vi-" + name + ".png",
      scale: "device",
    });
  for (let i = 0; i < 50; i++) {
    if (await fetch(baseURL + "/api/health").catch(() => null)) break;
    await new Promise((r) => setTimeout(r, 300));
  }
  assert.equal((await page.request.get("/api/notifications")).status(), 401);
  await go("/");
  await see("Create Project");
  await click("EN/VI");
  await see("Có giải thưởng");
  const content = "Gợi ý " + Date.now();
  await page.getByPlaceholder("Dán link hoặc tên cuộc thi").fill(content);
  await click("Gửi");
  await see("Đã nhận đề xuất!");
  assert.equal(await db.competitionRequest.count({ where: { content } }), 1);
  await click("Xem thêm (4)");
  await see("Giáo dục & Lãnh đạo");
  await page
    .getByLabel("Thi giải tình huống", { exact: false })
    .first()
    .check();
  await see("1–1 trong số 6 cuộc thi");
  await click("× Xoá tất cả");
  await go("/auth/login");
  await page.getByText(/Đăng nhập nhanh.*Sinh viên/).click();
  await page.waitForURL(baseURL + "/");
  await see("83%");
  await see("Đã xong 10/12");
  await shot("feed");
  await click("Thông báo");
  await see("Đã công bố đề thi");
  assert.equal(await page.locator(".unread").count(), 2);
  assert.equal(await page.locator(".notice").count(), 3);
  await shot("notifications");
  await click("Cài đặt thông báo");
  await see("Giờ yên lặng từ");
  await go("/");
  await click("Thông báo");
  await page.locator(".notice").first().click();
  await page.waitForURL("**/c/demo-5");
  assert.equal(
    (await (await page.request.get("/api/notifications")).json()).filter(
      (n) => !n.read,
    ).length,
    1,
  );
  await click("Thông báo");
  await click("Đánh dấu đã đọc tất cả");
  await page.locator(".unread").first().waitFor({ state: "hidden" });
  assert.equal(
    (await (await page.request.get("/api/notifications")).json()).filter(
      (n) => !n.read,
    ).length,
    0,
  );
  console.log("VI, requests and notifications OK");
  await go("/");
  for (const [i, label] of [
    "Cuộc thi thịnh hành",
    "Hạn nộp sắp tới",
    "Bí kíp chinh phục Hackathon",
  ].entries()) {
    await page.locator("aside .more").nth(i).click();
    await page
      .getByRole("dialog")
      .getByText(label, { exact: false })
      .first()
      .waitFor();
    await click("Đóng ×");
  }
  await go("/your-activities");
  await see("Bạn chưa tổ chức cuộc thi nào.");
  assert.equal(await page.locator(".feed-card .Ongoing").count(), 1);
  await shot("activities");
  await click("Đang mở");
  await see("Không có kết quả");
  await go("/projects");
  await shot("projects");
  assert.equal(await page.locator(".project-card").count(), 4);
  await see("1/1 thành viên");
  await click("Lưới");
  await page.locator(".Grid").waitFor();
  await click("Thu gọn");
  await page.locator(".Compact").waitFor();
  await click("Chi tiết");
  await page
    .locator(".project-card")
    .filter({ hasText: "Mầm Xanh" })
    .getByRole("button")
    .click();
  await see("Đang theo dõi");
  await go("/projects");
  await see("Đang theo dõi");
  await click("Ứng tuyển");
  await page.getByRole("dialog").locator("select").selectOption(role.id);
  await page.getByLabel("Lời nhắn").fill("Mình sẵn sàng tham gia");
  await click("Gửi đơn ứng tuyển");
  await see("Đã ứng tuyển");
  assert.equal(
    await db.projectApplication.count({
      where: { userId: id, roleId: role.id },
    }),
    1,
  );
  await go("/your-activities");
  await click("Dự án");
  await see("Lumi");
  await click("Tạo dự án");
  await see("Thông tin dự án");
  console.log("VI rails, layouts, application and follow OK");
  for (const path of [
    "/",
    "/projects",
    "/your-activities",
    "/competition/demo-5/pool",
    "/user/demo-student",
    "/welcome",
  ]) {
    await page.setViewportSize({ width: 390, height: 844 });
    await go(path);
    const width = await page.evaluate(
      () => document.documentElement.scrollWidth,
    );
    console.log(
      path,
      width,
      (await page.locator("body").innerText()).match(
        /\b(Has Prize|Upcoming|Open|Ongoing|Completed|Case Competition|Technology & Engineering|views|teams|Closes|Applications|Role|Profile|Login|Create Project)\b/g,
      ),
    );
    await shot("mobile-" + (path.split("/").pop() || "feed"));
    assert.equal(width, 390);
  }
  assert.deepEqual(errors, []);
} finally {
  await browser?.close();
  server.kill();
  await db.$disconnect();
}
