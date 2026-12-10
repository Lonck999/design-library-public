#!/usr/bin/env node
/* _hm-kit-2026-11-16.mjs — 產生 bundles/hairline-mark/examples/ui-kit.html
 * 元件 markup 一律由 components.bundle.js 產生（不手寫），避免例頁與元件漂移。
 * 用法：node scripts/_hm-kit-2026-11-16.mjs [bundleDir]
 * 例頁內容：①三階遞減尺標 ②反事實（em 等比／全 1.5px）③完整首頁組 ④亮暗並排
 */
import { writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const require = createRequire(import.meta.url);
const BUNDLE = path.resolve(process.argv[2] || path.join(ROOT, 'bundles/hairline-mark'));   // 負向控制會傳 /tmp 副本
const HM = require(path.join(BUNDLE, 'components/components.bundle.js'));

const entries = [
  { title: 'gutenbit', href: '#', tag: 'CLI · Python', desc: 'Fast local search across public-domain literary works from Project Gutenberg.' },
  { title: 'literary agent', soon: true, desc: 'Semantic passage discovery across open-source literary works.' },
];
const page = (theme) => `<div class="hm-demo" data-theme="${theme}" id="demo-${theme}">
${HM.Nav({})}
${HM.Hero({ title: 'textualist', tagline: 'Tools to explore and appreciate literary works' })}
<section class="hm-list" id="projects"><p class="hm-label">Projects</p>
${entries.map(e => HM.Entry(e)).join('\n')}
</section>
${HM.Footer({})}
</div>`;

const html = `<!doctype html>
<html lang="zh-Hant">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Hairline Mark — UI Kit</title>
<link rel="stylesheet" href="../styles.css">
<style>
  .kit { max-width: 72rem; margin: 0 auto; padding: 1.5rem var(--hm-gutter) 4rem; }
  .kit > h1 { font: 600 2rem/1.2 var(--hm-serif); margin: 1.5rem 0 .5rem; }
  .kit h2.sec { font: 500 .8rem/1.4 var(--hm-sans); letter-spacing: .12em; text-transform: uppercase; color: var(--hm-muted); margin: 3rem 0 .75rem; }
  .kit .note { max-width: 46rem; margin: .25rem 0 1rem; color: var(--hm-muted); }
  .scale { display: grid; grid-template-columns: 2fr 1.2fr 1fr; gap: 1.5rem 3rem; align-items: end; }
  .scale figure { margin: 0; display: grid; gap: .5rem; justify-items: start; }
  .scale figcaption { font: .8rem/1.4 var(--hm-mono); color: var(--hm-muted); }
  .scale .hm-entry { padding: 0; }
  .orn-line { font: 400 .75rem/1.4 var(--hm-sans); letter-spacing: .06em; color: var(--hm-muted); display: inline-flex; gap: 1.5rem; align-items: center; }
  .vs { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 1.5rem; }
  .vs figure { margin: 0; padding: 1rem; border: 1px solid var(--hm-rule); display: flex; flex-direction: column; justify-content: space-between; }
  .vs figcaption { font: .8rem/1.4 var(--hm-mono); color: var(--hm-muted); margin-top: .5rem; }
  .vs .row { display: flex; gap: 1.25rem; align-items: baseline; font-family: var(--hm-mono); }
  .vs .row span { color: var(--hm-red-tint); -webkit-text-stroke-color: var(--hm-red); }
  .demos { display: grid; grid-template-columns: repeat(auto-fit, minmax(30rem, 1fr)); gap: 1.5rem; }
  .hm-demo { background: var(--hm-paper); color: var(--hm-ink); border: 1px solid var(--hm-rule-strong); }
  .hm-demo .hm-nav { position: static; }
  .hm-demo .hm-hero { padding-top: 2.5rem; }
  .hm-demo .hm-list { padding-top: 1.5rem; }
  .hm-demo .hm-footer-wrap { margin-top: 2.5rem; }
  @media (max-width: 680px) { .scale, .vs { grid-template-columns: 1fr; } }
</style>
</head>
<body class="hm-page">
<main class="kit">
  <h1>Hairline Mark</h1>
  <p class="note">描邊不是裝飾，是一把尺：字越小描邊越細，但細得比字慢。描邊寬綁在「尺寸階」上，不綁在字級上。拆解自 textualist.org，2026-11-16。</p>

  <h2 class="sec">三階遞減尺標（原站 style-guide 明文）</h2>
  <div class="scale" id="scale">
    <!-- C:Scale -->
    <figure id="sc-display">${HM.Mark({ text: 'textualist', level: 'div' })}<figcaption>display · 3.5rem / 1.5px</figcaption></figure>
    <figure id="sc-entry">${HM.Entry({ title: 'gutenbit', tag: 'CLI · Python' })}<figcaption>entry · 1.4rem / 0.8px</figcaption></figure>
    <figure id="sc-ornament"><span class="orn-line">textualist © 2026 ${HM.Mark({ size: 'ornament' })} github</span><figcaption>ornament · 1rem / 0.6px</figcaption></figure>
    <!-- /C:Scale -->
  </div>

  <h2 class="sec">為什麼不寫成 em、也不全用 1.5px（同三個字級的星號）</h2>
  <p class="note">左：本份（1.5／0.8／0.6px）。中：寫成 em（1.5/56＝0.0268em）—— 16px 只剩 0.43px，裝飾星號糊成一片淡紅。右：全用 1.5px —— 16px 的星號被描邊填實，跟大的星號長得不一樣。</p>
  <div class="vs" id="vs">
    <!-- C:Vs -->
    <figure id="vs-steps"><div class="row">${HM.SIZES.map(s => s === 'display' ? '<span class="hm-star hm-mark hm-mark--display" aria-hidden="true">*</span>' : HM.Mark({ size: s })).join('')}</div><figcaption>階：1.5 / 0.8 / 0.6px</figcaption></figure>
    <figure id="vs-em"><div class="row" aria-hidden="true"><span style="font-size:3.5rem;-webkit-text-stroke-width:.0268em">*</span><span style="font-size:1.4rem;-webkit-text-stroke-width:.0268em">*</span><span style="font-size:1rem;-webkit-text-stroke-width:.0268em">*</span></div><figcaption>em：1.5 / 0.6 / 0.43px</figcaption></figure>
    <figure id="vs-flat"><div class="row" aria-hidden="true"><span style="font-size:3.5rem;-webkit-text-stroke-width:1.5px">*</span><span style="font-size:1.4rem;-webkit-text-stroke-width:1.5px">*</span><span style="font-size:1rem;-webkit-text-stroke-width:1.5px">*</span></div><figcaption>固定：1.5 / 1.5 / 1.5px</figcaption></figure>
    <!-- /C:Vs -->
  </div>

  <h2 class="sec">完整首頁組 —— 亮／暗（暗色的空心字描邊換成 muted）</h2>
  <div class="demos" id="demos">
    <!-- C:Demos -->
${page('light')}
${page('dark')}
    <!-- /C:Demos -->
  </div>
</main>
</body>
</html>
`;
const marks = ['C:Scale', 'C:Vs', 'C:Demos'];
for (const m of marks) { const n = html.split(`<!-- ${m} -->`).length - 1; if (n !== 1) { console.error(`✗ 標記 ${m} 出現 ${n} 次`); process.exit(1); } }
writeFileSync(path.join(BUNDLE, 'examples/ui-kit.html'), html);
console.log('✔ examples/ui-kit.html', html.length, 'bytes');
