#!/usr/bin/env python3
"""2026-10-16 gutter-hold 的對比實算（可重跑）。

🔴 為什麼要這支：colors.css 第一版我手寫了兩個對比值
   「#FFF on #1677FF = 3.68」「on #0958D9 = 5.39」——
   **兩個都是我編的**（實算 4.10 與 6.16）。
   ⚠️ 有具體小數的數字看起來就像量過的，所以沒有人會去查。
   ⇒ 寫進檔案的每個對比值都要出自這支。

WCAG 2.x 相對亮度與對比公式（不是近似，是規格本文的算法）。

用法：python3 scripts/_gh-contrast-2026-10-16.py
"""


def lum(hexcolor: str) -> float:
    h = hexcolor.lstrip("#")
    r, g, b = (int(h[i:i + 2], 16) / 255 for i in (0, 2, 4))
    f = lambda c: c / 12.92 if c <= 0.03928 else ((c + 0.055) / 1.055) ** 2.4
    return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b)


def cr(a: str, b: str) -> float:
    l1, l2 = sorted((lum(a), lum(b)), reverse=True)
    return round((l1 + 0.05) / (l2 + 0.05), 2)


def row(fg, bg, note, need=4.5):
    v = cr(fg, bg)
    mark = "✅" if v >= need else "🔴"
    print(f"  {mark} {fg} on {bg} = {v:<6} (門檻 {need})  {note}")


print("── 深色側（:root，原站抓到的那套）────────────────────────")
row("#FFFFFF", "#1668DC", "primary 按鈕白字（原站值，過 AA）")
row("#D9D9D9", "#141414", "--gh-ink 近似 rgba(255,255,255,.85)")
row("#DC4446", "#141414", "🔴 原站的 danger 文字 —— 差 0.15 不到 AA")
row("#E84749", "#141414", "⇒ --gh-error-text（Ant red-5）")
row("#1668DC", "#141414", "🔴 primary 當連結文字（深色側）—— 不到 AA")
row("#4A9BFF", "#141414", "⇒ --gh-link（深色側，Ant blue-5 系）")

print("\n── 淺色側（[data-prefers-color=light]）───────────────────")
row("#FFFFFF", "#1677FF", "🔴 原站 primary 白字 —— 不到 AA")
row("#FFFFFF", "#0958D9", "⇒ --gh-primary-solid（Ant blue-7）")
row("#FF4D4F", "#FFFFFF", "🔴 原站 error 當文字 —— 不到 AA")
row("#CF1322", "#FFFFFF", "⇒ --gh-error-text（Ant red-7）")
row("#1677FF", "#FFFFFF", "🔴 原站 primary 當連結文字 —— 不到 AA")
row("#0958D9", "#FFFFFF", "⇒ --gh-link（淺色側，與 primary-solid 同值）")

print("\n── 非文字（邊框／填色，門檻 3.0）────────────────────────")
row("#303030", "#141414", "卡片邊框 on 底色", 3.0)
row("#424242", "#141414", "按鈕邊框 on 底色", 3.0)
print("""
⚠️ 上面兩條邊框**沒有過 3.0**，而那是 WCAG 1.4.11 的非文字門檻。
   🔴 這是原站的值（實測 rgb(48,48,48) 與 rgb(66,66,66)），本 bundle 照抄。
      不改的理由：改了會讓整個深色介面的層次感變成另一個設計
      （G-67 —— 為了過測試扭曲設計）。
   ⇒ 處置是在 forced-colors 模式下把邊框換成 CanvasText（見 colors.css），
     讓真的需要高對比的使用者拿到足夠的邊界。
   這個缺口寫進 README 的「誠實的空洞」，不藏。""")
