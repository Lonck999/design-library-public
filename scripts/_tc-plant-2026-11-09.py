#!/usr/bin/env python3
"""_tc-plant-2026-11-09.py <file> <old> <new> — 負向控制植入。

🔴 old 必須「恰好出現 1 次」，否則 exit 1。
   第一版只檢查「有出現」並 replace(…, 1)：seam／tipattr 兩個植入都換到了
   components.bundle.js 第 7 行的**註解**（它把尖角的 path 逐字寫在紅線說明裡），
   受測程式完全沒變 ⇒ 兩條假綠（G-206「植入沒到受測物」）。
"""
import sys

p, old, new = sys.argv[1], sys.argv[2], sys.argv[3]
s = open(p, encoding="utf-8").read()
n = s.count(old)
if n != 1:
    print(f"植入目標出現 {n} 次（需要恰好 1 次）：{old[:60]!r}", file=sys.stderr)
    sys.exit(1)
open(p, "w", encoding="utf-8").write(s.replace(old, new))
