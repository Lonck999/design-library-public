// 驗證 layer-ladder 的 components.bundle.js 真的能用
// 🔴 「檔案存在」不等於「能用」—— check-bundles 只看檔案在不在。
const path = require('path');
const LL = require(path.join(__dirname, '..', 'bundles', 'layer-ladder',
  'components', 'components.bundle.js'));

let pass = 0, fail = 0;
const t = (name, got, want) => {
  const ok = typeof want === 'function' ? want(got) : got === want;
  console.log(`${ok ? '✓' : '✗'} ${name}` + (ok ? '' : `\n    got  ${got}`));
  ok ? pass++ : fail++;
};
const has = (s) => (out) => String(out).includes(s);
const hasNot = (s) => (out) => !String(out).includes(s);

console.log('=== 基本輸出 ===');
t('Button 產出 button 標籤', LL.Button('送出'), has('<button'));
t('Button 帶 ll-btn class', LL.Button('送出'), has('class="ll-btn"'));
t('Button 內容有轉義', LL.Button('<script>'), has('&lt;script&gt;'));
t('Button href 改成 a 標籤', LL.Button({ text: 'x', href: '/a' }), has('<a'));

console.log('\n=== 🔴 核心約定：只產 class，不產 style ===');
const all = [
  LL.Button({ text: 'a', semantic: 'danger', intensity: 'loud' }),
  LL.Badge({ text: 'b', semantic: 'brand' }),
  LL.Card({ title: 'c', body: 'd', semantic: 'success' }),
  LL.Callout({ body: 'e', semantic: 'warning' }),
  LL.Field({ label: 'f', hint: 'g' }),
  LL.Table({ head: ['h'], rows: [['i']] }),
  LL.Stack('j'), LL.Cluster('k'), LL.Grid('l'), LL.Split('m'),
  LL.WithSidebar({ sidebar: 'n', main: 'o' }),
  LL.ScaleWrapper({ preset: 'compact', children: 'p' }),
  LL.Divider(),
].join('\n');
t('🔴 全部元件都沒有 style= 屬性', all, hasNot('style='));
t('🔴 也沒有行內顏色值（#）', all, hasNot('#'));

console.log('\n=== 🔴 語意與強度是兩個獨立 class ===');
const btn = LL.Button({ text: 'x', semantic: 'danger', intensity: 'loud' });
t('有 ll-danger', btn, has('ll-danger'));
t('有 ll-loud', btn, has('ll-loud'));
t('🔴 沒有組合名 ll-danger-loud', btn, hasNot('ll-danger-loud'));

console.log('\n=== neutral / normal 是預設，不輸出多餘 class ===');
t('neutral 不產生 ll-neutral',
  LL.Button({ text: 'x', semantic: 'neutral' }), hasNot('ll-neutral'));
t('normal 不產生 ll-normal',
  LL.Button({ text: 'x', intensity: 'normal' }), hasNot('ll-normal'));

console.log('\n=== 🔴 打錯字要警告，不可靜默 ===');
const warns = [];
const origWarn = console.warn;
console.warn = (m) => warns.push(String(m));
LL.Button({ text: 'x', semantic: 'dangr' });
LL.Button({ text: 'x', intensity: 'lowd' });
LL.ScaleWrapper({ preset: 'tight', children: 'x' });
console.warn = origWarn;
t('未知 semantic 有警告', warns.some(w => w.includes('dangr')), true);
t('未知 intensity 有警告', warns.some(w => w.includes('lowd')), true);
t('未知 preset 有警告', warns.some(w => w.includes('tight')), true);
t('共 3 筆警告', warns.length, 3);

console.log('\n=== 🔴 JS 不含任何顏色值（顏色全在 token 層）===');
const src = require('fs').readFileSync(path.join(__dirname, '..', 'bundles',
  'layer-ladder', 'components', 'components.bundle.js'), 'utf8');
const hex = src.match(/#[0-9a-fA-F]{3,6}\b/g) || [];
// &#39; 是 HTML 實體不是顏色，要排除
const realHex = hex.filter(h => !/^#39$/.test(h));
t('原始碼沒有 hex 色值', realHex.length, 0);
t('原始碼沒有 rgb(', /rgb\(/.test(src), false);
t('原始碼沒有 oklch(', /oklch\(/.test(src), false);

console.log('\n=== 元件 API 完整性 ===');
const expected = ['Button', 'Link', 'Badge', 'Card', 'Callout', 'Input',
  'Field', 'Label', 'Table', 'Stack', 'Cluster', 'Split', 'Grid', 'Shell',
  'Prose', 'Divider', 'ThemeToggle', 'ScaleWrapper', 'WithSidebar',
  'bindThemeToggle', 'play', 'Page', 'Main'];
const missing = expected.filter(k => typeof LL[k] !== 'function');
t('檔頭宣稱的元件都存在', missing.length ? missing.join(',') : 0, 0);
t('LAYERS 有八層', LL.LAYERS.length, 8);
t('LAYERS 順序正確', LL.LAYERS[0] + '→' + LL.LAYERS[7],
  'll.native→ll.theme-overrides');

console.log('\n=== 🔴 產出的 class 必須在 CSS 裡真的存在 ===');
const fs = require('fs');
const B = path.join(__dirname, '..', 'bundles', 'layer-ladder');
const css = ['tokens/colors.css', 'tokens/fonts.css', 'tokens/scale.css',
  'components/layout.css', 'components/components.css', 'components/motion.css']
  .map(f => fs.readFileSync(path.join(B, f), 'utf8')).join('\n');
// 🔴 只取 class="…" 裡的值 —— id 與隨機產生的 for 值不是 class，
// 不該要求 CSS 有定義（2026-09-19 第一版沒分，把 id 也算進來誤報）。
const markup = all + LL.ThemeToggle('x');
const used = [...new Set(
  [...markup.matchAll(/class="([^"]*)"/g)]
    .flatMap(m => m[1].split(/\s+/))
    .filter(c => /^ll-/.test(c))
)];
const undefinedCls = used.filter(c => !css.includes('.' + c));
t('沒有「JS 產出但 CSS 沒定義」的 class',
  undefinedCls.length ? undefinedCls.join(', ') : 0, 0);
console.log(`   ${used.length} 個 class 全部在 CSS 裡有定義`);

console.log('\n=== negative control：故意產一個 CSS 沒有的 class ===');
// 🔴 證明上面那條斷言真的會抓 —— 否則它可能只是永遠都綠
const fakeMarkup = '<div class="ll-btn ll-does-not-exist-xyz">x</div>';
const fakeUsed = [...new Set(
  [...fakeMarkup.matchAll(/class="([^"]*)"/g)]
    .flatMap(m => m[1].split(/\s+/)).filter(c => /^ll-/.test(c))
)];
const fakeUndef = fakeUsed.filter(c => !css.includes('.' + c));
t('🔴 假 class 會被抓到', fakeUndef.join(','), 'll-does-not-exist-xyz');

console.log(`\n${pass} 通過 / ${fail} 失敗`);
process.exit(fail ? 1 : 0);
