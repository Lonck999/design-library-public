#!/usr/bin/env node
/**
 * extract.mjs — Design Library 拆解器（agent 2 的機械部分）
 *
 * 讀 captures/<slug>/computed.json，做「純機械」的 token 推導：
 *   - 色彩正規化（lab()/rgb() → hex）、去重、依角色分類
 *   - 從實際數值反推間距尺標與圓角尺標
 *   - 排版階層整理
 *   - 元件樣式彙整（按鈕/卡片）
 *   - 抽出裝不進 DESIGN.md schema 的「特徵 CSS」
 *
 * 產出 systems/<slug>/draft.json，供 agent 判讀後寫成 DESIGN.md。
 *
 * 這支刻意不做「命名」和「rationale」——那需要判斷，是 agent 的工作。
 *
 * 用法：
 *   node extract.mjs <slug>
 *   node extract.mjs --all
 */

import { readFile, writeFile, mkdir, readdir } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseColor, clamp255 } from './_color.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const CAPTURES = path.join(ROOT, 'captures');
const SYSTEMS = path.join(ROOT, 'systems');

/* ============================================================
   色彩處理
   ⚠ 解析實作已於 2026-09-09 移到 scripts/_color.mjs（單一入口）。
      verify.mjs 原本另有一份只支援 rgb/hex 的版本，導致
      同一個站在兩支工具裡結果不同（extract 抓得到 piccalilli 的黃，
      verify 回報 grade: n/a）。改任何色彩語法只需改那一支。
   ============================================================ */
const toHex = c => c ? '#' + [c.r, c.g, c.b].map(v => clamp255(v).toString(16).padStart(2, '0')).join('').toUpperCase() : null;

/* 元件用：透明色不能變成 #000000，否則會把「無背景」誤記成黑底，
   連帶算出 1.07 這種假的對比值 */
function solidHex(raw) {
  const p = parseColor(raw);
  if (!p || p.a < 0.12) return null;
  return toHex(p);
}
function solidColor(raw) {
  const p = parseColor(raw);
  return (!p || p.a < 0.12) ? null : p;
}

function relLum({ r, g, b }) {
  const f = v => { v /= 255; return v <= 0.03928 ? v/12.92 : Math.pow((v+0.055)/1.055, 2.4); };
  return 0.2126*f(r) + 0.7152*f(g) + 0.0722*f(b);
}
function contrast(c1, c2) {
  if (!c1 || !c2) return null;
  const l1 = relLum(c1), l2 = relLum(c2);
  return +(((Math.max(l1,l2) + 0.05) / (Math.min(l1,l2) + 0.05)).toFixed(2));
}
function hsl({ r, g, b }) {
  r/=255; g/=255; b/=255;
  const mx = Math.max(r,g,b), mn = Math.min(r,g,b), d = mx-mn;
  let h = 0;
  if (d) {
    if (mx === r) h = ((g-b)/d) % 6;
    else if (mx === g) h = (b-r)/d + 2;
    else h = (r-g)/d + 4;
    h *= 60; if (h < 0) h += 360;
  }
  const l = (mx+mn)/2;
  const s = d === 0 ? 0 : d / (1 - Math.abs(2*l - 1));
  return { h: Math.round(h), s: +(s*100).toFixed(1), l: +(l*100).toFixed(1) };
}

/* ============================================================
   🔴 抽取器版本（G-100 ③：量測規則本身要版本化）

   改變「輸出數值意義」的修改一定要 +1，新增欄位不必。
   下游（verify / status / probe）比較兩份 draft 前必須先比對這個值，
   不同版就擋下，不要默默拿兩套規則算出來的東西互比。
   ============================================================ */
export const EXTRACTOR_VERSION = 2;

/* ============================================================
   尺標推導：從實際數值反推設計系統的階梯
   ============================================================ */
function deriveScale(entries, { min = 2, max = 160 } = {}) {
  const vals = entries
    .map(e => ({ v: parseFloat(e.value), count: e.count }))
    .filter(e => !isNaN(e.v) && e.v >= min && e.v <= max);

  // 🔴 沒有樣本 ＝ 沒有測到，不是「測到了但信心 0」。
  //    G-100：a missing measurement stays missing —— 缺的測量讓它缺著，
  //    不要用一個低分假裝有測到。
  //    ⚠️ 舊版這裡的早退**完全沒回傳 baseConfidence**，下游讀到 undefined，
  //    而 `undefined < 0.5` 是 false → 警告不會觸發 → 靜默通過。
  if (!vals.length) {
    return {
      base: null, baseConfidence: null, steps: [],
      sampleCount: 0, sampleWeight: 0,
      measured: false, reason: `無可用樣本（範圍 ${min}–${max}px）`,
    };
  }

  // 找最可能的基數：檢查 4 / 8 / 5 / 6 的整除率（依使用次數加權）
  const candidates = [8, 4, 5, 6, 10];
  let best = null;
  let totalWeight = 0;
  for (const base of candidates) {
    let hit = 0, total = 0;
    for (const { v, count } of vals) { total += count; if (Math.abs(v % base) < 0.51) hit += count; }
    totalWeight = total;
    const ratio = total ? hit / total : 0;
    if (!best || ratio > best.ratio + 0.08) best = { base, ratio: +ratio.toFixed(2) };
  }
  const steps = [...new Set(vals.sort((a,b) => b.count - a.count).slice(0, 10).map(e => e.v))]
    .sort((a,b) => a-b);

  // 🔴 整除率太低 ＝ 這批數值根本不是等差尺標，硬報一個 base 是誇大。
  //    G-100：a design score that overclaims is worse than no score at all.
  //    典型成因：尺標用 clamp(rem) 而本函式在 px 空間找 GCD（見 G-97）。
  const LOW = 0.5;
  if (!best || best.ratio < LOW) {
    return {
      base: null, baseConfidence: null, steps,
      sampleCount: vals.length, sampleWeight: totalWeight,
      measured: false,
      reason: `最佳候選 ${best?.base ?? '無'} 的整除率僅 ${best?.ratio ?? 0}（< ${LOW}），`
            + `這批數值不構成等差尺標 —— 可能是 clamp(rem) 之類的流體尺標`,
    };
  }

  return {
    base: best.base, baseConfidence: best.ratio, steps,
    sampleCount: vals.length, sampleWeight: totalWeight,
    measured: true,
  };
}

/* ============================================================
   主拆解
   ============================================================ */
async function extract(slug) {
  const capDir = path.join(CAPTURES, slug);
  const c = JSON.parse(await readFile(path.join(capDir, 'computed.json'), 'utf8'));
  const meta = JSON.parse(await readFile(path.join(capDir, 'meta.json'), 'utf8'));

  /* ---- 色彩：正規化 + 去重 + 角色分類 ---- */
  const seen = new Map();
  const addColor = (raw, role, weight) => {
    const p = parseColor(raw);
    if (!p || p.a < 0.12) return;                 // 幾乎全透明的略過
    const hex = toHex(p);
    if (!hex) return;
    const cur = seen.get(hex) || { hex, roles: {}, weight: 0, alpha: p.a, rgb: p };
    cur.roles[role] = (cur.roles[role] || 0) + 1;
    cur.weight += weight;
    seen.set(hex, cur);
  };

  c.colors.backgrounds.forEach((b, i) => addColor(b.value, 'background', b.weight / 1000));
  c.colors.texts.forEach(t => addColor(t.value, 'text', t.weight * 10));
  c.colors.borders.forEach(b => addColor(b.value, 'border', b.weight * 5));
  c.buttons.forEach(b => { addColor(b.backgroundColor, 'button-bg', 300); addColor(b.color, 'button-text', 200); });
  c.cards.forEach(cd => addColor(cd.backgroundColor, 'card-bg', 150));

  /* 底色優先用 effectiveBackground（body 透明時的真正視覺底色）。
     glassmorphism 的 body 常是 transparent，漸層畫在別的元素上。 */
  const eff = c.colors.effectiveBackground || null;
  /* 底色可能是漸層（glassmorphism 幾乎都是），漸層沒有單一色值。
     取漸層各停駐點的平均當代表色，才能算對比。 */
  const gradientAvg = (img) => {
    if (!img || img === 'none') return null;
    const stops = (img.match(/(rgba?\([^)]*\)|#[0-9a-f]{3,8})/gi) || [])
      .map(parseColor).filter(Boolean).filter(p => p.a == null || p.a > 0.3);
    if (!stops.length) return null;
    const n = stops.length;
    return {
      r: Math.round(stops.reduce((s, p) => s + p.r, 0) / n),
      g: Math.round(stops.reduce((s, p) => s + p.g, 0) / n),
      b: Math.round(stops.reduce((s, p) => s + p.b, 0) / n),
      a: 1
    };
  };
  let pageBg = gradientAvg(eff && eff.image)
            || parseColor((eff && eff.color) || c.colors.bodyBackground);
  let pageBgFrom = eff ? eff.from : 'body';

  /* ⚠ body 透明時的 fallback 會判成純黑（2026-08-30，innocent-drinks）

     innocent 的 body / html 都沒有 background-color（AEM 的底色畫在
     .cmp-container 上，而且是一張張手繪 SVG）。effectiveBackground 找不到
     實色，最後 fallback 到 #000000 →
     extract 宣告「主題 dark、底色 #000000、對比 21」。

     **實際整頁截圖裡近黑只佔 0.11%，底色是奶油白 #FFFDF1（19.8%）。**

     後果不只是標錯 mode：pageBg 是所有對比計算的基準，
     一旦是假的，contrastOnPageBg 全錯、accent 挑選全錯、
     深淺配色決策全錯 —— 而且**每個數字看起來都很正常**。

     修法：fallback 到黑或白這種「猜的值」時，改用實際統計的
     背景色權重第一名（colors.backgrounds 是依覆蓋面積排序的實測值）。 */
  const bgStats = (c.colors.backgrounds || [])
    .map(b => ({ p: parseColor(b.value || b), w: b.weight || 0 }))
    .filter(x => x.p && (x.p.a == null || x.p.a > 0.5));
  const fellBack = !eff || !eff.color || /fallback/i.test(String(pageBgFrom));
  if (fellBack && bgStats.length) {
    const top = bgStats.sort((a, b) => b.w - a.w)[0];
    if (top && top.w > 0) {
      pageBg = top.p;
      pageBgFrom = 'measured:backgrounds[0]';
    }
  }
  /* body 的 color 常常是沒被用到的繼承值（terminal.shop 的 body 是黑字黑底，
     實際文字都畫在子元素上）。若 body 文字色和底色幾乎相同，
     改用實際統計出來的主要文字色。 */
  let pageInk = parseColor(c.colors.bodyColor);
  /* ⚠ 判斷「body 文字色沒被實際使用」不能只比 RGB 距離。
     codedex：底 #020617、body.color #212529 —— RGB 差 31/31/18，
     躲過了「差值 < 12」的檢查，但對比只有 1.31，深底配深字根本讀不到。

     正確標準是對比度：低於 3:1 就不可能是真正的內文色，
     改用實際統計出來的文字色（依面積權重排序，取第一個對比夠的）。 */
  if (pageInk && pageBg) {
    const inkContrast = contrast(pageBg, pageInk);
    if (inkContrast < 3) {
      for (const t of (c.colors.texts || [])) {
        const cand = parseColor(t.value);
        if (cand && contrast(pageBg, cand) >= 3) { pageInk = cand; break; }
      }
    }
  }
  /* 半透明色合成到底色上，才能算出真實對比。
     不做這步，rgba(255,255,255,0.2) 會被當成純白 → 白底白字對比 1 的假數字。 */
  const flatten = (col, bgRgb) => {
    if (!col) return null;
    const a = col.a == null ? 1 : col.a;
    if (a >= 0.999 || !bgRgb) return col;
    return {
      r: Math.round(col.r * a + bgRgb.r * (1 - a)),
      g: Math.round(col.g * a + bgRgb.g * (1 - a)),
      b: Math.round(col.b * a + bgRgb.b * (1 - a)),
      a: 1
    };
  };

  const palette = [...seen.values()]
    .sort((a, b) => b.weight - a.weight)
    .slice(0, 16)
    .map(col => ({
      hex: col.hex,
      hsl: hsl(col.rgb),
      usedAs: Object.entries(col.roles).sort((a,b)=>b[1]-a[1]).map(([r]) => r),
      weight: Math.round(col.weight),
      contrastOnPageBg: pageBg ? contrast(col.rgb, pageBg) : null,
      isNeutral: hsl(col.rgb).s < 12
    }));

  // 推斷 accent：必須「彩度夠 + 用在有意義的角色 + 份量夠」
  // 否則一個小圖示的綠色文字會被誤判成品牌主色
  const meaningfulRole = p =>
    p.usedAs.includes('button-bg') || p.usedAs.includes('border') ||
    p.usedAs.includes('background') || p.usedAs.includes('card-bg');
  const accentCandidates = palette
    .filter(p => !p.isNeutral && p.hsl.l > 12 && p.hsl.l < 92)
    .filter(p => meaningfulRole(p) || p.weight >= 100)   // 只當文字用且份量小 → 不是 accent
    .sort((a, b) => {
      const score = x => (x.usedAs.includes('button-bg') ? 1000 : 0) +
                        (x.usedAs.includes('border') ? 300 : 0) +
                        (x.usedAs.includes('background') ? 200 : 0) +
                        Math.min(x.weight, 500) + x.hsl.s * 0.5;
      return score(b) - score(a);
    });

  // 純中性設計：沒有任何有份量的彩色
  const chromaticButWeak = palette.filter(p => !p.isNeutral && !meaningfulRole(p) && p.weight < 100);

  const isDark = pageBg ? relLum(pageBg) < 0.35 : null;

  /* ---- 排版 ---- */
  const el = c.typography.elements;
  const primaryStack = c.typography.stacks[0]?.stack || null;
  const monoStack = c.typography.stacks.find(s => /mono|courier|consolas|menlo/i.test(s.stack))?.stack || null;
  const typography = {};
  for (const [tag, v] of Object.entries(el)) {
    typography[tag] = {
      fontFamily: v.fontFamily,
      fontSize: v.fontSize,
      fontWeight: v.fontWeight,
      lineHeight: v.lineHeight,
      letterSpacing: v.letterSpacing === 'normal' ? null : v.letterSpacing,
      textTransform: v.textTransform === 'none' ? null : v.textTransform,
      // 換算成無單位行高，DESIGN.md 比較好用
      lineHeightRatio: (() => {
        const fs = parseFloat(v.fontSize), lh = parseFloat(v.lineHeight);
        return (!isNaN(fs) && !isNaN(lh) && fs > 0) ? +(lh / fs).toFixed(2) : null;
      })()
    };
  }

  /* ---- 尺標 ---- */
  const spacingScale = deriveScale(c.spacing.common);
  const radiusEntries = c.radii.filter(r => r.value !== 'pill/full');
  const radiusScale = deriveScale(radiusEntries, { min: 0, max: 60 });
  const hasPill = c.radii.some(r => r.value === 'pill/full');
  const allZeroRadius = radiusEntries.length > 0 &&
    radiusEntries.every(r => parseFloat(r.value) === 0);

  /* ---- 元件 ---- */
  const components = {
    buttons: c.buttons.map(b => ({
      sample: b.text || '(無文字)',
      backgroundColor: solidHex(b.backgroundColor),
      backgroundImage: b.backgroundImage !== 'none' ? b.backgroundImage : null,
      textColor: solidHex(b.color),
      borderRadius: b.borderRadius,
      padding: b.padding,
      fontSize: b.fontSize,
      fontWeight: b.fontWeight,
      letterSpacing: b.letterSpacing === 'normal' ? null : b.letterSpacing,
      textTransform: b.textTransform === 'none' ? null : b.textTransform,
      border: /^0px/.test(b.border) ? null : b.border,
      boxShadow: b.boxShadow !== 'none' ? b.boxShadow : null,
      transition: b.transition && b.transition !== 'all 0s ease 0s' ? b.transition : null,
      // 透明底的按鈕拿頁面底色當對比基準，才是使用者實際看到的對比
      contrast: (() => {
        // 半透明背景要先合成到頁面底色，才算得出真實對比
        const raw = parseColor(b.backgroundColor);
        const bg = (raw && raw.a >= 0.12) ? flatten(raw, pageBg) : pageBg;
        const fg = flatten(parseColor(b.color), bg);
        return contrast(bg, fg);
      })(),
      contrastBasis: (() => {
        const raw = parseColor(b.backgroundColor);
        if (!raw || raw.a < 0.12) return 'page-background';
        return raw.a < 0.999 ? 'own-background(合成後)' : 'own-background';
      })()
    })),
    cards: c.cards.map(cd => ({
      backgroundColor: solidHex(cd.backgroundColor),
      backgroundImage: cd.backgroundImage !== 'none' ? cd.backgroundImage : null,
      borderRadius: cd.borderRadius,
      border: /^0px/.test(cd.border) ? null : cd.border,
      boxShadow: cd.boxShadow !== 'none' ? cd.boxShadow : null,
      padding: cd.padding,
      backdropFilter: cd.backdropFilter && cd.backdropFilter !== 'none' ? cd.backdropFilter : null
    }))
  };

  /* ---- 特徵 CSS：DESIGN.md schema 裝不下、但決定風格識別度的東西 ---- */
  const signature = { notes: [], css: {} };

  const shadows = c.shadows.filter(s => s.value && s.value !== 'none');
  if (shadows.length) {
    signature.css.shadows = shadows.slice(0, 5).map(s => s.value);
    if (shadows.some(s => /inset/.test(s.value))) {
      signature.notes.push('使用 inset 陰影做內凹/立體邊框，這是 DESIGN.md schema 表達不了的');
    }
  }

  const glass = c.cards.filter(cd => cd.backdropFilter && cd.backdropFilter !== 'none');
  if (glass.length) {
    signature.css.backdropFilter = [...new Set(glass.map(g => g.backdropFilter))];
    signature.notes.push('玻璃擬態：卡片使用 backdrop-filter');
  }

  const grads = [...c.buttons, ...c.cards]
    .map(x => x.backgroundImage)
    .filter(v => v && v !== 'none' && /gradient/i.test(v));
  if (grads.length) {
    signature.css.gradients = [...new Set(grads)].slice(0, 5);
    signature.notes.push('元件使用漸層背景');
  }

  if (c.colors.bodyBackgroundImage && c.colors.bodyBackgroundImage !== 'none') {
    signature.css.bodyBackgroundImage = c.colors.bodyBackgroundImage;
    signature.notes.push('body 有背景圖層（漸層/圖樣/網格）');
  }

  if (c.motion?.length) {
    signature.css.transitions = c.motion.slice(0, 4).map(m => m.value);
  }

  if (c.interactionStates?.length) {
    signature.css.interactionStates = c.interactionStates.slice(0, 14);
    const hasTransform = c.interactionStates.some(r =>
      Object.keys(r.declarations).some(k => /transform/.test(k)));
    if (hasTransform) signature.notes.push('hover/active 有位移或縮放（實體按壓感）');
  }

  /* ---------- 動畫：keyframes + 可複製性判定 ----------
     ⚠ CSS keyframes 可以整段搬走；JS 函式庫驅動的動畫拆解器碰不到。
        這裡把兩者分開標示，agent 才知道 DESIGN.md 能寫到什麼程度。 */
  const tech = c.animationTech || {};
  const rawKf = c.keyframes || [];
  /* 濾掉框架產物：Tailwind animate 外掛的 enter/exit 不是設計特徵 */
  // 🔴 第三方元件庫的 keyframes 不是設計特徵（2026-09-10 figma-config 實測補上）：
  //   該站抓到 22 組動畫，**全部**是 react-toastify（Toastify__bounceInRight…），
  //   那是 npm 套件自帶的通知動畫，跟 Figma 的視覺語言毫無關係。
  //   原本只濾「名稱剛好等於 enter/spin…」，帶前綴的一個都攔不到，
  //   於是 extract 報告寫「原站有 22 組自訂動畫，務必寫進特徵 CSS」——
  //   照做就會把別人套件的程式碼當成設計識別度抄進 bundle。
  const FRAMEWORK_KF = /^(enter|exit|spin|ping|pulse|bounce|fade|accordion-(up|down))$/i;
  // 已知第三方庫的 keyframe 命名前綴（大小寫不敏感）
  const VENDOR_KF = /^(Toastify__|swiper-|slick-|aos-|mui-|chakra-|antd?-|ReactModal__|nprogress|leaflet-|plyr-|vjs-|splide)/i;
  const designKf = rawKf.filter(k => !FRAMEWORK_KF.test(k.name) && !VENDOR_KF.test(k.name));

  if (designKf.length) {
    signature.css.keyframes = designKf.slice(0, 8);
    signature.css.animationRules = (c.animationRules || [])
      .filter(r => designKf.some(k => r.animation.includes(k.name)))
      .slice(0, 10);
    signature.notes.push(
      `原站有 ${designKf.length} 組自訂 CSS 動畫（${designKf.map(k => k.name.replace(/-[0-9a-f]{6,}$/, '')).join(', ')}）——可完整複製，務必寫進特徵 CSS`);
  }

  if (tech.strokeDashArray) {
    signature.notes.push('SVG 路徑描繪動畫（stroke-dashoffset）——純 CSS，可複製');
  }
  if (tech.libs && tech.libs.length) {
    signature.notes.push(
      `⚠ 使用 JS 動畫函式庫（${tech.libs.join(', ')}）——這部分拆解器抓不到，需人工觀察錄影或改用 CSS 重現`);
  }
  if (tech.scrollDrivenJS && !tech.scrollDrivenCSS) {
    signature.notes.push('⚠ 捲動觸發動畫用 IntersectionObserver（JS）——CSS 抓不到觸發邏輯，只能抓到終點樣式');
  }
  if (tech.canvasCount > 0 || tech.videoCount > 0) {
    signature.notes.push(`⚠ 頁面含 canvas/video（${tech.canvasCount}/${tech.videoCount}）——那是程式繪圖或影片，不是設計系統的一部分`);
  }
  if (tech.prefersReducedMotion) {
    signature.notes.push('原站有 prefers-reduced-motion 支援，複製時一併保留');
  }

  signature.animationCopyability = {
    cssKeyframes: designKf.length,
    frameworkKeyframes: rawKf.length - designKf.length,
    jsLibs: tech.libs || [],
    svgCount: tech.svgCount || 0,
    verdict: (tech.libs && tech.libs.length)
      ? 'partial — CSS 動畫可複製，JS 函式庫驅動的部分需人工重現'
      : (designKf.length ? 'full — 動畫皆為純 CSS，可完整複製' : 'none — 未偵測到自訂動畫')
  };


  if (allZeroRadius) signature.notes.push('全站圓角為 0，硬邊是刻意的風格選擇');
  if (hasPill) signature.notes.push('存在全圓角（pill）元件');

  const bigLetterSpacing = Object.entries(typography)
    .filter(([, v]) => v.letterSpacing && Math.abs(parseFloat(v.letterSpacing)) > 1);
  if (bigLetterSpacing.length) {
    signature.notes.push(`明顯的字距調整：${bigLetterSpacing.map(([t, v]) => `${t} ${v.letterSpacing}`).join(', ')}`);
  }

  // 原站若自己就有 CSS 變數，直接留下來當對照
  const varEntries = Object.entries(c.cssVariables || {});
  const colorVars = varEntries.filter(([, v]) => /^(#|rgb|hsl|lab|oklch|color\()/i.test(v.trim()));

  /* ---- 品質檢查：告訴 agent 哪裡資料不足 ---- */
  const warnings = [];
  if (!components.buttons.length) warnings.push('沒抓到按鈕樣本，按鈕 token 需人工判讀截圖');
  if (!components.cards.length) warnings.push('沒抓到卡片樣本');
  if (palette.length < 3) warnings.push('色票少於 3 個，可能抓取不完整');
  if (!accentCandidates.length) {
    warnings.push(chromaticButWeak.length
      ? `找不到有份量的 accent（${chromaticButWeak.map(c=>c.hex).join(',')} 僅出現在零星文字），判定為純中性色設計`
      : '找不到彩色 accent，這是純中性色設計');
  }
  // 🔴 G-100 ②：每個數字都要帶著它的證據。
  //    舊版只印「信心 0.1」—— 一個看起來像測量結果、實際意思是「我不知道」的值。
  //    現在分成三種狀態，而且「沒測到」必須說出為什麼。
  if (!spacingScale.measured) {
    warnings.push(
      `🔴 間距基數【未測得】：${spacingScale.reason}。`
      + `樣本 ${spacingScale.sampleCount} 個（加權 ${spacingScale.sampleWeight}）。`
      + `寫 DESIGN.md 時 spacing.base 留空，不要填推測值`
    );
  } else if (spacingScale.baseConfidence < 0.7) {
    warnings.push(
      `間距基數 ${spacingScale.base}px 信心偏低（${spacingScale.baseConfidence}，`
      + `樣本 ${spacingScale.sampleCount} 個 / 加權 ${spacingScale.sampleWeight}），尺標可能不規則`
    );
  }
  if (!radiusScale.measured) {
    warnings.push(`圓角基數【未測得】：${radiusScale.reason}`);
  }
  const lowContrast = components.buttons.filter(b => b.contrast && b.contrast < 4.5);
  if (lowContrast.length) warnings.push(`${lowContrast.length} 個按鈕文字對比低於 WCAG AA 4.5:1`);

  const draft = {
    slug,
    source: { url: meta.sourceUrl, title: meta.title, capturedAt: meta.capturedAt, style: meta.style, note: meta.note },
    generatedBy: 'design-library/extract.mjs',
    generatedAt: new Date().toISOString(),

    /* 🔴 G-100 ③：量測規則本身要版本化。
       `frozen: true` 管的是 capture（輸入），這個管的是**演算法**（規則）。
       改了尺標推導、色彩統計、簽章判準之後，舊 draft 跟新 draft
       是用兩套規則算出來的 —— 跨版本比較必須被擋下，不能默默進行。

       ⚠️ 只有「會改變輸出數值意義」的修改才要進版：
       新增欄位不必進版（舊 draft 缺欄位，下游用 ?? 處理即可），
       但改變 base/confidence/palette 的**算法**一定要進版。

       版本歷史：
         1  初版（隱含，2026-08 起所有未帶此欄位的 draft 都算 v1）
         2  2026-09-11 deriveScale 改為「測不到就回 null」而非低信心分數
            （整除率 < 0.5 一律 measured:false，並帶 sampleCount / reason） */
    extractorVersion: EXTRACTOR_VERSION,

    theme: {
      mode: isDark === null ? 'unknown' : (isDark ? 'dark' : 'light'),
      pageBackground: toHex(pageBg),
      pageBackgroundFrom: pageBgFrom,
      pageBackgroundImage: (eff && eff.image) || c.colors.bodyBackgroundImage || null,
      pageInk: toHex(pageInk),
      bodyContrast: contrast(pageBg, flatten(pageInk, pageBg))
    },
    palette,
    accentCandidates: accentCandidates.slice(0, 4).map(a => ({ hex: a.hex, hsl: a.hsl, usedAs: a.usedAs })),
    typography: { primaryStack, monoStack, allStacks: c.typography.stacks, elements: typography },
    spacing: { ...spacingScale, containerMaxWidth: c.spacing.containerMaxWidth },
    radius: { ...radiusScale, hasPill, allZero: allZeroRadius },
    components,
    signature,
    originalCssVariables: {
      total: varEntries.length,
      colorVars: Object.fromEntries(colorVars.slice(0, 40))
    },
    warnings,

    // 給 agent 的填空提示：這些欄位需要判斷，腳本不猜
    todoForAgent: {
      name: null,
      description: null,
      colorRoles: '把 palette 對應到 primary/secondary/tertiary/neutral，並說明每個色的用途',
      rationale: '為什麼這些選擇成立？寫進 Markdown body',
      signatureCSS: '把 signature.css 整理成可直接貼的 CSS 片段',
      dosAndDonts: '用這套系統時該做/不該做什麼'
    }
  };

  const outDir = path.join(SYSTEMS, slug);
  await mkdir(outDir, { recursive: true });
  await writeFile(path.join(outDir, 'draft.json'), JSON.stringify(draft, null, 2));
  return draft;
}

/* ============================================================
   CLI
   ============================================================ */
const argv = process.argv.slice(2);
let slugs = [];
if (argv.includes('--all')) {
  slugs = (await readdir(CAPTURES, { withFileTypes: true }))
    .filter(d => d.isDirectory() && existsSync(path.join(CAPTURES, d.name, 'computed.json')))
    .map(d => d.name);

  /* 🔴 跳過 style=unclassified（2026-09-09）。
     那些是被否決或臨時比對用的擷取（am-btn-probe / charm-cli /
     excalidraw / gumroad），不會往下寫 DESIGN.md，
     替它們產 systems/<slug>/draft.json 只會多出不該存在的目錄。

     ⚠ 這是同一條規則的**第三處**：preflight.mjs、probe-responsive.mjs
       已各有一份。三處判準必須一致，否則會出現
       「preflight 說略過、extract 照跑」這種互相矛盾的狀態。
       判準一律讀 meta.style，不要硬編 slug 清單 ——
       實測跑起來略過 4 份，而我原本只知道 3 份（第 4 個是 gumroad）。 */
  const kept = [];
  for (const s of slugs) {
    try {
      const meta = JSON.parse(await readFile(path.join(CAPTURES, s, 'meta.json'), 'utf8'));
      if (meta.style === 'unclassified') continue;
    } catch { /* 沒有 meta.json 的照舊處理，讓既有檢查去報 */ }
    kept.push(s);
  }
  const skipped = slugs.length - kept.length;
  if (skipped) console.log(`  （略過 ${skipped} 份 style=unclassified 的擷取）`);
  slugs = kept;
} else {
  slugs = argv.filter(a => !a.startsWith('--'));
}
if (!slugs.length) {
  console.error('用法: node extract.mjs <slug> | --all');
  process.exit(1);
}

for (const slug of slugs) {
  try {
    const d = await extract(slug);
    console.log(`\n【${slug}】${d.source.title}`);
    console.log(`  主題: ${d.theme.mode}  底色 ${d.theme.pageBackground} / 文字 ${d.theme.pageInk} (對比 ${d.theme.bodyContrast})`);
    console.log(`  色票: ${d.palette.length} 個，accent 候選: ${d.accentCandidates.map(a=>a.hex).join(', ') || '無（純中性）'}`);
    console.log(`  字體: ${(d.typography.primaryStack||'').slice(0,46)}`);
    // 🔴 G-100：未測得就說未測得，不要印一個看起來像測量結果的低分。
    console.log(
      d.spacing.measured
        ? `  間距基數: ${d.spacing.base} (信心 ${d.spacing.baseConfidence}, 樣本 ${d.spacing.sampleCount})  尺標 [${d.spacing.steps.slice(0,7).join(', ')}]`
        : `  間距基數: 未測得 —— ${d.spacing.reason}  觀測值 [${d.spacing.steps.slice(0,7).join(', ')}]`
    );
    console.log(`  圓角: ${d.radius.allZero ? '全 0（硬邊）' : (d.radius.steps.join(', ') || '—')}${d.radius.hasPill ? ' + pill' : ''}`);
    console.log(`  元件: 按鈕 ${d.components.buttons.length} / 卡片 ${d.components.cards.length}`);
    console.log(`  特徵: ${d.signature.notes.length ? d.signature.notes.join('；') : '無特殊項'}`);
    if (d.warnings.length) console.log(`  ⚠ ${d.warnings.join('；')}`);
  } catch (e) {
    console.log(`\n【${slug}】拆解失敗: ${e.message}`);
  }
}
console.log(`\n產出於 systems/<slug>/draft.json`);
