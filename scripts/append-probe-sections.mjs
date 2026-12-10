#!/usr/bin/env node
/**
 * append-probe-sections.mjs — 把 probe 探測到的資料補進 DESIGN.md
 *
 * 為什麼需要這支：
 *   probe-theme / probe-responsive / probe-interactive 產出的是 JSON，
 *   但真正被閱讀的是 DESIGN.md。資料躺在 JSON 裡等於沒有。
 *
 * 三個段落，只在「有資料且尚未寫入」時追加：
 *   ## 深色模式
 *   ## 響應式斷點
 *   ## 互動元件
 *
 * ⚠ 這支只做機械性的資料搬運。判斷與設計意見要人工補在後面。
 *
 * 用法：node append-probe-sections.mjs <slug>... | --all [--dry]
 */

import { readFile, writeFile, readdir } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const C = { g:'\x1b[32m', y:'\x1b[33m', d:'\x1b[2m', b:'\x1b[1m', x:'\x1b[0m' };
const log = (...a) => console.log(...a);

const read = async (p) => existsSync(p) ? JSON.parse(await readFile(p, 'utf8')) : null;

/* ---------- 深色模式 ---------- */
function themeSection(t) {
  if (!t || !t.dualTheme) return null;

  /* 切換方式的說法。probe 回傳的 method 已經是完整句子
     （「移除 .dark-theme」「加上 .dark」），不要再加「切換」兩字。 */
  const how = t.method === 'prefers-color-scheme'
    ? '跟隨系統設定（`@media (prefers-color-scheme: dark)`）'
    : `\`${t.method}\``;

  /* 依切換方式產生可直接複製的 CSS */
  let css;
  if (t.method === 'prefers-color-scheme') {
    css = `:root {
  --color-bg:  ${t.light.bg};
  --color-ink: ${t.light.ink};
}

@media (prefers-color-scheme: dark) {
  :root {
    --color-bg:  ${t.dark.bg};
    --color-ink: ${t.dark.ink};
  }
}`;
  } else if (/data-theme/.test(t.method)) {
    css = `:root,
[data-theme="light"] {
  --color-bg:  ${t.light.bg};
  --color-ink: ${t.light.ink};
}

[data-theme="dark"] {
  --color-bg:  ${t.dark.bg};
  --color-ink: ${t.dark.ink};
}`;
  } else {
    const cls = (t.method.match(/\.([\w-]+)/) || [,'dark'])[1];
    css = `:root {
  --color-bg:  ${t.light.bg};
  --color-ink: ${t.light.ink};
}

.${cls} {
  --color-bg:  ${t.dark.bg};
  --color-ink: ${t.dark.ink};
}`;
  }

  const vars = (t.changedVars || []).slice(0, 10);
  const varTable = vars.length
    ? `\n跟著切換的 CSS 變數（前 ${vars.length} 個）：\n\n| 變數 | 淺色 | 深色 |\n|---|---|---|\n` +
      vars.map(v => `| \`${v.name}\` | \`${v.light}\` | \`${v.dark}\` |`).join('\n') + '\n'
    : '';

  return `## 深色模式

原站**有雙主題**，切換方式：${how}

| | 底色 | 文字 |
|---|---|---|
| 淺色 | \`${t.light.bg}\` | \`${t.light.ink}\` |
| 深色 | \`${t.dark.bg}\` | \`${t.dark.ink}\` |

\`\`\`css
${css}
\`\`\`
${varTable}
⚠ 上面只列了底色與文字色。其餘 token（邊框、次要文字、卡片底）
需要在兩種模式下各自檢查對比，**不要直接反轉色值** ——
深色模式的邊框通常要比淺色模式更亮一階才看得見。
`;
}

/* ---------- 響應式斷點 ---------- */
function responsiveSection(r) {
  if (!r) return null;
  let bps = r.effectiveBreakpoints || [];
  const snap = r.snapshot || {};
  const cols = ['390', '768', '1440'].map(w => snap[w]?.cols).filter(x => x != null);

  /* ⚠ 量測方式是「比較 N-1px 與 N+1px」，所以同一個換版點常出現兩次
     （600 和 601、960 和 961）。相鄰 1-2px 又描述同一種變化的要合併，
     否則 Vercel 會列出 6 個斷點，實際只有 4 個。 */
  if (bps.length) {
    const merged = [];
    for (const b of [...bps].sort((a, z) => a.bp - z.bp)) {
      const prev = merged[merged.length - 1];
      const same = prev &&
        b.bp - prev.bp <= 2 &&
        JSON.stringify(prev.changes) === JSON.stringify(b.changes);
      if (same) continue;                    // 同一個換版點，保留較小的那個
      merged.push(b);
    }
    bps = merged;
  }

  if (!bps.length && !cols.length) return null;

  let body = '';
  if (bps.length) {
    body += `實測有效斷點（改變視窗寬度前後 1px，量到真的有變化的）：\n\n`;
    body += bps.map(b => {
      const ch = (b.changes || []).map(c => `  - ${c}`).join('\n');
      return `- **${b.bp}px**\n${ch}`;
    }).join('\n') + '\n';
  } else {
    body += `⚠ **沒有量測到有效斷點。** 原站用流體排版（\`clamp()\` / \`auto-fit\`），\n` +
            `不靠 media query 換版 —— 這本身就是個設計決定。\n`;
  }

  if (cols.length === 3) {
    body += `\n一行欄數：390px = ${cols[0]}　768px = ${cols[1]}　1440px = ${cols[2]}\n`;
  }

  const declared = (r.declaredBreakpoints || []).slice(0, 6);
  if (declared.length) {
    body += `\nCSS 裡宣告的 @media（依規則數排序，前 ${declared.length} 個）：\n\n`;
    body += declared.map(d => `- \`${d.query}\` — ${d.count} 條規則`).join('\n') + '\n';
    body += `\n⚠ **宣告了不代表有效。** 上面的「實測有效斷點」才是真的會換版的位置。\n`;
  }

  return `## 響應式斷點\n\n${body}`;
}

/* ---------- 互動元件 ---------- */
function interactiveSection(i) {
  if (!i || !i.found || !i.found.length) return null;

  const rows = i.found.map(f => {
    const s = f.style || {};
    const bits = [];
    if (s.background && s.background !== 'transparent') bits.push(`底 \`${s.background}\``);
    if (s.radius && s.radius !== '0px') bits.push(`圓角 \`${s.radius}\``);
    if (s.zIndex && s.zIndex !== 'auto') bits.push(`z-index \`${s.zIndex}\``);
    return `### ${f.kind}（觸發：${f.trigger}）

- 尺寸 ${f.box.w}×${f.box.h}，位置 y=${f.box.y}
- ${bits.join('　') || '（無特殊樣式）'}
${s.shadow ? `- 陰影 \`${s.shadow}\`\n` : ''}${s.border ? `- 邊框 \`${s.border}\`\n` : ''}${s.backdropFilter ? `- \`backdrop-filter: ${s.backdropFilter}\`\n` : ''}${s.animation ? `- 動畫 \`${s.animation}\`\n` : ''}`;
  }).join('\n');

  return `## 互動元件

這些是**點擊後才出現**的東西，靜態擷取抓不到。

${rows}
⚠ 這些數值是實測 1440×900 視窗量到的，行動版尺寸不同。
`;
}

/* ---------- main ---------- */
const args = process.argv.slice(2);
const dry = args.includes('--dry');
const replace = args.includes('--replace');   // 已存在的段落先移除再重生
let slugs = args.filter(a => !a.startsWith('--'));
if (args.includes('--all') || !slugs.length) {
  const d = await readdir(path.join(ROOT, 'systems'), { withFileTypes: true });
  slugs = d.filter(x => x.isDirectory()).map(x => x.name).sort();
}

log(`${C.b}append-probe-sections${C.x} ${C.d}— ${slugs.length} 份${dry ? '（試跑）' : ''}${replace ? '（重生）' : ''}${C.x}\n`);

/** 移除既有的自動段落（從 `---\n\n## 標題` 到下一個 `---` 之前） */
function stripSection(md, heading) {
  const idx = md.indexOf(`\n## ${heading}\n`);
  if (idx < 0) return md;
  /* 往前吃掉分隔線 */
  let start = idx;
  const before = md.slice(0, idx).trimEnd();
  if (before.endsWith('---')) start = before.length - 3;
  /* 往後找下一個 `\n---\n` 或檔尾 */
  const rest = md.indexOf('\n---\n', idx + 1);
  const end = rest < 0 ? md.length : rest + 1;
  return (md.slice(0, start).trimEnd() + '\n' + md.slice(end)).replace(/\n{3,}/g, '\n\n');
}

for (const slug of slugs) {
  const mdPath = path.join(ROOT, 'systems', slug, 'DESIGN.md');
  if (!existsSync(mdPath)) { log(`${C.y}⚠ ${slug}：沒有 DESIGN.md${C.x}`); continue; }

  let md = await readFile(mdPath, 'utf8');
  const cap = path.join(ROOT, 'captures', slug);

  const sections = [
    ['## 深色模式',   themeSection(await read(path.join(cap, 'theme-modes.json')))],
    ['## 響應式斷點', responsiveSection(await read(path.join(cap, 'responsive.json')))],
    ['## 互動元件',   interactiveSection(await read(path.join(cap, 'interactive.json')))]
  ];

  const added = [];
  for (const [heading, content] of sections) {
    if (!content) continue;
    const bare = heading.replace('## ', '');
    if (md.includes(heading)) {
      if (!replace) continue;                 // 已經寫過就不重複
      md = stripSection(md, bare);
    }
    md = md.trimEnd() + '\n\n---\n\n' + content;
    added.push(bare);
  }

  if (!added.length) { log(`${C.d}—  ${slug}：無新增${C.x}`); continue; }

  if (!dry) await writeFile(mdPath, md);
  log(`${C.g}✓${C.x}  ${slug.padEnd(22)} ${C.d}${replace ? '重生' : '補上'}：${added.join('、')}${C.x}`);
}

log(`\n${C.d}${dry ? '試跑結束，未寫入檔案' : '完成'}${C.x}`);
