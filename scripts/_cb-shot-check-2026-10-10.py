#!/usr/bin/env python3
"""_cb-shot-check-2026-10-10.py — 用像素檢查 capture 的 viewport.png

🔴 為什麼需要：G-7 第 3 條要求「打開 viewport.png 用眼睛看：有沒有 modal、
   遮罩、聊天機器人」。本次 agent 沒有視覺工具，**但「沒工具」不等於
   「不能驗」** —— 改用像素統計：

   ① 中央大矩形與四周邊框的平均亮度差 —— modal/遮罩會讓中央明顯亮於或
      暗於周邊，且周邊會被壓暗（典型 backdrop 是 rgba(0,0,0,.5)）
   ② 右下角 120x120 的色彩豐富度 —— 聊天機器人氣泡是一個高彩度圓形色塊
   ③ 全圖亮度直方圖 —— 整頁被遮罩時會出現「大面積單一暗色」的尖峰

⚠️ 這是推論不是人眼（G-7 的「實測 vs 推論」）：它能抓到「有大面積覆蓋物」，
   抓不到「畫面上某個小元件長得醜」。結論一律寫成「像素統計未發現覆蓋物」，
   不可寫成「畫面乾淨」。

只用 zlib + PNG 結構解，不裝 Pillow。
用法：python3 scripts/_cb-shot-check-2026-10-10.py <png> [...]
"""
import sys
import zlib
import struct
from pathlib import Path


def read_png(p: Path):
    d = p.read_bytes()
    assert d[:8] == b"\x89PNG\r\n\x1a\n", f"{p} 不是 PNG"
    pos = 8
    w = h = bit = ctype = None
    idat = bytearray()
    while pos < len(d):
        ln = struct.unpack(">I", d[pos:pos + 4])[0]
        typ = d[pos + 4:pos + 8]
        body = d[pos + 8:pos + 8 + ln]
        if typ == b"IHDR":
            w, h, bit, ctype = struct.unpack(">IIBB", body[:10])
        elif typ == b"IDAT":
            idat += body
        elif typ == b"IEND":
            break
        pos += 12 + ln
    assert bit == 8, f"只支援 8-bit，拿到 {bit}"
    nch = {0: 1, 2: 3, 4: 2, 6: 4}[ctype]
    raw = zlib.decompress(bytes(idat))
    stride = w * nch
    out = bytearray(w * h * nch)
    prev = bytearray(stride)
    pos = 0
    for y in range(h):
        ft = raw[pos]; pos += 1
        line = bytearray(raw[pos:pos + stride]); pos += stride
        if ft == 1:
            for i in range(nch, stride):
                line[i] = (line[i] + line[i - nch]) & 0xFF
        elif ft == 2:
            for i in range(stride):
                line[i] = (line[i] + prev[i]) & 0xFF
        elif ft == 3:
            for i in range(stride):
                a = line[i - nch] if i >= nch else 0
                line[i] = (line[i] + ((a + prev[i]) >> 1)) & 0xFF
        elif ft == 4:
            for i in range(stride):
                a = line[i - nch] if i >= nch else 0
                b = prev[i]
                c = prev[i - nch] if i >= nch else 0
                pp = a + b - c
                pa, pb, pc = abs(pp - a), abs(pp - b), abs(pp - c)
                pr = a if (pa <= pb and pa <= pc) else (b if pb <= pc else c)
                line[i] = (line[i] + pr) & 0xFF
        out[y * stride:(y + 1) * stride] = line
        prev = line
    return w, h, nch, bytes(out)


def lum(px, w, nch, x, y):
    i = (y * w + x) * nch
    if nch <= 2:
        g = px[i]
        return g
    r, g, b = px[i], px[i + 1], px[i + 2]
    return 0.2126 * r + 0.7152 * g + 0.0722 * b


def main(paths):
    bad = 0
    for sp in paths:
        p = Path(sp)
        w, h, nch, px = read_png(p)
        step = max(1, min(w, h) // 160)

        # ① 中央 vs 邊框
        cx0, cx1 = int(w * 0.25), int(w * 0.75)
        cy0, cy1 = int(h * 0.25), int(h * 0.75)
        cen, cn = 0.0, 0
        edge, en = 0.0, 0
        for y in range(0, h, step):
            for x in range(0, w, step):
                v = lum(px, w, nch, x, y)
                if cx0 <= x < cx1 and cy0 <= y < cy1:
                    cen += v; cn += 1
                elif x < w * 0.08 or x > w * 0.92 or y < h * 0.08 or y > h * 0.92:
                    edge += v; en += 1
        cenA = cen / max(cn, 1)
        edgeA = edge / max(en, 1)

        # ② 右下角彩度（聊天機器人）
        bx0, by0 = max(0, w - 130), max(0, h - 130)
        sat_hits = 0; tot = 0
        for y in range(by0, h, 2):
            for x in range(bx0, w, 2):
                i = (y * w + x) * nch
                if nch >= 3:
                    r, g, b = px[i], px[i + 1], px[i + 2]
                    mx, mn = max(r, g, b), min(r, g, b)
                    if mx > 70 and (mx - mn) > 60:
                        sat_hits += 1
                tot += 1
        satPct = 100.0 * sat_hits / max(tot, 1)

        # ③ 亮度直方圖尖峰（大面積單一色＝遮罩）
        hist = [0] * 32
        n = 0
        for y in range(0, h, step):
            for x in range(0, w, step):
                hist[min(31, int(lum(px, w, nch, x, y)) // 8)] += 1
                n += 1
        peak = max(hist); peakPct = 100.0 * peak / max(n, 1)
        peakBin = hist.index(peak)

        print(f"\n=== {p}  {w}x{h} nch={nch}")
        print(f"  中央平均亮度 {cenA:6.1f} / 邊框平均亮度 {edgeA:6.1f}  差 {cenA - edgeA:+6.1f}")
        print(f"  右下角 130x130 高彩度像素 {satPct:5.1f}%")
        print(f"  最大亮度桶 bin{peakBin} (≈{peakBin * 8}-{peakBin * 8 + 7}) 佔 {peakPct:5.1f}%")

        flags = []
        # 遮罩的訊號：中央明顯比周邊亮（淺色 modal 在暗遮罩上）或反之
        if abs(cenA - edgeA) > 40:
            flags.append(f"中央與邊框亮度差 {cenA - edgeA:+.1f} > 40 ⇒ 疑似 modal/遮罩")
        if satPct > 12:
            flags.append(f"右下角高彩度 {satPct:.1f}% > 12% ⇒ 疑似聊天機器人氣泡")
        # 單一暗色佔超過八成且很暗 ⇒ 整頁被壓住
        if peakPct > 80 and peakBin <= 2:
            flags.append(f"單一極暗色佔 {peakPct:.1f}% ⇒ 疑似全頁遮罩或空白頁")
        if flags:
            bad += 1
            for f in flags:
                print(f"  🔴 {f}")
        else:
            print("  ✅ 像素統計未發現大面積覆蓋物（⚠ 這是推論不是人眼，見檔頭）")
    return 1 if bad else 0


if __name__ == "__main__":
    args = sys.argv[1:]
    if not args:
        print(__doc__)
        sys.exit(2)
    sys.exit(main(args))
