#!/usr/bin/env node
/* _tc-build-kit-2026-11-09.mjs — 用 components.bundle.js 產生靜態的 examples/ui-kit.html
 * （靜態 ＝ verify／audit 不必跑 JS 就看得到；改 JS 後要重跑這支）
 * 用法：node scripts/_tc-build-kit-2026-11-09.mjs [bundleDir]   （負向控制會傳 _tmp 副本）
 */
import { createRequire } from 'node:module';
import { writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const DIR = path.resolve(process.argv[2] || path.join(ROOT, 'bundles/tail-cast'));
const require = createRequire(import.meta.url);
const T = require(path.join(DIR, 'components/components.bundle.js'));

const html = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Tail Cast — UI Kit</title>
<link rel="stylesheet" href="../styles.css">
<style>
  /* 例頁專用（不屬於 bundle） */
  .kit-head { padding-block: 40px 24px; border-block-end: 1px solid var(--tc-gray-200); margin-block-end: 32px; }
  .kit-head p { margin: 8px 0 0; max-inline-size: 62ch; color: var(--tc-subdued); font-size: 16px; line-height: 1.5; }
  .kit-h { margin: 48px 0 8px; }
  .kit-p { margin: 0 0 20px; max-inline-size: 64ch; color: var(--tc-subdued); }
  .kit-p code, .kit-head code { font: 13px/1 var(--tc-font-mono); background: var(--tc-gray-100); padding: 1px 4px; border-radius: 4px; color: var(--tc-ink); }
  .kit-tint { --tc-pop-bg: #FFF6E5; --tc-pop-border: #B26B00; }
  .kit-deep { --tc-shadow-y: 6px; --tc-shadow-blur: 14px; --tc-shadow-color: rgb(0 0 0 / .22); }
  /* ❌ 對照組：box-shadow ＋ 旋轉方塊箭頭（本份紅線要擋的寫法）—— 只在例頁，不屬於 bundle
     對照區刻意放大尖角與影子：預設 16×8 / 0 1px 4px 在縮圖裡兩邊看不出差別（Claude 看預覽圖指出）*/
  .kit-pair { --tc-tip-w: 32px; --tc-tip-h: 16px; --tc-shadow-y: 10px; --tc-shadow-blur: 16px; --tc-shadow-color: rgb(0 0 0 / .35); }
  /* 尖角朝下（浮層在按鈕上方）：影子往下偏，只有 drop-shadow 能畫到尖角頂點下方 —— 朝上時尖角的影子落在盒子上，兩邊看不出差（第一版）*/
  .kit-naive { position: relative; background: #fff; border: 1px solid var(--tc-border); border-radius: var(--tc-radius); padding: var(--tc-space-75) 0; box-shadow: 0 10px 16px rgb(0 0 0 / .35); margin-block-end: 15px; }
  .kit-naive::after { content: ""; position: absolute; inset-block-end: -12px; inset-inline-start: calc(50% - 11px); inline-size: 22px; block-size: 22px; background: #fff; border-inline-end: 1px solid var(--tc-border); border-block-end: 1px solid var(--tc-border); transform: rotate(45deg); }
  .kit-pair { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 32px; }
  .kit-pair > div { display: grid; justify-items: center; gap: 0; padding: 40px 16px 32px; background: var(--tc-bg-layer-1); border-radius: var(--tc-radius); }
  .kit-pair h3 { margin-block-start: 20px; font-size: 14px; }
  .kit-pair .tc-action { margin-block-start: 36px; }   /* 給尖角下方留出看影子的空間 */
  .kit-pair p { margin: 4px 0 0; color: var(--tc-subdued); font-size: 13px; text-align: center; max-inline-size: 30ch; }
  @media (max-width: 600px) { .kit-pair { grid-template-columns: 1fr; } }
</style>
</head>
<body>
<a class="tc-skip" href="#main">Skip to content</a>
<main id="main" class="tc-container">
  <header class="kit-head">
    <h1>Tail Cast</h1>
    <p>One <code>filter: drop-shadow()</code> on the popover, so the shadow wraps the box <em>and</em> its tip as a single outline. The tip is an SVG path painted with the popover's own background and border tokens. Pattern from <a class="tc-link" href="https://opensource.adobe.com/spectrum-css/">Spectrum CSS</a> (Apache-2.0).</p>
  </header>

  <h2 class="kit-h">Four placements</h2>
  <p class="kit-p">The tip always points back at the trigger. Placement is a data attribute; the tip flips with <code>scale</code>, never with a second shape.</p>
  <section class="tc-stage" data-tc-probe="stage">
    ${T.Anchor({ place: 'bottom', caption: 'bottom', id: 'p-bottom', text: 'Actions' })}
    ${T.Anchor({ place: 'top', caption: 'top', id: 'p-top', text: 'Actions' })}
    ${T.Anchor({ place: 'end', caption: 'end', id: 'p-end', text: 'More', content: T.Note({ title: 'Inline end', text: 'The tip sits on the start edge.' }) })}
    ${T.Anchor({ place: 'start', caption: 'start', id: 'p-start', text: 'More', content: T.Note({ title: 'Inline start', text: 'The tip sits on the end edge.' }) })}
  </section>

  <h2 class="kit-h">Edge alignment</h2>
  <p class="kit-p">Aligned to a corner, the tip keeps one corner-radius away from the edge (<code>--tc-tip-edge</code>), so it never lands on the curve.</p>
  <section class="tc-stage" data-tc-probe="align">
    ${T.Anchor({ place: 'bottom', align: 'start', caption: 'bottom · start', id: 'a-1', content: T.Note({ text: 'Tip one radius from the start corner.' }) })}
    ${T.Anchor({ place: 'bottom', align: 'end', caption: 'bottom · end', id: 'a-2', content: T.Note({ text: 'Tip one radius from the end corner.' }) })}
  </section>

  <h2 class="kit-h">Tokens repaint the tip too</h2>
  <p class="kit-p">Change <code>--tc-pop-bg</code> and <code>--tc-pop-border</code> on any ancestor: the box and the tip change together, because the path has no colour of its own. Deepen the shadow and it still follows the tip.</p>
  <section class="tc-stage" data-tc-probe="tokens">
    <div class="kit-tint" data-tc-probe="tint">${T.Anchor({ place: 'bottom', caption: 'tinted tokens', id: 't-1', content: T.Note({ title: 'Heads up', text: 'Background and border tokens, one place.' }) })}</div>
    <div class="kit-deep" data-tc-probe="deep">${T.Anchor({ place: 'bottom', caption: 'deeper shadow', id: 't-2' })}</div>
  </section>

  <h2 class="kit-h">Why not box-shadow</h2>
  <p class="kit-p">Same shadow strength, two techniques. With <code>box-shadow</code> the arrow is a rotated square that casts nothing, and the seam between arrow and box shows.</p>
  <div class="kit-pair" data-tc-probe="compare">
    <div data-tc-probe="good">${T.Popover({ place: 'top', label: 'drop-shadow', id: 'cmp-good' })}${T.Action({ text: 'Actions', pressed: true })}<h3>drop-shadow on the parent</h3><p>Shadow wraps box and tip.</p></div>
    <div data-tc-probe="naive"><div class="kit-naive" role="dialog" aria-label="box-shadow">${T.Menu({})}</div>${T.Action({ text: 'Actions', pressed: true })}<h3>box-shadow + rotated square</h3><p>The arrow casts no shadow.</p></div>
  </div>

  <h2 class="kit-h">Nested popover</h2>
  <p class="kit-p">A popover inside a popover resets <code>--tc-pop-filter</code> to <code>none</code>, so the inner one does not stack a second shadow.</p>
  <section class="tc-stage" data-tc-probe="nested">
    <figure class="tc-anchor">${T.Action({ text: 'Share', pressed: true })}${T.Popover({ place: 'bottom', id: 'n-outer', label: 'outer', content: T.Note({ title: 'Outer', text: 'Has the shadow.' }) + '<div style="padding: 0 16px 12px">' + T.Popover({ place: 'bottom', tip: false, id: 'n-inner', label: 'inner', content: T.Note({ text: 'Inner: filter reset to none.' }) }) + '</div>' })}<figcaption>nested</figcaption></figure>
  </section>

  <p class="kit-p" style="margin-block: 48px 64px">Type: Source Sans 3 (SIL OFL 1.1), the open successor named in Spectrum's own fallback stack.</p>
</main>
</body>
</html>
`;
writeFileSync(path.join(DIR, 'examples/ui-kit.html'), html);
console.log('wrote', path.join(DIR, 'examples/ui-kit.html'), html.length, 'bytes');
