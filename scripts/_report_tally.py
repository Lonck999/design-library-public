#!/usr/bin/env python3
"""
_report_tally.py — 統計全庫 verify 結果

🔴 為什麼要有這支（2026-09-10）：
我之前每次都臨時寫 python -c 統計，讀的是 `colorChecks` / `typoChecks`
—— **那兩個鍵在 report.json 裡根本不存在**（實際是 `issues` / `scores`
/ `detail`）。`.get()` 回傳空 list，於是永遠數出「失敗 0」。

我用它宣告過多次「全庫通過」。那些數字是假的。

⚠ 這與 G-71 同型：比例可疑時先懷疑量測。
   但更糟的是它從不可疑 —— 「0 個失敗」正是我期待看到的數字。

**硬性做法：統計腳本要先驗證它讀的欄位真的存在。**
本腳本啟動時檢查 schema，欄位對不上就直接報錯而不是回傳 0。
"""
import json
import glob
import os
import sys

EXPECT = {'slug', 'scores', 'issues'}


def load_reports():
    reports = []
    for f in sorted(glob.glob('systems/*/report.json')):
        slug = os.path.basename(os.path.dirname(f))
        with open(f, encoding='utf-8') as fh:
            r = json.load(fh)
        missing = EXPECT - set(r.keys())
        if missing:
            sys.exit(f'✗ {slug}/report.json 缺少欄位 {missing}\n'
                     f'  實際欄位：{sorted(r.keys())}\n'
                     f'  → 統計會靜默數出 0，先修 schema 再跑。')
        reports.append((slug, r))
    if not reports:
        sys.exit('✗ 找不到任何 report.json')
    return reports


def classify(issue: str) -> str:
    if issue.startswith('色彩「'):
        return 'color'
    if issue.startswith('排版「'):
        return 'typo'
    if issue.startswith('原站主色'):
        return 'coverage'
    if '特徵 CSS' in issue:
        return 'signature'
    if '圓角' in issue or '硬邊' in issue:
        return 'radius'
    return 'other'


def main():
    reports = load_reports()
    counts = {}
    by_slug = {}
    na = []

    for slug, r in reports:
        issues = r.get('issues') or []
        if issues:
            by_slug[slug] = issues
        for it in issues:
            k = classify(it)
            counts[k] = counts.get(k, 0) + 1
        if (r.get('scores') or {}).get('色彩基準') == 'n/a':
            na.append(slug)

    total = sum(counts.values())
    print(f'{len(reports)} 站，issues 合計 {total}')
    if counts:
        print()
        label = {'color': '色彩', 'typo': '排版', 'coverage': '主色覆蓋',
                 'signature': '特徵CSS', 'radius': '圓角', 'other': '其他'}
        for k, v in sorted(counts.items(), key=lambda x: -x[1]):
            print(f'  {label.get(k, k):10} {v}')

    if by_slug:
        print(f'\n有問題的站（{len(by_slug)} 份）：')
        for slug, issues in sorted(by_slug.items()):
            print(f'  {slug}')
            for it in issues:
                print(f'    ✗ {it}')

    if na:
        print(f'\n色彩基準 n/a（{len(na)}）：{", ".join(na)}')

    # 基準凍結稽核
    unfrozen = [s for s, r in reports
                if not ((r.get('baseline') or {}).get('frozen'))]
    if unfrozen:
        print(f'\n⚠ baseline 非凍結（{len(unfrozen)}）：{", ".join(unfrozen)}')
    else:
        print('\n✓ 全部 baseline 已凍結')


if __name__ == '__main__':
    main()
