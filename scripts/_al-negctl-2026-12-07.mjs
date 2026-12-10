#!/usr/bin/env node
/* _al-negctl-2026-12-07.mjs — amend-line 負向控制（由 _vm-negctl 改）
 * 每個植入：把 bundles/amend-line 複製到 scratch、做字串替換（替換字串沒打到就印出來並算失敗 —— G-230⑧）、
 * 跑 _al-claims 指定那份副本，比對「預期紅」與「實際紅」。
 * 判準（G-233②）：預期紅 ⊆ 實際紅，而且「實際紅比預期多」的每一條都要在 extraOk 裡寫出理由，否則算植入打壞別的東西。
 * repo 受測檔 md5 前後必須相同。植入字串只用 token 本身，不帶排版（G-231③）。
 */
import { execFileSync } from 'node:child_process';
import { cpSync, readFileSync, writeFileSync, rmSync, mkdtempSync, readdirSync, statSync } from 'node:fs';
import { createHash } from 'node:crypto';
import path from 'node:path';
import os from 'node:os';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SRC = path.join(ROOT, 'bundles/amend-line');
const walk = d => readdirSync(d).flatMap(f => { const p = path.join(d, f); return statSync(p).isDirectory() ? walk(p) : [p]; });
const md5All = () => createHash('md5').update(walk(SRC).filter(f => !f.includes('/assets/')).sort().map(f => f + readFileSync(f, 'utf8')).join('')).digest('hex');
const before = md5All();
const ONLY = process.argv[2];

const PLANTS = [
  { name: 'comp-strike', why: '元件檔自己寫一條 del 記號（被 layer 壓住，畫面不變）', file: 'components/spec.css',
    reps: [['.al-amend__body > :first-child { margin-top: 0; }', '.al-amend__body > :first-child { margin-top: 0; }\ndel { text-decoration-line: line-through; color: #AA0000; }']],
    expect: ['A1', 'A2'], extraOk: {} },
  { name: 'sibling-status', why: '原站的病：狀態寫在標頭（內容的兄弟）上，不在包住內容的區塊上', file: 'examples/ui-kit.html',
    reps: [['<div class="al-amend" data-amend-status="candidate" data-fixture="amend-modify">\n      <div class="al-box al-amend__head">', '<div class="al-amend" data-fixture="amend-modify">\n      <div class="al-box al-amend__head" data-amend-status="candidate">']],
    expect: ['B1'], extraOk: {} },
  { name: 'css-status-on-head', why: 'CSS 把 candidate 狀態只發給標頭（兄弟），不發給區塊', file: 'tokens/amend.css',
    reps: [['[data-amend-status="candidate"] {', '[data-amend-status="candidate"] > .al-amend__head {']],
    expect: ['B3', 'B5', 'C1', 'F1'], extraOk: {} },
  { name: 'root-word', why: '念的字在 :root 組好（var() 在宣告處解析 ⇒ 狀態字永遠是空的）', file: 'tokens/amend.css',
    reps: [['del::before { content: " " var(--al-say-open) var(--al-status-word) "deletion start" var(--al-say-close) " "; }', 'del::before { content: var(--al-del-open-text); }'],
           ['  --al-say-close: "]";', '  --al-say-close: "]";\n  --al-del-open-text: " " "[" var(--al-status-word) "deletion start" "]" " ";']],
    expect: ['B5', 'C1', 'E1'], extraOk: {} },
  { name: 'no-plain', why: '單一檢視時留下的一邊不變回普通文字（原站 diff.js 的樣子）', file: 'tokens/amend.css',
    reps: [['[data-amend-view="current"] del,\n[data-amend-view="future"] ins {\n  color: inherit;\n  text-decoration-line: none;\n}', '']],
    expect: ['D1'], extraOk: {} },
  { name: 'js-hidden', why: 'JS 照原站 diff.js 逐一設 ins.hidden', file: 'components/components.bundle.js',
    reps: [["if (e.target && e.target.name && e.target.checked) amend.setAttribute('data-amend-view', e.target.value);", "if (e.target && e.target.name && e.target.checked) amend.setAttribute('data-amend-view', e.target.value);\n        amend.querySelectorAll('ins').forEach(function (x) { x.hidden = e.target.value === 'current'; });"]],
    expect: ['A3', 'D2'], extraOk: {} },
  { name: 'no-contain', why: '記號與捲動框都拿掉 position: relative ⇒ 表格裡的隱藏文字逃出捲動框', file: 'tokens/amend.css',
    reps: [['  position: relative;                  /* 隱藏文字', '  /* 隱藏文字']],
    file2: 'components/spec.css', reps2: [['.al-scroll { position: relative; overflow-x: auto; }', '.al-scroll { overflow-x: auto; }']],
    expect: ['R1'], extraOk: {} },
  { name: 'link-underline', why: '記號裡的連結保留自己的底線（跟 ins 的虛底線疊在同一處）', file: 'tokens/amend.css',
    reps: [[':is(del, ins) a[href] {\n  text-decoration-line: none;\n  border-bottom: 1px solid var(--al-link-underline, #707070);\n}', '']],
    expect: ['B8'], extraOk: {} },
  { name: 'fc-keep-red', why: '高對比模式下保留作者的紅綠（forced-color-adjust: none）', file: 'tokens/amend.css',
    reps: [['/* ── 高對比模式 ──', '@media (forced-colors: active) { del, ins { forced-color-adjust: none; } }\n/* ── 高對比模式 ──']],
    expect: ['P2'], extraOk: {} },
  { name: 'thick-fixed', why: '線寬寫死 1px（不讀 token）', file: 'tokens/amend.css',
    reps: [['text-decoration-thickness: var(--al-mark-line);', 'text-decoration-thickness: 1px;']],
    expect: ['E2'], extraOk: {} },
  { name: 'no-group-name', why: '§2 的檢視切換拿掉群組名稱（原站 34 組都沒有）', file: 'examples/ui-kit.html',
    reps: [['<fieldset class="al-views" aria-labelledby="cc-3-mk">', '<fieldset class="al-views">']],
    expect: ['C2'], extraOk: {} },
  { name: 'control-note-pad', why: '對照組：改 note 內距（跟記號無關）⇒ 應該全綠', file: 'components/spec.css',
    reps: [['background: var(--al-note-bg);    padding: .5em 2em;', 'background: var(--al-note-bg);    padding: .6em 2.2em;']],
    expect: [], extraOk: {} },
];

let pass = 0; const sel = ONLY ? PLANTS.filter(p => p.name === ONLY) : PLANTS;
for (const p of sel) {
  const dir = mkdtempSync(path.join(process.env.TMPDIR || os.tmpdir(), '_alneg-'));
  const dst = path.join(dir, 'amend-line');
  cpSync(SRC, dst, { recursive: true });
  const missed = [];
  for (const [file, reps] of [[p.file, p.reps], ...(p.file2 ? [[p.file2, p.reps2]] : [])]) {
    const fp = path.join(dst, file); let s = readFileSync(fp, 'utf8');
    for (const [a, b] of reps) { if (!s.includes(a)) missed.push(file + ': ' + a.slice(0, 60)); s = s.replace(a, b); }
    writeFileSync(fp, s);
  }
  if (missed.length) { console.log(`✗ ${p.name}  植入沒打到：${missed.join(' ｜ ')}`); rmSync(dir, { recursive: true, force: true }); continue; }
  let out = '';
  try { out = execFileSync('node', [path.join(ROOT, 'scripts/_al-claims-2026-12-07.mjs'), dst], { encoding: 'utf8', timeout: 240000 }); }
  catch (e) { out = (e.stdout || '') + (e.stderr || ''); }
  const m = out.match(/CLAIMS \d+\/\d+ REDS=([^\n]*)/);
  const reds = m ? (m[1] === '-' ? [] : m[1].split(',')) : ['NO-OUTPUT'];
  const missing = p.expect.filter(x => !reds.includes(x));
  const extra = reds.filter(x => !p.expect.includes(x));
  const unexplained = extra.filter(x => !(x in p.extraOk));
  const ok = missing.length === 0 && unexplained.length === 0 && !reds.includes('CRASH') && !reds.includes('NO-OUTPUT');
  if (ok) pass++;
  console.log(`${ok ? '✓' : '✗'} ${p.name}  ${p.why}｜預期 ${p.expect.join(',') || '（全綠）'}｜實際 ${reds.join(',') || '（全綠）'}${extra.length ? '｜多出 ' + extra.map(x => `${x}${p.extraOk[x] ? '（' + p.extraOk[x] + '）' : '（無理由）'}`).join(' ') : ''}${missing.length ? '｜🔴 沒紅 ' + missing.join(',') : ''}`);
  if (!ok || extra.length) console.log(out.split('\n').filter(l => /^✗|CRASH/.test(l)).map(l => '      ' + l.slice(0, 260)).join('\n'));
  rmSync(dir, { recursive: true, force: true });
}
const after = md5All();
console.log(`\nNEGCTL ${pass}/${sel.length}  repo md5 ${before === after ? '前後相同' : '🔴 前後不同'}（${before.slice(0, 8)}）`);
