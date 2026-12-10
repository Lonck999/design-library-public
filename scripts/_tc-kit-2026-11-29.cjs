/* _tc-kit-2026-11-29.cjs — 產生 bundles/tally-column/examples/ui-kit.html（用 bundle 自己的 components.bundle.js 輸出 markup，例頁與元件不會分岔）。用法：cd bundles/tally-column && node ../../scripts/_tc-kit-2026-11-29.cjs */
const T = require(process.cwd() + '/components/components.bundle.js');
const S = [
  { label: 'Live Updates', title: 'Running out of options, the prime minister offers a power-sharing deal to his main rival', desc: 'The rival would serve first in a rotating premiership, according to a statement released late Saturday.', scene: 'hall', credit: 'Agency photo / Pool', flag: 'Live' },
  { title: 'What voters who backed the opposition want from the next legislature', scene: 'flag', credit: 'Staff photographer' },
  { title: 'After the flood, a mountain town feared tourists would never come back', scene: 'harbor', credit: 'Local photographer' },
  { title: 'Inside the studio rebuilding a 40-year-old animated classic frame by frame', scene: 'studio', credit: 'Studio handout' },
  { title: 'Rising grain prices hit farmers as the dry season stretches into winter', scene: 'field', credit: 'Wire photo' },
  { title: 'The city that turned its abandoned rail yard into a mile-long park', scene: 'city', credit: 'City archive' },
  { title: 'Software glitch disrupts a spacecraft’s lunar landing timeline', scene: 'space', credit: 'Mission handout' },
];
const sec = (n, note, frame = '') => `  <section class="tc-section" aria-labelledby="s${n}${frame}" data-n="${n}"${frame ? ` data-frame="${frame}"` : ''}>
    <h2 class="tc-title" id="s${n}${frame}">${n} ${n === 1 ? 'story' : 'stories'}</h2>
    <p class="tc-note" lang="zh-Hant">${note}</p>
    ${T.Standard({ stories: S.slice(0, n) })}
  </section>`;
const notes = {
  1: '預設＝只有 1 則：左文右圖、上下置中、沒有分隔線',
  2: '至少 2 則 <code>:has(&gt; :nth-child(2))</code>：圖片跨兩列，次要新聞接在頭條文字下（原站的 2 則）',
  3: '至少 3 則 <code>:has(&gt; :nth-child(3))</code>：改 6 軌，第 2 則仍在頭條文字下；第 3 則起在圖下方 —— 最後一則是第 3n 個 ⇒ 它一個人一列 → 跨滿、改左圖右文',
  4: '最後一則是第 3n+4 個 ⇒ 圖下方剩兩則 → 各佔一半',
  5: '圖下方三則一列，剛好排滿',
  6: '第 3n 個 ⇒ 最後一則跨滿',
  7: '第 3n+4 個 ⇒ 最後兩則各佔一半',
};
const mid = [1, 2, 3, 4].map(n => `      <div class="tc-frame tc-frame--mid" data-frame="mid" data-n="${n}"><p class="tc-cap">${n} ${n === 1 ? 'story' : 'stories'} · 650px</p>${T.Standard({ stories: S.slice(0, n) })}</div>`).join('\n');
const narrow = [1, 3].map(n => `      <div class="tc-frame tc-frame--narrow" data-frame="narrow" data-n="${n}"><p class="tc-cap">${n} ${n === 1 ? 'story' : 'stories'} · 400px</p>${T.Standard({ stories: S.slice(0, n) })}</div>`).join('\n');
const html = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Tally Column — UI kit</title>
<link rel="stylesheet" href="../styles.css">
</head>
<body class="no-webfonts">
${T.Masthead({})}
<main class="tc-page">
  <section class="tc-section" aria-labelledby="kit-title">
    <h1 class="tc-title" id="kit-title">Tally Column</h1>
    <p class="tc-note" lang="zh-Hant">同一份 <code>&lt;ul class="tc-links"&gt;</code>、同一種 <code>.tc-story</code>，只差放了幾則。排法不是 class 選的：<code>tokens/count.css</code> 看「至少幾則」換欄與位置的 token，最後一列用奇偶／餘數補滿。容器 &gt; 700px 是寬層、480～700px 中寬、更窄單欄 —— 寬度只換「讀 -n／-m／-w 哪一組」。</p>
    <p style="display:flex;gap:.75rem;align-items:center;margin:0">${T.Button({ text: 'Sign in' })} ${T.Button({ text: 'Subscribe' })} ${T.Label({ text: 'Live Updates' })} ${T.Label({ text: 'Analysis', plain: true })}</p>
  </section>
${[1, 2, 3, 4, 5, 6, 7].map(n => sec(n, notes[n])).join('\n')}
  <section class="tc-section" aria-labelledby="mid">
    <h2 class="tc-title" id="mid">Same markup, 650px container</h2>
    <p class="tc-note" lang="zh-Hant">中寬：至少 2 則改兩欄；最後一則是第偶數個 ⇒ 單獨一列 → 跨滿、改左圖右文（原站跨滿但仍上圖下文，那一則高 430px）</p>
    <div class="tc-row">
${mid}
    </div>
  </section>
  <section class="tc-section" aria-labelledby="narrow">
    <h2 class="tc-title" id="narrow">400px container</h2>
    <p class="tc-note" lang="zh-Hant">窄：單欄，則數不換排法</p>
    <div class="tc-row">
${narrow}
    </div>
  </section>
</main>
<script src="../components/components.bundle.js"></script>
</body>
</html>
`;
require('fs').writeFileSync('examples/ui-kit.html', html);
console.log('ok', html.length);
