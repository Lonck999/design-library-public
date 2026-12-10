#!/usr/bin/env node
/* _hf-negctl-2026-12-03.mjs — hex-floor 負向控制：在 scratch 副本植入壞法，跑 _hf-claims，指定的主張必須紅（複製自 _gg-negctl 的骨架）
 * 🔴 植入只寫 scratch 副本（$TMPDIR/_tmp-hfn-*），repo 受測目錄 md5 前後比對
 * 每個植入先確認「字串真的換到了」（G-208），沒打到要印出來（G-230⑧）；REDS 是 RUN／含 CRASH 當成失敗（G-225②）
 */
import { execFileSync } from 'node:child_process';
import { cpSync, mkdtempSync, readFileSync, writeFileSync, rmSync, readdirSync, statSync } from 'node:fs';
import { createHash } from 'node:crypto';
import os from 'node:os'; import path from 'node:path';
const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const SRC = path.join(ROOT, 'bundles/hex-floor');
const md5dir = d => { const h = createHash('md5'); const walk = p => { for (const f of readdirSync(p).sort()) { const q = path.join(p, f); if (statSync(q).isDirectory()) walk(q); else if (!q.endsWith('.png')) h.update(q + readFileSync(q)); } }; walk(d); return h.digest('hex'); };
const before = md5dir(SRC);
const GATE = '@supports (color: oklch(0% 0 0)) {\n  @media (color-gamut: p3) {\n  :root {\n';

const P = [
  // [名字, 檔案, 找, 換, 必須紅的主張]
  ['component-oklch-literal', 'components/site.css', '/* ── 分段', '.hf-h1 { border-color: oklch(70% .2 40) !important; }\n/* ── 分段', ['H1', 'H3', 'H9']],
  ['component-reads-palette', 'components/site.css', 'border-inline-start: 2px solid var(--hf-accent);', 'border-inline-start: 2px solid var(--color-orange-500);', ['H3', 'H9']],
  ['no-supports-wrapper', 'tokens/gamut.css', '@supports (color: oklch(0% 0 0)) {\n  @media', '@supports (color: oklch(0% 0 0)) {}\n  @media', ['H7a', 'H5']],
  ['no-media-gate', 'tokens/gamut.css', '  @media (color-gamut: p3) {', '  @media all {', ['H1', 'H7a', 'H5']],
  ['keep-ingamut-upgrade', 'tokens/gamut.css', GATE, GATE + '    --purple-700: oklch(41.36% .239 288.41);\n', ['H6', 'H6b', 'H5']],
  ['grade-yellow', 'tokens/gamut.css', GATE, GATE + '    --yellow-500: oklch(86% .2 92);\n', ['H2b', 'H6b', 'H5']],
  ['drop-floor-alias', 'tokens/gamut.css', '--blue-600: var(--color-blue-600);', '', ['H4', 'H5']],
  ['grade-palette-layer', 'tokens/gamut.css', '--orange-500: oklch(', '--color-orange-500: oklch(', ['H4', 'H5']],
  ['upgrade-typo', 'tokens/gamut.css', '--orange-500: oklch(66.22% .2377 39.25)', '--orange-500: oklch(66.22% .2477 39.25)', ['H5']],
  ['noncustom-in-gate', 'tokens/gamut.css', GATE, GATE.replace(':root {\n', '.hf-logo { color: red; }\n  :root {\n'), ['H7a', 'H5']],
  ['roles-root-only', 'tokens/roles.css', ':root, .light {', ':root {', ['H8']],
  ['logos-fixed-cols', 'components/site.css', '.hf-logos { grid-template-columns: repeat(3, minmax(0, 1fr)); }', '.hf-logos { grid-template-columns: repeat(3, 160px); }', ['H10']],
  ['on-accent-white', 'tokens/roles.css', '--hf-on-accent: var(--gray-900);', '--hf-on-accent: var(--white);', ['H11d', 'H11l']],
  ['focus-light-500', 'tokens/roles.css', '--hf-focus: var(--blue-600);', '--hf-focus: var(--blue-500);', ['H12l']],
  ['panel-click-only', 'components/components.bundle.js', "new MutationObserver(sync).observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });", '', ['H13']],
  ['panel-no-gamut-listener', 'components/components.bundle.js', "window.matchMedia('(color-gamut: p3)').addEventListener?.('change', gamutPanel);", '', ['H13']],
  ['tabs-no-arrows', 'components/components.bundle.js', "e.key === 'ArrowRight' ? 1", "e.key === 'ArrowRightX' ? 1", ['H14']],
];
let pass = 0; const rows = [];
for (const [name, file, find, repl, must] of P) {
  const tmp = mkdtempSync(path.join(process.env.TMPDIR || os.tmpdir(), '_tmp-hfn-'));
  const dir = path.join(tmp, 'hex-floor'); cpSync(SRC, dir, { recursive: true });
  const f = path.join(dir, file); const t = readFileSync(f, 'utf8');
  const n = t.split(find).join(repl);
  if (n === t) { rows.push(`✗ ${name}  植入沒打到（找不到要換的字串）`); console.log(rows[rows.length - 1]); rmSync(tmp, { recursive: true, force: true }); continue; }
  writeFileSync(f, n);
  let out = '';
  try { out = execFileSync('node', [path.join(ROOT, 'scripts/_hf-claims-2026-12-03.mjs'), dir], { encoding: 'utf8', timeout: 300000 }); } catch (e) { out = String(e.stdout || ''); }
  const m = out.match(/^REDS=(.*)$/m); const reds = m ? m[1].split(',').filter(Boolean) : null;
  const ok = reds && !reds.includes('CRASH') && must.every(r => reds.includes(r));
  if (ok) pass++;
  rows.push(`${ok ? '✓' : '✗'} ${name.padEnd(24)} 必紅 ${must.join(',').padEnd(14)} 實紅 ${reds ? reds.join(',') || '(全綠)' : 'RUN（沒有 REDS 行）'}`);
  console.log(rows[rows.length - 1]);
  rmSync(tmp, { recursive: true, force: true });
}
const after = md5dir(SRC);
console.log(`\n負向控制 ${pass}/${P.length}；repo bundle md5 前後${before === after ? '相同' : '❌ 不同'}`);
process.exit(pass === P.length && before === after ? 0 : 1);
