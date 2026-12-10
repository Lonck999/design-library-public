#!/usr/bin/env python3
"""_default_round_tally.py — 統計 audit-render --all 的結果，重點是新的 'default' 輪。

🔴 這支腳本自己也可能是啞的（讀了不存在的欄位 → 永遠回報 0）。
   所以啟動先驗格式：抓不到預期的區塊標頭就 sys.exit，不要靜靜回 0。
"""
import re
import sys
from collections import defaultdict
from pathlib import Path

path = Path(sys.argv[1] if len(sys.argv) > 1 else "/tmp/audit-all-2.txt")
text = path.read_text(encoding="utf-8")

bundles = re.findall(r"^#{10} (\S+) #{10}$", text, re.M)
if not bundles:
    sys.exit("✗ 找不到任何 '########## <bundle> ##########' 標頭 —— 檔案格式不符，統計不可信")

rounds = re.findall(r"^=== (\S+) \[(\w+)\]", text, re.M)
if not rounds:
    sys.exit("✗ 找不到任何 '=== <page> [<scheme>]' 區塊 —— 統計不可信")

schemes = {s for _, s in rounds}
if "default" not in schemes:
    sys.exit(f"✗ 沒有 'default' 輪（只看到 {sorted(schemes)}）—— 新增的檢查沒有跑到")

# 逐 bundle 逐輪解析
cur_bundle = None
cur_key = None
data = defaultdict(dict)   # bundle -> {(page, scheme): lowContrast}
dirty = []

for line in text.splitlines():
    m = re.match(r"^#{10} (\S+) #{10}$", line)
    if m:
        cur_bundle = m.group(1)
        continue
    m = re.match(r"^=== (\S+) \[(\w+)\]", line.strip())
    if m:
        cur_key = (m.group(1), m.group(2))
        continue
    if cur_key and cur_bundle:
        if "lowContrast:" in line:
            v = line.split("lowContrast:")[1].strip()
            data[cur_bundle][cur_key] = 0 if v == "none" else int(v)
            cur_key = None
        elif "dirty:" in line:
            v = line.split("dirty:")[1].strip()
            if v != "none":
                dirty.append((cur_bundle, cur_key, v))

print(f"掃到 {len(bundles)} 個 bundle、{len(rounds)} 個輪次（含 default {sum(1 for _,s in rounds if s=='default')} 輪）\n")

# 找出「default 輪有問題但 light/dark 輪沒問題」的 —— 這正是新檢查的價值所在
only_default = []
any_issue = []
for b, rs in sorted(data.items()):
    d = sum(v for (p, s), v in rs.items() if s == "default")
    o = sum(v for (p, s), v in rs.items() if s != "default")
    if d or o:
        any_issue.append((b, d, o))
    if d and not o:
        only_default.append((b, d))

if any_issue:
    print("有低對比的 bundle：")
    for b, d, o in any_issue:
        print(f"  {b:26s} default={d:<4} light+dark={o}")
else:
    print("✓ 全庫 lowContrast 皆為 0（含新增的 default 輪）")

print()
if only_default:
    print("🔴 只有 default 輪抓到（原本會被漏掉的）：")
    for b, d in only_default:
        print(f"  {b:26s} {d} 筆")
else:
    print("ⓘ 沒有「只有 default 輪抓到」的案例 —— 其他 bundle 的 :root 預設值都是對的")

if dirty:
    print("\n⚠ dirty（NaN/undefined）：")
    for b, k, v in dirty:
        print(f"  {b} {k} → {v}")
