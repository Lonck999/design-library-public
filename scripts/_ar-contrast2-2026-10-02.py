#!/usr/bin/env python3
"""2026-10-02 agent-reel 對比修正 —— 第二輪：改用既有 token 而不是新造顏色

🔴 第一輪算出 #CEC8C2 / #C220B8 / #E339D7 這種新顏色，
   但那是**在為錯的根因開藥**。

真正的根因有兩個，都是「token 的角色放錯」而不是「顏色不夠深」：

  ① --ar-ink-inverse 在 light 是 #2A2622（深色），
     而它被我放在 --ar-accent-strong 上 —— 而 accent-strong
     在**兩種模式下都是深色**（#95188D / #AA18A0）。
     🔴 「inverse」的意思是「相對於頁面底色反過來」，
        不是「相對於它實際蓋著的那個底反過來」。
        深色底上的文字要淺色，兩種模式都一樣 ⇒ 需要一個
        不隨模式翻轉的 --ar-on-accent。

  ② 導覽連結色我用 --ar-accent-strong，但那在 dark 是**更暗**的
     #AA18A0（原站的 primary-darker-vivid）。深色底下要用更亮的那階。
     🔴 原站的 --c-nav-desktop-link-color 實測就是
        light-dark(brand-primary-dark, brand-primary-light) —— 兩階不同。
        我抄成同一階才壞的。

  ③ 一般連結與外框按鈕用 --ar-accent（#DE35D3），那是**強調色**不是文字色。
     原站的文字角色用 brand-primary-dark。

所以這一輪只驗「既有 token 重新配對後夠不夠」，不造新顏色。
"""
from __future__ import annotations


def srgb_to_lin(c: float) -> float:
    return c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4


def rel_lum(hex_: str) -> float:
    h = hex_.lstrip("#")
    r, g, b = (int(h[i:i + 2], 16) / 255 for i in (0, 2, 4))
    return 0.2126 * srgb_to_lin(r) + 0.7152 * srgb_to_lin(g) + 0.0722 * srgb_to_lin(b)


def contrast(a: str, b: str) -> float:
    la, lb = rel_lum(a), rel_lum(b)
    return (max(la, lb) + 0.05) / (min(la, lb) + 0.05)


# 既有 token 的實測解析值（來自 scripts/_ub-tokens-2026-10-02.mjs）
T = {
    "ink":              ("#4B443D", "#E8E4DF"),
    "ink-light":        ("#645D56", "#C8C3BC"),
    "ink-muted":        ("#6B645D", "#F5F0EB"),
    "ink-inverse":      ("#2A2622", "#F5F0EB"),
    "accent":           ("#DE35D3", "#EB47E0"),
    "accent-light":     ("#F1A7EC", "#F6ACF1"),
    "accent-muted":     ("#E561DC", "#EF6CE6"),
    "accent-strong":    ("#95188D", "#AA18A0"),
    "accent-darkest":   ("#420B3E", "#491246"),
    "surface-0":        ("#F8F2EB", "#161420"),
    "surface-2":        ("#FCF7F0", "#2D2439"),
    "header-bg":        ("#F6ECE9", "#211E30"),
    "link":             ("#722C6D", "#D685D1"),
    "white":            ("#FFFFFF", "#FFFFFF"),
    "near-white":       ("#F5F0EB", "#F5F0EB"),
}

# 候選配對：(說明, 前景 token, 背景 token, 如果前景不隨模式翻轉就填 fixed)
PAIRS = [
    # ① on-accent：不隨模式翻轉
    ("on-accent：ink-inverse（現況，壞的）", "ink-inverse",   "accent-strong", False),
    ("on-accent：near-white（候選，固定）",  "near-white",    "accent-strong", True),
    ("on-accent：white（候選，固定）",       "white",         "accent-strong", True),
    # ② 導覽連結：兩階不同
    ("nav-link：accent-strong（現況）",      "accent-strong", "header-bg",     False),
    ("nav-link：light-dark(strong, light)",  "__NAV__",       "header-bg",     False),
    ("nav-link：light-dark(strong, muted)",  "__NAV2__",      "header-bg",     False),
    # ③ 文字型連結與外框按鈕
    ("文字連結：accent（現況，壞的）",        "accent",        "surface-0",     False),
    ("文字連結：accent-strong（候選）",       "accent-strong", "surface-0",     False),
    ("文字連結：link token（候選）",          "link",          "surface-0",     False),
    ("外框按鈕：accent-strong（候選）",       "accent-strong", "surface-0",     False),
    ("badge.is-active：near-white on strong", "near-white",   "accent-strong", True),
    ("btn-primary：near-white on strong",     "near-white",   "accent-strong", True),
    # 既有已過的，一起列出來當對照（確認沒有被我改壞）
    ("正文 ink on surface-0",                 "ink",          "surface-0",     False),
    ("次要 ink-light on surface-0",           "ink-light",    "surface-0",     False),
    ("標題 ink-muted on surface-0",           "ink-muted",    "surface-0",     False),
]

SPECIAL = {
    "__NAV__":  ("#95188D", "#F6ACF1"),   # light-dark(accent-strong, accent-light)
    "__NAV2__": ("#95188D", "#EF6CE6"),   # light-dark(accent-strong, accent-muted)
}

print(f"{'配對':46} {'light':>22}   {'dark':>22}")
print("-" * 98)
bad = 0
for label, fg, bg, fixed in PAIRS:
    fgv = SPECIAL.get(fg) or T[fg]
    bgv = T[bg]
    out = []
    for i, mode in enumerate(("light", "dark")):
        f = fgv[0] if fixed else fgv[i]
        b = bgv[i]
        c = contrast(f, b)
        mark = "✅" if c >= 4.5 else ("🔸" if c >= 3.0 else "🔴")
        out.append(f"{f}/{b} {c:5.2f}{mark}")
        if c < 4.5 and "現況" not in label and "對照" not in label:
            bad += 1
    print(f"{label:46} {out[0]:>22}   {out[1]:>22}")

print("-" * 98)
print("✅ ≥4.5（AA 正文）　🔸 3.0–4.5（只夠大字）　🔴 <3.0")
print(f"候選方案中不達 4.5 的：{bad}")
