#!/usr/bin/env node
/* 2026-10-16 原站實測：ant.design 的捲動邊界宣告是不是真的在作用
 *
 * ── 為什麼不能只看 styles.css（G-27 / chain-brake 同款）──
 *   🔴 `overscroll-behavior` 寫在**不可捲**的元素上完全沒有效果
 *      （捲動鏈根本不經過它），而靜態 grep 看不出這個差別。
 *   🔴 `scrollbar-gutter: stable` 同理 —— 它只對建立捲動容器的元素有意義。
 *   ⇒ 所以每一條都量 **computed 值 ＋ scrollHeight/clientHeight**。
 *
 * ── 雙主題（KNOWN-ISSUES 2026-10-02 / 10-03）──
 *   🔴 `theme-modes.json` 對本站報 `dualTheme: false`，但同一份檔案裡
 *      `mechanism.classes` 有 `dark` ⇒ 自相矛盾，不可當成單一主題的證據。
 *   ⇒ 這裡自己用 CDP 兩輪量：`Emulation.setEmulatedMedia` 切
 *      prefers-color-scheme，並各自重新讀取 computed（**不共用快照** ——
 *      那正是 10-14 `changedVars` 永遠空掉的原因）。
 *
 * 用法：node scripts/_gh-live-2026-10-16.mjs
 * 退出碼：0 = 全部量到；1 = 有量測失敗（印出哪一項）
 */
import { spawn } from "node:child_process";
import { rmSync } from "node:fs";

const CHROME = "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

class CDP {
  constructor() {
    this.id = 0; this.pending = new Map(); this.ws = null; this.proc = null;
    this.closed = false; this.hooked = false; this.profile = null;
  }
  async launch() {
    this.port = 9100 + Math.floor(Math.random() * 800);
    this.profile = `/tmp/dl-ghlive-${Date.now()}`;
    this.proc = spawn(CHROME, [
      "--headless=new", "--disable-gpu", "--no-sandbox",
      `--remote-debugging-port=${this.port}`, `--user-data-dir=${this.profile}`,
      "--no-first-run", "--disable-extensions", "--disable-sync",
      "--disable-background-networking", "--disable-features=Translate",
      "--mute-audio", "--window-size=1440,900", "about:blank",
    ], { stdio: "ignore", detached: true });
    /* 🔴 spawn 的下一行就掛 exit handler —— 等待迴圈是最容易洩漏的窗口 */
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
    if (!ver) throw new Error("Chrome CDP 啟動逾時");
    this.ws = new WebSocket(ver.webSocketDebuggerUrl);
    await new Promise((res, rej) => {
      this.ws.onopen = res;
      this.ws.onerror = () => rej(new Error("CDP WebSocket 連線失敗"));
    });
    this.ws.onmessage = (e) => {
      const m = JSON.parse(e.data);
      if (m.id && this.pending.has(m.id)) {
        const { res, rej } = this.pending.get(m.id);
        this.pending.delete(m.id);
        m.error ? rej(new Error(m.method + ": " + JSON.stringify(m.error))) : res(m.result);
      }
    };
    return ver.Browser;
  }
  #hook() {
    if (this.hooked) return;
    this.hooked = true;
    this.onExit = () => this.close();
    this.onSignal = (s) => { this.close(); process.exit(s === "SIGINT" ? 130 : 143); };
    process.on("exit", this.onExit);
    process.on("SIGINT", this.onSignal);
    process.on("SIGTERM", this.onSignal);
    process.on("SIGHUP", this.onSignal);
  }
  #unhook() {
    try {
      process.off("exit", this.onExit); process.off("SIGINT", this.onSignal);
      process.off("SIGTERM", this.onSignal); process.off("SIGHUP", this.onSignal);
    } catch {}
  }
  send(method, params = {}, sessionId) {
    return new Promise((res, rej) => {
      const msg = { id: ++this.id, method, params };
      if (sessionId) msg.sessionId = sessionId;
      this.pending.set(msg.id, { res, rej });
      this.ws.send(JSON.stringify(msg));
      setTimeout(() => {
        if (this.pending.has(msg.id)) { this.pending.delete(msg.id); rej(new Error(`${method} 逾時`)); }
      }, 60000);
    });
  }
  async newPage() {
    const { targetId } = await this.send("Target.createTarget", { url: "about:blank" });
    const { sessionId } = await this.send("Target.attachToTarget", { targetId, flatten: true });
    this.sid = sessionId;
    await this.send("Page.enable", {}, sessionId);
    await this.send("Runtime.enable", {}, sessionId);
    await this.send("Emulation.setEmulatedMedia", { features: [] }, sessionId).catch(() => {});
    await this.send("Log.enable", {}, sessionId).catch(() => {});
    return sessionId;
  }
  s(m, p = {}) { return this.send(m, p, this.sid); }
  async evaluate(expression) {
    const r = await this.s("Runtime.evaluate", { expression, returnByValue: true, awaitPromise: true });
    if (r.exceptionDetails) throw new Error(r.exceptionDetails.text || "eval 失敗");
    return r.result.value;
  }
  close() {
    if (this.closed) return;
    this.closed = true;
    try { this.ws?.close(); } catch {}
    try { process.kill(-this.proc.pid, "SIGKILL"); } catch { try { this.proc?.kill("SIGKILL"); } catch {} }
    if (this.profile?.startsWith("/tmp/")) {
      try { rmSync(this.profile, { recursive: true, force: true }); } catch {}
    }
    this.#unhook();
  }
}

/* 量一個選擇器：computed 的邊界屬性 ＋ 是否真的可捲 */
const PROBE = (sel) => `(() => {
  const els = [...document.querySelectorAll(${JSON.stringify(sel)})];
  return els.slice(0, 4).map((el) => {
    const cs = getComputedStyle(el);
    return {
      sel: ${JSON.stringify(sel)},
      cls: (el.className || "").toString().slice(0, 70),
      obY: cs.getPropertyValue("overscroll-behavior-y").trim(),
      obX: cs.getPropertyValue("overscroll-behavior-x").trim(),
      gutter: cs.getPropertyValue("scrollbar-gutter").trim(),
      sbw: cs.getPropertyValue("scrollbar-width").trim(),
      sbc: cs.getPropertyValue("scrollbar-color").trim(),
      anchor: cs.getPropertyValue("overflow-anchor").trim(),
      ovY: cs.overflowY, ovX: cs.overflowX,
      sh: el.scrollHeight, ch: el.clientHeight,
      sw: el.scrollWidth, cw: el.clientWidth,
      scrollableY: el.scrollHeight > el.clientHeight + 1,
      scrollableX: el.scrollWidth > el.clientWidth + 1,
    };
  });
})()`;

const fails = [];
const cdp = new CDP();
try {
  console.log(`瀏覽器: ${await cdp.launch()}\n`);
  await cdp.newPage();

  /* ── ① 首頁：html 的 contain、scrollbar token ───────────────── */
  console.log("══ ① https://ant.design/ ──────────────────────────────");
  await cdp.s("Page.navigate", { url: "https://ant.design/" });
  await sleep(6000);
  for (const sel of ["html", "body"]) {
    const r = await cdp.evaluate(PROBE(sel));
    for (const x of r) {
      console.log(`  ${sel.padEnd(10)} ob-y=${x.obY.padEnd(8)} gutter=${x.gutter.padEnd(8)} ` +
        `sbw=${x.sbw.padEnd(5)} sbc=${(x.sbc || "-").slice(0, 34).padEnd(34)} ` +
        `捲動 ${x.sh}/${x.ch} ${x.scrollableY ? "✅可捲" : "🔴不可捲"}`);
    }
  }

  /* ── ② 元件文件頁：scrollbar-gutter: stable 的兩個真實落點 ──── */
  console.log("\n══ ② https://ant.design/components/table （.dumi-default-table-content）");
  await cdp.s("Page.navigate", { url: "https://ant.design/components/table" });
  await sleep(8000);
  for (const sel of [
    ".markdown .dumi-default-table-content",
    ".markdown .dumi-default-source-code > pre.prism-code",
  ]) {
    const r = await cdp.evaluate(PROBE(sel));
    if (!r.length) { console.log(`  🔴 ${sel} → 0 個元素`); fails.push(sel); continue; }
    for (const x of r) {
      const okX = x.scrollableX || x.scrollableY;
      console.log(`  ${x.cls.slice(0, 44).padEnd(46)} gutter=${x.gutter.padEnd(8)} ` +
        `ov=${x.ovX}/${x.ovY} 橫 ${x.sw}/${x.cw} 縱 ${x.sh}/${x.ch} ` +
        `${okX ? "✅可捲" : "⚠不可捲（此實例內容不足）"}`);
    }
  }

  /* ── ③ Message 元件：overscroll-behavior: contain 在真元件上 ── */
  console.log("\n══ ③ https://ant.design/components/message （.ant-message）");
  await cdp.s("Page.navigate", { url: "https://ant.design/components/message" });
  await sleep(8000);
  const clicked = await cdp.evaluate(`(() => {
    const b = [...document.querySelectorAll("button.ant-btn")]
      .find((x) => /message|訊息|Display/i.test(x.textContent || ""));
    if (!b) return null;
    b.click();
    return (b.textContent || "").trim().slice(0, 40);
  })()`);
  console.log(`  觸發按鈕：${clicked ?? "🔴 找不到"}`);
  await sleep(1500);
  const msg = await cdp.evaluate(PROBE(".ant-message"));
  if (!msg.length) { console.log("  🔴 .ant-message 未出現"); fails.push(".ant-message"); }
  for (const x of msg) {
    console.log(`  .ant-message  ob-y=${x.obY.padEnd(8)} ob-x=${x.obX.padEnd(8)} ` +
      `sbw=${x.sbw.padEnd(5)} ov=${x.ovX}/${x.ovY} 縱 ${x.sh}/${x.ch}`);
  }

  /* ── ④ 雙主題：兩輪各自重新讀 computed，不共用快照 ─────────── */
  console.log("\n══ ④ 雙主題兩輪實測（🔴 每輪重新讀，不共用快照）");
  const VARS = `(() => {
    const cs = getComputedStyle(document.documentElement);
    const bs = getComputedStyle(document.body);
    const out = { bg: bs.backgroundColor, ink: bs.color, htmlBg: cs.backgroundColor,
                  htmlCls: document.documentElement.className,
                  scheme: cs.getPropertyValue("color-scheme").trim(), vars: {} };
    for (const sheet of document.styleSheets) {
      let rules; try { rules = sheet.cssRules; } catch { continue; }
      for (const r of rules || []) {
        if (!r.style) continue;
        for (const p of r.style) if (p.startsWith("--ant-color") || p.startsWith("--ant-blue"))
          out.vars[p] = cs.getPropertyValue(p).trim();
      }
    }
    return out;
  })()`;
  const rounds = {};
  for (const mode of ["light", "dark"]) {
    await cdp.s("Emulation.setEmulatedMedia", {
      features: [{ name: "prefers-color-scheme", value: mode }],
    });
    await cdp.s("Page.navigate", { url: "https://ant.design/components/button" });
    await sleep(7000);
    rounds[mode] = await cdp.evaluate(VARS);
    const r = rounds[mode];
    console.log(`  ${mode.padEnd(6)} body bg=${r.bg.padEnd(22)} ink=${r.ink.padEnd(22)} ` +
      `html.class="${r.htmlCls}" color-scheme=${r.scheme || "-"} tokens=${Object.keys(r.vars).length}`);
  }
  const L = rounds.light, D = rounds.dark;
  const changed = Object.keys({ ...L.vars, ...D.vars })
    .filter((k) => (L.vars[k] || "") !== (D.vars[k] || ""));
  console.log(`  🔴 兩輪差異：body bg ${L.bg === D.bg ? "相同" : "不同"}，` +
    `變數有 ${changed.length} 個不同（共 ${Object.keys(L.vars).length}）`);
  for (const k of changed.slice(0, 10)) console.log(`      ${k}: ${L.vars[k]}  →  ${D.vars[k]}`);
  if (L.bg === D.bg && !changed.length) {
    console.log("  ⇒ 判定：單一主題（兩輪完全相同）");
  } else {
    console.log("  ⇒ 判定：🔴 雙主題（theme-modes.json 的 dualTheme:false 是錯的）");
  }
} catch (e) {
  console.error("🔴 量測失敗：" + e.message);
  fails.push(e.message);
} finally {
  cdp.close();
}
console.log(fails.length ? `\n🔴 ${fails.length} 項未量到：${fails.join(", ")}` : "\n✅ 全部量到");
process.exit(fails.length ? 1 : 0);
