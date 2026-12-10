#!/usr/bin/env node
/**
 * _cy-contrast.mjs — contrast-yield 的對比實算
 *
 * 🔴 為什麼要自己寫一支：G-7 —— verify / audit-render / check-bundles
 *    驗的都是「bundle 有沒有自相矛盾」，沒有一關會去算
 *    「我在註解裡寫的那個對比數字是不是真的」。
 *    tategaki-column 那次我在 colors.css 註解裡編了三個對比值，
 *    五支通用驗證器一支都沒抓到。
 *
 * 🔴 顏色正規化一律走 canvas（KNOWN-ISSUES 2026-09-25 第二條）——
 *    這裡在 Node 沒有 canvas，所以只收 #RRGGBB，
 *    遇到看不懂的值就**報錯中止**，不是回 null 往下走。
 *
 * 用法：node scripts/_cy-contrast.mjs
 */
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const CSS = path.join(ROOT, 'bundles/contrast-yield/tokens/colors.css');

function hex2rgb(h) {
  const m = /^#([0-9a-f]{6})$/i.exec(h.trim());
  if (!m) throw new Error(`不是 #RRGGBB：${h}`);
  const n = parseInt(m[1], 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}
const lin = c => { c /= 255; return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; };
const lum = ([r, g, b]) => 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
function ratio(a, b) {
  const [x, y] = [lum(hex2rgb(a)), lum(hex2rgb(b))].sort((p, q) => q - p);
  return (x + 0.05) / (y + 0.05);
}
function hsl(hex) {
  const [r, g, b] = hex2rgb(hex).map(v => v / 255);
  const mx = Math.max(r, g, b), mn = Math.min(r, g, b), d = mx - mn;
  let h = 0;
  if (d) {
    if (mx === r) h = ((g - b) / d) % 6;
    else if (mx === g) h = (b - r) / d + 2;
    else h = (r - g) / d + 4;
    h *= 60; if (h < 0) h += 360;
  }
  const l = (mx + mn) / 2;
  const s = d === 0 ? 0 : d / (1 - Math.abs(2 * l - 1));
  return { h: Math.round(h), s: Math.round(s * 100), l: Math.round(l * 100) };
}

/** 從 CSS 抽出某個 @media 區塊（或根層）裡的 token */
function tokens(css, media) {
  let block;
  if (media === null) {
    // 根層 :root（檔案裡第一個，@media 之前）
    const upTo = css.search(/@media/);
    block = css.slice(0, upTo < 0 ? css.length : upTo);
  } else {
    const re = new RegExp(`@media\\s*\\(${media}\\)\\s*\\{`);
    const m = re.exec(css);
    if (!m) throw new Error(`找不到 @media (${media})`);
    // 手動配對大括號
    let i = m.index + m[0].length, depth = 1, start = i;
    while (i < css.length && depth > 0) {
      if (css[i] === '{') depth++;
      else if (css[i] === '}') depth--;
      i++;
    }
    block = css.slice(start, i - 1);
  }
  const out = {};
  for (const m of block.matchAll(/(--cy-[\w-]+)\s*:\s*([^;]+);/g)) out[m[1]] = m[2].trim();
  return out;
}

const css = await readFile(CSS, 'utf8');
const base = tokens(css, null);
const more = tokens(css, 'prefers-contrast:\\s*more');
const less = tokens(css, 'prefers-contrast:\\s*less');
const forced = tokens(css, 'forced-colors:\\s*active');

let fail = 0, n = 0;
const chk = (label, fg, bg, min) => {
  n++;
  const r = ratio(fg, bg);
  const pass = r >= min;
  if (!pass) fail++;
  console.log(`  ${pass ? '✅' : '🔴'} ${label.padEnd(40)} ${fg} on ${bg} = ${r.toFixed(2)}  (需 ≥ ${min})`);
  return r;
};

console.log('\n【根層 — 一般模式】');
const P = base['--cy-page'], S = base['--cy-surface'], LIFT = base['--cy-surface-lift'];
chk('body 文字對紙面', base['--cy-ink'], P, 4.5);
chk('連結色對紙面', base['--cy-accent'], P, 4.5);
chk('連結色對表面', base['--cy-accent'], S, 4.5);
chk('已訪連結對紙面', base['--cy-visited'], P, 4.5);
chk('muted 對紙面', base['--cy-muted'], P, 4.5);
chk('白字疊主按鈕', '#FFFFFF', base['--cy-accent-strong'], 4.5);
chk('白字疊 hover 按鈕', '#FFFFFF', base['--cy-accent-hover'], 4.5);
chk('白字疊 active 按鈕', '#FFFFFF', base['--cy-accent-active'], 4.5);
chk('深色帶文字', base['--cy-band-ink'], base['--cy-band'], 4.5);
chk('深色帶(alt)文字', base['--cy-band-ink'], base['--cy-band-alt'], 4.5);
chk('深色帶(deep)文字', base['--cy-band-ink'], base['--cy-band-alt-deep'], 4.5);
chk('ink 疊 lift 表面', base['--cy-ink'], LIFT, 4.5);
chk('ink 疊 sink 表面', base['--cy-ink'], base['--cy-surface-sink'], 4.5);
// 語意底 + 一般文字（USWDS alert 是深字疊淺底）
for (const k of ['info', 'success', 'warning', 'error'])
  chk(`ink 疊 ${k} 底`, base['--cy-ink'], base[`--cy-${k}-bg`], 4.5);
// 邊框對表面：非文字，UI 元件邊界需 3:1（WCAG 1.4.11）
chk('border-strong 對紙面(UI 3:1)', base['--cy-border-strong'], P, 3);
chk('焦點環對紙面(UI 3:1)', base['--cy-focus'], P, 3);

console.log('\n【prefers-contrast: more — 必須比一般模式更高】');
const mP = more['--cy-page'];
for (const [label, key] of [['連結色', '--cy-accent'], ['muted', '--cy-muted'], ['info', '--cy-info'],
                            ['success', '--cy-success'], ['warning', '--cy-warning'], ['error', '--cy-error']]) {
  const rBase = ratio(base[key], P), rMore = ratio(more[key], mP);
  n++;
  const better = rMore > rBase;
  const hi = rMore >= 7;      // AAA
  if (!better || !hi) fail++;
  console.log(`  ${better && hi ? '✅' : '🔴'} ${label.padEnd(12)} ${base[key]}→${more[key]}  ${rBase.toFixed(2)} → ${rMore.toFixed(2)}` +
              `  ${better ? '(提升)' : '🔴(沒提升)'} ${hi ? '(AAA)' : '🔴(未達 AAA 7:1)'}`);
}
console.log('\n  色相位移檢查（more 模式只准壓明度，不准換色相）：');
for (const [label, key] of [['accent', '--cy-accent'], ['info', '--cy-info'],
                            ['success', '--cy-success'], ['warning', '--cy-warning'], ['error', '--cy-error']]) {
  const a = hsl(base[key]), b = hsl(more[key]);
  let d = Math.abs(a.h - b.h); if (d > 180) d = 360 - d;
  n++;
  const ok = d <= 25;
  if (!ok) fail++;
  console.log(`  ${ok ? '✅' : '🔴'} ${label.padEnd(12)} h ${String(a.h).padStart(3)}° → ${String(b.h).padStart(3)}°  (Δ${d}°, 需 ≤25°)  l ${a.l}% → ${b.l}%`);
}

console.log('\n【prefers-contrast: less — 文字仍須 AA，只有分隔線可以變柔】');
const lIn = less['--cy-ink'] || base['--cy-ink'];
chk('less 模式文字對紙面', lIn, base['--cy-page'], 4.5);
{
  n++;
  const rb = ratio(base['--cy-border'], base['--cy-page']);
  const rl = ratio(less['--cy-border'], base['--cy-page']);
  const ok = rl < rb;
  if (!ok) fail++;
  console.log(`  ${ok ? '✅' : '🔴'} ${'分隔線確實變柔'.padEnd(36)} ${rb.toFixed(2)} → ${rl.toFixed(2)}  (需下降)`);
}

console.log('\n【forced-colors: active — 不得殘留任何色碼】');
{
  const bad = Object.entries(forced).filter(([, v]) => /#[0-9a-f]{3,8}|rgba?\(|oklch\(|hsla?\(/i.test(v));
  n++;
  if (bad.length) { fail++; console.log(`  🔴 有 ${bad.length} 個 token 還帶著色碼：`); for (const [k, v] of bad) console.log(`       ${k}: ${v}`); }
  else console.log(`  ✅ ${Object.keys(forced).length} 個 token 全部指向系統色關鍵字或長度值`);

  // 每個根層色彩 token 都必須在 forced 區塊裡有對應（否則會殘留死色碼）
  const colorish = Object.keys(base).filter(k => /^#/.test(base[k]));
  const missing = colorish.filter(k => !(k in forced));
  n++;
  if (missing.length) { fail++; console.log(`  🔴 ${missing.length} 個色彩 token 在 forced-colors 下沒有覆寫：${missing.join(', ')}`); }
  else console.log(`  ✅ ${colorish.length} 個色彩 token 全部有 forced-colors 覆寫`);
}

console.log(`\n${fail === 0 ? '✅' : '🔴'} ${n - fail}/${n} 項通過`);
process.exit(fail === 0 ? 0 : 1);
