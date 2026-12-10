#!/usr/bin/env node
/* 2026-09-27 選站前提驗證（G-20：定義才算，引用不算；G-17：識別度要在 CSS 裡）
 *
 * 對每個候選站抓 HTML + 所有同網域 <link rel=stylesheet>，統計：
 *   defs        @property --x { ... }  真定義數（去重）
 *   typed       其中 syntax 非 "*" 的（可插值的才有動畫價值）
 *   animated    被 @keyframes 的 to/from 區塊或 transition 指名的 --x 個數
 *   firstParty  CSS 檔是否全部同網域（G-7 來源污染）
 *
 * 用法：node scripts/_cand-2026-09-27.mjs <url> [url...]
 */
import { writeFileSync } from "node:fs";

const UA =
  "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 " +
  "(KHTML, like Gecko) Chrome/128.0 Safari/537.36";

async function get(url) {
  const r = await fetch(url, { headers: { "user-agent": UA }, redirect: "follow" });
  if (!r.ok) throw new Error(`HTTP ${r.status}`);
  return { text: await r.text(), finalUrl: r.url };
}

/* 把區塊註解遮成等量空白再解析（KNOWN-ISSUES 2026-09-26：註解裡的 at-rule 會騙人） */
function maskComments(css) {
  return css.replace(/\/\*[\s\S]*?\*\//g, (m) => m.replace(/[^\n]/g, " "));
}

function analyse(css) {
  const t = maskComments(css);
  const defs = new Map(); // name -> syntax
  const re = /@property\s+(--[A-Za-z0-9_-]+)\s*\{([^}]*)\}/g;
  let m;
  while ((m = re.exec(t))) {
    const syn = (m[2].match(/syntax\s*:\s*(['"])(.*?)\1/) || [])[2] ?? "?";
    defs.set(m[1], syn);
  }
  /* 被動畫指名的自訂屬性：@keyframes 區塊內 或 transition: --x */
  const animated = new Set();
  const kf = /@keyframes[^{]*\{([\s\S]*?)\n\s*\}/g;
  while ((m = kf.exec(t)))
    for (const n of m[1].match(/--[A-Za-z0-9_-]+\s*:/g) || [])
      animated.add(n.replace(/\s*:$/, ""));
  for (const n of t.match(/transition[^;{}]*?(--[A-Za-z0-9_-]+)/g) || [])
    for (const x of n.match(/--[A-Za-z0-9_-]+/g) || []) animated.add(x);

  const registeredAnimated = [...animated].filter((n) => defs.has(n));
  return { defs, registeredAnimated };
}

for (const url of process.argv.slice(2)) {
  try {
    const { text: html, finalUrl } = await get(url);
    const origin = new URL(finalUrl).origin;
    const hrefs = [
      ...html.matchAll(/<link[^>]+rel=["']?stylesheet["']?[^>]*>/gi),
    ]
      .map((t) => (t[0].match(/href=["']([^"']+)["']/) || [])[1])
      .filter(Boolean)
      .map((h) => new URL(h, finalUrl).href);

    let css = [...html.matchAll(/<style[^>]*>([\s\S]*?)<\/style>/gi)]
      .map((x) => x[1])
      .join("\n");
    const offsite = [];
    for (const h of [...new Set(hrefs)]) {
      if (new URL(h).origin !== origin) offsite.push(h);
      try {
        css += "\n" + (await get(h)).text;
      } catch {}
    }

    const { defs, registeredAnimated } = analyse(css);
    const typed = [...defs.values()].filter((s) => s !== "*" && s !== "?").length;
    console.log(
      [
        finalUrl,
        `css=${(css.length / 1024) | 0}KB`,
        `sheets=${hrefs.length}`,
        `@property定義=${defs.size}`,
        `具型別=${typed}`,
        `被動畫=${registeredAnimated.length}`,
        `外網域CSS=${offsite.length}`,
      ].join("  ")
    );
    if (registeredAnimated.length)
      console.log("   動畫中的：", registeredAnimated.slice(0, 12).join(" "));
    if (offsite.length) console.log("   ⚠ 外網域：", offsite.slice(0, 4).join(" "));
    writeFileSync(`/tmp/cand-${new URL(finalUrl).hostname}.css`, css);
  } catch (e) {
    console.log(`${url}  ✗ ${e.message}`);
  }
}
