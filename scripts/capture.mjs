#!/usr/bin/env node
/**
 * capture.mjs — Design Library 搜集器
 *
 * 用途：抓取一個網頁的完整視覺證據，離線存檔供後續拆解。
 * 零外部相依（Node 內建 fetch / WebSocket + 本機 Chrome CDP）。
 *
 * 用法：
 *   node capture.mjs <url> --slug <名稱> --style <風格分類> [--note "選它的理由"]
 *   node capture.mjs --batch <清單.json>
 *
 * 產出（captures/<slug>/）：
 *   meta.json        來源網址、抓取時間、風格分類、理由、頁面標題
 *   page.html        算繪後的完整 DOM（非原始碼，是瀏覽器實際跑完的結果）
 *   styles.css       所有同源 stylesheet 的規則彙整
 *   computed.json    結構化視覺證據：配色、字體、按鈕、卡片、間距、圓角、陰影
 *   full.png         整頁截圖
 *   viewport.png     首屏截圖
 *   mobile.png       手機寬度截圖
 */

import { spawn } from 'node:child_process';
import { mkdir, writeFile, readFile } from 'node:fs/promises';
import { existsSync, rmSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const CAPTURES = path.join(ROOT, 'captures');
const CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const PORT = 9444 + Math.floor(Math.random() * 400);

/* ============================================================
   極簡 CDP 客戶端
   ============================================================ */
class CDP {
  constructor() {
    this.id = 0; this.pending = new Map(); this.ws = null; this.proc = null;
    this.closed = false; this.hooked = false;
  }

  /**
   * 啟動 Chrome。
   *
   * @param {object} opts
   *   opts.attachPort   接上「已經在跑」的 Chrome（不自己啟動）。
   *                     用於登入牆後面的頁面 —— 沿用使用者已登入的分頁。
   *   opts.userDataDir  指定設定檔目錄（登入狀態會保留在這裡）。
   *   opts.headful      顯示視窗，讓使用者手動登入。
   *
   * ⚠ 三種模式的取捨：
   *   預設（拋棄式 profile）  乾淨、可重複，但進不去要登入的頁面
   *   userDataDir + headful   使用者登入一次，之後可重複使用，不碰主 Chrome
   *   attachPort              接上主 Chrome，但需要使用者用除錯埠重啟它
   */
  async launch(opts = {}) {
    /* --- 模式 A：接上已在跑的 Chrome --- */
    if (opts.attachPort) {
      this.port = opts.attachPort;
      this.attached = true;
      const r = await fetch(`http://127.0.0.1:${this.port}/json/version`).catch(() => null);
      if (!r || !r.ok) {
        throw new Error(
          `連不上 127.0.0.1:${this.port} 的 Chrome。\n` +
          `      請先關掉 Chrome，再用除錯埠開啟：\n` +
          `      open -a "Google Chrome" --args --remote-debugging-port=${this.port}`
        );
      }
      const ver = await r.json();
      this.wsUrl = ver.webSocketDebuggerUrl;
      /* 🔴 attached 模式也要掛 —— 它不殺瀏覽器，但要關 WebSocket。
         不掛的話 `#unhook` 在 batch 模式裡會少一次配對。 */
      this.#hook();
      return ver;
    }

    /* --- 模式 B/C：自己啟動 --- */
    const profile = opts.userDataDir || `/tmp/dl-capture-${Date.now()}`;
    this.profile = profile;
    this.persistProfile = !!opts.userDataDir;   // 指定的目錄不要刪
    this.port = opts.port || PORT;

    const args = [
      '--disable-gpu', '--no-sandbox',
      `--remote-debugging-port=${this.port}`,
      `--user-data-dir=${profile}`,
      '--no-first-run', '--disable-extensions', '--disable-sync',
      '--disable-background-networking', '--disable-features=Translate',
      '--hide-scrollbars', '--mute-audio',
      '--window-size=1440,900',
      'about:blank'
    ];
    /* headful 模式要看得見視窗才能手動登入 */
    if (!opts.headful) args.unshift('--headless=new');

    this.proc = spawn(CHROME, args, { stdio: 'ignore', detached: true });

    /* 🔴 spawn 的**下一行**就掛 handler —— 不可以等到啟動成功之後。
       下面的等待迴圈最長 25 秒，中途被殺／逾時的話 Chrome 已經起來了，
       而那正是最容易洩漏的窗口（工具呼叫逾時就發生在這裡）。 */
    this.#hook();

    const t0 = Date.now();
    let ver;
    while (Date.now() - t0 < 25000) {
      try {
        const r = await fetch(`http://127.0.0.1:${this.port}/json/version`);
        if (r.ok) { ver = await r.json(); break; }
      } catch {}
      await sleep(300);
    }
    if (!ver) throw new Error('Chrome CDP 啟動逾時');

    this.ws = new WebSocket(ver.webSocketDebuggerUrl);
    await new Promise((res, rej) => {
      this.ws.onopen = res;
      this.ws.onerror = () => rej(new Error('CDP WebSocket 連線失敗'));
    });
    this.ws.onmessage = (e) => {
      const m = JSON.parse(e.data);
      if (m.id && this.pending.has(m.id)) {
        const { res, rej } = this.pending.get(m.id);
        this.pending.delete(m.id);
        m.error ? rej(new Error(m.method + ': ' + JSON.stringify(m.error))) : res(m.result);
      }
    };
    return ver.Browser;
  }

  send(method, params = {}, sessionId) {
    return new Promise((res, rej) => {
      const msg = { id: ++this.id, method, params };
      if (sessionId) msg.sessionId = sessionId;
      this.pending.set(msg.id, { res, rej });
      this.ws.send(JSON.stringify(msg));
      setTimeout(() => {
        if (this.pending.has(msg.id)) {
          this.pending.delete(msg.id);
          rej(new Error(`${method} 逾時`));
        }
      }, 60000);
    });
  }

  async newPage() {
    const { targetId } = await this.send('Target.createTarget', { url: 'about:blank' });
    const { sessionId } = await this.send('Target.attachToTarget', { targetId, flatten: true });
    await this.send('Page.enable', {}, sessionId);
    await this.send('Runtime.enable', {}, sessionId);
    await this.send('DOM.enable', {}, sessionId);
    await this.send('CSS.enable', {}, sessionId);
    return sessionId;
  }

  async eval(sessionId, expr) {
    const r = await this.send('Runtime.evaluate', {
      expression: expr, returnByValue: true, awaitPromise: true
    }, sessionId);
    if (r.exceptionDetails) {
      throw new Error('頁面 JS 錯誤: ' + (r.exceptionDetails.exception?.description || '').slice(0, 300));
    }
    return r.result.value;
  }

  close() {
    /* 🔴 冪等：exit handler、訊號、finally 都會呼叫它，重複呼叫必須無害。 */
    if (this.closed) return;
    this.closed = true;

    try { this.ws?.close(); } catch {}

    /* ⚠ 接上使用者自己的 Chrome 時絕對不能殺掉它 —— 那會關掉他所有分頁。
       只有自己 spawn 出來的才負責回收。

       🔴 **這是第二道防線，不是唯一防線。** 2026-09-17 實測確認：
       attached 模式下 `this.proc` 是 `null`，所以就算拿掉這個 return，
       `process.kill(-this.proc.pid)` 也會拋 TypeError 並被 catch 吞掉
       —— 瀏覽器仍然活著。
       ⚠️ 正因為如此，`_inject-cdp-cleanup.sh` 植入「attached 也殺」時
       **39/39 照樣全綠** —— 那不是測試漏了，是那個植入在現況下無害。
       🔴 但這個 guard 必須留著：哪天有人給 attached 模式補上 `this.proc`
       （例如改成也能接自己起的瀏覽器），它就是唯一的防線。 */
    if (this.attached) { this.#unhook(); return; }

    try { process.kill(-this.proc.pid, 'SIGKILL'); } catch { try { this.proc?.kill('SIGKILL'); } catch {} }

    /* 🔴 profile 目錄也要刪 —— `persistProfile` 在 2026-09-17 之前就設好了，
       但**從來沒有任何地方讀它**，於是每次拋棄式 profile 都留在 /tmp。
       那天清出 845 MB（16 個目錄），最舊的躺了 12 天。
       ⚠ 刪之前重驗 `/tmp/` 前綴：`rmSync(recursive)` 刪對與刪錯的輸出
       完全一樣（都是沒有輸出）。 */
    if (!this.persistProfile && this.profile?.startsWith('/tmp/')) {
      try { rmSync(this.profile, { recursive: true, force: true }); } catch {}
    }
    this.#unhook();
  }

  /* ============================================================
     🔴 行程結束時的保險（2026-09-17 加）

     `close()` 原本只在 `finally` 裡被呼叫 —— 而 **node 行程被殺時
     `finally` 不會跑**。加上 `detached: true`（為了能 kill 整個 group），
     於是任何非正常結束都留下一個永生的 headless Chrome：
     工具呼叫逾時、gateway 重啟、Ctrl-C、未捕捉的例外。

     ⚠️ 而它完全靜默 —— 成果檔案照樣產出，只有記憶體與 /tmp 在背後長大。
     2026-09-17 發現時已累積 **75 個 Chrome 行程、5 組瀏覽器、
     RSS 上限 10.7 GB、最久活了 12 天**，5 個 CDP port 全部還在 200 回應。

     🔴 `exit` 事件裡**只能跑同步程式碼**（所以用 `rmSync` 不是 `rm`）。
     SIGINT/SIGTERM 要自己 `process.exit()`，否則裝了 handler 反而
     會讓 Ctrl-C **失效**（預設行為被蓋掉）。

     ⚠️ 這是腳本層的保險，**不取代** `headless_chrome_reaper.py`
     （每日 06:00）—— 那支撿的是「連 handler 都來不及跑」的情況
     （SIGKILL、斷電、OOM）。兩層解不同的失效模式。
     ============================================================ */
  #hook() {
    if (this.hooked) return;
    this.hooked = true;
    this.onExit = () => this.close();
    this.onSignal = (sig) => { this.close(); process.exit(sig === 'SIGINT' ? 130 : 143); };
    process.on('exit', this.onExit);
    process.on('SIGINT', this.onSignal);
    process.on('SIGTERM', this.onSignal);
    process.on('SIGHUP', this.onSignal);
  }

  /* 解除監聽，否則 batch 模式連開多個 CDP 時會累積 listener
     並觸發 node 的 MaxListenersExceededWarning。 */
  #unhook() {
    if (!this.hooked) return;
    this.hooked = false;
    try {
      process.off('exit', this.onExit);
      process.off('SIGINT', this.onSignal);
      process.off('SIGTERM', this.onSignal);
      process.off('SIGHUP', this.onSignal);
    } catch {}
  }
}

const sleep = ms => new Promise(r => setTimeout(r, ms));

/* ============================================================
   注入頁面的擷取腳本
   在瀏覽器內執行，回傳結構化的視覺證據
   ============================================================ */
const EXTRACTOR = `(() => {
  const V = (el, p) => getComputedStyle(el).getPropertyValue(p);
  const vis = el => {
    const r = el.getBoundingClientRect();
    const s = getComputedStyle(el);
    return r.width > 1 && r.height > 1 && s.display !== 'none' &&
           s.visibility !== 'hidden' && parseFloat(s.opacity) > 0.05;
  };

  /* ⚠⚠ 第三方元件排除（2026-08-28 ibm 事故後新增，最重要的一道過濾）

     踩到什麼：擷取 ibm.com 時，地區切換 modal（.geo-btn）與 Marketo 訂閱表單
     （.mktoButton）蓋在畫面上。抽到的 3 個按鈕**全部**來自這兩個第三方元件，
     IBM 自己的按鈕一個都沒抽到 —— 它們被 modal 遮住了。

     後果不只是漏抓，是**寫錯**：
       · Marketo 的 padding「14px 63px 14px 15px」被當成 Carbon 的排版簽名寫進 README
         （那顆按鈕的字型是 Helvetica、圓角 4px，兩項都不是 IBM 的）
       · modal Cancel 鍵的 #393939 被當成「Carbon 的次要按鈕底色」寫成 token

     為什麼後面的驗證抓不到：verify.mjs / audit-render.mjs 驗的是
     **bundle 內部一致性**，不驗「這些值是不是真的來自原站的設計系統」。
     來源污染在下游是驗不出來的，只能在這裡擋。

     判準：只排除**明確可辨識的第三方 widget**，不做模糊猜測。
     寧可漏擋一個，不可誤殺原站元件。 */
  const THIRD_PARTY_SEL = [
    // 行銷自動化 / 表單
    '[class*="mkto" i]', '[id*="mkto" i]', '[class*="marketo" i]',
    '[class*="hs-form" i]', '[class*="hubspot" i]', '[class*="pardot" i]',
    // 地區 / 語系切換彈窗（ibm 的 .geo-btn 就是這類）
    '[class*="geo-" i]', '[class*="region-select" i]', '[class*="country-select" i]',
    '[class*="locale-modal" i]',
    // 客服 / 聊天機器人
    '[class*="chat" i]', '[id*="chat" i]', '[class*="messenger" i]',
    '[class*="intercom" i]', '[class*="drift" i]', '[class*="zendesk" i]',
    '[class*="livechat" i]', '[class*="watson" i]', '[class*="tawk" i]',
    // cookie / 同意（有些沒被前面的關閉流程清掉）
    '[class*="cookie" i]', '[id*="cookie" i]', '[class*="consent" i]',
    '[class*="gdpr" i]', '[class*="onetrust" i]', '[id*="onetrust" i]',
    // 其他常見嵌入
    '[class*="recaptcha" i]', '[class*="addthis" i]', '[class*="sharethis" i]',
    '[class*="trustpilot" i]', '[class*="disqus" i]',
    // 廣告聯播（2026-08-28：css-glass 的 .af-link 是 Adfinity 廣告，
    // 被當成該站的按鈕抽走一個樣本名額）
    // ⚠ 不要用 '[class*="-ad-"]' 這種短片段 —— 實測會命中 vue-conf-tw 的
    //   Tailwind class「items-center justify-center border」（...d- 前面剛好接 a），
    //   把真按鈕誤殺。廣告 class 要用夠長、夠特異的名稱。
    '[class*="af-link" i]', '[class*="adsbygoogle" i]', '[id*="carbonads" i]',
    '[class*="carbonads" i]', '[class*="advertisement" i]', '[class*="sponsored" i]'
  ].join(',');

  const thirdPartyHits = [];

  /* ⚠ CSS Modules / styled-components 的雜湊 class 是**第一方**的訊號。
     2026-08-29 事故：Linear 的 qM9FAa_chatInput / KFZpfa_chatBox / GkoSzG_chat
     被 [class*="chat"] 命中而排除，但它們是 Linear 產品 demo 裡的聊天介面 ——
     class 名是 Linear 自己的 CSS Modules 格式（[hash]_[name]），
     不是 Intercom / Drift 那種第三方腳本注入的名字。

     這是本檔記過的同一個誤殺模式（carbon-enterprise 那節：
     [class*="chat"] 命中 IBM body 的 unified-chat-theme-light → 全站 0 個）。
     那節的結論「擋型態不對的東西，不是擋數量／名字異常的東西」是對的，
     只是實作沒跟上。

     判準：一個 class 若長得像建置工具產生的雜湊，就是這個站自己編譯出來的，
     第三方腳本不會用宿主站的 CSS Modules 命名空間。
       · [hash]_[name]  Linear / Next.js CSS Modules：qM9FAa_chatInput
       · [name]__[hash] 常見 CSS Modules 變體：chatBox__2fXq1
       · sc-[hash]      styled-components：sc-bdVaJa
     只要元素**自己**帶這種 class，就視為第一方，不排除。

     ⚠ 雜湊必須「混合大小寫或含數字」才算數。實測 zendesk_chat 會命中
       單純的 [a-z]+_[a-z]+ 規則而被誤放行 —— 真的雜湊是隨機字元，
       不會是一個純小寫英文單字。這條約束是誤殺與漏擋的分界線。
       ⚠ 本段位於 page.evaluate 的模板字串內，註解裡不可出現反引號。 */
  const looksHash = s => /[A-Z]/.test(s) && /[a-z]/.test(s) || /\d/.test(s) && /[A-Za-z]/.test(s);
  const FIRST_PARTY_HASH = [
    // [hash]_[name]：qM9FAa_chatInput —— hash 段必須像雜湊
    { re: /(^|\s)([A-Za-z0-9]{5,8})_[A-Za-z][A-Za-z0-9]*(\s|$)/, g: 2 },
    // [name]__[hash]：chatBox__2fXq1、Nav_wrapper__3xK9a（Next.js 常見）
    { re: /(^|\s)[A-Za-z][A-Za-z0-9_]*__([A-Za-z0-9]{5,})(\s|$)/, g: 2 },
    // styled-components：sc-bdVaJa
    { re: /(^|\s)sc-([A-Za-z0-9]{6,})(\s|$)/, g: 2 },
  ];
  const looksFirstParty = el => {
    const cls = typeof el.className === 'string' ? el.className : '';
    if (!cls) return false;
    return FIRST_PARTY_HASH.some(({ re, g }) => {
      const m = cls.match(re);
      return m && looksHash(m[g]);
    });
  };

  const isThirdParty = el => {
    /* ⚠ 命中祖先還不夠，必須確認那個祖先是「widget 級」而不是「頁面級」。

       2026-08-28 第一次修完就踩到：IBM 的 body 帶 class
       unified-chat-theme-light，被 [class*="chat"] 命中 →
       所有元素的祖先都是第三方 → **抽到 0 個按鈕、0 張卡片**，
       比原本的污染更糟。

       判準：命中的容器若佔據頁面過大面積（>60% 寬 且 >50% 高），
       或本身就是 body/html，那它是版面容器不是 widget，不算數。 */
    if (looksFirstParty(el)) return false;   // ⚠ 見上方 FIRST_PARTY_HASH
    const hit = el.closest(THIRD_PARTY_SEL);
    if (hit) {
      const tag = hit.tagName;
      if (tag === 'BODY' || tag === 'HTML' || tag === 'MAIN') return false;
      if (looksFirstParty(hit)) return false;   // 命中的容器本身就是第一方元件
      const hr = hit.getBoundingClientRect();
      const tooBig = hr.width > innerWidth * 0.6 && hr.height > innerHeight * 0.5;
      if (!tooBig) {
        const cls = (typeof hit.className === 'string' ? hit.className : '') || hit.id || tag;
        thirdPartyHits.push(cls.slice(0, 60));
        return true;
      }
      // 過大 → 當成版面容器，繼續往上找更精確的 widget 命中（不遞迴，直接放行）
    }
    if (el.tagName === 'IFRAME') return true;
    return false;
  };

  /* ⚠⚠ Shadow DOM 穿透（2026-08-28 ibm 事故的真正根因）

     踩到什麼：ibm.com 的按鈕是 Web Components —— <c4d-button>、
     <c4d-button-group-item>，樣式活在 shadow root 裡。
     原本的選擇器是 'button, a, [role=button], [class*="btn"], [class*="cta"]'，
     custom element **一個都不符合**（不是 button、沒有 role、class 沒有 btn/cta）。

     結果：真按鈕從頭到尾沒被選中過 → 候選清單只剩地區 modal 與 Marketo 表單
     → 那三個「長得像按鈕」→ 被當成 IBM 的設計寫進 token 和 README。

     **這比 modal 遮擋嚴重得多**：遮擋還會隨頁面狀態變化，
     custom element 抓不到是結構性的 —— 任何用 Web Components 的站
     （IBM Carbon、Adobe Spectrum、Salesforce Lightning、多數大型設計系統）
     都會靜默地抽到錯的東西。

     解法：遞迴走訪所有 shadowRoot，把裡面的元素一起納入候選。 */
  const deepQueryAll = (sel, root = document, out = [], depth = 0) => {
    if (depth > 12) return out;              // 防禦：避免病態深度導致卡死
    try { out.push(...root.querySelectorAll(sel)); } catch {}
    const hosts = root.querySelectorAll('*');
    for (const h of hosts) {
      if (h.shadowRoot) deepQueryAll(sel, h.shadowRoot, out, depth + 1);
    }
    return out;
  };

  /* custom element 判定：帶連字號的標籤名一律是自訂元素（HTML 規範強制）。
     這些即使沒有 role/class 線索，也可能是按鈕 —— 交給 looksLikeButton
     用視覺特徵決定，而不是在選擇器階段就把它們排除掉。 */
  const isCustomEl = el => el.tagName.includes('-');
  const norm = c => (c || '').trim();
  /* ⚠ 這整段是模板字串，會被序列化後丟進瀏覽器執行。
     字串裡的反斜線會被 Node 吃掉一層（\\( → \( ），所以正則跳脫非常容易寫錯。
     先前的 bug：/rgba\\(.../ 傳到瀏覽器變成 /rgba(.../，比對永遠失敗，
     所有 rgba(0,0,0,0) 都被當成不透明黑 —— 色彩統計、按鈕與卡片偵測全部失準。
     解法：完全不用正則，改用字串切割解析 alpha。 */
  const alphaOf = c => {
    if (!c) return 0;
    const s = String(c).trim();
    if (s === 'transparent') return 0;
    if (s.slice(0, 5).toLowerCase() === 'rgba(') {
      const parts = s.slice(5, s.indexOf(')')).split(',');
      return parts.length >= 4 ? parseFloat(parts[3]) : 1;
    }
    return 1;   // rgb() / hex / 具名色都視為不透明
  };
  const isTransparent = c => alphaOf(c) < 0.05;
  /* 圓角正規化：9999px / 3.3e7px / 50% 都代表「全圓」 */
  const normRadius = v => {
    const n = parseFloat(v);
    if (v === '50%' || (n >= 400 && !isNaN(n))) return 'pill/full';
    return v;
  };

  /* ---------- 1. 配色：依「首屏可見」的實際覆蓋面積加權 ----------
     只計入視窗內可見區域的交集面積，否則頁尾深色區塊會蓋過首屏主色 */
  const bgArea = new Map(), textCount = new Map(), borderCount = new Map();
  const all = Array.from(document.querySelectorAll('body *')).filter(vis).slice(0, 4000);
  const VW = window.innerWidth, VH = window.innerHeight;

  for (const el of all) {
    const s = getComputedStyle(el);
    const r = el.getBoundingClientRect();
    // 與首屏視窗的交集面積（元素可能只露出一部分）
    const iw = Math.max(0, Math.min(r.right, VW) - Math.max(r.left, 0));
    const ih = Math.max(0, Math.min(r.bottom, VH) - Math.max(r.top, 0));
    const area = iw * ih;
    if (area > 0 && !isTransparent(s.backgroundColor)) {
      bgArea.set(s.backgroundColor, (bgArea.get(s.backgroundColor) || 0) + area);
    }
    if (el.textContent && el.textContent.trim().length > 0 && el.children.length === 0) {
      textCount.set(s.color, (textCount.get(s.color) || 0) + 1);
    }
    if (parseFloat(s.borderTopWidth) > 0 && !isTransparent(s.borderTopColor)) {
      borderCount.set(s.borderTopColor, (borderCount.get(s.borderTopColor) || 0) + 1);
    }
  }
  const top = (m, n) => [...m.entries()].sort((a,b) => b[1]-a[1]).slice(0, n)
    .map(([value, weight]) => ({ value, weight: Math.round(weight) }));

  /* 保底：若子元素都沒有自己的背景（背景畫在 html/body 上），
     直接把 body/html 的實際背景色補進來，否則 backgrounds 會是空陣列 */
  const bodyBg = getComputedStyle(document.body).backgroundColor;
  const htmlBg = getComputedStyle(document.documentElement).backgroundColor;
  if (bgArea.size === 0) {
    const base = !isTransparent(bodyBg) ? bodyBg : (!isTransparent(htmlBg) ? htmlBg : null);
    if (base) bgArea.set(base, VW * VH);
  }

  /* ---------- 2. 字體與排版階層 ----------
     不能只用 querySelector(tag)：很多站（如 GDS）第一個 <p> 可能是隱藏的，
     或標題用 class 排版。改成取「該類元素中最具代表性的可見實例」 */
  const typo = {};
  const pickRepresentative = (sel) => {
    const els = Array.from(document.querySelectorAll(sel)).filter(vis)
      .filter(el => (el.textContent || '').trim().length > 0);
    if (!els.length) return null;
    // 取字最多的那個當代表（避免抓到空殼或圖示）
    return els.sort((a, b) =>
      (b.textContent || '').trim().length - (a.textContent || '').trim().length)[0];
  };
  const TAGS = {
    h1: 'h1', h2: 'h2', h3: 'h3', h4: 'h4',
    p: 'p', a: 'a', button: 'button', code: 'code', pre: 'pre',
    blockquote: 'blockquote', small: 'small', li: 'li'
  };
  for (const [key, sel] of Object.entries(TAGS)) {
    const el = pickRepresentative(sel);
    if (!el) continue;
    const s = getComputedStyle(el);
    typo[key] = {
      fontFamily: s.fontFamily,
      fontSize: s.fontSize,
      fontWeight: s.fontWeight,
      lineHeight: s.lineHeight,
      letterSpacing: s.letterSpacing,
      textTransform: s.textTransform,
      color: s.color
    };
  }
  { // body 一定要有
    const s = getComputedStyle(document.body);
    typo.body = {
      fontFamily: s.fontFamily, fontSize: s.fontSize, fontWeight: s.fontWeight,
      lineHeight: s.lineHeight, letterSpacing: s.letterSpacing,
      textTransform: s.textTransform, color: s.color
    };
  }
  /* 字體堆疊：依「文字節點數」統計，並排除瀏覽器套用的 CJK fallback
     （例：抓英文站卻回報 "PingFang TC"，那是本機字體不是設計選擇） */
  const families = {};
  for (const el of all) {
    if (el.children.length > 0) continue;              // 只算真正承載文字的葉節點
    const txt = (el.textContent || '').trim();
    if (txt.length < 2) continue;
    const f = getComputedStyle(el).fontFamily;
    families[f] = (families[f] || 0) + 1;
  }
  const CJK_FALLBACK = /PingFang|Heiti|Songti|Hiragino|Yu Gothic|Microsoft JhengHei|Microsoft YaHei|Noto Sans CJK|Apple SD Gothic/i;
  const hasCJK = /[\\u3400-\\u9FFF\\u3040-\\u30FF\\uAC00-\\uD7AF]/.test(document.body.innerText || '');
  const fontStacks = Object.entries(families)
    .sort((a,b)=>b[1]-a[1])
    .filter(([stack]) => hasCJK || !CJK_FALLBACK.test(stack))  // 頁面沒 CJK 內容就濾掉 CJK 字體
    .slice(0,6)
    .map(([stack, count]) => ({ stack, count }));

  /* ---------- 3. 按鈕：不靠 class 名稱，靠「長得像不像按鈕」 ----------
     很多站用雜湊 class（styled-components/CSS modules），選 class*="button" 會全漏；
     反之導覽連結常帶 role=button 卻無任何樣式。所以改成：
     候選 = 所有互動元素，再用視覺特徵過濾 */
  const btnSel = 'button, a, [role=button], input[type=submit], input[type=button], [class*="btn" i], [class*="cta" i], ' +
                 // ⚠ custom element：Web Components 站的按鈕都在這裡（見 deepQueryAll 說明）
                 '[tabindex]:not([tabindex="-1"]), *[type="button"]';
  const looksLikeButton = (el, s, r, txtFrom) => {
    const hasBg = !isTransparent(s.backgroundColor) || (s.backgroundImage && s.backgroundImage !== 'none');
    const hasBorder = parseFloat(s.borderTopWidth) > 0 && !isTransparent(s.borderTopColor);
    const ring = s.boxShadow && s.boxShadow !== 'none' && /0px 0px 0px 1px|inset/.test(s.boxShadow);
    const padX = parseFloat(s.paddingLeft) + parseFloat(s.paddingRight);
    const padY = parseFloat(s.paddingTop) + parseFloat(s.paddingBottom);
    const hasPad = padX >= 12 || padY >= 8;
    const sane = r.width >= 32 && r.width <= 900 && r.height >= 18 && r.height <= 140;
    const txt = ((txtFrom || el).textContent || '').trim();
    const shortText = txt.length > 0 && txt.length <= 40;
    // 要有實體外觀（背景/邊框/描邊陰影），尺寸合理，且是短文字的互動元素
    return (hasBg || hasBorder || ring) && (hasPad || hasBg || hasBorder) && sane && shortText;
  };

  /* ⚠ 樣式不一定在被檢查的元素上 —— 兩種已知形狀（2026-08-28）

     ① shadow DOM：ibm.com 的 <c4d-button>，樣式在 shadow root 內
     ② 子元素疊層：codedex.io 的像素風按鈕用三層 span 疊出立體感 ——
        <button> 本身透明無邊框，視覺全靠 .before（亮面）與 .after（暗面）
        兩個錯位色塊。這是像素風的標準做法，因為 box-shadow 畫不出硬邊階梯。

     兩者都會讓 looksLikeButton 對外殼判定失敗 → 整站按鈕抓到 0 個。
     codedex 就是這樣：22 個 <button> 全滅，bundle 的按鈕 token 無據可依。

     解法：外殼判不過時，往內找真正帶樣式的元素（shadow root 或子元素），
     用它代表這顆按鈕的視覺。 */
  const resolveButtonStyleHost = el => {
    const s = getComputedStyle(el);
    const r = el.getBoundingClientRect();
    if (looksLikeButton(el, s, r)) return el;

    // ① shadow root 內找
    if (el.shadowRoot) {
      const inner = el.shadowRoot.querySelectorAll('button, a, [class*="btn" i], [part]');
      /* 🔴 2026-11-03（redhat.com）：shadow 內帶樣式的是 <span part="container">，
         文字在 light DOM 經 <slot> 投影進來 ⇒ 那個 span 的 textContent 是空字串，
         shortText 判 false，51 個 <rh-cta> 全滅（按鈕 0 個）。
         文字長度改看宿主（使用者實際看到的字），外觀仍看 shadow 內那個元素。 */
      for (const c of inner) {
        if (looksLikeButton(c, getComputedStyle(c), c.getBoundingClientRect(), el)) return c;
      }
    }

    // ② 子元素疊層：找面積最接近外殼、且有實體外觀的子元素
    //    ⚠ 必須挑「最大的那個」——像素風的亮面/暗面尺寸接近外殼，
    //      文字層（btn-content）小得多，挑錯會拿到文字的樣式（透明底）。
    //    ⚠ 但也不能太寬鬆：2026-08-28 第一版把 kinfolk 的輪播容器
    //      （.flickity-enabled）當成按鈕，抓到的「文字」是 outputComponentScripts.pus
    //      這種 JS 原始碼。所以外殼本身必須先像個按鈕才往裡找。
    const er = el.getBoundingClientRect();
    const outerArea = er.width * er.height;
    const outerTxt = (el.textContent || '').trim();
    /* 外殼健全性：只擋掉「明顯不是按鈕」的東西，不要過度收緊。

       ⚠ 2026-08-28 調參教訓：第一版沒任何限制 → kinfolk 抓到輪播容器，
       文字是 outputComponentScripts.pus 這種 JS 原始碼。
       第二版加了「文字 ≤40 字」→ 矯枉過正，kinfolk 6→3、css-glass 3→1，
       真按鈕也被擋掉（外殼常包著比標籤更多的文字）。

       正解：**擋「內容型態不對」（程式碼、超長文本），不擋「文字有點多」。**

       ⚠⚠ 這裡刻意**不用正則**：EXTRACTOR 整段是模板字串，反斜線會被吃掉一層，
       正則跳脫在這個檔案裡極易寫壞（2026-08-28 已因此讓 8 站全部擷取失敗一次，
       錯誤是 Invalid regular expression: Unterminated group）。
       改用 indexOf 判斷，零跳脫、零風險。 */
    const CODE_MARKS = ['{', '}', ';', '=>', 'function(', 'function (', 'querySelector', 'var ', 'let '];
    const looksLikeCode = CODE_MARKS.some(m => outerTxt.indexOf(m) !== -1);
    const sanePlate = er.width >= 32 && er.width <= 900 &&
                      er.height >= 18 && er.height <= 140 &&
                      outerTxt.length > 0 && outerTxt.length <= 200 &&
                      !looksLikeCode;
    if (!sanePlate) return null;

    const kids = el.querySelectorAll('*');
    let best = null, bestArea = 0;
    if (outerArea > 0) {
      for (const c of kids) {
        const cs = getComputedStyle(c);
        const cr = c.getBoundingClientRect();
        const area = cr.width * cr.height;
        if (area < outerArea * 0.5) continue;          // 太小 = 不是背景層
        const hasBg = !isTransparent(cs.backgroundColor) ||
                      (cs.backgroundImage && cs.backgroundImage !== 'none');
        const hasBorder = parseFloat(cs.borderTopWidth) > 0 && !isTransparent(cs.borderTopColor);
        if (!hasBg && !hasBorder) continue;
        if (area > bestArea) { best = c; bestArea = area; }
      }
    }
    if (best) return best;

    /* ③ SVG 畫出來的按鈕（2026-08-30，抓 innocentdrinks.co.uk 時發現）

       innocent 的按鈕外形是**手繪的歪斜膠囊**，border-radius 畫不出來，
       所以做法是在 <a> 裡塞一張 <svg class="button-background">，
       形狀由 <path> 的 fill / stroke 畫。<a> 本身
       background 透明、border 0、border-radius 0。

       → looksLikeButton 判不過（沒 bg / 沒 border / 沒 ring）
       → ② 也救不了：它檢查子元素的 backgroundColor / borderTopWidth，
         而 SVG 圖形用的是 **fill / stroke**，這兩個屬性它根本沒看。

       結果：33 個真按鈕全滅，只抽到 footer 的社群 icon 一顆。

       ⚠ 這是 codedex「子元素疊層」的兄弟案例，但**更根本**：
       上次的視覺還在 CSS 裡（只是換了元素），這次視覺整個離開了 CSS 盒模型。
       凡是「CSS 畫不出來的形狀」都會走 SVG —— 手繪風、有機風幾乎必然中招，
       而那正是 organic-handdrawn 這個分類的定義特徵。 */
    const SVG_NS = 'http://www.w3.org/2000/svg';
    let bestSvg = null, bestSvgArea = 0;
    for (const c of kids) {
      if (c.namespaceURI !== SVG_NS) continue;
      const tn = c.tagName.toLowerCase();
      if (tn !== 'path' && tn !== 'rect' && tn !== 'ellipse' &&
          tn !== 'circle' && tn !== 'polygon') continue;
      const cr = c.getBoundingClientRect();
      const area = cr.width * cr.height;
      // 形狀要有份量：至少蓋住外殼四成（SVG 常 overflow，故不設上限）
      if (area < outerArea * 0.4) continue;
      const cs = getComputedStyle(c);
      const filled = !isTransparent(cs.fill) && cs.fill !== 'none';
      const stroked = !isTransparent(cs.stroke) && cs.stroke !== 'none' &&
                      parseFloat(cs.strokeWidth) > 0;
      if (!filled && !stroked) continue;               // 純裝飾線稿不算按鈕底
      if (area > bestSvgArea) { bestSvg = c; bestSvgArea = area; }
    }
    return bestSvg;
  };

  /* SVG 畫的按鈕：把 fill / stroke 翻譯成 backgroundColor / border 的語彙。
     ⚠ 不翻譯的話，dedupe key 會全部是「透明+0px」而**塌成同一顆**，
     33 個按鈕只會活下來 1 個 —— 沉默地少 32 筆，且沒有任何錯誤訊息。 */
  const SVG_NS_OUT = 'http://www.w3.org/2000/svg';
  const isSvgHost = h => h && h.namespaceURI === SVG_NS_OUT;
  const svgPaint = h => {
    const cs = getComputedStyle(h);
    const filled = !isTransparent(cs.fill) && cs.fill !== 'none';
    const stroked = !isTransparent(cs.stroke) && cs.stroke !== 'none' &&
                    parseFloat(cs.strokeWidth) > 0;
    return {
      backgroundColor: filled ? cs.fill : 'rgba(0, 0, 0, 0)',
      borderWidth: stroked ? cs.strokeWidth : '0px',
      borderColor: stroked ? cs.stroke : 'rgba(0, 0, 0, 0)',
      shape: h.tagName.toLowerCase(),
      pathD: (h.getAttribute && h.getAttribute('d')) ? h.getAttribute('d').slice(0, 160) : ''
    };
  };

  const seenBtn = new Set();
  const btnCandidates = deepQueryAll(btnSel);
  // custom element 一律納入候選，讓視覺特徵決定，而非選擇器
  for (const el of deepQueryAll('*')) {
    if (isCustomEl(el) && !btnCandidates.includes(el)) btnCandidates.push(el);
  }

  const buttons = btnCandidates.map(el => {
    if (!vis(el)) return null;
    if (isThirdParty(el)) return null;   // ⚠ 見上方 THIRD_PARTY_SEL 的事故說明
    const host = resolveButtonStyleHost(el);
    if (!host) return null;
    const s = getComputedStyle(host);
    const sv = isSvgHost(host) ? svgPaint(host) : null;
    const key = (sv ? sv.backgroundColor + '|' + sv.borderWidth + '|' + sv.borderColor + '|' + sv.pathD
                    : s.backgroundColor + '|' + s.borderRadius + '|' + s.borderTopWidth) + '|' +
                getComputedStyle(el).color + '|' +
                getComputedStyle(el).paddingLeft + '|' + getComputedStyle(el).fontSize;
    if (seenBtn.has(key)) return null;
    seenBtn.add(key);
    return { el, host };
  }).filter(Boolean).slice(0, 14).map(({ el, host }) => {
    const sv = isSvgHost(host) ? svgPaint(host) : null;
    /* ⚠ SVG 底的按鈕：**外形**來自 svg，**排版**（字級/字重/padding/顏色）
       仍在 <a> 上。混用會拿到 svg 的預設字型（16px/400），不是按鈕真正的排版。 */
    const s = sv ? getComputedStyle(el) : getComputedStyle(host);

    /* ⚠ 文字顏色可能不在 <a> 上（2026-08-30，innocent）：
       innocent 的標籤包在 <span class="cmp-button__text"> 裡，顏色定在 span 上
       （#212721 / #fff）。<a> 本身從沒被指定 color，於是量到
       **瀏覽器預設連結藍 rgb(0,0,238)** —— 那不是設計色，
       但它長得像個正常的顏色值，會安靜地變成 token。
       → 有實際文字的子節點時，用它的 color 覆蓋。 */
    let textColor = s.color;
    const DEFAULT_LINK_BLUE = 'rgb(0, 0, 238)';
    for (const c of el.querySelectorAll('*')) {
      const t = (c.textContent || '').trim();
      if (!t) continue;
      const cs = getComputedStyle(c);
      if (cs.color && cs.color !== s.color) { textColor = cs.color; break; }
      if (s.color === DEFAULT_LINK_BLUE && cs.color !== DEFAULT_LINK_BLUE) { textColor = cs.color; break; }
    }
    const r = el.getBoundingClientRect();
    return {
      text: (el.textContent || '').trim().slice(0, 34),
      cls: (typeof el.className === 'string' ? el.className : '').slice(0, 70) ||
           el.tagName.toLowerCase(),   // custom element 常沒 class，用標籤名
      backgroundColor: sv ? sv.backgroundColor : s.backgroundColor,
      backgroundImage: sv ? 'none' : s.backgroundImage.slice(0, 180),
      color: textColor,
      border: sv ? (sv.borderWidth + ' solid ' + sv.borderColor)
                 : (s.borderTopWidth + ' ' + s.borderTopStyle + ' ' + s.borderTopColor),
      borderRadius: sv ? 'svg-shape' : normRadius(s.borderRadius),
      // 形狀由 SVG path 畫（手繪風常見），border-radius 無意義 —— 保留原始 path 供重建
      svgShape: sv ? sv.shape : undefined,
      svgPath: sv ? sv.pathD : undefined,
      padding: s.paddingTop + ' ' + s.paddingRight + ' ' + s.paddingBottom + ' ' + s.paddingLeft,
      fontSize: s.fontSize, fontWeight: s.fontWeight, fontFamily: s.fontFamily,
      letterSpacing: s.letterSpacing, textTransform: s.textTransform,
      boxShadow: s.boxShadow.slice(0, 200),
      transition: s.transition.slice(0, 120),
      size: Math.round(r.width) + 'x' + Math.round(r.height)
    };
  });

  /* ---------- 4. 卡片／面板 ---------- */
  /* 🔴 2026-09-19（G-12 第 N 次）：按鈕早就用 deepQueryAll 穿透 shadow DOM，
     卡片這段卻還是 document.querySelectorAll —— 能力沒有跨到這個區段。
     webawesome.com 有 25 個 <wa-card>，這裡抽到 0 張，而 capture 照樣印 ✓。
     同時選擇器只認 class 帶 card/panel/tile 的，接不住「標籤名本身就是卡片」
     的自訂元素（wa-card / sl-card / md-elevated-card）。

     🔴 2026-09-26（relay-passage / una.im）：class 白名單也接不住**語意化命名**的卡片。
     una.im 的文章卡是 a.blog，四個同 class 兄弟、各 525x193、
     帶 rgb(70,79,78) 底色 —— 畫面上是不折不扣的卡片列表，
     但 blog 不在 card|panel|tile|item 裡、標籤也不是 article，
     於是 cards 收到 0，sampleHealth 報「卡片樣本只有 0 個」。
     **這與 G-7 的 ibm 事故同形：真元件從未進入候選，而下游沒有任何一關會發現。**

     修法不再擴白名單 —— 下一個站會叫 post / entry / story / note / recipe，
     永遠補不完，而且每次補都是事後。改成量**結構訊號**：
     同一個父層下有 ≥3 個同 class（或同標籤）的兄弟，那就是卡片列表的形狀，
     **與它叫什麼名字無關**。名字白名單仍保留（單張卡片沒有兄弟可數）。 */

  /* 結構訊號：父層 + class（無 class 則用標籤名）→ 兄弟數。
     ⚠ 只數同一個父層，不跨層 —— 否則整頁的 <a> 會被算成一組。 */
  const groupCount = new Map();
  const groupKey = el => {
    const p = el.parentElement;
    if (!p) return null;
    const cls = (typeof el.className === 'string' ? el.className.trim() : '');
    return (p.tagName + '>' + (cls || ':' + el.tagName));
  };
  for (const el of deepQueryAll('*')) {
    const k = groupKey(el);
    if (k) groupCount.set(k, (groupCount.get(k) || 0) + 1);
  }

  const cards = Array.from(new Set(deepQueryAll('*').filter(el => {
    const tag = el.tagName.toLowerCase();
    const cls = (typeof el.className === 'string' ? el.className : '');
    const byCls = /card|panel|tile|item/i.test(cls);
    const byTag = tag === 'article' ||
      (tag.includes('-') && /(^|-)(card|panel|tile)$/.test(tag));
    /* 重複兄弟成組 = 列表形狀。上色濾網在下面那段，這裡只負責「進候選」。 */
    const k = groupKey(el);
    const byGroup = k ? (groupCount.get(k) || 0) >= 3 : false;
    return byCls || byTag || byGroup;
  }))).filter(el => {
    if (!vis(el)) return false;
    if (isThirdParty(el)) return false;   // ⚠ 同按鈕，見 THIRD_PARTY_SEL
    const r = el.getBoundingClientRect();
    const s = getComputedStyle(el);
    return r.width > 120 && r.height > 60 &&
           (!isTransparent(s.backgroundColor) || parseFloat(s.borderTopWidth) > 0 || s.boxShadow !== 'none');
  }).slice(0, 10).map(el => {
    const s = getComputedStyle(el);
    const r = el.getBoundingClientRect();
    return {
      cls: (typeof el.className === 'string' ? el.className : '').slice(0, 70),
      backgroundColor: s.backgroundColor, backgroundImage: s.backgroundImage.slice(0, 180),
      border: s.borderTopWidth + ' ' + s.borderTopStyle + ' ' + s.borderTopColor,
      borderRadius: normRadius(s.borderRadius),
      boxShadow: s.boxShadow.slice(0, 240),
      padding: s.paddingTop + ' ' + s.paddingRight + ' ' + s.paddingBottom + ' ' + s.paddingLeft,
      size: Math.round(r.width) + 'x' + Math.round(r.height),
      backdropFilter: s.backdropFilter
    };
  });

  /* ---------- 5. 間距節奏：找出實際在用的數值 ----------
     ⚠ 這裡也要濾第三方（2026-08-30，innocent 事故）：

     按鈕與卡片早就有 isThirdParty 過濾，**但這個統計迴圈沒有**。
     結果 innocent 抓到的唯一一組陰影
     rgba(0,0,0,0.2) 0px 4px 8px 0px 全部來自
     #onetrust-consent-sdk .ot-floating-button —— OneTrust 的浮動按鈕。

     原站的 stylesheet 裡 box-shadow 出現 0 次，
     innocent 自己完全不用陰影（它的層次靠手繪外框做）。

     若照單全收，verify.mjs 會要求「DESIGN.md 要寫 box-shadow」，
     而照做就等於**把 cookie 橫幅的陰影寫成 innocent 的設計語言**。

     🔴 這是 G-12 的實例：能力（isThirdParty）不會自己跨區塊傳遞。
        同一支檔案裡，A 段用了過濾、B 段忘了用。

     ⚠⚠ 寫這段註解時踩到本檔第 503 行早就警告過的坑：
        EXTRACTOR 整段是**模板字串**，註解裡不能出現反引號 ——
        會提前結束字串，造成 SyntaxError。已改用一般文字。 */
  const spacings = new Map(), radii = new Map(), shadows = new Map();
  for (const el of all) {
    if (isThirdParty(el)) continue;   // ⚠ 見上方說明
    const s = getComputedStyle(el);
    for (const p of ['paddingTop','paddingBottom','marginBottom','gap','rowGap']) {
      const v = parseFloat(s[p]);
      if (v > 0 && v < 200) spacings.set(v, (spacings.get(v) || 0) + 1);
    }
    const br = parseFloat(s.borderTopLeftRadius);
    const nr = normRadius(s.borderTopLeftRadius);
    if (nr === 'pill/full' || (br >= 0 && br < 400)) {
      radii.set(nr, (radii.get(nr) || 0) + 1);
    }
    if (s.boxShadow && s.boxShadow !== 'none') {
      const k = s.boxShadow.slice(0, 120);
      shadows.set(k, (shadows.get(k) || 0) + 1);
    }
  }
  const rank = (m, n) => [...m.entries()].sort((a,b)=>b[1]-a[1]).slice(0,n)
    .map(([value, count]) => ({ value: String(value), count }));

  /* ---------- 6. 版面骨架 ---------- */
  const bodyS = getComputedStyle(document.body);
  const main = document.querySelector('main, [role=main], #main, .main') || document.body;
  const containers = Array.from(document.querySelectorAll('div,section,main')).filter(vis)
    .map(el => el.getBoundingClientRect().width)
    .filter(w => w > 400 && w < window.innerWidth);
  const maxContainer = containers.length ? Math.round(Math.max(...containers)) : null;

  /* ---------- 7. CSS 自訂屬性（很多站直接把 token 寫在 :root） ---------- */
  // 🔴 2026-09-19 修兩個讓這段對整個 @layer 世代失效的 bug：
  //   ① 只走頂層 cssRules，不遞迴 @layer / @media / @supports / @container
  //      → 任何把 token 包進 @layer 的站全部收到 0 個
  //   ② 選擇器判準 /^(:root|html|body|\[data-theme)/ 太窄，接不住
  //      :where(:root)（webawesome）、.wa-light / .dark 這類主題類別
  // 實測受害 17 份 capture（supabase 828、linear 730、daisyui 287 個宣告全漏）。
  const rootVars = {};
  try {
    const rs = getComputedStyle(document.documentElement);
    const ROOT_SEL = /(^|[\\s,])(:root\\b|html\\b|body\\b)|:where\\s*\\(\\s*:root|\\[data-theme|\\[data-scheme|\\.dark\\b|\\.light\\b|\\.wa-(light|dark|invert)\\b/;
    const walk = (rules, depth) => {
      if (!rules || depth > 6) return;
      for (const rule of rules) {
        // 巢狀群組規則：@layer(1)、@media(4)、@supports(12)、@container(18)
        let inner = null;
        try { inner = rule.cssRules; } catch {}
        if (inner && inner.length) walk(inner, depth + 1);
        if (!rule.style || !rule.selectorText) continue;
        if (!ROOT_SEL.test(rule.selectorText)) continue;
        for (const p of rule.style) {
          if (p.startsWith('--')) {
            const v = rs.getPropertyValue(p).trim();
            if (v) rootVars[p] = v.slice(0, 120);
          }
        }
      }
    };
    for (const sheet of document.styleSheets) {
      let rules;
      try { rules = sheet.cssRules; } catch { continue; }
      walk(rules, 0);
    }
  } catch (e) {}

  /* ---------- 8. 動效線索 ---------- */
  const transitions = new Map();
  for (const el of all) {
    const s = getComputedStyle(el);
    if (s.transitionDuration && s.transitionDuration !== '0s') {
      const k = s.transitionProperty + ' | ' + s.transitionDuration + ' | ' + s.transitionTimingFunction;
      transitions.set(k, (transitions.get(k) || 0) + 1);
    }
  }

  /* ---------- 9. hover / focus 樣式（從 CSS 規則直接讀） ----------
     computed style 抓不到 hover，但 hover 是設計系統的一部分，
     所以掃 stylesheet 找 :hover / :focus 規則 */
  const interactionRules = [];
  try {
    for (const sheet of document.styleSheets) {
      let rules;
      try { rules = sheet.cssRules; } catch { continue; }
      if (!rules) continue;
      for (const rule of rules) {
        if (!rule.selectorText || !rule.style) continue;
        if (!/:(hover|focus|active|focus-visible)/.test(rule.selectorText)) continue;
        if (!/(btn|button|card|link|cta|nav|a[:.\\s]|input)/i.test(rule.selectorText)) continue;
        const decls = {};
        for (const p of rule.style) {
          if (/color|background|border|shadow|transform|opacity|filter|outline|text-decoration/.test(p)) {
            decls[p] = rule.style.getPropertyValue(p).slice(0, 100);
          }
        }
        if (Object.keys(decls).length) {
          interactionRules.push({ selector: rule.selectorText.slice(0, 110), declarations: decls });
        }
        if (interactionRules.length >= 40) break;
      }
      if (interactionRules.length >= 40) break;
    }
  } catch (e) {}

  /* ---------- 9b. @keyframes 與 animation 宣告 ----------
     動畫是設計系統的一部分，但 computed style 只看得到「有沒有在動」，
     看不到動畫本身。必須直接掃 stylesheet 把 keyframes 整段抓下來，
     否則所有 CSS 動畫都會遺失。

     ⚠ 故意不過濾框架產生的 keyframes（如 Tailwind 的 enter/exit），
        由 agent 判讀哪些是設計特徵、哪些是工具產物。 */
  const keyframes = [];
  const animationRules = [];
  try {
    const walk = (rules) => {
      if (!rules) return;
      for (const rule of rules) {
        const txt = rule.cssText || '';
        if (rule.name && txt.slice(0, 10) === '@keyframes') {
          if (keyframes.length < 30 && !keyframes.some(k => k.name === rule.name)) {
            keyframes.push({ name: rule.name, css: txt.slice(0, 1200) });
          }
          continue;
        }
        if (rule.style && rule.selectorText) {
          const anim = rule.style.getPropertyValue('animation') ||
                       rule.style.getPropertyValue('animation-name');
          if (anim && anim !== 'none' && animationRules.length < 40) {
            animationRules.push({
              selector: rule.selectorText.slice(0, 140),
              animation: anim.slice(0, 160)
            });
          }
        }
        if (rule.cssRules) walk(rule.cssRules);   /* @media / @supports 內層 */
      }
    };
    for (const sheet of document.styleSheets) {
      let rules;
      try { rules = sheet.cssRules; } catch (e) { continue; }
      walk(rules);
    }
  } catch (e) {}

  /* ---------- 9c. 動畫技術偵測 ----------
     判斷「複製得到 vs 複製不到」的關鍵線索。
     CSS keyframes 可以整段搬走；JS 函式庫驅動的動畫拆解器碰不到。 */
  const pageHtml = document.documentElement.outerHTML;
  const animationTech = {
    keyframeCount: keyframes.length,
    svgCount: document.querySelectorAll('svg').length,
    canvasCount: document.querySelectorAll('canvas').length,
    videoCount: document.querySelectorAll('video').length,
    strokeDashArray: /stroke-dasharray/i.test(pageHtml),   /* SVG 路徑描繪的指紋 */
    /* 🔴 函式庫偵測只看「載入證據」，不掃整份 HTML 的純文字。
       舊版對 pageHtml 做子字串比對，於是 omnira-about 的技能清單
       「Figma, Framer, GSAP, SPLINE, THREE.JS, WEBFLOW」
       讓它回報「使用 gsap, three」——那是設計師的自我介紹，不是載入的函式庫。
       全庫實測 16 份中招：aeon 的 alt="three people skiing"、
       ibm 的 alt="Three students"、supabase 的內文 "in three months" 全被算進去。
       後果：DESIGN.md 會寫「這部分拆解器抓不到，需人工觀察錄影」，
       替一個不存在的問題留下永久免責聲明（2026-09-09 實測）。

       ⚠ 這段在瀏覽器內以字串形式執行，不可使用含跳脫字元的 regex literal ——
       反斜線會在傳輸中被吃掉，regex 提早結束，剩下的字元變成非法 flag
       （SyntaxError: Invalid regular expression flags）。一律用字串比對。
       ⚠⚠ 連「註解裡」都不能出現反斜線：註解會跟著被注入，
       同樣會讓整段字面量解析失敗（2026-09-09 寫這條警告時當場踩到）。 */
    libs: (function () {
      /* 每個函式庫：script src 的特徵子字串 ＋ 全域變數名 */
      const SIGNS = [
        ['gsap',          ['gsap'],                    ['gsap', 'TweenMax', 'TweenLite']],
        ['lottie',        ['lottie', 'bodymovin'],     ['lottie', 'bodymovin']],
        ['framer-motion', ['framer-motion'],           ['FramerMotion']],
        ['motion-v',      ['motion-v', 'motion.dev'],  ['Motion']],
        ['three',         ['three.js', 'three.min.js', 'three/build', 'threejs'], ['THREE']],
        ['anime',         ['anime.js', 'anime.min.js'], ['anime']],
        ['aos',           ['aos.js', 'aos.min.js'],    ['AOS']]
      ];
      const srcs = Array.from(document.querySelectorAll('script[src]'))
        .map(function (s) { return (s.getAttribute('src') || '').toLowerCase(); });
      const out = [];
      for (const entry of SIGNS) {
        const name = entry[0], needles = entry[1], globals = entry[2];
        const bySrc = srcs.some(function (u) {
          return needles.some(function (n) { return u.indexOf(n) !== -1; });
        });
        const byGlobal = globals.some(function (g) {
          try { return typeof window[g] !== 'undefined'; } catch (e) { return false; }
        });
        if (bySrc || byGlobal) out.push(name);
      }
      return out;
    })(),
    scrollDrivenCSS: /animation-timeline|view-timeline|@scroll-timeline/i.test(pageHtml),
    scrollDrivenJS: /IntersectionObserver/.test(pageHtml),
    prefersReducedMotion: /prefers-reduced-motion/i.test(pageHtml)
  };

  return {
    page: {
      title: document.title,
      lang: document.documentElement.lang || null,
      viewport: window.innerWidth + 'x' + window.innerHeight,
      scrollHeight: document.documentElement.scrollHeight,
      elementCount: document.querySelectorAll('*').length
    },
    colors: {
      /* 🔴 取樣是否真的跑過，必須看得見（2026-09-09，G-61）。
         effectiveBackground 走舊邏輯時不帶 via 欄位，但那有兩種可能：
         ① 取樣跑了、這站沒有滿版層（正常）
         ② 取樣根本沒執行（實作壞了）
         兩者產出長得一模一樣。沒有這個欄位就分不出來。 */
      bgSampling: (() => {
        const S = window.__dlBgSamples;
        if (!S) return { ran: false, reason: '取樣未執行或失敗' };
        return { ran: true, steps: S.steps, layerCount: S.layers.length };
      })(),
      backgrounds: top(bgArea, 12),
      texts: top(textCount, 10),
      borders: top(borderCount, 8),
      bodyBackground: bodyS.backgroundColor,
      bodyBackgroundImage: bodyS.backgroundImage.slice(0, 200),
      bodyColor: bodyS.color,
      colorScheme: bodyS.colorScheme,
      /* 真正的視覺底色。
         body 若是 transparent（glassmorphism 常見，底色畫在別的元素上），
         往下找覆蓋整個視窗、有實際背景的元素當底色。
         沒有這個，半透明玻璃層會被誤判成不透明白，算出對比 1 的假數字。 */
      effectiveBackground: (() => {
        const opaque = c => !isTransparent(c);
        const bs = getComputedStyle(document.body);
        const hs = getComputedStyle(document.documentElement);

        /* 🔴 優先用捲動取樣的三層規則（2026-09-09）。

           樣本由 capture 在 EXTRACTOR 之前捲一輪收集（window.__dlBgSamples），
           記錄每個「覆蓋視窗 60% 以上」的滿版層出現在幾個捲動位置。

           ① 持續性 >= 50% 且 DOM 深度 <= 5 的滿版層（實色或漸層）
           ② 否則 body / html 的不透明背景色
           ③ 否則實色層眾數

           每一層負責不同的頁面結構，實測十站 9/10：
             ① aeon 7/7 d=4 · css-glass 7/7 漸層 · terminal-shop 7/7 d=2
                kinfolk 6/7 d=4（d=16 的圖片佔位容器被深度上限排除）
             ② codedex #020617 · longreads #FFFFFF · snes-devlog #16102B
             ③ innocent-drinks 3/7

           ⚠ 深度上限不可拿掉：kinfolk 有個 d=16 的 div.intrinsic-image
             持續性 100%，但那是圖片容器不是頁面底色。
             （深度單獨當判準是錯的，當資格條件才對——G-65）

           ⚠ 取樣不存在時（逾時／CSP／舊資料）直接落到下方舊邏輯，
             不可因此回傳「沒有底色」。 */
        /* ⚠ 條件是 S.layers 不是 S.layers.length ——
           取樣跑了但找到 0 個滿版層（底色直接畫在 body 上，如 snes-devlog）
           仍然該走規則②，不該整組跳過落回舊邏輯。
           兩條路徑在這種站上答案剛好相同，但「答案對」不等於「走對路」。
           🔴 本註解原本用反引號括變數名，把 EXTRACTOR 模板字串提前結束了
              （G-35/G-36 同型，今天第二次）。此檔內一律不用反引號。 */
        const S = window.__dlBgSamples;
        if (S && S.layers) {
          const persistent = S.layers
            .filter(L => L.n / S.steps >= 0.5 && L.depth <= 5)
            .sort((a, b) => (b.n - a.n) || (a.depth - b.depth));
          if (persistent.length) {
            const L = persistent[0];
            return {
              depth: L.depth, color: L.color, image: L.image,
              from: L.from, via: 'persistent', persistence: L.n + '/' + S.steps
            };
          }
          if (opaque(bs.backgroundColor))
            return { color: bs.backgroundColor, from: 'body', via: 'bodyOpaque' };
          if (opaque(hs.backgroundColor))
            return { color: hs.backgroundColor, from: 'html', via: 'htmlOpaque' };

          const solids = S.layers.filter(L => L.color)
            .sort((a, b) => (b.n - a.n) || (a.depth - b.depth));
          if (solids.length) {
            const L = solids[0];
            /* ⚠ 前兩名同票 = 這頁沒有單一主導底色（例如每個 section
               換一次底色的設計）。照常回傳，但標記出來讓人判斷 ——
               不可為了讓某站「過」而加合併同色之類的規則（G-53）。

               🔴 但「同票」要按**顏色**統計，不是按元素。
               neobrutalism 實測：
                 section.inset-0    2/7  oklch(1 0 0)    ← 單一元素 2 次
                 main.relative      1/7  #DCEBFE
                 section.border-b-4 1/7  #DCEBFE         ← 同色分散在兩個元素
               白色與 #DCEBFE 其實都出現 2 次，但按元素比時第二名只有 1，
               ambiguous 不會亮 —— 警告漏掉了它該警告的唯一案例。

               ⚠ 這個彙整**只影響警示旗標，不影響回傳值**。
                 拿它去改「選哪個顏色」才是 G-53 說的作弊；
                 拿它讓警告變準確，是讓工具說實話。 */
            const byColor = {};
            for (const x of solids) byColor[x.color] = (byColor[x.color] || 0) + x.n;
            const totals = Object.values(byColor).sort((a, b) => b - a);
            const tie = totals.length > 1 && totals[1] === totals[0];
            return {
              depth: L.depth, color: L.color, image: null, from: L.from,
              via: 'mode', persistence: L.n + '/' + S.steps,
              colorTotals: byColor,
              ambiguous: tie || null,
              note: tie ? '前兩名同票，此頁可能沒有單一主導底色' : null
            };
          }
        }

        /* 找「覆蓋視窗 60% 以上、且真的畫了背景」的最外層元素。
           實測 css.glass：body 是白色，但整片漸層畫在第 4 層的
           div.gradient-bg-wiretap 上，白色被完全蓋住——使用者看到的是漸層。
           中間幾層 div 同樣覆蓋滿版但背景全透明，必須跳過，
           否則會選到 rgba(0,0,0,0) 而誤判成黑底。 */
        const vw = window.innerWidth, vh = window.innerHeight;
        const depthOf = n => { let i = 0; while (n.parentElement) { i++; n = n.parentElement; } return i; };
        let best = null;
        for (const el of document.querySelectorAll('body *')) {
          const r = el.getBoundingClientRect();
          // 用與視窗的交集面積，不是元素自身面積（元素可能有一半在畫面外）
          const area = Math.max(0, Math.min(r.right, vw) - Math.max(r.left, 0)) *
                       Math.max(0, Math.min(r.bottom, vh) - Math.max(r.top, 0));
          if (area < vw * vh * 0.6) continue;
          const s = getComputedStyle(el);

          /* ⚠ 滿版 hero ≠ 頁面底色。
             codedex 的首屏是一整片像素天空 #157DD0，覆蓋 100% 視窗，
             但捲下去之後整頁是深藍黑 #020617 —— 天空只是 hero。
             判斷方式：候選元素的高度若不到整頁高度的 25%，
             它是某個 section 而不是頁面的底。
             （fixed/sticky 的滿版層不受此限，它們本來就只有一個視窗高。） */
          const pageH = Math.max(
            document.documentElement.scrollHeight, document.body.scrollHeight, vh);
          if (pageH > vh * 1.5 && s.position !== 'fixed' && s.position !== 'sticky') {
            if (el.getBoundingClientRect().height < pageH * 0.25) continue;
          }

          /* ⚠ 必須排除「存在但看不見」的滿版元素。
             實測踩到兩種：
               kinfolk   div.MiniCart--overlay  購物車遮罩，關閉狀態 opacity:0
               longreads 黑色 hero 區塊          在畫面上但不是頁面底色
             只看 backgroundColor 會把這些當成底色，算出「白底黑字對比 1」的假數字。 */
          if (s.display === 'none' || s.visibility === 'hidden') continue;
          if (parseFloat(s.opacity) < 0.95) continue;
          if (s.pointerEvents === 'none' && parseFloat(s.opacity) < 1) continue;
          /* 被 transform 移出畫面的遮罩（常見的抽屜／側欄做法）。
             ⚠ 這是模板字串，正則的反斜線會被吃掉一層 —— 用字串切割不用正則。 */
          if (s.transform && s.transform !== 'none' && s.transform.indexOf('matrix') === 0) {
            const inner = s.transform.slice(s.transform.indexOf('(') + 1, s.transform.indexOf(')'));
            const m = inner.split(',').map(v => parseFloat(v.trim()));
            if (m.length >= 6) {
              const tx = m[4], ty = m[5];
              if (Math.abs(tx) > vw * 0.5 || Math.abs(ty) > vh * 0.5) continue;
            }
          }

          const hasImg = s.backgroundImage && s.backgroundImage !== 'none';
          const hasColor = opaque(s.backgroundColor);
          if (!hasColor && !hasImg) continue;   // 透明層跳過

          /* ⚠ 半透明背景色也不能當底色。
             mailchimp 的 div.iaNav__overlay 是 rgba(0,0,0,0.3) 的導覽遮罩，
             元素本身 opacity 是 1，所以上面的檢查擋不掉。
             真正的頁面底色一定是不透明的。 */
          if (hasColor && !hasImg) {
            const bc = s.backgroundColor.trim();
            if (bc.slice(0, 5).toLowerCase() === 'rgba(') {
              const parts = bc.slice(5, bc.indexOf(')')).split(',');
              if (parts.length >= 4 && parseFloat(parts[3]) < 0.95) continue;
            }
          }

          const depth = depthOf(el);
          if (!best || depth < best.depth) {
            best = {
              depth,
              color: hasColor ? s.backgroundColor : null,
              image: hasImg ? s.backgroundImage.slice(0, 300) : null,
              from: el.tagName.toLowerCase() +
                    (el.className && typeof el.className === 'string' && el.className.trim()
                      ? '.' + el.className.trim().split(/\s+/)[0] : '')
            };
          }
        }
        if (best) return best;
        if (opaque(bs.backgroundColor)) return { color: bs.backgroundColor, from: 'body' };
        if (opaque(hs.backgroundColor)) return { color: hs.backgroundColor, from: 'html' };
        return { color: bs.backgroundColor, from: 'body(fallback)' };
      })()
    },
    typography: { elements: typo, stacks: fontStacks },
    buttons, cards,
    spacing: { common: rank(spacings, 12), containerMaxWidth: maxContainer },
    radii: rank(radii, 8),
    shadows: rank(shadows, 8),
    cssVariables: rootVars,
    motion: rank(transitions, 8),
    keyframes,
    animationRules,
    animationTech,
    interactionStates: interactionRules,
    /* ⚠ 診斷欄位（2026-08-28 新增）：這次擷取排除掉哪些第三方元件。
       用途是讓下游看得見「有沒有東西被擋掉、擋掉多少」——
       ibm 那次的教訓是「抽到污染值」比「漏抓」更難發現，
       所以要留痕跡讓 extract 階段能判斷樣本夠不夠。 */
    thirdPartyExcluded: Array.from(new Set(thirdPartyHits)).slice(0, 20)
  };
})()`;

/* ============================================================
   主流程
   ============================================================ */
async function capture(cdp, { url, slug, style, note, updateReason, dryRun }) {
  const dir = path.join(CAPTURES, slug);
  await mkdir(dir, { recursive: true });

  /* 凍結狀態要在流程一開始就讀出來 —— 下面兩處都會用到：
     ① 寫檔前的凍結防線（沒有 --update 就中止）
     ② meta 沿用既有的 frozen / updateLog（--update 重抓後仍保持凍結） */
  let prevFrozen = false;
  let prevUpdateLog = [];
  let prevCapturedAt = null;
  try {
    const pm = JSON.parse(await readFile(path.join(dir, 'meta.json'), 'utf8'));
    prevFrozen = pm.frozen === true;
    prevUpdateLog = Array.isArray(pm.updateLog) ? pm.updateLog : [];
    prevCapturedAt = pm.capturedAt || null;
  } catch { /* 第一次抓，沒有 meta.json */ }

  /* 用 --update 覆蓋凍結資料時，把「換掉了哪個版本、為什麼」記進 updateLog。
     ⚠ 本檔是 ESM，不可用 require() —— 上面那個 try 已經讀過 meta，
       直接沿用 prevCapturedAt，不要再讀一次檔。 */
  if (prevFrozen && updateReason) {
    prevUpdateLog = prevUpdateLog.concat([{
      at: new Date().toISOString(),
      reason: updateReason,
      replacedCapturedAt: prevCapturedAt,
    }]);
  }
  const sid = await cdp.newPage();

  /* 2026-10-27（zenn）：headless Chrome 跟著本機 macOS 外觀回報 prefers-color-scheme。
     本機是深色 ⇒ 用 JS 讀 matchMedia 選主題的站（zenn 的 getSystemTheme）整份被抓成深色，
     computed.json／viewport.png／draft 全是深色值，而 meta 裡沒有任何欄位記下這件事。
     CAPTURE_SCHEME=light|dark 時固定；不設 ⇒ 行為與舊版相同（跟著 OS）。見 KNOWN-ISSUES 2026-10-27。 */
  const forcedScheme = /^(light|dark)$/.test(process.env.CAPTURE_SCHEME || '') ? process.env.CAPTURE_SCHEME : null;
  if (forcedScheme) {
    await cdp.send('Emulation.setEmulatedMedia',
      { features: [{ name: 'prefers-color-scheme', value: forcedScheme }] }, sid);
  }

  // 桌機視窗
  await cdp.send('Emulation.setDeviceMetricsOverride',
    { width: 1440, height: 900, deviceScaleFactor: 1, mobile: false }, sid);

  await cdp.send('Page.navigate', { url }, sid);

  // 等載入穩定：輪詢 readyState + 給動畫/字體時間
  for (let i = 0; i < 40; i++) {
    await sleep(400);
    try {
      const st = await cdp.eval(sid, 'document.readyState');
      if (st === 'complete') break;
    } catch {}
  }
  try { await cdp.eval(sid, 'document.fonts ? document.fonts.ready.then(()=>1) : 1'); } catch {}
  // 捲一輪觸發 lazy-load，再回頂端
  try {
    await cdp.eval(sid, `(async () => {
      const h = document.documentElement.scrollHeight;
      for (let y = 0; y < Math.min(h, 6000); y += 700) {
        window.scrollTo(0, y); await new Promise(r => setTimeout(r, 120));
      }
      window.scrollTo(0, 0); await new Promise(r => setTimeout(r, 400));
      return 1;
    })()`);
  } catch {}

  /* 🔴 頁面底色的捲動取樣（2026-09-09）。

     為什麼要在這裡多捲一輪：頁面底色不能只看首屏。
     舊做法「候選高度 < 整頁 25% 就淘汰」是為了擋 codedex 的滿版 hero，
     但它假設了「頁面底色元素跟頁面一樣高」——
     aeon / innocent-drinks / neobrutalism 的頁面 4500-6000px、
     底色元素只渲染首屏，於是**真正的底色被當成 hero 丟掉**，
     capture 回傳 body(fallback) 的透明黑。

     判準是實測出來的（五個假設證偽四個，見 KNOWN-ISSUES 與 G-63~G-65）：
       ① 持續性 >= 50% 且 DOM 深度 <= 5 的滿版層（實色或漸層）
       ② 否則 body / html 的不透明背景色
       ③ 否則實色層眾數
     十站驗證 9/10，且參數不敏感（持續性 50-60% × 深度 5-10 都是 9/10）。

     ⚠ 這裡只負責「取樣」，判定在 EXTRACTOR 的 effectiveBackground 裡，
       因為那邊才有完整的 isTransparent / opaque 等既有工具。
     ⚠ 取樣失敗（逾時、CSP）時 window.__dlBgSamples 會是 undefined，
       effectiveBackground 會自動退回舊邏輯——不可讓取樣失敗變成「沒有底色」。 */
  try {
    await cdp.eval(sid, `(async () => {
      const STEPS = 7;
      const vw = window.innerWidth, vh = window.innerHeight;
      const maxY = Math.max(0, document.documentElement.scrollHeight - vh);
      const depthOf = n => { let i = 0; while (n.parentElement) { i++; n = n.parentElement; } return i; };
      const idOf = el => el.tagName.toLowerCase() +
        (el.className && typeof el.className === 'string' && el.className.trim()
          ? '.' + el.className.trim().split(/\\s+/)[0] : '') + '@' + depthOf(el);
      const alphaOf = c => {
        if (!c) return 0;
        const s = String(c).trim();
        if (s === 'transparent') return 0;
        if (s.slice(0, 5).toLowerCase() === 'rgba(') {
          const p = s.slice(5, s.indexOf(')')).split(',');
          return p.length >= 4 ? parseFloat(p[3]) : 1;
        }
        return 1;
      };
      const seen = new Map();
      for (let i = 0; i < STEPS; i++) {
        window.scrollTo(0, Math.round(maxY * (i / (STEPS - 1))));
        await new Promise(r => setTimeout(r, i === 0 ? 250 : 500));
        for (const el of document.querySelectorAll('body *')) {
          const r = el.getBoundingClientRect();
          const area = Math.max(0, Math.min(r.right, vw) - Math.max(r.left, 0)) *
                       Math.max(0, Math.min(r.bottom, vh) - Math.max(r.top, 0));
          if (area < vw * vh * 0.6) continue;
          const s = getComputedStyle(el);
          if (s.display === 'none' || s.visibility === 'hidden') continue;
          if (parseFloat(s.opacity) < 0.95) continue;
          const hasGrad = s.backgroundImage && /gradient/i.test(s.backgroundImage);
          const solid = alphaOf(s.backgroundColor) >= 0.95;
          if (!solid && !hasGrad) continue;
          const id = idOf(el);
          if (!seen.has(id)) {
            seen.set(id, {
              n: 0, depth: depthOf(el),
              color: solid ? s.backgroundColor : null,
              image: hasGrad ? s.backgroundImage.slice(0, 300) : null,
              from: el.tagName.toLowerCase() +
                (el.className && typeof el.className === 'string' && el.className.trim()
                  ? '.' + el.className.trim().split(/\\s+/)[0] : '')
            });
          }
          seen.get(id).n++;
        }
      }
      window.scrollTo(0, 0);
      await new Promise(r => setTimeout(r, 400));
      window.__dlBgSamples = { steps: STEPS, layers: [...seen.values()] };
      return window.__dlBgSamples.layers.length;
    })()`);
  } catch {}
  await sleep(800);

  // 嘗試關掉 cookie 同意橫幅（否則它會遮住真正的設計，也污染配色統計）
  try {
    await cdp.eval(sid, `(() => {
      const PAT = /(accept|agree|allow|got it|i understand|同意|接受|確定|ok)/i;
      const REJECT = /(reject|decline|necessary only)/i;
      let clicked = 0;
      const btns = Array.from(document.querySelectorAll('button, a[role=button], [class*="accept" i], [id*="accept" i]'));
      for (const b of btns) {
        const t = (b.textContent || '').trim();
        if (!t || t.length > 40) continue;
        if (!PAT.test(t) || REJECT.test(t)) continue;
        const inBanner = b.closest('[class*="cookie" i],[id*="cookie" i],[class*="consent" i],[id*="consent" i],[class*="gdpr" i],[class*="banner" i],[role=dialog]');
        if (!inBanner) continue;
        try { b.click(); clicked++; } catch {}
        if (clicked >= 2) break;
      }
      // 殘留的固定式橫幅直接移除
      setTimeout(() => {
        document.querySelectorAll('[class*="cookie" i],[id*="cookie" i],[class*="consent" i],[class*="gdpr" i]').forEach(el => {
          const s = getComputedStyle(el);
          if ((s.position === 'fixed' || s.position === 'sticky') && el.getBoundingClientRect().height > 40) el.remove();
        });
      }, 300);
      return clicked;
    })()`);
    await sleep(1200);
  } catch {}

  /* ⚠⚠ 關掉「非 cookie」的覆蓋層：地區彈窗、電子報 modal、聊天機器人
     （2026-08-28 ibm 事故後新增）

     上面那段只處理 cookie/consent。ibm.com 的地區切換 modal 不含 cookie 字樣，
     整個活過關閉流程，蓋住 hero 區 —— 導致真正的 IBM 按鈕一個都沒被抽到，
     抽到的三個全是 modal 與 Marketo 表單的。

     策略：先試著按「關閉/取消」，再把殘留的固定式滿版遮罩移掉。
     ⚠ 不按「確定/更新」類的鍵 —— 那可能觸發導頁，把我們帶離要擷取的頁面。 */
  try {
    await cdp.eval(sid, `(() => {
      const CLOSE = /(close|dismiss|cancel|no thanks|not now|maybe later|×|✕|✖|關閉|取消|稍後|以後再說)/i;
      const DANGER = /(update|continue|submit|confirm|go to|switch|前往|切換|確定|送出)/i;
      let acted = 0;

      // 1. 按關閉鍵（只在對話框/彈窗容器內找）
      const scopes = document.querySelectorAll(
        '[role=dialog],[aria-modal="true"],[class*="modal" i],[class*="popup" i],' +
        '[class*="overlay" i],[class*="geo-" i],[class*="region" i],[class*="newsletter" i]'
      );
      for (const sc of scopes) {
        const s = getComputedStyle(sc);
        if (s.display === 'none' || s.visibility === 'hidden') continue;
        const btns = sc.querySelectorAll('button,[role=button],a,[class*="close" i],[aria-label*="close" i]');
        for (const b of btns) {
          const t = ((b.textContent || '') + ' ' + (b.getAttribute('aria-label') || '')).trim();
          if (t.length > 40) continue;
          if (DANGER.test(t)) continue;              // 絕不按會導頁的
          if (!CLOSE.test(t) && !/close/i.test(b.className || '')) continue;
          try { b.click(); acted++; } catch {}
          break;
        }
        if (acted >= 3) break;
      }

      // 2. 殘留的固定式大面積遮罩 / widget 直接移除
      setTimeout(() => {
        const KILL = '[role=dialog],[aria-modal="true"],[class*="geo-" i],' +
          '[class*="intercom" i],[class*="drift" i],' +
          '[class*="watson" i],[class*="livechat" i],[class*="newsletter-modal" i],' +
          '[class*="backdrop" i],[class*="scrim" i],[class*="modal-overlay" i],' +
          '[id*="chat-widget" i],[class*="chat-widget" i],[class*="chatbot" i],' +
          '[class*="cta-container" i][class*="chat" i]';
        document.querySelectorAll(KILL).forEach(el => {
          const s = getComputedStyle(el);
          if (s.position !== 'fixed' && s.position !== 'absolute' && s.position !== 'sticky') return;
          const r = el.getBoundingClientRect();
          if (r.width < 80 || r.height < 60) return;   // 太小的不動，避免誤殺
          el.remove();
        });

        /* ⚠⚠ 掃掉「蓋住整頁的半透明遮罩」（2026-08-28 第三次修才對）

           前兩版靠 class 名稱找遮罩，但 ibm 的遮罩沒有可辨識的命名 ——
           結果 modal 移掉了、遮罩還在，整頁蒙灰，
           所有真按鈕的可見度判定失敗 → **抽到 0 個按鈕**。

           改成靠「行為特徵」找：固定定位 + 覆蓋整個視窗 + 有 z-index +
           自己幾乎沒有內容（不是真的版面）。這比猜 class 名穩得多。 */
        document.querySelectorAll('body *').forEach(el => {
          const s = getComputedStyle(el);
          if (s.position !== 'fixed' && s.position !== 'absolute') return;
          const z = parseInt(s.zIndex, 10);
          if (!(z > 100)) return;
          const r = el.getBoundingClientRect();
          const coversViewport = r.width >= innerWidth * 0.9 && r.height >= innerHeight * 0.9;
          if (!coversViewport) return;
          // 自己有大量文字 = 是真內容，不是遮罩
          if ((el.innerText || '').trim().length > 120) return;
          el.remove();
        });

        // body 常被 modal 鎖捲動，解開才截得到整頁
        document.body.style.overflow = '';
        document.documentElement.style.overflow = '';
        document.body.style.filter = '';
      }, 300);

      return acted;
    })()`);
    await sleep(1200);
  } catch {}

  const finalUrl = await cdp.eval(sid, 'location.href');

  // --- 視覺證據 ---
  const computed = await cdp.eval(sid, EXTRACTOR);

  // --- 算繪後 DOM ---
  const html = await cdp.eval(sid,
    "document.documentElement.outerHTML.slice(0, 3000000)");

  // --- stylesheet 彙整（同源才讀得到 cssRules，跨域用 fetch 補） ---
  // 🔴 2026-09-19：頁內 fetch 對「沒帶 CORS 標頭的第三方 CDN」必然失敗
  // （val.town 的 CSS 全在 static2.esm.town）→ styles.css 只剩註解、
  // cssVariables 歸零，而 capture 照樣印 ✓。Node 端 fetch 沒有 CORS 限制，
  // 所以下面留下 CORS 標記的 href 會在離開瀏覽器後由 Node 重抓一次。
  // 🔴 2026-11-01：原本只取頂層 cssText，`@import` 只留下一行 `@import url(...)`，
  // 被引入的那張表的規則**整份不見**（bunshun：skin.css → skincommon.css →
  // contents.css 兩層，直排規則全在 contents.css，styles.css 裡 vertical-rl = 0，
  // capture 照樣印 ✓）。修法：遇到 CSSImportRule 就把它的 styleSheet 規則接在後面；
  // 取子表包進 try（跨網域會丟 SecurityError，KNOWN-ISSUES 09-26 守衛守不住自己），
  // 讀不到的（跨網域）維持舊行為不補。seen 防循環／重複 import。
  const css0 = await cdp.eval(sid, `(async () => {
    const out = [];
    const seen = new Set();
    const dump = (rules, imports) => Array.from(rules).map(r => {
      if (r.type === 3) {
        let sub = null;
        try { sub = r.styleSheet ? r.styleSheet.cssRules : null; } catch { sub = null; }
        const h = (r.styleSheet && r.styleSheet.href) || r.href;
        if (sub && h && !seen.has(h)) { seen.add(h); imports.push({ href: h, rules: sub }); }
        /* 讀不到的（跨網域，多半是 Google Fonts／Typekit）維持舊行為：只留 @import 那行，
           不補抓 —— 補抓會把第三方 @font-face 灌進 styles.css（G-7）。 */
      }
      return r.cssText;
    }).join('\\n');
    const emit = (label, rules) => {
      const imports = [];
      out.push('/* === ' + label + ' === */');
      out.push(dump(rules, imports));
      for (const im of imports) emit(im.href + ' (@import)', im.rules);
    };
    for (const sheet of document.styleSheets) {
      try {
        if (sheet.cssRules) {
          if (sheet.href) seen.add(sheet.href);
          emit(sheet.href || 'inline', sheet.cssRules);
          continue;
        }
      } catch {}
      if (sheet.href) {
        try {
          const r = await fetch(sheet.href);
          if (r.ok) {
            out.push('/* === ' + sheet.href + ' (fetched) === */');
            out.push(await r.text());
          }
        } catch { out.push('/* === ' + sheet.href + ' (無法讀取: CORS) === */'); }
      }
    }
    return out.join('\\n\\n').slice(0, 2500000);
  })()`);

  // 🔴 Node 端補抓瀏覽器拿不到的跨域 stylesheet（沒有 CORS 限制）
  let css = css0;
  {
    const missing = [...css0.matchAll(/\/\* === (\S+) \(無法讀取: CORS\) === \*\//g)]
      .map(m => m[1]);
    let recovered = 0, failed = 0;
    for (const href of missing) {
      let text = null;
      try {
        const r = await fetch(href, {
          headers: {
            'User-Agent': 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) ' +
              'AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126 Safari/537.36',
            Referer: url,
          },
          signal: AbortSignal.timeout(30000),
        });
        if (r.ok) text = await r.text();
      } catch { /* 下面統一記為 failed */ }
      if (text && text.trim()) {
        css = css.replace(
          `/* === ${href} (無法讀取: CORS) === */`,
          `/* === ${href} (node-fetched) === */\n${text}`);
        recovered++;
      } else {
        // G-9：拿不到也要留下痕跡，才分得出「沒跑過」與「真的拿不到」
        css = css.replace(
          `/* === ${href} (無法讀取: CORS) === */`,
          `/* === ${href} (CORS + node-fetch 皆失敗) === */`);
        failed++;
      }
    }
    if (missing.length) {
      console.log(`         跨域 stylesheet ${missing.length} 份：` +
        `Node 補抓成功 ${recovered}、失敗 ${failed}`);
    }
    css = css.slice(0, 2500000);

    // 🔴 G-12：同一個 CORS 坑在第二個地方也存在 —— EXTRACTOR 第 7 段收
    // :root 變數時同樣 `catch { continue; }` 跳過跨域 sheet，於是
    // cssVariables 會是 {}（val.town 實際有 343 個）。變數「名字」只能從
    // 剛補抓回來的 CSS 文字拿，但「值」瀏覽器早就算好了 → 回頁面解析。
    if (recovered && Object.keys(computed.cssVariables || {}).length === 0) {
      const names = [...new Set(
        [...css.matchAll(/(--[a-zA-Z0-9_-]+)\s*:/g)].map(m => m[1]))].slice(0, 2000);
      if (names.length) {
        const resolved = await cdp.eval(sid, `(() => {
          const rs = getComputedStyle(document.documentElement);
          const names = ${JSON.stringify(names)};
          const out = {};
          for (const n of names) {
            const v = rs.getPropertyValue(n).trim();
            if (v) out[n] = v.slice(0, 120);
          }
          return out;
        })()`);
        computed.cssVariables = resolved || {};
        console.log(`         :root 變數經補抓 CSS 還原 ${Object.keys(computed.cssVariables).length} 個` +
          `（候選 ${names.length}）`);
      }
    }
  }

  // --- 截圖：首屏 / 整頁 / 手機 ---
  const shot = async (opts = {}) => {
    const r = await cdp.send('Page.captureScreenshot',
      { format: 'png', captureBeyondViewport: !!opts.full, ...(opts.clip ? { clip: opts.clip } : {}) }, sid);
    return Buffer.from(r.data, 'base64');
  };

  /* 🔴 2026-09-19：dry-run 不可寫任何檔案。
     原本的 dry-run 判斷在本函式**後面**（落檔那段之前），
     但三張截圖在這裡就寫掉了 —— 於是
     `capture.mjs <url> --slug X --dry-run` 會靜默覆蓋 X 的既有截圖。

     ⚠ 實際踩到：我用 dry-run 對 gov-uk / vercel / linear 做回歸比對
     （那正是 dry-run 存在的目的），跑完 `git status` 顯示
     linear 三張、vercel 一張截圖被改動 —— **frozen 機制擋的是 meta/json，
     擋不住截圖**，而 dry-run 的輸出還印著「未寫檔」。

     判準：dry-run 的承諾是「不寫檔」，那就一個檔都不能寫。 */
  const writeShot = async (name, buf) => {
    if (dryRun) return;
    await writeFile(path.join(dir, name), buf);
  };

  await writeShot('viewport.png', await shot());

  const metrics = await cdp.send('Page.getLayoutMetrics', {}, sid);
  const fullH = Math.min(Math.ceil(metrics.cssContentSize.height), 12000);
  await writeShot('full.png', await shot({
    full: true,
    clip: { x: 0, y: 0, width: 1440, height: fullH, scale: 1 }
  }));

  await cdp.send('Emulation.setDeviceMetricsOverride',
    { width: 390, height: 844, deviceScaleFactor: 2, mobile: true }, sid);
  await sleep(1200);
  await writeShot('mobile.png', await shot());

  // --- 落檔 ---
  const meta = {
    slug, style, note: note || null, colorScheme: forcedScheme ? `forced:${forcedScheme}` : "os-default",
    sourceUrl: url,
    finalUrl,
    title: computed.page.title,
    capturedAt: new Date().toISOString(),
    capturedBy: 'design-library/capture.mjs',
    /* 🔴 收藏策略 B（2026-09-09 定案）：這個庫收藏的是「某個時間點的設計」，
       不是「當下的網站」。frozen 一旦為 true，重抓需要 --update <理由>。
       ⚠ 沿用既有值：已凍結的站被 --update 重抓後，仍然保持凍結。 */
    frozen: prevFrozen,
    updateLog: prevUpdateLog,
    files: ['page.html', 'styles.css', 'computed.json', 'full.png', 'viewport.png', 'mobile.png'],
    stats: {
      elementCount: computed.page.elementCount,
      htmlBytes: Buffer.byteLength(html),
      cssBytes: Buffer.byteLength(css),
      buttonSamples: computed.buttons.length,
      cardSamples: computed.cards.length,
      cssVarCount: Object.keys(computed.cssVariables).length,
      interactionRules: computed.interactionStates.length
    },
    /* ⚠ 樣本健康度（2026-08-28 ibm 事故後新增）

       ibm 那次只抽到 3 個按鈕，而且三個全是第三方的 —— 但流程照樣走完，
       下游把污染值寫成 token 與 README。**低樣本數是「有東西擋住畫面」的
       最直接訊號，必須讓它出聲，不能只是靜靜寫進 stats。**

       ⚠ 但也不能一律報警：實測 15 站後確認**有些站真的就是沒按鈕** ——
       brutalist-web.design、terminal.shop 的 HTML 裡 <button> 數量是 0，
       全站只用超連結。對這種站報警等於狼來了，久了就會被無視。

       解法：拿「原始碼裡有幾個按鈕」跟「抽到幾個」對照 ——
       **有落差才是問題，兩邊都是 0 就是這站本來如此。** */
    sampleHealth: (() => {
      const warns = [];
      const nb = computed.buttons.length;
      const nc = computed.cards.length;
      // 原始碼裡的按鈕線索數（粗估，用來判斷「抓不到」還是「本來就沒有」）
      // ⚠ 只數「有文字標籤」的按鈕：圖示鈕（購物車、漢堡選單、輪播箭頭、關閉鈕）
      //   本來就不該進樣本 —— 它們不代表設計系統的按鈕樣式。
      //   2026-08-28 實測：kinfolk 的 11 個 <button> 有 8 個是圖示鈕，
      //   若全部計入會讓警告誤報成「抓不到」。
      const rawBtn = (() => {
        let n = 0;
        const re = /<button[^>]*>([\s\S]{0,200}?)<\/button>/gi;
        let m;
        while ((m = re.exec(html))) {
          const inner = m[1].replace(/<[^>]+>/g, '').trim();
          if (inner.length >= 2 && inner.length <= 40) n++;
        }
        n += (html.match(/<a [^>]*class="[^"]*(?:btn|button|cta)/gi) || []).length;
        return n;
      })();
      if (nb === 0 && rawBtn === 0) {
        warns.push(`按鈕 0 個，但原始碼裡也找不到按鈕標記 —— 這站可能真的只用超連結，屬預期`);
      } else if (nb < 5 && rawBtn > nb * 2) {
        warns.push(`按鈕只抽到 ${nb} 個，但原始碼裡有 ${rawBtn} 個線索：**很可能抓不到**（覆蓋層／shadow DOM／疊層樣式）`);
      } else if (nb < 5) {
        warns.push(`按鈕樣本 ${nb} 個（<5），原始碼線索 ${rawBtn} 個 —— 數量吻合，可能是小站`);
      }
      if (nc < 3) warns.push(`卡片樣本只有 ${nc} 個（<3）`);
      const tp = computed.thirdPartyExcluded || [];
      if (tp.length) warns.push(`已排除 ${tp.length} 類第三方元件：${tp.slice(0, 5).join(', ')}`);
      return { buttons: nb, cards: nc, rawButtonHints: rawBtn, warnings: warns };
    })()
  };

  /* 🔴 寫檔前的最後防線：抓到的東西明顯不對就中止，不要覆蓋既有好資料
     （2026-08-29 踩到）

     snes-devlog 的來源是本機檔 file:///…/variant-B-snes.html，
     那個檔案已被刪除。capture 照樣「成功」抓到 Chrome 的錯誤頁
     （32 個元素、0 按鈕、0 卡片），**回報 ✓ 並覆蓋掉原本 335 元素的好資料**。

     ⚠ 這是今天第二次同型的沉默失敗（第一次是推播的日期判斷）。
     **「程式沒有 crash」不等於「做對了事」。**

     判準刻意寫得寬鬆，只擋明顯壞掉的情況：
       - 元素數 < 60（正常網站首頁至少上百個）
       - 或標題等於 URL 本身（Chrome 錯誤頁的特徵）
     兩者其一成立，且**既有資料明顯更好**時，中止寫入。 */
  const looksBroken = computed.page.elementCount < 60 ||
                      String(meta.title || '').startsWith('file:///') ||
                      String(meta.title || '') === url;
  if (looksBroken) {
    const prevPath = path.join(dir, 'computed.json');
    let prevCount = 0;
    try {
      prevCount = JSON.parse(await readFile(prevPath, 'utf8')).page?.elementCount || 0;
    } catch {}
    if (prevCount > computed.page.elementCount * 2) {
      throw new Error(
        `抓到的內容明顯不對（元素 ${computed.page.elementCount}、標題「${meta.title}」），` +
        `既有資料有 ${prevCount} 個元素 —— 已中止寫入，保留舊資料。` +
        `請確認來源是否還存在：${url}`);
    }
  }

  /* 🔴 凍結保護（2026-09-09，收藏策略 B）。

     這個庫收藏的是「某個時間點的設計」，不是「當下的網站」。
     bundle 是成品，capture 是它的來源證據 —— 原站之後改版與這份成品無關。

     為什麼需要這道防線：重抓會**直接覆蓋 bundle 當初依據的基準**。
     今天實測 vercel.com 從淺色改成深色（capture 才 11 天），差異夠大所以
     被 verify 抓到；但若某站只是把字級 16px 調成 15px，
     基準會被**靜默換掉**、verify 照樣全綠，
     bundle 與新基準的落差就這樣消失了——沒有任何訊號。

     ⚠ 全庫 36 個線上站，撐得住這種侵蝕的唯一方式是「預設不覆蓋」。

     解凍要明確寫 --update <理由>，理由會記進 meta.updateLog，
     這樣「為什麼這份基準變了」永遠查得到。 */
  /* ⚠ dry-run 必須在凍結檢查**之前**判斷（2026-09-09 實測踩到）。

     第一版把 dry-run 放在凍結檢查後面，結果 --dry-run 對凍結站直接被擋下，
     使用者看到的是「已凍結」錯誤而不是原站現況 ——
     而 --help 裡我還寫著「只是想看原站現況：加 --dry-run」。

     🔴 更危險的是它**看起來是對的**：檔案確實沒被改動，
     但那是因為根本沒跑到寫檔階段，不是因為 dry-run 生效。
     測試若只驗「檔案有沒有變」就會通過（G-66 同型）。

     dry-run 不寫檔，所以它與凍結的目的沒有衝突，應該永遠允許。 */
  if (dryRun) {
    console.log(`  [dry-run] ${slug} 未寫檔。effectiveBackground:`,
      JSON.stringify(computed.colors?.effectiveBackground || null));
    // 🔴 2026-09-19：dry-run 原本只印背景色，無法用來做「改了抽取邏輯有沒有
    // 弄壞別的站」的回歸比對（capture 凍結後 dry-run 是唯一不寫檔的路徑）。
    console.log(`  [dry-run] ${slug} 樣本：按鈕 ${computed.buttons.length}` +
      ` / 卡片 ${computed.cards.length}` +
      ` / 變數 ${Object.keys(computed.cssVariables || {}).length}` +
      ` / 元素 ${computed.page?.elementCount ?? '?'}`);
    return { slug, dryRun: true, title: computed.page.title };
  }

  try {
    const prevMeta = JSON.parse(await readFile(path.join(dir, 'meta.json'), 'utf8'));
    if (prevMeta.frozen === true && !updateReason) {
      throw new Error(
        `${slug} 的 capture 已凍結（${prevMeta.capturedAt?.slice(0, 10) || '?'} 擷取）。\n` +
        `  這個庫收藏的是某個時間點的設計，重抓會覆蓋 bundle 依據的基準。\n` +
        `  真的要更新請加：--update "為什麼要換基準"\n` +
        `  只是想看原站現況、不要寫檔：加 --dry-run`);
    }
  } catch (e) {
    if (String(e.message).includes('已凍結')) throw e;
    /* meta.json 不存在（第一次抓）或壞掉 —— 照常寫入，這是正常路徑 */
  }

  await writeFile(path.join(dir, 'page.html'), html);
  await writeFile(path.join(dir, 'styles.css'), css);
  await writeFile(path.join(dir, 'computed.json'), JSON.stringify(computed, null, 2));
  await writeFile(path.join(dir, 'meta.json'), JSON.stringify(meta, null, 2));

  await cdp.send('Target.closeTarget',
    { targetId: (await cdp.send('Target.getTargetInfo', {}, sid)).targetInfo.targetId });

  return meta;
}

/* ============================================================
   CLI
   ============================================================ */
const argv = process.argv.slice(2);
function flag(name, def = null) {
  const i = argv.indexOf('--' + name);
  return i >= 0 && argv[i + 1] ? argv[i + 1] : def;
}
function has(name) { return argv.includes('--' + name); }

/* ---------- 登入牆選項 ----------

   ⚠ 三種模式，安全性由高到低：

   1. --profile <dir>  用指定的設定檔目錄（登入狀態會留著）
                       搭配 --login 第一次手動登入，之後就能重複用。
                       不碰你平常用的 Chrome，最乾淨。

   2. --attach <port>  接上已經開著除錯埠的 Chrome。
                       需要先關掉 Chrome 再用參數重開。
                       ⚠ 這個 port 開著時，本機任何程式都能控制你的瀏覽器。
                       抓完記得關掉重開一般的 Chrome。

   3. --login          顯示視窗讓你手動登入，登入後按 Enter 繼續。
                       要跟 --profile 一起用才有意義（不然關掉就沒了）。
*/
const profileDir = flag('profile');
const attachPort = flag('attach');
const wantLogin  = has('login');

/* 🔴 收藏策略 B 的兩個旗標（2026-09-09）。

   --update "<理由>"  解除凍結並覆蓋既有 capture，理由記進 meta.updateLog
   --dry-run          抓但不寫檔，只印出關鍵值（想看原站現況時用）

   ⚠ 定義旗標卻沒傳進 capture() 等於白做——今天已經犯過一次
     （clipboard-glass 的 fonts.css 沒被 @import）。
     傳遞點在下方 capture(cdp, { ...job, updateReason, dryRun })。 */
const updateReason = flag('update');
const dryRun = has('dry-run');

if (has('help')) {
  console.log(`用法：
  node capture.mjs <url> --slug <名稱> --style <風格> [--note "理由"]
  node capture.mjs --batch <清單.json>

登入牆後面的頁面：
  # 第一次：開視窗手動登入，狀態存進 ~/.design-library-profile
  node capture.mjs <url> --slug x --style y \\
    --profile ~/.design-library-profile --login

  # 之後：直接用同一個設定檔，不需再登入
  node capture.mjs <url> --slug x --style y --profile ~/.design-library-profile

  # 或接上你自己的 Chrome（需先用除錯埠重開）
  open -a "Google Chrome" --args --remote-debugging-port=9222
  node capture.mjs <url> --slug x --style y --attach 9222

凍結與更新（收藏策略 B）：
  這個庫收藏的是「某個時間點的設計」，不是「當下的網站」。
  meta.json 的 frozen: true 會擋住重抓，避免靜默覆蓋 bundle 依據的基準。

  # 看原站現在長什麼樣，但不寫檔
  node capture.mjs <url> --slug x --style y --dry-run

  # 真的要換基準（理由會記進 meta.updateLog，永遠查得到）
  node capture.mjs <url> --slug x --style y --update "原站改版為深色，決定改收新版"
`);
  process.exit(0);
}

let jobs = [];
const batchFile = flag('batch');
if (batchFile) {
  jobs = JSON.parse(await readFile(batchFile, 'utf8'));
} else {
  /* ⚠ 也要認 file:// —— snes-devlog 的來源是本機檔案
     （sources/variant-B-snes.html），只認 http 會讓那份 capture
     完全無法用 CLI 重抓，連驗證改動都做不到。2026-09-09 補。 */
  const url = argv.find(a => a.startsWith('http') || a.startsWith('file:'));
  if (!url) {
    console.error('用法: node capture.mjs <url> --slug <名稱> --style <風格> [--note "理由"]');
    console.error('      node capture.mjs --batch <清單.json>');
    console.error('      node capture.mjs --help   （含登入牆用法）');
    process.exit(1);
  }
  jobs = [{
    url,
    slug: flag('slug') || new URL(url).hostname.replace(/^www\./, '').replace(/\./g, '-'),
    style: flag('style') || 'unclassified',
    note: flag('note')
  }];
}

const cdp = new CDP();
const results = [];

/* ============================================================
   🔴 開瀏覽器之前先查「這些站以前被判過什麼」（G-143）

   2026-10-01 花了一整晚做 anchor-positioning.oddbird.net 的 bundle，
   驗證 12/12、負向控制 6/6、截圖驗到像素 —— 然後才發現這個站
   在 09-23／09-24 已兩度被否決，meta 明寫「不應做成 bundle」。

   當時我**做了**選站前提驗證（G-14），但驗的是「這個站有沒有這個技術」，
   不是「這個站以前被判過什麼」。而且我換了 slug
   （oddbird-anchor → tether-stack），於是 capture / quota / 目錄衝突
   / 檔名四道關卡全部靜默放行。

   🔴 判準是**網域**不是 slug —— 同一個站可以有無限多個 slug。
   ⚠️ 只擋「有否決記錄」的，抓過但未否決的只提示不擋
     （重抓既有站是正常操作，例如重建）。
   ⚠️ `--force-recapture` 可以覆蓋，但要明確打出來。
   ============================================================ */
if (!dryRun && !argv.includes('--force-recapture')) {
  const { spawnSync } = await import('node:child_process');
  const blocked = [];
  for (const job of jobs) {
    if (!job.url.startsWith('http')) continue;   /* file:// 沒有網域可查 */
    const r = spawnSync('python3',
      [path.join(__dirname, 'check_prior_verdict.py'), job.url],
      { encoding: 'utf8' });
    /* exit 3 = 有否決記錄。其他 exit code（含腳本壞掉）不擋，
       但要把 stderr 印出來 —— 靜默失敗會讓這道關卡「看起來有在跑」。 */
    if (r.status === 3) {
      blocked.push({ job, report: r.stdout });
    } else if (r.status !== 0) {
      console.warn(`⚠️  既有判定查詢失敗（不擋，但這道關卡這次沒生效）：${job.url}`);
      if (r.stderr) console.warn('   ' + r.stderr.trim().split('\n').slice(0, 3).join('\n   '));
    }
  }
  if (blocked.length) {
    console.error('\n' + '='.repeat(60));
    console.error('🔴 擷取中止：以下網站有既有的否決判定（G-143）');
    console.error('='.repeat(60));
    for (const b of blocked) {
      console.error(`\n${b.job.slug}  ←  ${b.job.url}`);
      console.error(b.report.split('\n').map(l => '  ' + l).join('\n'));
    }
    console.error('='.repeat(60));
    console.error('先讀完否決理由。判準是網域不是 slug —— 換 slug 不會讓否決失效。');
    console.error('確定要推翻既有判定時，加 --force-recapture 並在 --note 寫明推翻的理由。');
    console.error('='.repeat(60) + '\n');
    process.exit(4);
  }
}

try {
  const launchOpts = {};
  if (attachPort) launchOpts.attachPort = +attachPort;
  if (profileDir) launchOpts.userDataDir = profileDir.replace(/^~/, process.env.HOME);
  if (wantLogin)  launchOpts.headful = true;

  const browser = await cdp.launch(launchOpts);
  console.log('瀏覽器:', browser);
  if (attachPort) console.log(`（接上 127.0.0.1:${attachPort} 的 Chrome，結束時不會關閉它）`);
  if (profileDir) console.log(`（設定檔：${launchOpts.userDataDir}）`);

  /* headful + 手動登入：等使用者按 Enter */
  if (wantLogin) {
    console.log('\n瀏覽器視窗已開啟。');
    console.log('請在視窗裡登入目標網站，登入完成後回到這裡按 Enter 繼續…');
    await new Promise(res => {
      process.stdin.resume();
      process.stdin.once('data', () => { process.stdin.pause(); res(); });
    });
    console.log('繼續抓取…\n');
  }

  console.log('待抓取:', jobs.length, '個\n');

  for (const [i, job] of jobs.entries()) {
    const label = `[${i + 1}/${jobs.length}] ${job.slug}`;
    try {
      console.log(`${label} 抓取中… ${job.url}`);
      const meta = await capture(cdp, { ...job, updateReason, dryRun });
      if (meta.dryRun) { results.push({ ok: true, ...meta }); continue; }
      console.log(`${label} ✓ ${meta.title}`);
      console.log(`         元素 ${meta.stats.elementCount} / 按鈕 ${meta.stats.buttonSamples} / 卡片 ${meta.stats.cardSamples} / CSS變數 ${meta.stats.cssVarCount}`);
      console.log(`         HTML ${(meta.stats.htmlBytes/1024).toFixed(0)}KB, CSS ${(meta.stats.cssBytes/1024).toFixed(0)}KB`);
      // ⚠ 樣本健康度警告必須印出來 —— 見 sampleHealth 的說明
      for (const w of (meta.sampleHealth?.warnings || [])) {
        console.log(`         ⚠️  ${w}`);
      }
      console.log('');
      results.push({ ok: true, ...meta });
    } catch (e) {
      console.log(`${label} ✗ 失敗: ${e.message}\n`);
      results.push({ ok: false, slug: job.slug, url: job.url, error: e.message });
    }
  }
} catch (e) {
  console.error('致命錯誤:', e.message);
} finally {
  cdp.close();
}

// 更新總目錄
const catalogPath = path.join(ROOT, 'catalog', 'index.json');
let catalog = [];
if (existsSync(catalogPath)) {
  try { catalog = JSON.parse(await readFile(catalogPath, 'utf8')); } catch {}
}
for (const r of results.filter(r => r.ok)) {
  catalog = catalog.filter(c => c.slug !== r.slug);
  catalog.push({
    slug: r.slug, style: r.style, title: r.title,
    sourceUrl: r.sourceUrl, capturedAt: r.capturedAt, note: r.note,
    extracted: false
  });
}
catalog.sort((a, b) => (a.style + a.slug).localeCompare(b.style + b.slug));
await mkdir(path.dirname(catalogPath), { recursive: true });
await writeFile(catalogPath, JSON.stringify(catalog, null, 2));

const ok = results.filter(r => r.ok).length;
console.log('='.repeat(52));
console.log(`完成 ${ok}/${results.length}，目錄共 ${catalog.length} 筆`);
if (results.some(r => !r.ok)) {
  console.log('失敗項目：');
  results.filter(r => !r.ok).forEach(r => console.log(`  - ${r.slug}: ${r.error}`));
}
process.exit(0);
