#!/usr/bin/env python3
"""_cb-rules-2026-10-10.py — 從 capture 的第一方 styles.css 列出邊界屬性的「選擇器 → 值」

🔴 為什麼不用 grep：選擇器可能很長（HeroUI 是 Tailwind v4，選擇器含 `:is()`
   與屬性選擇器），`grep -oE` 的 `{0,400}` 在 BRE/ERE 下超過 255 重複次數上限
   直接報 "maximum repetition exceeds 255" ⇒ **0 筆輸出，看起來像「沒有」**。
   ⚠️ 那正是 G-71「量測沒跑會偽裝成判準不成立」的形狀。

🔴 判準（排除第 4 條）：要分辨「系統」與「單處 hack」，
   必須看它用在**幾個相異的元件選擇器**上，所以輸出逐條列出而不是只給總數。

用法：python3 scripts/_cb-rules-2026-10-10.py [slug]
"""
import re
import sys
from collections import defaultdict
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
SLUG = sys.argv[1] if len(sys.argv) > 1 else "chain-brake"
CSS = ROOT / "captures" / SLUG / "styles.css"

PROPS = [
    "overscroll-behavior", "overflow-anchor", "scrollbar-gutter",
    "scrollbar-width", "scrollbar-color", "overflow-clip-margin",
    "scroll-padding", "scroll-margin",
]


def strip_comments(s: str) -> str:
    return re.sub(r"/\*.*?\*/", " ", s, flags=re.S)


def main():
    css = strip_comments(CSS.read_text(encoding="utf-8", errors="replace"))
    # 以「最近的 { 之前那一段」當選擇器；不處理嵌套（Tailwind v4 輸出是扁平的）
    # 逐個 rule block 掃
    out = defaultdict(list)
    for m in re.finditer(r"([^{}]+)\{([^{}]*)\}", css):
        sel = " ".join(m.group(1).split())
        body = m.group(2)
        if sel.startswith("@"):
            continue
        for decl in body.split(";"):
            if ":" not in decl:
                continue
            p, _, v = decl.partition(":")
            p = p.strip().lower()
            v = " ".join(v.split())
            base = re.sub(r"-(x|y|inline|block|top|right|bottom|left|inline-start|inline-end|block-start|block-end)$", "", p)
            if base in PROPS and v.lower() not in ("unset", "initial", "inherit", "revert"):
                out[base].append((sel, p, v))

    print(f"=== {CSS}  ({CSS.stat().st_size // 1024} KB) ===\n")
    for base in PROPS:
        rows = out.get(base, [])
        sels = sorted({s for s, _, _ in rows})
        mark = "🔴 核心軸" if base in ("overscroll-behavior", "overflow-anchor", "scrollbar-gutter") else "  配套軸"
        print(f"{mark}  {base}: {len(rows)} 條宣告 / {len(sels)} 個相異選擇器")
        for sel, p, v in rows[:40]:
            short = sel if len(sel) <= 150 else sel[:147] + "..."
            print(f"      {p}: {v}")
            print(f"        ← {short}")
        if len(rows) > 40:
            print(f"      … 另 {len(rows)-40} 條")
        print()


main()
