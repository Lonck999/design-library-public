#!/usr/bin/env node
/* _ft-kit-2026-11-14.mjs — 把 components.bundle.js 產出的 markup 填進 ui-kit.html 的 <!-- C:xxx --> 標記（例頁元件一律由 bundle 產，不手寫）。
 * 可重跑：已填過的區塊以 <!-- C:xxx --> … <!-- /C:xxx --> 包住，重跑會整段換掉。標記必須恰好 1 次（G-212⑤）。
 * 用法：node scripts/_ft-kit-2026-11-14.mjs [bundle]
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path'; import { fileURLToPath } from 'node:url';
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const BD = path.join(ROOT, 'bundles', process.argv[2] || 'flyover-tier');
const FT = createRequire(import.meta.url)(path.join(BD, 'components/components.bundle.js'));
const ITEMS = ['最新', '最熱門', '價格低到高', '價格高到低'];
const stage = (id, zAlias) => [
  FT.Header({ brand: 'Salt-style app', actions: ['說明'] }),
  FT.Dialog({ title: '匯出報表', body: '<p style="margin:0 0 .75rem">選擇排序方式後匯出。</p>' + FT.Button({ text: '排序方式 ▾', controls: id, expanded: true }) }),
  FT.Overlay({ id, items: ITEMS, selected: 1, open: true, zAlias, label: '排序方式' }),
].join('\n      ');
/* 🔴 兩欄各產一次：同一份字串塞兩次 ⇒ 兩個 ul 同 id（11-14 Claude 讀碼抓到）*/
const zoom = side => FT.List({ id: 'ft-zoom-' + side, items: ['北部', '中部', '南部'], selected: 0, active: 1, label: '放大用清單（' + side + '）' });
const BLOCKS = {
  Ladder: FT.Ladder(),
  StageOn: stage('ov-on'),
  StageOff: stage('ov-off', 'popout'),
  ZoomOn: zoom('on'),
  ZoomOff: zoom('off'),
  Toast: [FT.Toast('已匯出 —— toast 吃 --ft-z-notification（1400）'), FT.Tooltip({ text: 'tooltip 是 flyover（1500），蓋過 toast' })].join('\n    '),
  Dark: [FT.List({ items: ['日', '週', '月'], selected: 1, label: '暗色清單' }), '<div style="display:grid;gap:.5rem;align-content:start">' + FT.Button({ text: '主要動作', variant: 'solid' }) + FT.Button({ text: '次要動作' }) + FT.Button({ text: '透明', variant: 'transparent' }) + '</div>'].join('\n    '),
};
const f = path.join(BD, 'examples/ui-kit.html');
let t = readFileSync(f, 'utf8');
for (const [k, html] of Object.entries(BLOCKS)) {
  const re = new RegExp(`<!-- C:${k} -->(?:[\\s\\S]*?<!-- /C:${k} -->)?`);
  const n = t.split(`<!-- C:${k} -->`).length - 1;
  if (n !== 1) { console.error(`標記 C:${k} 出現 ${n} 次（必須恰好 1 次）`); process.exit(1); }
  t = t.replace(re, `<!-- C:${k} -->\n${html}\n<!-- /C:${k} -->`);
}
const ids = [...t.matchAll(/ id="([^"]+)"/g)].map(m => m[1]); const dup = ids.filter((x, i) => ids.indexOf(x) !== i);
if (dup.length) { console.error('例頁 id 重複：' + [...new Set(dup)].join(', ')); process.exit(1); }
writeFileSync(f, t);
console.log('filled', Object.keys(BLOCKS).join(', '));
