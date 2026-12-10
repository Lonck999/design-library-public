#!/usr/bin/env python3
"""presence-slot 的對比值 —— 註解與 README 裡的每一個對比數字都從這支的輸出複製（G-127）。

所有色值來源：captures/sara-speaking/presence-origin.json 與 styles.css（原站 computed／宣告）。
半透明色先合成到白底（原站 body/html 皆 transparent，畫布為白）。

用法：python3 scripts/_ps-contrast-2026-10-20.py
"""

def lin(c):
    c = c / 255
    return c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4

def lum(rgb):
    r, g, b = rgb
    return 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b)

def hexrgb(h):
    h = h.lstrip('#')
    return tuple(int(h[i:i + 2], 16) for i in (0, 2, 4))

def over(fg, a, bg):
    return tuple(round(f * a + b * (1 - a)) for f, b in zip(fg, bg))

def ratio(a, b):
    la, lb = sorted([lum(a), lum(b)], reverse=True)
    return (la + 0.05) / (lb + 0.05)

W = hexrgb('#FFFFFF')
K = hexrgb('#000000')
rule = over(K, 0.23, W)  # color-mix(in srgb, currentcolor 23%, transparent) on white

pairs = [
    # (名稱, 前景, 背景, 門檻, 類型)
    ('內文 #000 on 畫布 #FFF',            K,                  W,                  4.5, 'text'),
    ('pill 字 #000 on #DDDDDD',          K,                  hexrgb('#DDDDDD'),  4.5, 'text'),
    ('status 字 #000 on #D4ECD9',        K,                  hexrgb('#D4ECD9'),  4.5, 'text'),
    ('alert 字 #000 on #F6D6D7',         K,                  hexrgb('#F6D6D7'),  4.5, 'text'),
    ('skip-link 字 #000 on #FF369C',     K,                  hexrgb('#FF369C'),  4.5, 'text'),
    ('figcaption #333 on #FFF',          hexrgb('#333333'),  W,                  4.5, 'text'),
    ('note 字 #000 on #F0F0F0',          K,                  hexrgb('#F0F0F0'),  4.5, 'text'),
    ('alert 圖示 #B32221 on #F6D6D7',    hexrgb('#B32221'),  hexrgb('#F6D6D7'),  3.0, 'non-text'),
    ('pill 底 #DDDDDD vs 畫布 #FFF',     hexrgb('#DDDDDD'),  W,                  3.0, 'non-text'),
    ('status 底 #D4ECD9 vs 畫布',        hexrgb('#D4ECD9'),  W,                  3.0, 'non-text'),
    ('alert 底 #F6D6D7 vs 畫布',         hexrgb('#F6D6D7'),  W,                  3.0, 'non-text'),
    ('focus 外框 #000 vs 畫布（原站 9px double）', K,       W,                  3.0, 'non-text'),
    ('focus 外框 #000 vs .slice--black 底（靠 6px 白暈）', W, K,             3.0, 'non-text'),
    ('header 分隔線 23% 黑 vs 畫布',     rule,               W,                  3.0, 'non-text'),
]

fails = 0
for name, fg, bg, th, kind in pairs:
    r = ratio(fg, bg)
    ok = r >= th
    fails += (not ok)
    print(f"{'✅' if ok else '✗ '} {r:5.2f}  (門檻 {th}, {kind})  {name}")
print(f"\nheader 分隔線合成色 = #{rule[0]:02X}{rule[1]:02X}{rule[2]:02X}")
print(f"未達門檻：{fails} 組（原站實測值，非 bundle 自創；處置見 README「誠實的空洞」）")
