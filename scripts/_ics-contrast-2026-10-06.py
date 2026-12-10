#!/usr/bin/env python3
"""2026-10-06 實算 ics.media 的按鈕對比 —— 查 extract.mjs 那 2 筆 warning 是真是假

🔴 為什麼要自己算：`draft.json` 只說「2 個按鈕文字對比低於 WCAG AA 4.5:1」，
   沒有說是哪 2 個、也沒有給值。而 2026-10-03／10-05 兩條 KNOWN-ISSUES
   已經證明 extract 的對比計算有兩種誤報路徑 ——
   **所以「它說低」不構成「真的低」**。

🔴 門檻不只一個（這是本次新發現的那層）：
     AA  普通文字（<18.66px 或 <24px 非粗體）→ 4.5:1
     AA  大字（≥18.66px 粗體 或 ≥24px）      → 3.0:1
   extract 只用 4.5 一條線，所以大字會被誤報。

用法：python3 scripts/_ics-contrast-2026-10-06.py
      python3 scripts/_ics-contrast-2026-10-06.py --json
"""
from __future__ import annotations

import json
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
DRAFT = ROOT / "systems" / "ics-media" / "draft.json"


def _lin(c: float) -> float:
    c = c / 255
    return c / 12.92 if c <= 0.03928 else ((c + 0.055) / 1.055) ** 2.4


def luminance(hex_color: str) -> float:
    h = hex_color.lstrip("#")
    if len(h) == 3:
        h = "".join(ch * 2 for ch in h)
    r, g, b = (int(h[i:i + 2], 16) for i in (0, 2, 4))
    return 0.2126 * _lin(r) + 0.7152 * _lin(g) + 0.0722 * _lin(b)


def contrast(fg: str, bg: str) -> float:
    la, lb = luminance(fg), luminance(bg)
    hi, lo = max(la, lb), min(la, lb)
    return (hi + 0.05) / (lo + 0.05)


def threshold(font_size_px: float, font_weight: int) -> tuple[float, str]:
    """WCAG 1.4.3：大字門檻 3.0，其餘 4.5。
    大字 = >=24px，或 >=18.66px 且粗體（>=700）。"""
    if font_size_px >= 24 or (font_size_px >= 18.66 and font_weight >= 700):
        return 3.0, "AA-large"
    return 4.5, "AA"


def main() -> int:
    as_json = "--json" in sys.argv
    draft = json.loads(DRAFT.read_text(encoding="utf-8"))
    page_bg = draft["theme"]["pageBackground"]
    buttons = draft["components"]["buttons"]

    rows = []
    for b in buttons:
        fg = b.get("textColor")
        bg = b.get("backgroundColor") or page_bg
        bg_from = "own-background" if b.get("backgroundColor") else "page-background"
        if not fg:
            continue
        try:
            fs = float(str(b.get("fontSize", "16px")).replace("px", ""))
        except ValueError:
            fs = 16.0
        try:
            fw = int(b.get("fontWeight") or 400)
        except ValueError:
            fw = 400
        r = contrast(fg, bg)
        th, th_name = threshold(fs, fw)
        rows.append({
            "sample": (b.get("sample") or "")[:22],
            "fg": fg, "bg": bg, "bgFrom": bg_from,
            "fontSize": fs, "fontWeight": fw,
            "contrast": round(r, 2),
            "threshold": th, "thresholdName": th_name,
            "pass": r >= th,
            # extract 只用 4.5 一條線 —— 這欄顯示它會怎麼判
            "extractWouldFlag": r < 4.5,
        })

    if as_json:
        print(json.dumps({"pageBackground": page_bg, "buttons": rows},
                         ensure_ascii=False, indent=2))
        return 0

    print(f"頁面底色 {page_bg}　draft warnings = {draft.get('warnings')}\n")
    print(f"{'樣本':24s} {'前景':9s} {'背景':9s} {'字級':>6s} {'粗':>4s} "
          f"{'對比':>6s} {'門檻':>10s}  判定")
    print("-" * 92)
    real_fail = flagged = 0
    for r in rows:
        if r["extractWouldFlag"]:
            flagged += 1
        if not r["pass"]:
            real_fail += 1
        verdict = "✅ 通過" if r["pass"] else "🔴 真的不足"
        if r["extractWouldFlag"] and r["pass"]:
            verdict += "（🔴 extract 會誤報）"
        print(f"{r['sample']:24s} {r['fg']:9s} {r['bg']:9s} "
              f"{r['fontSize']:6.0f} {r['fontWeight']:4d} "
              f"{r['contrast']:6.2f} {r['thresholdName']:>10s}  {verdict}")

    print()
    print(f"extract 會標記 {flagged} 個；🔴 實際不足的只有 {real_fail} 個")
    if flagged != real_fail:
        print("⚠️  兩個數字不同 ⇒ 那條 warning 把真假混在同一個計數裡，")
        print("   看的人無法分辨哪個該修。詳見 KNOWN-ISSUES 2026-10-06 那條。")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
