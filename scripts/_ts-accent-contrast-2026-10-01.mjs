#!/usr/bin/env node
/* 算 #FF3487 底色上，白字 vs 深墨字的對比，決定深色主題強調按鈕該用哪個 */
const lum = ([r, g, b]) => {
  const f = v => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); };
  return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b);
};
const hex = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
const ratio = (a, b) => { const l1 = lum(hex(a)), l2 = lum(hex(b));
  return +(((Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05))).toFixed(2); };

const bgs = { '#FF3487': 'dark --ts-action (brand-pink-light)', '#A70043': 'light --ts-action', '#E50073': 'brand-pink' };
const fgs = ['#FFFFFF', '#0F242C', '#2C4149'];
for (const [bg, label] of Object.entries(bgs)) {
  console.log(`\n${bg}  (${label})`);
  for (const fg of fgs) console.log(`   fg ${fg} → ${ratio(fg, bg)}`);
}
