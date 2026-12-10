#!/usr/bin/env python3
"""_cb-region-2026-10-10.py — 印出 PNG 指定區域的主色，用來判斷 shot-check 的旗標是什麼東西

🔴 為什麼要這支：_cb-shot-check 對 chain-brake 的 mobile.png 報了兩個旗標
   （中央亮度差 +73.6、右下角高彩度 34.9%），而同一支腳本對 radix-input /
   vercel / primer / gov-uk 四張已知乾淨的 mobile.png 全部放行 ⇒ **偵測器有鑑別力**，
   所以那兩個旗標是真的有東西，不是誤報。

   但「有東西」不等於「是遮罩」—— 可能是彩色 hero 插圖。
   🔴 G-7 要求的是知道畫面上**實際**是什麼，不是停在「有疑慮」。
   所以這支把那兩塊區域的主色列出來，讓判斷有依據。

用法：python3 scripts/_cb-region-2026-10-10.py <png> <x0> <y0> <x1> <y1>
"""
import sys
from collections import Counter
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import importlib.util

spec = importlib.util.spec_from_file_location(
    "shotchk", Path(__file__).resolve().parent / "_cb-shot-check-2026-10-10.py")
assert spec and spec.loader
shotchk = importlib.util.module_from_spec(spec)
spec.loader.exec_module(shotchk)


def main():
    p = Path(sys.argv[1])
    w, h, nch, px = shotchk.read_png(p)
    x0, y0, x1, y1 = (int(v) for v in sys.argv[2:6])
    x1 = min(x1, w); y1 = min(y1, h)
    c = Counter()
    for y in range(y0, y1, 2):
        for x in range(x0, x1, 2):
            i = (y * w + x) * nch
            if nch >= 3:
                c[(px[i] // 16 * 16, px[i + 1] // 16 * 16, px[i + 2] // 16 * 16)] += 1
    tot = sum(c.values())
    print(f"{p} 區域 ({x0},{y0})-({x1},{y1})  取樣 {tot} 點")
    for col, k in c.most_common(10):
        print(f"  #{col[0]:02x}{col[1]:02x}{col[2]:02x}  {100.0*k/tot:5.1f}%")


main()
