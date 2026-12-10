#!/usr/bin/env node
/* _dh-negctl-2026-12-08.mjs — dash-hang 負向控制（由 _al-negctl 改）
 * 每個植入：把 bundles/dash-hang 複製到 scratch、做字串替換（替換字串沒打到就印出來並算失敗 —— G-230⑧）、
 * 跑 _dh-claims 指定那份副本，比對「預期紅」與「實際紅」。
 * 判準（G-233②）：預期紅 ⊆ 實際紅，而且「實際紅比預期多」的每一條都要在 extraOk 裡寫出理由，否則算植入打壞別的東西。
 * repo 受測檔 md5 前後必須相同。植入用「另起一處替換」，不在既有規則中間 } … { 切開（G-233 動作 2）。
 */
import { execFileSync } from 'node:child_process';
import { cpSync, readFileSync, writeFileSync, rmSync, mkdtempSync, readdirSync, statSync } from 'node:fs';
import { createHash } from 'node:crypto';
import path from 'node:path';
import os from 'node:os';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SRC = path.join(ROOT, 'bundles/dash-hang');
const walk = d => readdirSync(d).flatMap(f => { const p = path.join(d, f); return statSync(p).isDirectory() ? walk(p) : [p]; });
const md5All = () => createHash('md5').update(walk(SRC).filter(f => !f.includes('/assets/')).sort().map(f => f + readFileSync(f, 'utf8')).join('')).digest('hex');
const before = md5All();
const ONLY = process.argv[2];
const T4 = id => ['1280/light', '1280/dark', '390/light', '390/dark'].map(t => `${id}-${t}`);

const PLANTS = [
  { name: 'font-swap', why: '換字型沒重量 --dh-hang（記號寬度跟著字型變，左邊距沒變）', file: 'tokens/fonts.css',
    reps: [['  --dh-font: "iA Writer Quattro", system-ui, sans-serif;', '  --dh-font: Georgia, serif;']],
    expect: [...T4('H1'), ...T4('H3')], extraOk: { F1: 'F1 在 forced-colors 下量同一個 H1（記號 vs 對照）—— 同一個機制' } },
  { name: 'orig-margin', why: '原站的寫法：左邊距手打 1.1em，不讀記號寬度', file: 'tokens/marker.css',
    reps: [['  margin-inline-start: var(--dh-hang);', '  margin-inline-start: 1.1em;']],
    expect: T4('H1'), extraOk: { F1: 'F1 在 forced-colors 下量同一個 H1' } },
  { name: 'comp-margin', why: '元件自己寫 ul 的左邊距（被 layer 壓住，畫面不變）', file: 'components/site.css',
    reps: [['  .dh-prose p { margin: 0 0 1em; }', '  .dh-prose p { margin: 0 0 1em; }\n  .dh-prose ul { margin-left: 2em; }']],
    expect: ['A2'], extraOk: {} },
  { name: 'comp-margin-unlayered', why: '元件把左邊距寫在 layer 外（權重 0,1,1 跟記號規則 0,2,1 比 —— 記號規則的 :not([data-list]) 讓它權重更高）', file: 'components/site.css',
    reps: [['@layer dh-components {', '.dh-prose ul { margin-left: 2em; }\n@layer dh-components {']],
    expect: ['A2'], extraOk: {} },
  { name: 'plain-none', why: '不畫記號的清單用 list-style: none（Safari 會丟清單語意）', file: 'tokens/marker.css',
    reps: [['[data-list="plain"] {\n  list-style-type: "";', '[data-list="plain"] {\n  list-style-type: none;']],
    expect: T4('S3'), extraOk: {} },
  { name: 'no-role', why: '卡片清單拿掉 role="list"', file: 'examples/ui-kit.html',
    reps: [['<h3 class="dh-card__title" id="c2">Structure</h3>\n        <ul data-list="plain" role="list">', '<h3 class="dh-card__title" id="c2">Structure</h3>\n        <ul data-list="plain">']],
    expect: T4('S3'), extraOk: {} },
  { name: 'plain-loses', why: '正文規則拿掉 :not([data-list]) ⇒ 正文裡的卡片清單被畫回破折號', file: 'tokens/marker.css',
    reps: [['.dh-prose ul:not([data-list]) {', '.dh-prose ul {']],
    expect: T4('S3'), extraOk: {} },
  { name: 'js-margin', why: 'JS 逐一設 li 的左邊距', file: 'components/components.bundle.js',
    reps: [["  for (const btn of document.querySelectorAll('[data-guide-toggle]')) {", "  document.querySelectorAll('.dh-prose li').forEach(li => { li.style.marginInlineStart = '0'; });\n  for (const btn of document.querySelectorAll('[data-guide-toggle]')) {"]],
    expect: ['A3'], extraOk: {} },
  { name: 'marker-grey', why: '記號色寫死成灰（不跟字色、深色主題不換）', file: 'tokens/marker.css',
    reps: [['  --dh-marker-ink: currentColor;', '  --dh-marker-ink: #888888;']],
    expect: T4('S2'), extraOk: {} },
  { name: 'note-marker', why: '註腳改用 ::marker decimal（拿不到固定寬＋浮動）', file: 'tokens/marker.css',
    reps: [['.dh-notes ol {\n  list-style-type: "";', '.dh-notes ol {\n  list-style-type: decimal;'], ['  content: counter(dh-note);', '  content: none;']],
    expect: T4('S4'), extraOk: {} },   // 第一版預期也寫了 A1 —— 植入改的正是唯一允許的檔 marker.css，A1 量不到它（預期寫錯，不是主張的洞）
  { name: 'ol-no-hang', why: 'ol 的左邊距歸零（數字整個伸出段落左緣）', file: 'tokens/marker.css',
    reps: [['  --dh-hang-ol: 1.65em;', '  --dh-hang-ol: 0em;']],
    expect: T4('H3'), extraOk: { 'H4-390/light': '390 寬左側留白 23.4px < 「10. 」寬 2.25em（約 42px）⇒「10.」左緣出畫面，H4 的「左緣 > 0」紅是同一件事', 'H4-390/dark': '同上' } },
  { name: 'control-card-pad', why: '對照組：改卡片內距（跟記號無關）⇒ 應該全綠', file: 'components/site.css',
    reps: [['    padding: 1.5rem; border-radius: 12px;', '    padding: 1.6rem; border-radius: 12px;']],
    expect: [], extraOk: {} },
];

let pass = 0; const sel = ONLY ? PLANTS.filter(p => p.name === ONLY) : PLANTS;
for (const p of sel) {
  const dir = mkdtempSync(path.join(process.env.TMPDIR || os.tmpdir(), '_dhneg-'));
  const dst = path.join(dir, 'dash-hang');
  cpSync(SRC, dst, { recursive: true });
  const missed = [];
  const fp = path.join(dst, p.file); let s = readFileSync(fp, 'utf8');
  for (const [a, b] of p.reps) { if (!s.includes(a)) missed.push(p.file + ': ' + a.slice(0, 60)); s = s.replace(a, b); }
  writeFileSync(fp, s);
  if (missed.length) { console.log(`✗ ${p.name}  植入沒打到：${missed.join(' ｜ ')}`); rmSync(dir, { recursive: true, force: true }); continue; }
  let out = '';
  try { out = execFileSync('node', [path.join(ROOT, 'scripts/_dh-claims-2026-12-08.mjs'), dst], { encoding: 'utf8', timeout: 300000 }); }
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
