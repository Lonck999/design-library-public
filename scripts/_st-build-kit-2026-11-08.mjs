#!/usr/bin/env node
/* _st-build-kit-2026-11-08.mjs — 用 components.bundle.js 產生靜態的 examples/ui-kit.html
 * （靜態 ＝ verify／audit 不必跑 JS 就看得到；改 JS 後要重跑這支）
 * 用法：node scripts/_st-build-kit-2026-11-08.mjs [bundleDir]   （負向控制會傳 _tmp 副本）
 */
import { createRequire } from 'node:module';
import { writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const DIR = path.resolve(process.argv[2] || path.join(ROOT, 'bundles/sprite-tint'));
const require = createRequire(import.meta.url);
const S = require(path.join(DIR, 'components/components.bundle.js'));

const GRID = ['heart', 'airplane', 'alarm', 'bookmark', 'camera', 'chatbubble', 'cloud-download', 'flash', 'home', 'leaf',
  'mail', 'moon', 'sunny', 'settings', 'star', 'trash', 'rocket', 'pizza', 'color-palette', 'sparkles', 'copy'];

const html = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Sprite Tint — UI Kit</title>
<link rel="stylesheet" href="../styles.css">
<style>
  /* 例頁專用（不屬於 bundle） */
  .kit-h { margin: 56px 0 8px; font: 600 16px/1.4 var(--st-font); color: var(--st-shark); }
  .kit-p { margin: 0 0 20px; color: var(--st-lead); font-size: 14px; line-height: 24px; letter-spacing: 0; max-inline-size: 64ch; }
  .kit-knobs { display: grid; grid-template-columns: 9rem repeat(3, minmax(0, 1fr)); gap: 24px 16px; align-items: end; margin-bottom: 16px; }
  .kit-knobs > span { font: 600 13px/1.4 var(--st-font); color: var(--st-pale-sky); align-self: center; }
  .kit-knobs figure { margin: 0; display: grid; gap: 8px; justify-items: center; }
  .kit-p code, .st-lead code { white-space: nowrap; }
  .kit-toast { position: static; translate: none; padding: 0; margin-bottom: 24px; }
  .kit-row figcaption { font: 500 11px/1.3 var(--st-font-mono); color: var(--st-pale-sky); letter-spacing: 0; }
  .kit-tint-a { color: #3171E0; } .kit-tint-b { color: #B4232C; } .kit-tint-c { color: #1E7B4A; }
</style>
</head>
<body>
${S.Sprite()}
<a class="st-skip" href="#main">Skip to content</a>
<header class="st-nav"><div class="st-container st-nav__inner">
  <a class="st-brand" href="#" data-st-probe="brand"><span class="st-brand__mark">${S.Icon({ name: 'sparkles', variant: 'filled', size: 32 })}</span>sprite tint<span class="st-version">8.0.13</span></a>
  <nav class="st-nav__links" aria-label="Main">
    <a class="st-nav__item" href="#grid" aria-current="page">Icons</a>
    <a class="st-nav__item" href="#rules">Usage</a>
    <a class="st-nav__item" href="#knobs">Knobs</a>
    ${S.Button({ text: 'Designer pack', icon: 'download', href: '#' })}
  </nav>
</div></header>

<main id="main" class="st-container">
  <section class="st-hero">
    <h1>One sprite, every colour.<span>Painted by the parent.</span></h1>
    <p class="st-lead">Each icon is a <code>&lt;use&gt;</code> clone of a symbol whose paths carry only class names. Colour, stroke and size cross the shadow boundary by inheritance — nothing else can. Icons from <a class="st-link" href="https://api.example.com/ionicons">Ionicons</a>, MIT.</p>
    <div class="st-container--small" style="margin-inline:auto">${S.Search({})}</div>
  </section>

  <div class="st-container--small" style="margin-inline:auto">
    <div class="st-listbar"><h2>App icons</h2>${S.Toggle({ variant: 'outline' })}</div>
    <ul class="st-grid" id="grid" data-st-probe="grid">
    ${GRID.map((n, i) => S.Cell({ name: n, pressed: i === 0 })).join('\n    ')}
    </ul>
  </div>

  <h2 class="kit-h" id="knobs">Knobs live on the ancestor</h2>
  <p class="kit-p">The three rows below use the same symbol. Only the wrapper changes: <code>color</code>, <code>--st-stroke</code> (viewBox 512 units) and <code>--st-icon-size</code>.</p>
  <div class="kit-knobs" data-st-probe="knobs">
    <span>color</span>
    <figure class="kit-tint-a" data-st-probe="tint">${S.Icon({ name: 'rocket', size: 48 })}<figcaption>#3171E0</figcaption></figure>
    <figure class="kit-tint-b" data-st-probe="tint">${S.Icon({ name: 'rocket', size: 48 })}<figcaption>#B4232C</figcaption></figure>
    <figure class="kit-tint-c" data-st-probe="tint">${S.Icon({ name: 'rocket', size: 48 })}<figcaption>#1E7B4A</figcaption></figure>
    <span>--st-stroke</span>
    <figure class="st-stroke--thin" data-st-probe="stroke">${S.Icon({ name: 'airplane', size: 48 })}<figcaption>16</figcaption></figure>
    <figure data-st-probe="stroke">${S.Icon({ name: 'airplane', size: 48 })}<figcaption>32 (default)</figcaption></figure>
    <figure class="st-stroke--bold" data-st-probe="stroke">${S.Icon({ name: 'airplane', size: 48 })}<figcaption>48</figcaption></figure>
    <span>--st-icon-size</span>
    <figure data-st-probe="size">${S.Icon({ name: 'home', size: 16 })}<figcaption>16px</figcaption></figure>
    <figure data-st-probe="size">${S.Icon({ name: 'home', size: 32 })}<figcaption>32px</figcaption></figure>
    <figure data-st-probe="size">${S.Icon({ name: 'home', size: 48 })}<figcaption>48px</figcaption></figure>
    <span>href suffix</span>
    <figure data-st-probe="variant">${S.Icon({ name: 'chatbubble', variant: 'outline', size: 48 })}<figcaption>#chatbubble-outline</figcaption></figure>
    <figure data-st-probe="variant">${S.Icon({ name: 'chatbubble', variant: 'filled', size: 48 })}<figcaption>#chatbubble (filled)</figcaption></figure>
    <figure data-st-probe="variant">${S.Icon({ name: 'chatbubble', variant: 'sharp', size: 48 })}<figcaption>#chatbubble-sharp</figcaption></figure>
  </div>

  <h2 class="kit-h">Detail toast</h2>
  <p class="kit-p">Clicking a cell slides this up from the bottom of the viewport (shown in flow here so it covers nothing).</p>
  <div class="kit-toast-wrap" data-st-probe="toast">${S.Toast({ name: 'heart-outline', open: true }).replace('class="st-toast"', 'class="st-toast kit-toast"').replace('<div class="st-container">', '<div>')}</div>

  <h2 class="kit-h" id="rules">Inline, in a sentence</h2>
  ${S.Note({ text: 'This sentence and its icon share one colour — the icon has none of its own.', icon: 'chatbubble' })}
  ${S.Note({ text: 'A warning paints its icon by changing the sentence colour, not the icon.', warn: true })}
  <p class="kit-p">Buttons: ${S.Button({ text: 'Download', icon: 'cloud-download' })} ${S.Button({ text: 'Copy', icon: 'copy' })}</p>
</main>

<footer class="st-footer"><div class="st-container">Ionicons © Ionic, MIT · Inter © The Inter Project Authors, OFL 1.1</div></footer>

${S.Toast({ name: 'heart-outline', open: false })}

<script src="../components/components.bundle.js"></script>
<script>
  /* 互動：點格子 ⇒ 選中＋toast 顯示名稱；toggle ⇒ 只換 href 後綴 */
  (function () {
    var grid = document.getElementById('grid');
    var toast = document.querySelector('.st-toast:not(.kit-toast)');
    var variant = 'outline';
    var suffix = { outline: '-outline', filled: '', sharp: '-sharp' };
    grid.addEventListener('click', function (e) {
      var b = e.target.closest('.st-cell'); if (!b) return;
      grid.querySelectorAll('.st-cell[aria-pressed="true"]').forEach(function (x) { x.setAttribute('aria-pressed', 'false'); });
      b.setAttribute('aria-pressed', 'true');
      var id = b.dataset.name + suffix[variant];
      toast.querySelector('.st-toast__name').lastChild.textContent = id;
      toast.querySelector('.st-toast__name use').setAttribute('href', '#' + id);
      toast.querySelector('code').textContent = '<ion-icon name="' + id + '"></ion-icon>';
      toast.dataset.open = 'true';
    });
    document.querySelector('.st-toggle').addEventListener('click', function (e) {
      var t = e.target.closest('button[data-variant]'); if (!t) return;
      variant = t.dataset.variant;
      this.querySelectorAll('button').forEach(function (x) { x.setAttribute('aria-pressed', String(x === t)); });
      grid.querySelectorAll('.st-cell').forEach(function (c) { c.querySelector('use').setAttribute('href', '#' + c.dataset.name + suffix[variant]); });
    });
  })();
</script>
</body>
</html>
`;
writeFileSync(path.join(DIR, 'examples/ui-kit.html'), html);
console.log('ui-kit.html', html.length, 'bytes →', DIR);
