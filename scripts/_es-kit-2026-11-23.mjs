#!/usr/bin/env node
/* _es-kit-2026-11-23.mjs — 把 components.bundle.js 的輸出填進 ui-kit.html 的 <!-- C:xxx --> 標記（例頁元件一律由 bundle 產，不手寫）。
 * 外殼照 _tl-kit-2026-11-22.mjs。可重跑；標記必須恰好 1 次；產完檢查 id 重複。
 * 「同一份 markup，換一個 dir」兩欄：🔴 同一組呼叫參數（只有文字換語言；導覽只取前 5 項，兩欄相同，否則英文欄 1/2 寬塞不下），外層 div 只差 dir／lang。
 * 用法：node scripts/_es-kit-2026-11-23.mjs [bundle 名或路徑]   （負向控制每個植入後都要重產）
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path'; import { fileURLToPath } from 'node:url';
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const arg = process.argv[2] || 'edge-swap';
const BD = arg.includes('/') ? arg : path.join(ROOT, 'bundles', arg);
const req = createRequire(import.meta.url); const P = path.join(BD, 'components/components.bundle.js');
delete req.cache?.[P];
const S = req(P);

const T = {
  ar: { label: 'عالمي', brand: 'Apple', search: 'بحث', bag: 'حقيبة التسوق',
    items: [{ text: 'المتجر' }, { text: 'Mac', sub: [{ text: 'استكشاف كل Mac' }, { text: 'MacBook Air' }, { text: 'MacBook Pro' }], backLabel: 'رجوع' }, { text: 'iPad' }, { text: 'iPhone' }, { text: 'Watch' }, { text: 'AirPods' }, { text: 'الترفيه' }, { text: 'الدعم' }],
    hero: { tone: 'warm', headline: 'هدايا سيعشقها الكل.', sub: 'اعثر على هدية لكل من على قائمتك.', actions: [{ text: 'تسوّق لشراء الهدايا' }], art: true },
    p1: { headline: 'iPhone 17 Pro', sub: 'الاحترافي. بكل المقاييس.', actions: [{ text: 'اعرف المزيد' }, { text: 'شراء', variant: 'outline' }] },
    p2: { headline: 'MacBook Air', sub: 'خفيف. سريع. مذهل.', more: { text: 'اعرف المزيد' } },
    dots: { label: 'معرض Apple TV', itemLabel: 'الشريحة', count: 5, current: 1 },
    footer: { note: 'الأسعار المعروضة تشمل ضريبة القيمة المضافة.', crumbsLabel: 'مسار التنقل', crumbs: ['Apple', 'iPhone', 'iPhone 17 Pro'],
      cols: [{ title: 'تسوّق واعرف المزيد', links: ['المتجر', 'Mac', 'iPad', 'iPhone'] }, { title: 'الحساب', links: ['إدارة حسابك', 'حساب Apple Store'] }, { title: 'حول Apple', links: ['الأخبار', 'الوظائف'] }],
      legal: 'حقوق النشر © 2026 Apple Inc. جميع الحقوق محفوظة.' } },
  en: { label: 'Global', brand: 'Apple', search: 'Search', bag: 'Shopping Bag',
    items: [{ text: 'Store' }, { text: 'Mac', sub: [{ text: 'Explore All Mac' }, { text: 'MacBook Air' }, { text: 'MacBook Pro' }], backLabel: 'Back' }, { text: 'iPad' }, { text: 'iPhone' }, { text: 'Watch' }, { text: 'AirPods' }, { text: 'Entertainment' }, { text: 'Support' }],
    p1: { headline: 'iPhone 17 Pro', sub: 'Pro. Beyond.', actions: [{ text: 'Learn more' }, { text: 'Buy', variant: 'outline' }] },
    p2: { headline: 'MacBook Air', sub: 'Light. Fast. Brilliant.', more: { text: 'Learn more' } },
    dots: { label: 'Apple TV gallery', itemLabel: 'Slide', count: 5, current: 1 },
    footer: { crumbsLabel: 'Breadcrumbs', crumbs: ['Apple', 'iPhone', 'iPhone 17 Pro'] } },
};
const nav = (t, idPrefix) => S.GlobalNav({ label: t.label, brand: t.brand, items: t.items, searchLabel: t.search, bagLabel: t.bag, idPrefix });
const mirrorCol = (lang, dir) => {
  const t = T[lang];
  return `<div dir="${dir}" lang="${lang}" class="kit-mirror-col" data-col="${dir}"><div class="kit-cap" dir="ltr" lang="en">dir="${dir}" lang="${lang}"</div>` +
    S.GlobalNav({ label: t.label, brand: t.brand, items: t.items.slice(0, 5), searchLabel: t.search, bagLabel: t.bag, idPrefix: 'm' + dir }) + S.Tile(t.p2) + S.DotNav(t.dots) + S.Footer({ crumbsLabel: t.footer.crumbsLabel, crumbs: t.footer.crumbs }) + '</div>';
};
const iconCol = (dir, lang) => `<div dir="${dir}" lang="${lang}" data-col="${dir}"><div class="kit-cap" dir="ltr" lang="en">dir="${dir}"</div><ul>` +
  S.ICONS.map(n => `<li class="${S.DIRECTIONAL.includes(n) ? 'is-dir' : ''}" data-icon="${n}">${S.Icon(n)}<small dir="ltr">${n}</small></li>`).join('') + '</ul></div>';

const FILL = {
  Banner: S.LocaleBanner({ lang: 'zh-Hant', dir: 'ltr', label: '地區選擇', text: '選擇另一個國家或地區，以查看適用於你所在位置的內容。', region: '台灣', selectLabel: '國家或地區', go: '繼續', closeLabel: '關閉' }),
  Nav: nav(T.ar, ''),
  Hero: S.Tile(T.ar.hero),
  Pair: S.Tile(T.ar.p1).replace('</section>', S.DotNav(T.ar.dots) + '</section>') + S.Tile(T.ar.p2),
  Mirror: mirrorCol('ar', 'rtl') + mirrorCol('en', 'ltr'),
  Icons: iconCol('rtl', 'ar') + iconCol('ltr', 'en'),
  Footer: S.Footer(T.ar.footer),
};
const KIT = path.join(BD, 'examples/ui-kit.html');
let html = readFileSync(KIT, 'utf8');
for (const [k, v] of Object.entries(FILL)) {
  const re = new RegExp(`<!-- C:${k} -->[\\s\\S]*?<!-- /C:${k} -->`, 'g');
  const n = (html.match(re) || []).length;
  if (n !== 1) { console.error(`✗ 標記 C:${k} 出現 ${n} 次（要恰好 1 次）`); process.exit(1); }
  html = html.replace(re, `<!-- C:${k} -->\n${v}\n<!-- /C:${k} -->`);
}
const ids = [...html.matchAll(/\sid="([^"]+)"/g)].map(m => m[1]);
const dup = ids.filter((x, i) => ids.indexOf(x) !== i);
if (dup.length) { console.error('✗ id 重複：' + [...new Set(dup)].join(', ')); process.exit(1); }
writeFileSync(KIT, html);
console.log(`✓ ${KIT}（${Object.keys(FILL).length} 個標記，id ${ids.length} 個無重複）`);
