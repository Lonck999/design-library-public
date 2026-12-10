#!/usr/bin/env python3
"""
_bg_rule_eval.py — 離線評估「頁面底色」判準

資料來源：/tmp/bg-persist.json（由 scripts/_bg-persist-probe.mjs 產生，
十站 × 7 個捲動位置的滿版層統計）。

為什麼要這支：前五版每換一個判準就重跑一次瀏覽器（十站約 8 分鐘），
而且 tail 會截掉前面幾站。把量測存檔之後，判準可以在幾毫秒內反覆評估。

🔴 期望值全部來自「已查證的事實」，不是我認為好看的顏色：
  - 有現成 capture 且經人工確認正確的 → 用它
  - aeon/innocent-drinks/neobrutalism → 用 _bg-diag.mjs 實測到、
    且與 DESIGN.md 一致的值
"""
import json

D = json.load(open('/tmp/bg-persist.json'))

# 期望值與其依據（依據要寫出來，否則就是我自己訂的答案）
EXPECT = {
    'aeon':            ('#FFFFFF', '_bg-diag 實測 div.bg-white，7/7 全程存在'),
    'innocent-drinks': ('#FFFDF1', '_bg-diag 實測 cmp-container；DESIGN.md 亦記此值'),
    'neobrutalism':    ('#DCEBFE', 'DESIGN.md colors.background'),
    'codedex':         ('#020617', '現有 capture from body，且註解明載 hero 是 #157DD0'),
    'longreads':       ('#FFFFFF', '現有 capture from body'),
    'kinfolk':         ('#FFFFFF', '現有 capture from main.l-Main'),
    'css-glass':       ('GRADIENT', '現有 capture：整片漸層在 div.gradient-bg-wiretap'),
    'terminal-shop':   ('#000000', '現有 capture from div.font-mono'),
    'snes-devlog':     ('#16102B', '原始檔 sources/variant-B-snes.html 的 --bg'),
    'monocle':         ('#FFFFFF', '現有 capture from body'),
}


def top_persistent(v, min_share, max_depth):
    """持續性達門檻、且深度夠淺的最外層。"""
    n = v['steps']
    cands = [L for L in v['layers']
             if L['n'] / n >= min_share and L['depth'] <= max_depth]
    if not cands:
        return None
    # 同持續性時取較淺的；持續性優先
    cands.sort(key=lambda L: (-L['n'], L['depth']))
    return cands[0]


def rule(v, min_share, max_depth):
    """
    ① 持續存在且深度夠淺的滿版層（實色或漸層）
    ② body / html 不透明底
    ③ 出現次數最多的實色層（最後手段）
    """
    L = top_persistent(v, min_share, max_depth)
    if L:
        return ('GRADIENT' if L['kind'] == 'gradient' else L['color']), f"①持續層 {L['n']}/{v['steps']} d={L['depth']}"
    if v['bodyOpaque']:
        return v['bodyOpaque'], '②body 不透明底'
    if v['htmlOpaque']:
        return v['htmlOpaque'], '②html 不透明底'
    solids = [L for L in v['layers'] if L['kind'] == 'solid']
    if solids:
        solids.sort(key=lambda L: (-L['n'], L['depth']))
        return solids[0]['color'], f"③眾數 {solids[0]['n']}/{v['steps']}"
    return None, '無候選'


print('掃描參數空間（持續性門檻 × 深度上限），找全對的組合：\n')
best = []
for share in (0.5, 0.6, 0.7, 0.8, 0.9, 1.0):
    for maxd in (4, 5, 6, 8, 10, 99):
        ok = 0
        for slug, v in D.items():
            got, _ = rule(v, share, maxd)
            if got == EXPECT[slug][0]:
                ok += 1
        best.append((ok, share, maxd))

best.sort(key=lambda x: (-x[0], x[1], x[2]))
for ok, share, maxd in best[:8]:
    print(f'  {ok}/10 對   持續性>={share:.0%}  深度<={maxd}')

ok, share, maxd = best[0]
print(f'\n最佳組合：持續性 >= {share:.0%}、深度 <= {maxd}  →  {ok}/10\n')
print(f"{'站':17} {'期望':10} {'產出':10} {'':2} 判準")
for slug, v in D.items():
    got, why = rule(v, share, maxd)
    exp = EXPECT[slug][0]
    print(f"{slug:17} {exp:10} {str(got):10} {'✓' if got == exp else '✗'}  {why}")
    if got != exp:
        print(f"{'':19}↳ 期望依據：{EXPECT[slug][1]}")
        for L in v['layers'][:4]:
            what = L['color'] if L['kind'] == 'solid' else 'gradient'
            print(f"{'':21}{L['n']}/{v['steps']} d={L['depth']:<3} {L['id'][:28]:30} {what}")
