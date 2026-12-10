#!/usr/bin/env python3
"""2026-10-02 _ar-claims 的負向控制

🔴 修完驗證器不可只看它變綠 —— 那正是它壞掉時在做的事。
   48/48 全綠只代表「它對目前的 bundle 說 OK」，
   不代表「它抓得到有人把機制拿掉」。

🔴 G-144 的核心：如果斷言的受測集合是由「要驗的那個特徵」篩出來的，
   它對「特徵被拿掉」在結構上零鑑別力。
   所以這裡植入的都是**拿掉**而不是改值。

🔴 兩道防呆：
   ① 植入前 assert 原字串出現**恰好 1 次**（否則「跳過」會被誤讀成「沒抓到」）
   ② 不只看總分，要看**掉的是哪幾條** —— 掉錯條目代表斷言在量錯目標

⚠ 第一版用 bash + `IFS='|' read` 實作，多行欄位讀不進去，
  腳本自己在中途 `unbound variable` 死掉（而且死在植入狀態，
  靠 trap 才救回來）。改用 Python：多行字串直接放 list，
  並用 try/finally 保證還原。

用法：python3 scripts/_ar_claims_negative_2026_10_02.py
      python3 scripts/_ar_claims_negative_2026_10_02.py --only 3
"""
from __future__ import annotations

import json
import shutil
import subprocess
import sys
import tempfile
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
B = ROOT / "bundles" / "agent-reel"
CSS_C = B / "components" / "components.css"
CSS_S = B / "tokens" / "scale.css"
CSS_K = B / "tokens" / "colors.css"
HTML = B / "examples" / "ui-kit.html"
FILES = [CSS_C, CSS_S, CSS_K, HTML]
CLAIMS = ROOT / "scripts" / "_ar-claims-2026-10-02.mjs"

BASELINE_TOTAL = 48


def run_claims() -> tuple[int, int, list[str]]:
    """跑 claims，回傳 (pass, total, 失敗條目的前綴)。
    🔴 裸跑看真的 exit code，不用 `|| echo` 包裝。"""
    p = subprocess.run(["node", str(CLAIMS), "--json"],
                       cwd=ROOT, capture_output=True, text=True, timeout=300)
    try:
        d = json.loads(p.stdout)
    except Exception:
        return (-1, -1, [f"PARSE-FAIL: {p.stderr.strip()[:120]}"])
    bad = [r["name"].split(" ")[0] for r in d["results"] if not r["pass"]]
    return (d["pass"], d["total"], bad)


# (說明, 檔案, 原字串（須唯一）, 取代成, 預期掉的條目前綴)
INJECTIONS: list[tuple[str, Path, str, str, str]] = [
    (
        "① 拿掉 ::scroll-button 的 content（控件整個不存在）",
        CSS_C,
        '    &::scroll-button(inline-start) { content: "" / "slide previous"; }\n'
        '    &::scroll-button(inline-end)   { content: "" / "slide next"; }',
        "    /* injected: removed */",
        "①d",
    ),
    (
        "① 讓 :disabled 永遠不生效（UA 算的狀態沒被畫出來）",
        CSS_C,
        "    &::scroll-button(inline-start):disabled,\n"
        "    &::scroll-button(inline-end):disabled {\n"
        "      opacity: .35;",
        "    &::scroll-button(inline-start):disabled,\n"
        "    &::scroll-button(inline-end):disabled {\n"
        "      opacity: 1;",
        "①g",
    ),
    (
        "① 拿掉替代文字（螢幕閱讀器念不出控件名字）",
        CSS_C,
        '&::scroll-button(inline-start) { content: "" / "slide previous"; }',
        '&::scroll-button(inline-start) { content: ""; }',
        "①e",
    ),
    (
        "② 拿掉 anchor-name（膠囊不知道要貼哪）",
        CSS_C,
        "    anchor-name: --ar-pill;\n    background-color: transparent;",
        "    background-color: transparent;",
        "②a",
    ),
    (
        "② 膠囊改用寫死座標（不再貼著錨點）",
        CSS_C,
        "    inset: anchor(top) anchor(right) anchor(bottom) anchor(left);",
        "    inset: 0 auto 0 0; width: 48px;",
        "②d",
    ),
    (
        "④ 拿掉 interpolate-size（auto 不可內插，動畫死掉）",
        CSS_C,
        "    interpolate-size: allow-keywords;",
        "    /* injected: removed */",
        "④a",
    ),
    (
        "④ transition 拿掉 block-size（只剩瞬間展開）",
        CSS_C,
        "      block-size var(--ar-dur-slow) var(--ar-ease),\n      padding-block",
        "      padding-block",
        "④e",
    ),
    (
        "⑤ 拿掉 reel 的 scroll-state 容器",
        CSS_C,
        '  .ar-reel, [data-comp="reel"] { container-type: scroll-state; }',
        "  /* injected: removed */",
        "⑤c",
    ),
    (
        "⑤ 拿掉一條 scroll-state 查詢（數量少一）",
        CSS_C,
        "  @container scroll-state(scrollable: left) {\n"
        "    .ar-fade-start { opacity: 1; }\n"
        "  }",
        "  /* injected: removed */",
        "⑤d",
    ),
    (
        "⑥ 拿掉 color-scheme（light-dark 全部解析成淺色）",
        CSS_K,
        "  color-scheme: light dark;",
        "  /* injected: removed */",
        "⑥b",
    ),
    (
        "⑥ 陰影改回 light-dark 包整條（今晚那個靜默 bug 的回歸測試）",
        CSS_S,
        "  --ar-shadow-subtle:   0 1px 3px light-dark(#3A342A0A, #00000026);",
        "  --ar-shadow-subtle:   light-dark(0 1px 3px #3A342A0A, 0 1px 3px #00000026);",
        "⑥g",
    ),
    (
        "形狀 按鈕改成四角都圓（味道消失）",
        CSS_C,
        "  border-radius: var(--ar-shape-btn);\n"
        "  border: 1px solid var(--ar-btn-border);",
        "  border-radius: var(--ar-radius-pill);\n"
        "  border: 1px solid var(--ar-btn-border);",
        "形狀a",
    ),
    (
        "形狀 卡片改成四角都圓",
        CSS_C,
        "  border-radius: var(--ar-shape-card);\n  padding: var(--ar-space-m);",
        "  border-radius: var(--ar-radius-2xl);\n  padding: var(--ar-space-m);",
        "形狀c",
    ),
    (
        "示範頁 刪掉一個 disclosure（數量斷言要抓到）",
        HTML,
        "    ['MPA view transitions',\n"
        "     '原站有（18 組 keyframes 裡 7 組是 vt-*），"
        "但那是 view-transitioned 分類的題目（已 2/2 滿額）。'],\n",
        "",
        "④f",
    ),
    (
        "🔴 示範頁偷偷用 JS 設 disabled（本份的紅線）",
        HTML,
        "  /* 表單示範：阻止真的送出（示範頁用，不屬於 bundle 的機制） */",
        "  document.querySelectorAll('button').forEach(b => { b.disabled = false; });\n"
        "  /* 表單示範 */",
        "①k",
    ),
]


def main() -> int:
    only = None
    if "--only" in sys.argv:
        only = int(sys.argv[sys.argv.index("--only") + 1])

    bak = Path(tempfile.mkdtemp(prefix="ar-neg-"))
    for f in FILES:
        shutil.copy2(f, bak / f.name)

    def restore() -> None:
        for f in FILES:
            shutil.copy2(bak / f.name, f)

    ok = 0
    bad_cases: list[str] = []
    try:
        print("=== 基準（未植入）===")
        p, t, badlist = run_claims()
        print(f"  {p}/{t}  失敗：{','.join(badlist) or '-'}")
        if not (p == t == BASELINE_TOTAL):
            print("  ❌ 基準就不是全綠 —— 後面的植入測試無意義")
            return 1
        print("  ✅ 基準全綠\n")

        for i, (label, path_, old, new, expect) in enumerate(INJECTIONS, 1):
            if only and i != only:
                continue
            restore()
            src = path_.read_text(encoding="utf-8")
            n = src.count(old)
            print(f"=== [{i}] {label} ===")
            if n != 1:
                print(f"  ⚠ 跳過：原字串出現 {n} 次（需剛好 1 次才能確定植入生效）")
                bad_cases.append(f"[{i}] 植入字串不唯一（{n} 次）")
                print()
                continue
            path_.write_text(src.replace(old, new, 1), encoding="utf-8")

            p2, t2, bad2 = run_claims()
            print(f"  {p2}/{t2}  掉的條目：{','.join(bad2) or '-'}")
            if p2 == t2 == BASELINE_TOTAL:
                print("  ❌ 完全沒掉分 —— 驗證器對這個植入零鑑別力")
                bad_cases.append(f"[{i}] 沒掉分：{label}")
            elif any(b.startswith(expect) for b in bad2):
                print(f"  ✅ 抓到，且掉的是預期的那條（{expect}）")
                ok += 1
            else:
                print(f"  🔸 掉分了但不是預期的 {expect} —— 斷言可能在量錯目標")
                bad_cases.append(f"[{i}] 掉錯條目（預期 {expect}，實際 {','.join(bad2)}）")
            print()

        restore()
        print("=== 還原後 ===")
        p3, t3, bad3 = run_claims()
        print(f"  {p3}/{t3}  失敗：{','.join(bad3) or '-'}")
        if p3 == t3 == BASELINE_TOTAL:
            print("  ✅ 還原後回到全綠")
            ok += 1
        else:
            print("  ❌ 還原後沒回到全綠 —— 還原不完整")
            bad_cases.append("還原後沒回到全綠")
    finally:
        restore()
        shutil.rmtree(bak, ignore_errors=True)

    print("\n" + "─" * 56)
    print(f"通過 {ok} / 失敗 {len(bad_cases)}")
    for b in bad_cases:
        print(f"  ❌ {b}")
    return 0 if not bad_cases else 1


if __name__ == "__main__":
    raise SystemExit(main())
