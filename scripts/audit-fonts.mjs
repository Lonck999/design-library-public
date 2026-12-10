#!/usr/bin/env node
/**
 * audit-fonts.mjs — font-family 變數 vs 實際字型檔的落差稽核
 *
 * 為什麼需要這支：
 *   Claude Design 會把 font-family 裡「每一個具名字型」都當成
 *   需要上傳的品牌字型。只要變數列了某個字型卻沒有對應的 @font-face
 *   + 實體檔案，就會跳 Missing brand fonts。
 *
 *   這跟「有沒有用 CDN」是兩個不同的問題：
 *     embed-fonts.mjs   解決「字型從外部載入」
 *     audit-fonts.mjs   解決「變數列了不存在的字型」
 *
 * 三種處理方式：
 *   download  能從 Google Fonts 抓 → 補進 assets/fonts/
 *   drop      系統字體或專有字體 → 從變數移除（泛型名稱已涵蓋）
 *   keep      已有 @font-face 且檔案存在 → 不動
 *
 * 用法：node audit-fonts.mjs [--fix]
 */

import { readFile, writeFile, readdir, mkdir } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const BUNDLES = path.resolve(__dirname, '..', 'bundles');
const UA = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) ' +
           'AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0 Safari/537.36';

const C = { g:'\x1b[32m', y:'\x1b[33m', r:'\x1b[31m', d:'\x1b[2m', b:'\x1b[1m', x:'\x1b[0m' };
const log = (...a) => console.log(...a);

/** 泛型名稱：永遠安全，不會被當成品牌字型 */
const GENERIC = new Set([
  'system-ui','ui-monospace','ui-sans-serif','ui-serif','ui-rounded',
  'sans-serif','serif','monospace','cursive','fantasy',
  'inherit','initial','unset','-apple-system'
]);

/**
 * 這些字型「不該」出現在 font-family 裡：
 * 系統內建（無法散布）或專有授權（不可打包）。
 * 對應的泛型名稱已經涵蓋它們。
 */
const DROP = new Map([
  ['Arial','sans-serif'], ['arial','sans-serif'], ['Helvetica','sans-serif'],
  ['Helvetica Neue','system-ui'], ['SF Pro Display','system-ui'],
  ['Courier','ui-monospace'], ['Courier New','ui-monospace'],
  ['Cascadia Mono','ui-monospace'], ['Berkeley Mono','ui-monospace'],
  ['Inter Variable', null],          // 與 Inter 重複，Variable 版本由 @font-face 提供
  ['GDS Transport', null],           // 英國政府專有字體，有授權限制

  /* 襯線系統字體：ui-serif / serif 已涵蓋。
     brutalist-raw 刻意用系統襯線字（忠於構造、零載入時間），
     但一一列出會被當成要上傳的品牌字型。 */
  ['Georgia','ui-serif'], ['Times New Roman','ui-serif'], ['Times','ui-serif'],
  ['Baskerville','ui-serif'], ['Calisto MT','ui-serif'],
  ['Songti TC','ui-serif'], ['Songti SC','ui-serif'],
  ['Palatino','ui-serif'], ['Book Antiqua','ui-serif'],
]);

/** 這些可以從 Google Fonts 下載 */
const DOWNLOADABLE = new Map([
  ['Noto Sans TC', 'Noto+Sans+TC:wght@100..900'],
  ['Roboto Mono',  'Roboto+Mono:wght@100..700'],
  ['JetBrains Mono','JetBrains+Mono:wght@100..800'],
  ['Inter',        'Inter:wght@100..900'],
  ['Geist',        'Geist:wght@100..900'],
  ['Geist Mono',   'Geist+Mono:wght@100..900'],
]);

const human = b => b < 1024 ? b+'B' : b < 1048576 ? (b/1024).toFixed(0)+'KB' : (b/1048576).toFixed(1)+'MB';
const slug  = s => s.toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');

async function fetchText(u) {
  const r = await fetch(u, { headers:{ 'User-Agent': UA } });
  if (!r.ok) throw new Error(`HTTP ${r.status}`);
  return r.text();
}
async function fetchBuf(u) {
  const r = await fetch(u, { headers:{ 'User-Agent': UA } });
  if (!r.ok) throw new Error(`HTTP ${r.status}`);
  return Buffer.from(await r.arrayBuffer());
}
async function pool(items, limit, fn) {
  let i = 0;
  await Promise.all(Array.from({length: Math.min(limit, items.length)}, async () => {
    while (i < items.length) await fn(items[i++]);
  }));
}

/** 下載一個 Google Font 家族，回傳本地 @font-face CSS */
async function downloadFamily(family, outDir, relBase) {
  const q = DOWNLOADABLE.get(family);
  const gcss = await fetchText(`https://fonts.googleapis.com/css2?family=${q}&display=swap`);
  const urls = [...new Set(gcss.match(/https:\/\/fonts\.gstatic\.com[^)'"]+\.woff2/g) || [])];
  if (!urls.length) throw new Error('CSS 裡沒有 woff2');

  await mkdir(outDir, { recursive: true });
  const map = new Map();
  let bytes = 0;
  await pool(urls, 8, async (u) => {
    const file = path.basename(new URL(u).pathname);
    const buf = await fetchBuf(u);
    await writeFile(path.join(outDir, file), buf);
    bytes += buf.length;
    map.set(u, `${relBase}/${file}`);
  });

  let local = gcss;
  for (const [r, l] of map) local = local.split(r).join(l);
  return { css: local.trim(), count: urls.length, bytes };
}

async function auditBundle(name, fix) {
  const dir = path.join(BUNDLES, name);
  const cssPath = path.join(dir, 'tokens', 'fonts.css');
  if (!existsSync(cssPath)) return null;

  let css = await readFile(cssPath, 'utf8');

  /* 已有 @font-face 的家族 = 有實體檔案 */
  const haveFiles = new Set();
  const ffRe = /@font-face\s*\{[^}]*font-family:\s*['"]?([^;'"}]+)['"]?\s*;[^}]*\}/g;
  let mm;
  while ((mm = ffRe.exec(css))) haveFiles.add(mm[1].trim());

  /* 變數裡列出的具名字型 */
  const varRe = /(--font-[\w-]+)\s*:\s*([^;]+);/g;
  const vars = [];
  while ((mm = varRe.exec(css))) {
    vars.push({
      name: mm[1], full: mm[0],
      stack: mm[2].replace(/\s+/g,' ').split(',')
        .map(s => s.trim().replace(/^['"]|['"]$/g,'')).filter(Boolean)
    });
  }

  const named = new Set();
  vars.forEach(v => v.stack.forEach(f => { if (!GENERIC.has(f)) named.add(f); }));

  const missing = [...named].filter(f => !haveFiles.has(f));
  if (!missing.length) return { name, clean: true };

  /* ---------- 零載入 bundle 的 opt-out ----------
     KNOWN-ISSUES：brutalist-raw 的核心特性是「系統字體、零載入」，但本腳本
     偵測到「變數列了具名字型卻沒有實體檔案」就去下載補齊 —— 忠實執行了規則，
     對這份 bundle 卻是**方向相反**：4.2MB 的 Noto Sans TC 被補進一個號稱
     零載入的 bundle，而三關驗證全部沉默。

     根因是本腳本無法分辨兩種情況：
       ① bundle 真的需要品牌字型（geist-precision）→ 應該補檔案
       ② bundle **刻意**只用系統字體（brutalist-raw）→ 應該拿掉具名字型

     解法（KNOWN-ISSUES 建議的 opt-out）：bundle 根目錄放 `.no-webfonts`，
     或 `tokens/fonts.css` 開頭寫一行區塊註解 `@no-webfonts`。
     ⚠ 這裡不能把那個標記原樣寫出來 —— 它自帶的結束符會提前關掉本註解。
     命中就完全跳過補檔，並反過來檢查「有沒有人偷偷塞了 web font 進來」——
     讓「零載入」這個特性真的有東西在守它，而不只是寫在 README 的散文裡。 */
  const noWebfonts = existsSync(path.join(dir, '.no-webfonts'))
    || /^\s*\/\*\s*@no-webfonts\s*\*\//m.test(css);
  if (noWebfonts) {
    const fontDir = path.join(dir, 'assets', 'fonts');
    const planted = existsSync(fontDir)
      ? (await readdir(fontDir, { recursive: true })).filter(f => /\.(woff2?|ttf|otf)$/i.test(String(f)))
      : [];
    log(`\n${C.b}【${name}】${C.x} ${C.d}零載入 bundle（@no-webfonts）—— 跳過補檔${C.x}`);
    if (planted.length) {
      log(`  ${C.r}違反${C.x} 宣告零載入卻有 ${planted.length} 個字型檔在 assets/fonts/`);
      return { name, noWebfonts: true, violation: planted.length };
    }
    log(`  ${C.g}正確${C.x} 沒有任何內嵌字型檔（具名字型 ${missing.join(', ')} 走系統回退）`);
    return { name, noWebfonts: true, clean: true };
  }

  log(`\n${C.b}【${name}】${C.x}`);
  const toDrop = missing.filter(f => DROP.has(f));
  const toDl   = missing.filter(f => !DROP.has(f) && DOWNLOADABLE.has(f));
  const stuck  = missing.filter(f => !DROP.has(f) && !DOWNLOADABLE.has(f));

  toDrop.forEach(f => log(`  ${C.y}移除${C.x} ${f} ${C.d}(系統/專有字體，泛型名稱已涵蓋)${C.x}`));
  toDl.forEach(f  => log(`  ${C.g}下載${C.x} ${f}`));
  stuck.forEach(f => log(`  ${C.r}無解${C.x} ${f} ${C.d}(不在下載清單，需人工判斷)${C.x}`));

  if (!fix) return { name, missing };

  /* 1. 下載缺的字型 */
  for (const fam of toDl) {
    const s = slug(fam);
    try {
      const r = await downloadFamily(fam, path.join(dir,'assets','fonts',s), `../assets/fonts/${s}`);
      css += `\n\n/* ---------- ${fam} ----------\n` +
             `   ${r.count} 檔 / ${human(r.bytes)}，由 audit-fonts.mjs 補上。\n` +
             `   原本變數列了這個字型卻沒有實體檔案，會觸發 Missing brand fonts。 */\n` +
             r.css + '\n';
      log(`    ${C.g}✓${C.x} ${fam} — ${r.count} 檔 / ${human(r.bytes)}`);
    } catch (e) {
      log(`    ${C.r}✗${C.x} ${fam}: ${e.message}`);
    }
  }

  /* 2. 從變數移除系統/專有字體 */
  for (const v of vars) {
    const kept = v.stack.filter(f => !toDrop.includes(f));
    if (kept.length === v.stack.length) continue;

    /* 補上對應的泛型名稱 */
    for (const f of v.stack.filter(x => toDrop.includes(x))) {
      const g = DROP.get(f);
      if (g && !kept.includes(g)) {
        const idx = kept.findIndex(x => ['sans-serif','serif','monospace'].includes(x));
        idx >= 0 ? kept.splice(idx, 0, g) : kept.push(g);
      }
    }
    const rebuilt = kept.map(x => GENERIC.has(x) ? x : `'${x}'`).join(', ');
    css = css.replace(v.full, `${v.name}: ${rebuilt};`);
    log(`    ${C.d}${v.name} → ${rebuilt}${C.x}`);
  }

  await writeFile(cssPath, css);
  return { name, fixed: true, stuck };
}

/* ---------- main ---------- */
const fix = process.argv.includes('--fix');
const all = await readdir(BUNDLES, { withFileTypes: true });
const names = all.filter(d => d.isDirectory()).map(d => d.name).sort();

log(`${C.b}audit-fonts${C.x} ${C.d}— ${fix ? '修正模式' : '檢查模式'}｜${names.length} 份${C.x}`);

const results = [];
for (const n of names) {
  try { const r = await auditBundle(n, fix); if (r && !r.clean) results.push(r); }
  catch (e) { log(`  ${C.r}✗ ${n}: ${e.message}${C.x}`); }
}

log('');
if (!results.length) log(`${C.g}所有 bundle 的字型宣告與檔案一致${C.x}`);
else if (fix) {
  log(`${C.g}修正 ${results.length} 份${C.x}`);
  const stuck = results.flatMap(r => r.stuck || []);
  if (stuck.length) log(`${C.y}仍需人工處理：${[...new Set(stuck)].join(', ')}${C.x}`);
} else {
  log(`${C.y}${results.length} 份有落差，執行 --fix 修正${C.x}`);
}
