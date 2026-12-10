#!/usr/bin/env python3
"""_cb-truecount-2026-10-10.py — 剝掉 CSS 註解之後再數（取代前面兩支 shell 版）

🔴 為什麼又要一支：`_cb-bundleside-who-2026-10-10.sh` 的輸出裡出現

        overscroll-behavior: contain`
        overscroll-behavior-x: contain`，
        scrollbar-gutter: stable` 開著時位置會對不上。 */

   —— 那些反引號與中文說明是 **CSS 註解裡的文字**。
   `grep` 不懂註解，所以把「我在註解裡解釋這個屬性」也數成了一條宣告。

⚠️ 這個偏差的方向：讓**本庫註解寫得越詳細的 bundle，看起來越像在用那個屬性**。
   而本專案的 bundle 全都有大量註解 ⇒ bundle 側數字系統性虛高。
   🔴 `_gap2-2026-10-08.sh` 也有同一個問題（它也是純 grep），
      所以它報的 bundle 側數字一律偏高、capture 側則因為沒剝註解也偏高。

🔴 兩個偏差疊起來的淨效果不確定方向，所以不能用「反正都偏高、互相抵銷」帶過 ——
   本支直接剝註解重算，並把「註解裡的」單獨列出來讓差異看得見。

用法：python3 scripts/_cb-truecount-2026-10-10.py
"""
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
EXPANDED = ("unset", "initial", "inherit", "revert", "revert-layer")

AXES = [
    ("① overscroll-behavior", r"overscroll-behavior(?:-[a-z]+)?"),
    ("② overflow-anchor", r"overflow-anchor"),
    ("③ scrollbar-gutter", r"scrollbar-gutter"),
    ("④ scroll-padding", r"scroll-padding(?:-[a-z-]+)?"),
    ("④ scroll-margin", r"scroll-margin(?:-[a-z-]+)?"),
    ("⑤ overflow-clip-margin", r"overflow-clip-margin"),
    ("對照 line-height", r"line-height"),
    ("對照 border-radius", r"border-radius"),
]


def split_comments(css: str):
    """回傳 (無註解的程式碼, 註解文字)"""
    code_parts, comment_parts, pos = [], [], 0
    for m in re.finditer(r"/\*.*?\*/", css, flags=re.S):
        code_parts.append(css[pos:m.start()])
        comment_parts.append(m.group(0))
        pos = m.end()
    code_parts.append(css[pos:])
    return "".join(code_parts), "\n".join(comment_parts)


def count(text: str, prop: str) -> int:
    n = 0
    for m in re.finditer(rf"(?:^|[;{{\s]){prop}\s*:\s*([^;}}!]+)", text, flags=re.I):
        v = " ".join(m.group(1).split()).lower()
        if not v or v in EXPANDED:
            continue
        n += 1
    return n


def gather(paths):
    code_all, cmt_all = [], []
    for p in paths:
        try:
            css = p.read_text(encoding="utf-8", errors="replace")
        except OSError:
            continue
        c, k = split_comments(css)
        code_all.append(c)
        cmt_all.append(k)
    return "\n".join(code_all), "\n".join(cmt_all)


def main():
    bundle_files = sorted(ROOT.glob("bundles/*/**/*.css"))
    capture_files = sorted(ROOT.glob("captures/*/styles.css"))

    # 🔴 本次新增的 bundle 要能被扣掉，否則是拿自己的產出證明自己
    mine = [p for p in bundle_files if "/chain-brake/" in str(p)]
    others = [p for p in bundle_files if "/chain-brake/" not in str(p)]
    # 🔴 capture 側同理：captures/chain-brake 是今晚抓的來源站（heroui.com 的真 CSS）。
    #    它是「真實網站在用」的合格證據，但評估「缺口原本存不存在」時必須分開看，
    #    否則變成「我抓了這個站 ⇒ 所以這個軸很熱門」的循環論證。
    src_cap = [p for p in capture_files if "/chain-brake/" in str(p)]
    other_cap = [p for p in capture_files if "/chain-brake/" not in str(p)]

    b_code, b_cmt = gather(others)
    m_code, _ = gather(mine)
    c_code, c_cmt = gather(other_cap)
    s_code, _ = gather(src_cap)

    print("=== 剝掉 CSS 註解之後重算（排除 unset/initial/inherit/revert）===")
    print(f"    其他 bundle {len(others)} 檔 / chain-brake bundle {len(mine)} 檔")
    print(f"    其他 capture {len(other_cap)} 檔 / 來源站 heroui {len(src_cap)} 檔\n")
    print(f"{'軸':<24} {'其他bundle':>10} {'本bundle':>9} "
          f"{'其他capture':>12} {'heroui':>8}  判讀")
    print("-" * 86)
    for label, prop in AXES:
        bo = count(b_code, prop)
        mo = count(m_code, prop)
        co = count(c_code, prop)
        so = count(s_code, prop)
        flag = ""
        if label.startswith(("①", "②", "③")):
            if bo == 0 and co >= 8:
                flag = "🔴 真空缺"
            elif bo <= 2 and co >= 8:
                flag = "🔴 幾乎真空"
            elif bo > 2:
                flag = f"⚠️ 已有 {bo} 處在別的 bundle"
            if co < 8:
                flag += "  ⚠️ 真實網站也罕用"
        print(f"{label:<24} {bo:>10} {mo:>9} {co:>12} {so:>8}  {flag}")

    print()
    print("🔴 判讀：")
    print("   「其他bundle」才是評估缺口的分母 —— 本 bundle 是今晚產出，不能自己算。")
    print("   「其他capture」< 8 代表連真實網站都罕用 ⇒ 那是 G-170 警告的")
    print("   「規格存在、瀏覽器支援、生態還沒用」形狀，不可當成可做的缺口。")


main()
