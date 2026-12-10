#!/usr/bin/env node
/* _sh-kit-2026-11-15.mjs — 把 components.bundle.js 產出的 markup 填進 ui-kit.html 的 <!-- C:xxx --> 標記（例頁元件一律由 bundle 產，不手寫）。
 * 可重跑；標記必須恰好 1 次（G-212⑤）；產完檢查 id 重複。
 * 用法：node scripts/_sh-kit-2026-11-15.mjs [bundle]
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path'; import { fileURLToPath } from 'node:url';
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const BD = path.join(ROOT, 'bundles', process.argv[2] || 'sticker-halo');
const S = createRequire(import.meta.url)(path.join(BD, 'components/components.bundle.js'));
const fig = (inner, cap, id) => `<figure${id ? ` id="${id}"` : ''}>${inner}<figcaption>${cap}</figcaption></figure>`;
/* 反事實示範（naive／off）是「壞掉長什麼樣」的圖，同一串字已在左邊那格念過 ⇒ aria-hidden，只留 figcaption 說明。
   ⚠ 它們的低對比是刻意的（off 版：紫墨直接壓在深紫面板上 1.55:1），不是 bundle 的缺陷 —— audit-render 的豁免只吃 aria-hidden。 */
const demo = (inner, cap, id) => fig(`<div aria-hidden="true">${inner}</div>`, cap, id);
const BLOCKS = {
  Trio: [
    fig(S.Puffy({ text: 'Bubble Tea', level: 'p' }), '兩層：外描邊', 'trio-halo'),
    demo(S.Puffy({ text: 'Bubble Tea', level: 'p', halo: 'naive' }), 'naive：描邊吃進字', 'trio-naive'),
    demo(S.Puffy({ text: 'Bubble Tea', level: 'p', halo: 'off' }), 'off：沒有光暈', 'trio-off'),
  ].join('\n    '),
  Cards: [
    S.Card({ title: 'Lip Gloss', badges: [['Glossiness', 'Very']], text: 'Your terminal style and layout toolkit.' }),
    S.Card({ title: 'Harmonica', badges: [['Smooth', 'Very']], text: 'A physics-based animation toolkit.' }),
    S.Card({ title: 'Lip Gloss', badges: [['Halo', 'Off']], text: '反事實：光暈關掉。', halo: 'off' }),
  ].join('\n    '),
  Inks: [
    fig(S.Puffy({ text: 'gum', level: 'p', size: 'puff' }), 'puff · violet（預設）', 'ink-violet'),
    fig(S.Puffy({ text: 'Skate', level: 'p', size: 'puff', ink: 'deep' }), 'puff · deep（墨色＝面板色 ⇒ 挖空）', 'ink-deep'),
    fig(S.Puffy({ text: 'Glow', level: 'p', size: 'puff', ink: 'night' }), 'puff · night', 'ink-night'),
  ].join('\n    '),
  Buttons: [S.Button({ text: 'Buckle Up' }), S.Button({ text: 'Get Crush', href: '#' })].join('\n    '),
};
const f = path.join(BD, 'examples/ui-kit.html');
let t = readFileSync(f, 'utf8');
for (const [k, html] of Object.entries(BLOCKS)) {
  const re = new RegExp(`<!-- C:${k} -->(?:[\\s\\S]*?<!-- /C:${k} -->)?`);
  const n = t.split(`<!-- C:${k} -->`).length - 1;
  if (n !== 1) { console.error(`標記 C:${k} 出現 ${n} 次（必須恰好 1 次）`); process.exit(1); }
  t = t.replace(re, `<!-- C:${k} -->\n    ${html}\n    <!-- /C:${k} -->`);
}
const ids = [...t.matchAll(/ id="([^"]+)"/g)].map(m => m[1]); const dup = ids.filter((x, i) => ids.indexOf(x) !== i);
if (dup.length) { console.error('例頁 id 重複：' + [...new Set(dup)].join(', ')); process.exit(1); }
writeFileSync(f, t);
console.log('filled', Object.keys(BLOCKS).join(', '));
