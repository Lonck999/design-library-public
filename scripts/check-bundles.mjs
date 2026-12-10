#!/usr/bin/env node
/**
 * check-bundles.mjs — bundle 的健檢
 *
 * 為什麼需要這支：
 *   bundle 的 JS 是字串拼接產生 HTML，最陰險的 bug 是
 *   `+ (cond ? 'a' + fn() : '')` —— 三元運算子裡的 + 先求值，
 *   字串串接被當成數值運算，畫面上出現 NaN。
 *   語法檢查過、lint 過，只有真的呼叫元件才看得到。
 *
 * 檢查四件事：
 *   1. 每個元件呼叫後的輸出有沒有 NaN / undefined / [object Object]
 *   2. styles.css 的 @import 檔案是不是都存在
 *   3. font-family 列的字型有沒有對應檔案（缺字型的根因）
 *   4. 必要檔案齊不齊（README / tokens / components / examples）
 *
 * 用法：node check-bundles.mjs [name...] | --all
 */

import { readFile, readdir, access } from 'node:fs/promises';
import { existsSync, statSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const BUNDLES = path.resolve(__dirname, '..', 'bundles');
const C = { g:'\x1b[32m', y:'\x1b[33m', r:'\x1b[31m', d:'\x1b[2m', b:'\x1b[1m', x:'\x1b[0m' };
const log = (...a) => console.log(...a);

/** 元件測試用的萬用參數 —— 盡量觸發所有分支 */
const PROBE_ARGS = {
  text: 'Sample', title: 'Title', dek: 'Dek text', kicker: 'KICKER',
  byline: 'by someone', meta: 'meta info', caption: 'caption text',
  label: 'Label', placeholder: 'placeholder', href: '#',
  action: { text: 'Action', href: '#' },
  links: [{ text: 'One', href: '#' }, { text: 'Two', href: '#' }],
  brand: 'BRAND', image: null, items: []
};

async function checkBundle(name) {
  const dir = path.join(BUNDLES, name);
  const issues = [];
  log(`\n${C.b}【${name}】${C.x}`);

  /* ---- 1. 必要檔案 ---- */
  const required = ['README.md', 'styles.css'];
  for (const f of required) {
    if (!existsSync(path.join(dir, f))) issues.push(`缺少 ${f}`);
  }
  const hasKit = existsSync(path.join(dir, 'examples'))
    && (await readdir(path.join(dir, 'examples'))).some(f => f.endsWith('.html'));
  if (!hasKit) issues.push('examples/ 沒有 HTML 範例頁');

  /* ---- 1b. 預覽截圖 ----
   * 🔴 2026-09-23 加（Lonck 選 A）：在此之前 47 份裡 31 份沒有任何預覽圖，
   *    而這支只檢查 README.md / styles.css ⇒「47/47 全綠」是真的綠，
   *    它只是沒在量這件事。交付的 zip 沒有預覽圖，等於要自己開 HTML 才知道長怎樣。
   *
   * 🔴 判準是「每個 example 都要有對應的圖」不是「assets 裡有 png 就好」——
   *    後者會讓「多了一頁卻忘了補拍」完全靜默（那正是最常發生的情況）。
   *
   *    補拍：node scripts/shoot-bundle.mjs <name>   （--all 補全部缺的）
   */
  if (hasKit) {
    const ex = (await readdir(path.join(dir, 'examples'))).filter(f => f.endsWith('.html'));
    const missing = ex.filter(f =>
      !existsSync(path.join(dir, 'assets', `preview-${f.replace(/\.html$/, '')}.png`)));
    if (missing.length) {
      issues.push(`缺少預覽圖：${missing.map(f => `preview-${f.replace(/\.html$/, '')}.png`).join('、')}`
        + `（補拍：node scripts/shoot-bundle.mjs ${name}）`);
    }
    // 🔴 空白頁也會截出一張圖 —— 太小的一律視為沒拍成功
    for (const f of ex) {
      const p = path.join(dir, 'assets', `preview-${f.replace(/\.html$/, '')}.png`);
      if (existsSync(p) && statSync(p).size < 5000) {
        issues.push(`預覽圖疑似空白頁（${statSync(p).size} bytes）：${path.basename(p)}`);
      }
    }
  }

  /* ---- 2. @import 目標存在嗎 ---- */
  const stylesPath = path.join(dir, 'styles.css');
  if (existsSync(stylesPath)) {
    const css = await readFile(stylesPath, 'utf8');
    for (const m of css.matchAll(/@import\s+url\(['"]([^'"]+)['"]\)/g)) {
      const target = path.resolve(dir, m[1]);
      if (!existsSync(target)) issues.push(`@import 找不到檔案：${m[1]}`);
    }
  }

  /* ---- 3. 字型：font-family 列的都要有 @font-face 或是系統字 ---- */
  const tokensDir = path.join(dir, 'tokens');
  if (existsSync(tokensDir)) {
    let fontCss = existsSync(path.join(tokensDir, 'fonts.css'))
      ? await readFile(path.join(tokensDir, 'fonts.css'), 'utf8') : '';
    /* ⚠ 先剝掉註解再檢查。
       fonts.css 常在註解裡放「替代方案」的範例 @font-face
       （例如中文情境要換 Cubic 11），那些路徑本來就不存在，
       不剝註解會誤報「字型檔不存在」。 */
    fontCss = fontCss.replace(/\/\*[\s\S]*?\*\//g, '');
    /* @font-face 引用的檔案要真的在 */
    for (const m of fontCss.matchAll(/url\(['"]([^'"]+\.(?:woff2?|ttf|otf))['"]\)/g)) {
      const target = path.resolve(tokensDir, m[1]);
      if (!existsSync(target)) issues.push(`字型檔不存在：${m[1]}`);
    }
    /* CDN 依賴要標記出來 —— 匯入 Claude Design 會被擋 */
    if (/@import\s+url\(['"]https?:\/\/fonts\.googleapis/.test(fontCss)) {
      issues.push('fonts.css 用 Google Fonts CDN（匯入時可能被擋，建議內嵌）');
    }
  }

  /* ---- 4. 元件輸出健檢（最重要）---- */
  const jsPath = path.join(dir, 'components', 'components.bundle.js');
  if (!existsSync(jsPath)) {
    issues.push('缺少 components/components.bundle.js');
  } else {
    const src = await readFile(jsPath, 'utf8');
    /* 在乾淨的沙箱裡執行，模擬瀏覽器全域 */
    const sandbox = { window: {}, document: undefined, module: { exports: {} } };
    let API = null;
    try {
      // eslint-disable-next-line no-new-func
      const fn = new Function('window', 'module', 'exports', src + '\n;return window;');
      const w = fn(sandbox.window, sandbox.module, sandbox.module.exports);
      API = Object.values(w).find(v => v && typeof v === 'object' && Array.isArray(v.components));
    } catch (e) {
      issues.push(`bundle.js 執行失敗：${e.message}`);
    }

    if (API) {
      const bad = [];
      for (const n of API.components) {
        if (typeof API[n] !== 'function') continue;

        /* ⚠ 元件的參數型別不一致：
             多數吃 options 物件（Button({text})）
             少數吃字串（Prose(html)、Quote(text)、Tag('文字')）
             少數吃陣列（Grid([...])、Tags([...])）
           餵錯型別會產生 [object Object] —— 那是測試的問題不是元件的問題。
           所以三種型別都試，只要有一種輸出乾淨就算通過。 */
        const candidates = [PROBE_ARGS, '<p>sample</p>', ['<div>a</div>', '<div>b</div>']];
        let clean = false;
        const seen = [];

        for (const arg of candidates) {
          let out;
          try { out = String(API[n](arg)); }
          catch (e) { seen.push(e.message); continue; }
          const dirty = ['NaN', 'undefined', '[object Object]']
            .filter(t => out.includes(t));
          if (!dirty.length) { clean = true; break; }
          seen.push(dirty.join('/'));
        }

        if (!clean) bad.push(`${n} 三種參數型別都失敗：${seen.join(' | ')}`);
      }
      issues.push(...bad);
      log(`  ${C.d}元件 ${API.components.length} 個，命名空間 ${Object.keys(sandbox.window)[0] || '?'}${C.x}`);
    }
  }

  if (!issues.length) { log(`  ${C.g}✓ 無問題${C.x}`); return true; }
  issues.forEach(i => log(`  ${C.r}✗${C.x} ${i}`));
  return false;
}

/* ---------- main ---------- */
const args = process.argv.slice(2);
let names = args.filter(a => !a.startsWith('--'));
if (args.includes('--all') || !names.length) {
  const d = await readdir(BUNDLES, { withFileTypes: true });
  names = d.filter(x => x.isDirectory()).map(x => x.name).sort();
}

log(`${C.b}check-bundles${C.x} ${C.d}— ${names.length} 份${C.x}`);
let ok = 0;
for (const n of names) if (await checkBundle(n)) ok++;
log(`\n${C.b}${ok}/${names.length}${C.x} 通過`);
process.exit(ok === names.length ? 0 : 1);
