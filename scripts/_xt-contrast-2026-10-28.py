#!/usr/bin/env python3
"""2026-10-28 xheight-tie 對比實算 —— tokens/colors.css 裡每個「字放在底上」的組合。
alpha 先疊到底色上再算（G-16／G-59：丟 alpha ＝ 把好的報成壞的）。
用法：python3 scripts/_xt-contrast-2026-10-28.py   （exit 1 ＝ 有組合不過）
"""
import colorsys, sys

def hsl(h, s, l, a=1.0):
    r, g, b = colorsys.hls_to_rgb(h / 360, l / 100, s / 100)
    return (r, g, b, a)

def over(fg, bg):
    a = fg[3]
    return tuple(fg[i] * a + bg[i] * (1 - a) for i in range(3)) + (1.0,)

def lum(c):
    f = lambda v: v / 12.92 if v <= 0.03928 else ((v + 0.055) / 1.055) ** 2.4
    return 0.2126 * f(c[0]) + 0.7152 * f(c[1]) + 0.0722 * f(c[2])

def cr(a, b):
    la, lb = lum(a), lum(b)
    return (max(la, lb) + 0.05) / (min(la, lb) + 0.05)

L = dict(page_bg=hsl(37, 10, 85), page=hsl(0, 0, 0), h1=hsl(0, 0, 0, .8), h1_span=hsl(0, 0, 0, .45), h1_span_orig=hsl(0, 0, 0, .4),
         note=hsl(0, 0, 33), link_hover=hsl(3, 99, 34), link_hover_orig=hsl(3, 99, 46),
         spine_bg=hsl(3, 70, 55), head_bg=hsl(30, 3, 26), head=hsl(0, 0, 100, .6), head_link=hsl(0, 0, 100, .8),
         button=hsl(0, 0, 33), button_bg=hsl(0, 0, 100))
D = dict(page_bg=hsl(30, 3, 13), page=hsl(37, 10, 85), h1=hsl(0, 0, 100, .8), h1_span=hsl(0, 0, 100, .5),
         note=hsl(0, 0, 66), link_hover=hsl(186, 99, 46),
         spine_bg=hsl(3, 60, 30), head_bg=hsl(30, 3, 8), head=hsl(0, 0, 100, .6), head_link=hsl(0, 0, 100, .8),
         button=hsl(0, 0, 100), button_bg=hsl(0, 0, 33))

# (名稱, 前景 key, 底 key, 門檻)  —— h1 與 h1 span 都是 ≥ 24px 大字，用 3.0
PAIRS = [("內文", "page", "page_bg", 4.5), ("h1", "h1", "page_bg", 3.0), ("h1 span（大字）", "h1_span", "page_bg", 3.0),
         ("note／日期", "note", "page_bg", 4.5), ("連結 hover", "link_hover", "page_bg", 4.5),
         ("頁首文字", "head", "head_bg", 4.5), ("頁首連結（opacity .8）", "head_link", "head_bg", 4.5),
         ("Copy 鈕", "button", "button_bg", 4.5)]

bad = 0
for name, T in (("light", L), ("dark", D)):
    print(f"── {name}")
    for label, fg, bg, th in PAIRS:
        c = cr(over(T[fg], T[bg]), T[bg])
        ok = c >= th
        bad += not ok
        print(f"  {'✅' if ok else '🔴'} {label:<22} {c:5.2f}  (≥ {th})")
c0 = cr(over(L["link_hover_orig"], L["page_bg"]), L["page_bg"])
c1 = cr(over(L["h1_span_orig"], L["page_bg"]), L["page_bg"])
print(f"參考：原站淺色 h1 span alpha .4 在頁底 {c1:.2f} —— 本份改 .45 的理由")
print(f"參考：原站淺色 link hover hsl(3 99% 46%) 在頁底 {c0:.2f} —— 本份改 34% 的理由")
sys.exit(1 if bad else 0)
