#!/usr/bin/env python3
"""check-lesson-ids.py — 檢查 AGENT-LESSONS.md 的 G-編號有沒有撞號或跳號。

🔴 為什麼需要這支（2026-09-10，一天內撞號兩次）：
   ① 早上往 AGENT-LESSONS 補教訓，新增 G-78 但檔案裡已經有 G-78
   ② 下午寫 GSAP 那條時用了 G-94，但 G-94 稍早才被 light-dark 那條用掉

   **兩次同源：沒讀「現況是什麼」就接著寫。**
   而撞號不會報錯 —— 兩條 G-94 並存，看起來完全正常，
   只有事後找特定編號時才會發現指到錯的東西。

用法：
    python3 scripts/check-lesson-ids.py          # 檢查
    python3 scripts/check-lesson-ids.py --next   # 只印下一個可用編號
"""
import re
import sys
from collections import Counter
from pathlib import Path

REPO = Path(__file__).resolve().parent.parent
DOC = REPO / "AGENT-LESSONS.md"


def main() -> int:
    if not DOC.is_file():
        print(f"✗ 找不到 {DOC}")
        return 1

    text = DOC.read_text(encoding="utf-8")
    heads = re.findall(r"^##\s+G-(\d+)[　\s]", text, re.M)

    # 🔴 健全性檢查：抓不到任何編號代表正則壞了，不是「檔案很乾淨」
    if not heads:
        print("✗ 一個 G- 編號都沒抓到 —— 正則或檔案格式變了，這個結果不可信")
        return 1

    nums = [int(n) for n in heads]
    print(f"共 {len(nums)} 條教訓，編號 G-{min(nums)} ~ G-{max(nums)}")

    if "--next" in sys.argv:
        print(f"下一個可用編號：G-{max(nums) + 1}")
        return 0

    bad = 0

    dupes = [n for n, c in Counter(nums).items() if c > 1]
    if dupes:
        bad += len(dupes)
        print(f"\n🔴 撞號 {len(dupes)} 個：")
        for n in sorted(dupes):
            print(f"   G-{n} 出現 {Counter(nums)[n]} 次：")
            for m in re.finditer(rf"^##\s+G-{n}[　\s](.+)$", text, re.M):
                line = text[:m.start()].count("\n") + 1
                print(f"      L{line}: {m.group(1)[:52]}")

    missing = sorted(set(range(1, max(nums) + 1)) - set(nums))
    if missing:
        print(f"\n⚠️  跳號 {len(missing)} 個（不一定是問題，可能刻意保留）：")
        print(f"   {', '.join('G-' + str(n) for n in missing[:20])}")

    if bad:
        print(f"\n✗ 有 {bad} 個撞號要修。下一個可用編號：G-{max(nums) + 1}")
        return 1

    print(f"\n✓ 無撞號。下一個可用編號：G-{max(nums) + 1}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
