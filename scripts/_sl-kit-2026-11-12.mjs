#!/usr/bin/env node
/* _sl-kit-2026-11-12.mjs — 把 components.bundle.js 產出的 markup 填進 ui-kit.html 的 <!-- C:xxx --> 標記（例頁元件一律由 bundle 產，不手寫）。
 * 可重跑：已填過的區塊以 <!-- C:xxx --> … <!-- /C:xxx --> 包住，重跑會整段換掉。
 * 用法：node scripts/_sl-kit-2026-11-12.mjs [bundle]
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path'; import { fileURLToPath } from 'node:url';
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const BD = path.join(ROOT, 'bundles', process.argv[2] || 'spring-ladder');
const SL = createRequire(import.meta.url)(path.join(BD, 'components/components.bundle.js'));
/* 🔴 位置要「併進元件自己的 style」—— 第一版另加一個 style 屬性，HTML 只認第一個 ⇒ 元件算的 --sl-price-w 被靜默丟掉（負向控制 inlinejs 假綠才抓到）*/
const at = (x, y, html) => { const out = html.replace(' style="', ` style="inset-inline-start:${x}%;inset-block-start:${y}%;`); if (out === html) throw new Error('Marker 沒有 style 屬性可併'); return out; };
const BLOCKS = {
  Header: SL.Header({ brand: 'Spring Ladder', tabs: ['房源', '體驗', '服務'] }),
  SearchBar: SL.SearchBar({ segments: [{ label: '地點', text: '搜尋目的地' }, { label: '時間', text: '新增日期' }, { label: '客人', text: '新增人數' }], action: '搜尋' }),
  Markers: [at(14, 22, SL.Marker({ price: '$3,120', label: '大安區套房' })), at(52, 48, SL.Marker({ price: '$2,480', label: '中山區公寓', pressed: true })), at(30, 70, SL.Marker({ price: '$5,900', label: '信義區整層' }))].join('\n      '),
  Switches: [SL.Switch({ label: '顯示總價', checked: true }), SL.Switch({ label: '只看可即時預訂' })].join('\n      '),
};
const f = path.join(BD, 'examples/ui-kit.html');
let t = readFileSync(f, 'utf8');
for (const [k, html] of Object.entries(BLOCKS)) {
  const re = new RegExp(`<!-- C:${k} -->(?:[\\s\\S]*?<!-- /C:${k} -->)?`);
  if (!re.test(t)) { console.error('缺標記 C:' + k); process.exit(1); }
  t = t.replace(re, `<!-- C:${k} -->\n${html}\n<!-- /C:${k} -->`);
}
writeFileSync(f, t);
console.log('filled', Object.keys(BLOCKS).join(', '));
