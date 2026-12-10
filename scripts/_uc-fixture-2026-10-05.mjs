#!/usr/bin/env node
/* 2026-10-05 判定 chrome.dev/carousel 是「可取用的 UI 語言」還是「規格示範夾具」
 *
 * 為什麼要做這支：G-143／G-133 記著 view-transitions.chrome.dev 被否決為
 * 「官方示範夾具，不是真實網站」，而 oddbird-anchor 的否決判準是
 * 「元件是 .anchor/.target 規格示範方塊、cards 0、無 article/dialog/自訂元素」。
 * 🔴 chrome.dev 同一家族 ⇒ 必須先用同一把尺量，不能靠「訊號很強」推翻否決。
 */
import { readFile } from 'node:fs/promises';

const dir = 'captures/ua-carousel';
const html = await readFile(`${dir}/page.html`, 'utf8');
const css = await readFile(`${dir}/styles.css`, 'utf8');
const mask = (c) => c.replace(/\/\*[\s\S]*?\*\//g, (m) => m.replace(/[^\n]/g, ' '));
const t = mask(css);
const n = (s, re) => (s.match(re) || []).length;

console.log('=== ① 是不是規格示範方塊（oddbird 的否決判準）');
const specNames = n(html, /class="[^"]*\b(anchor|target|demo|example|test|fake|box\d)\b[^"]*"/g);
console.log('  規格示範類 class（anchor/target/demo/example/test/fake/boxN）=', specNames);
for (const tag of ['article', 'dialog', 'nav', 'aside', 'footer', 'figure', 'blockquote', 'h2', 'h3', 'img', 'video']) {
  console.log(`  <${tag}> = ${n(html, new RegExp(`<${tag}[\\s>]`, 'g'))}`);
}
console.log('  帶連字號的自訂元素 =', [...new Set([...html.matchAll(/<([a-z]+-[a-z-]+)[\s>]/g)].map(m => m[1]))].join(', ') || '(無)');

console.log('\n=== ② 真實內容 vs 佔位文字');
const lorem = n(html, /lorem|ipsum|dolor sit|foo\b|bar\b|baz\b|placeholder/gi);
console.log('  lorem/foo/bar/placeholder 命中 =', lorem);
const texts = [...html.matchAll(/<(?:h2|h3|p|figcaption)[^>]*>([^<]{4,90})</g)].map(m => m[1].trim());
console.log('  實際文字樣本（前 12 條）:');
texts.slice(0, 12).forEach(x => console.log('    -', x));

console.log('\n=== ③ 是不是「一頁一個孤立 demo」還是一整套版面語言');
console.log('  .card 類元素 =', n(html, /class="[^"]*\bcard\b[^"]*"/g));
console.log('  styles.css 規則數（約） =', n(t, /\{/g));
console.log('  @layer =', n(t, /@layer/g), ' @container =', n(t, /@container/g), ' @supports =', n(t, /@supports/g));
console.log('  自訂屬性宣告 --x: =', n(t, /--[\w-]+\s*:/g));
console.log('  var() 使用 =', n(t, /var\(--/g));

console.log('\n=== ④ 本分類六機制在第一方 CSS 的實際命中');
const MECH = {
  '①控件由溢出生成': /::scroll-button|::scroll-marker/g,
  '②浮層由錨定算': /anchor-name\s*:|position-anchor\s*:|anchor\(/g,
  '③章節:target-current': /:target-current/g,
  '④高度interpolate-size': /interpolate-size\s*:|::details-content|calc-size\(/g,
  '⑤捲動scroll-state': /scroll-state\(|container-type\s*:\s*scroll-state/g,
  '⑥淺深color-scheme': /color-scheme\s*:|light-dark\(/g,
};
let hit = 0;
for (const [k, re] of Object.entries(MECH)) {
  const c = n(t, re);
  if (c > 0) hit++;
  console.log(`  ${k} = ${c}`);
}
console.log(`  >>> 命中機制數 = ${hit}/6`);

console.log('\n=== ⑤ 排除式訊號（狀態被搬到 JS ⇒ 與本分類立場相反）');
console.log('  .is-active/.active/.open 類名 =', n(t, /\.is-(?:active|open|stuck|selected)\b|\.active\b|\.open\b/g));
console.log('  IntersectionObserver =', n(html, /IntersectionObserver/g));
console.log("  addEventListener('scroll') =", n(html, /addEventListener\(\s*["']scroll["']/g));
console.log('  <script> 數 =', n(html, /<script[\s>]/g));

console.log('\n=== ⑥ unsupported banner 有沒有真的出現在算繪結果裡');
console.log('  support-banner 節點 =', n(html, /class="support-banner"/g));
const bannerVisible = /support-banner[^>]*>[\s\S]{0,200}Unsupported/.test(html);
console.log('  （節點存在是正常的：站方用 @supports 把它藏起來，實際是否可見要看 computed）');
console.log('  banner 區塊文字仍在 DOM =', bannerVisible);
console.log('  @supports 內含 scroll-button 的隱藏規則 =', n(t, /@supports[^{]*scroll-button/g));
