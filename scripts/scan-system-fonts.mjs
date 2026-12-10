#!/usr/bin/env node
/**
 * scan-system-fonts.mjs — 找出 font-family 裡的具名系統字體
 *
 * 為什麼需要這支：
 *   Claude Design 會把 font-family 裡「每一個具名字型」都當成需要上傳的
 *   品牌字型，包括 PingFang TC 這種系統內建、根本無法散布的字體。
 *   症狀：Missing brand fonts: PingFang TC (--font-body) …
 *
 * 關鍵洞見：
 *   system-ui / ui-monospace / ui-sans-serif 這些泛型名稱，
 *   在各平台本來就會解析到正確的系統字體：
 *     macOS   system-ui → SF Pro / PingFang TC
 *     Windows system-ui → Segoe UI / 微軟正黑體
 *   所以再列 "PingFang TC"、"Microsoft JhengHei" 是多餘的，
 *   拿掉不會有任何視覺損失，卻能消掉警示。
 *
 * 用法：node scan-system-fonts.mjs [--fix]
 */

import { readFile, writeFile, readdir } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const BUNDLES = path.resolve(__dirname, '..', 'bundles');

const C = { g:'\x1b[32m', y:'\x1b[33m', r:'\x1b[31m', d:'\x1b[2m', b:'\x1b[1m', x:'\x1b[0m' };
const log = (...a) => console.log(...a);

/**
 * 具名系統字體清單 —— 這些「不該」出現在 font-family 裡，
 * 因為對應的泛型名稱已經涵蓋，列出來只會被誤判成品牌字型。
 */
const SYSTEM_FONTS = {
  /* 中日韓無襯線：system-ui 已涵蓋 */
  'PingFang TC': 'system-ui',
  'PingFang SC': 'system-ui',
  'Microsoft JhengHei': 'system-ui',
  'Microsoft YaHei': 'system-ui',
  'Hiragino Sans': 'system-ui',
  'Heiti TC': 'system-ui',

  /* 西文無襯線：system-ui 已涵蓋 */
  '-apple-system': null,          // 這個是關鍵字不是字型名，通常不會被誤判
  'BlinkMacSystemFont': 'system-ui',
  'Segoe UI': 'system-ui',
  'Helvetica Neue': 'system-ui',
  'Roboto': null,                 // Android 系統字體，但也是 Google Font，看情境

  /* 等寬：ui-monospace 已涵蓋 */
  'SF Mono': 'ui-monospace',
  'SFMono-Regular': 'ui-monospace',
  'Menlo': 'ui-monospace',
  'Monaco': 'ui-monospace',
  'Consolas': 'ui-monospace',
  'Liberation Mono': 'ui-monospace',
  'Courier New': 'ui-monospace',
  'Noto Sans Mono CJK TC': 'ui-monospace',
  'Noto Sans Mono CJK SC': 'ui-monospace',
};

/** 泛型名稱，永遠安全 */
const GENERIC = new Set([
  'system-ui', 'ui-monospace', 'ui-sans-serif', 'ui-serif', 'ui-rounded',
  'sans-serif', 'serif', 'monospace', 'cursive', 'fantasy',
  'inherit', 'initial', 'unset', '-apple-system'
]);

function parseStack(value) {
  return value.split(',').map(s => s.trim().replace(/^['"]|['"]$/g, '')).filter(Boolean);
}

async function scanBundle(name, fix) {
  const dir = path.join(BUNDLES, name);
  const cssPath = path.join(dir, 'tokens', 'fonts.css');
  if (!existsSync(cssPath)) return null;

  let css = await readFile(cssPath, 'utf8');

  /* 找出所有 --font-* 變數宣告（可能跨行） */
  const varRe = /(--font-[\w-]+)\s*:\s*([^;]+);/g;
  const findings = [];
  let m;
  while ((m = varRe.exec(css))) {
    const [, varName, rawValue] = m;
    const stack = parseStack(rawValue.replace(/\s+/g, ' '));
    const flagged = stack.filter(f =>
      !GENERIC.has(f) && Object.prototype.hasOwnProperty.call(SYSTEM_FONTS, f));
    if (flagged.length) {
      findings.push({ varName, full: m[0], rawValue, stack, flagged });
    }
  }

  if (!findings.length) return { name, clean: true };

  log(`\n${C.b}【${name}】${C.x}`);
  findings.forEach(f => {
    log(`  ${C.y}${f.varName}${C.x}`);
    log(`    ${C.d}目前：${f.stack.join(', ')}${C.x}`);
    log(`    ${C.r}會被誤判：${f.flagged.join(', ')}${C.x}`);
  });

  if (!fix) return { name, findings };

  /* 修正：移除具名系統字體，確保泛型名稱存在 */
  for (const f of findings) {
    const kept = f.stack.filter(x => !f.flagged.includes(x));
    /* 確保至少有一個泛型名稱兜底 */
    const needGeneric = [...new Set(f.flagged.map(x => SYSTEM_FONTS[x]).filter(Boolean))];
    for (const g of needGeneric) {
      if (!kept.includes(g)) {
        /* 泛型放在自訂字型之後、最終 fallback 之前 */
        const lastGenericIdx = kept.findIndex(x => ['sans-serif','serif','monospace'].includes(x));
        if (lastGenericIdx >= 0) kept.splice(lastGenericIdx, 0, g);
        else kept.push(g);
      }
    }
    const rebuilt = kept.map(x => GENERIC.has(x) || /^[a-z-]+$/.test(x) ? x : `'${x}'`).join(', ');
    const replacement = `${f.varName}: ${rebuilt};`;
    css = css.replace(f.full, replacement);
    log(`    ${C.g}改為：${rebuilt}${C.x}`);
  }

  await writeFile(cssPath, css);
  return { name, fixed: findings.length };
}

/* ---------- main ---------- */
const fix = process.argv.includes('--fix');
const all = await readdir(BUNDLES, { withFileTypes: true });
const names = all.filter(d => d.isDirectory()).map(d => d.name).sort();

log(`${C.b}scan-system-fonts${C.x} ${C.d}— ${fix ? '修正模式' : '檢查模式'}｜${names.length} 份${C.x}`);

const results = [];
for (const n of names) {
  const r = await scanBundle(n, fix);
  if (r && !r.clean) results.push(r);
}

log('');
if (!results.length) {
  log(`${C.g}所有 bundle 的 font-family 都乾淨${C.x}`);
} else if (fix) {
  log(`${C.g}修正 ${results.length} 份${C.x}`);
  log(`${C.d}記得重新 zip${C.x}`);
} else {
  log(`${C.y}${results.length} 份含具名系統字體，會被誤判為缺字型${C.x}`);
  log(`${C.d}執行 node scan-system-fonts.mjs --fix 修正${C.x}`);
}
