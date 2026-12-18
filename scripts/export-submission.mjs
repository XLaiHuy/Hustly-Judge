import { existsSync } from "node:fs";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { createRequire } from "node:module";
import { dirname, resolve } from "node:path";
import { parseArgs } from "node:util";
import { PDFParse } from "pdf-parse";
import { chromium } from "playwright";

const { values } = parseArgs({
  options: {
    url: { type: "string" },
    "previews-dir": {
      type: "string",
      default: "output/qa-audit/submission-preview",
    },
  },
});
const root = new URL("../docs/submission/", import.meta.url);
const require = createRequire(import.meta.url);
let live;
if (values.url !== undefined) {
  const url = URL.parse(values.url);
  if (!url || url.protocol !== "https:" || url.username || url.password) {
    throw Error("Use an HTTPS prototype URL without credentials.");
  }
  live = url.href === url.origin + "/" ? url.origin : url.href;
}

// Preserve Fontsource's unicode ranges so Vietnamese accents use the right subsets.
async function fontCSS(spec) {
  const file = require.resolve(spec);
  let css = await readFile(file, "utf8");
  for (const [token, rel] of css.matchAll(
    /url\((\.\/files\/[^)]+\.woff2?)\)/g,
  )) {
    const bytes = await readFile(resolve(dirname(file), rel));
    const format = rel.endsWith(".woff2") ? "woff2" : "woff";
    css = css.replace(
      token,
      `url(data:font/${format};base64,${bytes.toString("base64")})`,
    );
  }
  return css;
}
const styles = await Promise.all(
  [
    "@fontsource/be-vietnam-pro/400.css",
    "@fontsource/be-vietnam-pro/700.css",
    "@fontsource-variable/inter/index.css",
    "@fontsource/jetbrains-mono/500.css",
  ].map(fontCSS),
);
const browser = await chromium.launch({
  channel:
    process.env.CHROME_CHANNEL ||
    (existsSync(chromium.executablePath()) ? undefined : "chrome"),
});
try {
  const page = await browser.newPage({
    offline: true,
    viewport: { width: 794, height: 1123 },
  });
  await page.emulateMedia({ media: "print" });
  await page.goto(new URL("FounderMemo.html", root).href);
  await page.addStyleTag({ content: styles.join("\n") });
  const urls = await page.evaluate(async (live) => {
    if (live) {
      for (const a of document.querySelectorAll("[data-live-url]")) {
        a.href = live;
        const label = a.querySelector("code");
        if (label) label.textContent = live;
      }
      document.querySelector("[data-url-placeholder]")?.remove();
    }
    await document.fonts.ready;
    const images = [...document.images];
    const broken = images.filter((img) => !img.complete || !img.naturalWidth);
    if (broken.length || images.length !== 2)
      throw Error(
        "Expected two working screenshots. Broken images: " +
          broken.map((x) => x.src),
      );
    await Promise.all(images.map((img) => img.decode()));
    const links = document.querySelector(".links");
    if (
      links.scrollWidth > links.clientWidth ||
      links.firstElementChild.getBoundingClientRect().right + 6 >
        links.lastElementChild.getBoundingClientRect().left
    )
      throw Error("Use a shorter HTTPS URL to keep both links on one line.");
    const targets = (el) =>
      [...el.querySelectorAll("a[href]")].map((a) => a.href);
    const header = targets(document.querySelector("nav"));
    const footer = targets(links);
    if (
      header.length !== 2 ||
      footer.length !== 2 ||
      header.some((url, i) => url !== footer[i])
    )
      throw Error(
        "The prototype and GitHub links must match in the header and footer.",
      );
    return header;
  }, live);
  const pdf = await page.pdf({
    format: "A4",
    preferCSSPageSize: true,
    printBackground: true,
  });
  const doc = new PDFParse({ data: new Uint8Array(pdf) });
  try {
    const { total: numPages, pages } = await doc.getInfo({
      parsePageInfo: true,
    });
    if (numPages !== 1) throw Error("Expected 1 A4 page, got " + numPages);
    const { width, height, links } = pages[0];
    if (Math.abs(width - 595.28) > 1 || Math.abs(height - 841.89) > 1)
      throw Error("Incorrect A4 dimensions");
    for (const url of urls)
      if (links.filter((link) => link.url === url).length !== 2)
        throw Error("Expected a header and footer link for " + url);
    const preview = await doc.getScreenshot({ scale: 2, imageDataUrl: false });
    const dir = resolve(values["previews-dir"]);
    await mkdir(dir, { recursive: true });
    await writeFile(resolve(dir, "memo-page-1.png"), preview.pages[0].data);
    await writeFile(new URL("FounderMemo.pdf", root), pdf);
    console.log(
      `FounderMemo.pdf · 1 page A4 · 0 broken images · ${links.length} verified links`,
    );
  } finally {
    await doc.destroy();
  }
} finally {
  await browser.close();
}
