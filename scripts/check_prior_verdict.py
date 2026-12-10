#!/usr/bin/env python3
"""check_prior_verdict.py — 選站前查「這個站以前被判過什麼」

🔴 為什麼需要這支（G-143，2026-10-01 花了一整晚才發現）：
   選站前提驗證（G-14）驗的是「這個站有沒有這個技術」，
   **沒有驗「這個站以前被否決過嗎」**。
   而 anchor-positioning.oddbird.net 在 2026-09-23／09-24 已兩度被否決
   （meta 明寫「不應做成 bundle」），我換了個 slug 重抓，
   四道關卡（capture / quota / 目錄衝突 / 檔名）全部靜默放行。

🔴 判準是**網域**不是 slug —— 同一個站可以有無限多個 slug，
   但只有一個網域。

用法：
    python3 scripts/check_prior_verdict.py <url 或網域>          # exit 3 = 有否決記錄
    python3 scripts/check_prior_verdict.py <url> --json
    python3 scripts/check_prior_verdict.py --audit               # 掃全部 captures 的否決清單
"""
from __future__ import annotations

import json
import re
import sys
from pathlib import Path
from urllib.parse import urlparse

ROOT = Path(__file__).resolve().parent.parent
CAPTURES = ROOT / "captures"

# note 裡出現這些字就代表有既有判定
VERDICT_WORDS = ("否決", "不應做成", "不佔配額", "不列為", "拒收", "rejected")

# 🔴 2026-10-05 加：明確的「已審查並通過」標記。
#    起因：ua-carousel 的 note 裡寫了 G-133/G-143 的判定過程（為了讓下一個人
#    看得到「為什麼這個站可以做」），而那段文字必然提到「否決」兩個字 ——
#    於是這支腳本把一個**我剛剛判定可以做**的站報成「🔴 有否決記錄」。
#
#    ⚠️ 這個誤報的方向特別糟：它會讓未來的人（或未來的我）
#    放棄一個已經驗證過可用的來源，而且理由看起來很權威。
#
#    🔴 判準修正：note 必須能表達「結論」而不只是「有沒有提到否決」。
#    結論標記放在 note 開頭的獨立一行，用方括號包住，例如：
#        [判定：通過]  或  [判定：否決]
#    有結論標記時**一律以它為準**，不再做關鍵字猜測；
#    沒有標記時才退回舊的關鍵字判斷（保持對既有 70 份 note 的相容）。
VERDICT_TAG = re.compile(r"^\s*\[判定：(通過|否決)\]", re.MULTILINE)


def verdict_of(note: str) -> tuple[bool, str]:
    """回傳 (是否否決, 依據)。依據要印出來，否則看的人無法分辨是標記還是猜的。"""
    m = VERDICT_TAG.search(note or "")
    if m:
        return (m.group(1) == "否決", f"明確標記 [判定：{m.group(1)}]")
    hit = [w for w in VERDICT_WORDS if w in (note or "")]
    if hit:
        return (True, f"關鍵字推測（命中 {', '.join(hit)}）—— 建議補上 [判定：…] 標記")
    return (False, "note 裡沒有判定字樣")


def domain_of(s: str) -> str:
    s = s.strip()
    if "://" not in s:
        s = "https://" + s
    host = (urlparse(s).hostname or "").lower()
    return host[4:] if host.startswith("www.") else host


def scan() -> list[dict]:
    rows = []
    for meta in sorted(CAPTURES.glob("*/meta.json")):
        try:
            d = json.loads(meta.read_text(encoding="utf-8"))
        except Exception as e:
            rows.append({"slug": meta.parent.name, "error": str(e)})
            continue
        note = d.get("note") or ""
        rejected, basis = verdict_of(note)
        rows.append({
            "slug": meta.parent.name,
            "url": d.get("sourceUrl") or "",
            "domain": domain_of(d.get("sourceUrl") or ""),
            "style": d.get("style"),
            "note": note,
            "rejected": rejected,
            "verdictBasis": basis,
        })
    return rows


def grep_gap_scripts(dom: str) -> list[str]:
    """否決理由常常寫在一次性的候選評估腳本裡，一起撈出來。"""
    hits = []
    for pat in ("_gap-*.sh", "_gap-*.mjs", "_cand*-*.sh", "_cand*-*.mjs", "_cand*.json"):
        for f in (ROOT / "scripts").glob(pat):
            try:
                if dom in f.read_text(encoding="utf-8", errors="replace"):
                    hits.append(str(f.relative_to(ROOT)))
            except Exception:
                pass
    return sorted(hits)


def main() -> int:
    args = [a for a in sys.argv[1:]]
    as_json = "--json" in args
    args = [a for a in args if not a.startswith("--") or a == "--audit"]

    if "--audit" in args:
        rows = [r for r in scan() if r.get("rejected")]
        print(f"有既有否決判定的 capture：{len(rows)} 個\n")
        for r in rows:
            print(f"  {r['slug']:28s} {r['domain']:42s} style={r['style']}")
            print(f"      {r['note'][:170]}")
        return 0

    if not args:
        print(__doc__)
        return 2

    target = domain_of(args[0])
    if not target:
        print(f"🔴 解析不出網域：{args[0]}", file=sys.stderr)
        return 2

    rows = scan()
    same = [r for r in rows if r.get("domain") == target]
    # 也比對「子網域對上主網域」的情況（oddbird.net vs anchor-positioning.oddbird.net）
    base = ".".join(target.split(".")[-2:])
    kin = [r for r in rows
           if r not in same and r.get("domain", "").endswith("." + base)
           or (r not in same and r.get("domain") == base)]
    scripts = grep_gap_scripts(target)

    rejected = [r for r in same if r.get("rejected")]
    result = {
        "queried": target,
        "exactMatches": same,
        "relatedDomains": kin,
        "candidateScripts": scripts,
        "rejected": bool(rejected),
    }
    if as_json:
        print(json.dumps(result, ensure_ascii=False, indent=2))
    else:
        print(f"查詢網域：{target}\n")
        if not same:
            print("  ✅ captures/ 裡沒有這個網域的既有記錄")
        for r in same:
            mark = "🔴 有否決記錄" if r["rejected"] else "⚠️  抓過（未否決）"
            print(f"  {mark}  slug={r['slug']}  style={r['style']}")
            print(f"      判定依據：{r.get('verdictBasis', '?')}")
            print(f"      {r['note'][:400]}")
            print()
        if kin:
            print(f"  同主網域的其他 capture（{base}）：")
            for r in kin:
                print(f"      {r['slug']:26s} {r['domain']:40s} style={r['style']}"
                      + ("  🔴 已否決" if r["rejected"] else ""))
            print()
        if scripts:
            print("  候選評估腳本裡也提到這個網域（否決理由可能在裡面）：")
            for s in scripts:
                print(f"      {s}")
            print()
        if rejected:
            print("🔴 這個站有既有否決判定 —— 讀完否決理由再決定，不要直接重抓。")
            print("   🔴 換 slug 不會讓否決失效：判準是網域不是 slug（G-143）。")

    return 3 if rejected else 0


if __name__ == "__main__":
    sys.exit(main())
