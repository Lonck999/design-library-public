#!/usr/bin/env node
/* 2026-10-29 plot-cell bundle 主張驗證
 *
 * 每條主張都對到「拿掉它就會壞的那件事」（G-195 ③）；負向控制見 _pc-negctl-2026-10-29.sh。
 *   ① 長度 ＝ 可達軌道 × value/max（bar 量 ::before 寬、column 量 ::after 高），偏差 ≤1.5px，量到條數 ≥ N
 *   ② 圓餅：每片 ::before 的 computed background-image 是 conic-gradient，且第 2 個色停駐點角度 ＝ 360×end
 *   ③ 面積：::before clip-path 的兩個 y ＝ 高 −（高 − room）× from/max、× value/max
 *   ④ 每格 td 有可讀文字（textContent 非空）—— 原站 280/320 格是空的，本份升成紅線
 *   ⑤ 值不在 CSS：bundle 所有 .css 去註解後不得出現 --value: 數字 / --start: 數字 / --end: 數字（:root 的 0 預設除外）
 *   ⑥ 數值文字落在頁面底色上：bar 的值文字盒不與長條 ::before 盒重疊
 *   ⑦ 不撐破：1280／768／390 三寬 scrollWidth ≤ 要求寬（G-195 ②：比要求值，不比 innerWidth）
 *   ⑧ update() 只改 --value：呼叫後 tbody td 數量不變、第 1 條長度隨新值改變
 *   ⑨ CSS 關掉時資料還在：停用所有樣式表後 table 的 innerText 含所有值文字
 *
 * 用法：node scripts/_pc-claims-2026-10-29.mjs   （環境變數 B=bundles/xxx 可換受測目錄，給負向控制用）
 */
import { readFileSync, readdirSync, statSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { CDP, sleep } from "./_pc-cdp-2026-10-29.mjs";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const B = (process.env.B || "").startsWith("/") ? process.env.B : join(ROOT, process.env.B || "bundles/plot-cell");
let fail = 0, pass = 0;
const ok = (c, m) => { console.log((c ? "  ✓ " : "  ✗ ") + m); c ? pass++ : fail++; };

/* ⑤ 靜態掃描 */
function cssFiles(d) {
  return readdirSync(d).flatMap((f) => { const p = join(d, f); return statSync(p).isDirectory() ? cssFiles(p) : (f.endsWith(".css") ? [p] : []); });
}
{
  console.log("\n【⑤ 值不在 CSS】");
  const hits = [];
  for (const f of cssFiles(B)) {
    const src = readFileSync(f, "utf8").replace(/\/\*[\s\S]*?\*\//g, "");
    for (const m of src.matchAll(/--(value|start|end|from|size)\s*:\s*(-?[\d.]+)\s*[;}]/g)) hits.push(f.replace(B + "/", "") + " " + m[0]);
  }
  ok(hits.length === 0, `CSS 檔裡寫死的資料值 ${hits.length} 處` + (hits.length ? "：" + hits.slice(0, 3).join(" | ") : ""));
}

const PROBE = `(() => {
  const px = (s) => parseFloat(s) || 0;
  const room = (el, v = "--pc-value-room") => { const d = document.createElement("div"); d.style.inlineSize = "var(" + v + ")"; d.style.position = "absolute"; el.appendChild(d); const w = d.getBoundingClientRect().width; d.remove(); return w; };
  const res = { bars: [], cols: [], pies: [], areas: [], empty: 0, cells: 0, overlap: 0, overlapN: 0 };
  for (const t of document.querySelectorAll("table.pc-chart")) {
    const max = px(getComputedStyle(t).getPropertyValue("--max")) || 1;
    for (const td of t.querySelectorAll("tbody td")) {
      res.cells++;
      if (!td.textContent.trim()) res.empty++;
      const v = px(td.style.getPropertyValue("--value"));
      const r = td.getBoundingClientRect();
      if (t.classList.contains("pc-chart--bar")) {
        const cs = getComputedStyle(td);
        const inner = r.width - px(cs.borderLeftWidth) - px(cs.borderRightWidth) - px(cs.paddingLeft) - px(cs.paddingRight);
        const got = px(getComputedStyle(td, "::before").width);
        res.bars.push({ v, max, got: +got.toFixed(1), want: +((inner - room(td)) * v / max).toFixed(1) });
        /* ⑥ 值文字盒 vs 長條盒 */
        const range = document.createRange(); range.selectNodeContents(td);
        const tr = range.getBoundingClientRect();
        const barL = cs.flexDirection === "row-reverse" ? r.right - px(cs.borderRightWidth) - got : r.left + px(cs.borderLeftWidth);
        const barR = barL + got;
        res.overlapN++;
        if (tr.left < barR - 0.5 && tr.right > barL + 0.5 && got > 0) res.overlap++;
      } else if (t.classList.contains("pc-chart--column")) {
        /* 軌道 ＝ td 自己的內容高（::after 的 100% 參照它）。第一版拿 tbody 減邊框當軌道，每條穩定差 2px×比例 —— 量錯對象 */
        const tcs = getComputedStyle(td);
        const inner = r.height - px(tcs.paddingTop) - px(tcs.paddingBottom) - px(tcs.borderTopWidth) - px(tcs.borderBottomWidth);
        const got = px(getComputedStyle(td, "::after").height);
        res.cols.push({ v, max, got: +got.toFixed(1), want: +((inner - room(td, "--pc-value-room-block")) * v / max).toFixed(1), plot: +(inner - room(td, "--pc-value-room-block")).toFixed(1) });
      } else if (t.classList.contains("pc-chart--pie")) {
        const legend = td.parentElement.querySelector("th").getBoundingClientRect();
        res.legendMin = Math.min(res.legendMin ?? 1e9, legend.width);
        res.legendLines = Math.max(res.legendLines ?? 0, Math.round(legend.height / parseFloat(getComputedStyle(td.parentElement.querySelector("th")).lineHeight)));
        res.pies.push({ end: px(td.style.getPropertyValue("--end")), start: px(td.style.getPropertyValue("--start")), bg: getComputedStyle(td, "::before").backgroundImage });
      } else if (t.classList.contains("pc-chart--area")) {
        const from = px(td.style.getPropertyValue("--from"));
        res.areas.push({ from, v, max, h: r.height, room: room(td, "--pc-value-room-block"), clip: getComputedStyle(td, "::before").clipPath });
      }
    }
  }
  return res;
})()`;

const cdp = new CDP();
try {
  await cdp.launch(); await cdp.newPage();
  await cdp.s("Emulation.setEmulatedMedia", { features: [{ name: "prefers-color-scheme", value: "light" }, { name: "prefers-reduced-motion", value: "reduce" }] });
  for (const ex of ["docs", "report"]) {
    for (const w of [1280, 768, 390]) {
      console.log(`\n【${ex} @${w}】`);
      await cdp.s("Emulation.setDeviceMetricsOverride", { width: w, height: 900, deviceScaleFactor: 1, mobile: false });
      await cdp.s("Page.navigate", { url: `file://${join(B, "examples", ex + ".html")}` });
      await sleep(900);
      const m = await cdp.evaluate(PROBE);
      const badB = m.bars.filter((b) => Math.abs(b.got - b.want) > 1.5);
      ok(m.bars.length >= 5, `① 長條 ${m.bars.length} 條`);
      ok(m.bars.length > 0 && badB.length === 0, `① 長條長度 ＝ 可達軌道 × value/max，偏差>1.5px ${badB.length} 條` + (badB.length ? " 例 " + JSON.stringify(badB.slice(0, 2)) : ""));
      const badC = m.cols.filter((b) => Math.abs(b.got - b.want) > 1.5);
      ok(m.cols.length >= 4, `① 直條 ${m.cols.length} 條`);
      ok(m.cols.length > 0 && badC.length === 0, `① 直條高度 ＝ 可達軌道 × value/max，偏差>1.5px ${badC.length} 條` + (badC.length ? " 例 " + JSON.stringify(badC.slice(0, 2)) : ""));
      /* ② 圓餅：第二個停駐點角度 */
      const badP = m.pies.filter((p) => {
        const degs = [...p.bg.matchAll(/(-?[\d.]+)deg/g)].map((x) => +x[1]);
        const want = 360 * p.end;
        return !/^conic-gradient\(/.test(p.bg) || !degs.some((d) => Math.abs(d - want) < 0.6);
      });
      ok(m.pies.length >= 4, `② 圓餅 ${m.pies.length} 片`);
      ok(m.pies.length > 0 && badP.length === 0, `② 每片 conic-gradient 含 360×end 的停駐點，不符 ${badP.length} 片` + (badP.length ? " 例 " + JSON.stringify(badP[0]).slice(0, 220) : ""));
      /* ③ 面積 */
      const badA = m.areas.filter((a) => {
        /* computed clip-path 保留 calc(P% + Qpx)（第一版只抓 px ⇒ 6/6 假紅）；P% 相對元素高 */
        const ys = [...a.clip.matchAll(/calc\(\s*(-?[\d.]+)%\s*([+-])\s*([\d.]+)px\s*\)|(-?[\d.]+)(%|px)(?=[ ,)])/g)].map((x) =>
          x[1] != null ? a.h * x[1] / 100 + (x[2] === "-" ? -1 : 1) * x[3] : (x[5] === "%" ? a.h * x[4] / 100 : +x[4]));
        const y0 = a.h - (a.h - a.room) * a.from / a.max, y1 = a.h - (a.h - a.room) * a.v / a.max;
        return !/^polygon\(/.test(a.clip) || !ys.some((y) => Math.abs(y - y0) < 1) || !ys.some((y) => Math.abs(y - y1) < 1);
      });
      ok(m.areas.length >= 6, `③ 面積 ${m.areas.length} 段`);
      ok(m.areas.length > 0 && badA.length === 0, `③ 每段梯形兩端高度 ＝ from／value 換算，不符 ${badA.length} 段` + (badA.length ? " 例 " + JSON.stringify(badA[0]).slice(0, 240) : ""));
      /* ⑩ 版面可讀性（Claude 看圖抓到的兩件，量化成斷言）：直條可畫高 ≥ 120px、圓餅圖例每項一行 */
      const minPlot = Math.min(...m.cols.map((c) => c.plot));
      ok(minPlot >= 120, `⑩ 直條可畫高度最小 ${minPlot}px（≥120；第一版 69px 時四根看起來一樣高）`);
      ok(m.legendLines === 1, `⑩ 圓餅圖例最多 ${m.legendLines} 行（應為 1；第一版 390 寬「超商取貨付款」6 行）、最窄 ${Math.round(m.legendMin)}px`);
      ok(m.cells > 0 && m.empty === 0, `④ td ${m.cells} 格，沒有文字的 ${m.empty} 格`);
      ok(m.overlapN > 0 && m.overlap === 0, `⑥ 值文字壓在長條上 ${m.overlap}/${m.overlapN}`);
      const sw = await cdp.evaluate("document.documentElement.scrollWidth");
      ok(sw <= w, `⑦ scrollWidth ${sw} ≤ ${w}`);
    }
  }
  /* ⑧ update */
  console.log("\n【⑧ update() 只改值】");
  await cdp.s("Emulation.setDeviceMetricsOverride", { width: 1280, height: 900, deviceScaleFactor: 1, mobile: false });
  await cdp.s("Page.navigate", { url: `file://${join(B, "examples", "report.html")}` });
  await sleep(900);
  const u = await cdp.evaluate(`(() => {
    const t = document.getElementById("rp-region");
    const before = [...t.querySelectorAll("tbody td")];
    const w0 = parseFloat(getComputedStyle(before[0], "::before").width);
    PlotCell.update(t, [100, 300, 150, 200, 50]);
    const after = [...t.querySelectorAll("tbody td")];
    const w1 = parseFloat(getComputedStyle(after[0], "::before").width);
    return { same: before.length === after.length && before.every((td, i) => td === after[i]), n: after.length, w0, w1, text: after[0].textContent, max: t.style.getPropertyValue("--max") };
  })()`);
  ok(u.same && u.n === 5, `⑧ 同一批 td 節點（${u.n} 個，未重建）`);
  /* 前：420/420 ＝ 滿軌；後：max 變 300、值 100 ⇒ 應為滿軌的 1/3 */
  ok(Math.abs(u.w1 - u.w0 / 3) < 1.5, `⑧ 第 1 條長度 ${u.w0.toFixed(1)} → ${u.w1.toFixed(1)}（應為 1/3 ＝ ${(u.w0 / 3).toFixed(1)}；新 max ${u.max}、值 ${u.text}）`);
  /* ⑨ CSS 關掉 */
  console.log("\n【⑨ 樣式表全關，資料還在】");
  await cdp.s("Page.navigate", { url: `file://${join(B, "examples", "docs.html")}` });
  await sleep(700);
  const n = await cdp.evaluate(`(() => {
    for (const s of document.styleSheets) s.disabled = true;
    const tds = [...document.querySelectorAll("table.pc-chart tbody td")];
    const txt = document.body.innerText;
    return { n: tds.length, missing: tds.filter(td => !txt.includes(td.textContent.trim())).length };
  })()`);
  ok(n.n > 0 && n.missing === 0, `⑨ ${n.n} 格的值文字在無樣式時可見，缺 ${n.missing}`);
} finally { cdp.close(); }
console.log(`\n${fail ? "✗ " + fail + " 條失敗" : "✓"} ${pass}/${pass + fail}`);
process.exit(fail ? 1 : 0);
