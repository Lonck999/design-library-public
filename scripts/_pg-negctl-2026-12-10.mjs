#!/usr/bin/env node
/* _pg-negctl-2026-12-10.mjs — pixel-glove 負向控制：把 bundle 複製到 scratch、植入一個錯、跑主張，看紅的是不是預期那幾條
 * 🔴 只改 scratch 副本；repo 的 bundle md5 前後比對（G-230：替換沒打到就印出來算失敗）
 * 預期紅是「動手前寫下的預測」；跑完不一致要逐條解釋是預期寫錯還是主張有洞（G-236 ③④）
 */
import { execFileSync } from 'node:child_process';
import { cpSync, readFileSync, writeFileSync, rmSync, mkdirSync, readdirSync, statSync } from 'node:fs';
import { createHash } from 'node:crypto';
import path from 'node:path';
import os from 'node:os';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SRC = path.join(ROOT, 'bundles/pixel-glove');
const SCR = path.join(os.homedir(), '.hermes/cache/scratch/_tmp-pg-negctl');
const md5dir = d => { const h = createHash('md5'); const walk = p => { for (const f of readdirSync(p).sort()) { const q = path.join(p, f); statSync(q).isDirectory() ? walk(q) : h.update(f + readFileSync(q)); } }; walk(d); return h.digest('hex'); };
const before = md5dir(SRC);

const CUR = readFileSync(path.join(SRC, 'tokens/cursor.css'), 'utf8');
const lineOf = re => { const l = CUR.split('\n').find(x => re.test(x)); if (!l) throw new Error('找不到行 ' + re); return l; };
const b64 = n => readFileSync(path.join(SRC, `assets/cursors/${n}.png`)).toString('base64');
const b64x2 = n => readFileSync(path.join(SRC, `assets/cursors/${n}@2x.png`)).toString('base64');
const sysBlock = CUR.match(/:root\[data-cursor="system"\] \{[\s\S]*?\n\}\n/)[0];
const fcBlock = CUR.match(/@media \(forced-colors: active\) \{[\s\S]*?\n  \}\n\}\n/)[0];

const PLANTS = [
  { name: 'control-comment', note: '對照組：元件檔加一行註解', edits: [['components/site.css', '@layer pg-components {', '@layer pg-components {\n  /* 對照組 */']], expect: [] },
  { name: 'orig-no-text', note: '原站的錯：可讀的字沒有文字角色（全部繼承手套）', edits: [['tokens/cursor.css', lineOf(/^:where\(p, li,/) + '\n', '']], expect: ['R1', 'R2', 'O2', 'O4', 'F1'], why: '第一輪預期少寫 R2／O4：R2＝4 個 label 變成系統 default（Chrome UA 的 label{cursor:default} 擋掉繼承）；O4 量的正是 p 的角色' },
  { name: 'orig-no-hotspot', note: '原站的錯：手套不寫熱點（＝0 0）', edits: [['tokens/cursor.css', ` 2x) 2 0, default;`, ` 2x), default;`]], expect: ['A2-glove', 'I1-glove', 'R0', 'R1', 'R2'], why: '第一輪少寫 I1-glove：I1 比對 token 內嵌圖要先解析 token，解析失敗＝內嵌圖拿不到' },
  { name: 'orig-auto-fallback', note: '原站寫法：退回值一律 auto（文字角色退回 auto）', edits: [['tokens/cursor.css', ` 2x) 15 16, text;`, ` 2x) 15 16, auto;`]], expect: ['A2-beam', 'R1', 'R2', 'O4'], why: '第一輪少寫 O4：O4 再開回來時比對 p 的完整值（含退回關鍵字）' },
  { name: 'no-fallback', note: '手指 token 拿掉退回關鍵字（整條宣告在計算值時失效）', edits: [['tokens/cursor.css', ` 2x) 14 0, pointer;`, ` 2x) 14 0;`]], expect: ['A2-hand', 'I1-hand', 'R1', 'O4'], why: '第一輪少寫 I1-hand（同 orig-no-hotspot）與 O4（按鈕繼承父層）' },
  { name: 'component-cursor', note: '元件自己寫 cursor（在 layer 裡，computed 會被未分層的角色指派蓋掉）', edits: [['components/site.css', '  .pg-btn:hover { background-color: var(--pg-hover); }', '  .pg-btn:hover { background-color: var(--pg-hover); }\n  .pg-btn { cursor: pointer; }']], expect: ['A1'] },
  { name: 'optout-broken', note: '拿掉 data-cursor="system" 那段', edits: [['tokens/cursor.css', sysBlock, '']], expect: ['O2', 'O3'] },
  { name: 'forced-broken', note: '拿掉 forced-colors 那段', edits: [['tokens/cursor.css', fcBlock, '']], expect: ['F1'] },
  { name: '2x-is-1x', note: '手指 token 的 2x 塞 1x 圖（高解析螢幕被放大成糊的）', edits: [['tokens/cursor.css', `url("data:image/png;base64,${b64x2('hand')}") 2x`, `url("data:image/png;base64,${b64('hand')}") 2x`]], expect: ['I1-hand'] },
  { name: 'orig-disabled-hand', note: '原站的錯：不可用的東西沒有自己的角色（disabled 的 label／option 仍是手指）', edits: [['tokens/cursor.css', lineOf(/^:where\(:disabled, \[aria-disabled="true"\], label:has\(> input:disabled\)\) \{/) + '\n', '']], expect: ['R1', 'O2', 'F1'] },
  { name: 'hotspot-handtyped', note: 'I 字熱點手打成 0 0（token 與 json 一起改，彼此一致但不是尖端）', edits: [['tokens/cursor.css', ` 2x) 15 16, text;`, ` 2x) 0 0, text;`], ['assets/cursors/hotspots.json', /"beam": \{[\s\S]*?"hotspot": \[\s*15,\s*16\s*\]/, m => m.replace(/15,(\s*)16/, '0,$10')]], expect: ['I1-beam', 'I2-beam', 'I4'] },
];

let pass = 0;
for (const p of PLANTS) {
  rmSync(SCR, { recursive: true, force: true }); mkdirSync(SCR, { recursive: true }); cpSync(SRC, SCR, { recursive: true });
  let applied = true;
  for (const [f, a, b] of p.edits) {
    const fp = path.join(SCR, f); const s = readFileSync(fp, 'utf8');
    const n = typeof a === 'string' ? s.split(a).length - 1 : (s.match(a) ? 1 : 0);
    if (n !== 1) { console.log(`✗ ${p.name}：替換沒打到（${f} 命中 ${n} 次）`); applied = false; break; }
    writeFileSync(fp, typeof a === 'string' ? s.replace(a, () => b) : s.replace(a, b));
  }
  if (!applied) continue;
  let out = '';
  try { out = execFileSync('node', [path.join(ROOT, 'scripts/_pg-claims-2026-12-10.mjs'), SCR], { encoding: 'utf8' }); } catch (e) { out = e.stdout || ''; }
  const reds = [...out.matchAll(/^✗ (\S+)/gm)].map(m => m[1]);
  const same = reds.length === p.expect.length && p.expect.every(x => reds.includes(x));
  if (same) pass++;
  console.log(`${same ? '✓' : '✗'} ${p.name.padEnd(20)} 預期紅 [${p.expect.join(' ')}]  實際紅 [${reds.join(' ')}]  —— ${p.note}`);
}
rmSync(SCR, { recursive: true, force: true });
const after = md5dir(SRC);
console.log(`\n${pass}/${PLANTS.length} 實際紅＝預期紅；repo bundle md5 ${before === after ? '前後相同' : '🔴 被改了！'}（${before.slice(0, 8)}）`);
process.exitCode = pass === PLANTS.length && before === after ? 0 : 1;
