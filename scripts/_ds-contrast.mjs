// Depth Stage 對比驗算（可重跑）—— 來源 captures/animista/computed.json
// 🔴 colors.css 註解裡的每個數字都由這支算出來，不可手寫。
// 🔴 底色角色（stage=白、surface=#DFDFDF）由 _ds-bg-probe.mjs 線上量定，
//    不是讀 computed.json 的 backgrounds 排序。
function lum(hex) {
  const c = [1, 3, 5].map(i => parseInt(hex.substr(i, 2), 16) / 255)
    .map(v => v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
  return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
}
const cr = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return +((x + 0.05) / (y + 0.05)).toFixed(2); };
const T = {
  stage: '#FFFFFF', surface: '#DFDFDF', surfaceAlt: '#EEEEEE', surfaceAlt2: '#EBEBEB',
  deep: '#3E3E3E', deep2: '#4B4B4B',
  ink: '#3E3E3E', inkMute: '#585858', inkFaint: '#7E7E7E', onDeep: '#FFFFFF',
  accent: '#FF6060', accentOn: '#FFFFFF', accentStrong: '#C62828', linkOnSurface: '#B71C1C',
};
const pairs = [
  ['正文 ink / stage(白)', T.ink, T.stage, 4.5],
  ['正文 ink / surface', T.ink, T.surface, 4.5],
  ['正文 ink / surfaceAlt', T.ink, T.surfaceAlt, 4.5],
  ['次要 inkMute / stage(白)', T.inkMute, T.stage, 4.5],
  ['次要 inkMute / surface', T.inkMute, T.surface, 4.5],
  ['微弱 inkFaint / stage(白)', T.inkFaint, T.stage, 4.5],
  ['微弱 inkFaint / surface', T.inkFaint, T.surface, 4.5],
  ['深面板 onDeep / deep', T.onDeep, T.deep, 4.5],
  ['深面板 onDeep / deep2', T.onDeep, T.deep2, 4.5],
  ['強調 白字 / accent', T.accentOn, T.accent, 4.5],
  ['強調 深字 / accent', T.ink, T.accent, 4.5],
  ['強調 白字 / accentStrong', T.accentOn, T.accentStrong, 4.5],
  ['連結 accentStrong / stage(白)', T.accentStrong, T.stage, 4.5],
  ['連結 accentStrong / surface', T.accentStrong, T.surface, 4.5],
  ['連結 linkOnSurface / surface', T.linkOnSurface, T.surface, 4.5],
  ['連結 linkOnSurface / stage(白)', T.linkOnSurface, T.stage, 4.5],
  ['accent 色塊 / stage（非文字 3:1）', T.accent, T.stage, 3],
];
let fail = 0;
for (const [n, a, b, need] of pairs) {
  const v = cr(a, b);
  const ok = v >= need;
  if (!ok) fail++;
  console.log(`${n.padEnd(36)} ${String(v).padStart(6)}  需 ${need}  ${ok ? '✓' : '✗'}`);
}
console.log(`\n未達標 ${fail} 項（已在 colors.css 逐條標明用途限制者不算缺陷）`);
