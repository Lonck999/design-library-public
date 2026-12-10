#!/usr/bin/env python3
"""_cl-visual-2026-11-10.py — 產 cutout-lift 的「去背產品圖」（自繪，非 Dropbox 素材）。

原站 security plank 那張 productvisual-security-pv-2496x2120.png 是 RGBA：
實測 alpha=0 佔 24.9%、alpha=255 佔 72.2%、半透明 2.9% —— 三層 UI（照片卡→分享對話框→下拉選單）
錯開疊成階梯狀剪影，透明區域就是 drop-shadow 與 box-shadow 分家的地方。

本檔照同樣的「構圖語法」自繪一張（不複製原圖任何像素）：
  · 第 1 層 照片卡（暖色塊＋圓角 24）
  · 第 2 層 分享對話框（白底，往右下錯開）
  · 第 3 層 下拉選單（白底，再往右下錯開、超出對話框）
  · 一顆半透明的「狀態膠囊」（alpha .55）—— 證明 drop-shadow 吃 alpha：半透明的影子比較淡
輸出 2x：assets/visuals/stack.png（1200×1000），以及量測用的 alpha 統計。
用法：~/.hermes/hermes-agent/venv/bin/python scripts/_cl-visual-2026-11-10.py
"""
from pathlib import Path
from PIL import Image, ImageDraw

OUT = Path(__file__).resolve().parent.parent / "bundles/cutout-lift/assets/visuals/stack.png"
W, H = 1200, 1000
im = Image.new("RGBA", (W, H), (0, 0, 0, 0))
d = ImageDraw.Draw(im)

INK = (30, 25, 25, 255)
FAINT = (82, 74, 62, 255)
LINE = (166, 158, 146, 110)
BLUE = (0, 97, 254, 255)
WHITE = (255, 255, 255, 255)
PAPER = (247, 245, 242, 255)

# 第 1 層：照片卡（暖色＋幾何「山景」）
d.rounded_rectangle((0, 40, 640, 560), 24, fill=(232, 115, 61, 255))
d.polygon([(0, 470), (180, 300), (330, 430), (470, 260), (640, 420), (640, 536), (24, 560), (0, 536)], fill=(122, 42, 26, 255))
d.ellipse((470, 110, 560, 200), fill=(250, 210, 75, 255))
# 讓照片卡的底邊回到圓角（polygon 會蓋掉圓角）
mask = Image.new("L", (W, H), 0)
ImageDraw.Draw(mask).rounded_rectangle((0, 40, 640, 560), 24, fill=255)
layer1 = Image.new("RGBA", (W, H), (0, 0, 0, 0))
layer1.paste(im, (0, 0), mask)
im = layer1
d = ImageDraw.Draw(im)

# 第 2 層：分享對話框
dx, dy = 300, 300
d.rounded_rectangle((dx, dy, dx + 620, dy + 520), 24, fill=WHITE)
d.rounded_rectangle((dx + 40, dy + 44, dx + 330, dy + 70), 8, fill=INK)               # 標題
d.rounded_rectangle((dx + 40, dy + 110, dx + 580, dy + 170), 12, outline=LINE, width=3, fill=PAPER)  # 輸入框
d.rounded_rectangle((dx + 64, dy + 132, dx + 300, dy + 148), 6, fill=(82, 74, 62, 150))
for i in range(3):                                                                     # 成員列
    y = dy + 220 + i * 80
    d.ellipse((dx + 40, y, dx + 96, y + 56), fill=[(0, 97, 254, 255), (45, 122, 2, 255), (205, 47, 123, 255)][i])
    d.rounded_rectangle((dx + 120, y + 10, dx + 330, y + 26), 6, fill=INK)
    d.rounded_rectangle((dx + 120, y + 36, dx + 260, y + 48), 6, fill=(82, 74, 62, 140))
d.rounded_rectangle((dx + 40, dy + 440, dx + 200, dy + 492), 12, fill=BLUE)              # 主按鈕（放左下：右下會被選單蓋掉一半，Claude 看圖抓到）

# 第 3 層：下拉選單（超出對話框右緣）
mx, my = 760, 560
d.rounded_rectangle((mx, my, mx + 400, my + 300), 20, fill=WHITE, outline=LINE, width=2)
for i in range(4):
    y = my + 36 + i * 64
    if i == 1:
        d.rounded_rectangle((mx + 16, y - 14, mx + 384, y + 38), 12, fill=(224, 236, 255, 255))  # 不透明淡藍：半透明在反白段會透出深底（Claude 看圖抓到）
    d.rounded_rectangle((mx + 40, y, mx + 60, y + 20), 4, fill=FAINT)
    d.rounded_rectangle((mx + 80, y + 2, mx + 80 + [220, 180, 240, 150][i], y + 18), 6, fill=INK)

# 半透明狀態膠囊（alpha ≈ .55）
pill = Image.new("RGBA", (W, H), (0, 0, 0, 0))
ImageDraw.Draw(pill).rounded_rectangle((40, 0, 330, 70), 35, fill=(30, 25, 25, 140))
ImageDraw.Draw(pill).ellipse((64, 22, 90, 48), fill=(45, 200, 2, 255))
im = Image.alpha_composite(im, pill)

OUT.parent.mkdir(parents=True, exist_ok=True)
im.save(OUT, optimize=True)
a = im.getchannel("A").histogram()
tot = sum(a)
print(f"{OUT}  {im.size}  alpha=0 {a[0]/tot:.1%}  alpha=255 {a[255]/tot:.1%}  半透明 {1-(a[0]+a[255])/tot:.1%}")
