#!/usr/bin/env node
/* _fs-negctl-2026-12-01.mjs — focus-step 負向控制：每個植入在 scratch 副本上改一處，跑 _fs-claims，預期的主張必須紅
 *   🔴 不碰 repo 裡的 bundle（記憶：背景驗證期間 cp／plant 也算寫入受測檔）—— 副本放 $TMPDIR，跑前跑後比 repo md5
 *   REDS 出現 RUN（腳本崩潰）＝ 這個植入沒測到任何主張，算失敗（G-225②）
 */
import { execFileSync, spawnSync } from 'node:child_process';
import { cpSync, mkdtempSync, readFileSync, writeFileSync, rmSync } from 'node:fs';
import { createHash } from 'node:crypto';
import os from 'node:os';
import path from 'node:path';
const SRC = path.resolve('bundles/focus-step');
const md5 = () => execFileSync('bash', ['-c', `cd "${SRC}" && find . -type f | sort | xargs md5 -q | md5 -q`]).toString().trim();
const before = md5();
const edit = (dir, file, from, to) => { const p = path.join(dir, file); const s = readFileSync(p, 'utf8'); if (!s.includes(from)) throw new Error(`植入找不到字串：${file} :: ${from.slice(0, 60)}`); writeFileSync(p, s.replace(from, to)); };
const PLANTS = [
  ['inherit-true', d => edit(d, 'tokens/focus.css', '@property --fs-fx { syntax: "<percentage>"; inherits: false;', '@property --fs-fx { syntax: "<percentage>"; inherits: true;'), ['Q7s', 'Q7']],
  ['wrong-step', d => edit(d, 'tokens/focus.css', '.fs-fx-70 { --fs-fx: 70%; }', '.fs-fx-70 { --fs-fx: 75%; }'), ['Q2', 'Q4']],
  ['component-op', d => edit(d, 'components/layout.css', '.fs-story__media {', '.fs-story__media img { object-position: center top; }\n.fs-story__media {'), ['Q3', 'Q4']],
  ['no-bg-reader', d => edit(d, 'tokens/focus.css', '  background-position: var(--fs-fx) var(--fs-fy);\n', ''), ['Q3', 'Q4']],
  ['inline-style', d => edit(d, 'examples/ui-kit.html', '<section class="fs-band', '<section style="--x: 1" class="fs-band'), ['Q1s', 'Q1']],
  ['carousel-h', d => edit(d, 'components/layout.css', '.fs-carousel { --fs-carousel-h: 300px;', '.fs-carousel { --fs-carousel-h: 320px;'), ['Q10']],
  ['js-reads', d => edit(d, 'components/components.bundle.js', "root.dataset.fsIndex = String(i);", "root.dataset.fsIndex = String(i); void slides[i].querySelector('img')?.naturalWidth;"), ['Q9']],
  ['markup-no-focal', d => edit(d, 'examples/ui-kit.html', 'class="fs-crop fs-fx-70 fs-fy-10" src="../assets/scenes/C1.svg" alt="Model in', 'class="fs-crop" src="../assets/scenes/C1.svg" alt="Model in'), ['Q5', 'Q6']],
  ['wide-cards', d => edit(d, 'components/layout.css', '.fs-products { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr));', '.fs-products { display: grid; grid-template-columns: repeat(2, minmax(220px, 1fr));'), ['Q11']],
  ['pin-no-inherit', d => edit(d, 'components/layout.css', '.fs-pin { --fs-fx: inherit; --fs-fy: inherit;', '.fs-pin {'), ['Q3', 'Q8']],
  ['axis-merge', d => edit(d, 'examples/ui-kit.html', 'class="fs-crop fs-fy-10" src="../assets/scenes/C3.svg"', 'class="fs-crop fs-fx-75 fs-fy-10" src="../assets/scenes/C3.svg"'), ['Q15']],
  ['reduced-motion', d => edit(d, 'components/layout.css', '@media (prefers-reduced-motion: reduce)', '@media (prefers-reduced-motion: no-preference)'), ['Q14']],
];
let pass = 0;
for (const [name, plant, expect] of PLANTS) {
  const dir = mkdtempSync(path.join(os.tmpdir(), `fsneg-${name}-`));
  cpSync(SRC, dir, { recursive: true });
  let reds;
  try {
    plant(dir);
    const r = spawnSync('node', ['scripts/_fs-claims-2026-12-01.mjs', dir], { encoding: 'utf8', timeout: 400000 });
    const m = (r.stdout || '').match(/^REDS=(.*)$/m);
    reds = m ? m[1].split(',').filter(Boolean) : ['RUN'];
    if (!m) console.log((r.stderr || '').slice(0, 300));
  } catch (e) { reds = ['RUN']; console.log(e.message); }
  rmSync(dir, { recursive: true, force: true });
  const ok = !reds.includes('RUN') && expect.every(x => reds.includes(x));
  if (ok) pass++;
  console.log(`${ok ? '✓' : '✗'} ${name.padEnd(16)} 預期紅 [${expect.join(',')}]　實際紅 [${reds.join(',')}]`);
}
const after = md5();
console.log(`NEGCTL ${pass}/${PLANTS.length}　repo md5 ${before === after ? '前後相同' : '🔴 前後不同'} ${before}`);
process.exit(pass === PLANTS.length && before === after ? 0 : 1);
