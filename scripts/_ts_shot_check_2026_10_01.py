#!/usr/bin/env python3
"""_ts_shot_check_2026_10_01.py — 截圖真的是深色嗎？

🔴 preview-home.png 與 preview-home-dark.png 的檔案大小只差 49 bytes，
   那是「主題沒套上」的典型訊號。不猜，直接取樣像素。

只用 zlib + PNG 結構解，不裝 Pillow。
"""
import sys
import zlib
import struct
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
A = ROOT / "bundles/tether-stack/assets"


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
    assert bit == 8, f"只處理 8-bit，這張是 {bit}"
    nch = {0: 1, 2: 3, 4: 2, 6: 4}[ctype]
    raw = zlib.decompress(bytes(idat))
    stride = w * nch
    prev = bytearray(stride)
    rows = []
    i = 0
    for _ in range(h):
        f = raw[i]; i += 1
        line = bytearray(raw[i:i + stride]); i += stride
        if f == 1:
            for x in range(nch, stride):
                line[x] = (line[x] + line[x - nch]) & 0xFF
        elif f == 2:
            for x in range(stride):
                line[x] = (line[x] + prev[x]) & 0xFF
        elif f == 3:
            for x in range(stride):
                a = line[x - nch] if x >= nch else 0
                line[x] = (line[x] + ((a + prev[x]) >> 1)) & 0xFF
        elif f == 4:
            for x in range(stride):
                a = line[x - nch] if x >= nch else 0
                b = prev[x]
                c = prev[x - nch] if x >= nch else 0
                pp = a + b - c
                pa, pb, pc = abs(pp - a), abs(pp - b), abs(pp - c)
                pr = a if (pa <= pb and pa <= pc) else (b if pb <= pc else c)
                line[x] = (line[x] + pr) & 0xFF
        rows.append(bytes(line))
        prev = line
    return w, h, nch, rows


def sample(p: Path, pts):
    w, h, nch, rows = read_png(p)
    out = []
    for (fx, fy) in pts:
        x, y = int(w * fx), int(h * fy)
        px = rows[y][x * nch:x * nch + 3]
        out.append((x, y, tuple(px)))
    return w, h, out


def lum(rgb):
    def f(v):
        v /= 255
        return v / 12.92 if v <= 0.03928 else ((v + 0.055) / 1.055) ** 2.4
    return 0.2126 * f(rgb[0]) + 0.7152 * f(rgb[1]) + 0.0722 * f(rgb[2])


if __name__ == "__main__":
    PTS = [(0.02, 0.02), (0.5, 0.06), (0.02, 0.5), (0.9, 0.9)]
    fail = 0
    for name, expect in [("preview-home.png", "light"),
                         ("preview-home-dark.png", "dark"),
                         ("preview-ui-kit.png", "light"),
                         ("preview-ui-kit-narrow.png", "light")]:
        p = A / name
        w, h, pts = sample(p, PTS)
        lums = [lum(c) for _, _, c in pts]
        avg = sum(lums) / len(lums)
        got = "dark" if avg < 0.25 else "light"
        ok = got == expect
        if not ok:
            fail += 1
        print(f"{'✅' if ok else '🔴'} {name}  {w}x{h}  預期 {expect} / 實測 {got} (平均亮度 {avg:.3f})")
        for x, y, c in pts:
            print(f"      ({x},{y}) rgb{c}  lum={lum(c):.3f}")
    sys.exit(1 if fail else 0)
