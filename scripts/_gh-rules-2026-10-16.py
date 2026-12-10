#!/usr/bin/env python3
"""2026-10-16 gutter-hold（ant.design）原站邊界宣告逐條盤點。

🔴 為什麼用 Python 不用 grep（G-71 / chain-brake 的 _cb-rules 同款理由）：
   grep -oE 的 {0,400} 在 ant.design 的長選擇器上會報
   "maximum repetition exceeds 255" 然後輸出 0 筆 —— 那偽裝成「沒有」。

🔴 剝 CSS 註解：grep 不懂註解，會把說明文字數成宣告
   （方向是讓註解寫得越詳細的檔案看起來越像在用那個屬性）。

🔴 第一版的 @-rule 前綴堆疊是錯的（用 depth 配對，但我在遇到普通規則時
   直接跳過右括號，depth 從來沒回到 at_stack 的層級）⇒ 前綴累積成
   上萬字的垃圾。改成真正的遞迴走訪：進 at-rule 就把 prelude 推入堆疊，
   走完它的 body 再彈出。

排除展開值 unset/initial/inherit/revert —— 那是 reset 不是設計決策（G-20）。

用法：python3 scripts/_gh-rules-2026-10-16.py [slug]
"""
import re
import sys
from pathlib import Path

SLUG = sys.argv[1] if len(sys.argv) > 1 else "gutter-hold"
CSS = Path(__file__).resolve().parent.parent / "captures" / SLUG / "styles.css"

BAD = {"unset", "initial", "inherit", "revert", "revert-layer"}

PROPS = [
    r"overscroll-behavior(?:-[xyib]\w*)?",
    r"overflow-anchor",
    r"scrollbar-gutter",
    r"scrollbar-width",
    r"scrollbar-color",
    r"scroll-padding(?:-[a-z-]+)?",
    r"scroll-margin(?:-[a-z-]+)?",
    r"overflow-clip-margin",
    r"scroll-behavior",
    r"touch-action",
    r"overflow(?:-[xy])?",
]

# 只有巢狀 at-rule 才會含子規則；@keyframes 的 body 是 0%/100% 區塊，
# 裡面的宣告不是套在元素上的，所以標記出來讓呼叫端排除。
NESTED_AT = re.compile(r"^@(media|supports|layer|container|scope|keyframes)\b", re.I)


def strip_comments(css: str) -> str:
    """把 /* ... */ 換成等長空白，保留行號與偏移量。"""
    return re.sub(r"/\*[\s\S]*?\*/", lambda m: re.sub(r"[^\n]", " ", m.group(0)), css)


def walk(css: str, start: int, end: int, ctx: tuple, out: list) -> None:
    """走訪 css[start:end]，把 (選擇器, 宣告本體, at-rule 上下文) 收進 out。"""
    i = start
    head = start
    while i < end:
        ch = css[i]
        if ch == ";" :
            # at-rule 無 body（@import / @layer a,b;）—— 不產生區塊
            head = i + 1
        elif ch == "{":
            prelude = css[head:i].strip().replace("\n", " ")
            prelude = re.sub(r"\s+", " ", prelude)
            # 找配對右括號
            d = 1
            j = i + 1
            while j < end and d:
                if css[j] == "{":
                    d += 1
                elif css[j] == "}":
                    d -= 1
                j += 1
            body_s, body_e = i + 1, j - 1
            if NESTED_AT.match(prelude):
                walk(css, body_s, body_e, ctx + (prelude,), out)
            else:
                out.append((prelude, css[body_s:body_e], ctx))
            i = j
            head = i
            continue
        elif ch == "}":
            head = i + 1
        i += 1


def main():
    raw = CSS.read_text(errors="replace")
    css = strip_comments(raw)
    stripped = len(re.findall(r"/\*[\s\S]*?\*/", raw))
    print(f"來源 {CSS}")
    print(f"  {len(raw)/1024:.0f}KB，剝掉 {stripped} 段 CSS 註解")
    blocks: list = []
    walk(css, 0, len(css), (), blocks)
    kf = sum(1 for _, _, c in blocks if any(x.lower().startswith("@keyframes") for x in c))
    print(f"  解析出 {len(blocks)} 個規則區塊（其中 {kf} 個在 @keyframes 內，不計入）\n")

    report = {}
    for prop in PROPS:
        pat = re.compile(rf"(?:^|[;\s])(?:{prop})\s*:\s*([^;}}!]+)", re.I)
        hits = []
        for sel, body, ctx in blocks:
            if any(x.lower().startswith("@keyframes") for x in ctx):
                continue
            for m in pat.finditer(body):
                v = re.sub(r"\s+", " ", m.group(1)).strip().lower()
                if not v or v in BAD:
                    continue
                # at 上下文只留條件類（media/supports/container），@layer 不影響適用對象
                cond = [x for x in ctx if re.match(r"^@(media|supports|container)\b", x, re.I)]
                hits.append((sel, v, " ".join(cond)))
        label = prop.split("(")[0]
        report[label] = hits
        if label == "overflow":  # 量太大，只給計數
            vals = {}
            for _, v, _ in hits:
                vals[v] = vals.get(v, 0) + 1
            top = sorted(vals.items(), key=lambda kv: -kv[1])[:8]
            print(f"── {label}（對照組）：{len(hits)} 條  " +
                  "  ".join(f"{v}×{n}" for v, n in top))
            print()
            continue
        print(f"── {label}：{len(hits)} 條有效宣告，{len({h[0] for h in hits})} 個相異選擇器")
        seen = set()
        for sel, v, cond in hits:
            key = (sel, v, cond)
            if key in seen:
                continue
            seen.add(key)
            c = f"   @{cond}" if cond else ""
            print(f"    {v:<26} {sel[:96]}{c}")
        print()


if __name__ == "__main__":
    main()
