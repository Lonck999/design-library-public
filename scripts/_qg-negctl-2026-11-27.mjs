#!/usr/bin/env node
/* _qg-negctl-2026-11-27.mjs — quorum-grid 負向控制：每個植入改 scratch 副本的一行，跑 _qg-claims 對副本，預期的主張必須紅
 *
 * 🔴 植入只在 $TMPDIR 的副本上（cp -R 後改副本），repo 受測檔跑前跑後 md5 相同（最後一段自己比）。
 * 🔴 每個植入先檢查「恰好命中一次」與「副本 ≠ 原檔」；REDS 出現 RUN ＝ 主張腳本崩了 ⇒ 該植入算失敗（G-225②）。
 * 🔴 主張腳本找元素用 data-bento／data-rail／data-crumbs，不用下面任何一個植入會改的字串（G-225①：寫完清單後 grep 過）。
 */
import { execFileSync, spawnSync } from 'node:child_process';
import { cpSync, readFileSync, writeFileSync, rmSync, mkdtempSync, readdirSync, statSync } from 'node:fs';
import { createHash } from 'node:crypto';
import path from 'node:path';
import os from 'node:os';

const SRC = path.resolve('bundles/quorum-grid');
const md5dir = d => { const h = createHash('md5'); const walk = p => { for (const f of readdirSync(p).sort()) { const q = path.join(p, f); if (statSync(q).isDirectory()) walk(q); else if (!q.includes('/assets/')) h.update(q + readFileSync(q)); } }; walk(d); return h.digest('hex'); };
const before = md5dir(SRC);

const P = [
  ['tail-w', 'tokens/count.css', '.qg-bento > :nth-child(4n + 6):last-child { --qg-tail-span-w: 4; --qg-tail-ratio-w: 4 / 1; }', '', ['Q6@1440']],
  ['tail-n', 'tokens/count.css', '.qg-bento > :nth-child(2n + 6):last-child { --qg-tail-span-n: 2; --qg-tail-ratio-n: 12 / 7; }', '', ['Q6@390']],
  ['count-in-media', 'tokens/count.css', '.qg-bento:has(> :nth-child(4):last-child) {', '@media screen and (width >= 0) { .qg-bento:has(> :nth-child(4):last-child) {', ['Q10'], s => s.replace('--qg-r1-n: 1 / 1; --qg-r2-n: 1 / 1; --qg-r3-n: 6 / 7; --qg-r4-n: 6 / 7; --qg-r1-w: 6 / 7; --qg-rs-w: auto;\n}', '--qg-r1-n: 1 / 1; --qg-r2-n: 1 / 1; --qg-r3-n: 6 / 7; --qg-r4-n: 6 / 7; --qg-r1-w: 6 / 7; --qg-rs-w: auto;\n} }')],
  ['noncustom', 'tokens/count.css', '--qg-areas-n: "a a" "b c";          --qg-areas-w: "a a b b" "a a c c";', '--qg-areas-n: "a a" "b c";          --qg-areas-w: "a a b b" "a a c c"; gap: 0.75rem;', ['Q10']],
  ['count-in-layout', 'components/layout.css', '.qg-tile:hover .qg-tile__title,', '.qg-bento > :only-child { outline: 0; }\n.qg-tile:hover .qg-tile__title,', ['Q1']],
  ['threshold', 'tokens/count.css', '@media screen and (width >= 56.25em) {', '@media screen and (width >= 56em) {', ['Q2']],
  ['ratio4', 'tokens/count.css', '--qg-r3-n: 6 / 7; --qg-r4-n: 6 / 7; --qg-r1-w: 6 / 7;', '--qg-r3-n: 6 / 7; --qg-r4-n: 6 / 7; --qg-r1-w: 1 / 1;', ['Q4@1440']],
  ['areas4', 'tokens/count.css', '--qg-areas-w: "a a b b" "a a c d";', '--qg-areas-w: "a a b b" "a a d c";', ['Q5@1440']],
  ['row5n', 'tokens/count.css', '--qg-rows-n: auto auto 1rem auto;', '--qg-rows-n: auto auto 0 auto;', ['Q4@390']],
  ['rail', 'tokens/count.css', '.qg-rail:has(.qg-rail__track > :only-child) { --qg-rail-col: 100%; --qg-rail-nav: none; }', '', ['Q7@1440', 'Q7@390']],
  ['crumbs5', 'tokens/count.css', '.qg-crumbs:has(> :nth-child(5)) {', '.qg-crumbs:has(> :nth-child(7)) {', ['Q8@1440']],
  ['crumbback', 'tokens/count.css', '--qg-crumb-back-mark: "‹";', '--qg-crumb-back-mark: none;', ['Q8@390']],
  ['jscount', 'components/components.bundle.js', `return '<div class="qg-bento">'`, `return '<div class="qg-bento qg-bento--n' + tiles.length + '">'`, ['Q14']],
  ['jsguard', 'components/components.bundle.js', 'var FORBIDDEN = ["layout", "variant", "count",', 'var FORBIDDEN = ["layout", "variant",', ['Q14']],
  ['contrast', 'tokens/colors.css', '--qg-text: #484848;', '--qg-text: #9A9A9A;', ['Q12']],
  ['motion', 'components/layout.css', '  .qg-btn { transition: none; }\n', '', ['Q13']],
  ['overflow', 'components/layout.css', 'grid-template-columns: repeat(var(--qg-cols), minmax(0, 1fr));', 'grid-template-columns: repeat(var(--qg-cols), minmax(200px, 1fr));', ['Q9@390']],
  ['atleast5', 'tokens/count.css', '.qg-bento:has(> :nth-child(5):last-child) {', '.qg-bento:has(> :nth-child(5)) {', ['Q11']],
];

let pass = 0; const rows = [];
for (const [name, file, oldS, newS, expect, post] of P) {
  const tmp = mkdtempSync(path.join(process.env.TMPDIR || os.tmpdir(), '_tmp-qgneg-'));
  const copy = path.join(tmp, 'quorum-grid'); cpSync(SRC, copy, { recursive: true });
  const f = path.join(copy, file); const orig = readFileSync(f, 'utf8');
  const hits = orig.split(oldS).length - 1;
  if (hits !== 1) { rows.push(`✗ ${name}：植入字串命中 ${hits} 次（要 1）`); rmSync(tmp, { recursive: true, force: true }); continue; }
  let out = orig.replace(oldS, newS); if (post) out = post(out);
  if (out === orig) { rows.push(`✗ ${name}：副本沒變`); rmSync(tmp, { recursive: true, force: true }); continue; }
  writeFileSync(f, out);
  if (file.endsWith('.js')) { /* 例頁是用 bundle.js 產生的：植入 JS 只影響 Q14（直接 import），例頁不重生 */ }
  const r = spawnSync('node', ['scripts/_qg-claims-2026-11-27.mjs', copy], { encoding: 'utf8', timeout: 180000 });
  const reds = ((r.stdout.match(/REDS=(.*)/) || [])[1] || 'NOREDS').split(',').filter(Boolean);
  const run = /RUN /.test(r.stdout) || !/REDS=/.test(r.stdout);
  const ok = !run && expect.every(e => reds.includes(e));
  if (ok) pass++;
  rows.push(`${ok ? '✓' : '✗'} ${name.padEnd(16)} 預期 ${expect.join('+')} → 紅 ${reds.join(',') || '（全綠）'}${run ? ' 🔴RUN' : ''}`);
  rmSync(tmp, { recursive: true, force: true });
}
rows.forEach(x => console.log(x));
const after = md5dir(SRC);
console.log(`\n${pass}/${P.length} 植入被抓到；repo 受測檔 md5 ${before === after ? '前後相同' : '🔴 被改了'}`);
process.exit(pass === P.length && before === after ? 0 : 1);
