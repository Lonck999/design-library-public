#!/usr/bin/env node
/* _rc-negctl-2026-12-04.mjs — rim-cut 負向控制：每個植入在 scratch 副本上改一處，主張腳本必須紅「預期的那幾條」
 * 植入只動 scratch 副本；開始與結束各算一次 repo 受測檔 md5，必須相同。
 * 植入字串只用 token／宣告本身，不帶排版空白（G-231 動作 3）；「植入沒打到」一律印出並算失敗（G-230 動作 5）。
 */
import { execFileSync } from 'node:child_process';
import { cpSync, mkdtempSync, readFileSync, writeFileSync, rmSync, readdirSync, statSync } from 'node:fs';
import { createHash } from 'node:crypto';
import path from 'node:path';
const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const SRC = path.join(ROOT, 'bundles/rim-cut');
const SCR = process.env.TMPDIR || '/tmp';
const walk = d => readdirSync(d).flatMap(f => { const p = path.join(d, f); return statSync(p).isDirectory() ? walk(p) : [p]; });
const md5 = () => createHash('md5').update(walk(SRC).filter(f => !/\.(png|woff2)$/.test(f)).sort().map(f => readFileSync(f)).join('\0')).digest('hex');
const before = md5();
const P = [
  ['no-exclude',        'tokens/rim.css', 'content-box exclude,', 'content-box,', ['R2b', 'R3c']],
  ['no-radius-inherit', 'tokens/rim.css', 'border-radius: inherit;', '', ['R2b', 'R3d']],
  ['root-alpha',        'tokens/rim.css', '--rc-rim-on: 1;', '--rc-rim-on: 1; --rc-rim-alpha: var(--rc-rim-on);', ['R4f']],
  ['hardcode-pad',      'tokens/rim.css', 'padding: var(--rc-rim-w);', 'padding: 1px;', ['R5']],
  ['no-forced',         'tokens/rim.css', '.rc-rim::before { display: none; }', '', ['R6']],
  ['no-reduced',        'tokens/rim.css', '.rc-rim::before { transition: none; }', '', ['R7']],
  ['no-reveal-hover',   'tokens/rim.css', '.rc-rim--reveal:hover,', '', ['R4a']],
  ['js-class',          'components/components.bundle.js', "x.setAttribute('aria-selected', String(on));", "x.setAttribute('aria-selected', String(on)); x.classList.toggle('rc-rim', true);", ['R1c']],
  ['no-host-bw',        'components/site.css', '--rc-host-bw: var(--rc-rim-w);', '', ['R4b']],
  // 第一版植入「刪掉 --rc-host-bw: 1px」照綠：.rc-btn 的 border 也讀同一個 token ⇒ token 不見、框也跟著不見，環本來就在外緣（植入全綠的③：結構已經防住）。
  // 真正會出事的形狀是「框寬寫死、沒跟 token 綁」⇒ 植入改成框寫死 1px、--rc-host-bw 歸 0
  ['btn-bw-untied',     'components/site.css', 'padding: 7px 11px; border: var(--rc-host-bw) solid transparent;', 'padding: 7px 11px; border: 1px solid transparent; --rc-host-bw: 0px;', ['R2c', 'R3b']],
  ['component-mask',    'components/site.css', '.rc-card h3 {', '.rc-card { mask: none; }\n.rc-card h3 {', ['R1b']],
  ['second-ring',       'tokens/roles.css', '--rc-ink-rgb: 255, 255, 255;', '--rc-ink-rgb: 255, 255, 255; } .x { mask: linear-gradient(#000 0 0) content-box exclude, linear-gradient(#000 0 0); } :root {', ['R1a']],
  ['no-narrow-radius',  'components/site.css', '--rc-r-card: 20px;', '', ['R9']],
  ['chat-overflow',     'components/site.css', 'inline-size: 650px; max-inline-size: 100%;', 'inline-size: 650px;', ['R8']],
  ['fixture-drop-host', 'examples/ui-kit.html', 'class="rc-width rc-width--1 rc-rim rc-rim--edge"', 'class="rc-width rc-width--1"', []],
];
let ok = 0, bad = 0;
for (const [name, file, from, to, expect] of P) {
  const dir = mkdtempSync(path.join(SCR, '_rc-neg-')); const B = path.join(dir, 'rim-cut');
  cpSync(SRC, B, { recursive: true });
  const f = path.join(B, file); const s = readFileSync(f, 'utf8');
  if (!s.includes(from)) { console.log(`✗ ${name.padEnd(18)} 植入沒打到：${file} 找不到 ${JSON.stringify(from)}`); bad++; rmSync(dir, { recursive: true, force: true }); continue; }
  writeFileSync(f, s.replace(from, to));
  let out = ''; try { out = execFileSync('node', [path.join(ROOT, 'scripts/_rc-claims-2026-12-04.mjs'), B], { encoding: 'utf8', timeout: 150000 }); } catch (e) { out = (e.stdout || '') + (e.stderr || ''); }
  const m = out.match(/REDS=([^\n]*)/); const got = m ? m[1].trim() : 'NO-OUTPUT';
  const reds = got === 'none' ? [] : got.split(',');
  // fixture-drop-host：夾具少一個宿主 ⇒ 集合由夾具決定，主張應該照綠（對照組：證明主張不是「任何改動都紅」）
  const pass = expect.length ? expect.every(r => reds.includes(r)) && !reds.includes('CRASH') : reds.length === 0;
  console.log(`${pass ? '✓' : '✗'} ${name.padEnd(18)} 預期紅 ${expect.join(',') || '（無，對照組）'}；實際 REDS=${got}`);
  pass ? ok++ : bad++;
  rmSync(dir, { recursive: true, force: true });
}
const after = md5();
console.log(`\n負向控制 ${ok}/${P.length}；repo 受測檔 md5 ${before === after ? '前後相同' : '🔴 前後不同'} (${before.slice(0, 8)}…)`);
process.exit(bad || before !== after ? 1 : 0);
