#!/usr/bin/env node
/* _sr-kit-2026-11-13.mjs — 把 components.bundle.js 產出的 markup 填進 ui-kit.html 的 <!-- C:xxx --> 標記（例頁元件一律由 bundle 產，不手寫）。
 * 可重跑：已填過的區塊以 <!-- C:xxx --> … <!-- /C:xxx --> 包住，重跑會整段換掉。
 * 🔴 G-211①：不往元件 markup 注入屬性（需要的話「併進」既有屬性，找不到就 throw）
 * 用法：node scripts/_sr-kit-2026-11-13.mjs [bundle]
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path'; import { fileURLToPath } from 'node:url';
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const BD = path.join(ROOT, 'bundles', process.argv[2] || 'seam-rank');
const SR = createRequire(import.meta.url)(path.join(BD, 'components/components.bundle.js'));
const zoomSet = [SR.Pager({ pages: 3, current: 2, label: '放大用分頁' }), SR.InputGroup({ value: 'x@', action: '寄', state: 'invalid', label: '放大用輸入' })].join('\n      ');
const BLOCKS = {
  Ladder: SR.Ladder(),
  IG: [
    SR.InputGroup({ prefix: '@', placeholder: '使用者名稱', action: '查詢', label: '使用者名稱' }),
    SR.InputGroup({ prefix: 'https://', value: 'example.com', action: '複製', state: 'valid', label: '網址（通過）' }),
    SR.InputGroup({ value: 'not-an-email', action: '寄送', state: 'invalid', label: 'Email（失敗）' }),
  ].join('\n      '),
  BG: SR.ButtonGroup({ items: ['日', '週', '月', '年'], pressed: 1, variant: 'outline', label: '時間範圍' }),
  Pager: SR.Pager({ pages: 5, current: 3 }),
  ZoomOn: zoomSet,
  ZoomOff: zoomSet,
  DD: SR.Dropdown({ text: '排序方式', items: ['最新', '最熱門', '價格低到高', '價格高到低'], open: true, current: 0 }),
  BG2: SR.ButtonGroup({ items: ['靠左對齊', '置中對齊', '靠右對齊'], pressed: 2, variant: 'solid', label: '對齊' }),
  IG2: SR.InputGroup({ prefix: '#', placeholder: '標籤', action: '新增', label: '標籤' }),
  Toast: SR.Toast({ text: '已儲存 —— toast 吃 --sr-z-toast（1070），最上層', open: true }),
};
const f = path.join(BD, 'examples/ui-kit.html');
let t = readFileSync(f, 'utf8');
for (const [k, html] of Object.entries(BLOCKS)) {
  const re = new RegExp(`<!-- C:${k} -->(?:[\\s\\S]*?<!-- /C:${k} -->)?`);
  if (!re.test(t)) { console.error('缺標記 C:' + k); process.exit(1); }
  // 🔴 標記重複＝只會換掉第一組、另一組靜默留著（11-13 手改例頁時留下兩個 toast）
  const n = t.split(`<!-- C:${k} -->`).length - 1;
  if (n !== 1) { console.error(`標記 C:${k} 出現 ${n} 次（必須恰好 1 次）`); process.exit(1); }
  t = t.replace(re, `<!-- C:${k} -->\n${html}\n<!-- /C:${k} -->`);
}
writeFileSync(f, t);
console.log('filled', Object.keys(BLOCKS).join(', '));
