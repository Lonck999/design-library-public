#!/usr/bin/env node
/**
 * flatten.mjs — 把 bundle 壓成「一個可以直接貼進 claude.ai 的檔案」
 *
 * 🔴 為什麼做這支（2026-09-22，Lonck 說的）
 *    他每天收到 bundle zip 後的實際動作是：
 *        下載 → 解壓 → 找檔 → 貼到 claude.ai 網頁版的 Claude Design
 *    他說最麻煩的是「步驟很繁瑣」，不是「檔案太多要挑」。
 *
 *    ⚠️ 最後一步（貼到瀏覽器）自動化不了 —— 那是他登入的網頁。
 *    但**前三步全部可以砍掉**：直接給他一個貼上就能用的檔案。
 *
 * 🔴 合併順序不是我猜的，是讀 styles.css 的 @import 宣告
 *    （tokens → layout → components → overlay → top-layer）。
 *    ⚠️ 不可以用 glob 排序或檔名字母序 —— CSS 後面覆蓋前面，
 *       順序錯了樣式就是壞的，而且**壞得很安靜**（不會報錯）。
 *
 * ⚠️ 字型（.woff2）與預覽圖（.png）是二進位，貼不進去。
 *    它們佔 bundle 的 94%（1.4 MB / 1.5 MB），拿掉之後剩 84 KB。
 *    → 字型改用 CSS 的 fallback 字族；預覽圖只在 README 提一句。
 *
 * 用法：
 *   node scripts/flatten.mjs <bundle.zip 或已解壓的目錄> [-o 輸出路徑]
 *   node scripts/flatten.mjs --latest            # 自動抓最新的 bundle
 */
import { execSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

const BUNDLE_DIR = path.join(
  os.homedir(), ".hermes/cron/output/design-bundles");

function die(msg) {
  console.error(`🔴 ${msg}`);
  process.exit(1);
}

/** 找出最新的 bundle zip。 */
function latestBundle() {
  if (!fs.existsSync(BUNDLE_DIR)) die(`找不到 bundle 目錄：${BUNDLE_DIR}`);
  const zips = fs.readdirSync(BUNDLE_DIR)
    .filter((f) => f.endsWith(".zip"))
    .map((f) => ({ f, t: fs.statSync(path.join(BUNDLE_DIR, f)).mtimeMs }))
    .sort((a, b) => b.t - a.t);
  if (!zips.length) die(`${BUNDLE_DIR} 裡沒有任何 .zip`);
  return path.join(BUNDLE_DIR, zips[0].f);
}

/** 解壓到暫存目錄，回傳「內容根目錄」（zip 裡通常包一層同名資料夾）。 */
function unpack(zipPath) {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "flatten-"));
  execSync(`unzip -q ${JSON.stringify(zipPath)} -d ${JSON.stringify(tmp)}`);
  const entries = fs.readdirSync(tmp)
    .filter((e) => fs.statSync(path.join(tmp, e)).isDirectory());
  // ⚠️ 只有一層包裝時才往下鑽；否則就是根目錄本身
  return entries.length === 1 ? path.join(tmp, entries[0]) : tmp;
}

/**
 * 從 styles.css 讀出 @import 順序。
 * 🔴 這是唯一的真相來源 —— 不要用檔名排序代替。
 */
function importOrder(root) {
  const entry = path.join(root, "styles.css");
  if (!fs.existsSync(entry)) die(`找不到 styles.css：${entry}`);
  const css = fs.readFileSync(entry, "utf8");

  /* 🔴 抓 @import 之前先把註解遮掉（2026-09-26，relay-passage 踩到）。
     那份 bundle 的 styles.css 註解裡寫了「本 bundle 的 @import 不放進 layer」
     這句話，於是下面那個原本的 `css.replace(/@import[^;]+;/g, "")`
     從註解裡的 `@import` 一路吃到**第一個分號** ——
     在那之前會先吃掉註解的結尾符號與第一條真的 @import 語句。
     結果註解沒關起來，往後把 html{...} 整段都吞進註解裡，
     合併出來的單檔 body 沒有底色、字型掉回 PingFang TC。

     ⚠ 這個失敗**完全靜默**：下面第 130 行的 leftover 檢查只數
       「還剩幾個 @import」，全被刪掉時它是 0，於是判定通過。
       只有 verify-flatten 的渲染比對抓得到（當時 5/8）——
       那正是它存在的理由。

     做法：先把區塊註解換成等量空白（保留換行以免位置跑掉），
     在遮罩後的文字上找 @import 的位置，再回到原文取值／刪除。 */
  const masked = css.replace(/\/\*[\s\S]*?\*\//g, (m) => m.replace(/[^\n]/g, " "));

  const order = [...masked.matchAll(/@import\s+url\(["']([^"']+)["']\)/g)]
    .map((m) => m[1]);
  if (!order.length) die("styles.css 裡沒有任何 @import —— 格式可能變了，先確認再跑");

  // 🔴 宣告的檔案必須全部存在。少一個就靜默少一段樣式，
  //    而合併出來的檔案「看起來」完全正常。
  const missing = order.filter((p) => !fs.existsSync(path.join(root, p)));
  if (missing.length) die(`styles.css 宣告了不存在的檔案：${missing.join(", ")}`);

  /* styles.css 自己扣掉 import 之後剩下的內容（通常是註解與 reset）。
     🔴 只刪「遮罩後仍看得到的」那些 @import —— 註解裡提到的原樣保留。 */
  let own = "";
  {
    let cursor = 0;
    const re = /@import[^;]*;/g;
    let m;
    while ((m = re.exec(masked)) !== null) {
      own += css.slice(cursor, m.index);
      cursor = m.index + m[0].length;
    }
    own += css.slice(cursor);
    own = own.trim();
  }
  return { order, own };
}

function main() {
  const argv = process.argv.slice(2);
  if (!argv.length || argv.includes("-h") || argv.includes("--help")) {
    console.log(`用法：
  node scripts/flatten.mjs --latest          把最新的 bundle 壓成單檔
  node scripts/flatten.mjs <zip 或目錄>       指定來源
  選項：-o <路徑>                             指定輸出（預設放 bundle 同層）`);
    process.exit(0);
  }

  const oIdx = argv.indexOf("-o");
  const outArg = oIdx >= 0 ? argv[oIdx + 1] : null;
  const srcArg = argv.find((a) => a !== "-o" && a !== outArg);

  let src = srcArg === "--latest" ? latestBundle() : srcArg;
  if (!src || !fs.existsSync(src)) die(`來源不存在：${src}`);

  const root = fs.statSync(src).isDirectory() ? src : unpack(src);
  const slug = path.basename(root);
  const { order, own } = importOrder(root);

  const today = new Date().toISOString().slice(0, 10);
  const parts = [];
  parts.push(`/* ${slug} — 單檔版（flatten.mjs 自動合併，${today}）
 *
 * 合併順序取自原 styles.css 的 @import 宣告：
 *   ${order.join("\n *   ")}
 *
 * 字型（.woff2）與預覽圖（.png）沒有併進來 —— 二進位貼不進對話。
 * 字型已由各檔的 font-family fallback 接手。
 */\n`);

  if (own) parts.push(`/* -- styles.css 本身 -- */\n${own}\n`);

  for (const rel of order) {
    const body = fs.readFileSync(path.join(root, rel), "utf8");
    parts.push(`/* -- ${rel} -- */\n${body}\n`);
  }

  const css = parts.join("\n");
  const out = outArg
    || path.join(src.endsWith(".zip") ? path.dirname(src) : BUNDLE_DIR,
                 `${slug}.paste.css`);
  fs.writeFileSync(out, css, "utf8");

  // 🔴 驗證：合併後的檔案不可以還留著 @import ——
  //    留著就代表有段沒被展開，而貼進對話後那個 url 一定抓不到。
  //    ⚠️ 要扣掉檔頭註解裡提到的那些路徑（那些不是 @import 語句）。
  const leftover = (css.match(/@import\s+url\(/g) || []).length;
  if (leftover) die(`合併後還有 ${leftover} 個 @import 沒展開 —— 拒絕輸出`);

  const kb = (Buffer.byteLength(css, "utf8") / 1024).toFixed(0);
  console.log(`✅ ${out}`);
  console.log(`   ${order.length + (own ? 1 : 0)} 個 CSS 檔併成 1 個，${kb} KB`);
  console.log(`   貼進 claude.ai 就能用，不用解壓也不用找檔`);
}

main();
