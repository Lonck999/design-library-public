#!/usr/bin/env node
/**
 * _nn_verify_selftest.mjs — 證明 _nn-motion-verify.mjs 真的會抓
 *
 * 🔴 修完偵測腳本不可只看它變綠 —— 那正是它壞掉時在做的事。
 *    本檔對每個案例做：植入 bug → 必須報錯 → 還原 → 必須靜默。
 *    **兩個方向都測。**
 *
 * ⚠ G-109 的附帶教訓：注入案例本身也要驗它真的製造出了它宣稱的情境。
 *    所以每個案例的 find 字串若在檔案裡找不到，會明確報
 *    「這個案例本身失效了」，而不是靜靜跳過變成假通過。
 *
 * 用法：node _nn_verify_selftest.mjs
 */
import { readFileSync, writeFileSync, copyFileSync, unlinkSync, existsSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import path from 'node:path';

const ROOT = path.resolve(import.meta.dirname, '..');
const MOTION = path.join(ROOT, 'bundles/neon-notebook/components/motion.css');
const ARTICLE = path.join(ROOT, 'bundles/neon-notebook/examples/article.html');
const VERIFY = path.join(ROOT, 'scripts/_nn-motion-verify.mjs');

/* 每個案例：改哪個檔、找什麼、換成什麼、預期哪幾項會掛 */
const CASES = [
  {
    id: '1',
    desc: '拿掉 timeline-scope —— 具名軸沒被提升，fixed 的進度條引用不到',
    file: MOTION,
    find: `.nn-page,
.nn-doc {
  timeline-scope: --nn-article;
}`,
    repl: `.nn-page,
.nn-doc {
  /* timeline-scope 被拿掉了 */
}`,
    expect: ['A2'],
    why: '具名軸預設只有宣告者的子孫看得到；進度條是 fixed、不是 .nn-progress-host 的子孫 → 引用不到 → 進度永遠不動，且不報錯',
    /* ⚠ 第一版的注入是「把具名軸換成 scroll()」，但實測 scroll() 在 fixed 元素上
       **是會動的**（root scroller 仍在祖先鏈上，量到 0.35/0.65 精準對應捲動比例）。
       那個注入根本沒製造出失敗 —— 案例本身是錯的，不是驗證器瞎了。 */
  },
  {
    id: '2',
    desc: '把全部 12 條 nth-child(n of .nn-anchor) 換回 nth-of-type(n)',
    file: MOTION,
    findAll: /:nth-child\((\d+) of \.nn-anchor\)/g,
    replAll: ':nth-of-type($1)',
    expect: ['B1', 'B2'],
    why: 'nth-of-type 按標籤名數，h3 會跟 h2 撞號 → 多個標題搶同一個軸 → 游標對應錯位',
    /* ⚠ 第一版只換 1 條（12 分之 1），剩下 11 條還是對的，
       畫面上看起來幾乎沒差 —— 注入太弱，抓不到不能怪驗證器。 */
  },
  {
    id: '3',
    desc: '把 opt-in 改成「reduce 時才播」—— 直接違反降級承諾',
    file: MOTION,
    find: `@media (prefers-reduced-motion: no-preference) {
  @supports (animation-timeline: view()) {
    .nn-reveal {`,
    repl: `@media (prefers-reduced-motion: reduce) {
  @supports (animation-timeline: view()) {
    .nn-reveal {`,
    expect: ['C1'],
    why: 'reduce 時 .nn-reveal 不該有任何動畫；這個注入讓它偏偏在 reduce 時才套用',
    /* ⚠ 第一版是把選擇器改名（.nn-reveal-DISABLED），
       但那只是讓規則不生效 —— reduce 下本來就該不生效，斷言仍然成立。
       要測「opt-in 有沒有壞」，就必須製造出「reduce 時animation真的在跑」。 */
  },
  {
    id: '4',
    desc: '讓 motion.css 影響版面（加一條會改變幾何的規則）—— 違反「選配」承諾',
    file: MOTION,
    find: '/* ==========================================================================\n   1. 進場揭露（view timeline）',
    repl: '.nn-article { padding-inline-start: 120px; }\n\n/* ==========================================================================\n   1. 進場揭露（view timeline）',
    expect: ['D2'],
    why: 'motion.css 只該加效果不該改結構；改了幾何，移除前後就會不一樣',
  },
  {
    id: '5',
    desc: '把 reduce 的保險層改成只保 opacity（G-109 那個真正危險的漏洞）',
    file: MOTION,
    find: `  .nn-toc__item::before { transform: scaleY(1); }`,
    repl: `  /* 故意拿掉 transform 重設 */`,
    expect: ['C5'],
    why: 'reduce 時游標若停在 scaleY(0)，它是「看不見的殘留」—— 只驗 opacity 抓不到',
  },
  {
    id: '6',
    desc: '在頁面加上 scroll 監聽 —— 破壞「純 CSS」的主張',
    file: ARTICLE,
    find: `<script src="../components/components.bundle.js"></script>`,
    repl: `<script>window.addEventListener('scroll', function(){});</script>
<script src="../components/components.bundle.js"></script>`,
    expect: ['B3'],
    why: '目錄追蹤宣稱零 JS；頁面若真的監聽了 scroll，這個主張就不成立',
  },
];

function runVerify() {
  try {
    const out = execFileSync('node', [VERIFY, '--json'], {
      encoding: 'utf8', timeout: 240000, cwd: ROOT,
    });
    return JSON.parse(out);
  } catch (e) {
    /* exit 1 = 有項目失敗，stdout 仍是 JSON */
    const out = (e.stdout || '').trim();
    if (out.startsWith('{')) return JSON.parse(out);
    throw new Error('驗證器沒有輸出可解析的 JSON：' + (e.message || '').slice(0, 300));
  }
}

const failedIds = r => r.results.filter(x => !x.ok).map(x => x.id);

console.log('『還原狀態』基準線 —— 驗證器現在應該全綠');
const base = runVerify();
const baseFailed = failedIds(base);
if (baseFailed.length) {
  console.log(`✗ 基準線就不是綠的（${baseFailed.join(', ')}）—— 先修好再跑自檢`);
  process.exit(2);
}
console.log(`✓ 基準線 ${base.total} 項全綠\n`);

let bad = 0;
for (const c of CASES) {
  const backup = c.file + '.selftest-backup';
  copyFileSync(c.file, backup);
  const src = readFileSync(c.file, 'utf8');

  /* 注入：兩種模式（單點替換 / 全域正則替換）。
     🔴 無論哪種，都要先確認它真的改到了東西 —— 否則「沒抓到」分不出
     是驗證器瞎了還是注入沒生效（G-109 附帶教訓）。 */
  let injectedSrc, changed;
  if (c.findAll) {
    const n = (src.match(c.findAll) || []).length;
    injectedSrc = src.replace(c.findAll, c.replAll);
    changed = n > 0;
    if (changed) console.log(`   （注入：替換了 ${n} 處）`);
  } else {
    changed = src.includes(c.find);
    injectedSrc = changed ? src.replace(c.find, c.repl) : src;
  }

  if (!changed) {
    console.log(`🔴 案例 ${c.id} 本身失效了：找不到要替換的字串`);
    console.log(`   ${c.desc}`);
    console.log(`   → 這不是「驗證器沒抓到」，是注入沒生效。修好這個案例。\n`);
    unlinkSync(backup);
    bad++;
    continue;
  }

  writeFileSync(c.file, injectedSrc);
  let injected;
  try {
    injected = runVerify();
  } finally {
    copyFileSync(backup, c.file);
    unlinkSync(backup);
  }

  const got = failedIds(injected);
  const caught = c.expect.filter(e => got.includes(e));
  const ok = caught.length > 0;

  console.log(`${ok ? '✓' : '🔴'} 案例 ${c.id}：${c.desc}`);
  console.log(`   為什麼該被抓到：${c.why}`);
  console.log(`   預期掛的項目：[${c.expect.join(', ')}]｜實際掛的：[${got.join(', ') || '無'}]`);
  if (!ok) {
    console.log(`   → 🔴 驗證器沒抓到這個 bug。它現在是瞎的。`);
    bad++;
  }
  console.log();
}

console.log('還原後複驗 —— 必須回到全綠（證明是注入造成的，不是我改壞了）');
const after = runVerify();
const afterFailed = failedIds(after);
if (afterFailed.length) {
  console.log(`🔴 還原後仍有失敗：${afterFailed.join(', ')} —— 檔案沒被正確還原`);
  bad++;
} else {
  console.log(`✓ 還原後 ${after.total} 項全綠`);
}

console.log('\n' + '='.repeat(60));
if (bad) {
  console.log(`✗ 自檢未通過：${bad} 個案例有問題`);
  process.exit(1);
}
console.log(`✓ 自檢通過：${CASES.length} 個案例 × 2 個方向，驗證器真的會抓`);
