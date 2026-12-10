#!/usr/bin/env python3
"""實算 scroll-cinema 用到的每組前景/背景對比（WCAG 2.x 相對亮度）。

寫這支的理由：colors.css 檔頭那張表如果用「看起來夠深了」填，
就會變成一個沒人驗得出來的數字。這支可重跑，表格改了就重跑一次。

用法：python3 scripts/_sc-contrast.py
非零 exit code 代表有組合低於 4.5:1。
"""
import sys

PAIRS = [
    ("#1B6B9E", "#F0F8FF", "primary 按鈕文字 / 按鈕底"),
    ("#14506F", "#F0F8FF", "primary 按鈕 hover"),
    ("#7A5B00", "#FFFFE0", "special 按鈕文字 / 按鈕底"),
    ("#5C4400", "#FFFFE0", "special 按鈕 hover"),
    ("#333333", "#CCCCCC", "neutral 按鈕文字 / 按鈕底"),
    ("#1B6B9E", "#FFFFFF", "連結 / 頁面底"),
    ("#1F7D40", "#FFFFFF", "green / 頁面底"),
    ("#5A5A5A", "#FFFFFF", "次要文字 / 頁面底"),
    ("#333333", "#FFFFFF", "內文 / 頁面底"),
    ("#000000", "#FFFFFF", "標題 / 頁面底"),
    ("#7A5B00", "#FFFFFF", "gold / 頁面底"),
    ("#333333", "#F0F8FF", "內文 / 卡片 hover 底"),
]

# 進度條與標記點是「儀表」不是文字，依 WCAG 非文字對比走 3:1
NON_TEXT = [
    ("#E5004C", "#FFFFFF", "進度條 / 頁面底"),
    ("#FF00FA", "#FFFFFF", "作用中標記點 / 頁面底"),
    ("#1B6B9E", "#FFFFFF", "按鈕邊框 / 頁面底"),
]


def luminance(hex_color: str) -> float:
    h = hex_color.lstrip("#")
    if len(h) != 6:
        raise ValueError(f"色碼格式不對：{hex_color}")
    r, g, b = (int(h[i:i + 2], 16) / 255 for i in (0, 2, 4))
    f = lambda c: c / 12.92 if c <= 0.03928 else ((c + 0.055) / 1.055) ** 2.4
    return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b)


def contrast(a: str, b: str) -> float:
    l1, l2 = sorted((luminance(a), luminance(b)), reverse=True)
    return round((l1 + 0.05) / (l2 + 0.05), 2)


def main() -> int:
    failures = []

    print("文字對比（門檻 4.5:1）")
    print("-" * 62)
    for fg, bg, label in PAIRS:
        ratio = contrast(fg, bg)
        ok = ratio >= 4.5
        if not ok:
            failures.append((label, ratio, 4.5))
        print(f"  {'✓' if ok else '✗'} {label:28} {fg} on {bg} = {ratio}")

    print("\n非文字對比（門檻 3:1）")
    print("-" * 62)
    for fg, bg, label in NON_TEXT:
        ratio = contrast(fg, bg)
        ok = ratio >= 3.0
        if not ok:
            failures.append((label, ratio, 3.0))
        print(f"  {'✓' if ok else '✗'} {label:28} {fg} on {bg} = {ratio}")

    print()
    if failures:
        for label, ratio, need in failures:
            print(f"🔴 未達標：{label} = {ratio}（需 {need}）")
        return 1
    print("✅ 全部達標")
    return 0


if __name__ == "__main__":
    sys.exit(main())
