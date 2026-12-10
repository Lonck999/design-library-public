#!/usr/bin/env python3
"""2026-10-02 agent-reel 對比修正 —— 實算，不猜

audit-render 抓到四組低對比（真的 bug，不是誤報）：
  light  .ar-skip              #2A2622 on #95188D   ratio 2.00
  light  a (nav in main)       #DE35D3 on #F8F2EB   ratio 3.40
  light  .ar-btn-outline       #DE35D3 on #F8F2EB   ratio 3.40
  dark   .ar-nav-link          #AA18A0 on #211E30   ratio 2.59

🔴 第四個是**方向錯了**：我把 --ar-accent-strong 當成「導覽連結色」，
   但它在深色那一套是**更暗**的 #AA18A0（原站的 primary-darker-vivid）。
   深色底下需要更亮的那一階。

本腳本對每個情境實算 WCAG 對比，找出「色相不變、只調明度」的最近可用值。
⚠ 不用 color-mix 推導 —— 要印出數字讓人看得到它真的過了。
"""
from __future__ import annotations
import colorsys


def srgb_to_lin(c: float) -> float:
    return c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4


def rel_lum(hex_: str) -> float:
    h = hex_.lstrip("#")
    r, g, b = (int(h[i:i + 2], 16) / 255 for i in (0, 2, 4))
    return 0.2126 * srgb_to_lin(r) + 0.7152 * srgb_to_lin(g) + 0.0722 * srgb_to_lin(b)


def contrast(a: str, b: str) -> float:
    la, lb = rel_lum(a), rel_lum(b)
    hi, lo = max(la, lb), min(la, lb)
    return (hi + 0.05) / (lo + 0.05)


def to_hex(r: float, g: float, b: float) -> str:
    return "#" + "".join(f"{round(max(0, min(1, v)) * 255):02X}" for v in (r, g, b))


def solve(base: str, bg: str, need: float = 4.5, step: float = 0.004) -> tuple[str, float]:
    """保持 HLS 的色相與飽和度，只調明度，往兩個方向找最近的可用值。
    🔴 回傳實算的對比，不是「應該會過」。"""
    h = base.lstrip("#")
    r, g, b = (int(h[i:i + 2], 16) / 255 for i in (0, 2, 4))
    hh, ll, ss = colorsys.rgb_to_hls(r, g, b)
    best_hex = base
    best_c = contrast(base, bg)
    best_dist = 99.0
    for direction in (-1, 1):
        l = ll
        for _ in range(260):
            l += direction * step
            if not (0.0 <= l <= 1.0):
                break
            cand = to_hex(*colorsys.hls_to_rgb(hh, l, ss))
            c = contrast(cand, bg)
            if c >= need:
                dist = abs(l - ll)
                if dist < best_dist:       # 距離原值越近越好（保留原本的調性）
                    best_hex, best_c, best_dist = cand, c, dist
                break
    return best_hex, best_c


CASES = [
    # 說明, 目前前景, 背景, 說明背景是什麼
    (".ar-skip 文字（light）",            "#2A2622", "#95188D", "accent-strong"),
    (".ar-skip 文字（dark）",             "#F5F0EB", "#AA18A0", "accent-strong dark"),
    ("一般連結 a（light，on page）",       "#DE35D3", "#F8F2EB", "surface-0 light"),
    (".ar-btn-outline 文字（light）",      "#DE35D3", "#F8F2EB", "surface-0 light"),
    (".ar-btn-outline 文字（dark）",       "#EB47E0", "#161420", "surface-0 dark"),
    (".ar-nav-link（light，on header）",   "#95188D", "#F6ECE9", "header-bg light"),
    (".ar-nav-link（dark，on header）",    "#AA18A0", "#211E30", "header-bg dark"),
    (".ar-link（light）",                  "#722C6D", "#F8F2EB", "surface-0 light"),
    (".ar-link（dark）",                   "#D685D1", "#161420", "surface-0 dark"),
    (".ar-badge 文字（light）",            "#645D56", "#FCF7F0", "surface-2 light"),
    (".ar-badge 文字（dark）",             "#C8C3BC", "#2D2439", "surface-2 dark"),
    ("ar-badge.is-active（light）",        "#2A2622", "#95188D", "accent-strong"),
    ("ar-badge.is-active（dark）",         "#F5F0EB", "#AA18A0", "accent-strong dark"),
    ("ar-btn-primary 文字（light）",       "#2A2622", "#95188D", "accent-strong grad"),
    ("ar-btn-primary 文字（dark）",        "#F5F0EB", "#AA18A0", "accent-strong grad"),
]

print(f"{'情境':44} {'現值':9} {'底':9} {'現對比':>7}   {'建議':9} {'新對比':>7}")
print("-" * 104)
fails = 0
for label, fg, bg, _ in CASES:
    now = contrast(fg, bg)
    if now >= 4.5:
        print(f"{label:44} {fg:9} {bg:9} {now:7.2f}   {'—':9} {'（已過）':>7}")
        continue
    fails += 1
    fix, newc = solve(fg, bg)
    print(f"{label:44} {fg:9} {bg:9} {now:7.2f}   {fix:9} {newc:7.2f}  🔴")

print("-" * 104)
print(f"需要修的：{fails} / {len(CASES)}")
