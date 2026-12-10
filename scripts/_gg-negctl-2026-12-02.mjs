#!/usr/bin/env node
/* _gg-negctl-2026-12-02.mjs — gamut-lift 負向控制：在 scratch 副本植入壞法，跑 _gg-claims，指定的主張必須紅
 * 🔴 植入只寫 scratch 副本（$TMPDIR/_tmp-ggn-*），repo 受測檔 md5 前後比對
 * 每個植入先確認「字串真的換到了」（G-208：植入沒打到受測物 ＝ 什麼都沒測）
 */
import { execFileSync } from 'node:child_process';
import { cpSync, mkdtempSync, readFileSync, writeFileSync, rmSync, readdirSync, statSync } from 'node:fs';
import { createHash } from 'node:crypto';
import os from 'node:os'; import path from 'node:path';
const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const SRC = path.join(ROOT, 'bundles/gamut-lift');
const md5dir = d => { const h = createHash('md5'); const walk = p => { for (const f of readdirSync(p).sort()) { const q = path.join(p, f); if (statSync(q).isDirectory()) walk(q); else if (!q.endsWith('.png')) h.update(q + readFileSync(q)); } }; walk(d); return h.digest('hex'); };
const before = md5dir(SRC);

const P = [
  // [名字, 檔案, 找, 換, 必須紅的主張]
  ['component-p3-literal', 'components/site.css', '.gl-badge--ok   { --gl-badge-bg', '.gl-badge--ok { color: color(display-p3 0 1 0) !important; }\n.gl-badge--ok   { --gl-badge-bg', ['G1', 'G3']],
  ['no-supports-wrapper', 'tokens/gamut.css', '@supports (color: color(display-p3 1 1 1)) {\n  @media (color-gamut: p3) {\n  .dark, .dark-theme { --green-a1: color', '@supports (color: color(display-p3 1 1 1)) {}\n  @media (color-gamut: p3) {\n  .dark, .dark-theme { --green-a1: color', ['G7a', 'G5']],
  ['no-media-gate', 'tokens/gamut.css', '  @media (color-gamut: p3) {\n  .dark, .dark-theme { --green-a1: color', '  @media all {\n  .dark, .dark-theme { --green-a1: color', ['G1', 'G7a', 'G5']],
  ['drop-floor-decl', 'tokens/gamut.css', '--green-a11: #46fea5d4;', '', ['G4', 'G5']],
  ['drop-green-upgrade', 'tokens/gamut.css', /@supports \(color: color\(display-p3 1 1 1\)\) \{\n  @media \(color-gamut: p3\) \{\n  \.dark, \.dark-theme \{ --green-a1:[^\n]*\n  \}\n\}\n/, '', ['G4', 'G5']],
  ['roles-root-only', 'tokens/roles.css', ':root, .dark, .dark-theme, .light, .light-theme {', ':root {', ['G8']],
  ['gradient-no-oklab', 'components/site.css', 'background: linear-gradient(in oklab, var(--gl-line), var(--gl-line-soft)) border-box;', 'background: linear-gradient(var(--gl-line), var(--gl-line-soft)) border-box;', ['G9']],
  ['p3-value-typo', 'tokens/gamut.css', '--green-a10: color(display-p3 .506 1 .682/.66)', '--green-a10: color(display-p3 .506 .9 .682/.66)', ['G5']],
  ['noncustom-in-gate', 'tokens/gamut.css', '  @media (color-gamut: p3) {\n  .dark, .dark-theme { --green-a1: color', '  @media (color-gamut: p3) {\n.gl-logo { color: red; }\n  .dark, .dark-theme { --green-a1: color', ['G7a', 'G5']],
  ['card-no-min-size', 'components/site.css', '.gl-card, .gl-card > * { min-inline-size: 0; }', '', ['G10']],
  ['badge-ink-a9', 'tokens/roles.css', '--gl-info-ink: var(--blue-a12);', '--gl-info-ink: var(--blue-a9);', ['G11l']],
  ['focus-gray', 'components/site.css', ':focus-visible { outline: 2px solid var(--gl-focus); outline-offset: 2px; }', ':focus-visible { outline: 2px solid var(--gl-line-soft); outline-offset: 2px; }', ['G12d', 'G12l']],
  ['panel-click-only', 'components/components.bundle.js', "new MutationObserver(sync).observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });", '', ['G13']],
  ['text3-a10', 'tokens/roles.css', '--gl-text-3: var(--slate-a11);', '--gl-text-3: var(--slate-a10);', ['G11d', 'G11l']],
];
let pass = 0; const rows = [];
for (const [name, file, find, repl, must] of P) {
  const tmp = mkdtempSync(path.join(process.env.TMPDIR || os.tmpdir(), '_tmp-ggn-'));
  const dir = path.join(tmp, 'gamut-lift'); cpSync(SRC, dir, { recursive: true });
  const f = path.join(dir, file); const t = readFileSync(f, 'utf8');
  const n = find instanceof RegExp ? t.replace(find, repl) : t.split(find).join(repl);
  // 「沒打到」也要印：第一輪只 push 沒 console.log ⇒ 14 個只看到 13 行
  if (n === t) { rows.push(`✗ ${name}  植入沒打到（找不到要換的字串）`); console.log(rows[rows.length - 1]); rmSync(tmp, { recursive: true, force: true }); continue; }
  writeFileSync(f, n);
  let out = '';
  try { out = execFileSync('node', [path.join(ROOT, 'scripts/_gg-claims-2026-12-02.mjs'), dir], { encoding: 'utf8', timeout: 240000 }); } catch (e) { out = String(e.stdout || ''); }
  const m = out.match(/^REDS=(.*)$/m); const reds = m ? m[1].split(',').filter(Boolean) : null;
  const ok = reds && must.every(r => reds.includes(r));
  if (ok) pass++;
  rows.push(`${ok ? '✓' : '✗'} ${name.padEnd(22)} 必紅 ${must.join(',').padEnd(14)} 實紅 ${reds ? reds.join(',') || '(全綠)' : 'RUN（主張腳本崩了）'}`);
  console.log(rows[rows.length - 1]);
  rmSync(tmp, { recursive: true, force: true });
}
const after = md5dir(SRC);
console.log(`\n負向控制 ${pass}/${P.length}；repo bundle md5 前後${before === after ? '相同' : '❌ 不同'}`);
process.exit(pass === P.length && before === after ? 0 : 1);
