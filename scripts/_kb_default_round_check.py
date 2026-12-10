#!/usr/bin/env python3
"""_kb_default_round_check.py — 證明 audit-render 的 'default' 輪真的會抓到缺陷。

不能只看它「現在是綠的」就宣告修好 —— 綠燈可能來自任何原因。
做法：暫時把 kelly-block 的 :root 預設值改回 bug 版，跑一次，
確認 default 輪報出低對比，然後還原並再跑一次確認回綠。
"""
import re
import shutil
import subprocess
import sys
from pathlib import Path

ROOT = Path.home() / "AIAgent/design-library"
CSS = ROOT / "bundles/kelly-block/tokens/colors.css"
BACKUP = Path("/tmp/_kb_colors_backup.css")

GOOD = """  --kb-bg-color: var(--kb-white);
  --kb-text-color: var(--kb-black);
  --kb-text-color-tinted: #5C5C5C;"""
BAD = """  --kb-bg-color: var(--kb-black);
  --kb-text-color: var(--kb-off-white);
  --kb-text-color-tinted: #A1A1A1;"""


def run_audit():
    r = subprocess.run(
        ["node", "scripts/audit-render.mjs", "kelly-block"],
        cwd=ROOT, capture_output=True, text=True, timeout=600,
    )
    return r.stdout


def parse_rounds(out):
    """回傳 {(page, scheme): lowContrast 筆數或 0}"""
    rounds = {}
    cur = None
    for line in out.splitlines():
        m = re.match(r"=== (\S+) \[(\w+)\]", line.strip())
        if m:
            cur = (m.group(1), m.group(2))
            continue
        if cur and "lowContrast:" in line:
            v = line.split("lowContrast:")[1].strip()
            rounds[cur] = 0 if v == "none" else int(v)
            cur = None
    return rounds


def main():
    original = CSS.read_text(encoding="utf-8")
    if GOOD not in original:
        print("✗ 找不到預期的 GOOD 區塊，檔案可能已被改過。中止。")
        return 1
    shutil.copy(CSS, BACKUP)

    try:
        # --- 階段 1：植入 bug ---
        CSS.write_text(original.replace(GOOD, BAD, 1), encoding="utf-8")
        bad_rounds = parse_rounds(run_audit())
        print("【植入 bug 後】")
        for k in sorted(bad_rounds):
            print(f"  {k[0]:28s} [{k[1]:7s}] lowContrast = {bad_rounds[k]}")

        # --- 階段 2：還原 ---
        CSS.write_text(original, encoding="utf-8")
        good_rounds = parse_rounds(run_audit())
        print("\n【還原後】")
        for k in sorted(good_rounds):
            print(f"  {k[0]:28s} [{k[1]:7s}] lowContrast = {good_rounds[k]}")

        # --- 判定 ---
        key = ("examples/ui-kit.html", "default")
        if key not in bad_rounds:
            print("\n✗ bug 版沒有 default 輪 —— 腳本改壞了")
            return 1

        print("\n【判定】")
        ok = True
        if bad_rounds[key] > 0:
            print(f"  ✓ default 輪在 bug 版報出 {bad_rounds[key]} 筆低對比 —— 它會動")
        else:
            print("  ✗ default 輪在 bug 版仍回報 0 —— 這個檢查是啞的")
            ok = False

        if good_rounds.get(key, -1) == 0:
            print("  ✓ 還原後 default 輪回到 0")
        else:
            print(f"  ✗ 還原後仍有 {good_rounds.get(key)} 筆")
            ok = False

        lk = ("examples/ui-kit.html", "light")
        print(f"\n  ⓘ 對照：同一份 bug 版的 [light] 輪 = {bad_rounds.get(lk)} 筆"
              " —— 這正是原本漏報的原因（data-theme=\"light\" 蓋掉了壞掉的 :root）")

        return 0 if ok else 1
    finally:
        if BACKUP.exists():
            shutil.copy(BACKUP, CSS)


if __name__ == "__main__":
    sys.exit(main())
