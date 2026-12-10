#!/usr/bin/env node
/**
 * probe-all.mjs — 一次跑完四支 probe，缺一支就不算擷取完成
 *
 * ⚠ 為什麼需要這支（2026-08-28 Lonck 指出的問題）：
 *
 *   四支 probe 早就寫好了，檔頭也清楚說明各自要解決什麼 ——
 *   但它們**不在 README 的用法流程裡**（流程只寫 capture → extract →
 *   DESIGN.md → verify），所以沒有人記得要跑。
 *
 *   實測 15 站的覆蓋率：
 *     RWD 斷點   14/15
 *     雙主題     14/15
 *     互動元件    7/15   ← 一半
 *     多頁面      7/15   ← 一半
 *     ibm         0/4    ← 昨晚自動產出的那份，四項全空
 *
 *   **能力寫好了不等於能力被使用。** 沒進流程的步驟等於不存在。
 *   這跟同日發現的 design_bundle_push 日期 bug、Gmail token 失效
 *   是同一個病：沒有人負責問「該做的都做了嗎」。
 *
 * 用法：
 *   node probe-all.mjs <slug>          跑單一站缺的 probe
 *   node probe-all.mjs <slug> --force  全部重跑（即使已存在）
 *   node probe-all.mjs --all           掃全庫，補齊所有缺的
 *   node probe-all.mjs --check         只檢查不執行，列出缺漏（給 CI / cron 用）
 *
 * ⚠ 設計原則：**不得靜默跳過**。
 *   某支 probe 失敗要出聲並記錄，不能因為「其他三支成功」就當作沒事。
 */
import { spawn } from 'node:child_process';
import { existsSync, readdirSync, statSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const CAPTURES = path.join(ROOT, 'captures');

/** probe 清單：script → 產出檔。產出檔存在＝這支跑過。 */
const PROBES = [
  { name: '多頁面版面', script: 'probe-pages.mjs',       out: 'page-patterns.json' },
  { name: '互動元件',   script: 'probe-interactive.mjs', out: 'interactive.json' },
  { name: 'RWD 斷點',   script: 'probe-responsive.mjs',  out: 'responsive.json' },
  { name: '雙主題',     script: 'probe-theme.mjs',       out: 'theme-modes.json' },
];

const listSites = () =>
  readdirSync(CAPTURES).filter(d => {
    const p = path.join(CAPTURES, d);
    return statSync(p).isDirectory() && existsSync(path.join(p, 'meta.json'));
  }).sort();

const missingFor = slug =>
  PROBES.filter(p => !existsSync(path.join(CAPTURES, slug, p.out)));

const run = (script, slug) =>
  new Promise(resolve => {
    const child = spawn('node', [path.join(__dirname, script), slug], {
      cwd: ROOT, stdio: ['ignore', 'pipe', 'pipe'],
    });
    let out = '';
    child.stdout.on('data', d => { out += d; });
    child.stderr.on('data', d => { out += d; });
    child.on('close', code => resolve({ code, out }));
  });

async function probeSite(slug, { force = false } = {}) {
  const todo = force ? PROBES : missingFor(slug);
  if (!todo.length) {
    console.log(`${slug}：四支 probe 都跑過了 ✓`);
    return { slug, ok: true, ran: 0, failed: [] };
  }
  console.log(`${slug}：要跑 ${todo.length} 支 — ${todo.map(t => t.name).join('、')}`);
  const failed = [];
  for (const p of todo) {
    process.stdout.write(`  ${p.name} … `);
    const { code, out } = await run(p.script, slug);
    /* ⚠ 只信產出檔，不信 exit code —— 腳本可能 exit 0 卻沒寫檔
         （同日 design_bundle_push 就是 exit 0 但東西沒送到）。

       ⚠⚠ 但也不能檢查得太早：2026-08-29 實測踩到 —— 子行程已經
       close 了，檔案卻還沒被作業系統 flush 出來，導致
       interactive.json 明明有寫成功卻被判成失敗。
       解法：檢查前給一小段緩衝，並重試幾次。 */
    let produced = false;
    for (let i = 0; i < 5; i++) {
      if (existsSync(path.join(CAPTURES, slug, p.out))) { produced = true; break; }
      await new Promise(r => setTimeout(r, 300));
    }
    if (produced) {
      console.log('✓');
    } else {
      console.log(`✗ (exit ${code})`);
      failed.push({ probe: p.name, script: p.script, code, tail: out.trim().split('\n').slice(-3).join(' | ') });
    }
  }
  for (const f of failed) console.log(`    ⚠️  ${f.probe}: ${f.tail}`);
  return { slug, ok: failed.length === 0, ran: todo.length, failed };
}

function report() {
  const sites = listSites();
  const rows = sites.map(s => ({ slug: s, missing: missingFor(s) }));
  const incomplete = rows.filter(r => r.missing.length);

  console.log(`${'site'.padEnd(22)}${PROBES.map(p => p.name.padStart(7)).join('')}`);
  console.log('-'.repeat(22 + 7 * PROBES.length));
  for (const r of rows) {
    const marks = PROBES.map(p =>
      (r.missing.some(m => m.out === p.out) ? '·' : '✓').padStart(7)).join('');
    console.log(`${r.slug.padEnd(22)}${marks}`);
  }
  console.log();
  if (!incomplete.length) {
    console.log('✅ 全部站台的四支 probe 都跑過了');
    return 0;
  }
  console.log(`⚠️  ${incomplete.length}/${sites.length} 站不完整：`);
  for (const r of incomplete) {
    console.log(`   ${r.slug} 缺 ${r.missing.map(m => m.name).join('、')}`);
  }
  console.log('\n補齊：node probe-all.mjs --all');
  return 1;
}

const args = process.argv.slice(2);
if (args.includes('--check')) {
  process.exit(report());
} else if (args.includes('--all')) {
  const force = args.includes('--force');
  const results = [];
  for (const s of listSites()) results.push(await probeSite(s, { force }));
  const bad = results.filter(r => !r.ok);
  console.log('\n' + '='.repeat(50));
  console.log(`完成 ${results.length} 站，失敗 ${bad.length} 站`);
  for (const b of bad) console.log(`  ✗ ${b.slug}: ${b.failed.map(f => f.probe).join('、')}`);
  process.exit(bad.length ? 1 : 0);
} else {
  const slug = args.find(a => !a.startsWith('--'));
  if (!slug) {
    console.log('用法：node probe-all.mjs <slug> [--force] | --all | --check');
    process.exit(1);
  }
  const r = await probeSite(slug, { force: args.includes('--force') });
  process.exit(r.ok ? 0 : 1);
}
