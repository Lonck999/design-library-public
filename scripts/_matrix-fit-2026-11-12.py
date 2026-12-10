#!/usr/bin/env python3
"""_matrix-fit-2026-11-12.py — 驗 airbnb 的 --motion-springs-* 曲線是不是阻尼彈簧取樣、以及成對的 -duration 是怎麼來的。

輸入：captures/airbnb/styles.css 裡每一對 `--motion-(springs|next)-<名>-easing: linear(...)` 與 `-duration: Nms`。
停點沒寫百分比 ⇒ 均分於 [0, duration]。
模型（質量 1）：ζ<1：x(t) = 1 − e^(−ζω0 t)[cos(ωd t) + (ζω0/ωd) sin(ωd t)]；ζ=1 臨界。
對每條曲線在 (ω0, ζ) 格點上找最小最大誤差，再細化。印 ω0、ζ、bounce＝1−ζ、
等效 visualDuration＝2π/(1.2ω0)（clerk 那套參數化，只是換算，不代表 airbnb 用 Motion）、最大誤差。
另印 duration × ω0（若 duration 由收尾判準算出，ζ 相同的曲線這個乘積應相同）。
用法：python3 scripts/_matrix-fit-2026-11-12.py [captures/airbnb/styles.css]
"""
import math, re, sys
path = sys.argv[1] if len(sys.argv) > 1 else 'captures/airbnb/styles.css'
css = open(path).read()
ease = dict(re.findall(r'--motion-((?:springs|next)-[a-z0-9-]+)-easing\s*:\s*linear\(([^;}]+)\)', css))
dur = {k: float(v[:-2]) / 1000 for k, v in re.findall(r'--motion-((?:springs|next)-[a-z0-9-]+)-duration\s*:\s*([0-9.]+ms)', css)}

def x(t, w, z):
    if z >= 1: return 1 - (1 + w * t) * math.exp(-w * t)
    wd = w * math.sqrt(1 - z * z)
    return 1 - math.exp(-z * w * t) * (math.cos(wd * t) + (z * w / wd) * math.sin(wd * t))

def err(pts, D, w, z):
    return max(abs(x(p * D, w, z) - v) for p, v in pts)

rows = []
for name in sorted(ease):
    vals = [float(s.split()[0]) for s in ease[name].split(',')]
    if name not in dur: print(f'  ?? {name} 沒有 duration'); continue
    D = dur[name]; n = len(vals)
    pts = [(i / (n - 1), v) for i, v in enumerate(vals)]
    best = (9, 0, 0)
    for wi in range(1, 400):
        w = wi * 0.25
        for zi in range(20, 101):
            z = zi / 100
            e = err(pts, D, w, z)
            if e < best[0]: best = (e, w, z)
    e, w, z = best
    for _ in range(3):
        for dw in [k * 0.01 for k in range(-25, 26)]:
            for dz in [k * 0.001 for k in range(-10, 11)]:
                ww, zz = w + dw, min(1, z + dz)
                if ww <= 0: continue
                ee = err(pts, D, ww, zz)
                if ee < e: e, w, z = ee, ww, zz
    rows.append((name, n, D, w, z, e))

print(f"{'token':36s} {'停點':>4s} {'dur ms':>9s} {'ω0':>7s} {'ζ':>6s} {'bounce':>6s} {'vd(s)':>6s} {'D·ω0':>6s} {'誤差':>7s}")
worst = 0
for name, n, D, w, z, e in rows:
    worst = max(worst, e)
    print(f"{name:36s} {n:4d} {D*1000:9.3f} {w:7.3f} {z:6.3f} {1-z:6.3f} {2*math.pi/(1.2*w):6.3f} {D*w:6.2f} {e:7.4f}")
print(f'\n{len(rows)} 條，最大誤差 {worst:.4f}')
