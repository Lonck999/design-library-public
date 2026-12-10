#!/usr/bin/env python3
"""_rp-solve.py — 解出剛好達標的亮度（2026-09-26）

G-130：對比數字要「解」不要「挑」。
_rp-contrast.py 找到兩個未達 4.5 的色對：

  淺色 code-color #5d755a (--forest) on --card-bg #f3e8e5 = 4.21
  深色 link       #8fb6b0 (--teal)   on --card-bg #40533e = 3.76
                                     on 文章卡 #464f4e    = 3.81

🔴 做法：在 OKLCH 空間只動 L，色相與彩度完全不動 ——
   它在色輪上仍是原站那個綠／那個藍綠，只是在該底色上站得住。
   原值保留成 --rp-*-literal，供想照抄原站的人使用。

🔴 每個色對要對「所有可能的底」都算，取最嚴格者（G-130 的漏一個等於沒驗）。
"""
import math

# ---------- sRGB / OKLab 轉換（不用外部套件） ----------
def srgb_to_lin(c):
    return c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4

def lin_to_srgb(c):
    return c * 12.92 if c <= 0.0031308 else 1.055 * (c ** (1 / 2.4)) - 0.055

def hex_to_lin(h):
    h = h.lstrip('#')
    if len(h) == 3:
        h = ''.join(ch * 2 for ch in h)
    return [srgb_to_lin(int(h[i:i+2], 16) / 255) for i in (0, 2, 4)]

def relative_lum(rgb_lin):
    return 0.2126 * rgb_lin[0] + 0.7152 * rgb_lin[1] + 0.0722 * rgb_lin[2]

def lin_to_oklab(r, g, b):
    l = 0.4122214708*r + 0.5363325363*g + 0.0514459929*b
    m = 0.2119034982*r + 0.6806995451*g + 0.1073969566*b
    s = 0.0883024619*r + 0.2817188376*g + 0.6299787005*b
    l_ = l ** (1/3) if l > 0 else 0
    m_ = m ** (1/3) if m > 0 else 0
    s_ = s ** (1/3) if s > 0 else 0
    return (0.2104542553*l_ + 0.7936177850*m_ - 0.0040720468*s_,
            1.9779984951*l_ - 2.4285922050*m_ + 0.4505937099*s_,
            0.0259040371*l_ + 0.7827717662*m_ - 0.8086757660*s_)

def oklab_to_lin(L, a, b):
    l_ = L + 0.3963377774*a + 0.2158037573*b
    m_ = L - 0.1055613458*a - 0.0638541728*b
    s_ = L - 0.0894841775*a - 1.2914855480*b
    l, m, s = l_**3, m_**3, s_**3
    return (+4.0767416621*l - 3.3077115913*m + 0.2309699292*s,
            -1.2684380046*l + 2.6097574011*m - 0.3413193965*s,
            -0.0041960863*l - 0.7034186147*m + 1.7076147010*s)

def oklch_of_hex(h):
    L, a, b = lin_to_oklab(*hex_to_lin(h))
    C = math.hypot(a, b)
    H = math.degrees(math.atan2(b, a)) % 360
    return L, C, H

def hex_of_oklch(L, C, H):
    a = C * math.cos(math.radians(H))
    b = C * math.sin(math.radians(H))
    lin = oklab_to_lin(L, a, b)
    return '#' + ''.join(
        f'{max(0, min(255, round(lin_to_srgb(max(0.0, min(1.0, c))) * 255))):02X}' for c in lin)

def lum_of_oklch(L, C, H):
    a = C * math.cos(math.radians(H))
    b = C * math.sin(math.radians(H))
    lin = oklab_to_lin(L, a, b)
    return relative_lum([max(0.0, min(1.0, c)) for c in lin])

def ratio_lum(l1, l2):
    hi, lo = max(l1, l2), min(l1, l2)
    return (hi + 0.05) / (lo + 0.05)

# ---------- 要解的兩個 ----------
CASES = [
    # (標籤, 原色, 那些底色, 方向, 門檻)
    ('--forest 當淺色主題的 code-color', '#5d755a',
     {'page-bg': '#fff6f5', 'card-bg': '#f3e8e5', 'home-card-bg': '#f3e8e5'}, 'darken', 4.5),
    ('--teal 當深色主題的 link', '#8fb6b0',
     {'page-bg': '#151c19', 'card-bg': '#40533e', 'blog-card': '#464f4e',
      'home-card-bg': '#2f3834'}, 'lighten', 4.5),
]

for label, orig, bgs, direction, need in CASES:
    L0, C, H = oklch_of_hex(orig)
    print(f'=== {label} ===')
    print(f'  原值 {orig} → oklch(L={L0:.4f} C={C:.4f} H={H:.2f})')
    limits = []
    for bgname, bg in bgs.items():
        bglum = relative_lum(hex_to_lin(bg))
        if direction == 'darken':
            lo, hi = 0.0, L0
            for _ in range(80):
                mid = (lo + hi) / 2
                if ratio_lum(lum_of_oklch(mid, C, H), bglum) >= need:
                    lo = mid
                else:
                    hi = mid
            solved = lo
        else:
            lo, hi = L0, 1.0
            for _ in range(80):
                mid = (lo + hi) / 2
                if ratio_lum(lum_of_oklch(mid, C, H), bglum) >= need:
                    hi = mid
                else:
                    lo = mid
            solved = hi
        r_orig = ratio_lum(lum_of_oklch(L0, C, H), bglum)
        limits.append((bgname, bg, solved, r_orig))
        print(f'    on {bgname:13s} {bg}  原對比 {r_orig:5.2f}  → 可用 L = {solved:.4f}')
    if direction == 'darken':
        strict = min(limits, key=lambda x: x[2])
        final = math.floor(strict[2] * 1000) / 1000
    else:
        strict = max(limits, key=lambda x: x[2])
        final = math.ceil(strict[2] * 1000) / 1000
    print(f'  🔴 最嚴格的底是 {strict[0]} {strict[1]} → 取整後 L = {final:.3f}')
    newhex = hex_of_oklch(final, C, H)
    print(f'  → oklch({final:.3f} {C:.4f} {H:.2f})  ≈ {newhex}')
    print('  複查（用取整後的 L 重算所有底）：')
    allok = True
    for bgname, bg in bgs.items():
        bglum = relative_lum(hex_to_lin(bg))
        r = ratio_lum(lum_of_oklch(final, C, H), bglum)
        ok = r >= need
        allok = allok and ok
        print(f'    {"OK " if ok else "🔴 "}on {bgname:13s} = {r:5.2f}')
    print(f'  {"✅ 全部達標" if allok else "🔴 仍有未達標"}'
          f'  （色相 {H:.2f} 與彩度 {C:.4f} 完全沒動）')
    print()
