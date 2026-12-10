#!/usr/bin/env node
/**
 * make-dossier.mjs — 為每個 bundle 產出「重建卷宗」
 *
 * 為什麼需要：16 個 bundle 全部建立在舊資料上，且四份 probe 產出從未被用進去。
 * 重建時要讀的東西散在 captures/<slug>/ 的 6 個 JSON 裡，直接讀會爆量。
 * 這支把「重建真正需要的欄位」濃縮成一份 markdown，讓重建者一眼看完。
 *
 * ⚠ 只做資料搬運與濃縮，不做任何判斷。判斷留給讀卷宗的人。
 *
 * 用法：node make-dossier.mjs            → 全部寫到 /tmp/dossier/<bundle>.md
 */
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const OUT = '/tmp/dossier';

/* bundle → capture slug。marginalia 是合成的，沒有來源站。 */
const MAP = {
  'aurora-glass': 'css-glass',
  'brutalist-raw': 'brutalist-web-design',
  'carbon-enterprise': 'ibm',
  'cli-native': 'terminal-shop',
  'conference-vivid': 'vue-conf-tw',
  'emerald-terminal': 'supabase',
  'gds-civic': 'gov-uk',
  'geist-precision': 'vercel',
  'longform-editorial': 'longreads',
  'marginalia': null,
  'midnight-precision': 'linear',
  'oat-punk': 'oatly',
  'pixel-quest': 'codedex',
  'quiet-editorial': 'kinfolk',
  'sfc-console': 'snes-devlog',
  'soft-relief': 'neumorphism-io',
};

const rd = async (p) => existsSync(p) ? JSON.parse(await readFile(p, 'utf8')) : null;
const J = (v, n = 2) => JSON.stringify(v, null, n);

function themeSec(t) {
  if (!t) return '_(無 theme-modes.json)_';
  const L = [];
  L.push(`- \`dualTheme\`: **${t.dualTheme}**`);
  L.push(`- 切換機制: \`${t.method || (t.mechanism && JSON.stringify(t.mechanism)) || '—'}\``);
  if (t.dualTheme) {
    L.push(`- 淺色: bg \`${t.light?.bg}\` / ink \`${t.light?.ink}\``);
    L.push(`- 深色: bg \`${t.dark?.bg}\` / ink \`${t.dark?.ink}\``);
    if (t.light?.surfaces) L.push(`- 淺色 surfaces: ${J(t.light.surfaces, 0)}`);
    if (t.dark?.surfaces) L.push(`- 深色 surfaces: ${J(t.dark.surfaces, 0)}`);
  } else {
    L.push(`- 單一主題實測: bg \`${t.theme?.bg}\` / ink \`${t.theme?.ink}\` / isDark \`${t.theme?.isDark}\``);
    L.push(`- ⚠ **原站沒有雙主題** → bundle 的深/淺色是「補的」，README 必須標明。`);
  }
  if (t.note) L.push(`- note: ${t.note}`);
  return L.join('\n');
}

function respSec(r) {
  if (!r) return '_(無 responsive.json)_';
  const L = [];
  const mq = (r.mediaQueries || []).slice(0, 10)
    .map(m => `${m.type}-${m.px}px(${m.rules})`).join(', ');
  L.push(`- CSS 宣告的斷點（依規則數排序）: ${mq || '—'}`);
  L.push(`- **實測會換版的斷點**（前後 1px 真的改了東西）:`);
  const eff = r.effectiveBreakpoints || [];
  if (!eff.length) L.push('  - （無 —— 流體排版，沒有離散換版點）');
  for (const e of eff) L.push(`  - \`${e.bp}px\` → ${e.changes.join('；')}`);
  const snap = r.snapshot || {};
  for (const [w, s] of Object.entries(snap)) {
    L.push(`- @${w}px: 主容器佔 ${s.mainRatio}% / 欄數 ${s.cols}(${s.colsSel || '—'}) / h1 ${s.h1?.fontSize}px / nav ${s.nav?.visible ? '顯示' : '隱藏'} / 溢出 ${s.overflowPct}%`);
  }
  if (r.note) L.push(`- note: ${r.note}`);
  return L.join('\n');
}

function pagesSec(p) {
  if (!p) return '_(無 page-patterns.json)_';
  const L = [];
  L.push(`- origin: ${p.origin}`);
  if (p.consistent) L.push(`- **跨頁一致的規則**: ${J(p.consistent, 0)}`);
  for (const pg of (p.pages || [])) {
    L.push(`- \`${pg.pattern}\` — 主容器 ${pg.mainW}px(${pg.mainRatio}%) / 行寬 measure ${pg.measure} / ` +
      `標題 ${Object.entries(pg.headings || {}).map(([k, v]) => `${k}:${v.size}px×${v.count}`).join(' ')} / ` +
      `twoCol ${pg.twoCol ? pg.twoCol.via : '無'} / 文字量 ${pg.textLen}` +
      (pg.parts ? ` / header ${pg.parts.header ? pg.parts.header.h + 'px' : '無'} nav ${pg.parts.nav ? pg.parts.nav.h + 'px(' + pg.parts.nav.position + ')' : '無'} aside ${pg.parts.aside ? pg.parts.aside.w + 'px' : '無'} footer ${pg.parts.footer ? pg.parts.footer.h + 'px' : '無'}` : ''));
  }
  if (p.note) L.push(`- note: ${p.note}`);
  return L.join('\n');
}

function interSec(i) {
  if (!i) return '_(無 interactive.json)_';
  const L = [];
  const found = i.found || [];
  L.push(`- 抓到 ${found.length} 個互動元件（url: ${i.url}）`);
  for (const f of found) {
    const s = f.style || {};
    L.push(`\n  **${f.kind}** ← 觸發器「${f.trigger}」(${f.why})  ` +
      `\n  - tag \`${f.tag}\` role \`${f.role}\` cls \`${f.cls}\` 子元素 ${f.childCount}` +
      `\n  - box ${f.box?.w}×${f.box?.h} @(${f.box?.x},${f.box?.y})` +
      `\n  - position \`${s.position}\` z-index \`${s.zIndex}\` opacity \`${s.opacity}\`` +
      `\n  - background \`${s.background}\` bgImage \`${s.backgroundImage}\`` +
      `\n  - border \`${s.border}\` radius \`${s.radius}\`` +
      `\n  - shadow \`${s.shadow}\`` +
      `\n  - backdropFilter \`${s.backdropFilter}\` padding \`${s.padding}\`` +
      `\n  - transform \`${s.transform}\` transition \`${s.transition}\` animation \`${s.animation}\`` +
      `\n  - looksReal \`${f.looksReal}\`` + (f.rejectReasons?.length ? ` ／ 保留理由存疑：${f.rejectReasons.join('；')}` : ''));
  }
  if (i.note) L.push(`\n- note: ${i.note}`);
  if (i.candidates) L.push(`- 候選觸發器數: ${i.candidates}`);
  return L.join('\n');
}

function capSec(meta, comp) {
  const L = [];
  if (meta) {
    L.push(`- sourceUrl: ${meta.sourceUrl || meta.url}`);
    L.push(`- capturedAt: ${meta.capturedAt || meta.date}`);
    L.push(`- style: ${meta.style} ／ note: ${meta.note}`);
    if (meta.sampleHealth) {
      const h = meta.sampleHealth;
      L.push(`- **sampleHealth**: 按鈕 ${h.buttons} / 卡片 ${h.cards} / 原始碼線索 ${h.rawButtonHints}`);
      for (const w of (h.warnings || [])) L.push(`  - ⚠ ${w}`);
    }
    if (meta.thirdPartyExcluded) L.push(`- 已排除第三方: ${J(meta.thirdPartyExcluded, 0).slice(0, 400)}`);
  }
  if (comp) {
    const c = comp.colors || {};
    L.push(`- effectiveBackground: \`${J(c.effectiveBackground, 0)}\``);
    L.push(`- 主要背景色 top: ${J((c.backgrounds || []).slice(0, 8), 0)}`);
    L.push(`- 文字色: ${J((c.texts || []).slice(0, 6), 0)}`);
    if (comp.typography) {
      L.push(`- 字體堆疊: ${J(comp.typography.stacks, 0).slice(0, 700)}`);
      L.push(`- 字級實測: ${J(comp.typography.elements, 0).slice(0, 1600)}`);
    }
    if (comp.cssVariables) L.push(`- 原站 CSS 變數（${Object.keys(comp.cssVariables).length}）: ${J(comp.cssVariables, 0).slice(0, 2500)}`);
    if (comp.keyframes) L.push(`- keyframes（${comp.keyframes.length}）: ${J(comp.keyframes, 0).slice(0, 1200)}`);
    if (comp.motion) L.push(`- transition 實測: ${J(comp.motion, 0).slice(0, 700)}`);
    if (comp.interactionStates) L.push(`- hover/focus 狀態（${comp.interactionStates.length}）: ${J(comp.interactionStates, 0).slice(0, 1600)}`);
    if (comp.page) L.push(`- 頁面: ${comp.page.elementCount} 元素 / 捲動高 ${comp.page.scrollHeight} / colorScheme \`${(comp.colors || {}).colorScheme}\``);
    if (comp.buttons) L.push(`- **按鈕實測**（${comp.buttons.length}）: ${J(comp.buttons, 0).slice(0, 2500)}`);
    if (comp.cards) L.push(`- **卡片實測**（${comp.cards.length}）: ${J(comp.cards, 0).slice(0, 1500)}`);
    if (comp.animationTech) L.push(`- animationTech: ${J(comp.animationTech, 0).slice(0, 800)}`);
    if (comp.radii) L.push(`- 圓角分佈: ${J(comp.radii, 0).slice(0, 400)}`);
    if (comp.shadows) L.push(`- 陰影: ${J(comp.shadows, 0).slice(0, 800)}`);
    if (comp.spacing) L.push(`- 間距: ${J(comp.spacing, 0).slice(0, 400)}`);
  }
  return L.join('\n');
}

const main = async () => {
  await mkdir(OUT, { recursive: true });
  for (const [bundle, slug] of Object.entries(MAP)) {
    const L = [`# 重建卷宗：${bundle}`, ''];
    if (!slug) {
      L.push('⚠ **這份是合成的，沒有來源站 capture。** 四份 probe 資料不適用。');
      L.push('重建時的職責：確認 bundle 自身完整（雙主題可切換、RWD、reduced-motion、focus-visible），');
      L.push('並在 README 誠實標明「無來源站、無 probe 資料」。');
    } else {
      const dir = path.join(ROOT, 'captures', slug);
      const [meta, comp, pp, ii, rr, tt] = await Promise.all([
        rd(path.join(dir, 'meta.json')),
        rd(path.join(dir, 'computed.json')),
        rd(path.join(dir, 'page-patterns.json')),
        rd(path.join(dir, 'interactive.json')),
        rd(path.join(dir, 'responsive.json')),
        rd(path.join(dir, 'theme-modes.json')),
      ]);
      L.push(`來源 capture：\`captures/${slug}/\`　bundle：\`bundles/${bundle}/\``, '');
      L.push('## 1. 擷取健康度與實測值（capture）', '', capSec(meta, comp), '');
      L.push('## 2. theme-modes.json — 雙主題', '', themeSec(tt), '');
      L.push('## 3. responsive.json — 斷點', '', respSec(rr), '');
      L.push('## 4. page-patterns.json — 內頁版面', '', pagesSec(pp), '');
      L.push('## 5. interactive.json — 互動元件', '', interSec(ii), '');
    }
    await writeFile(path.join(OUT, `${bundle}.md`), L.join('\n'), 'utf8');
    console.log(`✓ ${bundle}.md`);
  }
};
main();
