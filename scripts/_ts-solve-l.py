#!/usr/bin/env python3
"""_ts-solve-l.py — 解出「維持原站色相/彩度，但對比達標」的最小改動 L 值

背景：_ts-contrast.py 實算發現原站的連結色 oklch(0.68 0.17 228)
在淺色底上只有 2.30 / 2.66（需 4.5），焦點環 accent 也只有 2.19（需 3.0）。

🔴 G-8：不要直接把色刪掉換一個「安全的藍」——
   那個色在深色主題下是達標的（6.01 / 5.17），而且是原站的識別色。
   正確做法是**只在淺色主題下調 L，色相與彩度完全不動**，
   並解出「剛好達標」的值而不是隨手挑一個深藍。

本腳本二分搜尋出最小的 L 調整量。
"""
import math
import os
import sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from _ts_contrast_lib import oklch_to_rgb, hex_to_rgb, contrast, rgb_hex  # noqa: E402



def solve_l(C, H, bg, need, lo=0.0, hi=1.0, darken=True):
    """在固定 C/H 下，找出剛好達到 need 的 L（darken=True 往暗找）"""
    best = None
    for _ in range(60):
        mid = (lo + hi) / 2
        r = contrast(oklch_to_rgb(mid, C, H), bg)
        if r >= need:
            best = mid
            if darken:
                lo = mid      # 還能更亮一點（更接近原值）
            else:
                hi = mid
        else:
            if darken:
                hi = mid
            else:
                lo = mid
    return best


BG = {
    'surface-light': oklch_to_rgb(0.95, 0, 0),
    'page-light':    hex_to_rgb('#ffffff'),
    'warm-light':    hex_to_rgb('#ffe5cb'),
    'surface-dark':  oklch_to_rgb(0.25, 0, 0),
    'page-dark':     (45 / 255, 45 / 255, 45 / 255),
}


print('=== 連結色 oklch(L 0.17 228)：淺色主題需在三種底上都 ≥4.5 ===')
cands = []
for name, bg in (('卡片 #EEEEEE', BG['surface-light']),
                 ('頁底 #FFFFFF', BG['page-light']),
                 ('暖色帶 #FFE5CB', BG['warm-light'])):

    L = solve_l(0.17, 228, bg, 4.5)
    r = contrast(oklch_to_rgb(L, 0.17, 228), bg)
    cands.append(L)
    print(f'  {name:<16} 最大可用 L = {L:.4f}  對比 {r:.2f}  {rgb_hex(oklch_to_rgb(L, 0.17, 228))}')
Llink = min(cands)
# 取整到 3 位小數且仍達標
Llink = math.floor(Llink * 1000) / 1000
print(f'  → 取兩者較嚴者並向下取整：L = {Llink}')
for name, bg in (('卡片', BG['surface-light']), ('頁底', BG['page-light']),
                 ('暖色帶', BG['warm-light'])):
    print(f'     驗算 {name}：{contrast(oklch_to_rgb(Llink, 0.17, 228), bg):.2f}')

print(f'  原站深色主題維持 L=0.68：'
      f'卡片 {contrast(oklch_to_rgb(0.68, 0.17, 228), BG["surface-dark"]):.2f} / '
      f'頁底 {contrast(oklch_to_rgb(0.68, 0.17, 228), BG["page-dark"]):.2f}')
print(f'  淺色主題最終色：{rgb_hex(oklch_to_rgb(Llink, 0.17, 228))}')

print()
print('=== 焦點環 accent oklch(L 0.2068 52.09)：淺色底需 ≥3.0（非文字）===')
cands = []
for name, bg in (('卡片 #EEEEEE', BG['surface-light']),
                 ('頁底 #FFFFFF', BG['page-light']),
                 ('暖色帶 #FFE5CB', BG['warm-light'])):

    L = solve_l(0.2068, 52.09, bg, 3.0)
    r = contrast(oklch_to_rgb(L, 0.2068, 52.09), bg)
    cands.append(L)
    print(f'  {name:<16} 最大可用 L = {L:.4f}  對比 {r:.2f}  {rgb_hex(oklch_to_rgb(L, 0.2068, 52.09))}')
Lfocus = math.floor(min(cands) * 1000) / 1000
print(f'  → L = {Lfocus}')
for name, bg in (('卡片', BG['surface-light']), ('頁底', BG['page-light']),
                 ('暖色帶', BG['warm-light'])):
    print(f'     驗算 {name}：{contrast(oklch_to_rgb(Lfocus, 0.2068, 52.09), bg):.2f}')

print(f'  原站深色主題維持 L=0.7528：'
      f'卡片 {contrast(oklch_to_rgb(0.7528, 0.2068, 52.09), BG["surface-dark"]):.2f}')
print(f'  淺色主題最終色：{rgb_hex(oklch_to_rgb(Lfocus, 0.2068, 52.09))}')

print()
print('⚠ 色相（H）與彩度（C）完全沒動 —— 只有明度往下調，')
print('  所以它在色輪上仍是原站的那個藍／那個橘。')
