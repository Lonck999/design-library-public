#!/usr/bin/env python3
"""_spring-fit-2026-11-11.py — 驗「clerk 的 linear() 停點是不是由 spring(visualDuration, bounce) 的物理解取樣出來的」。

模型（Motion 的 visualDuration 參數化，mass=1）：
  ω0 = 2π / (1.2 × visualDuration)，ζ = 1 − bounce
  ζ=1：x(t) = 1 − (1 + ω0 t) e^(−ω0 t)
  ζ<1：x(t) = 1 − e^(−ζω0 t) [cos(ωd t) + (ζω0/ωd) sin(ωd t)]，ωd = ω0 √(1−ζ²)
對 captures/clerk/styles.css 裡每一條 `spring(a[,b])` 工具類，取同一條規則的 duration 與 linear() 停點，
在每個停點的時間 t = pct × duration 算模型值，印最大誤差。
用法：python3 scripts/_spring-fit-2026-11-11.py [captures/clerk/styles.css]
"""
import math, re, sys
def x(t, vd, b):
    w = 2*math.pi/(1.2*vd); z = 1-b
    if z >= 1: return 1-(1+w*t)*math.exp(-w*t)
    wd = w*math.sqrt(1-z*z)
    return 1-math.exp(-z*w*t)*(math.cos(wd*t)+(z*w/wd)*math.sin(wd*t))
def sec(s): return float(s[:-2])/1000 if s.endswith('ms') else float(s.rstrip('s'))
def stops(lin):
    pts = [p.strip().split() for p in lin.split(',')]
    n = len(pts); out = []
    for i, p in enumerate(pts):
        v = float(p[0]); pct = float(p[1].rstrip('%'))/100 if len(p) > 1 else i/(n-1)
        out.append((pct, v))
    return out
path = sys.argv[1] if len(sys.argv) > 1 else 'captures/clerk/styles.css'
css = open(path).read()
seen = set(); worst = 0; rows = 0
for m in re.finditer(r'(\.[^{}]*spring[^{}]*)\{([^{}]*)\}', css):
    sel, body = m.group(1), m.group(2)
    args = re.findall(r'([a-z-]+)_spring\\\(([^)]*?)\\\)', sel)
    decl = re.search(r'transition:\s*(.*?);', body)
    if not decl: continue
    parts = re.findall(r'([a-z-]+)\s+([0-9.]+m?s)\s+linear\(([^)]*)\)', decl.group(1))
    for prop, a in args:
        a = a.replace('\\', ''); av = [s for s in a.split(',')]
        vd = sec(av[0]) if av[0].endswith(('ms', 's')) else float(av[0]); b = float(av[1]) if len(av) > 1 else 0
        hit = [p for p in parts if p[0] == prop]
        if not hit: print(f'  ?? {prop} spring({a}) 找不到對應 linear()'); continue
        _, dur, lin = hit[0]; d = sec(dur); key = (prop, a, dur)
        if key in seen: continue
        seen.add(key)
        err = max(abs(x(pct*d, vd, b) - v) for pct, v in stops(lin))
        peak = max(v for _, v in stops(lin))
        worst = max(worst, err); rows += 1
        print(f'  spring({a:>9}) → {prop:<22} dur={dur:<6} 停點={len(stops(lin)):>2}  峰值={peak:.4f}  模型最大誤差={err:.5f}')
print(f'ROWS={rows} WORST={worst:.5f}')

# ── 第二段：page.html 的 inline style（首頁真的在用的是這一批；樣式表那批 class 首頁 0 個元素）──
# 參數未知 ⇒ 對 (visualDuration, bounce) 格點搜尋最小誤差；誤差 < 0.003 才算「是彈簧取樣」
if len(sys.argv) <= 2:
    html = open(path.replace('styles.css', 'page.html')).read()
    inl = set(re.findall(r'([a-z-]+)\s+([0-9.]+m?s)\s+linear\(([^)]*)\)', ' '.join(re.findall(r'style="([^"]*)"', html))))
    print(f'\n== page.html inline：{len(inl)} 組（屬性, 時長, 曲線）')
    curves = {}
    for prop, dur, lin in inl: curves.setdefault((dur, lin), []).append(prop)
    worst2 = 0
    for (dur, lin), props in sorted(curves.items()):
        d = sec(dur); st = stops(lin); best = (9, 0, 0)
        for vdi in range(20, 801, 5):
            vd = vdi / 1000
            for bi in range(0, 61):
                b = bi / 100
                e = max(abs(x(p * d, vd, b) - v) for p, v in st)
                if e < best[0]: best = (e, vd, b)
        worst2 = max(worst2, best[0])
        print(f'  {dur:<6} 停點={len(st):>2} 峰值={max(v for _, v in st):.4f}  最佳 spring(visualDuration={best[1]:.3f}s, bounce={best[2]:.2f}) 誤差={best[0]:.5f}  ← {",".join(sorted(set(props)))}')
    print(f'INLINE_CURVES={len(curves)} INLINE_WORST={worst2:.5f}')
