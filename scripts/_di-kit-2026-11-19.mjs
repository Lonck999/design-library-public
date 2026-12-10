#!/usr/bin/env node
/* _di-kit-2026-11-19.mjs — 把 components.bundle.js 產出的 markup 填進 ui-kit.html 的 <!-- C:xxx --> 標記（例頁元件一律由 bundle 產，不手寫）。
 * 從 _ss-kit-2026-11-18.mjs 複製外殼。可重跑；標記必須恰好 1 次（G-212⑤）；同一元件要兩份就呼叫兩次（G-213④）；產完檢查 id 重複。
 * 用法：node scripts/_di-kit-2026-11-19.mjs [bundle 名或路徑]   （負向控制每個植入後都要重產，G-215④）
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path'; import { fileURLToPath } from 'node:url';
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const arg = process.argv[2] || 'dash-inline';
const BD = arg.includes('/') ? arg : path.join(ROOT, 'bundles', arg);
const req = createRequire(import.meta.url); const P = path.join(BD, 'components/components.bundle.js');
delete req.cache?.[P];
const S = req(P);

const article = sfx => [
  S.Breadcrumb({ items: ['設計系統', '基礎', '互動', '連結'], label: '麵包屑 ' + sfx }),
  `<div class="layout">`,
  S.Nav({ label: '章節 ' + sfx, items: ['總覽', '連結', '焦點指示'], current: 1 }),
  S.Prose({ id: 'prose-' + sfx, blocks: [
    { h2: '行內連結' },
    { p: ['夾在段落或清單項目裡、旁邊有非連結文字的連結，一律畫虛線底線；', { link: '連結顏色 token', href: '#c' }, ' 決定字色，', { link: '底線色', href: '#u' }, ' 比字色低一階。'] },
    { ul: [
      ['底線粗細固定 1px，見 ', { link: '邊框寬度', href: '#b' }, '。'],
      ['偏移用 ', { code: 'max(5px, .28em)' }, '，大字會跟著長。'],
    ] },
    { p: ['需要說明的時候，', { link: '開一個新段落', href: '#n' }, '比把整句話做成連結好。按 ', { kbd: 'Tab' }, ' 走到連結時，底線與 hover 一樣，外加焦點框。'] },
  ] }),
  `</div>`,
  S.Cta({ text: '看完整規範' }),
].join('\n      ');

const BLOCKS = {
  Sizes: [16, 24, 32].map(px => S.Prose({ id: 'sz-' + px, size: px, blocks: [{ p: [`${px}px：`, { link: '底線偏移跟著字級', href: '#s' + px }, '長。'] }] })).join('\n    '),
  Light: article('light'),
  Dark: article('dark'),
  Exceptions: [
    S.LinkCard({ title: '相關資源', items: ['顏色 token', '焦點指示', '無障礙檢查表'] }),
    S.LinkCard({ title: '元件', items: ['按鈕', 'CTA', '導覽'] }),
    `<section class="di-card"><h3 class="di-card__title">行動</h3><p class="note">卡片裡只有一個行動時，用 CTA：箭頭就是可點線索，不需要底線。</p>${S.Cta({ text: '開始使用' })}</section>`,
  ].join('\n    '),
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
