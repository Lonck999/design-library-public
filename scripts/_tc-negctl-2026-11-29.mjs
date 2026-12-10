#!/usr/bin/env node
/* _tc-negctl-2026-11-29.mjs — tally-column 負向控制：每個植入改 scratch 副本的一處，跑 _tc-claims 對副本，預期的主張必須紅
 *
 * 🔴 植入只在 $TMPDIR 的副本上（cpSync 後改副本），repo 受測檔跑前跑後 md5 相同（最後一段自己比）。
 * 🔴 每個植入先檢查「恰好命中一次」與「副本 ≠ 原檔」；出現 RUN 或沒有 REDS= 行 ＝ 主張腳本崩了 ⇒ 該植入算失敗。
 * 🔴 主張腳本找元素用 data-n／data-frame 與 .tc-links／.tc-story（植入清單裡沒有任何一項改這幾個字串 —— 寫完 grep 過）。
 */
import { spawnSync } from 'node:child_process';
import { cpSync, readFileSync, writeFileSync, rmSync, mkdtempSync, readdirSync, statSync } from 'node:fs';
import { createHash } from 'node:crypto';
import path from 'node:path';
import os from 'node:os';

const SRC = path.resolve('bundles/tally-column');
const md5dir = d => { const h = createHash('md5'); const walk = p => { for (const f of readdirSync(p).sort()) { const q = path.join(p, f); if (statSync(q).isDirectory()) walk(q); else if (!q.includes('/assets/')) h.update(q + readFileSync(q)); } }; walk(d); return h.digest('hex'); };
const before = md5dir(SRC);

const P = [
  ['parity-mid', 'tokens/count.css', '.tc-links > .tc-story:last-child:nth-child(2n) {', '.tc-links > .tc-story:last-child:nth-child(2n + 99) {', ['C3@mid/2', 'C3@mid/4']],
  ['parity-3n', 'tokens/count.css', '.tc-links > .tc-story:last-child:nth-child(3n) {', '.tc-links > .tc-story:last-child:nth-child(3n + 99) {', ['C3@wide/3', 'C3@wide/6']],
  ['parity-3n4', 'tokens/count.css', '.tc-links:has(> .tc-story:last-child:nth-child(3n + 4)) > .tc-story:nth-last-child(-n + 2) {', '.tc-links:has(> .tc-story:last-child:nth-child(3n + 99)) > .tc-story:nth-last-child(-n + 2) {', ['C3@wide/4', 'C3@wide/7']],
  ['atleast3-to-4', 'tokens/count.css', '.tc-links:has(> :nth-child(3)) {', '.tc-links:has(> :nth-child(4)) {', ['C2@wide/3']],
  ['horiz-off', 'tokens/count.css', '  --tc-iareas-w: "m m t t t t";', '  --tc-iareas-w: "m" "t";', ['C4@wide/3']],
  ['pair-stacked', 'tokens/count.css', '  --tc-iareas-w: "m t t";\n  --tc-icols-w: subgrid;\n', '', ['C10@wide/4', 'C10@wide/7']],
  ['no-subgrid', 'tokens/count.css', '  --tc-iareas-w: "m m t t t t";\n  --tc-icols-w: subgrid;', '  --tc-iareas-w: "m t";\n  --tc-icols-w: minmax(0, 1fr) minmax(0, 2fr);', ['C10@wide/3', 'C10@wide/6']],
  ['only-center', 'tokens/count.css', '--tc-lead-self-m: center;          --tc-lead-self-w: center;', '--tc-lead-self-m: start;           --tc-lead-self-w: start;', ['C5@mid/1', 'C5@wide/1']],
  ['lead-not-contents', 'tokens/count.css', '  --tc-story-display: contents;', '  --tc-story-display: grid;', ['C1@wide/3', 'C1@wide/7']],
  ['noncustom', 'tokens/count.css', '  --tc-cols-m: minmax(0, 1fr) minmax(0, 1fr);\n  --tc-lead-self-m: start;', '  --tc-cols-m: minmax(0, 1fr) minmax(0, 1fr); row-gap: 1rem;\n  --tc-lead-self-m: start;', ['S2 帶結構偽類的規則只寫自訂屬性']],
  ['struct-in-layout', 'components/layout.css', '.tc-story__headline a:hover {', '.tc-links > .tc-story:first-child .tc-story__headline { --x: 0; }\n.tc-story__headline a:hover {', ['S1 結構偽類只在 count.css']],
  ['struct-in-cond', 'tokens/count.css', '@container tc (width >= 30rem) {\n', '@container tc (width >= 30rem) {\n  .tc-links > .tc-story:last-child { --tc-x: 0; }\n', ['S3a 條件規則裡沒有結構偽類']],
  ['threshold', 'tokens/count.css', '@container tc (width > 43.75rem) {', '@container tc (width > 44rem) {', ['S3b count.css 只有兩條 @container、門檻 30rem／43.75rem']],
  ['textcol', 'components/layout.css', '.tc-links { --tc-text-col: 20.375rem; }', '.tc-links { --tc-text-col: 21rem; }', ['C8@mid/1']],
  ['jscount', 'components/components.bundle.js', `return '<div class="tc-standard"><ul class="tc-links">'`, `return '<div class="tc-standard"><ul class="tc-links tc-links--n' + stories.length + '">'`, ['S4 JS 不數、不選版型']],
  ['jsguard', 'components/components.bundle.js', 'var FORBIDDEN = ["layout", "variant", "count",', 'var FORBIDDEN = ["layout", "variant",', ['S4 JS 不數、不選版型']],
  ['contrast', 'tokens/colors.css', '--tc-muted: #6E6E6E;', '--tc-muted: #A0A0A0;', ['S5 對比 ≥ 4.5']],
  ['motion', 'components/layout.css', '@media (prefers-reduced-motion: reduce) {', '@media (prefers-reduced-motion: no-preference-x) {', ['S6 reduced-motion']],
];

let pass = 0; const rows = [];
for (const [name, file, oldS, newS, expect] of P) {
  const tmp = mkdtempSync(path.join(process.env.TMPDIR || os.tmpdir(), '_tmp-tcneg-'));
  const copy = path.join(tmp, 'tally-column'); cpSync(SRC, copy, { recursive: true });
  const f = path.join(copy, file); const orig = readFileSync(f, 'utf8');
  const hits = orig.split(oldS).length - 1;
  if (hits !== 1) { rows.push(`✗ ${name}：植入字串命中 ${hits} 次（要 1）`); rmSync(tmp, { recursive: true, force: true }); continue; }
  const out = orig.replace(oldS, newS);
  if (out === orig) { rows.push(`✗ ${name}：副本沒變`); rmSync(tmp, { recursive: true, force: true }); continue; }
  writeFileSync(f, out);
  const r = spawnSync('node', ['scripts/_tc-claims-2026-11-29.mjs', copy], { encoding: 'utf8', timeout: 180000 });
  const m = r.stdout.match(/REDS=(.*)/);
  const reds = m ? m[1].split('|').filter(Boolean) : [];
  const run = /✗ RUN/.test(r.stdout) || !m;
  const ok = !run && expect.every(e => reds.includes(e));
  if (ok) pass++;
  rows.push(`${ok ? '✓' : '✗'} ${name.padEnd(18)} 預期 ${expect.join(' + ')} → 紅 ${reds.join(' | ') || '（全綠）'}${run ? ' 🔴RUN' : ''}`);
  rmSync(tmp, { recursive: true, force: true });
}
rows.forEach(x => console.log(x));
const after = md5dir(SRC);
console.log(`\n${pass}/${P.length} 植入被抓到；repo 受測檔 md5 ${before === after ? '前後相同' : '🔴 被改了'}`);
process.exit(pass === P.length && before === after ? 0 : 1);
