#!/usr/bin/env python3
"""_rp-contrast.py — relay-passage 色對實算（2026-09-26）

G-130：對比數字要「解」不要「挑」。先算原站的值，不達標的再用二分搜尋
解出「剛好達標」的亮度，色相與彩度不動。

🔴 G-130 的附帶教訓：色對清單要列全，漏一個等於沒驗。
   本站的底有三種（非只一種）：
     淺色 --page-bg #fff6f5 / --card-bg #f3e8e5 / --home-card-bg #f3e8e5
     深色 --page-bg #151c19 / --card-bg #40533e / --home-card-bg #2f3834
   文章卡的文字是畫在 card-bg 上，不是 page-bg 上。
"""
import math

def srgb_to_lin(c):
    c = c / 255
    return c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4

def lum(hexstr):
    h = hexstr.lstrip('#')
    if len(h) == 3:
        h = ''.join(ch * 2 for ch in h)
    r, g, b = (int(h[i:i+2], 16) for i in (0, 2, 4))
    return 0.2126 * srgb_to_lin(r) + 0.7152 * srgb_to_lin(g) + 0.0722 * srgb_to_lin(b)

def ratio(a, b):
    la, lb = lum(a), lum(b)
    hi, lo = max(la, lb), min(la, lb)
    return (hi + 0.05) / (lo + 0.05)

PAL = {
    'khaki': '#D2C8AC', 'offwhite': '#f8f8f2', 'beige': '#DED4CC', 'tan': '#C0AB92',
    'lightrose': '#f3e8e5', 'peach': '#ecd2c5', 'peach-bg': '#fff6f5',
    'lightbrown': '#9f8a6f', 'midbrown': '#685844', 'gunmetal': '#2f3834',
    'darkgunmetal': '#151c19', 'teal': '#8fb6b0', 'forest': '#5d755a',
    'darkforest': '#40533e', 'dimgreengray': '#464f4e', 'deeppink': '#c61f72',
}

LIGHT_BGS = {'page-bg': '#fff6f5', 'card-bg': '#f3e8e5', 'home-card-bg': '#f3e8e5'}
DARK_BGS = {'page-bg': '#151c19', 'card-bg': '#40533e', 'home-card-bg': '#2f3834',
            'blog-card': '#464f4e'}

PAIRS_LIGHT = [
    ('copy 內文', '#222222'),
    ('subcopy 次要', PAL['gunmetal']),
    ('link 連結', PAL['deeppink']),
    ('tag-color', PAL['midbrown']),
    ('code-color', PAL['forest']),
]
PAIRS_DARK = [
    ('copy 內文', PAL['offwhite']),
    ('subcopy 次要', PAL['offwhite']),
    ('link 連結', PAL['teal']),
    ('tag-color', PAL['offwhite']),
    ('code-color', PAL['peach']),
]

def report(label, bgs, pairs, need=4.5):
    print(f'=== {label}（門檻 {need}）===')
    bad = []
    for bgname, bg in bgs.items():
        for fgname, fg in pairs:
            r = ratio(fg, bg)
            flag = 'OK ' if r >= need else '🔴 '
            if r < need:
                bad.append((bgname, bg, fgname, fg, r))
            print(f'  {flag}{fgname:14s} {fg} on {bgname:13s} {bg} = {r:5.2f}')
    return bad

bad_l = report('淺色主題', LIGHT_BGS, PAIRS_LIGHT)
print()
bad_d = report('深色主題', DARK_BGS, PAIRS_DARK)

print('\n=== 大字級（≥24px / 粗體）門檻 3.0 的複查 ===')
for bgname, bg in {**LIGHT_BGS}.items():
    r = ratio(PAL['midbrown'], bg)
    print(f'  midbrown on {bgname:13s} = {r:5.2f}')

print('\n---- 未達 4.5 的清單 ----')
for x in bad_l + bad_d:
    print('  ', x)
if not (bad_l or bad_d):
    print('   （無）')
