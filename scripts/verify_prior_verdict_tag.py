#!/usr/bin/env python3
"""2026-10-05 回歸：check_prior_verdict 的判定邏輯改動後，既有判定有沒有被改掉？

🔴 為什麼需要這支：我在 verdict_of() 加了 [判定：…] 標記優先的路徑。
   那是「加一個新的判準」—— 而新判準最常見的壞法是**順手改掉舊的結論**。
   既有 70 份 capture 的 note 都沒有標記，必須全部走回關鍵字路徑、
   且結論與改動前**逐筆一致**。

🔴 不可只驗「總數一樣」：刪一筆同時加一筆的話總數也一樣。要逐筆比對 slug。

另外兩個方向都要測（「該報的要報、不該報的要靜默」）：
  ① 有 [判定：否決] 標記 → 必須報否決，即使 note 裡沒有任何關鍵字
  ② 有 [判定：通過] 標記 → 必須不報，即使 note 裡滿是「否決」兩個字
     （這正是 ua-carousel 的情況，也是促成這次修改的誤報）
"""
from __future__ import annotations

import importlib.util
import json
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
SCRIPT = ROOT / "scripts" / "check_prior_verdict.py"

spec = importlib.util.spec_from_file_location("cpv", SCRIPT)
cpv = importlib.util.module_from_spec(spec)
spec.loader.exec_module(cpv)

passed = failed = 0


def ok(cond, msg, extra=""):
    global passed, failed
    if cond:
        print(f"  ✓ {msg}")
        passed += 1
    else:
        print(f"  ✗ {msg}" + (f"  → {extra}" if extra else ""))
        failed += 1


print("① 既有 capture 的判定：與舊邏輯（純關鍵字）逐筆比對")
OLD_WORDS = ("否決", "不應做成", "不佔配額", "不列為", "拒收", "rejected")
rows = cpv.scan()
mismatch = []
for r in rows:
    note = r.get("note") or ""
    old = any(w in note for w in OLD_WORDS)
    new = r["rejected"]
    has_tag = bool(cpv.VERDICT_TAG.search(note))
    # 只有「帶標記」的那幾筆允許與舊邏輯不同
    if old != new and not has_tag:
        mismatch.append((r["slug"], old, new))

ok(not mismatch, f"無標記的 capture 判定全部不變（{len(rows)} 筆）",
   "; ".join(f"{s}: 舊={o} 新={n}" for s, o, n in mismatch))

tagged = [r for r in rows if cpv.VERDICT_TAG.search(r.get("note") or "")]
print(f"    帶 [判定：…] 標記的：{len(tagged)} 筆")
for r in tagged:
    print(f"      {r['slug']:24s} rejected={r['rejected']}  {r['verdictBasis']}")

rejected_now = [r["slug"] for r in rows if r["rejected"]]
print(f"    目前判為否決的：{len(rejected_now)} 筆 → {', '.join(sorted(rejected_now))}")

print("\n② 🔴 兩個方向都測 verdict_of()")
cases = [
    ("[判定：否決]\n完全沒有關鍵字的乾淨文字", True,
     "有否決標記 → 必須報否決（即使沒關鍵字）"),
    ("[判定：通過]\n這段文字裡提到 否決 不應做成 不佔配額 rejected", False,
     "🔴 有通過標記 → 必須不報（即使滿是關鍵字）"),
    ("本站於 2026-09-23 已被明確否決為 polyfill 測試夾具", True,
     "無標記 ＋ 有關鍵字 → 退回關鍵字判斷，報否決"),
    ("單純的擷取說明，沒有任何判定字樣", False,
     "無標記 ＋ 無關鍵字 → 不報"),
    ("", False, "空 note → 不報"),
    (None, False, "note 為 None → 不報（不可拋例外）"),
]
for note, want, label in cases:
    try:
        got, basis = cpv.verdict_of(note)
        ok(got == want, f"{label}（依據：{basis}）", f"期望 {want} 實得 {got}")
    except Exception as e:
        ok(False, label, f"拋例外 {e!r}")

print("\n③ 標記必須在行首才算（避免內文引用 [判定：否決] 誤觸發）")
got, _ = cpv.verdict_of("[判定：否決]\n這筆的標記在行首")
ok(got is True, "行首出現就算")
# ⚠️ 這條的斷言寫過一次錯的：我寫「夾在句中 → 不報」，
#    但 note 裡有「否決」兩個字，關鍵字路徑本來就會報 True ——
#    **期望值與自己的標籤互相矛盾**。正確的斷言是「不是靠標記判的」。
got2, basis2 = cpv.verdict_of("前面有字 [判定：通過] 夾在句子中間，沒有其他關鍵字")
ok(got2 is False and "沒有判定字樣" in basis2,
   "夾在句中的標記不生效（本例無關鍵字 → 不報，且依據不是標記）",
   f"got={got2} basis={basis2}")
got3, basis3 = cpv.verdict_of("前面有字 [判定：通過] 夾在句中，而這裡提到 否決")
ok(got3 is True and "關鍵字" in basis3,
   "🔴 夾在句中的『通過』標記不得豁免關鍵字（否則引用一句話就能繞過否決）",
   f"got={got3} basis={basis3}")

print("\n④ CLI 的 exit code")
r = subprocess.run([sys.executable, str(SCRIPT), "https://api.example.com/carousel/"],
                   capture_output=True, text=True, cwd=ROOT)
ok(r.returncode == 0, f"已判定通過的站 exit 0（實得 {r.returncode}）")
ok("明確標記 [判定：通過]" in r.stdout, "輸出有印出判定依據")

r2 = subprocess.run([sys.executable, str(SCRIPT), "anchor-positioning.oddbird.net"],
                    capture_output=True, text=True, cwd=ROOT)
ok(r2.returncode == 3, f"既有否決的站仍 exit 3（實得 {r2.returncode}）")

r3 = subprocess.run([sys.executable, str(SCRIPT), "--audit"],
                    capture_output=True, text=True, cwd=ROOT)
ok(r3.returncode == 0, "--audit 正常結束")

print(f"\n{'✅' if failed == 0 else '🔴'} {passed} 通過 / {failed} 失敗")
sys.exit(0 if failed == 0 else 1)
