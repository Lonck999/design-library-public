#!/usr/bin/env node
/**
 * embed-fonts.mjs — 把 Google Fonts 下載進 bundle，改成本地 @font-face
 *
 * 為什麼需要這支：
 *   bundle 匯入 Claude Design 後會標示「缺字型」——因為 tokens/fonts.css
 *   用 @import 抓 Google Fonts CDN，匯入端擋外部資源就抓不到。
 *   症狀不一定是「字完全不對」，也可能是「看起來還行但字距怪怪的」
 *   （Geist Precision 的 -0.06em 是為窄字身設計的）。
 *
 * 做法：
 *   1. 解析 tokens/fonts.css 裡的 @import 網址
 *   2. 用桌面版 UA 抓 CSS（拿 woff2，不是舊格式）
 *   3. 下載所有 woff2 到 assets/fonts/<family>/
 *   4. 產生本地 @font-face 區塊，取代原本的 @import
 *
 * 用法：
 *   node embed-fonts.mjs <bundle-name> [...]
 *   node embed-fonts.mjs --all
 *   node embed-fonts.mjs --check          只檢查不修改
 *
 * ⚠ 只處理 Google Fonts。專有字體（GDS Transport）不會也不該打包。
 */

import { readFile, writeFile, mkdir, readdir, stat } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const BUNDLES = path.resolve(__dirname, '..', 'bundles');

/* 桌面版 UA：Google Fonts 會依 UA 給不同格式，舊 UA 會拿到 ttf */
const UA = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) ' +
           'AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0 Safari/537.36';

const C = { g:'\x1b[32m', y:'\x1b[33m', r:'\x1b[31m', d:'\x1b[2m', b:'\x1b[1m', x:'\x1b[0m' };
const log  = (...a) => console.log(...a);
const ok   = s => log(`  ${C.g}✓${C.x} ${s}`);
const warn = s => log(`  ${C.y}⚠${C.x} ${s}`);
const err  = s => log(`  ${C.r}✗${C.x} ${s}`);
const dim  = s => log(`  ${C.d}${s}${C.x}`);

function human(bytes) {
  if (bytes < 1024) return bytes + 'B';
  if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(0) + 'KB';
  return (bytes / 1024 / 1024).toFixed(1) + 'MB';
}

async function fetchText(url) {
  const r = await fetch(url, { headers: { 'User-Agent': UA } });
  if (!r.ok) throw new Error(`HTTP ${r.status} — ${url}`);
  return r.text();
}

async function fetchBuf(url) {
  const r = await fetch(url, { headers: { 'User-Agent': UA } });
  if (!r.ok) throw new Error(`HTTP ${r.status} — ${url}`);
  return Buffer.from(await r.arrayBuffer());
}

/** 有限併發，避免一次開 105 條連線 */
async function pool(items, limit, fn) {
  const out = [];
  let i = 0;
  await Promise.all(Array.from({ length: Math.min(limit, items.length) }, async () => {
    while (i < items.length) {
      const idx = i++;
      out[idx] = await fn(items[idx], idx);
    }
  }));
  return out;
}

/** 從 fonts.css 找出 Google Fonts 的 @import 網址 */
function findImports(css) {
  const urls = [];
  const re = /@import\s+url\(\s*['"]?(https:\/\/fonts\.googleapis\.com\/css2\?[^'")]+)['"]?\s*\)/g;
  let m;
  while ((m = re.exec(css))) urls.push({ full: m[0], url: m[1] });
  return urls;
}

function familyFromUrl(url) {
  const m = /family=([^&:]+)/.exec(url);
  return m ? decodeURIComponent(m[1]).replace(/\+/g, ' ') : 'font';
}

/**
 * 把一個 @import 拆成「每個家族一個網址」。
 *
 * ⚠ 這支腳本原本只讀第一個 family= 參數，所以
 *   `?family=Manrope:wght@..&family=Inter:wght@..&family=Noto+Sans+TC:..`
 *   會把四個家族的檔案全部倒進 assets/fonts/manrope/，
 *   目錄名跟內容對不上（Emerald Terminal 踩到）。
 *   檔案能用，但之後要換掉某一個家族時完全分不出哪些檔是誰的。
 *
 * 現在改成每個 family 各發一次請求，各自一個目錄。
 */
function splitFamilies(url) {
  const u = new URL(url);
  const specs = u.searchParams.getAll('family');
  if (specs.length <= 1) return [{ url, family: familyFromUrl(url) }];
  const display = u.searchParams.get('display');
  return specs.map(spec => {
    const one = new URL('https://fonts.googleapis.com/css2');
    one.searchParams.set('family', spec);
    if (display) one.searchParams.set('display', display);
    return { url: one.toString(), family: spec.split(':')[0].replace(/\+/g, ' ') };
  });
}

function slugify(name) {
  return name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
}

/**
 * 處理一份 bundle
 * @param {string} name bundle 目錄名
 * @param {boolean} checkOnly 只檢查不修改
 */
async function embed(name, checkOnly) {
  const dir = path.join(BUNDLES, name);
  const cssPath = path.join(dir, 'tokens', 'fonts.css');

  log(`\n${C.b}【${name}】${C.x}`);

  if (!existsSync(cssPath)) { warn('沒有 tokens/fonts.css，略過'); return null; }

  let css = await readFile(cssPath, 'utf8');
  const imports = findImports(css);

  if (!imports.length) {
    const hasLocal = /@font-face/.test(css);
    dim(hasLocal ? '已是本地 @font-face 或系統字體，無需處理'
                 : '沒有 Google Fonts @import（系統字體），無需處理');
    return null;
  }

  if (checkOnly) {
    imports.flatMap(i => splitFamilies(i.url)).forEach(f => warn(`CDN: ${f.family}`));
    return { name, families: imports.flatMap(i => splitFamilies(i.url)).map(f => f.family) };
  }

  const fontsRoot = path.join(dir, 'assets', 'fonts');
  await mkdir(fontsRoot, { recursive: true });

  let totalBytes = 0;
  const blocks = [];

  /* ⚠ 一個 @import 可能帶多個 family=，要先拆開，
     否則所有家族的檔案會全部倒進第一個家族的目錄。 */
  for (const imp of imports.flatMap(i => splitFamilies(i.url))) {
    const family = imp.family;
    const slug = slugify(family);
    const outDir = path.join(fontsRoot, slug);
    await mkdir(outDir, { recursive: true });

    dim(`抓取 ${family} …`);
    let gcss;
    try { gcss = await fetchText(imp.url); }
    catch (e) { err(`${family}: ${e.message}`); continue; }

    /* 找出所有 woff2 網址（去重） */
    const urls = [...new Set(gcss.match(/https:\/\/fonts\.gstatic\.com[^)'"]+\.woff2/g) || [])];
    if (!urls.length) { err(`${family}: CSS 裡沒有 woff2 網址`); continue; }

    /* 下載，網址 → 本地檔名 */
    const map = new Map();
    let famBytes = 0;
    await pool(urls, 8, async (u) => {
      const file = path.basename(new URL(u).pathname);
      try {
        const buf = await fetchBuf(u);
        await writeFile(path.join(outDir, file), buf);
        famBytes += buf.length;
        map.set(u, `../assets/fonts/${slug}/${file}`);
      } catch (e) { err(`  ${file}: ${e.message}`); }
    });

    totalBytes += famBytes;
    ok(`${family} — ${urls.length} 檔 / ${human(famBytes)}`);

    /* 把 Google 的 CSS 改寫成指向本地檔 */
    let localCss = gcss;
    for (const [remote, local] of map) {
      localCss = localCss.split(remote).join(local);
    }
    blocks.push(
      `/* ---------- ${family} ----------\n` +
      `   ${urls.length} 個 woff2 檔，${human(famBytes)}\n` +
      `   由 embed-fonts.mjs 從 Google Fonts 下載，路徑已改為本地。\n` +
      `   ⚠ 不要手動編輯這段，重跑腳本會覆蓋。 */\n` +
      localCss.trim()
    );
  }

  if (!blocks.length) { err('沒有成功嵌入任何字型'); return null; }

  /* 移除原本的 @import，換成本地 @font-face */
  for (const imp of imports) css = css.replace(imp.full + ';', '').replace(imp.full, '');

  const header =
    '/* ==========================================================\n' +
    '   ⚠ 字型已內嵌 —— 不依賴外部 CDN\n' +
    '\n' +
    '   原本用 @import 抓 Google Fonts，但匯入 Claude Design 這類\n' +
    '   會擋外部資源的環境時會標示「缺字型」，fallback 到系統字體。\n' +
    '\n' +
    '   症狀不一定明顯：可能只是「字距看起來怪怪的」——\n' +
    '   因為字距是為原字型的字身寬度調的。\n' +
    '\n' +
    '   字型檔在 assets/fonts/，用 embed-fonts.mjs 產生。\n' +
    '   ========================================================== */\n\n' +
    blocks.join('\n\n') + '\n';

  await writeFile(cssPath, header + '\n' + css.trimStart());
  ok(`${C.b}總計 ${human(totalBytes)}${C.x} → assets/fonts/`);
  return { name, bytes: totalBytes };
}

/* ---------- main ---------- */
const args = process.argv.slice(2);
const checkOnly = args.includes('--check');
let targets = args.filter(a => !a.startsWith('--'));

if (args.includes('--all') || (!targets.length)) {
  const all = await readdir(BUNDLES, { withFileTypes: true });
  targets = all.filter(d => d.isDirectory()).map(d => d.name).sort();
}

log(`${C.b}embed-fonts${C.x} ${C.d}— ${checkOnly ? '檢查模式' : '嵌入字型'}｜${targets.length} 份${C.x}`);

const done = [];
for (const t of targets) {
  try { const r = await embed(t, checkOnly); if (r) done.push(r); }
  catch (e) { err(`${t}: ${e.message}`); }
}

log('');
if (checkOnly) {
  if (!done.length) log(`${C.g}所有 bundle 都不依賴外部字型 CDN${C.x}`);
  else {
    log(`${C.y}${done.length} 份仍在用 CDN：${C.x}`);
    done.forEach(d => log(`  ${d.name} — ${d.families.join(', ')}`));
  }
} else if (done.length) {
  const total = done.reduce((s, d) => s + (d.bytes || 0), 0);
  log(`${C.g}完成 ${done.length} 份，新增 ${human(total)} 字型檔${C.x}`);
  log(`${C.d}記得重新 zip：cd bundles && zip -rq <name>.zip <name>${C.x}`);
}
