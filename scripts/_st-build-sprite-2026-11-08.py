#!/usr/bin/env python3
"""_st-build-sprite-2026-11-08.py — 從 captures/ionicons/page.html 抽出要用的 <symbol>（逐字），
產生 bundles/sprite-tint/components/components.bundle.js 與 examples/ui-kit.html 的 sprite。

Ionicons 是 MIT（Copyright (c) 2015-present Ionic），授權全文放 assets/IONICONS-LICENSE.txt。
只收 NAMES × {filled, -outline, -sharp}；不改任何 path。
"""
import json, re, pathlib, sys

ROOT = pathlib.Path(__file__).resolve().parent.parent
html = (ROOT / 'captures/ionicons/page.html').read_text()
full = {sid: whole for whole, sid in re.findall(r'(<symbol id="([^"]+)"[^>]*>.*?</symbol>)', html, re.S)}

NAMES = ['heart', 'search', 'airplane', 'alarm', 'bookmark', 'camera', 'chatbubble', 'cloud-download',
         'flash', 'home', 'leaf', 'mail', 'moon', 'sunny', 'settings', 'star', 'trash', 'rocket',
         'pizza', 'color-palette', 'sparkles', 'copy', 'download', 'close', 'checkmark', 'arrow-forward', 'warning']
VARIANTS = ['', '-outline', '-sharp']
out, missing = {}, []
for n in NAMES:
    for v in VARIANTS:
        k = n + v
        if k not in full:
            missing.append(k); continue
        out[k] = full[k]
if missing:
    print('缺 symbol：', missing); sys.exit(1)

# 前提驗證：symbol 內的繪製元素不可帶顏色屬性（帶了就不是 CSS 決定的）
bad = [k for k, b in out.items() if re.search(r'\s(fill|stroke)="(?!none)[^"]+"', b)]
vb = sorted({m for b in out.values() for m in re.findall(r'viewBox="([^"]+)"', b)})
print(f'symbols {len(out)}；帶顏色屬性 {len(bad)} {bad[:5]}；viewBox {vb}')
if bad: sys.exit(2)

# 🔴 退路：原站的 .ionicon 三條規則只在外部樣式表 ⇒ 樣式表載不到時 outline 圖示的 path 預設 fill:black、
#    整顆被灌成實心塊（_st-claims ⑨ 實測）。本份把同樣三條放進 sprite 自己的 <style>，跟著 sprite 走。
#    用 :where() 把權重降到 0 —— 否則它（在 body 裡、排在 <link> 後面）會贏過 tokens/icon.css 的旋鈕。
FALLBACK = ('<style>:where(.ionicon){fill:currentColor;stroke:currentColor}'
            ':where(.ionicon-fill-none){fill:none}:where(.ionicon-stroke-width){stroke-width:32px}</style>')
sprite = ('<svg class="st-sprite" data-ionicons="8.0.13" style="display:none" aria-hidden="true">'
          + FALLBACK + ''.join(out.values()) + '</svg>')


tpl = (ROOT / 'scripts/_st-bundle-template-2026-11-08.js').read_text()
js = tpl.replace('"__SPRITE__"', json.dumps(sprite, ensure_ascii=False))
(ROOT / 'bundles/sprite-tint/components/components.bundle.js').write_text(js)
print('components.bundle.js', len(js), 'bytes；sprite', len(sprite), 'bytes')
