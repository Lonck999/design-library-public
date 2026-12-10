#!/usr/bin/env node
/* _si-build-kit-2026-11-07.mjs — 用 components.bundle.js 產生 stroke-ink 的 examples/ui-kit.html（靜態 HTML，不靠 JS 也能看）
 * customizer 的四個控件只做一件事：把值寫到 .si-customizer 的 CSS 變數／class 上。圖示本身沒有任何 JS。
 * 用法：node scripts/_si-build-kit-2026-11-07.mjs
 *       BUNDLE_DIR=/tmp/x node scripts/_si-build-kit-2026-11-07.mjs   # 負向控制：JS 植入後重建副本的 kit
 */
import { createRequire } from 'node:module';
import { writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const require = createRequire(import.meta.url);
const BUNDLE = process.env.BUNDLE_DIR || path.join(ROOT, 'bundles/stroke-ink');
const S = require(path.join(BUNDLE, 'components/components.bundle.js'));

const wallNames = ['heart', 'sun', 'moon', 'package', 'palette', 'feather', 'sparkles', 'paintbrush', 'ruler', 'layers', 'code', 'zap', 'shield', 'bell', 'settings', 'download', 'copy', 'mail', 'star', 'pen-tool', 'scan-eye', 'search', 'check', 'x'];
const wall = wallNames.map(n => `<span>${S.Icon(n)}</span>`).join('');
const preview = S.icons.map(n => `<span>${S.Icon(n)}</span>`).join('');

const html = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Stroke Ink — UI Kit</title>
<link rel="stylesheet" href="../styles.css">
<style>
  /* 例頁專用（不屬於 bundle）：同一組圖示在三種線寬下並排 */
  .kit-row { display: flex; flex-wrap: wrap; gap: var(--si-space-5); align-items: end; }
  .kit-row figure { margin: 0; display: grid; gap: var(--si-space-2); justify-items: center; }
  .kit-row figcaption { font: 500 12px/1.3 var(--si-font-mono); color: var(--si-ink-2); text-align: center; }
  .kit-sizes { display: flex; gap: var(--si-space-4); align-items: end; }
</style>
</head>
<body>
<a class="si-skip" href="#main">Skip to content</a>
<header class="si-nav">
  <a class="si-brand" href="#" data-si-probe="brand">${S.Icon('feather')}Stroke Ink</a>
  <span class="si-nav__spacer"></span>
  ${S.IconButton({ label: 'Search', icon: 'search' })}
  ${S.IconButton({ label: 'Toggle dark mode', icon: 'moon' })}
</header>

<main class="si-page" id="main">
  <section class="si-hero">
    <div>
      <h1 class="si-hero__name"><em>An icon has no colour.</em><br>Its ancestor tells it.</h1>
      <p class="si-hero__tag">Stroke, size and ink are three custom properties on the parent. The SVG only carries fallbacks.</p>
      <div class="si-hero__actions">
        ${S.Button({ text: 'View all icons', href: '#customizer', icon: 'arrow-right' })}
        ${S.Button({ text: 'Get started', tone: 'alt', href: '#rules' })}
      </div>
      <div style="margin-top: var(--si-space-5)">${S.Search({})}</div>
    </div>
    <div class="si-wall" data-si-probe="wall" aria-hidden="true">${wall}</div>
  </section>

  <h2 class="si-h2" id="customizer">Style as you please</h2>
  <section class="si-customizer" data-si-probe="customizer">
    <div>
      <h2>Knobs ${S.IconButton({ label: 'Reset style', icon: 'rotate-cw' })}</h2>
      <p>Every control writes one custom property on this card. The icons are never touched.</p>
      <div class="si-field">
        <div class="si-field__head"><label for="si-color">Color</label><output id="si-color-out">currentColor</output></div>
        <input id="si-color" type="color" value="#f67373">
      </div>
      <div class="si-field">
        <div class="si-field__head"><label for="si-stroke">Stroke width</label><output id="si-stroke-out">2px</output></div>
        <input id="si-stroke" type="range" min="1" max="3" step="0.25" value="2">
      </div>
      <div class="si-field">
        <div class="si-field__head"><label for="si-size">Size</label><output id="si-size-out">24px</output></div>
        <input id="si-size" type="range" min="16" max="48" step="4" value="24">
      </div>
      <label class="si-switch"><input id="si-fixed" type="checkbox"> Non-scaling stroke</label>
    </div>
    <div class="si-preview" data-si-probe="preview">${preview}</div>
  </section>

  <h2 class="si-h2" id="rules">Same icons, three strokes</h2>
  <div class="kit-row">
    <figure style="--si-stroke: 1">${S.Icon({ name: 'palette', size: 48 })}<figcaption>--si-stroke: 1</figcaption></figure>
    <figure>${S.Icon({ name: 'palette', size: 48 })}<figcaption>default 2</figcaption></figure>
    <figure style="--si-stroke: 3">${S.Icon({ name: 'palette', size: 48 })}<figcaption>--si-stroke: 3</figcaption></figure>
    <figure class="si-fixed-stroke">${S.Icon({ name: 'palette', size: 48 })}<figcaption>48px, fixed stroke</figcaption></figure>
  </div>

  <h2 class="si-h2">Sizes — scaling vs. fixed stroke</h2>
  <div class="kit-row">
    <figure><div class="kit-sizes" data-si-probe="sizes-scaling">${[16, 20, 24, 32, 48].map(n => S.Icon({ name: 'settings', size: n })).join('')}</div><figcaption>scaling：筆畫跟著放大</figcaption></figure>
    <figure><div class="kit-sizes si-fixed-stroke" data-si-probe="sizes-fixed">${[16, 20, 24, 32, 48].map(n => S.Icon({ name: 'settings', size: n })).join('')}</div><figcaption>.si-fixed-stroke：螢幕上一樣粗</figcaption></figure>
  </div>

  <h2 class="si-h2">Features</h2>
  <div class="si-features">
    ${S.Card({ icon: 'feather', title: 'Lightweight', text: 'Icons are plain SVG; the look lives in one stylesheet.', href: '#' })}
    ${S.Card({ icon: 'paintbrush', title: 'Customizable', text: 'Colour, size and stroke width are custom properties on the parent.', href: '#' })}
    ${S.Card({ icon: 'layers', title: 'Consistent', text: 'One stroke token for the whole page, not one per icon.' })}
  </div>

  <h2 class="si-h2">In running text</h2>
  <div class="si-prose">
    <p>An icon inside a sentence ${S.Inline({ text: 'takes the sentence colour', icon: 'zap' })}; inside a <a class="si-link" href="#" data-si-probe="link">link ${S.Icon('external-link')}</a> it turns coral with the text and darkens on hover with it.</p>
    <p class="si-muted">Muted copy ${S.Inline({ text: 'mutes its icons too', icon: 'bell' })}, with no extra rule.</p>
    ${S.Callout({ text: 'The shield takes the callout colour; this sentence keeps the body ink.' })}
  </div>

  <h2 class="si-h2">Buttons</h2>
  <div class="si-hero__actions">
    ${S.Button({ text: 'Download', icon: 'download' })}
    ${S.Button({ text: 'Copy SVG', tone: 'alt', icon: 'copy' })}
    ${S.IconButton({ label: 'Settings', icon: 'settings' })}
    ${S.IconButton({ label: 'Disabled', icon: 'x', disabled: true })}
  </div>

  <h2 class="si-h2">Menu</h2>
  <nav class="si-menu" aria-label="Resources" style="max-inline-size: 240px">
    <a href="#">${S.Icon('package')}Packages</a>
    <a href="#">${S.Icon('pen-tool')}Icon design guide</a>
    <a href="#">${S.Icon('external-link')}GitHub</a>
    <a href="#">${S.Icon('mail')}Newsletter</a>
  </nav>
</main>
<footer class="si-footer">Icon paths: Lucide (ISC). Stroke Ink bundle — css-painted-icon.</footer>

<script>
/* customizer：只寫 CSS 變數與 class，不碰任何 <svg> */
(function () {
  var card = document.querySelector('.si-customizer'); if (!card) return;
  var $ = function (id) { return document.getElementById(id); };
  function sync() {
    card.style.setProperty('--si-stroke', $('si-stroke').value);
    card.style.setProperty('--si-icon-px', $('si-size').value);
    card.style.setProperty('--si-preview-color', $('si-color').dataset.touched ? $('si-color').value : '');
    card.classList.toggle('si-fixed-stroke', $('si-fixed').checked);
    $('si-stroke-out').textContent = $('si-stroke').value + 'px';
    $('si-size-out').textContent = $('si-size').value + 'px';
    $('si-color-out').textContent = $('si-color').dataset.touched ? $('si-color').value : 'currentColor';
    card.querySelector('.si-icon-btn').disabled = !($('si-color').dataset.touched || $('si-stroke').value !== '2' || $('si-size').value !== '24' || $('si-fixed').checked);
  }
  $('si-color').addEventListener('input', function () { this.dataset.touched = '1'; sync(); });
  ['si-stroke', 'si-size', 'si-fixed'].forEach(function (id) { $(id).addEventListener('input', sync); });
  card.querySelector('.si-icon-btn').addEventListener('click', function () {
    $('si-stroke').value = 2; $('si-size').value = 24; $('si-fixed').checked = false; delete $('si-color').dataset.touched; sync();
  });
  sync();
})();
</script>
</body>
</html>
`;
writeFileSync(path.join(BUNDLE, 'examples/ui-kit.html'), html);
console.log('wrote examples/ui-kit.html', html.length);
