#!/usr/bin/env node
/* _tl-kit-2026-11-22.mjs — 把 components.bundle.js 產出的 markup 填進 ui-kit.html 的 <!-- C:xxx --> 標記（例頁元件一律由 bundle 產，不手寫）。
 * 外殼從 _uc-kit-2026-11-21.mjs 複製。可重跑；標記必須恰好 1 次（G-212⑤）；產完檢查 id 重複。
 * ⚠ X 光區的元件也由 bundle 產，但 id 要換掉（同一頁不准重複 id）。
 * 用法：node scripts/_tl-kit-2026-11-22.mjs [bundle 名或路徑]   （負向控制每個植入後都要重產，G-215④）
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path'; import { fileURLToPath } from 'node:url';
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const arg = process.argv[2] || 'tucked-label';
const BD = arg.includes('/') ? arg : path.join(ROOT, 'bundles', arg);
const req = createRequire(import.meta.url); const P = path.join(BD, 'components/components.bundle.js');
delete req.cache?.[P];
const S = req(P);

const SECTIONS = [
  { id: 'intro', num: '1', title: '概述' },
  { id: 'history', num: '2', title: '歷史', items: [{ id: 'evolution', num: '2.1', title: '演變' }, { id: 'digital', num: '2.2', title: '數位字型' }] },
  { id: 'text', num: '3', title: '內文字型', items: [{ id: 'legibility', num: '3.1', title: '易讀性與可讀性' }] },
  { id: 'display', num: '4', title: '標題字型', items: [{ id: 'signage', num: '4.1', title: '標誌' }], expanded: false },
  { id: 'references', num: '5', title: '參考資料' },
];
const REFS = [
  { id: '1', backs: ['a', 'b'], text: 'Bringhurst, Robert (2004). The Elements of Typographic Style. Hartley & Marks.' },
  { id: '2', backs: 1, text: '小林章（2013）。《字型之不思議》。臉譜。' },
  { id: '3', backs: ['a', 'b'], text: 'Lupton, Ellen (2010). Thinking with Type. Princeton Architectural Press.' },
];
const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;');
const toggles = SECTIONS.filter(s => s.items).map(s => [`目錄展開鈕（${s.title}）`, `22×22 的 ⌄（收合時轉成 ›）`, `切換「${s.title}」子章節`]);
const heard = [
  ['skip link', '平常看不到；Tab 進來才出現「跳到內容」', '跳到內容'],
  ['頁首：主選單', '32×32 的 ☰', '主選單'],
  ['頁首（窄於 1120）：搜尋', '32×32 的放大鏡（寬版是搜尋框＋有字的「搜尋」鈕）', '搜尋'],
  ['標題列（窄於 1120）：目錄', '32×32 的目錄圖示', '切換目錄'],
  ['頁面工具列：儲存', '32×32 的書籤；滑過出現 title', '儲存（描述：加入你的已儲存項目）'],
  ['頁面工具列：工具', '32×32 的 ⋯', '工具'],
  ...toggles,
  ['引用回連', '^ a b ／ ↑', '跳回引用處：（接著是 a、b 或 ↑ 連結）'],
];
const pairs = [
  { icon: 'menu', label: '主選單' }, { icon: 'search', label: '搜尋' }, { icon: 'save', label: '儲存', title: '加入你的已儲存項目' },
  { icon: 'tools', label: '工具' }, { icon: 'expand', label: '切換「歷史」子章節', size: 'sm' },
];
const titlebar = () => S.TitleBar({ title: '字體排印', tocLabel: '切換目錄' });
const pagebar = () => S.PageBar({ tabs: ['條目', '討論'], views: ['閱讀', '編輯', '檢視歷史'], save: { label: '儲存', title: '加入你的已儲存項目' }, toolsLabel: '工具' });
const BLOCKS = {
  Skip: S.SkipLink({ target: 'content', text: '跳到內容' }),
  Header: S.Header({ brand: '維基百科', tagline: '自由的百科全書', menuLabel: '主選單', searchLabel: '搜尋', placeholder: '搜尋維基百科' }),
  Toc: S.Toc({ heading: '目錄', sections: SECTIONS }),
  TitleBar: titlebar() + '\n' + pagebar(),
  Refs: S.References({ label: '跳回引用處：', items: REFS }),
  Footer: S.Footer({ links: ['隱私政策', '關於維基百科', '免責聲明', '行為準則', '開發者'] }),
  Heard: '<table class="kit-table"><thead><tr><th>角色</th><th>看到的</th><th>聽到的（無障礙名稱）</th></tr></thead><tbody>' +
    heard.map(r => `<tr><td>${esc(r[0])}</td><td>${esc(r[1])}</td><td>${esc(r[2])}</td></tr>`).join('') + '</tbody></table>',
  Pair: '<ul class="kit-pair">' + pairs.map(p => `<li>${S.IconButton({ ...p })}${S.IconButton({ ...p, iconOnly: false })}</li>`).join('') + '</ul>',
  Xray: [S.Toc({ heading: '目錄', sections: SECTIONS.slice(1, 3) }), '<div>' + titlebar() + pagebar() + S.References({ items: REFS.slice(0, 2) }) + '</div>'].join('\n')
    .replace(/id="tl-toc"/g, 'id="tl-toc-x"').replace(/id="tl-toc-h"/g, 'id="tl-toc-hx"').replace(/aria-labelledby="tl-toc-h"/g, 'aria-labelledby="tl-toc-hx"')
    .replace(/id="toc-([a-z]+)-sub"/g, 'id="toc-$1-subx"').replace(/aria-controls="toc-([a-z]+)-sub"/g, 'aria-controls="toc-$1-subx"').replace(/aria-controls="tl-toc"/g, 'aria-controls="tl-toc-x"')
    .replace(/id="ref-(\d)"/g, 'id="ref-$1x"'),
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
