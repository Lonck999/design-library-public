#!/usr/bin/env node
/**
 * add-theme-api.mjs — 把主題切換 API 補進缺少的 bundle
 *
 * 為什麼需要這支：
 *   colors.css 有 [data-theme] 兩套色票，但 JS 沒有 theme API、
 *   ui-kit 也沒有切換鈕 —— 等於雙主題做了一半，使用者切不動。
 *
 * ⚠ restore() 的關鍵行為：
 *   沒存過偏好時「什麼都不做」，交給 @media (prefers-color-scheme)。
 *   硬套 'dark' 會蓋掉系統偏好，設定成淺色的使用者永遠看到深色版。
 *
 * 用法：node add-theme-api.mjs <bundle>... | --all
 */

import { readFile, writeFile, readdir } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const BUNDLES = path.resolve(__dirname, '..', 'bundles');
const C = { g:'\x1b[32m', y:'\x1b[33m', d:'\x1b[2m', b:'\x1b[1m', x:'\x1b[0m' };
const log = (...a) => console.log(...a);

/** 產生 theme 物件的原始碼 */
function themeSrc(prefix, modes) {
  const [a, b] = modes;   // 例如 ['light','dark'] 或 ['dim','light']
  return `
  /* ==========================================================
     主題切換

     ⚠ restore() 在「沒存過偏好」時什麼都不做 ——
        硬寫 data-theme 會蓋掉 @media (prefers-color-scheme)，
        系統設定相反的使用者永遠看不到對應版本。
     ========================================================== */
  var theme = {
    KEY: '${prefix}-theme',
    modes: ['${a}', '${b}'],
    get: function () {
      var attr = document.documentElement.getAttribute('data-theme');
      if (attr) return attr;
      return (window.matchMedia &&
        window.matchMedia('(prefers-color-scheme: dark)').matches) ? '${b}' : '${a}';
    },
    set: function (mode) {
      document.documentElement.setAttribute('data-theme', mode);
      try { localStorage.setItem(theme.KEY, mode); } catch (e) {}
      return mode;
    },
    toggle: function () {
      return theme.set(theme.get() === '${b}' ? '${a}' : '${b}');
    },
    /* 沒存過就交給系統偏好，不要強制寫入 */
    restore: function () {
      var s = null;
      try { s = localStorage.getItem(theme.KEY); } catch (e) {}
      if (s === '${a}' || s === '${b}') return theme.set(s);
      return null;
    },
    /* 清除記憶，回到跟隨系統 */
    reset: function () {
      document.documentElement.removeAttribute('data-theme');
      try { localStorage.removeItem(theme.KEY); } catch (e) {}
    }
  };
`;
}

/* bundle → [命名空間前綴, 兩種模式] */
const CONFIG = {
  'aurora-glass':       ['ag', ['light', 'dark']],
  'cli-native':         ['cn', ['light', 'dark']],
  'conference-vivid':   ['cv', ['light', 'dark']],
  'midnight-precision': ['mp', ['light', 'dark']],
  'soft-relief':        ['sr', ['light', 'dark']]
};

async function patchBundle(name) {
  const cfg = CONFIG[name];
  if (!cfg) { log(`${C.d}—  ${name}：不在清單${C.x}`); return false; }

  const jsPath = path.join(BUNDLES, name, 'components', 'components.bundle.js');
  if (!existsSync(jsPath)) { log(`${C.y}⚠ ${name}：沒有 bundle.js${C.x}`); return false; }

  let src = await readFile(jsPath, 'utf8');
  if (/\btheme\s*:/.test(src)) { log(`${C.d}—  ${name}：已有 theme API${C.x}`); return false; }

  /* 插在 var API = { 之前 */
  const anchor = src.indexOf('  var API = {');
  if (anchor < 0) { log(`${C.y}⚠ ${name}：找不到 API 宣告位置${C.x}`); return false; }

  src = src.slice(0, anchor) + themeSrc(cfg[0], cfg[1]) + '\n' + src.slice(anchor);

  /* 把 theme 加進 API 物件 —— 插在 version 那行後面 */
  src = src.replace(/(\n\s*version:\s*'[^']*',)/, "$1\n    theme: theme,");

  await writeFile(jsPath, src);
  log(`${C.g}✓${C.x}  ${name.padEnd(22)} ${C.d}補上 theme API（${cfg[1].join(' / ')}）${C.x}`);
  return true;
}

/* ---------- main ---------- */
const args = process.argv.slice(2);
let names = args.filter(a => !a.startsWith('--'));
if (args.includes('--all') || !names.length) names = Object.keys(CONFIG);

log(`${C.b}add-theme-api${C.x} ${C.d}— ${names.length} 份${C.x}\n`);
let n = 0;
for (const x of names) if (await patchBundle(x)) n++;
log(`\n${C.b}${n}${C.x} 份已更新`);
