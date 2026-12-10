#!/usr/bin/env node
/* 2026-10-16 補量（第一輪漏掉的兩件事）
 *
 * ① 🔴 `html` 上是 `overscroll-behavior-x: contain` —— **單軸長手**。
 *    第一輪我只印 ob-y 得到 auto，差點寫成「宣告沒生效」。
 *    ⇒ 單軸宣告必須兩軸都印，否則「另一軸是 auto」會被讀成失效。
 *
 * ② 🔴 第一輪說「113 個 token 有 0 個不同」—— 要先確認那些值不是空字串。
 *    ant.design 的 CSS 變數掛在 `css-var-_r_*` 這種 scoped class 上，
 *    不在 `:root` ⇒ 從 documentElement 讀必然全空，
 *    而「全空」相減之後也是「0 個不同」，**與「真的沒變」不可分辨**
 *    （KNOWN-ISSUES 2026-10-14 `changedVars` 永遠空掉的同型）。
 *
 * ③ 雙主題機制：styles.css 出現 `[data-prefers-color="dark"]`，
 *    而 theme-modes.json 報 `classes:["dark"]` —— 查哪個是真的。
 *
 * 用法：node scripts/_gh-live2-2026-10-16.mjs
 */
import { spawn } from "node:child_process";
import { rmSync } from "node:fs";

const CHROME = "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

class CDP {
  constructor() { this.id = 0; this.pending = new Map(); this.closed = false; this.hooked = false; }
  async launch() {
    this.port = 9100 + Math.floor(Math.random() * 800);
    this.profile = `/tmp/dl-ghlive2-${Date.now()}`;
    this.proc = spawn(CHROME, [
      "--headless=new", "--disable-gpu", "--no-sandbox",
      `--remote-debugging-port=${this.port}`, `--user-data-dir=${this.profile}`,
      "--no-first-run", "--disable-extensions", "--disable-sync",
      "--disable-background-networking", "--mute-audio",
      "--window-size=1440,900", "about:blank",
    ], { stdio: "ignore", detached: true });
    this.#hook();
    const t0 = Date.now(); let ver;
    while (Date.now() - t0 < 25000) {
      try { const r = await fetch(`http://127.0.0.1:${this.port}/json/version`); if (r.ok) { ver = await r.json(); break; } } catch {}
      await sleep(300);
    }
    if (!ver) throw new Error("Chrome CDP 啟動逾時");
    this.ws = new WebSocket(ver.webSocketDebuggerUrl);
    await new Promise((res, rej) => { this.ws.onopen = res; this.ws.onerror = () => rej(new Error("CDP 連線失敗")); });
    this.ws.onmessage = (e) => {
      const m = JSON.parse(e.data);
      if (m.id && this.pending.has(m.id)) {
        const { res, rej } = this.pending.get(m.id); this.pending.delete(m.id);
        m.error ? rej(new Error(m.method + ": " + JSON.stringify(m.error))) : res(m.result);
      }
    };
    return ver.Browser;
  }
  #hook() {
    if (this.hooked) return; this.hooked = true;
    this.onExit = () => this.close();
    this.onSignal = (s) => { this.close(); process.exit(s === "SIGINT" ? 130 : 143); };
    for (const e of ["exit", "SIGINT", "SIGTERM", "SIGHUP"])
      process.on(e, e === "exit" ? this.onExit : this.onSignal);
  }
  send(method, params = {}, sessionId) {
    return new Promise((res, rej) => {
      const msg = { id: ++this.id, method, params };
      if (sessionId) msg.sessionId = sessionId;
      this.pending.set(msg.id, { res, rej });
      this.ws.send(JSON.stringify(msg));
      setTimeout(() => { if (this.pending.has(msg.id)) { this.pending.delete(msg.id); rej(new Error(`${method} 逾時`)); } }, 60000);
    });
  }
  async newPage() {
    const { targetId } = await this.send("Target.createTarget", { url: "about:blank" });
    const { sessionId } = await this.send("Target.attachToTarget", { targetId, flatten: true });
    this.sid = sessionId;
    for (const d of ["Page.enable", "Runtime.enable"]) await this.send(d, {}, sessionId);
    return sessionId;
  }
  s(m, p = {}) { return this.send(m, p, this.sid); }
  async evaluate(expression) {
    const r = await this.s("Runtime.evaluate", { expression, returnByValue: true, awaitPromise: true });
    if (r.exceptionDetails) throw new Error(r.exceptionDetails.text || "eval 失敗");
    return r.result.value;
  }
  close() {
    if (this.closed) return; this.closed = true;
    try { this.ws?.close(); } catch {}
    try { process.kill(-this.proc.pid, "SIGKILL"); } catch { try { this.proc?.kill("SIGKILL"); } catch {} }
    if (this.profile?.startsWith("/tmp/")) { try { rmSync(this.profile, { recursive: true, force: true }); } catch {} }
  }
}

const cdp = new CDP();
try {
  console.log(`瀏覽器: ${await cdp.launch()}\n`);
  await cdp.newPage();

  /* ── ① html 兩軸都印 ─────────────────────────────────────── */
  console.log("══ ① html 的 overscroll 兩軸（🔴 單軸宣告必須兩軸都印）");
  await cdp.s("Page.navigate", { url: "https://ant.design/" });
  await sleep(6500);
  const ax = await cdp.evaluate(`(() => {
    const h = document.documentElement, b = document.body;
    const g = (el) => { const cs = getComputedStyle(el); return {
      x: cs.getPropertyValue("overscroll-behavior-x").trim(),
      y: cs.getPropertyValue("overscroll-behavior-y").trim(),
      sh: el.scrollHeight, ch: el.clientHeight, sw: el.scrollWidth, cw: el.clientWidth }; };
    return { html: g(h), body: g(b) };
  })()`);
  for (const [k, v] of Object.entries(ax))
    console.log(`  ${k.padEnd(5)} ob-x=${v.x.padEnd(9)} ob-y=${v.y.padEnd(9)} ` +
      `縱 ${v.sh}/${v.ch} 橫 ${v.sw}/${v.cw}`);
  console.log(`  ⇒ ${ax.html.x === "contain" && ax.html.y === "auto"
    ? "🔴 單軸：橫向截斷（擋左右滑手勢的上一頁）、縱向刻意留 auto（保留下拉更新／橡皮筋）"
    : "與預期不符，要重查"}`);

  /* ── ② token 的值是不是空字串 ────────────────────────────── */
  console.log("\n══ ② CSS 變數到底讀不讀得到（🔴 空字串相減也是「0 個不同」）");
  const vt = await cdp.evaluate(`(() => {
    const root = getComputedStyle(document.documentElement);
    const names = new Set();
    for (const sheet of document.styleSheets) {
      let rules; try { rules = sheet.cssRules; } catch { continue; }
      for (const r of rules || []) { if (!r.style) continue;
        for (const p of r.style) if (p.startsWith("--ant-color")) names.add(p); }
    }
    const arr = [...names];
    const fromRoot = arr.map((n) => root.getPropertyValue(n).trim());
    const holder = document.querySelector('[class*="css-var-"]');
    const hs = holder ? getComputedStyle(holder) : null;
    const fromHolder = hs ? arr.map((n) => hs.getPropertyValue(n).trim()) : [];
    return { total: arr.length,
      rootEmpty: fromRoot.filter((v) => !v).length,
      holderCls: holder ? (holder.className || "").toString().slice(0, 60) : null,
      holderEmpty: fromHolder.filter((v) => !v).length,
      sample: arr.slice(0, 5).map((n, i) => [n, fromRoot[i], fromHolder[i]]) };
  })()`);
  console.log(`  --ant-color* 共 ${vt.total} 個`);
  console.log(`  從 documentElement 讀：${vt.rootEmpty}/${vt.total} 個是空字串` +
    `${vt.rootEmpty === vt.total ? "  🔴 全空 ⇒ 第一輪的「0 個不同」是假象，不是「沒變」" : ""}`);
  console.log(`  scoped 持有者：${vt.holderCls ?? "🔴 找不到"}`);
  console.log(`  從它讀：${vt.holderEmpty}/${vt.total} 個是空字串`);
  for (const [n, a, b] of vt.sample)
    console.log(`      ${n.padEnd(34)} root="${a}"  holder="${b}"`);

  /* ── ③ 雙主題機制：attribute 還是 class ──────────────────── */
  console.log("\n══ ③ 雙主題機制 ＋ 從 scoped 持有者兩輪量 token");
  const SNAP = `(() => {
    const h = document.documentElement, b = document.body;
    const holder = document.querySelector('[class*="css-var-"]');
    const hs = holder ? getComputedStyle(holder) : getComputedStyle(h);
    const names = new Set();
    for (const sheet of document.styleSheets) {
      let rules; try { rules = sheet.cssRules; } catch { continue; }
      for (const r of rules || []) { if (!r.style) continue;
        for (const p of r.style) if (p.startsWith("--ant-color")) names.add(p); }
    }
    const vars = {};
    for (const n of names) vars[n] = hs.getPropertyValue(n).trim();
    return { bg: getComputedStyle(b).backgroundColor, ink: getComputedStyle(b).color,
      htmlCls: h.className, attrs: [...h.attributes].map((a) => a.name + "=" + a.value).join(" ").slice(0, 160),
      bodyAttrs: [...b.attributes].map((a) => a.name + "=" + a.value).join(" ").slice(0, 120),
      scheme: getComputedStyle(h).getPropertyValue("color-scheme").trim(), vars };
  })()`;
  const R = {};
  for (const mode of ["light", "dark"]) {
    await cdp.s("Emulation.setEmulatedMedia", { features: [{ name: "prefers-color-scheme", value: mode }] });
    await cdp.s("Page.navigate", { url: "https://ant.design/components/button" });
    await sleep(7000);
    R[mode] = await cdp.evaluate(SNAP);
    const r = R[mode];
    console.log(`  ${mode.padEnd(5)} bg=${r.bg.padEnd(22)} scheme=${r.scheme || "-"}`);
    console.log(`        html 屬性：${r.attrs}`);
    console.log(`        讀到 ${Object.keys(r.vars).length} 個 token，` +
      `其中 ${Object.values(r.vars).filter((v) => !v).length} 個空`);
  }
  const keys = [...new Set([...Object.keys(R.light.vars), ...Object.keys(R.dark.vars)])];
  const diff = keys.filter((k) => (R.light.vars[k] || "") !== (R.dark.vars[k] || ""));
  console.log(`\n  🔴 兩輪 token 差異：${diff.length} / ${keys.length}`);
  for (const k of diff.slice(0, 14))
    console.log(`      ${k.padEnd(36)} ${(R.light.vars[k] || "∅").padEnd(26)} → ${R.dark.vars[k] || "∅"}`);
} catch (e) {
  console.error("🔴 " + e.message);
  process.exitCode = 1;
} finally {
  cdp.close();
}
