#!/usr/bin/env node
/* _iw-vertical-measure.mjs — 從離線 capture 量 iwanami 的直排排版實值
 * G-13：離線存檔就是基準，量測一律對 captures/iwanami/ 做。
 * 輸出的每個數字都要能在 DESIGN.md 標「實測」。
 */
import { readFileSync } from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(import.meta.dirname, '..');
const CSS = readFileSync(path.join(ROOT, 'captures/iwanami/styles.css'), 'utf8');
const HTML = readFileSync(path.join(ROOT, 'captures/iwanami/page.html'), 'utf8');
const mask = (c) => c.replace(/\/\*[\s\S]*?\*\//g, (m) => m.replace(/[^\n]/g, ' '));
const T = mask(CSS);

console.log('== 1. 直排規則逐條（含所在 media query）==');
/* 解析 at-rule 巢狀，找出每條含 writing-mode 的規則在哪個 @media 裡 */
let depth = 0, stack = [];
const re = /@media[^{]*\{|@supports[^{]*\{|([^{}]+)\{([^{}]*)\}|\}/g;
let m;
while ((m = re.exec(T))) {
  if (m[0].startsWith('@')) { stack.push(m[0].replace(/\{$/, '').trim()); continue; }
  if (m[0] === '}') { stack.pop(); continue; }
  const sel = ' '.repeat(0) + m[1].trim().replace(/\s+/g, ' ');
  const body = m[2];
  if (/writing-mode|text-orientation|text-combine|ruby-|text-emphasis/.test(body)) {
    const props = body.split(';').map(s => s.trim()).filter(s =>
      /writing-mode|text-orientation|text-combine|ruby-|text-emphasis|letter-spacing|font-size|padding|margin|border|display|position/.test(s));
    console.log(`\n  @ctx: ${stack.length ? stack.join(' > ') : '(頂層)'}`);
    console.log(`  SEL : ${sel.slice(0, 130)}`);
    for (const p of props) console.log(`        ${p}`);
  }
}

console.log('\n== 2. 直排元素在 DOM 上的字級與字距（從 CSS 讀，非推測）==');
for (const key of ['#specialSite .inner h2', '#seriesSite .inner h2', '#webmagazine .inner .head h2', '#webmagazine .inner .head p']) {
  const rx = new RegExp(key.replace(/[.#*+?^$()|[\]\\]/g, '\\$&') + '[^{]*\\{([^}]*)\\}', 'g');
  const hits = [...T.matchAll(rx)];
  console.log(`  ${key} → ${hits.length} 條規則`);
  hits.forEach((h, i) => {
    const b = h[1].split(';').map(s => s.trim()).filter(Boolean);
    console.log(`    [${i}] ${b.join(' ; ').slice(0, 220)}`);
  });
}

console.log('\n== 3. 字體家族與 CSS 變數（第一方）==');
const vars = [...T.matchAll(/(--[\w-]+)\s*:\s*([^;}]+)/g)].map(x => [x[1], x[2].trim()]);
const uniq = new Map(vars);
for (const [k, v] of uniq) if (/font|color/.test(k)) console.log(`  ${k}: ${v}`);

console.log('\n== 4. 直排標題在 HTML 上的實際文字（要確認真的是日文標題，不是裝飾）==');
for (const id of ['specialSite', 'seriesSite', 'webmagazine']) {
  const i = HTML.indexOf(`id="${id}"`);
  if (i < 0) { console.log(`  #${id}: 找不到`); continue; }
  const chunk = HTML.slice(i, i + 2600);
  const h2 = [...chunk.matchAll(/<h2[^>]*>([\s\S]*?)<\/h2>/g)].map(x => x[1].replace(/<[^>]+>/g, '').trim());
  const p = [...chunk.matchAll(/<p[^>]*>([\s\S]*?)<\/p>/g)].map(x => x[1].replace(/<[^>]+>/g, '').trim()).filter(Boolean).slice(0, 2);
  console.log(`  #${id}: h2=${JSON.stringify(h2)} p=${JSON.stringify(p)}`);
}

console.log('\n== 5. 字距（letter-spacing）全站分布 —— 直排靠它撐開字間 ==');
const ls = [...T.matchAll(/letter-spacing\s*:\s*([^;}]+)/g)].map(x => x[1].trim());
const tally = {};
for (const v of ls) tally[v] = (tally[v] || 0) + 1;
console.log('  ' + Object.entries(tally).sort((a, b) => b[1] - a[1]).map(([k, v]) => `${k}×${v}`).join('  '));

console.log('\n== 6. 這個站「沒有」的東西（誠實記錄，bundle 要補的是設計語言不是抄缺陷）==');
for (const [label, rx] of [
  ['text-orientation 真值', /text-orientation\s*:\s*(?!unset|initial|revert|inherit)/],
  ['text-combine-upright 真值', /text-combine-upright\s*:\s*(?!unset|initial|revert|inherit)/],
  ['ruby-position 真值', /ruby-position\s*:\s*(?!unset|initial|revert|inherit)/],
  ['text-emphasis 真值', /text-emphasis[\w-]*\s*:\s*(?!unset|initial|revert|inherit|none)/],
  ['<ruby> 標籤', /<ruby[\s>]/],
  ['hanging-punctuation', /hanging-punctuation/],
  ['logical 屬性', /(margin|padding)-(inline|block)/],
]) console.log(`  ${label}: ${rx.test(label.includes('<') ? HTML : T) ? '有' : '無'}`);
