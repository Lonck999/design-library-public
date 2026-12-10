#!/usr/bin/env node
/* 2026-10-05 把本次的判定寫進 captures/ua-carousel/meta.json 的 note
 *
 * 🔴 G-143 的教訓：否決／判定記錄只存在於 meta.json 的 note 欄位，
 *    而換 slug 就會繞過它。所以「為什麼這個站可以做」也要寫在同一個地方 ——
 *    下一個人（或下一個我）查 check_prior_verdict.py 時才看得到完整判定。
 *
 * ⚠️ 只改 note，其餘欄位（含 capturedAt / stats / sampleHealth）一律不動。
 */
import { readFile, writeFile } from 'node:fs/promises';

const P = 'captures/ua-carousel/meta.json';
const m = JSON.parse(await readFile(P, 'utf8'));
const before = JSON.stringify(m);

m.note = [
  '[判定：通過]',
  'chrome.dev/carousel 官方 CSS carousel 展示庫（horizontal/cards）。',
  'bundle = bundles/snap-compass（ua-generated-ui 2/2，第 1 份是 utilitybend→agent-reel）。',
  '',
  '【G-133/G-143 判定：是可取用的 UI 語言，不是規格示範夾具】',
  'AGENT-LESSONS G-133 記著 view-transitions.chrome.dev 曾被否決為「官方示範夾具」，',
  '同家族所以用同一把尺重量（scripts/_uc-fixture-2026-10-05.mjs）：',
  '規格示範類 class（anchor/target/demo/example/fake/boxN）0 個；',
  '語意結構 5 個 article / 1 dialog / 1 nav / 5 figure / 5 h2；',
  '0 個自訂元素、0 shadowRoot；332 條規則、8 @layer、4 @container、4 @supports、',
  '2 個 forced-colors 區塊；24 個內頁共用同一份第一方 CSS、0 iframe；',
  '::scroll-marker 的 content 實測讀出真實投影片名（Cyber Jumper / Jam Strut …）',
  '而不是 box1/box2 ⇒ 判定為可取用的 UI 語言。',
  '⚠️ 但 body 文案確實是 lorem ipsum（4 處），所以 bundle 的範例頁改用自寫中文文案。',
  '',
  '【🔴 G-7 來源污染：已實測並框限範圍】',
  'scripts/_uc-openprops-2026-10-05.mjs 拿 unpkg 的 Open Props 正本逐一比對：',
  '602 個自訂屬性有 555 個（92%）是 Open Props 預設，第一方僅 47 個；',
  '25 組 keyframes 有 23 組借來的；accent #663399 就是 rebeccapurple。',
  '⇒ 與被否決的 valtown 同型（272/283 是 Tailwind 預設），',
  '所以色票與動畫一律不當識別度，bundle 的 colors.css 逐項標 [繼承]/[第一方]。',
  '✅ 反向實測：七個機制關鍵字（scroll-button/scroll-marker/scroll-marker-group/',
  'anchor-name/position-anchor/target-current/scroll-state）在 Open Props 命中 0',
  '⇒ 機制層 100% 第一方，那才是本份成立的理由。',
  '',
  '【實測（CDP，非讀 CSS 推論）】',
  '_uc-live-2026-10-05.mjs：9 個 UA 偽元素真的算繪（方向鍵 44x44、圓點 14x14）；',
  'unsupported banner 實測 display:none（本機 Chrome 154 > 站方要求的 135+）；',
  'DOM 裡 0 顆輪播按鈕（37 個按鈕候選全是導覽連結與 logo）。',
  '_uc-end-2026-10-05.mjs：disabled 兩個方向都量到端點 ——',
  '起點 251/2411 left=not-allowed/.25 right=pointer/1；',
  '逐步 scrollBy 到底 2161/2411 後完全對調。',
  '⚠️ 第一次用 scrollLeft=scrollWidth 跳到底被 snap mandatory 拉回 2144/2411',
  '（沒真的到底），只量那次會誤判機制不成立 → 已記 G-162。',
  '',
  '【preflight 兩條 WARN 的判定】',
  'WARN① 按鈕樣本 2 個（<5）：不是 G-7 的 shadow DOM 漏抓。',
  '實測 37 個按鈕候選、0 自訂元素、0 shadowRoot ——',
  '樣本少是本分類的正確現象（真控件是偽元素，沒有 DOM 節點）。',
  'WARN② 1 個按鈕對比 3.67：🔴 誤報。那顆是站方 SVG logo 的 <a>，',
  'innerText 為空字串，文字全來自 SVG <title>/<desc> 的無障礙名稱 ⇒',
  '畫面上沒有任何文字，沒有文字對比可言。',
  '根因是 extract.mjs 用 textContent 取樣，已記 KNOWN-ISSUES 2026-10-05 OPEN。',
  '⚠️ status.mjs 仍會印這條 warning —— 那是誤報不是未處理的問題。',
].join('\n');

if (JSON.stringify({ ...m, note: JSON.parse(before).note }) !== before) {
  console.error('🔴 除了 note 以外還有欄位被改動，中止');
  process.exit(1);
}

await writeFile(P, JSON.stringify(m, null, 1) + '\n', 'utf8');
console.log('✓ note 已更新，其餘欄位未動');
console.log(`  note 長度 ${m.note.length} 字`);
