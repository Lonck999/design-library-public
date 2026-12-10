#!/usr/bin/env node
/* _ss-kit-2026-11-18.mjs — 把 components.bundle.js 產出的 markup 填進 ui-kit.html 的 <!-- C:xxx --> 標記（例頁元件一律由 bundle 產，不手寫）。
 * 從 _dr-kit-2026-11-17.mjs 複製外殼。可重跑；標記必須恰好 1 次（G-212⑤）；同一元件要兩份就呼叫兩次（G-213④）；產完檢查 id 重複。
 * 用法：node scripts/_ss-kit-2026-11-18.mjs [bundle]   （負向控制會傳 /tmp 下的副本路徑或 bundle 名；G-215④ 每個植入後都要重產）
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path'; import { fileURLToPath } from 'node:url';
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const arg = process.argv[2] || 'scale-seam';
const BD = arg.includes('/') ? arg : path.join(ROOT, 'bundles', arg);
const req = createRequire(import.meta.url); const P = path.join(BD, 'components/components.bundle.js');
delete req.cache?.[P];
const S = req(P);

const themeBlock = sfx => [
  S.Navbar({ title: '個人資料', back: '返回' }),
  `<div class="pad">`,
  S.Search({ id: 'q-' + sfx, placeholder: '搜尋聯絡人' }),
  `</div>`,
  S.CellGroup({ title: '帳號', cells: [
    { title: '暱稱', note: '小笨狗', arrow: true },
    { title: '手機號碼', note: '0912-***-678', arrow: true },
    { title: '通知設定', icon: '鈴', arrow: true },
    { title: '隱私權', icon: '鎖', arrow: true },
  ] }),
  `<h3 class="ss-group__title">收件資訊</h3>`,
  S.Form({ items: [
    { id: 'name-' + sfx, label: '收件人', placeholder: '請輸入姓名' },
    { id: 'tel-' + sfx, label: '電話', placeholder: '請輸入電話', help: '電話格式不正確' },
    { id: 'addr-' + sfx, label: '地址', placeholder: '縣市、區、路名' },
  ] }),
  `<h3 class="ss-group__title">常用功能</h3>`,
  S.Grid({ items: [['單', '訂單'], ['券', '優惠券'], ['藏', '收藏'], ['址', '地址'], ['客', '客服'], ['設', '設定']] }),
  `<div class="pad"><div class="inline">`,
  S.Button({ text: '儲存' }),
  S.Button({ text: '預覽', variant: 'light' }),
  S.Button({ text: '取消', variant: 'outline' }),
  `</div>`,
  S.Dialog({ title: '刪除地址', text: '刪除後無法復原，確定要刪除這筆收件資訊嗎？', cancel: '取消', confirm: '刪除' }),
  `</div>`,
  `<div class="pad">`,
  S.TabBar({ items: ['首頁', '分類', '購物車', '我的'], active: 3, label: '主要分頁 ' + sfx }),
  `</div>`,
].join('\n      ');

const BLOCKS = {
  Navbar: S.Navbar({ title: 'Scale Seam', right: '<a class="ss-navbar__left" href="#">說明</a>' }),
  Weights: [
    `<figure id="w-hair">${S.Rule({ weight: 'hairline' })}<figcaption>--ss-hair-scale · 1 裝置像素</figcaption></figure>`,
    `<figure id="w-rule">${S.Rule({ weight: 'rule' })}<figcaption>--ss-rule-scale · 1 CSS px</figcaption></figure>`,
  ].join('\n    '),
  Light: themeBlock('light'),
  Dark: themeBlock('dark'),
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
