import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const out = path.join(root, "assets", "readme");
const width = 1200;
const height = 400;
const frames = 48;
const delay = 125;
const sourceImages = process.argv.slice(2);

await mkdir(out, { recursive: true });

if (sourceImages.length !== 0 && sourceImages.length !== 2) {
  throw new Error("Pass both light and dark source images, or neither to rebuild from the saved JPEGs.");
}

if (sourceImages.length === 2) {
  for (const [index, theme] of ["light", "dark"].entries()) {
    await sharp(sourceImages[index])
      .resize(width, height, { fit: "cover", position: "centre" })
      .jpeg({ quality: 84, mozjpeg: true })
      .toFile(path.join(out, `winter-base-${theme}.jpg`));
  }
}

function snowflakes(frame, theme) {
  const time = frame / frames;
  let flakes = "";
  for (let i = 0; i < 48; i++) {
    const seed = (i * 137.50776) % 1200;
    const speed = i % 7 === 0 ? 2 : 1;
    const x = seed + Math.sin(time * Math.PI * 2 + i * 0.8) * (i % 3 + 1) * 3;
    const y = ((i * 79 + time * (height + 40) * speed) % (height + 40)) - 20;
    if (x < 670 && y > 80 && y < 210) continue;
    const radius = 1.2 + (i % 5) * 0.42;
    const opacity = (theme === "dark" ? 0.35 : 0.47) + (i % 4) * 0.08;
    flakes += `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${radius.toFixed(1)}" fill="#F0F8FC" opacity="${opacity.toFixed(2)}"/>`;
  }
  return flakes;
}

function overlay(theme, frame) {
  const time = (frame / frames) * Math.PI * 2;
  const cloudShift = Math.sin(time) * 12;
  const nearShift = Math.sin(time + 0.6) * 5;
  const windShift = Math.sin(time + 1.1) * 16;
  const dark = theme === "dark";
  const title = dark ? "#F0F8FC" : "#173C58";
  const subtitle = dark ? "#E3F2FA" : "#224F6A";
  const veil = dark ? "#173B58" : "#F0F8FC";
  const shadow = dark ? "#173B58" : "#F0F8FC";
  return Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">
    <defs>
      <radialGradient id="veil" cx="27%" cy="42%" r="69%"><stop stop-color="${veil}" stop-opacity="${dark ? ".22" : ".34"}"/><stop offset=".7" stop-color="${veil}" stop-opacity=".08"/><stop offset="1" stop-color="${veil}" stop-opacity="0"/></radialGradient>
    </defs>
    <rect x="0" y="0" width="850" height="310" fill="url(#veil)"/>
    <g transform="translate(${cloudShift.toFixed(1)} 0)" fill="#F0F8FC" opacity="${dark ? ".10" : ".16"}">
      <ellipse cx="850" cy="83" rx="82" ry="17"/><ellipse cx="902" cy="75" rx="50" ry="22"/><ellipse cx="956" cy="84" rx="78" ry="15"/>
      <ellipse cx="1055" cy="142" rx="57" ry="12"/><ellipse cx="1090" cy="135" rx="34" ry="16"/>
    </g>
    <g transform="translate(${nearShift.toFixed(1)} 0)" fill="#F0F8FC" opacity="${dark ? ".10" : ".17"}">
      <path d="M-15 374 Q175 363 335 377 T655 375 T965 373 T1230 372 L1230 410 L-15 410Z"/>
    </g>
    <g fill="none" stroke="#F0F8FC" stroke-width="2" stroke-linecap="round" opacity="${dark ? ".25" : ".35"}" transform="translate(${windShift.toFixed(1)} 0)">
      <path d="M795 332 q33 -8 65 -3"/><path d="M915 352 q42 -6 80 -1"/><path d="M1010 308 q22 -5 44 -1"/>
    </g>
    <g>${snowflakes(frame, theme)}</g>
    <text x="56" y="141" font-family="Segoe UI, Arial, sans-serif" font-size="62" font-weight="700" letter-spacing="-2" fill="${title}" stroke="${shadow}" stroke-opacity=".35" stroke-width="2" paint-order="stroke">Hustly Judge Engine</text>
    <text x="60" y="190" font-family="Segoe UI, Arial, sans-serif" font-size="22" font-weight="600" fill="${subtitle}" stroke="${shadow}" stroke-opacity=".4" stroke-width="1" paint-order="stroke">Soi bài · Chấm có dẫn chứng · Tiếp nối sau cuộc thi</text>
  </svg>`);
}

for (const theme of ["light", "dark"]) {
  const base = await sharp(path.join(out, `winter-base-${theme}.jpg`)).png().toBuffer();
  const allFrames = [];
  for (let frame = 0; frame < frames; frame++) {
    allFrames.push(await sharp(base).composite([{ input: overlay(theme, frame) }]).png().toBuffer());
  }
  await writeFile(path.join(out, `winter-banner-${theme}.png`), await sharp(allFrames[0]).png({ palette: true, colours: 192, compressionLevel: 9 }).toBuffer());
  const gifFile = path.join(out, `winter-banner-${theme}.gif`);
  await sharp(allFrames, { join: { animated: true } })
    .gif({ loop: 0, delay: Array(frames).fill(delay), colours: 128, dither: 0.45, effort: 8, interFrameMaxError: 10 })
    .toFile(gifFile);
  const meta = await sharp(gifFile, { animated: true }).metadata();
  console.log(`${theme}: ${meta.width}x${meta.pageHeight}, ${meta.pages} frames, ${meta.size} bytes`);
}

for (const theme of ["light", "dark"]) {
  const dark = theme === "dark";
  const line = dark ? "#89C8E3" : "#527D9C";
  const snow = dark ? "#DCEEF7" : "#F0F8FC";
  const divider = `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="38" viewBox="0 0 1200 38" role="img" aria-label="Winter section divider">
    <path d="M0 21 H480 M720 21 H1200" fill="none" stroke="${line}" stroke-opacity=".48" stroke-width="1.5"/>
    <path d="M532 27 L546 8 L560 27Z M559 27 L575 3 L591 27Z M590 27 L605 10 L620 27Z" fill="${line}" opacity=".8"/>
    <path d="M535 22 L546 8 L557 22Z M563 21 L575 3 L587 21Z M593 22 L605 10 L617 22Z" fill="${snow}"/>
    <path d="M518 30 Q575 25 633 30" fill="none" stroke="${line}" stroke-opacity=".5" stroke-width="1.5"/>
    <circle cx="647" cy="13" r="2" fill="${line}" opacity=".6"/><circle cx="661" cy="23" r="1.5" fill="${line}" opacity=".45"/>
  </svg>`;
  await writeFile(path.join(out, `winter-divider-${theme}.svg`), divider);
}
