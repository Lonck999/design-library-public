#!/usr/bin/env python3
"""
_bg_capture_diff.py — 重抓後的底色回歸比對

用法：
    python3 scripts/_bg_capture_diff.py            # 比對所有備份過的站
    python3 scripts/_bg_capture_diff.py aeon ...   # 只看指定站

基準：/tmp/cap-before/<slug>.json（重抓前備份的 computed.json）
現況：captures/<slug>/computed.json

🔴 驗收不是「看數字對不對」，而是三件事一起看：
   ① bgSampling.ran —— 取樣有沒有真的執行
      （沒有 via 時，「這站沒滿版層」與「實作壞了」長得一模一樣，G-61）
   ② via —— 走了哪一條規則路徑（答案對不代表走對路）
   ③ 值本身是否符合已查證的期望
"""
import json
import os
import sys

BEFORE = '/tmp/cap-before'

# 期望值 + 依據。沒有依據的不准寫進來（否則就是我自己訂的答案）
EXPECT = {
    'aeon':            ('rgb(255, 255, 255)', '_bg-diag 實測 div.bg-white 7/7 全程存在'),
    'innocent-drinks': ('rgb(255, 253, 241)', '_bg-diag 實測 cmp-container；DESIGN.md 同值'),
    'neobrutalism':    (None,                 '每 section 換底色，預期帶 ambiguous 標記'),
    'codedex':         ('rgb(2, 6, 23)',      '舊 capture from body；hero #157DD0 必須被排除'),
    'longreads':       ('rgb(255, 255, 255)', '舊 capture from body'),
    'kinfolk':         ('rgb(255, 255, 255)', '舊 capture from main.l-Main'),
    'css-glass':       ('GRADIENT',           '整片漸層在 div.gradient-bg-wiretap'),
    'terminal-shop':   ('rgb(0, 0, 0)',       '舊 capture from div.font-mono'),
    'monocle':         ('rgb(255, 255, 255)', '舊 capture from body'),
    'snes-devlog':     ('rgb(22, 16, 43)',    '原始檔 --bg: #16102b'),
}


def eb_str(eb):
    if not eb:
        return 'null'
    if eb.get('color'):
        return eb['color']
    if eb.get('image'):
        return 'GRADIENT' if 'gradient' in eb['image'] else eb['image'][:30]
    return 'null'


def main():
    only = sys.argv[1:]
    slugs = sorted(s[:-5] for s in os.listdir(BEFORE) if s.endswith('.json'))
    if only:
        slugs = [s for s in slugs if s in only]

    changed, same, problems = [], [], []
    for slug in slugs:
        cur_p = f'captures/{slug}/computed.json'
        if not os.path.exists(cur_p):
            continue
        old = json.load(open(f'{BEFORE}/{slug}.json'))['colors']
        new = json.load(open(cur_p))['colors']
        o_eb, n_eb = old.get('effectiveBackground'), new.get('effectiveBackground')
        samp = new.get('bgSampling') or {}

        # bgSampling 只有新版才有 —— 沒有代表這站沒被重抓，跳過
        if not samp:
            continue

        row = {
            'slug': slug,
            'old': eb_str(o_eb),
            'new': eb_str(n_eb),
            'via': (n_eb or {}).get('via'),
            'ran': samp.get('ran'),
            'layers': samp.get('layerCount'),
            'persist': (n_eb or {}).get('persistence'),
            'ambiguous': (n_eb or {}).get('ambiguous'),
            'from': (n_eb or {}).get('from'),
        }

        if not samp.get('ran'):
            problems.append((row, '取樣未執行'))
        elif row['via'] is None:
            problems.append((row, '未走新規則（無 via）'))

        (changed if row['old'] != row['new'] else same).append(row)

    total = len(changed) + len(same)
    print(f'重抓 {total} 站：值有變 {len(changed)}、值不變 {len(same)}\n')

    print('=== 值有變動 ===')
    for r in changed:
        exp, why = EXPECT.get(r['slug'], (None, ''))
        mark = '–' if exp is None else ('✓' if r['new'] == exp else '✗')
        print(f"  {mark} {r['slug']:17} {r['old'][:20]:22} → {r['new'][:20]:22} "
              f"via={r['via']} {r['persist'] or ''} from={r['from']}")
        if exp and r['new'] != exp:
            print(f"      期望 {exp}（{why}）")
        if r['ambiguous']:
            print(f"      ⚠ ambiguous：前兩名同票，此頁可能沒有單一主導底色")

    print('\n=== 值不變（確認仍走新規則） ===')
    for r in same:
        exp, why = EXPECT.get(r['slug'], (None, ''))
        mark = '–' if exp is None else ('✓' if r['new'] == exp else '✗')
        print(f"  {mark} {r['slug']:17} {r['new'][:20]:22} via={r['via']} "
              f"{r['persist'] or ''} layers={r['layers']}")
        if r['ambiguous']:
            print(f"      ⚠ ambiguous：前兩名同票")

    if problems:
        print(f'\n🔴 有問題的 {len(problems)} 站：')
        for r, why in problems:
            print(f"  {r['slug']:17} {why}  ran={r['ran']} via={r['via']} layers={r['layers']}")
    else:
        print('\n✓ 所有重抓的站都執行了取樣，且都走新規則路徑')

    print('\n=== 對照已查證期望 ===')
    ok = bad = na = 0
    for r in changed + same:
        exp, why = EXPECT.get(r['slug'], (None, None))
        if exp is None:
            na += 1
            print(f"  – {r['slug']:17} {r['new'][:24]:26} （{why or '無期望值'}）"
                  f"{'  ambiguous ✓' if r['ambiguous'] else ''}")
        elif r['new'] == exp:
            ok += 1
        else:
            bad += 1
            print(f"  ✗ {r['slug']:17} 得到 {r['new'][:24]:26} 期望 {exp}")
    print(f'\n  符合 {ok}、不符 {bad}、無期望值 {na}')


if __name__ == '__main__':
    main()
