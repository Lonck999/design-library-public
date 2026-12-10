#!/usr/bin/env node
/**
 * _lc-css-lint.js — 擋下「註解結構壞掉」與「註解裡的裸宣告」
 *
 * ============================================================
 * 為什麼需要這支（2026-09-18 實際踩到）
 *
 * 我在 styles.css 的說明區塊裡寫了 `/* 0-1-0 *\/` 想標註特異性。
 * 但 **CSS 註解不能嵌套** —— 註解在**第一個** `*\/` 就結束了，
 * 於是後面的中文說明整段掉到註解外面，變成無效 CSS。
 *
 * 🔴 最危險的是它不會報錯：瀏覽器丟掉壞掉的規則就繼續跑，
 * 頁面只是少了樣式，看起來像「CSS 沒寫好」而不是「檔案壞了」。
 *
 * ============================================================
 * 🔴 判準修正（第一版寫錯，2026-09-18 當天修）
 *
 * 第一版的檢查是「註解內文出現 /*」→ **那是錯的判準**。
 * 註解裡出現 `/*` 完全無害（它只是文字，CSS 不會去嵌套它）。
 * 真正造成傷害的是**提前出現的 `*\/`**。
 *
 * 實證：這個錯判把 `quiet-editorial` 報成壞的，
 * 原因是它的說明表格裡有一行 `| /product/* | 1440px … |`
 * —— 那個 `/*` 是網址路徑的一部分，檔案完全正常。
 *
 * 改用**看結果不看原因**的判準：
 *   把註解全部剝掉之後，剩下的內容裡還有沒有中文？
 *   有 → 說明文字掉到註解外面了 → 註解結構一定壞了。
 *
 * 這個判準對本 repo 特別可靠，因為所有說明文字都是中文，
 * 而 CSS 語法本身不含中文（字型名稱例外，已白名單處理）。
 * ============================================================
 *
 * 用法：
 *   node _lc-css-lint.js <bundle 名稱>…
 *   node _lc-css-lint.js --all
 *
 * exit 0 = 全過，exit 1 = 有問題
 */

const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');
const BUNDLES = path.join(ROOT, 'bundles');

const C = { g: '\x1b[32m', r: '\x1b[31m', y: '\x1b[33m', d: '\x1b[2m', x: '\x1b[0m' };

/* 依 CSS 真實語意剝註解：註解在第一個 *\/ 結束。
   回傳 { stripped, comments, unterminated } —— stripped 保留換行以便算行號。 */
function stripComments(src) {
  let out = '';
  const comments = [];
  let unterminated = null;
  let i = 0;
  while (i < src.length) {
    if (src.startsWith('/*', i)) {
      const end = src.indexOf('*/', i + 2);
      if (end === -1) {
        unterminated = src.slice(0, i).split('\n').length;
        /* 未閉合：其後全部視為註解 */
        out += src.slice(i).replace(/[^\n]/g, ' ');
        break;
      }
      const body = src.slice(i, end + 2);
      comments.push({ line: src.slice(0, i).split('\n').length, text: src.slice(i + 2, end) });
      /* 用空白取代註解，換行保留 → 行號不會跑掉 */
      out += body.replace(/[^\n]/g, ' ');
      i = end + 2;
    } else {
      out += src[i];
      i++;
    }
  }
  return { stripped: out, comments, unterminated };
}

/* 中文字（含全角標點）—— CSS 語法不含這些 */
const CJK = /[\u3000-\u303f\u3400-\u4dbf\u4e00-\u9fff\uff00-\uffef]/;

/* 字型名稱等合法的 CJK 用法：出現在引號內，或 font-family 那一行 */
function cjkIsLegit(line) {
  const t = line.trim();
  if (/font-family|font|local\(|src\s*:/i.test(t)) return true;
  /* 整行的 CJK 全都包在引號裡 → 合法（如 "Noto Sans TC"、'思源黑體'） */
  const stripQuoted = t.replace(/(["'])(?:\\.|(?!\1)[^\\])*\1/g, '');
  return !CJK.test(stripQuoted);
}

/* G-15：註解裡的裸宣告（會被 verify.mjs 當成真的樣式） */
const DECL = /^\s*(-{2}[a-z0-9-]+|[a-z-]{3,})\s*:\s*[^;{}]+;\s*$/i;

function checkFile(file) {
  const src = fs.readFileSync(file, 'utf8');
  const problems = [];
  const { stripped, comments, unterminated } = stripComments(src);

  if (unterminated !== null) {
    problems.push({
      line: unterminated,
      kind: '未閉合註解',
      detail: '/* 沒有對應的結束符，其後全部被吃掉',
    });
  }

  /* 🔴 主判準：剝掉註解後還有中文 → 說明文字掉到註解外 */
  stripped.split('\n').forEach((ln, idx) => {
    if (CJK.test(ln) && !cjkIsLegit(ln)) {
      problems.push({
        line: idx + 1,
        kind: '註解結構壞掉',
        detail: `說明文字掉到註解外：${ln.trim().slice(0, 42)}`,
      });
    }
  });

  /* 括號平衡（註解剝掉後才算才準確） */
  const open = (stripped.match(/\{/g) || []).length;
  const close = (stripped.match(/\}/g) || []).length;
  if (open !== close) {
    problems.push({
      line: 0,
      kind: '大括號不平衡',
      detail: `{ ×${open} vs } ×${close}`,
    });
  }

  /* G-15 裸宣告 */
  for (const c of comments) {
    c.text.split('\n').forEach((ln, idx) => {
      if (DECL.test(ln)) {
        problems.push({
          line: c.line + idx,
          kind: '註解內裸宣告(G-15)',
          detail: ln.trim().slice(0, 55),
        });
      }
    });
  }
  return problems;
}

function bundleFiles(dir) {
  const out = [];
  (function walk(d) {
    for (const e of fs.readdirSync(d, { withFileTypes: true })) {
      const p = path.join(d, e.name);
      if (e.isDirectory()) walk(p);
      else if (e.name.endsWith('.css')) out.push(p);
    }
  })(dir);
  return out;
}

const argv = process.argv.slice(2);
const strict = argv.includes('--strict');       /* 連 G-15 裸宣告也算失敗 */
const names = argv.filter(a => !a.startsWith('--'));

let targets;
if (argv.includes('--all') || names.length === 0) {
  targets = fs.readdirSync(BUNDLES, { withFileTypes: true })
    .filter(e => e.isDirectory()).map(e => e.name).sort();
} else {
  targets = names;
}

/* 分級：註解結構壞掉 / 未閉合 / 括號不平衡 = 真的壞了（fatal）
         G-15 裸宣告 = 該修但不致命（warn） */
const FATAL = new Set(['註解結構壞掉', '未閉合註解', '大括號不平衡']);

let fatalBundles = 0, warnBundles = 0, checked = 0;
for (const name of targets) {
  const dir = path.join(BUNDLES, name);
  if (!fs.existsSync(dir) || !fs.statSync(dir).isDirectory()) continue;
  const files = bundleFiles(dir);
  const fatals = [], warns = [];
  for (const f of files) {
    checked++;
    for (const p of checkFile(f)) {
      const rec = { file: path.relative(dir, f), ...p };
      (FATAL.has(p.kind) ? fatals : warns).push(rec);
    }
  }
  if (fatals.length) {
    fatalBundles++;
    console.log(`${C.r}✗ FATAL${C.x} ${name}`);
    fatals.slice(0, 6).forEach(h =>
      console.log(`    ${h.file}:${h.line}  ${C.r}${h.kind}${C.x}  ${C.d}${h.detail}${C.x}`));
  } else if (warns.length) {
    warnBundles++;
    console.log(`${C.y}⚠ WARN ${C.x} ${name} ${C.d}(${warns.length} 處 G-15 裸宣告)${C.x}`);
    warns.slice(0, 3).forEach(h =>
      console.log(`    ${h.file}:${h.line}  ${C.d}${h.detail}${C.x}`));
  } else {
    console.log(`${C.g}✓${C.x} ${name} ${C.d}(${files.length} 個 css)${C.x}`);
  }
}

/* 🔴 2026-09-19：指定了目標卻一個檔案都沒檢查 → 一定是叫錯了，不是「全過」。
   實際踩到：傳路徑（bundles/layer-ladder）而不是名稱（layer-ladder），
   `continue` 靜默跳過，輸出「檢查 0 個 css 檔 / FATAL: 0」並 exit 0 ——
   看起來跟真的通過一模一樣。
   ⚠ 這正是本 repo 反覆在防的沉默失敗（G-9：跑過但沒東西要看得出來）。 */
if (names.length && checked === 0) {
  console.log(`\n${C.r}✗ 指定了 ${names.length} 個目標，但一個 css 都沒檢查到。${C.x}`);
  console.log(`  ${C.d}引數要給 bundle 名稱，不是路徑：${C.x}`);
  console.log(`  ${C.d}  ✓ node _lc-css-lint.js layer-ladder${C.x}`);
  console.log(`  ${C.d}  ✗ node _lc-css-lint.js bundles/layer-ladder${C.x}`);
  const missing = names.filter(n => !fs.existsSync(path.join(BUNDLES, n)));
  if (missing.length) console.log(`  ${C.d}找不到：${missing.join(', ')}${C.x}`);
  process.exit(2);
}

console.log(`\n檢查 ${checked} 個 css 檔`);
console.log(`  ${fatalBundles ? C.r : C.g}FATAL（註解結構／括號）: ${fatalBundles}${C.x}`);
console.log(`  ${C.y}WARN（G-15 裸宣告，既有技術債）: ${warnBundles}${C.x}`);
process.exit(fatalBundles || (strict && warnBundles) ? 1 : 0);
