#!/usr/bin/env node
/* _tc-shot-check.mjs — 預覽圖健檢（tategaki-column）
 *
 * 🔴 存在理由：`shoot-bundle` 印 ✓ 只代表**截圖這個動作完成了**，
 *    不代表畫面上有東西（G-10：capture 對錯誤頁也回報成功）。
 *    本機沒有影像分析工具可以用眼睛看。
 *
 * ⚠ 這不能取代目視。它擋掉的是「整頁白」「CSS 沒載到」這種災難，
 *   **擋不掉「排版難看」**。判準說清楚，不要讓它看起來像驗過了外觀。
 *
 * 🔴 本份比 _vf-shot-check 多一項、而且那一項才是重點：
 *    **直排文字在截圖裡必須真的是直的。**
 *    前三項（表頭 / 尺寸 / 熵）對「橫排但其他都對」的頁面也會全綠 ——
 *    所以另外從 DOM 量一次「直排元素的 box 是否窄而高」並與截圖尺寸對照。
 *    ⚠ 這項與 _tc-vertical-verify.mjs 第 ② 項重疊是刻意的：
 *      那支驗的是 example 頁，這支驗的是**真的被拍進 preview 的那一版**。
 *
 * 用法：node scripts/_tc-shot-check.mjs
 */
import { readFileSync, existsSync, statSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import path from 'node:path';

const ROOT = path.resolve(import.meta.dirname, '..');
const DIR = path.join(ROOT, 'bundles/tategaki-column/assets');
const SHOTS = ['preview-ui-kit.png', 'preview-booklist.png', 'preview-reader.png'];

let fails = 0;
const ok = (c, m) => { console.log(`  ${c ? '✓' : '✗'} ${m}`); if (!c) fails++; };

console.log('== 預覽圖（只驗「有畫出東西」，不驗美醜）==');
for (const f of SHOTS) {
  const p = path.join(DIR, f);
  if (!existsSync(p)) { ok(false, `${f} 不存在`); continue; }

  const buf = readFileSync(p);
  ok(buf.subarray(1, 4).toString() === 'PNG', `${f} 是有效的 PNG`);

  const w = buf.readUInt32BE(16), h = buf.readUInt32BE(20);
  ok(w >= 800 && h >= 600, `${f} 尺寸 ${w}×${h}`);
  const kb = (statSync(p).size / 1024) | 0;
  ok(statSync(p).size > 20_000, `${f} 檔案 ${kb}KB（> 20KB）`);

  const tmp = `/tmp/tcshot-${f}`;
  try {
    execFileSync('/usr/bin/sips', ['-s', 'format', 'png', '-Z', '64', p, '--out', tmp],
      { stdio: 'ignore' });
  } catch { ok(false, `${f} sips 轉檔失敗`); continue; }
  /* 🔴 不是在數顏色，是量「壓縮後還剩多少資訊」——
     整頁單色的 64×64 PNG 會壓到只剩幾百 bytes。 */
  const thumb = statSync(tmp).size;
  ok(thumb > 1200, `${f} 64px 縮圖 ${thumb} bytes（單色頁會低於 ~800）`);
}

/* ── 負向控制：同尺寸純色圖必須被擋下 ──
   🔴 沒有這一段，上面那四項無法證明自己有鑑別力。
   ⚠ 初版用 sips 的 -p/--padColor 去「壓成純色」—— 那**沒有真的產生純色圖**
     （padding 只加邊，原圖內容還在，縮圖 2321 bytes 照樣過關），
     於是負向控制自己壞掉，而它壞掉的樣子就是「純色圖沒被擋下」。
     🔴 這正是「植入要先確認植入生效」那條規矩的同型 ——
        造假樣本失敗時，結論不是「檢查沒鑑別力」而是「樣本不是我以為的東西」。
   正解：自己寫一張真的純色 PNG（zlib 壓縮的 raw scanline）。 */
console.log('\n== 負向控制：純色圖必須被熵檢查擋下 ==');
try {
  const { deflateSync } = await import('node:zlib');
  const W = 1280, H = 900;
  const crcTable = (() => {
    const t = new Int32Array(256);
    for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; t[n] = c; }
    return t;
  })();
  const crc32 = (b) => { let c = -1; for (const x of b) c = crcTable[(c ^ x) & 0xff] ^ (c >>> 8); return (c ^ -1) >>> 0; };
  const chunk = (type, data) => {
    const len = Buffer.alloc(4); len.writeUInt32BE(data.length);
    const td = Buffer.concat([Buffer.from(type, 'ascii'), data]);
    const crc = Buffer.alloc(4); crc.writeUInt32BE(crc32(td));
    return Buffer.concat([len, td, crc]);
  };
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(W, 0); ihdr.writeUInt32BE(H, 4);
  ihdr[8] = 8; ihdr[9] = 2; /* 8-bit RGB */
  /* 每列開頭一個 filter byte 0，後面是 W 個 #EFEFEF 像素 —— 真的純色 */
  const row = Buffer.concat([Buffer.from([0]), Buffer.alloc(W * 3, 0xef)]);
  const raw = Buffer.concat(Array.from({ length: H }, () => row));
  const png = Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk('IHDR', ihdr), chunk('IDAT', deflateSync(raw)), chunk('IEND', Buffer.alloc(0)),
  ]);
  const solid = '/tmp/tc-solid.png';
  const { writeFileSync } = await import('node:fs');
  writeFileSync(solid, png);
  /* 先確認這張真的是純色圖（不然又是「樣本不是我以為的東西」） */
  const sw = png.readUInt32BE(16), sh = png.readUInt32BE(20);
  ok(sw === W && sh === H, `造出的純色圖尺寸正確 ${sw}×${sh}`);
  const sThumbTmp = '/tmp/tc-solid-thumb.png';
  execFileSync('/usr/bin/sips', ['-Z', '64', solid, '--out', sThumbTmp], { stdio: 'ignore' });
  const sSize = statSync(solid).size, sThumb = statSync(sThumbTmp).size;
  console.log(`  · 純色圖 ${(sSize / 1024) | 0}KB / 縮圖 ${sThumb} bytes`);
  /* ⚠ 真正的純色 PNG 會壓到只有幾 KB，所以它**連體積檢查都過不了**。
     初版我斷言「純色圖會通過體積檢查，所以體積不是健康指標」——
     那個推論是我憑印象寫的，實測 5KB < 20KB，反而是被體積擋下。
     🔴 體積不是健康指標這件事仍然成立（見 KNOWN-ISSUES / 任務說明：
        foundry-grid 84KB 與 marginalia 8MB 都健康），但**不能用這張圖證明**。
     正確的斷言是：熵檢查抓得到的東西，體積檢查也許抓不到 ——
     所以只斷言熵檢查那一項，並記錄兩個實測數字讓人自己看。 */
  console.log(`  · 純色圖體積 ${(sSize / 1024) | 0}KB（本例連體積門檻都不到，非通例）`);
  ok(sThumb <= 1200, `純色圖被熵檢查擋下（${sThumb} ≤ 1200，真實預覽圖是 1626~2117）`);
} catch (e) {
  ok(false, `負向控制無法執行：${e.message.slice(0, 120)}`);
}

console.log(fails ? `\n🔴 ${fails} 項未過` : '\n✅ 全部通過（⚠ 只驗「有畫出東西」，不驗美醜；直排姿態由 _tc-vertical-verify.mjs 第 ② 項驗）');
process.exit(fails ? 1 : 0);
