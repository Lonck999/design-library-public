#!/usr/bin/env node
/* _sh-negctl-2026-11-30.mjs — subject-hold 負向控制：每個植入改 scratch 副本的一處，跑 _sh-claims 對副本（BUNDLE_DIR），預期的主張必須紅
 *
 * 🔴 植入只在 $TMPDIR 的副本上，repo 受測檔跑前跑後 md5 相同（最後一段自己比）。
 * 🔴 每個植入先檢查「恰好命中一次」與「副本 ≠ 原檔」；REDS=RUN 或沒有 REDS= 行 ＝ 主張腳本崩了 ⇒ 該植入算失敗（G-225②）。
 * 🔴 G-225①：主張腳本找元素用 data-demo／data-scene／data-frame 與 article／figure／img／button —— 下面沒有任何植入改這幾個字串（寫完 grep 過）。
 */
import { spawnSync } from 'node:child_process';
import { cpSync, readFileSync, writeFileSync, rmSync, mkdtempSync, readdirSync, statSync } from 'node:fs';
import { createHash } from 'node:crypto';
import path from 'node:path';
import os from 'node:os';

const SRC = path.resolve('bundles/subject-hold');
const md5dir = d => { const h = createHash('md5'); const walk = p => { for (const f of readdirSync(p).sort()) { const q = path.join(p, f); if (statSync(q).isDirectory()) walk(q); else if (!q.includes('/assets/fonts/') && !q.endsWith('.png')) h.update(q + readFileSync(q)); } }; walk(d); return h.digest('hex'); };
const before = md5dir(SRC);

const P = [
  ['focal-off', 'tokens/frame.css', 'object-position: var(--focal, 50% 50%);', 'object-position: 50% 50%;', ['F1', 'F3']],
  ['comp-center', 'components/layout.css', '.sh-card a { text-decoration: none; }', '.sh-card a { text-decoration: none; }\n.sh-card img { object-position: center; }', ['F1', 'F3']],
  ['card-literal', 'components/layout.css', '.sh-card > .sh-frame { --sh-frame: var(--sh-ar-card); }', '.sh-card > .sh-frame { --sh-frame: 3 / 4; }', ['F4', 'F5']],
  ['no-ratio-fallback', 'tokens/frame.css', 'aspect-ratio: var(--sh-frame, var(--ratio, auto));', 'aspect-ratio: var(--sh-frame, auto);', ['F4', 'F5']],
  ['contain', 'tokens/frame.css', 'object-fit: cover;', 'object-fit: contain;', ['F1']],
  ['js-measure', 'components/components.bundle.js', 'if (current) activate(root, current);', "if (current) activate(root, current);\n    root.querySelectorAll('img').forEach(i => i.naturalWidth);", ['F9']],
  ['content-follows-panel', 'components/layout.css', 'inline-size: var(--sh-active-w); border-inline-start', 'inline-size: 100%; border-inline-start', ['F7']],
  ['motion', 'components/layout.css', '@media (prefers-reduced-motion: reduce) {', '@media (prefers-reduced-motion: no-preference-x) {', ['F11a', 'F11b']],
  ['narrow-tab', 'components/layout.css', '.sh-layered__panel { flex: 0 0 var(--sh-tab-h);', '.sh-layered__panel { flex: 0 0 60px;', ['F8']],
  ['contrast', 'tokens/colors.css', '--sh-muted: #595959;', '--sh-muted: #A0A0A0;', ['F14']],
  ['overflow', 'components/layout.css', '.sh-cards, .sh-reads { grid-template-columns: repeat(2, minmax(0, 1fr)); }', '.sh-cards, .sh-reads { grid-template-columns: repeat(2, 260px); }', ['F10']],
  // markup 拿掉第 3 張的焦點：F1 會照綠（落點＝現在的 --focal＝50%），只有截圖看得出主體被裁掉 ⇒ 驗 F2 的鑑別力
  ['markup-no-focal', 'examples/ui-kit.html', 'style="--focal: 64.8558% 0.5422%; --ratio: 3 / 4" data-scene="L3"><img src="../assets/scenes/L3.svg" alt="Hat brim', 'style="--ratio: 3 / 4" data-scene="L3"><img src="../assets/scenes/L3.svg" alt="Hat brim', ['F2']],
];

let pass = 0; const rows = [];
for (const [name, file, oldS, newS, expect] of P) {
  const tmp = mkdtempSync(path.join(process.env.TMPDIR || os.tmpdir(), '_tmp-shneg-'));
  const copy = path.join(tmp, 'subject-hold'); cpSync(SRC, copy, { recursive: true });
  const f = path.join(copy, file); const orig = readFileSync(f, 'utf8');
  const hits = orig.split(oldS).length - 1;
  if (hits !== 1) { rows.push(`✗ ${name}：植入字串命中 ${hits} 次（要 1）`); rmSync(tmp, { recursive: true, force: true }); continue; }
  const out = orig.replace(oldS, newS);
  if (out === orig) { rows.push(`✗ ${name}：副本沒變`); rmSync(tmp, { recursive: true, force: true }); continue; }
  writeFileSync(f, out);
  const r = spawnSync('node', ['scripts/_sh-claims-2026-11-30.mjs'], { encoding: 'utf8', timeout: 400000, env: { ...process.env, BUNDLE_DIR: copy } });
  const m = (r.stdout || '').match(/REDS=(.*)/);
  const reds = m ? m[1].split(',').filter(Boolean) : [];
  const run = !m || reds.includes('RUN');
  const ok = !run && expect.every(e => reds.includes(e));
  if (ok) pass++;
  rows.push(`${ok ? '✓' : '✗'} ${name.padEnd(22)} 預期 ${expect.join(' + ')} → 紅 ${reds.join(' ') || '（全綠）'}${run ? ' 🔴RUN' : ''}`);
  console.log(rows[rows.length - 1]);
  rmSync(tmp, { recursive: true, force: true });
}
const after = md5dir(SRC);
console.log(`\n${pass}/${P.length} 植入被抓到；repo 受測檔 md5 ${before === after ? '前後相同' : '🔴 被改了'}`);
process.exit(pass === P.length && before === after ? 0 : 1);
