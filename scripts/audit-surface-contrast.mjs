#!/usr/bin/env node
/**
 * audit-surface-contrast.mjs — 掃「畫在次級底色上的文字色」對比
 *
 * 為什麼需要這支（KNOWN-ISSUES：emerald-terminal 語法高亮那條的通則版）：
 *
 *   `--code-bg` 這類「比頁面底暗一階」的 token 被新增後，畫在它上面的文字色
 *   卻沿用了「在頁面底上挑的值」。差距往往只有 4.36 vs 4.5 ——
 *   **目視完全看不出來，只有逐字量對比才抓得到。**
 *
 *   通則：新增／變更任何底色 token 之後，要重算所有會出現在該底色上的
 *   文字色，不能沿用原本在頁面底上算的值。
 *
 * 跟 audit-render 的分工：
 *   audit-render          開真瀏覽器量「實際渲染出來的節點」
 *                         → 只驗得到範例頁真的用到的組合
 *   audit-surface-contrast 靜態讀 token，驗「宣告出來的色票組合」
 *                         → 抓得到範例頁沒用到、但別人一用就中的組合
 *
 * 用法：node audit-surface-contrast.mjs [bundle...] | --all
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const BUNDLES = path.join(ROOT, 'bundles');

const C = { r: '\x1b[31m', g: '\x1b[32m', y: '\x1b[33m', b: '\x1b[1m', d: '\x1b[2m', x: '\x1b[0m' };

/* ---------- 色彩 ---------- */
function hex2rgb(h) {
  h = h.replace('#', '').trim();
  if (h.length === 3) h = h.split('').map(c => c + c).join('');
  if (h.length !== 6) return null;
  const n = parseInt(h, 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}
function parseColor(v) {
  v = v.trim();
  if (v.startsWith('#')) return hex2rgb(v);
  // ⚠ 半透明色不能當不透明算 —— rgba(...,.28) 實際會與底下的顏色混合，
  //   直接拿 RGB 去算對比得到的數字毫無意義（marginalia 的 ::selection
  //   用 --hl-yellow rgba(242,216,154,.28)，誤報成對比 1.19）。
  //   要正確處理必須知道它疊在什麼上面，超出靜態掃描能力 → 一律跳過。
  const rgba = v.match(/rgba\(\s*[\d.]+[,\s]+[\d.]+[,\s]+[\d.]+[,\s/]+([\d.]+)\s*\)/);
  if (rgba && parseFloat(rgba[1]) < 1) return null;
  const m = v.match(/rgba?\(\s*([\d.]+)[,\s]+([\d.]+)[,\s]+([\d.]+)/);
  return m ? [+m[1], +m[2], +m[3]] : null;
}
const lin = c => { c /= 255; return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4); };
const lum = ([r, g, b]) => 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
function ratio(fg, bg) {
  const a = lum(fg), b = lum(bg);
  return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
}

/* ---------- token 讀取 ----------
   同一個變數名可能在 :root 與 media query 各定義一次，各自成一套主題。
   ⚠ 不能假設 ":root = 淺色、media query = 深色"：emerald-terminal 的
     :root 就是深色（#131413），淺色寫在 @media 裡。用名字猜主題會把兩套
     色票混配，算出一堆假失敗。改成先分兩組收，最後**用頁面底的亮度**
     決定誰是 light 誰是 dark。 */
function readTokens(dir) {
  const files = fs.existsSync(path.join(dir, 'tokens'))
    ? fs.readdirSync(path.join(dir, 'tokens')).filter(f => f.endsWith('.css'))
        .map(f => path.join(dir, 'tokens', f))
    : [];
  const styles = path.join(dir, 'styles.css');
  if (fs.existsSync(styles)) files.push(styles);

  const groups = { base: {}, alt: {} };
  for (const f of files) {
    const css = fs.readFileSync(f, 'utf8');
    // 切出「條件式主題區塊」：prefers-color-scheme / [data-theme] / .dark / .light
    const ranges = [];
    const re = /(@media[^{]*prefers-color-scheme[^{]*\{|\[data-theme=[^\]]*\][^{]*\{|\.(dark|light)\b[^{]*\{)/g;
    let dm;
    while ((dm = re.exec(css))) {
      let depth = 1, i = re.lastIndex;
      while (i < css.length && depth > 0) {
        if (css[i] === '{') depth++;
        else if (css[i] === '}') depth--;
        i++;
      }
      ranges.push([dm.index, i]);
    }
    const inAlt = pos => ranges.some(([s, e]) => pos >= s && pos < e);

    const varRe = /(--[\w-]+)\s*:\s*([^;]+);/g;
    let m;
    while ((m = varRe.exec(css))) {
      const val = m[2].trim();
      if (!parseColor(val)) continue;   // 只收顏色，跳過尺寸/字體/var() 轉指
      groups[inAlt(m.index) ? 'alt' : 'base'][m[1]] = val;
    }
  }

  // 用頁面底的亮度決定哪一組是深色 —— 而不是靠它寫在哪裡
  const pageOf = g => {
    const n = Object.keys(g).find(k => /^--(color-)?bg$/.test(k));
    return n ? parseColor(g[n]) : null;
  };
  // ⚠ alt 區塊只重新定義「有覆蓋的」token，沒覆蓋的會沿用 base。
  //   所以 alt 那一套必須是 base 疊上 alt，不能只拿 alt。
  //   ⚠⚠ 而且不能假設「:root = 淺色」：sfc-console 與 emerald-terminal 的
  //      :root 都是深色，淺色寫在 [data-theme=light] / @media 裡。
  //      標錯會拿 A 套的文字色去配 B 套的底色，算出純屬虛構的對比
  //      （sfc-console 曾誤報 1.02，實際同套內是 12.73）。
  //      一律用「頁面底的亮度」判定，不看它寫在哪。
  if (!Object.keys(groups.alt).length) {
    const p = pageOf(groups.base);
    const dark = p && lum(p) < 0.5;
    return dark ? { dark: groups.base, light: {} } : { light: groups.base, dark: {} };
  }
  const merged = { ...groups.base, ...groups.alt };
  const pb = pageOf(groups.base), pm = pageOf(merged);
  const baseIsDark = pb && pm ? lum(pb) < lum(pm) : false;
  return baseIsDark
    ? { dark: groups.base, light: merged }
    : { light: groups.base, dark: merged };
}

/* ---------- 分類 ----------
   底色 token：名字像 bg / background / surface / code-bg …
   文字色 token：名字像 ink / text / fg / syntax / link …
   ⚠ 只比對「同一套主題內」的組合，且跳過明顯不會相配的（例如 on-primary
     本來就是畫在 primary 上，不是畫在 code-bg 上）。 */
const isBg   = n => /(^--(color-)?(bg|background|surface)|-(bg|background|surface)(-\w+)?$)/.test(n);
const isInk  = n => /(ink|text|fg|foreground|syntax|link|code-text)/.test(n) && !/-(bg|background|surface)$/.test(n);
const isOn   = n => /(^|-)on-/.test(n);   // --color-on-primary 之類，配對關係已固定

/* ---------- 找出「實際被配在一起」的組合 ----------
   ⚠ 第一版是「每個文字色 × 每個次級底色」全配對，掃出 271 組，
     但絕大多數是不存在的組合 —— 例如 soft-relief 的 --color-code-bg(#111827)
     是深色 code block，上面只會畫 --color-code-text，不會畫 --color-ink，
     配起來對比 1.07 純屬虛構。**寧可漏報也不要淹沒真缺陷。**

   改成只驗「同一條 CSS 規則裡同時出現 background 與 color」的真實配對。
   這樣抓到的每一組都是畫面上真的會發生的組合。 */
function realPairs(dir) {
  const files = [];
  for (const sub of ['', 'components', 'tokens']) {
    const d = path.join(dir, sub);
    if (!fs.existsSync(d)) continue;
    for (const f of fs.readdirSync(d)) {
      if (f.endsWith('.css')) files.push(path.join(d, f));
    }
  }
  const pairs = [];
  for (const f of files) {
    const css = fs.readFileSync(f, 'utf8');
    const ruleRe = /([^{}]+)\{([^}]*)\}/g;
    let m;
    while ((m = ruleRe.exec(css))) {
      const sel = m[1].trim().replace(/\s+/g, ' ');
      const body = m[2];
      if (/^\s*(:root|html|\*)/.test(sel)) continue;   // token 宣告區，不是實際樣式
      // WCAG 1.4.3 豁免停用控制項（同 audit-render.mjs 的處理）
      if (/\[disabled\]|\[aria-disabled|:disabled|--disabled\b/.test(sel)) continue;
      const bg = body.match(/background(?:-color)?\s*:\s*var\((--[\w-]+)\)/);
      const fg = body.match(/(?<!-)\bcolor\s*:\s*var\((--[\w-]+)\)/);
      if (bg && fg) pairs.push({ sel: sel.slice(0, 46), bg: bg[1], fg: fg[1], file: path.basename(f) });
    }
  }
  return pairs;
}

function auditBundle(name) {
  const dir = path.join(BUNDLES, name);
  const themes = readTokens(dir);
  const pairs = realPairs(dir);
  const rows = [];

  for (const [theme, tk] of Object.entries(themes)) {
    if (!Object.keys(tk).length) continue;
    const pageName = Object.keys(tk).find(n => /^--(color-)?bg$/.test(n));
    const pageRgb = pageName ? parseColor(tk[pageName]) : null;
    if (!pageRgb) continue;
    // ⚠ 一套主題內的顏色只能跟同一套的比。若某個 token 在這套主題裡沒有
    //   定義、卻沿用了另一套的值，算出來的對比是虛構的。
    //   （sfc-console 的 :root 是深色，早期版本把它當淺色，
    //     算出 --color-primary-high 對比 1.02，實際是 12.73。）
    const bgIsDark = lum(pageRgb) < 0.5;

    for (const p of pairs) {
      const fg = parseColor(tk[p.fg] || '');
      const bg = parseColor(tk[p.bg] || '');
      if (!fg || !bg) continue;
      const r = ratio(fg, bg);
      if (r >= 4.5) continue;
      const onPage = pageRgb ? ratio(fg, pageRgb) : null;
      rows.push({
        theme, sel: p.sel, fg: p.fg, bg: p.bg,
        r: +r.toFixed(2),
        onPage: onPage ? +onPage.toFixed(2) : null,
        // 招牌症狀：在頁面底上過關、在這個底色上不過關 → 就是「沒回頭重算」
        signature: onPage !== null && onPage >= 4.5,
      });
    }
  }
  return rows;
}

/* ---------- main ---------- */
const argv = process.argv.slice(2);
const list = () => fs.readdirSync(BUNDLES).filter(d => fs.statSync(path.join(BUNDLES, d)).isDirectory());
const targets = argv.includes('--all') || !argv.filter(a => !a.startsWith('--')).length
  ? list() : argv.filter(a => !a.startsWith('--'));

let total = 0, hit = 0, sig = 0;
for (const b of targets) {
  const rows = auditBundle(b);
  if (!rows.length) continue;
  hit++;
  console.log(`\n${C.b}【${b}】${C.x}`);
  for (const r of rows) {
    total++;
    if (r.signature) sig++;
    const mark = r.signature ? `${C.r}✗${C.x}` : `${C.y}~${C.x}`;
    const tail = r.signature
      ? `${C.d}(在頁面底上是 ${r.onPage} —— 挑的時候過關，畫的地方不過關)${C.x}`
      : `${C.d}(在頁面底上也是 ${r.onPage}，本來就偏低，非本檢查的招牌症狀)${C.x}`;
    console.log(`  ${mark} [${r.theme}] ${r.sel}`);
    console.log(`      ${r.fg} on ${r.bg} = ${r.r}  ${tail}`);
  }
}
console.log(`\n掃 ${targets.length} 份，${hit} 份有問題，共 ${total} 組真實配對` +
            `（其中 ${C.r}${sig}${C.x} 組符合「沒回頭重算」的招牌症狀）`);
console.log(C.d + '通則：新增／變更底色 token 後，要重算所有會畫在它上面的文字色。' + C.x);
process.exit(sig ? 1 : 0);
