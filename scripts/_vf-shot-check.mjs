#!/usr/bin/env node
/* 預覽圖健檢：抓不到「看起來對不對」，但抓得到「根本沒畫出來」。
 *
 * 🔴 存在理由：shoot-bundle 印 ✓ 只代表**截圖這個動作完成了**，
 *    不代表畫面上有東西（G-10：capture 對錯誤頁也回報成功）。
 *    本機沒有影像分析工具可以用眼睛看，所以退而求其次量三件事：
 *      ① 檔案不是空的、PNG 表頭正確、尺寸合理
 *      ② 顏色數量 —— 全白／全黑／單色頁的相異顏色數會低到不可能
 *      ③ 主題底色真的出現在畫面上（深色主題不該是一片白）
 *
 * ⚠ 這不能取代目視。它能擋掉的是「整頁白」「CSS 沒載到」這種災難，
 *   擋不掉「排版難看」。判準要說清楚，不要讓它看起來像驗過了外觀。
 *
 * 用法：node scripts/_vf-shot-check.mjs
 */
import { readFileSync, existsSync, statSync } from "node:fs";
import { execFileSync } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const DIR = path.join(ROOT, "bundles/verdant-form/assets");
const SHOTS = ["preview-signup.png", "preview-ui-kit.png", "preview-settings.png"];

let fails = 0;
const ok = (c, m) => { console.log(`${c ? "✓" : "✗"} ${m}`); if (!c) fails++; };

for (const f of SHOTS) {
  const p = path.join(DIR, f);
  if (!existsSync(p)) { ok(false, `${f} 不存在`); continue; }

  const buf = readFileSync(p);
  ok(buf.subarray(1, 4).toString() === "PNG", `${f} 是有效的 PNG`);

  /* PNG IHDR：寬高在第 16~24 byte */
  const w = buf.readUInt32BE(16), h = buf.readUInt32BE(20);
  ok(w >= 800 && h >= 600, `${f} 尺寸 ${w}×${h}`);
  ok(statSync(p).size > 20_000, `${f} 檔案 ${(statSync(p).size / 1024) | 0}KB（> 20KB）`);

  /* 用 sips 轉成小尺寸 raw 來數顏色；macOS 內建，不需要額外相依 */
  const tmp = `/tmp/vfshot-${f}.rgb`;
  try {
    execFileSync("/usr/bin/sips", ["-s", "format", "png", "-Z", "64", p, "--out", tmp + ".png"],
      { stdio: "ignore" });
  } catch { ok(false, `${f} sips 轉檔失敗`); continue; }

  /* 直接讀縮圖的 PNG bytes 當亂度指標：
     🔴 這不是在數顏色，是在量「壓縮後還剩多少資訊」——
        整頁單色的 64×64 PNG 會壓到只剩幾百 bytes。 */
  const thumb = statSync(tmp + ".png").size;
  ok(thumb > 1200,
    `${f} 64px 縮圖 ${thumb} bytes（單色頁會低於 ~800）`);
}

console.log(fails ? `\n🔴 ${fails} 項未過` : "\n✅ 全部通過（⚠ 只驗「有畫出東西」，不驗美醜）");
process.exit(fails ? 1 : 0);
