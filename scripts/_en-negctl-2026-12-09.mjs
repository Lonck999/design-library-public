#!/usr/bin/env node
/* _en-negctl-2026-12-09.mjs — ebb-numeral 負向控制（由 _dh-negctl-2026-12-08 改）
 * 每個植入：把 bundles/ebb-numeral 複製到 scratch、做字串替換（沒打到就印出來並算失敗 —— G-230⑧）、
 * 跑 _en-claims 指定那份副本，比對「預期紅」與「實際紅」。
 * 判準（G-233②）：預期紅 ⊆ 實際紅，而且「實際紅比預期多」的每一條都要在 extraOk 裡寫出理由，否則算植入打壞別的東西。
 * repo 受測檔 md5 前後必須相同。
 * 🔴 G-236 動作 1：植入裡一定要有「原站真正的錯」（orig-alpha：透明度淡出、沒有地板；far-fails：原站的灰階層 50%）。
 */
import { execFileSync } from 'node:child_process';
import { cpSync, readFileSync, writeFileSync, rmSync, mkdtempSync, readdirSync, statSync } from 'node:fs';
import { createHash } from 'node:crypto';
import path from 'node:path';
import os from 'node:os';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SRC = path.join(ROOT, 'bundles/ebb-numeral');
const walk = d => readdirSync(d).flatMap(f => { const p = path.join(d, f); return statSync(p).isDirectory() ? walk(p) : [p]; });
const md5All = () => createHash('md5').update(walk(SRC).filter(f => !f.includes('/assets/')).sort().map(f => f + readFileSync(f, 'utf8')).join('')).digest('hex');
const before = md5All();
const ONLY = process.argv[2];
const T3 = id => ['1280/light', '1280/dark', '390/light'].map(t => `${id}-${t}`);
const FADE = '    color: color-mix(in oklab,\n      var(--en-marker-far) calc(min(var(--en-i) - 1, var(--en-fade-steps)) / var(--en-fade-steps) * 100%),\n      var(--en-marker-near));';

const PLANTS = [
  { name: 'orig-alpha', why: '原站的寫法：記號淡出用透明度（灰 50% × (1 − 序號 × .05)），沒有地板', file: 'tokens/marker.css',
    reps: [[FADE, '    color: hsl(var(--en-gray) 50% / calc(1 - var(--en-i) * .05));']],
    expect: [...T3('S1'), ...T3('S2'), ...T3('S4')], extraOk: {} },
  // 第一輪我預期「> 100% ⇒ 宣告失效、記號退回字色」⇒ S2／S3／S4／P1 紅；實際全綠：Chrome 在計算值時把 color-mix 的 calc() 百分比夾到 0～100%，
  // 第 12 項起照樣是地板色 ⇒ min() 在 Chrome 是冗餘（memory「植入全綠三種解釋」的③）。min() 保留當作意圖的明文，這一條改成「冗餘的紀錄」：預期全綠。
  { name: 'no-floor', why: '拿掉 min() 封頂（Chrome 把超過 100% 的 calc() 夾回 100% ⇒ 冗餘，預期全綠）', file: 'tokens/marker.css',
    reps: [['calc(min(var(--en-i) - 1, var(--en-fade-steps)) / var(--en-fade-steps) * 100%)', 'calc((var(--en-i) - 1) / var(--en-fade-steps) * 100%)']],
    expect: [], extraOk: {} },
  { name: 'far-fails', why: '地板改回原站的灰階層 50%（淺 4.18／深 4.07）', file: 'tokens/marker.css',
    reps: [['  --en-marker-far:  light-dark(hsl(var(--en-gray) 45%), hsl(var(--en-gray) 55%));', '  --en-marker-far:  light-dark(hsl(var(--en-gray) 50%), hsl(var(--en-gray) 50%));']],
    expect: [...T3('S1'), ...T3('S5')], extraOk: {} },
  { name: 'global-index', why: '原站的位置變數：對頁上每個元素宣告 :nth-child(N) { --index: N }', file: 'tokens/marker.css',
    reps: [['@property --en-i {', ':nth-child(1) { --en-i: 1; }\n:nth-child(2) { --en-i: 2; }\n@property --en-i {']],
    expect: ['A5'], extraOk: {} },
  { name: 'marker-in-comp', why: '元件自己寫 ::marker（被 layer 壓住，畫面不變）', file: 'components/site.css',
    reps: [['  .en-posts > li { margin-block: .15rem; }', '  .en-posts > li { margin-block: .15rem; }\n  .en-posts > li::marker { color: red; }']],
    expect: ['A1'], extraOk: {} },
  { name: 'js-style', why: 'JS 直接改清單的顏色', file: 'components/components.bundle.js',
    reps: [["    if (!list) continue;", "    if (!list) continue;\n    list.style.color = 'red';"]],
    expect: ['A3'], extraOk: {} },
  { name: 'no-tabular', why: '記號數字改回比例數字', file: 'tokens/marker.css',
    reps: [['  --en-marker-num: tabular-nums;', '  --en-marker-num: normal;']],
    expect: T3('S6'), extraOk: {} },
  { name: 'hang-zero', why: '窄視窗的編號欄寬歸零（編號整個伸出視窗左緣）', file: 'tokens/marker.css',
    reps: [['  --en-num-hang: 2.09em;', '  --en-num-hang: 0em;']],
    expect: ['H1-390/light'], extraOk: {} },   // 第一版預期也寫了 P0／P1：「233.」只伸出一部分，視窗內仍有墨水 ⇒ P 量不到它（預期寫錯，H1 才是量這件事的）
  { name: 'prose-styled', why: '正文清單也套安靜記號色（記號不再跟字）', file: 'tokens/marker.css',
    reps: [['  --en-marker-prose: currentColor;', '  --en-marker-prose: var(--en-marker-ink);']],
    expect: T3('S3'), extraOk: {} },
  { name: 'no-sibling', why: '模擬不支援 sibling-index()：淡出整段不生效（退回靜態安靜色）', file: 'tokens/marker.css',
    reps: [['@supports (order: sibling-index())', '@supports (order: no-such-fn())']],
    expect: [...T3('S2'), 'G1'], extraOk: { 'P1-1280/light': 'P1 也斷言「第 1 項比第 14 項深」—— 沒有淡出就同色，同一個機制', 'P1-1280/dark': '同上', 'P1-390/light': '同上' } },
  { name: 'notes-left', why: '註腳編號改靠左（多位數時內文不齊）', file: 'tokens/marker.css',
    reps: [['  justify-self: end;', '  justify-self: start;']],
    expect: T3('S5'), extraOk: {} },
  { name: 'control-li-gap', why: '對照組：改文章清單的項目間距（跟記號無關）⇒ 應該全綠', file: 'components/site.css',
    reps: [['  .en-posts > li { margin-block: .15rem; }', '  .en-posts > li { margin-block: .2rem; }']],
    expect: [], extraOk: {} },
];

let pass = 0; const sel = ONLY ? PLANTS.filter(p => p.name === ONLY) : PLANTS;
for (const p of sel) {
  const dir = mkdtempSync(path.join(process.env.TMPDIR || os.tmpdir(), '_enneg-'));
  const dst = path.join(dir, 'ebb-numeral');
  cpSync(SRC, dst, { recursive: true });
  const missed = [];
  const fp = path.join(dst, p.file); let s = readFileSync(fp, 'utf8');
  for (const [a, b] of p.reps) { if (!s.includes(a)) missed.push(p.file + ': ' + a.slice(0, 60)); s = s.replace(a, b); }
  writeFileSync(fp, s);
  if (missed.length) { console.log(`✗ ${p.name}  植入沒打到：${missed.join(' ｜ ')}`); rmSync(dir, { recursive: true, force: true }); continue; }
  let out = '';
  try { out = execFileSync('node', [path.join(ROOT, 'scripts/_en-claims-2026-12-09.mjs'), dst], { encoding: 'utf8', timeout: 300000 }); }
  catch (e) { out = (e.stdout || '') + (e.stderr || ''); }
  const m = out.match(/CLAIMS \d+\/\d+ REDS=([^\n]*)/);
  const reds = m ? (m[1] === '-' ? [] : m[1].split(',')) : ['NO-OUTPUT'];
  const missing = p.expect.filter(x => !reds.includes(x));
  const extra = reds.filter(x => !p.expect.includes(x));
  const unexplained = extra.filter(x => !(x in p.extraOk));
  const ok = missing.length === 0 && unexplained.length === 0 && !reds.includes('CRASH') && !reds.includes('NO-OUTPUT');
  if (ok) pass++;
  console.log(`${ok ? '✓' : '✗'} ${p.name}  （${p.why}）\n    預期紅 ${p.expect.join(',') || '-'}\n    實際紅 ${reds.join(',') || '-'}${missing.length ? `\n    🔴 沒紅：${missing.join(',')}` : ''}${unexplained.length ? `\n    🔴 多紅且沒理由：${unexplained.join(',')}` : ''}${extra.filter(x => x in p.extraOk).length ? `\n    多紅（有理由）：${extra.filter(x => x in p.extraOk).map(x => x + '＝' + p.extraOk[x]).join('；')}` : ''}`);
  rmSync(dir, { recursive: true, force: true });
}
const after = md5All();
console.log(`\nNEGCTL ${pass}/${sel.length}  repo md5 ${before === after ? '前後相同' : '🔴 被改了'}（${before.slice(0, 8)}）`);
