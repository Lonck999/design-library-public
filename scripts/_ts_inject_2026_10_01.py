#!/usr/bin/env python3
"""_ts_inject_2026_10_01.py — 負向控制的植入器

比 bash heredoc 可靠：植入內容寫在這裡，用 key 選，不經過 shell 引號。
每個 probe 都先 assert 目標存在且唯一，避免「植入沒生效卻以為測過了」。

用法：
    python3 _ts_inject_2026_10_01.py list
    python3 _ts_inject_2026_10_01.py apply <key>
"""
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
B = ROOT / "bundles/tether-stack/components"

# key -> (檔名, 要找的字串, 換成什麼, 這個 bug 的後果)
PROBES = {
    "anchor-size-static": (
        "overlay.css",
        "  width: anchor-size(width);\n  margin-top: var(--ts-gap-tight);\n  box-sizing: border-box;\n  background: var(--ts-overlay-bg);",
        "  width: 12rem;\n  margin-top: var(--ts-gap-tight);\n  box-sizing: border-box;\n  background: var(--ts-overlay-bg);",
        "第一個 .ts-overlay 的尺寸連動失效（改成寫死 12rem）",
    ),
    "anchor-size-named": (
        "overlay.css",
        "  width: anchor-size(--ts-field-anchor width);",
        "  width: 12rem;",
        "具名版尺寸連動失效 —— 這是第一版驗證器漏掉的那一處",
    ),
    "flip-fallbacks": (
        "overlay.css",
        # 🔴 目標必須唯一：同一字串在說明註解裡也出現過（行 73），
        #    所以多帶一行上下文把它綁在真正的規則上。
        "  /* ③ 退路：戰術翻面。空間不夠時瀏覽器自己鏡射 */\n"
        "  position-try-fallbacks: flip-block, flip-inline, flip-start;",
        "  /* removed for negative control */",
        "拿掉戰術退路 ⇒ 空間不足時浮層溢出視窗",
    ),
    "named-fallbacks": (
        "overlay.css",
        "  position-try-fallbacks: --ts-below-start, --ts-above-end, --ts-corner-fixed;",
        "  /* removed for negative control */",
        "拿掉具名退路 ⇒ 同上，但走的是另一條路徑",
    ),
    "anchor-scope": (
        "overlay.css",
        "  anchor-scope: --ts-field-anchor;",
        "  /* removed for negative control */",
        "拿掉 anchor-scope ⇒ 兩個同名錨互相干擾",
    ),
    "popover-open": (
        "top-layer.css",
        ".ts-popover:popover-open {",
        ".ts-popover[open] {",
        "用 [open] 選 popover ⇒ 樣式永遠不套（對照組：popover 沒有 open 屬性）",
    ),
}


def main() -> int:
    if len(sys.argv) < 2:
        print(__doc__)
        return 2
    cmd = sys.argv[1]
    if cmd == "list":
        for k, (f, _, _, why) in PROBES.items():
            print(f"{k}\t{f}\t{why}")
        return 0
    if cmd == "why":
        print(PROBES[sys.argv[2]][3])
        return 0
    if cmd != "apply":
        print(f"未知指令 {cmd}", file=sys.stderr)
        return 2

    key = sys.argv[2]
    if key not in PROBES:
        print(f"未知 probe: {key}", file=sys.stderr)
        return 2
    fname, old, new, _why = PROBES[key]
    p = B / fname
    s = p.read_text(encoding="utf-8")
    n = s.count(old)
    if n != 1:
        print(f"🔴 植入目標在 {fname} 出現 {n} 次（需要恰好 1 次）—— 這個 probe 無意義",
              file=sys.stderr)
        return 3
    p.write_text(s.replace(old, new, 1), encoding="utf-8")
    # 確認植入真的落地（SOUL.md：不確認就可能在測沒改過的檔案）
    after = p.read_text(encoding="utf-8")
    if old in after or new not in after:
        print("🔴 植入沒有生效", file=sys.stderr)
        return 4
    return 0


if __name__ == "__main__":
    sys.exit(main())
