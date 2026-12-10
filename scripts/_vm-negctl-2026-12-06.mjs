#!/usr/bin/env node
/* _vm-negctl-2026-12-06.mjs — void-mark 負向控制
 * 每個植入：把 bundles/void-mark 複製到 scratch、做字串替換（替換字串沒打到就印出來並算失敗 —— G-230⑧）、
 * 跑 _vm-claims 指定那份副本，比對「預期紅」與「實際紅」。
 * 判準（G-233②）：預期紅 ⊆ 實際紅，而且「實際紅比預期多」的每一條都要在 EXTRA_OK 裡寫出理由，否則算植入打壞別的東西。
 * repo 受測檔 md5 前後必須相同。
 */
import { execFileSync } from 'node:child_process';
import { cpSync, readFileSync, writeFileSync, rmSync, mkdtempSync, readdirSync, statSync } from 'node:fs';
import { createHash } from 'node:crypto';
import path from 'node:path';
import os from 'node:os';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SRC = path.join(ROOT, 'bundles/void-mark');
const walk = d => readdirSync(d).flatMap(f => { const p = path.join(d, f); return statSync(p).isDirectory() ? walk(p) : [p]; });
const md5All = () => createHash('md5').update(walk(SRC).filter(f => !f.includes('/assets/')).sort().map(f => f + readFileSync(f, 'utf8')).join('')).digest('hex');
const before = md5All();

const PLANTS = [
  { name: 'site-strike', why: '元件自己寫 line-through', file: 'components/site.css',
    reps: [['.vm-pill:hover { border-color', '.vm-pill { text-decoration: line-through; }\n.vm-pill:hover { border-color']],
    expect: ['V1', 'V2', 'V8'], extraOk: { V12: '可買的 pill 也畫線，頁上刪除線數從 14 變多' } },
  { name: 'root-ink', why: '作廢色在根上組好', file: 'tokens/void.css',
    reps: [['color: rgb(var(--vm-void-on, var(--vm-fg)) / var(--vm-void-alpha, var(--vm-void-superseded-alpha)));', 'color: var(--vm-void-ink);'],
           ['  --vm-void-line: max(1px, .075em);', '  --vm-void-line: max(1px, .075em);\n  --vm-void-ink: rgb(var(--vm-fg) / .6);']],
    expect: ['V3', 'V6'], extraOk: { V9: '深色方案裡作廢字變成深灰疊深底，對比崩' } },
  { name: 'unlayer', why: '元件不進 layer ⇒ 權重決定，已選取 pill 的字色蓋掉作廢色', file: 'styles.css',
    reps: [['@import url("components/site.css") layer(components);', '@import url("components/site.css");']],
    expect: ['V6'], extraOk: { V10: '同一個機制在 forced-colors 下：已選取規則（0,3,0）的 color 蓋掉 .vm-void--unavailable 的 GrayText —— 量到 4/6；夾具裡同時是「已選取＋售完」的正好 2 顆（Cappuccino、S），少的 2 個是它們為推論、沒逐一印' } },
  { name: 'no-accent-alpha', why: 'accent-2 方案不拉高售完透明度', file: 'tokens/void.css',
    reps: [['.vm-scheme-accent-2 {\n  --vm-void-unavailable-alpha: .85;\n}', '']],
    expect: ['V6', 'V9'], extraOk: {} },
  { name: 'no-inverse-alpha', why: 'inverse 方案不拉高售完透明度', file: 'tokens/void.css',
    reps: [['.vm-scheme-inverse {\n  --vm-void-unavailable-alpha: .7;\n}', '']],
    expect: ['V6', 'V9'], extraOk: {} },
  { name: 'fc-underline', why: 'forced-colors 選取改回原站的底線', file: 'components/site.css',
    reps: [['.vm-pill-input:checked + .vm-pill { border: 3px solid Highlight; padding: .8rem 1.8rem; }', '.vm-pill-input:checked + .vm-pill { text-decoration-line: underline; }']],
    expect: ['V10'], extraOk: {} },
  { name: 'no-vh', why: '一個售完 pill 拿掉看不見的文字', file: 'examples/ui-kit.html',
    reps: [['Clay<span class="vm-vh">Variant sold out or unavailable</span></label>', 'Clay</label>']],
    expect: ['V7'], extraOk: {} },
  { name: 'js-strikes', why: 'JS 依選取狀態加刪除線', file: 'components/components.bundle.js',
    reps: [['    const update = (announce) => {', '    const update = (announce) => {\n      for (const p of form.querySelectorAll(".vm-pill-input")) form.querySelector(\'label[for="\' + p.id + \'"]\').classList.toggle("vm-void", p.dataset.available === "false" || p.checked);']],
    expect: ['V4', 'V12'], extraOk: { V8: '已選取的可買 pill 被畫線' } },
  { name: 'thick-fixed', why: '線寬寫死 1px（不讀 token）', file: 'tokens/void.css',
    reps: [['text-decoration-thickness: var(--vm-void-line);', 'text-decoration-thickness: 1px;']],
    expect: ['V15', 'V5'], extraOk: {} },
  { name: 'no-scroll-pos', why: '捲動框拿掉 position: relative', file: 'components/site.css',
    reps: [['.vm-scroll { position: relative; overflow-x: auto; }', '.vm-scroll { overflow-x: auto; }']],
    expect: ['V13'], extraOk: {} },
  { name: 'control-badge-pad', why: '對照組：改徽章 padding（跟作廢無關）⇒ 應該全綠', file: 'components/site.css',
    reps: [['  padding: .5rem 1.3rem .6rem;', '  padding: .6rem 1.4rem .7rem;']],
    expect: [], extraOk: {} },
];

let pass = 0;
for (const p of PLANTS) {
  const dir = mkdtempSync(path.join(process.env.TMPDIR || os.tmpdir(), '_vmneg-'));
  const dst = path.join(dir, 'void-mark');
  cpSync(SRC, dst, { recursive: true });
  const fp = path.join(dst, p.file);
  let s = readFileSync(fp, 'utf8'); const missed = [];
  for (const [a, b] of p.reps) { if (!s.includes(a)) missed.push(a.slice(0, 60)); s = s.replace(a, b); }
  writeFileSync(fp, s);
  if (missed.length) { console.log(`✗ ${p.name}  植入沒打到：${missed.join(' ｜ ')}`); rmSync(dir, { recursive: true, force: true }); continue; }
  let out = '';
  try { out = execFileSync('node', [path.join(ROOT, 'scripts/_vm-claims-2026-12-06.mjs'), dst], { encoding: 'utf8', timeout: 240000 }); }
  catch (e) { out = (e.stdout || '') + (e.stderr || ''); }
  const m = out.match(/CLAIMS \d+\/\d+ REDS=([^\n]*)/);
  const reds = m ? (m[1] === '-' ? [] : m[1].split(',')) : ['NO-OUTPUT'];
  const missing = p.expect.filter(x => !reds.includes(x));
  const extra = reds.filter(x => !p.expect.includes(x));
  const unexplained = extra.filter(x => !(x in p.extraOk));
  const ok = missing.length === 0 && unexplained.length === 0 && !reds.includes('CRASH') && !reds.includes('NO-OUTPUT');
  if (ok) pass++;
  console.log(`${ok ? '✓' : '✗'} ${p.name}  ${p.why}｜預期 ${p.expect.join(',') || '（全綠）'}｜實際 ${reds.join(',') || '（全綠）'}${extra.length ? '｜多出 ' + extra.map(x => `${x}${p.extraOk[x] ? '（' + p.extraOk[x] + '）' : '（無理由）'}`).join(' ') : ''}${missing.length ? '｜🔴 沒紅 ' + missing.join(',') : ''}`);
  if (!ok) console.log(out.split('\n').filter(l => /^✗|CRASH/.test(l)).map(l => '      ' + l.slice(0, 260)).join('\n'));
  rmSync(dir, { recursive: true, force: true });
}
const after = md5All();
console.log(`\nNEGCTL ${pass}/${PLANTS.length}  repo md5 ${before === after ? '前後相同' : '🔴 前後不同'}（${before.slice(0, 8)}）`);
