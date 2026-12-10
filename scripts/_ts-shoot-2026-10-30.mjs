#!/usr/bin/env node
/* 2026-10-30 tally-strip 預覽圖：每個 example 1280＋390（淺色）
 * 🔴 viewport 高固定 900，用 captureBeyondViewport 拍整頁（G-196：不要把 viewport 撐成整頁高）
 * 🔴 固定 prefers-color-scheme: light（KNOWN-ISSUES 10-27：本機深色外觀會滲進 headless）
 * 另拍一張 forced-colors 的 docs（驗長條在強制色彩下仍可見） */
import { writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";
import { CDP, sleep } from "./_pc-cdp-2026-10-29.mjs";
const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const B = join(ROOT, "bundles/tally-strip");
const cdp = new CDP();
try {
  await cdp.launch(); await cdp.newPage();
  const jobs = ["features", "survey"].flatMap((ex) => [[ex, 1280, "none", `preview-${ex}.png`], [ex, 390, "none", `preview-${ex}-390.png`]]);
  jobs.push(["features", 1280, "active", "preview-features-forced.png"]);
  for (const [ex, w, forced, out] of jobs) {
    await cdp.s("Emulation.setEmulatedMedia", { features: [{ name: "prefers-color-scheme", value: "dark" }, { name: "forced-colors", value: forced }, { name: "prefers-reduced-motion", value: "reduce" }] });
    await cdp.s("Emulation.setDeviceMetricsOverride", { width: w, height: 900, deviceScaleFactor: 1, mobile: false });
    await cdp.s("Page.navigate", { url: `file://${join(B, `examples/${ex}.html`)}` });
    await sleep(1200);
    let docH = await cdp.evaluate("Math.ceil(document.documentElement.scrollHeight)");
    docH = Math.min(docH, 9000);
    const { data } = await cdp.s("Page.captureScreenshot", { format: "png", clip: { x: 0, y: 0, width: w, height: docH, scale: 1 }, captureBeyondViewport: true });
    writeFileSync(join(B, "assets", out), Buffer.from(data, "base64"));
    console.log(`✔ ${out}（${w}×${docH}，forced-colors ${forced}）`);
  }
} finally { cdp.close(); }
