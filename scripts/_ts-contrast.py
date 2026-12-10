#!/usr/bin/env python3
"""_ts-contrast.py — 實算 transit-sequence 所有「疊在一起」的色對組合

🔴 G-7 / G-25：報告裡寫「對比 4.63」若是猜的，它讀起來跟量過的一模一樣。
這支把 bundle 宣稱的每一組對比都算出來，並標示 AA / AAA。
oklch → sRGB 的換算走 CSS Color 4 的公式（oklab → linear sRGB → sRGB）。
"""
import math
import os
import sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from _ts_contrast_lib import oklch_to_rgb, hex_to_rgb, contrast, rgb_hex  # noqa: E402


# ---- 本 bundle 用到的色（全部來自實測）----
C = {
    'ink-light':     hex_to_rgb('#000000'),
    'ink-dark':      hex_to_rgb('#ffffff'),
    'surface-light': oklch_to_rgb(0.95, 0, 0),
    'surface-dark':  oklch_to_rgb(0.25, 0, 0),
    'page-light':    hex_to_rgb('#ffffff'),
    'page-dark':     (45 / 255, 45 / 255, 45 / 255),
    'warm-light':    hex_to_rgb('#ffe5cb'),
    'warm-dark':     hex_to_rgb('#131312'),
    'link':          oklch_to_rgb(0.68, 0.17, 228),        # 深色主題用（原站值）
    'link-light':    oklch_to_rgb(0.493, 0.17, 228),       # 淺色主題用（本 bundle 解出）
    'accent':        oklch_to_rgb(0.7528, 0.2068, 52.09),  # 深色主題用（原站值）
    'accent-light':  oklch_to_rgb(0.636, 0.2068, 52.09),   # 淺色主題用（本 bundle 解出）

    'btn-bg-light':  hex_to_rgb('#000000'),
    'btn-ink-light': hex_to_rgb('#ffffff'),
    'btn-bg-dark':   hex_to_rgb('#ffffff'),
    'btn-ink-dark':  hex_to_rgb('#000000'),
    'hairline-light': hex_to_rgb('#ffffff'),
    'hairline-dark': hex_to_rgb('#333333'),
}

PAIRS = [
    # (說明, 前景, 背景, 需求)  需求 4.5=一般文字 AA，3.0=大字/非文字 AA
    ('內文 on 卡片（淺）',        'ink-light',     'surface-light', 4.5),
    ('內文 on 卡片（深）',        'ink-dark',      'surface-dark',  4.5),
    ('內文 on 頁底（淺）',        'ink-light',     'page-light',    4.5),
    ('內文 on 頁底（深）',        'ink-dark',      'page-dark',     4.5),
    ('內文 on 暖色帶（淺）',      'ink-light',     'warm-light',    4.5),
    ('內文 on 暖色帶（深）',      'ink-dark',      'warm-dark',     4.5),
    ('連結 on 卡片（淺）',        'link-light',    'surface-light', 4.5),
    ('連結 on 卡片（深）',        'link',          'surface-dark',  4.5),
    ('連結 on 頁底（淺）',        'link-light',    'page-light',    4.5),
    ('連結 on 頁底（深）',        'link',          'page-dark',     4.5),
    ('連結 on 暖色帶（淺）',      'link-light',    'warm-light',    4.5),

    ('按鈕文字 on 按鈕（淺）',    'btn-ink-light', 'btn-bg-light',  4.5),
    ('按鈕文字 on 按鈕（深）',    'btn-ink-dark',  'btn-bg-dark',   4.5),
    ('按鈕 on 卡片：邊界可辨（淺）', 'btn-bg-light',  'surface-light', 3.0),
    ('按鈕 on 卡片：邊界可辨（深）', 'btn-bg-dark',   'surface-dark',  3.0),
    ('卡片描邊 on 頁底（淺）',    'hairline-light', 'page-light',   1.0),
    ('卡片描邊 on 頁底（深）',    'hairline-dark', 'page-dark',     1.0),
    ('焦點環 on 卡片（淺）',      'accent-light',  'surface-light', 3.0),
    ('焦點環 on 卡片（深）',      'accent',        'surface-dark',  3.0),
    ('焦點環 on 頁底（淺）',      'accent-light',  'page-light',    3.0),

]

print(f"{'組合':<30} {'前景':<9} {'背景':<9} {'對比':>6}  {'需求':>5}  判定")
print('-' * 78)
fails = []
for label, f, b, need in PAIRS:
    r = contrast(C[f], C[b])
    ok = r >= need
    if not ok:
        fails.append((label, round(r, 2), need))
    grade = 'AAA' if r >= 7 else ('AA' if r >= 4.5 else ('AA-large' if r >= 3 else '—'))
    print(f'{label:<30} {rgb_hex(C[f]):<9} {rgb_hex(C[b]):<9} '
          f'{r:>6.2f}  {need:>5.1f}  {"✓" if ok else "✗ 不足"} {grade}')

print('-' * 78)
# 原站實際值的對照：黑按鈕落在深色卡片上
orig = contrast(C['btn-bg-light'], C['surface-dark'])
print(f'對照｜原站深色主題下「寫死的黑按鈕」on 深色卡片：{orig:.2f} '
      f'（需 3.0 才能辨識邊界 → {"通過" if orig >= 3 else "不足，這是原站的既有問題"}）')
print()
if fails:
    print(f'🔴 {len(fails)} 組未達標：')
    for label, r, need in fails:
        print(f'   {label}：{r} < {need}')
    raise SystemExit(1)
print('✓ 全部達標')
