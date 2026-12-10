#!/usr/bin/env node
/* _rg-orig-2026-12-02.mjs — resend.com 原站的色域分級長什麼樣（讀 captures/resend-gamut/styles.css 文字，不開瀏覽器）
 * 印：每個 @media (color-gamut: p3) 區塊的選擇器、宣告數；p3 token 與同名 sRGB token 的配對；
 *     每對換算到 sRGB 後的差（ΔE OK）與 p3 值是否超出 sRGB；元件規則裡寫字面 display-p3 的數量。
 * 解析：手寫括號平衡（CSS 是壓縮過的單行），@media／@supports／@layer 與 CSS 巢狀都遞迴。
 */
import { readFileSync } from 'node:fs';
const css = readFileSync(new URL('../captures/resend-gamut/styles.css', import.meta.url), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');

function blocks(src) { // 回傳 [prelude, body]
  const out = []; let i = 0;
  while (i < src.length) {
    const ob = src.indexOf('{', i); if (ob < 0) break;
    let prelude = src.slice(i, ob); const sc = prelude.lastIndexOf(';'); if (sc >= 0) prelude = prelude.slice(sc + 1);
    let d = 1, j = ob + 1;
    while (j < src.length && d) { const c = src[j]; if (c === '{') d++; else if (c === '}') d--; j++; }
    out.push([prelude.replace(/^[}\s]+/, '').trim(), src.slice(ob + 1, j - 1)]);
    i = j;
  }
  return out;
}
const decls = body => body.replace(/[^;{}]*\{[^{}]*\}/g, '').split(';').map(s => s.trim()).filter(s => s.includes(':')).map(s => { const k = s.indexOf(':'); return [s.slice(0, k).trim(), s.slice(k + 1).trim()]; });

const srgbVars = new Map(); const p3Vars = new Map(); let gateBlocks = 0; const gateSel = new Map(); let p3Literal = 0, p3LiteralInGate = 0, gateNonVar = 0; const p3LitEx = [];
function visit(list, inGate) {
  for (const [pre, body] of list) {
    if (/^@(media|supports|layer|container)/.test(pre)) {
      const g = inGate || /color-gamut/.test(pre); if (/color-gamut/.test(pre)) gateBlocks++;
      visit(blocks(body), g); continue;
    }
    if (pre.startsWith('@')) continue;
    for (const [k, v] of decls(body)) {
      if (/display-p3/.test(v)) { if (inGate) p3LiteralInGate++; else { p3Literal++; if (p3LitEx.length < 6) p3LitEx.push(pre.slice(0, 50) + ' { ' + k + ': ' + v.slice(0, 60)); } }
      if (!k.startsWith('--')) { if (inGate) gateNonVar++; continue; }
      if (inGate) { p3Vars.set(pre + '::' + k, v); gateSel.set(pre, (gateSel.get(pre) || 0) + 1); }
      else if (!srgbVars.has(pre + '::' + k)) srgbVars.set(pre + '::' + k, v);
    }
    if (body.includes('{')) visit(blocks(body), inGate);
  }
}
visit(blocks(css), false);
console.log(`@media color-gamut 區塊 ${gateBlocks}；區塊內自訂屬性 ${p3Vars.size}、非自訂屬性 ${gateNonVar}；區塊外寫 display-p3 字面值 ${p3Literal}（區塊內 ${p3LiteralInGate}）`);
console.log('區塊內選擇器（宣告數）：'); for (const [s, n] of [...gateSel].sort((a, b) => b[1] - a[1]).slice(0, 24)) console.log(`  ${n.toString().padStart(4)}  ${s.slice(0, 100)}`);
if (p3LitEx.length) console.log('區塊外 display-p3 例：\n  ' + p3LitEx.join('\n  '));

const hexToRgb = h => { if (h.length <= 4) h = [...h].map(c => c + c).join(''); return [0, 2, 4].map(i => parseInt(h.slice(i, i + 2), 16) / 255).concat(h.length === 8 ? [parseInt(h.slice(6, 8), 16) / 255] : [1]); };
const lin = c => c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
const p3ToSrgbLin = ([r, g, b]) => { const [R, G, B] = [r, g, b].map(lin); return [1.2249401 * R - 0.2249404 * G, -0.0420569 * R + 1.0420571 * G, -0.0196376 * R - 0.0786361 * G + 1.0982735 * B]; };
const toOklab = ([r, g, b]) => { const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b), m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b), s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  return [0.2104542553 * l + 0.7936177850 * m - 0.0040720468 * s, 1.9779984951 * l - 2.4285922050 * m + 0.4505937099 * s, 0.0259040371 * l + 0.7827717662 * m - 0.8086757660 * s]; };
const parseSrgb = v => { let m;
  if ((m = v.match(/^#([0-9a-f]{3,8})$/i))) return hexToRgb(m[1]);
  if ((m = v.match(/^rgba?\(([^)]*)\)$/))) { const t = m[1].split(/[\s,\/]+/).filter(Boolean).map((x, i) => x.endsWith('%') ? (i < 3 ? parseFloat(x) / 100 * 255 : parseFloat(x) / 100) : parseFloat(x)); return [t[0] / 255, t[1] / 255, t[2] / 255, t[3] ?? 1]; }
  return null; };
const parseP3 = v => { const m = v.match(/^color\(display-p3 ([^)]*)\)$/); if (!m) return null; const t = m[1].split(/[\s\/]+/).filter(Boolean).map(x => x.endsWith('%') ? parseFloat(x) / 100 : parseFloat(x)); return [t[0], t[1], t[2], t[3] ?? 1]; };
let pairs = 0, unpaired = 0, oog = 0, nonP3 = 0; const rows = []; const deltas = []; const nonP3Ex = []; const unEx = [];
for (const [key, v] of p3Vars) {
  const p = parseP3(v); if (!p) { nonP3++; if (nonP3Ex.length < 4) nonP3Ex.push(key.split('::')[1] + ': ' + v.slice(0, 50)); continue; }
  const [sel, name] = key.split('::');
  const exact = srgbVars.get(key); let s = exact; if (s === undefined) for (const [k2, v2] of srgbVars) if (k2.endsWith('::' + name)) { s = v2; break; }
  const lp = p3ToSrgbLin(p); const isO = lp.some(x => x < -0.002 || x > 1.002); if (isO) oog++;
  const sr = s && parseSrgb(s); if (!sr) { unpaired++; if (unEx.length < 4) unEx.push(name + ' ← ' + String(s).slice(0, 40)); continue; }
  pairs++;
  const a = toOklab(lp.map(x => Math.min(1, Math.max(0, x)))), b = toOklab(sr.slice(0, 3).map(lin));
  const dE = Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]) * 100; deltas.push(dE);
  const C = Math.hypot(b[1], b[2]);
  rows.push({ name, sel: sel.slice(0, 24), s, v: v.slice(0, 44), dE, C, isO, dA: Math.abs(p[3] - sr[3]), sameSel: exact !== undefined });
}
console.log(`\n配對：p3 token ${p3Vars.size}（非 display-p3 值 ${nonP3}${nonP3Ex.length ? '：' + nonP3Ex.join(' ｜ ') : ''}）→ 有同名 sRGB ${pairs}（同選擇器 ${rows.filter(r => r.sameSel).length}）、找不到 ${unpaired}${unEx.length ? '：' + unEx.join(' ｜ ') : ''}；p3 值超出 sRGB ${oog}`);
deltas.sort((a, b) => a - b); const q = p => deltas[Math.floor((deltas.length - 1) * p)]?.toFixed(2);
console.log(`ΔE_OK×100（p3 壓回 sRGB 後 vs sRGB 地板）min ${q(0)} p50 ${q(.5)} p90 ${q(.9)} max ${q(1)}；alpha 不同 ${rows.filter(r => r.dA > 0.002).length}`);
const bins = [['彩度<0.04（中性）', r => r.C < 0.04], ['0.04–0.12', r => r.C >= 0.04 && r.C < 0.12], ['≥0.12（高彩）', r => r.C >= 0.12]];
for (const [k, f] of bins) { const arr = rows.filter(f); const md = arr.map(r => r.dE).sort((a, b) => a - b)[arr.length >> 1]; console.log(`  ${k.padEnd(14)} n=${arr.length} 超出sRGB=${arr.filter(r => r.isO).length} ΔE中位=${md === undefined ? '-' : md.toFixed(2)}`); }
const pick = process.env.ALL ? rows : rows.filter((r, i) => i % Math.max(1, Math.floor(rows.length / 24)) === 0);
for (const r of pick) console.log(`  ${r.name.padEnd(24)} ${r.sel.padEnd(24)} ${String(r.s).padEnd(26)} ${r.v.padEnd(44)} ΔE ${r.dE.toFixed(2)} C ${r.C.toFixed(3)}${r.isO ? ' OOG' : ''}${r.dA > 0.002 ? ' Δα ' + r.dA.toFixed(3) : ''}`);
