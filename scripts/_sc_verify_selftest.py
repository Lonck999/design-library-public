#!/usr/bin/env python3
"""證明 _sc-timeline-verify.mjs 真的會抓錯，而不是永遠回報綠燈。

🔴 為什麼需要這支（KNOWN-ISSUES / SOUL.md）：
   「修完偵測腳本不可只看它變綠 —— 那正是它壞掉時在做的事。」
   偵測腳本回報「失敗 0」時，0 正是我期待的數字，所以從不可疑。

做法：對每個注入案例，**兩個方向都測**
   植入 bug → 驗證器必須報錯（exit 1）
   還原    → 驗證器必須靜默（exit 0）

任何一個方向不如預期，就代表驗證器在那個維度是瞎的。

用法：python3 scripts/_sc_verify_selftest.py
"""
import re
import shutil
import subprocess
import sys
import tempfile
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
MOTION = ROOT / "bundles" / "scroll-cinema" / "components" / "motion.css"
VERIFY = ROOT / "scripts" / "_sc-timeline-verify.mjs"

# (案例名稱, 這個 bug 該被哪一項抓到, 替換函式)
CASES = [
    (
        "整個 reduced-motion 區塊拿掉（＝原站的實際狀態）",
        "C：內容在 reduce 模式下消失",
        lambda s: re.sub(
            r"@media \(prefers-reduced-motion: reduce\) \{\n"
            r"  :where\(\.sc-reveal.*?\n\}\n",
            "",
            s,
            count=1,
            flags=re.S,
        ),
    ),
    (
        "reduce 分支只留 opacity 保底（拿掉 animation 與所有 transform 重設）",
        "C：動畫仍在跑（opacity 保底擋不住位移與縮放）",
        lambda s: re.sub(
            r"(@media \(prefers-reduced-motion: reduce\) \{\n"
            r"  :where\(\.sc-reveal.*?\{\n)"
            r".*?"
            r"(  \}\n\}\n)",
            r"\1    opacity: 1 !important;\n\2",
            s,
            count=1,
            flags=re.S,
        ),
    ),
    (
        "把進場揭露改成由時間驅動（animation-timeline: 拿掉）",
        "A：進度不再由捲動位置決定",
        lambda s: s.replace(
            "    animation: sc-reveal linear both;\n"
            "    animation-timeline: view();",
            "    animation: sc-reveal 2s linear infinite;",
            1,
        ),
    ),
    (
        "把堆疊卡片的 range 切片寫死成同一段",
        "附帶：切片沒有真的分開",
        lambda s: s.replace(
            "    animation-range: exit-crossing var(--sc-start) exit-crossing var(--sc-end);",
            "    animation-range: exit-crossing 0% exit-crossing 100%;",
            1,
        ),
    ),
]


def run_verify() -> int:
    """跑驗證器，回傳 exit code。"""
    p = subprocess.run(
        ["node", str(VERIFY)],
        cwd=ROOT, capture_output=True, text=True, timeout=600,
    )
    return p.returncode


def main() -> int:
    original = MOTION.read_text(encoding="utf-8")
    backup = Path(tempfile.gettempdir()) / "motion.css.selftest-backup"
    backup.write_text(original, encoding="utf-8")

    problems = []

    print("基準線：未動任何東西，驗證器應該全綠")
    base = run_verify()
    print(f"  exit={base} {'✓' if base == 0 else '✗ 基準線就不是綠的，先修好再測'}")
    if base != 0:
        return 1

    try:
        for name, expected, mutate in CASES:
            print(f"\n【{name}】")
            print(f"  預期被抓到：{expected}")

            mutated = mutate(original)
            if mutated == original:
                problems.append(f"{name}：注入沒生效（比對字串沒對上，motion.css 可能改過）")
                print("  ✗ 注入字串沒對上 —— 這個案例本身失效了")
                continue

            MOTION.write_text(mutated, encoding="utf-8")
            code = run_verify()
            caught = code != 0
            print(f"  植入後 exit={code} → {'✓ 有抓到' if caught else '✗ 沒抓到（驗證器在這個維度是瞎的）'}")
            if not caught:
                problems.append(f"{name}：植入 bug 後驗證器仍回報通過")

            MOTION.write_text(original, encoding="utf-8")
            code2 = run_verify()
            silent = code2 == 0
            print(f"  還原後 exit={code2} → {'✓ 回到靜默' if silent else '✗ 還原後仍報錯（有偽陽性）'}")
            if not silent:
                problems.append(f"{name}：還原後驗證器仍報錯")
    finally:
        MOTION.write_text(original, encoding="utf-8")
        print(f"\n已還原 motion.css（備份留在 {backup}）")

    print("\n" + "=" * 62)
    if problems:
        print(f"🔴 {len(problems)} 個問題：")
        for p in problems:
            print(f"   · {p}")
        return 1
    print("✅ 驗證器在三個維度都證明會抓錯，且還原後不誤報")
    return 0


if __name__ == "__main__":
    sys.exit(main())
