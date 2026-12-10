#!/usr/bin/env node
/**
 * _nn-contrast.mjs — neon-notebook 的對比實算（不要用眼睛估，也不要抄原站）
 *
 * 原站 draft 報「1 個按鈕文字對比低於 WCAG AA 4.5:1」。
 * G-3：每條 warning 都要處理掉或寫明為何忽略 —— 這支算出實際數字好做決定。
 *
 * ⚠ 一律用 WCAG 2.x relative luminance 公式，不要自己近似。
 */
const hex = h => {
  h = h.replace('#', '');
  if (h.length === 3) h = [...h].map(c => c + c).join('');
  return [0, 2, 4].map(i => parseInt(h.slice(i, i + 2), 16));
};
const lum = h => {
  const [r, g, b] = hex(h).map(v => {
    const s = v / 255;
    return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const ratio = (a, b) => {
  const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p);
  return (x + 0.05) / (y + 0.05);
};
const fmt = n => n.toFixed(2);
const mark = n => (n >= 4.5 ? '✅ AA' : n >= 3 ? '⚠ 僅大字/UI' : '🔴 不合格');

/* 原站實測值（captures/nerdy-dev/styles.css 的第一方 :root 定義） */
const SRC = {
  bgDark: '#030507',   // --gray-12 / surface-1 dark
  bgLight: '#F8F9FA',  // --gray-0
  surface2Dark: '#16191D',
  surface3Dark: '#212529',
  inkDark: '#F8F9FA',
  inkLight: '#030507',
  text2Dark: '#CED4DA', // --gray-4（深色模式的次級文字）
  text2Light: '#495057', // --gray-7
  linkDark: '#91A7FF',  // --indigo-3
  linkLight: '#4263EB', // --indigo-7
  neonPink: '#FF1493',
  neonCyan: '#00FFFF',
  neonYellow: '#FFE066', // --yellow-3
  neonGreen: '#82C91E',  // --lime-6
  neonPurpleOnDark: '#9461FD',
};

console.log('=== ① 原站配對實測（找出 draft 報的那一個）===');
const pairs = [
  ['深底 + 主文', SRC.inkDark, SRC.bgDark],
  ['深底 + 次文', SRC.text2Dark, SRC.bgDark],
  ['深底 + 連結', SRC.linkDark, SRC.bgDark],
  ['深底 + 霓虹青', SRC.neonCyan, SRC.bgDark],
  ['深底 + 霓虹黃', SRC.neonYellow, SRC.bgDark],
  ['深底 + 霓虹粉', SRC.neonPink, SRC.bgDark],
  ['深底 + 霓虹紫', SRC.neonPurpleOnDark, SRC.bgDark],
  ['深底 + 霓虹綠', SRC.neonGreen, SRC.bgDark],
  ['🔴 粉底 + 次文（like 按鈕原樣）', SRC.text2Dark, SRC.neonPink],
  ['淺底 + 主文', SRC.inkLight, SRC.bgLight],
  ['淺底 + 次文', SRC.text2Light, SRC.bgLight],
  ['淺底 + 連結', SRC.linkLight, SRC.bgLight],
  ['淺底 + 霓虹粉', SRC.neonPink, SRC.bgLight],
];
for (const [label, fg, bg] of pairs) {
  const r = ratio(fg, bg);
  console.log(`${label.padEnd(34)} ${fg} on ${bg}  ${fmt(r).padStart(6)}  ${mark(r)}`);
}

console.log('\n=== ② 修法候選：粉底上該用什麼字色 ===');
for (const fg of ['#CED4DA', '#FFFFFF', '#030507', '#0D0F12', '#16191D']) {
  const r = ratio(fg, SRC.neonPink);
  console.log(`  ${fg} on ${SRC.neonPink}  ${fmt(r).padStart(6)}  ${mark(r)}`);
}

console.log('\n=== ③ 本 bundle 實際採用的配對 ===');
const NN = {
  bgPage: '#030507', bgRaised: '#0D0F12', bgMute: '#16191D',
  ink: '#F8F9FA', inkBody: '#CED4DA', inkSubtle: '#868E96',
  link: '#91A7FF', pink: '#FF1493', cyan: '#00FFFF', yellow: '#FFE066',
  onPink: '#030507',
  /* 淺色模式 */
  lBgPage: '#F8F9FA', lBgRaised: '#FFFFFF', lBgMute: '#E9ECEF',
  lInk: '#030507', lInkBody: '#212529', lInkSubtle: '#495057',
  lLink: '#4263EB', lPink: '#B3006B', lAccentInk: '#5B3A00',
};
const used = [
  ['深｜頁底 + 主文', NN.ink, NN.bgPage],
  ['深｜頁底 + 內文', NN.inkBody, NN.bgPage],
  ['深｜頁底 + 弱文', NN.inkSubtle, NN.bgPage],
  ['深｜抬升面 + 內文', NN.inkBody, NN.bgRaised],
  ['深｜靜音面 + 內文', NN.inkBody, NN.bgMute],
  ['深｜頁底 + 連結', NN.link, NN.bgPage],
  ['深｜頁底 + 青（進度/焦點）', NN.cyan, NN.bgPage],
  ['深｜頁底 + 黃（目錄游標）', NN.yellow, NN.bgPage],
  ['深｜粉底 + 反白字', NN.onPink, NN.pink],
  ['淺｜頁底 + 主文', NN.lInk, NN.lBgPage],
  ['淺｜頁底 + 內文', NN.lInkBody, NN.lBgPage],
  ['淺｜頁底 + 弱文', NN.lInkSubtle, NN.lBgPage],
  /* 反例：這一組**預期不合格**，用來證明「深淺不能共用同一階」不是我編的。
     ⚠ 標 expectFail 的不計入 fail 數，但如果它哪天通過了，一樣要報。 */
  ['淺｜弱文若照搬深色 gray-6（反例，預期不合格）', '#868E96', NN.lBgPage, 'expectFail'],
  ['淺｜抬升面 + 內文', NN.lInkBody, NN.lBgRaised],
  ['淺｜頁底 + 連結', NN.lLink, NN.lBgPage],
  ['淺｜頁底 + 深粉（強調文字）', NN.lPink, NN.lBgPage],
  ['淺｜粉底 + 反白字', '#FFFFFF', NN.lPink],
];
let fail = 0, wrongDirection = 0;
for (const [label, fg, bg, expect] of used) {
  const r = ratio(fg, bg);
  const expectFail = expect === 'expectFail';
  if (expectFail) {
    /* 反例必須真的不合格；它若通過，代表我的論述前提垮了 —— 也要報。 */
    if (r >= 4.5) { wrongDirection++; console.log(`${label.padEnd(30)} ${fg} on ${bg}  ${fmt(r).padStart(6)}  🔴 反例竟然通過了`); }
    else console.log(`${label.padEnd(30)} ${fg} on ${bg}  ${fmt(r).padStart(6)}  ✓ 如預期不合格`);
    continue;
  }
  if (r < 4.5) fail++;
  console.log(`${label.padEnd(30)} ${fg} on ${bg}  ${fmt(r).padStart(6)}  ${mark(r)}`);
}

const bad = fail + wrongDirection;
console.log(`\n${bad === 0 ? '✓ 本 bundle 全部文字配對 ≥ 4.5:1，且反例如預期不合格' : `✗ ${fail} 組未達 AA、${wrongDirection} 個反例方向錯了`}`);
process.exit(bad === 0 ? 0 : 1);
