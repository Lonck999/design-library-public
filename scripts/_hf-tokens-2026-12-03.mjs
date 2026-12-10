#!/usr/bin/env node
/* _hf-tokens-2026-12-03.mjs — hex-floor 的 tokens/palette.css 與 tokens/gamut.css 產生器（從 captures/planetscale-gamut/styles.css 抄）
 *
 * 用法：
 *   node scripts/_hf-tokens-2026-12-03.mjs            寫檔（bundles/hex-floor/tokens/）
 *   node scripts/_hf-tokens-2026-12-03.mjs --check [bundle 目錄]   只比對：bundle 現有兩檔 ＝ 產生器輸出才 exit 0
 *
 * 抄什麼：
 *   palette.css  原站 ① 色盤 --color-<hue>-<N>: #hex（77 階＋白黑），逐字
 *   gamut.css    原站 ② 色階 --<hue>-<N>: var(--color-<hue>-<N>)（地板），
 *                以及 @media (color-gamut: p3) 裡的 oklch 升級 —— 🔴 只收「升級值 sRGB 畫不出來」的那幾階
 *
 * 跟原站不同的兩處（本份的決定，理由寫進 gamut.css 檔頭）：
 *   ① 外面多包 @supports (color: oklch(0% 0 0))：原站只有 @media。自訂屬性不在解析時驗值 ——
 *      認得 color-gamut、不認得 oklch() 的瀏覽器會把 token 換成算不出來的值，到用的時候退成繼承值（不是地板）
 *   ② 原站 24 個升級裡，sRGB 本來就畫得出來的不分級（數量在執行時算，印在檔頭）：
 *      那幾個「升級」換回 sRGB 不超出 [0,1]，跟地板 hex 卻差 ΔE 1～10 —— 不是同一個色的兩種表示，是 P3 螢幕另拿一個色
 */
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const css = readFileSync(path.join(ROOT, 'captures/planetscale-gamut/styles.css'), 'utf8');
const args = process.argv.slice(2);
const CHECK = args.includes('--check');
const OUT = path.resolve(args.find(a => !a.startsWith('--')) || path.join(ROOT, 'bundles/hex-floor'), 'tokens');

// ── 換算（同 _ps-orig）──
const oklab2linsrgb = ([L, a, b]) => { const l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3, m = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3, s = (L - 0.0894841775 * a - 1.291485548 * b) ** 3;
  return [4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s, -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s, -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s]; };
const lin = c => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
const linsrgb2oklab = ([r, g, b]) => { const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b), m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b), s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  return [0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s, 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s, 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s]; };
const hex2lab = h => { h = h.slice(1); if (h.length <= 4) h = [...h].map(c => c + c).join(''); return linsrgb2oklab([0, 2, 4].map(i => lin(parseInt(h.slice(i, i + 2), 16) / 255))); };
const parseOklch = s => { const m = s.match(/oklch\(\s*([\d.]+)%\s+([\d.]+)\s+([\d.]+)\s*\)/); const [L, C, h] = [+m[1] / 100, +m[2], +m[3]]; return [L, C * Math.cos(h * Math.PI / 180), C * Math.sin(h * Math.PI / 180)]; };
const EPS = 0.002;
const oogSrgb = lab => oklab2linsrgb(lab).some(v => v < -EPS || v > 1 + EPS);
const dE = (p, q) => 100 * Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]);

// ── 讀原站 ──
const palette = []; const seen = new Set();
for (const m of css.matchAll(/--color-(white|black|[a-z]+-\d+)\s*:\s*(#[0-9a-fA-F]{3,8})\b/g)) if (!seen.has(m[1])) { seen.add(m[1]); palette.push([m[1], m[2].toLowerCase()]); }
const aliasBlock = css.match(/:root,\s*\.invert-color-mode\s*\{([^}]*--gray-50\s*:\s*var\(--color-gray-50\)[^}]*)\}/)[1];
const aliasAll = [...aliasBlock.matchAll(/--([a-z]+-\d+)\s*:\s*var\(--color-\1\)/g)].map(m => m[1]);
const hexKeys = new Set(palette.map(p => p[0]));
// 原站別名裡有指向「色盤沒有的階」的（var() 解析不到 ⇒ 用的時候是 guaranteed-invalid）：不收，檔頭列出
const orphan = aliasAll.filter(a => !hexKeys.has(a));
const aliases = ['white', 'black', ...aliasAll.filter(a => hexKeys.has(a))];
const gi = css.search(/@media\s*\(\s*color-gamut\s*:\s*p3\s*\)/);
const gateBody = css.slice(gi, css.indexOf('}', gi));
const ups = [...gateBody.matchAll(/--([a-z]+-\d+)\s*:\s*(oklch\([^)]*\))/g)].map(m => [m[1], m[2]]);
const hexOf = Object.fromEntries(palette);
const kept = [], dropped = [];
for (const [k, v] of ups) { const lab = parseOklch(v); (oogSrgb(lab) ? kept : dropped).push([k, v, dE(lab, hex2lab(hexOf[k]))]); }
if (!aliases.length || !ups.length || palette.length < 70) { console.error(`原站結構對不上：色盤 ${palette.length}、別名 ${aliases.length}、升級 ${ups.length}`); process.exit(2); }

// ── 輸出 ──
const wrap = (sel, pairs, per = 6) => { const lines = []; for (let i = 0; i < pairs.length; i += per) lines.push('  ' + pairs.slice(i, i + per).map(([k, v]) => `--${k}: ${v};`).join(' ')); return `${sel} {\n${lines.join('\n')}\n}`; };
const hues = [...new Set(aliases.filter(a => a.includes('-')).map(a => a.split('-')[0]))];

const paletteCss = `/* ══════════════════════════════════════════════════════════════
   Hex Floor — ① 色盤（由 scripts/_hf-tokens-2026-12-03.mjs 從 captures/planetscale-gamut/styles.css 逐字抄出，⚠ 不要手改，重跑會覆蓋）

   原站 Tailwind v4 @theme 的色盤：${palette.length} 個 --color-*，全部是 sRGB hex。
   🔴 這一層是「私有」的：只有 tokens/gamut.css 的色階別名讀它。
      元件或角色直接讀 var(--color-blue-600) ⇒ 拿到的永遠是 hex，P3 螢幕也不升級。
      原站就是這樣漏的：h1 的橘線、按鈕的焦點框直接讀色盤（_ps-orig C 段：繞過別名的讀取 113 處，其中該階有分級的 64 處）。
   ══════════════════════════════════════════════════════════════ */
${wrap(':root', palette.map(([k, v]) => ['color-' + k, v]))}
`;

const gamutCss = `/* ══════════════════════════════════════════════════════════════
   Hex Floor — ② 色階（由 scripts/_hf-tokens-2026-12-03.mjs 從 captures/planetscale-gamut/styles.css 抄出，⚠ 不要手改，重跑會覆蓋）

   地板：--<hue>-<N>: var(--color-<hue>-<N>) —— ${aliases.length} 個（含 --white／--black）全部有，值就是 ① 色盤的 hex。
         原站別名裡指向色盤沒有的階、解析不到的 ${orphan.length} 個不收：${orphan.join(' ') || '（無）'}。
   升級：只有 ${kept.length} 階，值是原站寫的 oklch()，每一個換回 sRGB 都超出 [0,1]（真的是 sRGB 畫不出來的色）。
         分級的色相：${hues.map(h => `${h} ${kept.filter(([k]) => k.startsWith(h + '-')).length}/${aliases.filter(a => a.startsWith(h + '-')).length}`).join('、')}。
         灰階與黃色 0 階分級：照原站，不替它補 —— 中性灰在兩個色域裡是同一個點。

   跟原站不同的兩處（本份的決定）：
   ① 外面多包一層 @supports (color: oklch(0% 0 0))。原站只有 @media (color-gamut: p3)。
      自訂屬性不在解析時驗值：認得 color-gamut、不認得 oklch() 的瀏覽器（例：Safari 10～15.3 在 P3 的 Mac 上）
      會把 token 換成算不出來的值，到 var() 用的時候才失效 ⇒ 退成「繼承值」（color 拿父層、background 變透明），不是地板。
   ② 原站 ${ups.length} 個升級裡，下面 ${dropped.length} 個換回 sRGB 並沒有超出 [0,1] —— sRGB 本來就畫得出來，
      卻跟地板 hex 差 ΔE（OK ×100）：${dropped.map(([k, , d]) => `${k} ${d.toFixed(2)}`).join('、')}。
      那不是「同一個色的廣色域版本」，是 P3 螢幕另拿一個色 ⇒ 不收進升級，兩種螢幕都拿地板 hex。
   ══════════════════════════════════════════════════════════════ */
${wrap(':root', aliases.map(a => [a, `var(--color-${a})`]), 4)}
@supports (color: oklch(0% 0 0)) {
  @media (color-gamut: p3) {
${wrap('  :root', kept.map(([k, v]) => [k, v]), 3).replace(/\n {2}(?=--)/g, '\n    ').replace(/\n\}$/, '\n  }')}
  }
}
`;

if (CHECK) {
  let bad = 0;
  for (const [f, want] of [['palette.css', paletteCss], ['gamut.css', gamutCss]]) {
    let have = ''; try { have = readFileSync(path.join(OUT, f), 'utf8'); } catch {}
    const ok = have === want; if (!ok) bad++;
    console.log(`${ok ? '✓' : '✗'} ${f}（${OUT}）${ok ? '' : ' 與產生器輸出不同'}`);
  }
  console.log(`色盤 ${palette.length}、別名 ${aliases.length}（孤兒 ${orphan.join(' ')}）、原站升級 ${ups.length}、收 ${kept.length}、不收 ${dropped.length}（${dropped.map(d => d[0]).join(' ')}）`);
  process.exit(bad ? 1 : 0);
}
mkdirSync(OUT, { recursive: true });
writeFileSync(path.join(OUT, 'palette.css'), paletteCss);
writeFileSync(path.join(OUT, 'gamut.css'), gamutCss);
console.log(`寫入 ${OUT}/palette.css、gamut.css｜色盤 ${palette.length}、別名 ${aliases.length}（孤兒 ${orphan.join(' ')}）、原站升級 ${ups.length}、收 ${kept.length}、不收 ${dropped.length}（${dropped.map(d => d[0]).join(' ')}）`);
