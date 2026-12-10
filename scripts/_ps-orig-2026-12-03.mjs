#!/usr/bin/env node
/* _ps-orig-2026-12-03.mjs — 原站（planetscale.com，capture planetscale-gamut）色域分級的統計：只讀 capture 的 styles.css 與 page.html，不開瀏覽器
 *
 * 原站三層：
 *   ① 色盤  --color-<hue>-<N>: #hex           （Tailwind v4 @theme，只有 sRGB）
 *   ② 色階  --<hue>-<N>: var(--color-<hue>-<N>) （:root, .invert-color-mode）
 *           @media (color-gamut: p3) { :root, .light, .dark .invert-color-mode { --<hue>-<N>: oklch(…) } } ← 分級只發生在這層
 *   ③ 角色  --text-blue: var(--blue-600)、深色 var(--blue-400) …
 *
 * 印：
 *   A  color-gamut 條件數、條件內自訂／非自訂宣告數、外面有沒有 @supports
 *   B  每個色盤階：hex → oklch(L C h)；有沒有分級；分級的值超不超出 sRGB；升級值壓回 sRGB（夾到 [0,1]）後與地板的 ΔE（OK ×100）
 *   C  讀取端：繞過②直接讀①的（var(--color-<hue>-N) 在別名區塊以外、Tailwind utility class bg-/text-/border-<hue>-N）vs 讀②的
 *   D  地板與升級的選擇器是否一致；page.html 有沒有 .invert-color-mode
 * ⚠ 數字都在執行時從檔案數出來（G-226／G-227），不寫死
 */
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const CAP = path.join(ROOT, 'captures/planetscale-gamut');
const css = readFileSync(path.join(CAP, 'styles.css'), 'utf8');
const html = readFileSync(path.join(CAP, 'page.html'), 'utf8');

// ── 色彩換算 ──
const hex2rgb = h => { h = h.replace('#', ''); if (h.length <= 4) h = [...h].map(c => c + c).join(''); return [0, 2, 4].map(i => parseInt(h.slice(i, i + 2), 16) / 255); };
const lin = c => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
const gam = c => (c <= 0.0031308 ? 12.92 * c : 1.055 * c ** (1 / 2.4) - 0.055);
function linsrgb2oklab([r, g, b]) {
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  return [0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s, 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s, 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s];
}
const srgb2oklab = rgb => linsrgb2oklab(rgb.map(lin));
function oklab2linsrgb([L, a, b]) {
  const l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3, m = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3, s = (L - 0.0894841775 * a - 1.291485548 * b) ** 3;
  return [4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s, -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s, -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s];
}
// linear sRGB → linear Display P3（同一個 D65 白點；矩陣 = P3 的 XYZ 逆矩陣 × sRGB 的 XYZ 矩陣）
const linsrgb2linp3 = ([r, g, b]) => [0.8224621 * r + 0.177538 * g, 0.0331941 * r + 0.9668058 * g, 0.0170827 * r + 0.0723974 * g + 0.9105199 * b];
const oklch2oklab = (L, C, h) => [L, C * Math.cos(h * Math.PI / 180), C * Math.sin(h * Math.PI / 180)];
const toLch = ([L, a, b]) => [L, Math.hypot(a, b), ((Math.atan2(b, a) * 180) / Math.PI + 360) % 360];
const dE = (p, q) => 100 * Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]);
const EPS = 0.002;
const out = v => v.some(x => x < -EPS || x > 1 + EPS);
const parseOklch = s => { const m = s.match(/oklch\(\s*([\d.]+)%\s+([\d.]+)\s+([\d.]+)\s*\)/); return m ? [+m[1] / 100, +m[2], +m[3]] : null; };

// ── A：條件 ──
const gates = [...css.matchAll(/@media\s*\(\s*color-gamut\s*:\s*p3\s*\)\s*\{/g)];
const gateBodies = gates.map(g => { let i = g.index + g[0].length, d = 1; const s = i; while (d && i < css.length) { if (css[i] === '{') d++; else if (css[i] === '}') d--; i++; } return css.slice(s, i - 1); });
const declsIn = gateBodies.join('\n');
const customIn = (declsIn.match(/--[\w-]+\s*:/g) || []).length;
const plainIn = (declsIn.replace(/--[\w-]+\s*:[^;}]*/g, '').replace(/^[^{]*\{/, '').match(/[\w-]+\s*:/g) || []).length;
const supWrap = gates.map(g => { const before = css.slice(Math.max(0, g.index - 400), g.index); const lastSup = before.lastIndexOf('@supports'), lastClose = before.lastIndexOf('}'); return lastSup > lastClose; });
const gateSel = (declsIn.match(/^\s*([^{]+)\{/) || [])[1]?.trim();
console.log(`A  @media (color-gamut: p3) ${gates.length} 個；條件內自訂屬性 ${customIn}、非自訂 ${plainIn}；外層 @supports ${supWrap.filter(Boolean).length}/${gates.length}`);
console.log(`   條件內選擇器：${gateSel}`);
const otherWide = (css.split(declsIn).join('').match(/oklch\(|display-p3/g) || []).length;
console.log(`   條件外的 oklch(／display-p3 字面值：${otherWide}`);

// ── B：色盤 vs 分級 ──
const palette = {}; for (const m of css.matchAll(/--color-([a-z]+)-(\d+)\s*:\s*(#[0-9a-fA-F]{3,8})\b/g)) palette[`${m[1]}-${m[2]}`] ??= m[3];
const graded = {}; for (const m of declsIn.matchAll(/--([a-z]+-\d+)\s*:\s*(oklch\([^)]*\))/g)) graded[m[1]] = m[2];
const aliasFloor = {}; for (const m of css.matchAll(/--([a-z]+-\d+)\s*:\s*var\(--color-([a-z]+-\d+)\)/g)) aliasFloor[m[1]] = m[2];
const rows = [];
for (const [k, hx] of Object.entries(palette)) {
  const lab = srgb2oklab(hex2rgb(hx)); const [L, C, h] = toLch(lab);
  const r = { k, hx, L, C, h, alias: k in aliasFloor, graded: k in graded };
  if (r.graded) {
    const up = oklch2oklab(...parseOklch(graded[k]));
    const ls = oklab2linsrgb(up); r.oogS = out(ls); r.oogP3 = out(linsrgb2linp3(ls));
    const clip = linsrgb2oklab(ls.map(v => Math.min(1, Math.max(0, v))));
    r.dEclip = dE(clip, lab); r.dE = dE(up, lab); r.upC = toLch(up)[1]; r.dh = toLch(up)[2] - h; r.dL = up[0] - L;
  }
  rows.push(r);
}
const hues = [...new Set(rows.map(r => r.k.split('-')[0]))];
console.log(`\nB  色盤 ${rows.length} 階（${hues.join('/')}）；色階別名 ${Object.keys(aliasFloor).length}；分級 ${Object.keys(graded).length}；分級但不在色盤 ${Object.keys(graded).filter(k => !(k in palette)).join(' ') || '0'}`);
for (const hue of hues) {
  const rs = rows.filter(r => r.k.startsWith(hue + '-'));
  console.log(`   ${hue.padEnd(7)} ${rs.map(r => `${r.k.split('-')[1]}${r.graded ? '*' : ''}`).join(' ')}   （* 分級 ${rs.filter(r => r.graded).length}/${rs.length}；未分級最高 C ${Math.max(0, ...rs.filter(r => !r.graded).map(r => r.C)).toFixed(3)}）`);
}
const g = rows.filter(r => r.graded), ng = rows.filter(r => !r.graded && !/gray|white|black/.test(r.k));
const med = a => { const s = [...a].sort((x, y) => x - y); return s.length ? s[Math.floor(s.length / 2)] : NaN; };
const hd = d => Math.abs(((d + 540) % 360) - 180);
console.log(`   分級的 ${g.length} 個：升級值超出 sRGB ${g.filter(r => r.oogS).length}、超出 P3 ${g.filter(r => r.oogP3).length}；地板 C 中位 ${med(g.map(r => r.C)).toFixed(3)}、升級 C 中位 ${med(g.map(r => r.upC)).toFixed(3)}`);
console.log(`   升級與地板 ΔE 中位 ${med(g.map(r => r.dE)).toFixed(2)}／最大 ${Math.max(...g.map(r => r.dE)).toFixed(2)}；升級壓回 sRGB（夾）與地板 ΔE 中位 ${med(g.map(r => r.dEclip)).toFixed(2)}／最大 ${Math.max(...g.map(r => r.dEclip)).toFixed(2)}；|ΔL| 最大 ${Math.max(...g.map(r => Math.abs(r.dL))).toFixed(3)}；|Δh| 最大 ${Math.max(...g.map(r => hd(r.dh))).toFixed(1)}°`);
console.log(`   未分級的有彩階 ${ng.length} 個：地板 C 中位 ${med(ng.map(r => r.C)).toFixed(3)}；C ≥ .15 的 ${ng.filter(r => r.C >= 0.15).length} 個：${ng.filter(r => r.C >= 0.15).map(r => `${r.k}(${r.C.toFixed(3)})`).join(' ')}`);
const gs = [...g].sort((p, q) => p.C - q.C); console.log(`   分級的地板 C 最小 ${gs[0].C.toFixed(3)}（${gs[0].k}）`);
if (process.env.V) for (const r of g) console.log(`     ${r.k.padEnd(11)} ${r.hx} L ${r.L.toFixed(3)} C ${r.C.toFixed(3)} h ${r.h.toFixed(1)} → ${graded[r.k]}  oogS ${r.oogS} oogP3 ${r.oogP3} ΔE ${r.dE.toFixed(2)} ΔEclip ${r.dEclip.toFixed(2)}`);

// ── C：讀取端 ──
const aliasBlock = css.match(/:root,\s*\.invert-color-mode\s*\{[^}]*--gray-50\s*:\s*var\(--color-gray-50\)[^}]*\}/)?.[0] || '';
const cssNoAlias = css.replace(aliasBlock, '');
const HUES = hues.filter(h => h !== 'gray').join('|');
const reTier1 = new RegExp(`var\\(--color-(${HUES})-(\\d+)\\)`, 'g');
const reTier2 = new RegExp(`var\\(--(${HUES})-(\\d+)\\)`, 'g');
const t1 = [...cssNoAlias.matchAll(reTier1)].map(m => `${m[1]}-${m[2]}`), t2 = [...cssNoAlias.matchAll(reTier2)].map(m => `${m[1]}-${m[2]}`);
const t1g = t1.filter(k => k in graded);
console.log(`\nC  styles.css（扣掉別名區塊）：直接讀色盤 var(--color-<hue>-N) ${t1.length} 處（該階有分級、卻因此拿不到升級的 ${t1g.length}：${[...new Set(t1g)].join(' ')}）；讀色階 var(--<hue>-N) ${t2.length} 處`);
const reCls = new RegExp(`(?:^|[\\s"'])(?:[a-z-]+:)*(?:bg|text|border|border-[trblxy]|fill|stroke|from|to|via|decoration|outline|ring)-(${HUES})-(\\d+)(?=[\\s"'/])`, 'g');
const cls = [...html.matchAll(reCls)].map(m => `${m[1]}-${m[2]}`);
const cnt = a => Object.entries(a.reduce((o, k) => (o[k] = (o[k] || 0) + 1, o), {})).map(([k, v]) => `${k}×${v}`).join(' ');
console.log(`   page.html 的色盤 utility class（bg-/text-/border-<hue>-N…）${cls.length} 處；該階有分級的 ${cls.filter(k => k in graded).length}：${cnt(cls.filter(k => k in graded))}`);
const h1 = css.match(/\bh1\s*\{[^}]*?border-color:\s*([^;]+);/); console.log(`   h1 左側強調線：border-color ${h1 ? h1[1] : '（沒找到）'}`);
const aRule = css.match(/(?:^|\s)a\s*\{\s*color:\s*([^;]+);/); console.log(`   a：color ${aRule ? aRule[1] : '（沒找到）'}`);
for (const sel of ['.btn', '.btn-outline', '.btn-sm']) { const m = css.match(new RegExp(`(?:^|[\\s,}])\\${sel}\\s*\\{[^}]*\\}`)); console.log(`   ${sel}：${m ? m[0].trim().slice(0, 260) : '（沒找到）'}`); }

// ── D：選擇器 ──
const floorSel = css.match(/([^{}]+)\{[^}]*--purple-500\s*:\s*var\(--color-purple-500\)/)?.[1].trim();
console.log(`\nD  地板選擇器「${floorSel}」 vs 升級選擇器「${gateSel}」`);
const inv = (html.match(/invert-color-mode/g) || []).length; console.log(`   page.html 出現 invert-color-mode ${inv} 次；<html …> ${html.match(/<html[^>]*>/)?.[0]}`);
