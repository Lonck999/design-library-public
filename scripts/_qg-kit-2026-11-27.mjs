// 產生 bundles/quorum-grid/examples/ui-kit.html（用 bundle 自己的元件函式，例頁與元件不會各說各話）
// 用法：node scripts/_qg-kit-2026-11-27.mjs
import { readFileSync, writeFileSync } from 'node:fs';
const src = readFileSync('bundles/quorum-grid/components/components.bundle.js', 'utf8');
const win = {}; new Function('window', 'module', src)(win, undefined);
const Q = win.QuorumGrid;
const T = [
  { promo: true, title: 'Save up to $100', text: 'Spend $100 or more and save $10 for every $100 spent, thru 11/30.' },
  { scene: 'sofa', family: true, title: 'Spend and save on comfy sofas' },
  { scene: 'bed', family: true, title: 'Dream big. Save more on beds' },
  { scene: 'shelf', title: 'Save up to $100 on your dream closet' },
  { scene: 'lamp', title: 'Glow up with holiday lighting' },
  { scene: 'plant', title: 'Guides to great gifts for less' },
  { scene: 'bed', title: 'Sleep better, save more on a mattress' },
];
// 每一區的領頭格換一張（奇數張用藍色文字磚、偶數張用圖磚），往下捲才分得出在哪一區
const LEADS = [T[0], { scene: 'shelf', family: true, title: 'Save up to $100 on your dream closet' },
  { promo: true, title: 'Black Friday savings', text: 'Save $10 for every $100 spent in store and online.' }, { scene: 'sofa', family: true, title: 'Low prices on comfy sofas' }];
const tilesFor = n => [LEADS[(n - 1) % LEADS.length], ...T.slice(1).concat(T.slice(1)).slice((n - 1) % 6, (n - 1) % 6 + n - 1)];
const bento = n => `
  <section class="qg-section" aria-labelledby="b${n}" data-bento="${n}">
    <div class="qg-section__head"><h2 class="qg-section__title" id="b${n}"><span class="qg-count">${n}</span> ${n === 1 ? 'tile' : 'tiles'}</h2>
      <p class="qg-section__note">${n <= 5 ? '剛好 ' + n + ' 個 ⇒ <code>:has(&gt; :nth-child(' + n + '):last-child)</code>' : n + ' 個 ⇒ 沒有分支命中，預設版面（領頭 2×2、其餘方格）'}</p></div>
    ${Q.Bento({ tiles: tilesFor(n) })}
  </section>`;
const html = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Quorum Grid — UI kit</title>
<link rel="stylesheet" href="../styles.css">
</head>
<body class="no-webfonts">
<main class="qg-page">
  <section class="qg-section" aria-labelledby="kit-title">
    ${Q.Crumbs({ items: ['Products', 'Sofas & armchairs', 'Sofas & sectionals'] })}
    <div class="qg-section__head"><h1 class="qg-section__title" id="kit-title">Quorum Grid</h1>${Q.Family({ text: 'IKEA Family members save in store' })}</div>
    <div class="qg-legend" lang="zh-Hant">
      <p>同一個 <code>.qg-bento</code>、同一種磚，只差放了幾張。每一區的模板都不是 class 選的：<code>tokens/count.css</code> 看容器裡有幾個子元素，換 <code>--qg-areas</code>／<code>--qg-rows</code>／每一格的位置與比例。</p>
      <p>寬 ≥ 56.25em 是 4 欄、更窄是 2 欄 —— 寬度只換「讀 -w 還是 -n 那組 token」，數量分支不進 @media。</p>
    </div>
    <ul class="qg-chips" aria-label="Filters">
      <li>${Q.Chip({ text: 'In-store offer only', selected: true })}</li><li>${Q.Chip({ text: 'IKEA Family offers' })}</li><li>${Q.Chip({ text: 'Last chance' })}</li><li>${Q.Chip({ text: 'Our lowest price' })}</li>
    </ul>
  </section>
${[1, 2, 3, 4, 5, 6, 7].map(bento).join('\n')}
  <section class="qg-section" aria-labelledby="rails">
    <div class="qg-section__head"><h2 class="qg-section__title" id="rails">Rails: one slide vs. four</h2><p class="qg-section__note" lang="zh-Hant">只有一張 ⇒ <code>:only-child</code>：佔滿整列、捲動條與上一張下一張收掉</p></div>
    <div data-rail="1">${Q.Rail({ label: 'Single offer', slides: ['Three ways to get your holiday must-haves fast'] })}</div>
    <div data-rail="4" style="margin-block-start: 2rem">${Q.Rail({ label: 'Holiday ideas', slides: ["Santa's coming", 'Deck your halls', 'Less for your dining table', 'Glow up with holiday lighting'] })}</div>
  </section>
  <section class="qg-section" aria-labelledby="crumbs">
    <div class="qg-section__head"><h2 class="qg-section__title" id="crumbs">Breadcrumbs: 2, 3 and 6 levels</h2><p class="qg-section__note" lang="zh-Hant">窄：只留上一層當返回；寬：全列，5 層以上中間收成「…」</p></div>
    <div class="qg-demo" data-crumbs="2"><p class="qg-demo__label">2 levels</p>${Q.Crumbs({ items: ['Products', 'Lighting'] })}</div>
    <div class="qg-demo" data-crumbs="3"><p class="qg-demo__label">3 levels</p>${Q.Crumbs({ items: ['Products', 'Sofas & armchairs', 'Sofas & sectionals'] })}</div>
    <div class="qg-demo" data-crumbs="6"><p class="qg-demo__label">6 levels</p>${Q.Crumbs({ items: ['Products', 'Storage & organization', 'Wardrobes', 'PAX system', 'PAX frames', 'PAX frame 39¼×22⅞×79¼"'] })}</div>
    <div class="qg-demo"><p class="qg-demo__label">Buttons</p><p style="display:flex;gap:.75rem;flex-wrap:wrap;margin:0">${Q.Button({ text: 'Shop all deals' })}${Q.Button({ text: 'Join IKEA Family', tone: 'blue' })}${Q.Button({ text: 'Find a store', tone: 'ghost' })}</p></div>
  </section>
</main>
<script src="../components/components.bundle.js"></script>
</body>
</html>
`;
writeFileSync('bundles/quorum-grid/examples/ui-kit.html', html);
console.log('wrote ui-kit.html', html.length);
