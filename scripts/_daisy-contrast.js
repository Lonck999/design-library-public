#!/usr/bin/env node
/* 實算 daisyUI 每顆按鈕的 WCAG 對比，找出不合格那顆並算出修正值。
   oklch → sRGB 轉換自己寫（不依賴外部套件），公式取自 CSS Color 4 規範。 */

function oklchToSrgb(L, C, hDeg) {
  const h = (hDeg || 0) * Math.PI / 180;
  const a = (C || 0) * Math.cos(h), b = (C || 0) * Math.sin(h);
  // Oklab -> LMS
  const l_ = L + 0.3963377774 * a + 0.2158037573 * b;
  const m_ = L - 0.1055613458 * a - 0.0638541728 * b;
  const s_ = L - 0.0894841775 * a - 1.2914855480 * b;
  const l = l_ ** 3, m = m_ ** 3, s = s_ ** 3;
  // LMS -> linear sRGB
  const lr =  4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s;
  const lg = -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s;
  const lb = -0.0041960863 * l - 0.7034186147 * m + 1.7076147010 * s;
  return [lr, lg, lb];
}
const lin2srgb = u => u <= 0.0031308 ? 12.92 * u : 1.055 * Math.pow(u, 1 / 2.4) - 0.055;
const clamp = x => Math.max(0, Math.min(1, x));
const toHex = ([lr, lg, lb]) =>
  '#' + [lr, lg, lb].map(u => Math.round(clamp(lin2srgb(u)) * 255).toString(16).padStart(2, '0')).join('').toUpperCase();
const relLum = ([lr, lg, lb]) => 0.2126 * clamp(lr) + 0.7152 * clamp(lg) + 0.0722 * clamp(lb);
const contrast = (c1, c2) => {
  const a = relLum(c1), b = relLum(c2);
  return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
};

// daisyUI light theme 第一方 token（直接抄自 captures/daisyui/styles.css 的 [data-theme="light"]）
const T = {
  'base-100':        [1.00, 0,     0],
  'base-200':        [0.98, 0,     0],
  'base-300':        [0.95, 0,     0],
  'base-content':    [0.21, 0.006, 285.885],
  'primary':         [0.45, 0.24,  277.023],
  'primary-content': [0.93, 0.034, 272.788],
  'secondary':       [0.65, 0.241, 354.308],
  'secondary-content':[0.94,0.028, 342.258],
  'accent':          [0.77, 0.152, 181.912],
  'accent-content':  [0.38, 0.063, 188.416],
  'neutral':         [0.14, 0.005, 285.823],
  'neutral-content': [0.92, 0.004, 286.32],
  'info':            [0.74, 0.16,  232.661],
  'info-content':    [0.29, 0.066, 243.157],
  'success':         [0.76, 0.177, 163.223],
  'success-content': [0.37, 0.077, 168.94],
  'warning':         [0.82, 0.189, 84.429],
  'warning-content': [0.41, 0.112, 45.904],
  'error':           [0.71, 0.194, 13.428],
  'error-content':   [0.27, 0.105, 12.094],
};
const rgb = {}, hex = {};
for (const [k, v] of Object.entries(T)) { rgb[k] = oklchToSrgb(...v); hex[k] = toHex(rgb[k]); }

console.log('=== light theme token → hex ===');
for (const k of Object.keys(T)) console.log(`  --color-${k.padEnd(19)} ${hex[k]}`);

console.log('\n=== 語意配對按鈕對比（fg = <role>-content on bg = <role>）===');
const roles = ['primary','secondary','accent','neutral','info','success','warning','error'];
const fails = [];
for (const r of roles) {
  const cr = contrast(rgb[`${r}-content`], rgb[r]);
  const ok = cr >= 4.5;
  if (!ok) fails.push(r);
  console.log(`  ${r.padEnd(10)} ${hex[`${r}-content`]} on ${hex[r]}  →  ${cr.toFixed(2)}  ${ok ? 'AA ✓' : '✗ 不合格'}`);
}
console.log('\n=== base 組合 ===');
for (const b of ['base-100','base-200','base-300']) {
  console.log(`  base-content on ${b.padEnd(9)} → ${contrast(rgb['base-content'], rgb[b]).toFixed(2)}`);
}

// 對不合格的角色，壓低 content 的 L 直到過 4.5
console.log('\n=== 修正建議（只降 content 的 L，色相彩度不動）===');
for (const r of fails) {
  const [, C, H] = T[`${r}-content`];
  for (let L = T[`${r}-content`][0]; L >= 0; L -= 0.005) {
    const cand = oklchToSrgb(L, C, H);
    const cr = contrast(cand, rgb[r]);
    if (cr >= 4.5) {
      console.log(`  ${r}-content: L ${T[`${r}-content`][0]} → ${L.toFixed(3)}  ${hex[`${r}-content`]} → ${toHex(cand)}  對比 ${cr.toFixed(2)}`);
      break;
    }
  }
}
