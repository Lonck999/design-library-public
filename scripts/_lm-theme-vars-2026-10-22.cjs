// 每個變數在「:root（淺）」與「[data-color-mode=dark]（深）」各是什麼 —— 不靠猜哪個值屬於哪個主題
const fs = require("fs");
const css = fs.readFileSync("captures/lemonde/styles.css", "utf8");
const blocks = [...css.matchAll(/([^{}]+)\{([^{}]*)\}/g)].map(m => ({ sel: m[1].trim(), body: m[2] }));
const pick = (pred) => blocks.filter(b => pred(b.sel));
const light = pick(s => /^(:root|html\[data-color-mode="light"\]|\[data-color-mode="light"\])$/.test(s));
const dark = pick(s => /^(html\[data-color-mode="dark"\]|\[data-color-mode="dark"\])$/.test(s));
const get = (bs, v) => { for (const b of bs) { const m = new RegExp("--" + v + "\\s*:\\s*([^;]+)").exec(b.body); if (m) return m[1].trim(); } return null; };
for (const v of process.argv.slice(2)) console.log(v.padEnd(40), "light=", String(get(light, v)).padEnd(28), "dark=", get(dark, v));
