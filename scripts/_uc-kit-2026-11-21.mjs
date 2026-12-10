#!/usr/bin/env node
/* _uc-kit-2026-11-21.mjs — 把 components.bundle.js 產出的 markup 填進 ui-kit.html 的 <!-- C:xxx --> 標記（例頁元件一律由 bundle 產，不手寫）。
 * 從 _ti-kit-2026-11-20.mjs 複製外殼。可重跑；標記必須恰好 1 次（G-212⑤）；產完檢查 id 重複。
 * ⚠ X 光區的元件也由 bundle 產，但 id 要換掉（同一頁不准重複 id）。
 * 用法：node scripts/_uc-kit-2026-11-21.mjs [bundle 名或路徑]   （負向控制每個植入後都要重產，G-215④）
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path'; import { fileURLToPath } from 'node:url';
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const arg = process.argv[2] || 'unseen-cue';
const BD = arg.includes('/') ? arg : path.join(ROOT, 'bundles', arg);
const req = createRequire(import.meta.url); const P = path.join(BD, 'components/components.bundle.js');
delete req.cache?.[P];
const S = req(P);

const EX = [
  { name: '三分之二欄加三分之一欄', cols: '2-1', id: 'ex-2-1' },
  { name: '二分之一欄', cols: '1-1', id: 'ex-1-1' },
  { name: '四分之三欄加四分之一欄', cols: '3-1', id: 'ex-3-1' },
];
const chrome = id => [
  S.Header({ brand: 'GOV.UK', product: '設計系統', searchLabel: '搜尋設計系統', placeholder: '搜尋', id }),
  S.ServiceNav({ items: ['開始使用', '樣式', '元件', '模式', '社群'], current: 1 }),
].join('\n');
const subnav = () => S.SubNav({ heading: '本區頁面', sections: [
  { title: '頁面結構', items: ['頁面範本', '版面', '間距', '分隔線'], current: 1 },
  { title: '文字', items: ['字型', '字級', '標題', '連結'] },
] });
const footer = () => S.Footer({ heading: '支援連結', links: ['無障礙聲明', '網站地圖', 'Cookie', '隱私', '聯絡我們'] });
const heard = [
  ['skip link（頁面第一個可聚焦元素）', '平常看不到；Tab 進來才出現整條黃底', '略過導覽，跳到主要內容'],
  ['範例框工具列連結 ×3', '另開新分頁檢視範例', '另開新分頁檢視範例 ：' + EX.map(e => e.name).join(' ／ 另開新分頁檢視範例 ：')],
  ['側欄的地標標題', '（無：側欄位置本身就說明了）', '本區頁面'],
  ['頁尾的地標標題', '（無）', '支援連結'],
  ['搜尋框的標籤', '輸入框裡的「搜尋」與放大鏡位置', '搜尋設計系統'],
  ['複製鈕旁的 live region', '按鈕字變「已複製」', '（按下時才播報）已複製程式碼'],
];
const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;');
const BLOCKS = {
  Skip: S.SkipLink({ target: 'main', text: '略過導覽，跳到主要內容' }),
  Chrome: chrome('uc-search'),
  SubNav: subnav(),
  Examples: EX.map(e => S.Example(e)).join('\n  '),
  Footer: footer(),
  Heard: '<table class="kit-table"><thead><tr><th>角色</th><th>看到的</th><th>聽到的（無障礙名稱）</th></tr></thead><tbody>' +
    heard.map(r => `<tr><td>${esc(r[0])}</td><td>${esc(r[1])}</td><td>${esc(r[2])}</td></tr>`).join('') + '</tbody></table>',
  Xray: [chrome('uc-xsearch'), S.Example({ name: '二分之一欄', cols: '1-1', id: 'ex-xray' }), footer()].join('\n')
    .replace(/id="uc-subnav-h"/g, 'id="uc-subnav-hx"'),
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
