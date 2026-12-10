#!/usr/bin/env node
/* _ti-kit-2026-11-20.mjs — 把 components.bundle.js 產出的 markup 填進 ui-kit.html 的 <!-- C:xxx --> 標記（例頁元件一律由 bundle 產，不手寫）。
 * 從 _di-kit-2026-11-19.mjs 複製外殼。可重跑；標記必須恰好 1 次（G-212⑤）；產完檢查 id 重複。
 * ⚠ 例外：「底線跟著字色走」那一列（#tints）是手寫的（三個只寫 color 的 class）—— 它要示範「只改 color」，元件刻意不收顏色參數。
 * 用法：node scripts/_ti-kit-2026-11-20.mjs [bundle 名或路徑]   （負向控制每個植入後都要重產，G-215④）
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path'; import { fileURLToPath } from 'node:url';
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const arg = process.argv[2] || 'tint-inline';
const BD = arg.includes('/') ? arg : path.join(ROOT, 'bundles', arg);
const req = createRequire(import.meta.url); const P = path.join(BD, 'components/components.bundle.js');
delete req.cache?.[P];
const S = req(P);

const article = sfx => [
  S.Header({ brand: 'Master.dev', accent: 'Blog', items: ['課程', '文章', '電子報'] }),
  S.Prose({ id: 'prose-' + sfx, byline: ['作者 ', { link: '某位作者', href: '#a' }, '・2026-11-20'], blocks: [
    { h2: '行內連結' },
    { p: ['夾在句子裡的連結畫底線，底線色是', { link: '連結字色的淡版', href: '#c' }, '；字色一換，', { link: '底線自動跟著換', href: '#u' }, '，不必另外補 token。'] },
    { ul: [
      ['粗細預設 1px，作用中 2px，見 ', { link: '底線粗細', href: '#b' }, '。'],
      ['偏移用 ', { code: '.16em' }, '，跟字級一起長。'],
    ] },
    { code: '.ti-link {\n  text-decoration-color: color-mix(in oklch, currentColor 45%, transparent);\n}' },
    { p: ['滑過或用 Tab 走到', { link: '這顆連結', href: '#n' }, '時，字退回正文色，底線變實心加粗 —— 顏色從字移到線。'] },
  ] }),
  S.Credits({ parts: ['本站由 ', { link: '贊助者甲', href: '#s1' }, ' 與 ', { link: '贊助者乙', href: '#s2' }, ' 支持。'] }),
].join('\n    ');

const BLOCKS = {
  Sizes: [16, 24, 32].map(px => S.Prose({ id: 'sz-' + px, size: px, blocks: [{ p: [`${px}px：`, { link: '底線偏移跟著字級', href: '#s' + px }, '長。'] }] })).join('\n    '),
  Light: article('light'),
  Dark: article('dark'),
  Exceptions: [
    S.Tags({ items: ['CSS', 'Interop', 'margin-trim', 'random()'] }),
    S.Cards({ items: [{ title: '五個讓文字排版更輕鬆的 CSS 值', meta: '標題連結：預設無底線' }, { title: '用現代 CSS 畫圖表', meta: 'hover 才出現底線' }] }),
    S.Button({ text: '看所有課程' }),
  ].join('\n  '),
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
