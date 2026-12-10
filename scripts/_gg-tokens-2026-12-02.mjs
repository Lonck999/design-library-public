#!/usr/bin/env node
/* _gg-tokens-2026-12-02.mjs — 從 captures/resend-gamut/styles.css 逐字抄出 gamut-lift 的色票，寫 bundles/gamut-lift/tokens/gamut.css
 *
 * 為什麼用腳本抄、不手打：432 個 p3 值 × 小數點三位，手打一定錯；而且主張 G5（「bundle 的值＝原站的值」）要能重跑。
 * 抄什麼（原站實際被頁面讀到的那幾組，_gm-live DIFF 與 page.html var() 計數）：
 *   Radix 透明度階 slate／green／grass／red／blue／violet／amber／black 的 a1～a12 —— 原站每組 4 段（淺地板、淺 p3、深地板、深 p3），
 *   p3 段一律包在 @supports (color: color(display-p3 1 1 1)) { @media (color-gamut: p3) { … } } 裡。
 *   ⚠ green 只有深色那兩段；淺色的 green 是 `:root:not(.dark), .light-theme { --green-aN: var(--grass-aN) }`（別名，跟著 grass 分級）
 *   Resend 自有的 --gray-a* ／ --gray-N（只有 sRGB，不分級）與 --bg-base 等語意 token：照抄，作為「原站沒分級的那一半」
 * 前綴：原站的名字照用（--slate-a11），不加 bundle 前綴 —— 主張 G5 要能逐字對；bundle 自己的語意 token 用 --gl-*。
 * 用法：node scripts/_gg-tokens-2026-12-02.mjs [--check]（--check 只比對不寫檔，有差異 exit 1）
 */
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
const SRC = new URL('../captures/resend-gamut/styles.css', import.meta.url);
const oi = process.argv.indexOf('--out');
const OUT = oi > 0 ? new URL('file://' + process.argv[oi + 1]) : new URL('../bundles/gamut-lift/tokens/gamut.css', import.meta.url);
const lines = readFileSync(SRC, 'utf8').split('\n');
const SCALES = ['black', 'slate', 'grass', 'green', 'red', 'blue', 'violet', 'amber'];

const out = [];
const take = (i, why) => { out.push(lines[i]); return i; };
const seen = new Set();
for (const s of SCALES) {
  const re = new RegExp(`--${s}-a1:`);
  let n = 0;
  for (let i = 0; i < lines.length; i++) {
    if (!re.test(lines[i]) || seen.has(i)) continue;
    // p3 段：往上兩行是 @supports、@media，往下兩行是兩個 }
    if (/@media \(color-gamut: p3\)/.test(lines[i - 1] || '')) {
      if (!/@supports \(color:color\(display-p3 1 1 1\)\)/.test(lines[i - 2] || '')) throw new Error(`${s} 第 ${i + 1} 行：@media 外面不是預期的 @supports`);
      out.push('@supports (color: color(display-p3 1 1 1)) {', '  @media (color-gamut: p3) {', lines[i], '  }', '}');
    } else {
      if (/var\(--grass-a1\)/.test(lines[i]) && s === 'green') { out.push(lines[i]); } // 淺色 green → grass 別名
      else if (/^\s*(:root|\.dark|\.light)/.test(lines[i]) && !/--gray-a1/.test(lines[i])) out.push(lines[i]);
      else continue;
    }
    seen.add(i); n++;
  }
  console.log(`${s.padEnd(7)} 段數 ${n}`);
}
// 原站自有、只有 sRGB 的那一半（gray 與語意 token）：抄 :root/.dark 兩行，但只留 gray 與 bg 系列，砍掉 rainbow／ai／edge-fade 等與本份無關的
const keep = /^--(gray-a?\d+|background|canvas|bg-base|bg-brand|bg-brand-hover|bg-overlay|ring-brand|text-placeholder|text-on-brand)$/;
for (let i = 0; i < lines.length; i++) {
  const L = lines[i];
  if (!/^(:root|:root\.dark), ?\.(light|dark)-theme \{/.test(L)) continue;
  if (!/--(gray-a1|bg-base):/.test(L)) continue;
  const sel = L.slice(0, L.indexOf('{')).trim();
  const body = L.slice(L.indexOf('{') + 1, L.lastIndexOf('}'));
  const kept = body.split(';').map(x => x.trim()).filter(Boolean).filter(d => keep.test(d.slice(0, d.indexOf(':')).trim()));
  out.push(`${sel} { ${kept.join('; ')}; }`);
  console.log(`自有 sRGB  ${sel.padEnd(22)} 留 ${kept.length} 個`);
}
const header = `/* ══════════════════════════════════════════════════════════════
   Gamut Lift — 色票（由 scripts/_gg-tokens-2026-12-02.mjs 從 captures/resend-gamut/styles.css 逐字抄出，⚠ 不要手改，重跑會覆蓋）

   每一組透明度階都是四段：淺色 sRGB 地板 → 淺色 p3 升級 → 深色 sRGB 地板 → 深色 p3 升級。
   升級段只重新宣告「同一個名字」的值，外面兩層條件缺一不可：
     @supports (color: color(display-p3 1 1 1))  —— 自訂屬性不在解析時驗值：
         不認得 color() 的瀏覽器若只看 @media，會把 token 換成它算不出來的值，
         到用的時候才失效（變成 unset ⇒ color 繼承父層、background 變透明），地板也救不回來。
     @media (color-gamut: p3)                     —— 螢幕畫不出 P3 就不換，sRGB 螢幕永遠拿地板值。
   ⚠ 升級的不只是 RGB：alpha 也一起換（slate-a11 深色 .71 → .708；原站 432 對裡 311 對 alpha 不同，_rg-orig 量的）。
     為什麼 alpha 會變，原站與 capture 裡沒有寫；本份不推測，照抄。

   --gray-* 是 Resend 自有的灰階，原站只有 sRGB（沒有 p3 段）—— 照抄，不替它補：
   中性灰在兩個色域裡是同一個色，補了也只是多一份要維護的數字。
   ══════════════════════════════════════════════════════════════ */`;
const text = header + '\n' + out.join('\n') + '\n';
if (process.argv.includes('--check')) {
  const cur = existsSync(OUT) ? readFileSync(OUT, 'utf8') : '';
  console.log(cur === text ? '✓ tokens/gamut.css 與原站逐字一致' : '✗ tokens/gamut.css 與產生器輸出不同'); process.exit(cur === text ? 0 : 1);
}
writeFileSync(OUT, text);
console.log(`寫入 ${OUT.pathname}（${out.length} 段）`);
