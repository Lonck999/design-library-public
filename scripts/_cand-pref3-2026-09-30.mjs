#!/usr/bin/env node
/**
 * _cand-pref3-2026-09-30.mjs — preference-adaptive 第 2 份：第二批候選站 CSS 掃描
 *
 * 09-29 掃的 30 站偏向「無障礙專家部落格」，結論是實作集中在政府／企業設計系統
 * （法規要求，不是自發選擇）。本批就直接掃政府與企業設計系統，30 站全新。
 *
 * 判準同 _cand-pref-scan-2026-09-29.mjs（沿用同一把尺，才能跟昨天的數字比）：
 *   ① prefers-contrast: more / less 各一套 token　← 昨天 30 站全 0，本類核心缺口
 *   ② forced-colors: active 改用系統色關鍵字
 *   ③ prefers-reduced-transparency / reduced-data
 *   ④ 系統色關鍵字使用量
 *
 * ⚠ G-20：排除 unset/initial/revert/inherit 的佔位宣告。
 * ⚠ G-27：本腳本只看 CSS 有沒有；選定後必須開真瀏覽器量 computed。
 * 🔴 G-133：訊號最強的可能是「已經收錄過的來源」—— EXCLUDE 清單見下。
 */
import { writeFile } from 'node:fs/promises';

/** 🔴 已收錄／已否決，不得再選（G-124 / G-133） */
const EXCLUDED = {
  'designsystem.digital.gov': 'contrast-yield（本分類第 1 份）',
  'carbondesignsystem.com': '＝已收錄的 ibm，且是 G-7 來源污染事故現場',
  'primer.style': '已收錄（anchored-overlay 評估）',
  'design-system.service.gov.uk': '已收錄 gov-uk',
  'www.gov.uk': '已收錄 gov-uk',
};

const SITES = [
  // 政府設計系統（法規驅動，最可能真的寫 forced-colors）
  'https://api.example.com/',
  'https://api.example.com/',
  'https://api.example.com/',
  'https://api.example.com/',
  'https://api.example.com/design-system',
  'https://api.example.com/components/',
  'https://api.example.com/standards-and-guidance/design-and-ux/design-system/',
  'https://api.example.com/',
  'https://api.example.com/component-library/',
  'https://api.example.com/',
  'https://api.example.com/',
  'https://api.example.com/',
  // 企業設計系統
  'https://api.example.com/',
  'https://api.example.com/',
  'https://api.example.com/',
  'https://api.example.com/',
  'https://api.example.com/fundamental-styles/',
  'https://developer.microsoft.com/en-us/fluentui',
  'https://learn.microsoft.com/en-us/',
  'https://api.example.com/',
  'https://api.example.com/protocol/',
  'https://api.example.com/design-system/docs/',
  'https://api.example.com/',
  'https://api.example.com/',
  'https://api.example.com/',
  'https://design.gitlab.com/',
  'https://api.example.com/',
  'https://developer.apple.com/design/human-interface-guidelines',
  'https://api.example.com/',
  'https://help.figma.com/',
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

const strip = css => css.replace(/[a-z-]+\s*:\s*(unset|initial|revert|revert-layer|inherit)\s*(!important)?\s*;/gi, '');

const results = [];
for (const site of SITES) {
  const host = new URL(site).host;
  if (EXCLUDED[host]) { console.log(`⊘ ${site.padEnd(52)} 排除：${EXCLUDED[host]}`); continue; }
  const page = await get(site);
  if (page.err) { results.push({ site, err: page.err }); console.log(`✗ ${site.padEnd(52)} ${page.err}`); continue; }
  const base = page.finalUrl || site;
  let css = '';
  for (const m of page.body.matchAll(/<style\b[^>]*>([\s\S]*?)<\/style>/gi)) css += '\n' + m[1];
  let fetched = 0;
  for (const l of cssLinks(page.body, base)) {
    const r = await get(l);
    if (r.body) { css += '\n' + r.body; fetched++; }
  }
  css = strip(css);
  const c = {};
  for (const [k, re] of Object.entries(PATTERNS)) c[k] = (css.match(re) || []).length;
  results.push({ site, finalUrl: base, cssFiles: fetched, cssKB: Math.round(css.length / 1024), ...c });
  console.log(
    `${(c.prefersContrast || c.forcedColors) ? '✓' : ' '} ${site.slice(0, 50).padEnd(52)}` +
    ` contrast=${String(c.prefersContrast).padStart(3)}` +
    ` forced=${String(c.forcedColors).padStart(3)}` +
    ` sysColor=${String(c.systemColors).padStart(4)}` +
    ` fca=${String(c.forcedColorAdjust).padStart(3)}` +
    ` rTrans=${String(c.reducedTrans).padStart(2)}` +
    ` rData=${String(c.reducedData).padStart(2)}` +
    ` rMotion=${String(c.reducedMotion).padStart(3)}` +
    ` css=${Math.round(css.length / 1024)}KB/${fetched}`
  );
}

await writeFile(new URL('./_cand-pref3-2026-09-30.json', import.meta.url), JSON.stringify(results, null, 2));
console.log('\n→ scripts/_cand-pref3-2026-09-30.json');

const ranked = results.filter(r => !r.err)
  .map(r => ({ ...r, score: r.prefersContrast * 3 + r.forcedColors * 2 + Math.min(r.systemColors, 60) * 0.5 + r.reducedTrans * 3 }))
  .sort((a, b) => b.score - a.score).slice(0, 10);
console.log('\n前 10 名（contrast×3 + forced×2 + 系統色×0.5 + reducedTrans×3）：');
for (const r of ranked) console.log(`  ${String(Math.round(r.score)).padStart(4)}  ${r.site}`);
