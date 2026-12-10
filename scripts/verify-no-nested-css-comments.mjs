#!/usr/bin/env node
/* 2026-10-05 🔴 全庫掃「巢狀 CSS 註解」—— snap-compass 的 fonts.css 踩過
 *
 * CSS 註解不能巢狀：內層的 end-marker 會把外層一起關掉，
 * 於是後面的說明文字變成生效的 CSS。
 * 🔴 失敗方式是靜默的：check-bundles 全綠、console 0 錯誤、截圖有東西。
 *
 * 判準：用「CSS 解析器的真實規則」剝註解（遇到第一個 end-marker 就結束），
 *      然後看剩下的「活的 CSS」裡有沒有明顯的散文特徵。
 *
 * 用法：node scripts/verify-no-nested-css-comments.mjs [bundle 名…]
 *      不給名字就掃全部。exit 1 = 有問題。
 */
import { readdir, readFile } from 'node:fs/promises';
import { existsSync, statSync } from 'node:fs';
import path from 'node:path';

const BUNDLES = 'bundles';
const OPEN = '/' + '*';
const CLOSE = '*' + '/';

/* 依 CSS 的真實規則剝註解：不支援巢狀 */
function stripAsBrowserDoes(src) {
  let out = '', i = 0;
  for (;;) {
    const s = src.indexOf(OPEN, i);
    if (s < 0) { out += src.slice(i); break; }
    out += src.slice(i, s);
    const e = src.indexOf(CLOSE, s + 2);
    if (e < 0) break;            /* 未關閉的註解：其後全部被吃掉 */
    i = e + 2;
  }
  return out;
}

/* 活的 CSS 裡出現這些，幾乎一定是散文洩漏 */
const PROSE = [
  [/[\u4e00-\u9fff]{4,}/, '中文散文（連續 4 個以上漢字）'],
  [/🔴|⚠️|✅|❌/, '表情符號標記'],
  [/^\s*──+/m, '分隔線'],
  [/\b(?:因為|所以|理由|實測|判準)\b/, '說明用語'],
];

/* 🔴 判準修正（2026-10-05，寫這支的同一輪就發現）：
   「註解裡又出現 open-marker」**本身無害** ——
   CSS 解析器在註解內只找 end-marker，open-marker 會被當成普通字元。
   實測全庫有 5 份在註解裡寫 URL 路徑（/browse/*、/wp-json/oembed/1.0/*），
   那些完全不會壞。

   真正會壞的是**註解被提早關掉**，而那只有一個可觀測的後果：
   **散文變成生效的 CSS**。
   ⇒ 所以 open-marker 只當 INFO 印出來，判定成敗一律看「活的 CSS 有沒有散文」。
   ⚠️ 若把 open-marker 當失敗，這支會對 5 份健康的 bundle 報錯 ——
      而誤報會讓整支防線被當成壞的而失效。 */
function findNestedOpen(src) {
  const hits = [];
  let i = 0;
  for (;;) {
    const s = src.indexOf(OPEN, i);
    if (s < 0) break;
    const e = src.indexOf(CLOSE, s + 2);
    if (e < 0) break;
    const body = src.slice(s + 2, e);
    const inner = body.indexOf(OPEN);
    if (inner >= 0) {
      const line = src.slice(0, s + 2 + inner).split('\n').length;
      hits.push({ line, snippet: body.slice(inner, inner + 60).replace(/\n/g, ' ') });
    }
    i = e + 2;
  }
  return hits;
}

let names = process.argv.slice(2).filter((a) => !a.startsWith('--'));
if (!names.length) {
  names = (await readdir(BUNDLES)).filter(
    (n) => existsSync(path.join(BUNDLES, n)) && statSync(path.join(BUNDLES, n)).isDirectory());
}

let bad = 0, scanned = 0;
for (const name of names) {
  const dir = path.join(BUNDLES, name);
  const files = [];
  for (const sub of ['.', 'tokens', 'components']) {
    const d = path.join(dir, sub);
    if (!existsSync(d)) continue;
    for (const f of await readdir(d)) if (f.endsWith('.css')) files.push(path.join(d, f));
  }
  const issues = [];
  const infos = [];
  for (const f of files) {
    scanned++;
    const src = await readFile(f, 'utf8');
    const rel = path.relative(dir, f);

    for (const h of findNestedOpen(src)) {
      infos.push(`${rel}:${h.line} ℹ 註解內有 open-marker（無害，多半是 URL 路徑）→ 「${h.snippet}」`);
    }
    const live = stripAsBrowserDoes(src);
    for (const [re, label] of PROSE) {
      const m = live.match(re);
      if (m) {
        const at = live.slice(Math.max(0, m.index - 30), m.index + 50).replace(/\n/g, ' ');
        issues.push(`${rel} 🔴 活的 CSS 裡有${label} → 「…${at}…」`);
        break;
      }
    }
  }
  if (issues.length) {
    bad++;
    console.log(`\n🔴 ${name}`);
    issues.forEach((i) => console.log('   ' + i));
    infos.forEach((i) => console.log('   ' + i));
  } else if (infos.length && process.argv.includes('--verbose')) {
    console.log(`\nℹ ${name}`);
    infos.forEach((i) => console.log('   ' + i));
  }
}

console.log(`\n掃過 ${scanned} 個 .css（${names.length} 份 bundle）`);
console.log(bad === 0 ? '✅ 沒有巢狀註解，也沒有散文洩漏進生效的 CSS'
                      : `🔴 ${bad} 份有問題`);
process.exit(bad === 0 ? 0 : 1);
