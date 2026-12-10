#!/usr/bin/env node
/**
 * _cand-pref-scan-2026-09-29.mjs
 * 為「使用者偏好適配」維度找候選站。
 *
 * 判準（不是「有沒有 prefers-reduced-motion」—— 全庫 121 處人人都有）：
 *   ① prefers-contrast: more / less 各自有一套 token（不是只關掉陰影）
 *   ② forced-colors: active 改用系統顏色關鍵字（CanvasText / LinkText / …）
 *   ③ prefers-reduced-transparency / reduced-data
 *   ④ 系統色關鍵字的使用量
 *
 * ⚠ G-20：只算有真正值的宣告，排除 unset/initial/revert/inherit。
 * ⚠ G-27：本腳本只看 CSS 有沒有；選定後必須開真瀏覽器量 computed。
 */
import { writeFile } from 'node:fs/promises';

const SITES = [
  'https://api.example.com/',
  'https://api.example.com/',
  'https://api.example.com/',
  'https://api.example.com/',
  'https://api.example.com/',
  'https://spectrum.adobe.com/',
  'https://api.example.com/',
  'https://developer.mozilla.org/en-US/',
  'https://api.example.com/',
  'https://api.example.com/',
  'https://api.example.com/',
  'https://www.w3.org/WAI/ARIA/apg/',
  'https://api.example.com/',
  'https://api.example.com/',
  'https://api.example.com/',
  'https://api.example.com/',
  'https://api.example.com/',
  'https://api.example.com/',
  'https://api.example.com/',
  'https://api.example.com/',
  'https://api.example.com/',
  'https://api.example.com/',
  'https://api.example.com/',
  'https://api.example.com/',
  'https://api.example.com/',
  'https://api.example.com/wet-boew/index-en.html',
  'https://api.example.com/',
  'https://api.example.com/',
  'https://api.example.com/',
  'https://api.example.com/',
];

const PATTERNS = {
  prefersContrast:  /@media[^{]*prefers-contrast\s*:\s*(more|less|custom)/gi,
  forcedColors:     /@media[^{]*forced-colors\s*:\s*active/gi,
  reducedTrans:     /prefers-reduced-transparency/gi,
  reducedData:      /prefers-reduced-data/gi,
  systemColors:     /\b(CanvasText|Canvas|LinkText|VisitedText|ButtonText|ButtonFace|ButtonBorder|Highlight|HighlightText|Field|FieldText|GrayText|SelectedItem|SelectedItemText|Mark|MarkText|AccentColor|AccentColorText)\b(?=\s*[;,)}\s])/g,
  forcedColorAdjust:/forced-color-adjust\s*:\s*[a-z]/gi,
  reducedMotion:    /prefers-reduced-motion/gi,
  cssVars:          /--[a-z][\w-]*\s*:/gi,
};

const UA = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126 Safari/537.36';

async function get(url, ms = 20000) {
  const ac = new AbortController();
  const t = setTimeout(() => ac.abort(), ms);
  try {
    const r = await fetch(url, { signal: ac.signal, headers: { 'user-agent': UA, accept: '*/*' }, redirect: 'follow' });
    if (!r.ok) return { err: `HTTP ${r.status}`, finalUrl: r.url };
    return { body: await r.text(), finalUrl: r.url };
  } catch (e) { return { err: e.name === 'AbortError' ? 'timeout' : String(e.message || e) }; }
  finally { clearTimeout(t); }
}

function cssLinks(html, base) {
  const out = new Set();
  for (const m of html.matchAll(/<link\b[^>]*>/gi)) {
    const tag = m[0];
    if (!/rel\s*=\s*["']?[^"'>]*stylesheet/i.test(tag)) continue;
    const h = tag.match(/href\s*=\s*["']([^"']+)["']/i);
    if (h) { try { out.add(new URL(h[1], base).href); } catch {} }
  }
  return [...out].slice(0, 12);
}

/** 排除 unset/initial/revert/inherit 的佔位宣告（G-20 假陽性） */
function strip(css) {
  return css.replace(/[a-z-]+\s*:\s*(unset|initial|revert|revert-layer|inherit)\s*(!important)?\s*;/gi, '');
}

const results = [];
for (const site of SITES) {
  const page = await get(site);
  if (page.err) { results.push({ site, err: page.err }); console.log(`✗ ${site}  ${page.err}`); continue; }
  const base = page.finalUrl || site;
  let css = '';
  // 內嵌 <style>
  for (const m of page.body.matchAll(/<style\b[^>]*>([\s\S]*?)<\/style>/gi)) css += '\n' + m[1];
  const links = cssLinks(page.body, base);
  let fetched = 0;
  for (const l of links) {
    const r = await get(l);
    if (r.body) { css += '\n' + r.body; fetched++; }
  }
  css = strip(css);
  const c = {};
  for (const [k, re] of Object.entries(PATTERNS)) c[k] = (css.match(re) || []).length;
  const row = { site, finalUrl: base, cssFiles: fetched, cssKB: Math.round(css.length / 1024), ...c };
  results.push(row);
  console.log(
    `${(c.prefersContrast || c.forcedColors) ? '✓' : ' '} ${site.padEnd(46)}` +
    ` contrast=${String(c.prefersContrast).padStart(3)}` +
    ` forced=${String(c.forcedColors).padStart(3)}` +
    ` sysColor=${String(c.systemColors).padStart(4)}` +
    ` fca=${String(c.forcedColorAdjust).padStart(3)}` +
    ` rTrans=${String(c.reducedTrans).padStart(2)}` +
    ` rMotion=${String(c.reducedMotion).padStart(3)}` +
    ` vars=${String(c.cssVars).padStart(5)}` +
    ` css=${row.cssKB}KB/${fetched}`
  );
}

await writeFile(new URL('./_cand-pref-2026-09-29.json', import.meta.url), JSON.stringify(results, null, 2));
console.log('\n→ scripts/_cand-pref-2026-09-29.json');

const ranked = results.filter(r => !r.err)
  .map(r => ({ ...r, score: r.prefersContrast * 3 + r.forcedColors * 2 + Math.min(r.systemColors, 60) * 0.5 + r.reducedTrans * 3 }))
  .sort((a, b) => b.score - a.score).slice(0, 8);
console.log('\n前 8 名（contrast×3 + forced×2 + 系統色×0.5 + reducedTrans×3）：');
for (const r of ranked) console.log(`  ${String(Math.round(r.score)).padStart(4)}  ${r.site}`);
