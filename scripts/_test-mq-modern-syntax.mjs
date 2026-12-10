// 驗證 analyzeMediaQueries 的現代語法支援（2026-09-19）
// 🔴 兩個方向都要測：該抓到的要抓到、不該抓的不能亂生。
import { readFileSync } from 'node:fs';

const src = readFileSync(new URL('./probe-responsive.mjs', import.meta.url), 'utf8');
// 把函式單獨抽出來跑（probe-responsive.mjs 沒有 export）
const start = src.indexOf('function analyzeMediaQueries');
const end = src.indexOf('/* ---------- 2.', start);
const fnSrc = src.slice(start, end);
const analyze = new Function(`${fnSrc}; return analyzeMediaQueries;`)();

let pass = 0, fail = 0;
const t = (name, got, want) => {
  const ok = JSON.stringify(got) === JSON.stringify(want);
  console.log(`${ok ? '✓' : '✗'} ${name}` + (ok ? '' : `\n    got  ${JSON.stringify(got)}\n    want ${JSON.stringify(want)}`));
  ok ? pass++ : fail++;
};
const bps = css => analyze(css).map(s => `${s.type}-${s.px}${s.container ? '-c' : ''}`).sort();

// ① 舊式語法（回歸：不可因為新增支援而壞掉）
t('舊式 min-width px', bps('@media (min-width: 768px){.a{color:red}}'), ['min-768']);
t('舊式 max-width rem', bps('@media (max-width: 30rem){.a{color:red}}'), ['max-480']);

// ② range 語法（修好之前完全抓不到）
t('range width <', bps('@media (width < 30rem){.a{color:red}}'), ['max-480']);
t('range width >=', bps('@media (width >= 48em){.a{color:red}}'), ['min-768']);
t('range 反向 30rem <= width', bps('@media (30rem <= width){.a{color:red}}'), ['min-480']);

// ③ 容器查詢（修好之前整段沒被掃）
t('@container width <=', bps('@container (width <= 50rem){.a{color:red}}'), ['max-800-c']);
t('@container 具名', bps('@container purchase-layout (width > 50rem){.a{c:1}}'), ['min-800-c']);
t('@container inline-size', bps('@container (inline-size <= 48rem){.a{c:1}}'), ['max-768-c']);
t('容器與視窗同值要分開計', bps(
  '@media (max-width: 800px){.a{c:1}}@container (width <= 50rem){.b{c:1}}'),
  ['max-800', 'max-800-c']);

// ④ 🔴 negative control：不該抓的不能抓
t('prefers-reduced-motion 不產生斷點', bps('@media (prefers-reduced-motion: reduce){.a{c:1}}'), []);
t('hover 不產生斷點', bps('@media (hover: hover){.a{c:1}}'), []);
t('height 查詢不算寬度斷點', bps('@media (min-height: 600px){.a{c:1}}'), []);
t('@supports 不被誤掃', bps('@supports (display:grid){.a{c:1}}'), []);
t('@layer 不被誤掃', bps('@layer base{.a{c:1}}'), []);
t('空 CSS', bps(''), []);

// ⑤ 真實檔案：webawesome 必須不再是「零斷點」
try {
  const real = readFileSync(new URL('../captures/webawesome/styles.css', import.meta.url), 'utf8');
  const got = analyze(real);
  const win = got.filter(s => !s.container).length;
  const con = got.filter(s => s.container).length;
  console.log(`\n真實檔 webawesome：視窗斷點 ${win} 組、容器斷點 ${con} 組`);
  t('webawesome 不再是零斷點', got.length > 0, true);
  t('webawesome 有容器斷點', con > 0, true);
} catch (e) {
  console.log('（跳過真實檔測試：' + e.message + '）');
}

console.log(`\n${pass} 通過 / ${fail} 失敗`);
process.exit(fail ? 1 : 0);
