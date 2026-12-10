#!/usr/bin/env python3
"""2026-10-06 實算 bundles/cjk-measure 註解裡的每一個對比數字

🔴 為什麼需要這支（tategaki-column 的教訓，G-7 的最惡形式）：
   2026-09-28 我在 tokens/colors.css 的註解裡**編了三個對比數字**
   （寫 3.02 實際 2.66、寫 4.57 實際 4.44 根本不及格、寫 2.78 實際 3.06），
   五支通用驗證器一支都抓不到 —— 因為它們驗的是「bundle 自己有沒有自相矛盾」，
   而一個編出來的數字與其他內容完全不矛盾。
   **最糟的是第二個：那個色本來就不能用，而我用一個編的數字證明它可以。**

🔴 所以凡是寫進註解的對比值，都要有一支腳本實算它。
   這支腳本的斷言寫死「註解裡寫了多少」，對不上就紅。

用法：python3 scripts/_cm-contrast-2026-10-06.py
      python3 scripts/_cm-contrast-2026-10-06.py --json
"""
from __future__ import annotations

import json
import sys


def _lin(c: float) -> float:
    c = c / 255
    return c / 12.92 if c <= 0.03928 else ((c + 0.055) / 1.055) ** 2.4


def luminance(hex_color: str) -> float:
    h = hex_color.lstrip("#")
    if len(h) == 8:          # #RRGGBBAA → 忽略 alpha（下面會另外標註）
        h = h[:6]
    if len(h) == 3:
        h = "".join(ch * 2 for ch in h)
    r, g, b = (int(h[i:i + 2], 16) for i in (0, 2, 4))
    return 0.2126 * _lin(r) + 0.7152 * _lin(g) + 0.0722 * _lin(b)


def contrast(fg: str, bg: str) -> float:
    la, lb = luminance(fg), luminance(bg)
    hi, lo = max(la, lb), min(la, lb)
    return (hi + 0.05) / (lo + 0.05)


LIGHT_BG = "#EFF2F5"
DARK_BG = "#202020"

# (說明, 前景, 背景, 註解裡寫的值 或 None, 門檻, 這個用法是否應該通過)
CASES = [
    # ── 原站實測值（draft.json / _ics-contrast 已驗過，這裡再鎖一次）──
    ("原站 accent 配白字（深底按鈕）",        "#FFFFFF", "#7E70FE", 3.73, 4.5, False),
    ("原站次要按鈕 灰配灰",                  "#D0D0D0", "#404040", 6.72, 4.5, True),
    ("原站 logo 32px/700（大字門檻 3.0）",    "#FFFFFF", "#202020", 16.29, 3.0, True),

    # ── colors.css 註解裡宣稱的數字（這幾個最容易編）──
    ("accent-ink 淺色 #5B4BD6 對淺底",       "#5B4BD6", LIGHT_BG, 5.46, 4.5, True),
    ("🔴 #5B4BD6 對深底（說明為何不能共用）", "#5B4BD6", DARK_BG,  2.66, 4.5, False),
    ("accent-ink 深色 #A79CFF 對深底",       "#A79CFF", DARK_BG,  6.86, 4.5, True),
    ("🔴 原站 hover 用 accent 對深底",       "#7E70FE", DARK_BG,  4.37, 4.5, False),

    # ── components.css 註解裡宣稱的數字 ──
    ("btn-primary 改用 #1976D2 配白字",      "#FFFFFF", "#1976D2", 4.60, 4.5, True),
    ("btn-accent：accent 配**深色**文字",    "#1A1A1A", "#7E70FE", 4.67, 4.5, True),
    ("🔴 #202020 on accent（差 6 灰階就不過）", "#202020", "#7E70FE", 4.37, 4.5, False),
    ("cm-mark 深色模式白字",                 "#FFFFFF", "#7A0099", 9.18, 4.5, True),

    # ── 其餘 token 的正文組合（沒寫進註解，但必須通過）──
    ("ink 對底（淺）",                       "#202020", LIGHT_BG, None, 4.5, True),
    ("ink 對底（深）",                       "#FFFFFF", DARK_BG,  None, 4.5, True),
    ("ink-body 對底（淺）",                  "#404040", LIGHT_BG, None, 4.5, True),
    ("ink-body 對底（深）",                  "#D0D0D0", DARK_BG,  None, 4.5, True),
    ("ink-muted 對底（淺）",                 "#606060", LIGHT_BG, None, 4.5, True),
    ("ink-muted 對底（深）",                 "#A0A0A0", DARK_BG,  None, 4.5, True),
    ("link 對底（淺）",                      "#1565C0", LIGHT_BG, None, 4.5, True),
    ("link 對底（深）",                      "#90CAF9", DARK_BG,  None, 4.5, True),
    ("link-visited 對底（淺）",              "#6A4FA0", LIGHT_BG, None, 4.5, True),
    ("btn 主色白字",                         "#FFFFFF", "#1976D2", None, 4.5, True),
    ("btn 次要（淺）",                       "#404040", "#E0E0E0", None, 4.5, True),
    ("btn 次要（深）",                       "#D0D0D0", "#404040", None, 4.5, True),
    ("mark 標記（淺）",                      "#202020", "#FFF3B0", None, 4.5, True),
    ("mark 標記（深）",                      "#FFFFFF", "#7A0099", None, 4.5, True),
    ("bg-raised 上的正文（深）",             "#D0D0D0", "#303030", None, 4.5, True),
    ("bg-footer 上的正文（深）",             "#D0D0D0", "#090909", None, 4.5, True),
]


def main() -> int:
    as_json = "--json" in sys.argv
    rows, npass, nfail = [], 0, 0

    for desc, fg, bg, claimed, th, should_pass in CASES:
        actual = round(contrast(fg, bg), 2)
        ok_usage = (actual >= th) == should_pass
        # 🔴 註解裡宣稱的值必須與實算一致（容許 ±0.02 的四捨五入）
        ok_claim = claimed is None or abs(actual - claimed) <= 0.02
        ok = ok_usage and ok_claim
        rows.append({
            "desc": desc, "fg": fg, "bg": bg, "actual": actual,
            "claimed": claimed, "threshold": th,
            "shouldPass": should_pass, "actuallyPasses": actual >= th,
            "claimMatches": ok_claim, "ok": ok,
        })
        if ok:
            npass += 1
        else:
            nfail += 1

    if as_json:
        print(json.dumps({"pass": npass, "fail": nfail, "cases": rows},
                         ensure_ascii=False, indent=2))
        return 1 if nfail else 0

    print("===== bundles/cjk-measure 對比實算 =====")
    print("🔴 兩種紅燈：①用法與預期不符 ②註解宣稱的數字與實算不符\n")
    print(f"{'說明':38s} {'前景':9s} {'底':9s} {'實算':>6s} {'宣稱':>6s} {'門檻':>5s}  判定")
    print("-" * 100)
    for r in rows:
        claim = f"{r['claimed']:.2f}" if r["claimed"] is not None else "—"
        if not r["claimMatches"]:
            verdict = f"🔴 註解寫 {claim} 但實算 {r['actual']}（編的數字）"
        elif not r["ok"]:
            exp = "該通過卻沒通過" if r["shouldPass"] else "該不通過卻通過了"
            verdict = f"🔴 {exp}"
        else:
            verdict = "✅" + ("" if r["actuallyPasses"] else "（刻意不通過，已在註解說明）")
        print(f"{r['desc']:38s} {r['fg']:9s} {r['bg']:9s} "
              f"{r['actual']:6.2f} {claim:>6s} {r['threshold']:5.1f}  {verdict}")

    print(f"\n===== {npass}/{npass + nfail} 通過 =====")
    if nfail:
        print("🔴 有紅燈 —— 註解裡的數字或 token 的用法要改，不要改這支腳本的預期值。")
    return 1 if nfail else 0


if __name__ == "__main__":
    raise SystemExit(main())
