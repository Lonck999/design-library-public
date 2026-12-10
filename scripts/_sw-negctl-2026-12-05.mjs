#!/usr/bin/env node
/* _sw-negctl-2026-12-05.mjs —（由 _rc-negctl 改）sweep-rim 負向控制：每個植入在 scratch 副本上改一處，主張腳本必須紅「預期的那幾條」
 * 植入只動 scratch 副本；開始與結束各算一次 repo 受測檔 md5，必須相同。
 * 植入字串只用 token／宣告本身，不帶排版空白（G-231 動作 3）；「植入沒打到」一律印出並算失敗（G-230 動作 5）。
 */
import { execFileSync } from 'node:child_process';
import { cpSync, mkdtempSync, readFileSync, writeFileSync, rmSync, readdirSync, statSync } from 'node:fs';
import { createHash } from 'node:crypto';
import path from 'node:path';
const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const SRC = path.join(ROOT, 'bundles/sweep-rim');
const SCR = process.env.TMPDIR || '/tmp';
const walk = d => readdirSync(d).flatMap(f => { const p = path.join(d, f); return statSync(p).isDirectory() ? walk(p) : [p]; });
const md5 = () => createHash('md5').update(walk(SRC).filter(f => !/\.(png|woff2)$/.test(f)).sort().map(f => readFileSync(f)).join('\0')).digest('hex');
const before = md5();
const P = [
  // 漸層在根上（body＝最外層表面）組好 ⇒ 巢狀的淺色面板繼承深色的已解析值（G-232 同形）；S1c 抓原始碼、S3a 抓結果
  // 第一版把 body 規則插在 ::before 規則中間（`} body {…} .sw-noop {`）⇒ ::before 後半的 mask／pointer-events 全掉進 .sw-noop，連 S2b／S5 都紅 —— 植入打壞了別的東西。改成兩處替換：讀取端換成讀 token、body 規則另起
  ['root-paint',        'tokens/rim.css', [['background: linear-gradient(var(--sw-ring-angle), var(--sw-near)) border-box;', 'background: var(--sw-ring-paint) border-box;'], ['/* 不隨表面換角色的顏料', 'body { --sw-ring-paint: linear-gradient(var(--sw-ring-angle), var(--sw-near)); }\n/* 不隨表面換角色的顏料']], ['S1c', 'S3a']],
  // 同一個陷阱、繞過 S1c 的寫法（漸層字面值不含 var(--sw-near)：直接把深色的色標寫進 body 上的自訂屬性）⇒ 只剩 S3a 抓得到
  ['root-paint-lit',    'tokens/rim.css', [['background: linear-gradient(var(--sw-ring-angle), var(--sw-near)) border-box;', 'background: var(--sw-ring-paint) border-box;'], ['/* 不隨表面換角色的顏料', 'body { --sw-ring-paint: linear-gradient(11deg, rgb(250, 127, 170), rgb(255, 178, 135)); }\n/* 不隨表面換角色的顏料']], ['S3a']],
  ['no-exclude',        'tokens/rim.css', 'content-box exclude,', 'content-box,', ['S1a', 'S2b', 'S5']],
  ['no-radius-inherit', 'tokens/rim.css', 'z-index: -1;\n  border-radius: inherit;\n  padding:', 'z-index: -1;\n  padding:', ['S2b']],
  ['hardcode-pad',      'tokens/rim.css', 'padding: var(--sw-rim-w);', 'padding: 2px;', ['S10']],
  ['host-bw-untied',    'tokens/rim.css', 'border: var(--sw-rim-w) solid transparent;', 'border: 2px solid transparent;', ['S10']],
  ['light-not-swapped', 'tokens/rim.css', '[data-surface="light"] { --sw-near: var(--sw-dusk);    --sw-far: var(--sw-sunrise); }', '[data-surface="light"] { --sw-near: var(--sw-sunrise); --sw-far: var(--sw-dusk); }', ['S3a', 'S3b', 'S3d']],
  ['secondary-near',    'tokens/rim.css', '.sw-btn--secondary { --sw-sweep: var(--sw-far);', '.sw-btn--secondary { --sw-sweep: var(--sw-near);', ['S3b']],
  ['no-ring-yield',     'tokens/rim.css', '.sw-rim.sw-sweep:is(:hover, :focus-visible)::before { opacity: 0; }', '', ['S4b', 'S4c']],
  ['hover-only-sweep',  'tokens/rim.css', '.sw-sweep:is(:hover, :focus-visible)::after', '.sw-sweep:hover::after', ['S4c']],
  ['no-forced-hide',    'tokens/rim.css', '.sw-sweep::after { display: none; }', '.sw-sweep::after { }', ['S6']],
  ['no-forced-border',  'tokens/rim.css', '.sw-sweep { border-color: ButtonText; }', '.sw-sweep { }', ['S6']],
  ['no-reduced',        'tokens/rim.css', '.sw-sweep::after { transition: none; }', '.sw-sweep::after { }', ['S7']],
  ['js-style',          'components/components.bundle.js', "btn.setAttribute('aria-checked', light ? 'true' : 'false');", "btn.setAttribute('aria-checked', light ? 'true' : 'false'); btn.style.color = 'red';", ['S1d']],
  ['literal-chip',      'components/site.css', '.sw-chip-far  { background: linear-gradient(90deg, var(--sw-far)); }', '.sw-chip-far  { background: linear-gradient(90deg, #c83852, #6a5fc1); }', ['S1b']],
  ['second-ring',       'components/site.css', '.sw-card p {', '.sw-card { mask: linear-gradient(#000 0 0) content-box exclude, linear-gradient(#000 0 0); }\n.sw-card p {', ['S1a', 'S1b']],
  ['lede-overflow',     'components/site.css', 'max-width: 52ch; color: var(--sw-ink-2); }', 'max-width: 52ch; min-width: 420px; color: var(--sw-ink-2); }', ['S8']],
  ['gold-secondary',    'examples/ui-kit.html', 'class="sw-btn sw-btn--secondary sw-rim sw-sweep" href="#" data-host="end"', 'class="sw-btn sw-btn--secondary sw-rim sw-sweep sw-pigment--gold" href="#" data-host="end"', ['S9']],
  ['fixture-drop-host', 'examples/ui-kit.html', 'class="sw-btn sw-btn--secondary sw-rim sw-sweep" href="#" data-host="band"', 'class="sw-btn sw-btn--secondary sw-sweep" href="#" data-host="band"', []],
];
let ok = 0, bad = 0;
for (const row of P) {
  // 多處替換的植入寫成 [name, file, [[from, to], …], expect]（4 欄）
  const [name, file, from, to, expect0] = row; const expect = Array.isArray(from) ? to : expect0;
  const dir = mkdtempSync(path.join(SCR, '_sw-neg-')); const B = path.join(dir, 'sweep-rim');
  cpSync(SRC, B, { recursive: true });
  const f = path.join(B, file); let s = readFileSync(f, 'utf8');
  const pairs = Array.isArray(from) ? from : [[from, to]];
  const miss = pairs.filter(([a]) => !s.includes(a));
  if (miss.length) { console.log(`✗ ${name.padEnd(18)} 植入沒打到：${file} 找不到 ${miss.map(([a]) => JSON.stringify(a)).join(' ')}`); bad++; rmSync(dir, { recursive: true, force: true }); continue; }
  for (const [a, b] of pairs) s = s.replace(a, b);
  writeFileSync(f, s);
  let out = ''; try { out = execFileSync('node', [path.join(ROOT, 'scripts/_sw-claims-2026-12-05.mjs'), B], { encoding: 'utf8', timeout: 150000 }); } catch (e) { out = (e.stdout || '') + (e.stderr || ''); }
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
