#!/usr/bin/env python3
"""_fs-scenes-2026-12-01.py — focus-step 的示範「照片」（合成 SVG，不搬原站照片）

照片 1500×1000（3:2 ＝ 原站 ashgrove 每張 hero／輪播／journal 原圖比，_fs-orig 量到 nat 1.5）。
主體＝「人」：芥末黃圓盤（頭，#F2C14E 黑框）＋ 下方一塊身體色塊。焦點那個人的圓心畫一個黑點 ——
主張腳本在截圖上取「焦點落在框內的那個像素」必須讀到主體色（黃或黑點），不是背景。

焦點座標（全部是 5 的倍數 —— 原站焦點只能是 nova-focal-x-NN／-y-NN，NN = 0,5,…,100）：
  H1 50/15  原站首頁 hero「Made to be lived in.」（look-group-street.jpg：一群人站在街上）→ 三個人，中間那位＝焦點
  H2 50/30  原站「The autumn lookbook」band（look-group-table.jpg：三人坐桌邊）→ 三個人，中間那位＝焦點
  C1 70/10、C2 70/10、C3 75/10  原站輪播三張（knit／denim／rain：單人、頭貼近上緣）
  J1 75/10、J2 75/15  原站 Journal 卡片兩張；J3 無焦點（靜物：疊起的針織，置中）
  P1～P4  商品去背平拍 4:5（原站商品卡不設焦點 —— docs「product photos are usually centred packshots」）
用法：python3 scripts/_fs-scenes-2026-12-01.py → bundles/focus-step/assets/scenes/*.svg ＋ scenes.json
"""
import json, os
OUT = os.path.join(os.path.dirname(__file__), '..', 'bundles', 'focus-step', 'assets', 'scenes')
os.makedirs(OUT, exist_ok=True)
W, H = 1500, 1000
R = 45           # 頭的半徑（4.5% 圖高，全身照的頭大小）。第一版 90：claude -p 看圖抓到 1280 輪播（2.06:1）與 32:5 條的頭頂被切 ——
                 # object-position 只保證「焦點那一點」在框內；r 90 時頭頂在 1%，框比原圖扁的時候必切。改 45 ⇒ 到 3:1 都整顆在（主張 Q5 量）
SW = 8
PHOTOS = [
    # id, fx, fy, 背景上, 背景下, 身體色, 同框的其他人（x%，y% 頭的位置）, 說明
    ('H1', 50, 15, '#8FA39C', '#3E4A47', '#2C6A58', [(22, 18), (78, 16)], '首頁 hero：街上一群人，中間那位＝焦點（原站 nova-focal-x-50 nova-focal-y-15）'),
    ('H2', 50, 30, '#B7A58F', '#5B4A3A', '#7A3E2E', [(24, 34), (76, 32)], 'lookbook band：桌邊三人，中間那位＝焦點（原站 x-50 y-30）'),
    ('C1', 70, 10, '#9FB3B8', '#46535A', '#C77B3B', [], '輪播 1 knit（原站 x-70 y-10）'),
    ('C2', 70, 10, '#C9B99A', '#6E5E46', '#2F4F7A', [], '輪播 2 denim（原站 x-70 y-10）'),
    ('C3', 75, 10, '#A7B1A9', '#4D5751', '#2A2F33', [], '輪播 3 rain（原站 x-75 y-10）'),
    ('J1', 75, 10, '#B9C3BE', '#5E6C72', '#8A6A3C', [], 'journal 1 trench（原站 x-75 y-10）'),
    ('J2', 75, 15, '#D2C2AE', '#7C6A55', '#7A2E44', [(40, 20)], 'journal 2 wrap dress（原站 x-75 y-15）'),
]
def person(x, y, body, dot):
    cx, cy = W * x / 100, H * y / 100
    return (f'<rect x="{cx - R * 1.6:.0f}" y="{cy + R * 1.1:.0f}" width="{R * 3.2:.0f}" height="{H - cy:.0f}" rx="{R * 0.8:.0f}" fill="{body}"/>\n'
            f'<circle cx="{cx:.1f}" cy="{cy:.1f}" r="{R}" fill="#F2C14E" stroke="#000" stroke-width="{SW}"/>\n'
            + (f'<circle cx="{cx:.1f}" cy="{cy:.1f}" r="10" fill="#000"/>\n' if dot else ''))
meta = {}
for sid, fx, fy, top, bot, body, others, note in PHOTOS:
    svg = (f'<svg xmlns="http://www.w3.org/2000/svg" width="{W}" height="{H}" viewBox="0 0 {W} {H}">\n'
           f'<defs><linearGradient id="g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="{top}"/><stop offset="1" stop-color="{bot}"/></linearGradient></defs>\n'
           f'<rect width="{W}" height="{H}" fill="url(#g)"/>\n'
           # 第一版有一條 82% 高的「地面」色帶：claude -p 第二輪說 hero 底部像一條破圖接縫（剛好跟 hero 的淡出疊在一起）⇒ 拿掉
           + ''.join(person(x, y, '#5E6C72', False) for x, y in others)
           + person(fx, fy, body, True)
           + '</svg>\n')   # 第一版左下角有 id 字樣：claude -p 說像殘留的 placeholder ⇒ 拿掉，id 改由 markup 的 data-scene 帶
    open(os.path.join(OUT, f'{sid}.svg'), 'w').write(svg)
    meta[sid] = {'focal': [fx, fy], 'class': f'fs-fx-{fx} fs-fy-{fy}', 'ratio': '3 / 2', 'subject': '#F2C14E', 'r': R, 'others': others, 'note': note}

# J3：靜物（疊起的針織＋一頂毛帽），不設焦點 ⇒ 50% 50%；主體就在正中
j3 = (f'<svg xmlns="http://www.w3.org/2000/svg" width="{W}" height="{H}" viewBox="0 0 {W} {H}">\n'
      f'<rect width="{W}" height="{H}" fill="#D9D3CB"/>\n'
      + ''.join(f'<rect x="{W * 0.3:.0f}" y="{H * (0.5 + 0.07 * i):.0f}" width="{W * 0.4:.0f}" height="{H * 0.065:.0f}" rx="18" fill="{c}"/>\n' for i, c in enumerate(['#6E9A88', '#A9CBBD', '#46535A', '#CDD5D3']))
      + f'<circle cx="{W / 2:.0f}" cy="{H / 2:.0f}" r="{R}" fill="#F2C14E" stroke="#000" stroke-width="{SW}"/>\n<circle cx="{W / 2:.0f}" cy="{H / 2:.0f}" r="10" fill="#000"/>\n'
      '</svg>\n')
open(os.path.join(OUT, 'J3.svg'), 'w').write(j3)
meta['J3'] = {'focal': None, 'class': '', 'ratio': '3 / 2', 'subject': '#F2C14E', 'r': R, 'note': 'journal 3 靜物：不設焦點（原站這張沒有 nova-focal-*）⇒ 50% 50%'}

# 商品：4:5 去背平拍（800×1000），衣物剪影置中
PW, PH = 800, 1000
for sid, col, shape in [('P1', '#C9B79A', 'jumper'), ('P2', '#2F4F7A', 'jeans'), ('P3', '#6B4A33', 'boots'), ('P4', '#B49A6E', 'coat')]:
    if shape == 'jumper':
        g = f'<path d="M260 260 L540 260 L660 420 L600 470 L560 420 L560 760 L240 760 L240 420 L200 470 L140 420 Z" fill="{col}"/>'
    elif shape == 'jeans':
        g = f'<path d="M280 220 L520 220 L560 800 L430 800 L400 420 L370 800 L240 800 Z" fill="{col}"/>'
    elif shape == 'boots':
        g = f'<path d="M230 360 L330 360 L330 640 L430 680 L430 740 L230 740 Z" fill="{col}"/><path d="M450 360 L550 360 L550 640 L650 680 L650 740 L450 740 Z" fill="{col}"/>'
    else:
        g = f'<path d="M290 200 L510 200 L640 330 L600 820 L200 820 L160 330 Z" fill="{col}"/><path d="M400 200 L400 820" stroke="#00000033" stroke-width="6"/>'
    open(os.path.join(OUT, f'{sid}.svg'), 'w').write(f'<svg xmlns="http://www.w3.org/2000/svg" width="{PW}" height="{PH}" viewBox="0 0 {PW} {PH}">\n<rect width="{PW}" height="{PH}" fill="#E3E7E6"/>\n{g}\n</svg>\n')
    meta[sid] = {'focal': None, 'class': '', 'ratio': '4 / 5', 'note': f'商品 {shape}（不設焦點）'}
json.dump(meta, open(os.path.join(OUT, 'scenes.json'), 'w'), ensure_ascii=False, indent=1)
print(f'{len(meta)} scenes → {os.path.relpath(OUT)}')
