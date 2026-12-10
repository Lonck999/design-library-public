#!/usr/bin/env python3
"""verify.mjs 全庫回歸統計。

🔴 為什麼要先驗 schema（AGENTS.md / memory 的教訓）：
臨時寫的統計腳本若讀到不存在的鍵，.get() 回空 list → 永遠回報「失敗 0」，
而 0 正是我期待的數字，所以永遠不會起疑。
啟動先確認輸出格式對得上，抓不到預期標頭就 sys.exit。
"""
import re, subprocess, sys, os

ROOT = '~/AIAgent/design-library'
slugs = sorted(
    d for d in os.listdir(os.path.join(ROOT, 'systems'))
    if os.path.isfile(os.path.join(ROOT, 'systems', d, 'DESIGN.md'))
)
if not slugs:
    sys.exit('FATAL: 找不到任何有 DESIGN.md 的 slug —— 路徑或結構變了')

print(f'共 {len(slugs)} 份要驗\n')

ok, bad, errored = [], [], []
saw_expected_header = False

for s in slugs:
    r = subprocess.run(['node', 'scripts/verify.mjs', s],
                       cwd=ROOT, capture_output=True, text=True, timeout=600)
    out = r.stdout + r.stderr
    if '色彩基準' in out or '驗證失敗' in out:
        saw_expected_header = True
    if '✓ 無問題' in out:
        ok.append(s)
        print(f'  ✓ {s}')
    elif '需要修正' in out or '驗證失敗' in out:
        fails = re.findall(r'✗ (.+)', out)
        bad.append((s, fails))
        print(f'  ✗ {s}  ({len(fails)} 項)')
        for f in fails[:4]:
            print(f'        {f.strip()}')
    else:
        errored.append((s, out.strip()[-200:]))
        print(f'  ? {s}  無法判讀')

if not saw_expected_header:
    sys.exit('FATAL: 所有輸出都不含預期標頭「色彩基準」/「驗證失敗」——'
             '格式變了，本次統計不可信')

print(f'\n通過 {len(ok)} / 需修正 {len(bad)} / 無法判讀 {len(errored)}')
if bad:
    print('\n需修正清單：')
    for s, f in bad:
        print(f'  {s}: {"; ".join(x.strip() for x in f)}')
