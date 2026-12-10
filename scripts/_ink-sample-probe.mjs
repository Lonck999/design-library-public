/**
 * _ink-sample-probe.mjs — 從凍結頁實際渲染取樣「內文色」
 *
 * KNOWN-ISSUES 的 innocent-drinks 條目結尾寫著：
 *   「真正的解法可能需要『原站實際渲染的內文區塊取樣』而非統計推測」
 *
 * 三個統計判準都被否決過（body 繼承值、面積權重、CSS 出現次數），
 * 共同病因：**統計量測不出「哪一塊是內文」**。
 *   · 面積最大 → 深色站的白字面積本來就大
 *   · CSS 次數最多 → 次要文字、反白區塊宣告次數本來就多
 *
 * 這支改成量「真正在跑的段落文字」：
 *   ① 找可見的 <p>/<li>，字級 12–24px（排除標題與微型註記）
 *   ② 排除「疊在深色區塊上」的段落（反白字不是內文色）
 *   ③ 依**文字總長度**加權（不是元素數、不是面積）
 *      —— 內文的定義就是「字最多的那一種顏色」
 *
 * 🔴 G-82：離線頁的外部 stylesheet 載不到，必須注入 capture 的
 *    styles.css，否則量到的是無樣式頁面（themesberg 全空、
 *    monocle 三區段全空都是這個）。
 *
 * 🔴 驗收門檻沿用前一版評估：**已通過的站必須全部一致**。
 *    只要弄壞任何一個既有共識，就是 G-53/G-67 的作弊，直接否決。
 *
 * 用法：node scripts/_ink-sample-probe.mjs [slug...]
 *      不給 slug 就掃全庫，結果寫 /tmp/ink-sample.json
 */
import { spawn } from 'node:child_process';
import { readFileSync, existsSync, writeFileSync, readdirSync } from 'node:fs';
import path from 'node:path';

const ROOT = '~/AIAgent/design-library';
const CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const sleep = ms => new Promise(r => setTimeout(r, ms));

const slugs = process.argv.slice(2).length
  ? process.argv.slice(2)
  : readdirSync(path.join(ROOT, 'captures'))
      .filter(d => existsSync(path.join(ROOT, 'captures', d, 'page.html')));

class CDP {
  async launch() {
    this.port = 9800 + Math.floor(Math.random() * 150);
    this.proc = spawn(CHROME, [
      `--remote-debugging-port=${this.port}`, '--headless=new', '--disable-gpu',
      '--no-first-run', '--allow-file-access-from-files',
      `--user-data-dir=/tmp/ink-${this.port}`, 'about:blank',
    ], { stdio: 'ignore' });
    await sleep(2200);
    const list = await (await fetch(`http://127.0.0.1:${this.port}/json/list`)).json();
    this.sock = new WebSocket(list.find(t => t.type === 'page').webSocketDebuggerUrl);
    await new Promise(r => this.sock.addEventListener('open', r));
    this.id = 0; this.pending = new Map();
    this.sock.addEventListener('message', e => {
      const m = JSON.parse(e.data);
      if (m.id && this.pending.has(m.id)) { this.pending.get(m.id)(m); this.pending.delete(m.id); }
    });
  }
  send(method, params = {}) {
    return new Promise(res => {
      const i = ++this.id; this.pending.set(i, res);
      this.sock.send(JSON.stringify({ id: i, method, params }));
    });
  }
  async ev(expr) {
    const r = await this.send('Runtime.evaluate', { expression: expr, returnByValue: true });
    return r.result?.result?.value;
  }
  kill() { try { this.sock.close(); } catch {} try { this.proc.kill(); } catch {} }
}

const EXTRACT = `
(() => {
  const toRgb = (s) => {
    const m = String(s).match(/rgba?\\((\\d+),\\s*(\\d+),\\s*(\\d+)(?:,\\s*([\\d.]+))?\\)/);
    if (!m) return null;
    return { r: +m[1], g: +m[2], b: +m[3], a: m[4] == null ? 1 : +m[4] };
  };
  const lum = (c) => {
    const f = v => { v /= 255; return v <= 0.03928 ? v/12.92 : Math.pow((v+0.055)/1.055, 2.4); };
    return 0.2126*f(c.r) + 0.7152*f(c.g) + 0.0722*f(c.b);
  };
  /* 該元素背後的實際底色（走堆疊，不只走 parent —— G-80） */
  const bgBehind = (el) => {
    let n = el;
    while (n && n !== document.documentElement) {
      const s = getComputedStyle(n);
      const c = toRgb(s.backgroundColor);
      if (c && c.a > 0.5) return c;
      n = n.parentElement;
    }
    const b = toRgb(getComputedStyle(document.body).backgroundColor);
    return b && b.a > 0.5 ? b : { r: 255, g: 255, b: 255, a: 1 };
  };

  const tally = new Map();   // 顏色 → 文字總長度
  let sampled = 0, skippedDark = 0;

  for (const el of document.querySelectorAll('p, li')) {
    const txt = (el.textContent || '').trim();
    if (txt.length < 20) continue;                    // 太短的不算內文
    if (el.querySelector('p, li')) continue;          // 只取葉節點，避免重複計算
    const s = getComputedStyle(el);
    if (s.display === 'none' || s.visibility === 'hidden') continue;
    const r = el.getBoundingClientRect();
    if (r.width < 40) continue;
    const fs = parseFloat(s.fontSize);
    if (!(fs >= 12 && fs <= 24)) continue;            // 排除標題與微型註記

    const col = toRgb(s.color);
    if (!col || col.a < 0.5) continue;

    /* 🔴 反白字不是內文色：文字亮、底暗 → 那是深色區塊，跳過 */
    const bg = bgBehind(el);
    if (lum(col) > lum(bg)) { skippedDark += txt.length; continue; }

    const key = \`rgb(\${col.r}, \${col.g}, \${col.b})\`;
    tally.set(key, (tally.get(key) || 0) + txt.length);
    sampled += txt.length;
  }

  const ranked = [...tally.entries()].sort((a, b) => b[1] - a[1]);
  return JSON.stringify({
    winner: ranked[0]?.[0] ?? null,
    winnerChars: ranked[0]?.[1] ?? 0,
    totalChars: sampled,
    share: sampled ? +(ranked[0][1] / sampled).toFixed(3) : 0,
    top: ranked.slice(0, 4).map(([c, n]) => ({ color: c, chars: n })),
    skippedDarkChars: skippedDark,
  });
})()
`;

const results = {};
for (const slug of slugs) {
  const dir = path.join(ROOT, 'captures', slug);
  const html = path.join(dir, 'page.html');
  const cssPath = path.join(dir, 'styles.css');
  if (!existsSync(html)) { results[slug] = { error: 'no page.html' }; continue; }

  const cdp = new CDP();
  try {
    await cdp.launch();
    await cdp.send('Page.enable');
    await cdp.send('Emulation.setDeviceMetricsOverride',
      { width: 1440, height: 900, deviceScaleFactor: 1, mobile: false });
    await cdp.send('Page.navigate', { url: 'file://' + html });
    await sleep(3200);

    /* G-82：外部 stylesheet 離線載不到，注入 capture 的 styles.css */
    if (existsSync(cssPath)) {
      const css = readFileSync(cssPath, 'utf-8');
      await cdp.ev(`(()=>{const s=document.createElement('style');s.textContent=${JSON.stringify(css)};document.head.appendChild(s);return 1;})()`);
      await sleep(1200);
    }
    const raw = await cdp.ev(EXTRACT);
    results[slug] = raw ? JSON.parse(raw) : { error: 'no result' };
  } catch (e) {
    results[slug] = { error: String(e).slice(0, 120) };
  } finally {
    cdp.kill();
    await sleep(300);
  }
  const r = results[slug];
  console.log(`${slug.padEnd(26)} ${r.error ? '✗ ' + r.error : `${r.winner ?? '(無)'}  ${Math.round((r.share||0)*100)}%  ${r.totalChars} 字`}`);
}

writeFileSync('/tmp/ink-sample.json', JSON.stringify(results, null, 2));
console.log('\n→ /tmp/ink-sample.json');
