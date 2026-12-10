#!/usr/bin/env python3
"""_sh-scenes-2026-11-30.py — subject-hold 的示範「照片」（合成 SVG，不搬原站商品照）

每張 1500×2000（3:4，＝原站 layered／media-block 原圖比 0.75），主體是一個芥末黃圓盤（#F2C14E，黑框）＋
圓心一個 2% 寬的黑點，圓心＝這張圖的焦點（例外：焦點貼著圖邊時圓盤整顆畫在圖內、外框貼齊那條邊，焦點落在框線上、不畫圓心點 —— L3）。主張腳本在截圖上取「焦點落在框內的那個像素」，
必須讀到主體色（黃或黑點），不是背景 —— 驗的是真的畫出來的樣子，不只是 object-position 的算式。

焦點座標：
  L1～L3 ＝ 原站 layered-slideshow 三張的 inline object-position（_rf-orig 量到，逐字照抄）
  P1～P6 ＝ 本份自訂（原站 demo 商品卡全是 50% 50%，看不出焦點的作用）
用法：python3 scripts/_sh-scenes-2026-11-30.py   → bundles/subject-hold/assets/scenes/*.svg ＋ scenes.json
"""
import json, os
OUT = os.path.join(os.path.dirname(__file__), '..', 'bundles', 'subject-hold', 'assets', 'scenes')
os.makedirs(OUT, exist_ok=True)
W, H = 1500, 2000
SCENES = [
    # id, focal x%, focal y%, 背景上 / 下, 說明
    ('L1', 66.5028, 40.3539, '#B9A89A', '#6E5A4C', 'layered 第 1 張（原站值）'),
    ('L2', 55.2592, 37.8008, '#A7B2A4', '#4F5C4D', 'layered 第 2 張（原站值）'),
    ('L3', 64.8558, 0.5422, '#C9C2B8', '#7A6F63', 'layered 第 3 張（原站值：主體貼著上緣）'),
    ('P1', 30, 35, '#E4DED6', '#B7AEA3', '商品 1：主體偏左上'),
    ('P2', 72, 46, '#DCD8D2', '#A9A39B', '商品 2：主體偏右'),
    ('P3', 50, 18, '#E7E1DA', '#BDB3A8', '商品 3：主體在上方'),
    ('P4', 24, 74, '#D9D3CB', '#A59C91', '商品 4：主體偏左下'),
    ('P5', 82, 28, '#E1DCD5', '#B0A79D', '商品 5：主體在右上角'),
    ('P6', 50, 50, '#DEDAD4', '#ACA59C', '商品 6：置中（沒有設焦點的圖＝預設 50% 50%）'),
]
meta = {}
for idx, (sid, fx, fy, top, bot, note) in enumerate(SCENES):
    r = W * 0.09
    sw = W * 0.008
    cx = W * fx / 100
    # 主體整顆畫在圖內：焦點貼著圖邊時（L3 的 y＝0.54%），圓盤改成「外框貼齊上緣」，焦點落在圓盤的上框線上
    #   （第一版圓心＝焦點，L3 上半顆畫在圖外 —— claude -p 看圖說「被卡片上緣切掉上半」，其實是圖本身就只有半顆）
    cy = min(max(H * fy / 100, r + sw / 2), H - r - sw / 2)
    dot = abs(cy - H * fy / 100) < 1   # 焦點＝圓心時才畫圓心黑點
    # 背景：上下漸層＋兩塊不同色的「道具」，讓置中裁切時看得出拍到的是什麼
    #   道具的位置每張錯開（claude -p 第二輪：窄層輪播三條收起的面板裡同一個 x 的淺色塊連成一條「柱子」）
    svg = f'''<svg xmlns="http://www.w3.org/2000/svg" width="{W}" height="{H}" viewBox="0 0 {W} {H}">
<defs><linearGradient id="g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="{top}"/><stop offset="1" stop-color="{bot}"/></linearGradient></defs>
<rect width="{W}" height="{H}" fill="url(#g)"/>
<rect x="{W*0.06:.0f}" y="{H*0.78:.0f}" width="{W*0.88:.0f}" height="{H*0.02:.0f}" fill="#2B2420" opacity=".35"/>
<rect x="{(W*(0.06 + 0.05 * (idx % 3)) if fx > 50 else W*(0.66 + 0.04 * (idx % 3))):.0f}" y="{H*(0.48 + 0.04 * (idx % 3)):.0f}" width="{W*0.18:.0f}" height="{H*0.26:.0f}" fill="#F4EFE8" opacity=".55"/>
<circle cx="{cx:.1f}" cy="{cy:.1f}" r="{r:.0f}" fill="#F2C14E" stroke="#000" stroke-width="{sw:.0f}"/>
{f'<circle cx="{cx:.1f}" cy="{cy:.1f}" r="{W*0.012:.0f}" fill="#000"/>' if dot else ''}
<text x="{cx:.0f}" y="{min(H - 20, cy + r + 90):.0f}" font-family="Geist, sans-serif" font-size="64" font-weight="700" text-anchor="middle" fill="#000" stroke="#FFF" stroke-width="10" paint-order="stroke">{sid}</text>
</svg>
'''
    with open(os.path.join(OUT, f'{sid}.svg'), 'w') as f:
        f.write(svg)
    meta[sid] = {'focal': f'{fx}% {fy}%', 'ratio': '3 / 4', 'subject': '#F2C14E', 'radiusFracW': 0.09, 'note': note}
with open(os.path.join(OUT, 'scenes.json'), 'w') as f:
    json.dump(meta, f, ensure_ascii=False, indent=1)
print(f'{len(SCENES)} scenes → {os.path.relpath(OUT)}')
