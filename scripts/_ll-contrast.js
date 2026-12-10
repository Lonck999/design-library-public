// Layer Ladder 對比實算（WCAG 2.x 相對亮度）
// 🔴 不是估的：hex → sRGB → 線性化 → 相對亮度 → 對比比值
// 用途：bundles/layer-ladder/tokens/colors.css 檔頭那張表的數字來源
const P = {
  gray:   { 95:'#f1f2f3',90:'#e4e5e9',80:'#c7c9d0',70:'#abaeb9',60:'#9194a2',50:'#717584',40:'#545868',30:'#424554',20:'#2f323f',10:'#1b1d26','05':'#101219', key:40 },
  orange: { 95:'#fff0e6',90:'#ffdfca',80:'#ffbb94',70:'#ff9266',60:'#f46a45',50:'#cd491c',40:'#9f3501',30:'#802700',20:'#601b00',10:'#3c0d00','05':'#280600', key:60 },
  green:  { 95:'#e3f9e3',90:'#c2f2c1',80:'#93da98',70:'#5dc36f',60:'#00ac49',50:'#00883c',40:'#036730',30:'#0a5027',20:'#0a3a1d',10:'#052310','05':'#031608', key:60 },
  yellow: { 95:'#fef3cd',90:'#ffe495',80:'#fac22b',70:'#ef9d00',60:'#da7e00',50:'#b45f04',40:'#8c4602',30:'#6f3601',20:'#532600',10:'#331600','05':'#220c00', key:80 },
  red:    { 95:'#fff0ef',90:'#ffdedc',80:'#ffb8b6',70:'#fd8f90',60:'#f3676c',50:'#dc3146',40:'#b30532',30:'#8a132c',20:'#631323',10:'#3e0913','05':'#2a040b', key:50 },
  blue:   { 95:'#e8f3ff',90:'#d1e8ff',80:'#9fceff',70:'#6eb3ff',60:'#3e96ff',50:'#0071ec',40:'#0053c0',30:'#003f9c',20:'#002d77',10:'#001a4e','05':'#000f35', key:50 },
};

const srgb = (hex) => {
  const h = hex.replace('#', '');
  return [0, 2, 4].map(i => parseInt(h.slice(i, i + 2), 16) / 255);
};
const lin = (v) => (v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4));
const lum = (hex) => {
  const [r, g, b] = srgb(hex).map(lin);
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const ratio = (a, b) => {
  const l1 = lum(a), l2 = lum(b);
  return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
};
const AA = 4.5, AA_LARGE = 3.0;

// 🔴 原站的機制：key >= 60 → 文字用 {hue}-10，否則用 white
const onColor = (hue) => (P[hue].key >= 60 ? P[hue][10] : '#ffffff');

console.log('=== 機制驗算：key 決定「疊在 key 階上的文字色」===');
console.log('（原站 base.css：gte-60 = 100% - clamp(0, 60 - key, 1)*100%）\n');
let bad = 0;
for (const hue of Object.keys(P)) {
  const keyHex = P[hue][P[hue].key];
  const on = onColor(hue);
  const r = ratio(on, keyHex);
  const gte = P[hue].key >= 60 ? '100%' : '0%';
  const ok = r >= AA;
  if (!ok) bad++;
  console.log(`${hue.padEnd(7)} key=${String(P[hue].key).padStart(2)} (${keyHex})  gte-60=${gte.padStart(4)}  ` +
    `on=${on}  對比 ${r.toFixed(2).padStart(5)}  ${ok ? '✓ AA' : (r >= AA_LARGE ? '△ 僅大字' : '✗ 不合格')}`);
}

console.log('\n=== bundle 實際會用到的組合（colors.css 檔頭那張表）===');
console.log('🔴 預設是深色（與原站 <html class="wa-dark"> 一致），');
console.log('   .ll-light 是覆蓋版 —— 兩套都要驗。\n');
const cases = [
  // ---- 深色（預設）----
  ['[深] 正文',                 P.gray[95],    P.gray['05']],
  ['[深] 次要文字',             P.gray[60],    P.gray['05']],
  ['[深] 連結',                 P.orange[70],  P.gray['05']],
  ['[深] 卡片上的正文',         P.gray[95],    P.gray[20]],
  // 🔴 2026-09-19 audit-render 抓到的漏洞：卡片正文用的是 text-quiet，
  // 而卡片底色是 surface-raised（gray-20）不是頁面底（gray-05）。
  // 原本只驗了「on 頁面底」，把這格漏掉 → 實際 4.22 未達 AA。
  // 判準補強：**每個文字 token 都要對「它真的會被畫在上面的所有表面」驗一次。**
  ['[深] 卡片上的次要文字',     P.gray[70],    P.gray[20]],
  ['[深] 次要文字 on sunken',   P.gray[60],    '#0a0b10'],
  ['[深] brand loud 上的文字',  P.orange['05'], P.orange[60]],
  ['[深] neutral loud 上的文字', P.gray['05'],  P.gray[60]],
  ['[深] danger loud 上的文字', '#ffffff',     P.red[50]],
  ['[深] success loud 上的文字', P.green['05'], P.green[60]],
  ['[深] warning loud 上的文字', P.yellow[10],  P.yellow[80]],
  // ---- 淺色（.ll-light）----
  ['[淺] 正文',                 P.gray[10],    '#ffffff'],
  ['[淺] 次要文字',             P.gray[40],    '#ffffff'],
  ['[淺] 卡片上的次要文字',     P.gray[40],    '#ffffff'],
  ['[淺] 次要文字 on sunken',   P.gray[40],    P.gray[95]],
  ['[淺] 連結',                 P.orange[50],  '#ffffff'],
  ['[淺] brand loud 上的文字',  '#ffffff',     P.orange[50]],
  ['[淺] brand normal 上的文字', P.orange[10], P.orange[90]],
  ['[淺] danger loud 上的文字', '#ffffff',     P.red[50]],
  ['[淺] success loud 上的文字', '#ffffff',    P.green[50]],
  ['[淺] warning loud 上的文字', P.yellow[10], P.yellow[80]],
  // ---- 原站那顆繞過機制的徽章 ----
  ['🔴 原站 Pro 徽章（不照抄）', '#ffffff', P.orange[60]],
];
let fails = [];
for (const [name, fg, bgc] of cases) {
  const r = ratio(fg, bgc);
  const ok = r >= AA;
  if (!ok) fails.push(name);
  console.log(`${name.padEnd(28)} ${fg} on ${bgc}  ${r.toFixed(2).padStart(5)}  ` +
    `${ok ? '✓ AA' : (r >= AA_LARGE ? '△ 僅大字' : '✗ 不合格')}`);
}

console.log('\n=== 結論 ===');
console.log(`機制驗算：${Object.keys(P).length} 個色系，${bad} 個不合格`);
console.log(`bundle 組合：${cases.length} 組，${fails.length} 組未達 AA`);
if (fails.length) console.log('  未達 AA：' + fails.join('、'));
console.log('\n🔴 唯一刻意不照抄原站的地方：warning loud。');
console.log('   原站機制算出 yellow-10（深棕）是對的，但首頁 Pro 徽章');
console.log('   自己用了 white on orange-60，繞過機制且對比不足。');
console.log('   本 bundle 一律走機制。');
