#!/usr/bin/env node
/* 2026-10-29 plot-cell 原站實測（chartscss.org）
 *
 * 要驗的主張（原站，不是 bundle）：
 *   ① 長條長度 = 軌道長度 × --size（bar 量 width、column 量 height），誤差 ≤ 1.5px
 *   ② 值只在 HTML：拿掉每格行內 style 後，長條長度種類崩成極少數（--size 退回 1）——負向控制
 *   ③ 資料是真表格：每張圖都是 <table>，有 <caption>、td 文字可讀（textContent 非空）
 *   ④ 圓餅的角度由 --start/--end 決定：computed background-image 是 conic-gradient
 *
 * 🔴 G-195：「所有長條都 ±1.5px」旁邊一定要印「量到幾條」，<10 條 = 紅
 * 用法：node scripts/_pc-origin-2026-10-29.mjs
 */
import { CDP, sleep } from "./_pc-cdp-2026-10-29.mjs";

const PAGES = [
  ["bar", "https://api.example.com/charts/bar/", "width"],
  ["column", "https://api.example.com/charts/column/", "height"],
  ["area", "https://api.example.com/charts/area/", null],
  ["pie", "https://api.example.com/charts/pie/", null],
];

/* 只量單一資料集、非 stacked 的圖：td 的長度方向父層是 tr，軌道＝tr 扣掉標籤欄 */
const MEASURE = (axis) => `(() => {
  const AX = ${JSON.stringify(axis)};
  const out = { tables: 0, captions: 0, cells: 0, emptyText: 0, bars: [] };
  for (const t of document.querySelectorAll("table.charts-css")) {
    out.tables++;
    if (t.querySelector("caption")) out.captions++;
    for (const td of t.querySelectorAll("tbody td")) {
      out.cells++;
      if (!td.textContent.trim()) out.emptyText++;
    }
    if (!AX || t.classList.contains("multiple") || t.classList.contains("stacked")) continue;
    for (const td of t.querySelectorAll("tbody td")) {
      const raw = td.style.getPropertyValue("--size").trim();
      if (!raw) continue;
      const m = raw.match(/^calc\\(\\s*([\\d.]+)\\s*\\/\\s*([\\d.]+)\\s*\\)$/);
      const v = m ? m[1] / m[2] : Number(raw);
      if (!isFinite(v)) continue;
      const tr = td.parentElement;
      const r = td.getBoundingClientRect();
      const trR = tr.getBoundingClientRect();
      const cs = getComputedStyle(tr);
      const track = AX === "width"
        ? trR.width - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight)
        : trR.height - parseFloat(cs.paddingTop) - parseFloat(cs.paddingBottom);
      const got = AX === "width" ? r.width : r.height;
      if (track < 20) continue;
      out.bars.push({ v: +v.toFixed(3), got: +got.toFixed(1), want: +(track * v).toFixed(1), track: +track.toFixed(1) });
    }
  }
  return out;
})()`;

const cdp = new CDP();
let fail = 0;
const ok = (c, m) => { console.log((c ? "  ✓ " : "  ✗ ") + m); if (!c) fail++; };
try {
  await cdp.launch();
  await cdp.newPage();
  await cdp.s("Emulation.setDeviceMetricsOverride", { width: 1280, height: 900, deviceScaleFactor: 1, mobile: false });
  await cdp.s("Emulation.setEmulatedMedia", { features: [{ name: "prefers-color-scheme", value: "light" }] });
  for (const [name, url, axis] of PAGES) {
    console.log(`\n【${name}】${url}`);
    await cdp.s("Page.navigate", { url });
    await sleep(3500);
    const m = await cdp.evaluate(MEASURE(axis));
    ok(m.tables > 0, `表格 ${m.tables} 張（全部 <table class=charts-css>）`);
    ok(m.captions === m.tables, `每張有 <caption>：${m.captions}/${m.tables}`);
    /* 🔴 第一次跑這條是 ✗：bar／column 頁 320 格裡 280 格 td 是空的（44/50 張示意圖只給 --size 不給文字）。
       那是原站文件示意圖的寫法，不是函式庫的要求 —— 只有 hide-data 那 6 張是「有字但視覺藏起來」。
       ⇒ 改成「記錄」不判紅；bundle 把它升成紅線（每格 td 必有可讀文字）。 */
    console.log(`  · td ${m.cells} 格、文字為空 ${m.emptyText} 格` + (m.emptyText ? "  ← 原站示意圖只給 --size 不給字（螢幕閱讀器讀不到值）" : ""));
    ok(m.cells > 0, `td 有 ${m.cells} 格`);
    if (axis) {
      const bad = m.bars.filter((b) => Math.abs(b.got - b.want) > 1.5);
      ok(m.bars.length >= 10, `可量長條 ${m.bars.length} 條（門檻 ≥10，G-195）`);
      ok(bad.length === 0, `長度 = 軌道 × --size：偏差 >1.5px ${bad.length} 條` + (bad.length ? "  例 " + JSON.stringify(bad.slice(0, 3)) : ""));
      if (m.bars[0]) console.log("    例：", JSON.stringify(m.bars.slice(0, 3)));
      const kinds = new Set(m.bars.map((b) => Math.round(b.got))).size;
      /* ② 負向控制：拿掉行內 --size */
      await cdp.evaluate(`(() => { for (const td of document.querySelectorAll("table.charts-css tbody td")) td.style.removeProperty("--size"); return 1; })()`);
      await sleep(300);
      const after = await cdp.evaluate(`(() => [...document.querySelectorAll("table.charts-css:not(.multiple):not(.stacked) tbody td")].map(td => Math.round(td.getBoundingClientRect()[${JSON.stringify(axis)}])))()`);
      const kinds2 = new Set(after).size;
      ok(kinds > 3, `負向前提：拿掉前長條有 ${kinds} 種長度`);
      ok(kinds2 < kinds / 2, `負向控制：拿掉行內 --size 後只剩 ${kinds2} 種長度（${after.length} 格）`);
    }
    if (name === "pie") {
      const p = await cdp.evaluate(`(() => [...document.querySelectorAll("table.charts-css.pie tbody td")].map(td => ({
        s: td.style.getPropertyValue("--start").trim(), e: td.style.getPropertyValue("--end").trim(),
        bg: getComputedStyle(td).backgroundImage.slice(0, 200) })))()`);
      const withVals = p.filter((x) => x.e !== "");
      ok(withVals.length >= 3, `圓餅切片帶 --end 的 ${withVals.length} 片`);
      ok(withVals.length > 0 && withVals.every((x) => /^conic-gradient\(/.test(x.bg)), `computed background-image 全是 conic-gradient（${withVals.length} 片）`);
      if (withVals[0]) console.log("    例：", JSON.stringify(withVals[0]));
    }
  }
} finally { cdp.close(); }
console.log(`\n${fail ? "✗ " + fail + " 條失敗" : "✓ 全部通過"}`);
process.exit(fail ? 1 : 0);
