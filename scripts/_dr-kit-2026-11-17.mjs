#!/usr/bin/env node
/* _dr-kit-2026-11-17.mjs — 把 components.bundle.js 產出的 markup 填進 ui-kit.html 的 <!-- C:xxx --> 標記（例頁元件一律由 bundle 產，不手寫）。
 * 可重跑；標記必須恰好 1 次（G-212⑤）；同一元件要兩份就呼叫兩次（G-213④）；產完檢查 id 重複。
 * 用法：node scripts/_dr-kit-2026-11-17.mjs [bundle]   （負向控制會傳 /tmp 下的副本路徑或 bundle 名）
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path'; import { fileURLToPath } from 'node:url';
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const arg = process.argv[2] || 'device-rule';
const BD = arg.includes('/') ? arg : path.join(ROOT, 'bundles', arg);
const S = createRequire(import.meta.url)(path.join(BD, 'components/components.bundle.js'));

const themeBlock = sfx => [
  `<div class="deck">`,
  S.Card({ title: 'Cycles', text: '自動排程的兩週衝刺，未完成的議題順延。' }),
  S.Card({ title: 'Triage', text: '新進議題先進收件匣，指派後才進看板。' }),
  `</div>`,
  S.Frame({ title: 'Initiatives', body: S.List([
    ['ENG-2141', 'Hairline token for inset layers', 'In Progress', 'KL'],
    ['ENG-2138', 'Drop literal .5px in avatar ring', 'Todo', 'MS'],
    ['ENG-2120', 'Forced-colors: hairline back to 1px', 'Done', 'JT'],
  ]) }),
  `<div class="inline">`,
  S.Button({ text: 'Get started' }),
  S.Button({ text: 'Contact sales', variant: 'secondary' }),
  S.Badge({ text: 'Agent', ring: true }),
  S.Badge({ text: 'Beta' }),
  S.Avatar({ initials: 'LN', label: 'Linear' }),
  `</div>`,
  S.Input({ id: 'title-' + sfx, label: 'Issue title', placeholder: 'e.g. Fix hairline on 3x screens' }),
].join('\n      ');

const BLOCKS = {
  Header: S.Header({ brand: 'Device Rule', links: [['Product', '#'], ['Method', '#'], ['Changelog', '#']] }),
  Weights: [
    `<figure id="w-hair">${S.Rule({ weight: 'hairline' })}<figcaption>--dr-hairline · 1 裝置像素</figcaption></figure>`,
    `<figure id="w-rule">${S.Rule({ weight: 'rule' })}<figcaption>--dr-rule · 1 CSS px</figcaption></figure>`,
  ].join('\n    '),
  Dark: themeBlock('dark'),
  Light: themeBlock('light'),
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
