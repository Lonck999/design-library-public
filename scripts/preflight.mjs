#!/usr/bin/env node
/**
 * preflight.mjs —— 寫 DESIGN.md 之前的強制關卡
 *
 * ## 為什麼存在（2026-09-09 建立，AGENT-LESSONS G-30）
 *
 * 這個 repo 的規範一直都寫得很清楚：
 *   - README 第 40 行紅字：「四支 probe 缺一支就不算擷取完成」
 *   - AGENT-LESSONS 開頭：「產出 DESIGN.md 前必讀本檔」
 *   - G-3：「draft.json 的 warnings 是待辦，不是雜訊」
 *   - G-7：「按鈕 <5 或卡片 <3 → 停下來查，不要往下做」
 *
 * 但 2026-09-09 拆 omnira 時，這四條**同時被跳過**，
 * 而且交付的報告讀起來完全正常（宣稱「四頁全查」，實際四支 probe 一支沒跑）。
 *
 * 根因不是「規範寫得不夠清楚」，是**規範只存在於文件裡，沒有東西在擋**。
 * 這正是 G-12 那句「能力寫好了不等於能力被使用，沒進流程的步驟等於不存在」
 * 的第 N 次發作 —— 前幾次的解法都是「再寫一條規範」，所以它會再犯。
 *
 * 本支的定位：**把那些規範變成 exit code。**
 *
 * ## 用法
 *
 *   node preflight.mjs <slug>        # 檢查單一站
 *   node preflight.mjs --all         # 檢查全庫
 *   node preflight.mjs <slug> --json # 機器可讀（給 cron / handoff 用）
 *
 * exit 0 = 可以往下寫 DESIGN.md
 * exit 1 = 有 BLOCK 等級問題，先處理
 *
 * ## 檢查項目
 *
 * | 等級 | 意義 |
 * |---|---|
 * | BLOCK | 資料不完整或已知會污染產出，**不可往下做** |
 * | WARN  | 需要人工判斷，可以往下做但 DESIGN.md 必須寫明處置 |
 * | INFO  | 現況說明 |
 *
 * ⚠ 本支**只讀不改**。它不會幫你補跑 probe，因為「自動補跑」會讓人
 *   養成不看報告的習慣 —— 那又回到 G-30 的老路。
 */

import { readFile, readdir } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const CAPTURES = path.join(ROOT, 'captures');
const SYSTEMS = path.join(ROOT, 'systems');

const C = { g:'\x1b[32m', y:'\x1b[33m', r:'\x1b[31m', d:'\x1b[2m', b:'\x1b[1m', x:'\x1b[0m' };
const argv = process.argv.slice(2);
const JSON_OUT = argv.includes('--json');
const log = (...a) => { if (!JSON_OUT) console.log(...a); };

/* ============================================================
   共用讀取器（G-33）
   ------------------------------------------------------------
   G-33：我曾用猜的欄位名（`changes` / `breakpoints`）掃全庫，
   實際欄位是 `effectiveBreakpoints`，於是每一份都讀到 0，
   當場把「2 份受影響」誤判成「29 份全庫壞掉」。

   結構性的解法不是「下次記得看清楚」，是**只留一個入口**：
   任何人要讀 probe 產出，都必須經過這裡，欄位名只寫在這一個檔案。
   ============================================================ */
export const PROBES = {
  'page-patterns': {
    label: '多頁面版面',
    /** 🔴 pages:[] 是**有效結果**（G-9）——單頁式網站／本機單檔本來就沒有內頁。
        第一版我寫成「pages > 0 才算有效」，於是把 css-glass、neumorphism-io、
        snes-devlog 三份好資料標成 BLOCK（G-16：把好的報成壞的）。
        判準跟 interactive 一樣：看 probedAt，不看陣列長度。 */
    read: d => {
      const n = d.pages?.length ?? 0;
      if (d.probedAt) {
        return { ok: true, n,
                 detail: n ? `${n} 個頁面樣式` : `0 個（${d.note ?? '無說明'}）` };
      }
      if (n > 0) {
        return { ok: true, n, stale: true,
                 detail: `${n} 個頁面樣式（舊格式，無 probedAt）` };
      }
      return { ok: false, n: 0, stale: true,
               detail: '舊格式且 pages 為空，分不出「沒跑過」與「真的沒內頁」，請重跑' };
    }
  },
  'interactive': {
    label: '互動元件',
    /** ⚠ found:[] 是**有效結果**（G-9）——純靜態頁本來就沒有。
        判斷「有沒有跑過」看 probedAt，不看 found 的長度。

        🔴 但 probedAt 是後來才加的欄位，全庫 34 份有 16 份是舊格式。
        只看 probedAt 會把 supabase(found=14)、linear(found=12) 這種
        明顯跑過的判成「沒跑過」——**把好的報成壞的**（G-16）。
        所以：有 found 就是跑過；沒有 probedAt 只代表格式舊，標 stale 建議重跑。 */
    read: d => {
      const n = d.found?.length ?? 0;
      if (d.probedAt) {
        return { ok: true, n,
                 detail: n ? `${n} 個元件` : `0 個（${d.note ?? '無說明'}）` };
      }
      if (n > 0) {
        return { ok: true, n, stale: true,
                 detail: `${n} 個元件（舊格式，無 probedAt）` };
      }
      /* found=0 且沒有 probedAt → 真的分不出「沒跑過」與「跑了沒東西」 */
      return { ok: false, n: 0, stale: true,
               detail: '舊格式且 found 為空，分不出「沒跑過」與「真的沒有」，請重跑' };
    }
  },
  'responsive': {
    label: 'RWD 斷點',
    /** status 由 probe-responsive 寫入（G-32）。
        舊檔沒有這個欄位 → 視為「無法判斷」，要求重跑。 */
    read: d => {
      if (!('status' in d)) return { ok: false, n: 0, stale: true,
        detail: '舊格式（無 status 欄位），分不出「真的沒斷點」與「空殼」，請重跑' };
      return { ok: true, n: d.effectiveBreakpoints?.length ?? 0,
               detail: d.status === 'ok'
                 ? `${d.effectiveBreakpoints.length} 個有效斷點`
                 : `${d.status}（${d.note}）` };
    }
  },
  'theme-modes': {
    label: '雙主題',
    read: d => ({ ok: 'dualTheme' in d,
                  n: d.dualTheme ? 2 : 1,
                  detail: d.dualTheme ? '雙主題' : '單一主題' })
  }
};

async function readJSON(p) {
  try { return JSON.parse(await readFile(p, 'utf8')); }
  catch { return null; }
}

/* ============================================================
   檢查項
   ============================================================ */
async function checkSite(slug) {
  const dir = path.join(CAPTURES, slug);
  const issues = [];
  const add = (level, rule, msg, fix) => issues.push({ level, rule, msg, fix });

  if (!existsSync(dir)) {
    add('BLOCK', 'capture', `captures/${slug}/ 不存在`,
        `node capture.mjs <url> --slug ${slug} --style <分類> --note "理由"`);
    return { slug, issues };
  }

  /* --- 1. capture 基本檔案 --------------------------------- */
  const meta = await readJSON(path.join(dir, 'meta.json'));
  const computed = await readJSON(path.join(dir, 'computed.json'));
  if (!meta || !computed) {
    add('BLOCK', 'capture', 'meta.json 或 computed.json 缺失或損毀',
        `node capture.mjs ${meta?.sourceUrl ?? '<url>'} --slug ${slug}`);
    return { slug, issues };
  }

  /* --- 1.5 被否決 / 臨時用途的 capture 一律跳過 ------------------
     🔴 preflight 的用途是「寫 DESIGN.md 之前擋下不完整的擷取」。
     但有些 capture 從一開始就不會往下寫：
       am-btn-probe  臨時比對用（測元件展示頁的樣本數是否優於首頁）
       charm-cli     實測與預期風格不符，改標 unclassified
       excalidraw    G-14 否決：識別度不在 CSS 層，擷取器抓不到
     這些沒有 probe 是**正確狀態**，不是缺陷。
     舊版把它們算成 BLOCK，於是 `--all` 的結果永遠不會綠 ——
     報表一旦「永遠有紅字」，人就會開始略過它，等於失去把關作用。
     （2026-09-09：寫 preflight 當天就知道這個缺口，卻留到現在才修。
       這正是 G-16 附帶條款要防的：偵測器自己的雜訊會淹掉真訊號。） */
  if (meta.style === 'unclassified') {
    add('INFO', 'capture', `style=unclassified —— 不往下寫 DESIGN.md，略過後續檢查`,
        meta.note ? `原因：${meta.note}` : '若要改為正式擷取，先在 meta.json 標上風格分類');
    return { slug, issues };
  }

  /* --- 2. 四支 probe（README 紅字，G-30 的主戰場）----------- */
  for (const [file, spec] of Object.entries(PROBES)) {
    const p = path.join(dir, `${file}.json`);
    if (!existsSync(p)) {
      add('BLOCK', 'probe', `${spec.label}：沒跑過（${file}.json 不存在）`,
          `node probe-all.mjs ${slug}`);
      continue;
    }
    const d = await readJSON(p);
    if (!d) {
      add('BLOCK', 'probe', `${spec.label}：${file}.json 損毀`,
          `node probe-all.mjs ${slug}`);
      continue;
    }
    const r = spec.read(d);
    if (!r.ok) {
      add(r.stale ? 'WARN' : 'BLOCK', 'probe',
          `${spec.label}：${r.detail}`, `node probe-all.mjs ${slug}`);
    } else if (r.stale) {
      /* 資料有效但格式舊：可以往下做，但建議重跑補齊欄位。
         🔴 不可標 BLOCK —— 那會把 supabase(14 個元件) 這種好資料擋掉（G-16）。 */
      add('WARN', 'probe', `${spec.label}：${r.detail}`,
          `資料可用，但欄位不完整。有空重跑補齊：node probe-all.mjs ${slug}`);
    } else {
      add('INFO', 'probe', `${spec.label}：${r.detail}`);
    }
  }

  /* --- 3. 樣本健康度（G-7 來源污染）------------------------ */
  const sh = meta.sampleHealth ?? {};
  const nBtn = sh.buttons ?? 0, nCard = sh.cards ?? 0;
  if (nBtn < 5) {
    add('WARN', 'sample', `按鈕樣本只有 ${nBtn} 個（<5）`,
        'G-7：可能是 Web Components / shadow DOM，真元件沒被抓到。' +
        '看 page.html 有沒有帶連字號的自訂標籤，並確認抽到的 cls 不是第三方');
  }
  if (nCard < 3) {
    add('WARN', 'sample', `卡片樣本只有 ${nCard} 個（<3）`,
        'G-7：先查證「原站真的沒有卡片」再寫進 DESIGN.md。' +
        `查法：grep -c "<article" captures/${slug}/page.html`);
  }

  /* --- 4. 第三方污染跡象（本次 omnira 新增）---------------- */
  const DIRTY = ['mkto', 'geo-', 'onetrust', 'intercom', 'truste',
                 '__framer-editorbar', 'framer-badge', 'w-webflow-badge'];
  const btnCls = (computed.buttons ?? []).map(b => b.cls ?? '').join(' ');
  const hit = DIRTY.filter(d => btnCls.includes(d));
  if (hit.length) {
    add('WARN', 'contamination', `按鈕樣本含第三方類名：${hit.join(', ')}`,
        'G-7：那些樣本不是這個站的設計，寫 DESIGN.md 前先剔除');
  }
  /* 瀏覽器預設連結藍 = 抓到第三方徽章（omnira 實例） */
  const a = computed.typography?.elements?.a;
  if (a && /rgb\(0,\s*0,\s*238\)/.test(a.color ?? '')) {
    add('WARN', 'contamination',
        `typography.elements.a 是瀏覽器預設連結藍 rgb(0,0,238)`,
        '那不可能是誰的品牌色 —— 多半抓到第三方徽章（Framer/Webflow 浮水印）。' +
        '該組 typography 與 accent 候選一併作廢');
  }

  /* --- 5. draft 的 warnings（G-3）-------------------------- */
  const draft = await readJSON(path.join(SYSTEMS, slug, 'draft.json'));
  if (!draft) {
    add('BLOCK', 'extract', 'draft.json 不存在（還沒 extract）',
        `node extract.mjs ${slug}`);
  } else {
    for (const w of draft.warnings ?? []) {
      add('WARN', 'draft-warning', `draft warning：${w}`,
          'G-3：每一條 warning 都要處理掉，或在 DESIGN.md 明寫為何忽略');
    }
    for (const n of draft.signature?.notes ?? []) {
      if (/framer|webflow|wix|squarespace|editorbar/i.test(n)) {
        add('WARN', 'contamination', `signature note 疑似建置器污染：${n.slice(0, 60)}…`,
            '查 animationRules 的選擇器：#__framer-editorbar-* 是編輯器 UI，不是這個站');
      }
    }
  }

  return { slug, issues };
}

/* ============================================================
   輸出
   ============================================================ */
function render(results) {
  let blocked = 0;
  let skipped = 0;
  for (const { slug, issues } of results) {
    const b = issues.filter(i => i.level === 'BLOCK');
    const w = issues.filter(i => i.level === 'WARN');
    const i = issues.filter(i => i.level === 'INFO');
    if (b.length) blocked++;

    /* ⚠ 被否決的 capture 不能標「✓ 通過」——
       它的正確狀態是「不該往下寫」，而不是「檢查都過了可以往下寫」。
       兩者在畫面上必須看得出差別，否則會有人照著綠燈去寫 DESIGN.md。 */
    const isSkipped = issues.some(x => x.rule === 'capture' && x.msg.startsWith('style=unclassified'));
    if (isSkipped) skipped++;

    const badge = b.length ? `${C.r}✗ BLOCKED${C.x}`
                : isSkipped ? `${C.d}— 略過（非擷取標的）${C.x}`
                : w.length ? `${C.y}△ 可往下做，但有 ${w.length} 項要處置${C.x}`
                : `${C.g}✓ 通過${C.x}`;
    log(`\n${C.b}【${slug}】${C.x} ${badge}`);

    for (const x of i) log(`  ${C.d}· ${x.msg}${C.x}`);
    for (const x of w) {
      log(`  ${C.y}△ ${x.msg}${C.x}`);
      if (x.fix) log(`      ${C.d}↳ ${x.fix}${C.x}`);
    }
    for (const x of b) {
      log(`  ${C.r}✗ ${x.msg}${C.x}`);
      if (x.fix) log(`      ${C.d}↳ ${x.fix}${C.x}`);
    }
  }

  if (!JSON_OUT) {
    log('');
    if (blocked) {
      log(`${C.r}${C.b}✗ ${blocked}/${results.length} 份不可往下寫 DESIGN.md${C.x}`);
      log(`${C.d}  BLOCK 項全部處理完再跑一次。${C.x}`);
    } else {
      const usable = results.length - skipped;
      log(`${C.g}${C.b}✓ ${usable}/${usable} 份可以往下寫 DESIGN.md${C.x}`
          + (skipped ? `${C.d}（另有 ${skipped} 份標為 unclassified，非擷取標的）${C.x}` : ''));
      log(`${C.d}  ⚠ 但 WARN 不是可以無視 —— 每一條都要在 DESIGN.md 裡有交代（G-3）。${C.x}`);
      log(`${C.d}  ⚠ 還沒讀 AGENT-LESSONS.md 的話，現在讀（G-30）。${C.x}`);
    }
  }
  return blocked;
}

/* ---------- main ---------- */
let slugs = argv.filter(a => !a.startsWith('--'));
if (argv.includes('--all') || !slugs.length) {
  const d = await readdir(CAPTURES, { withFileTypes: true });
  slugs = d.filter(x => x.isDirectory()).map(x => x.name).sort();
}

log(`${C.b}preflight${C.x} ${C.d}— ${slugs.length} 份，寫 DESIGN.md 前的關卡${C.x}`);
const results = [];
for (const s of slugs) results.push(await checkSite(s));

const blocked = render(results);
if (JSON_OUT) console.log(JSON.stringify({ results, blocked }, null, 2));
process.exit(blocked ? 1 : 0);
