#!/usr/bin/env python3
"""臨時診斷（_tmp- 前綴）：boundary.css 真的「必須最後載入」嗎？

🔴 植入 bug③（把 boundary.css 的 @import 移到最前面）之後，
   _gh-claims 仍然 24/24 全綠。
   「植入全綠有三種解釋，不可預設是『斷言不夠』」：
     ① 情境走不到那行
     ② 斷言無鑑別力
     ③ **那個主張本來就冗餘**
   ⇒ 先查 ③：boundary 與基線有沒有在同一選擇器上寫同一屬性。
     沒有的話，「必須最後載入」就是我沒查證就寫進檔頭的理由。
"""
import re
from pathlib import Path

B = Path(__file__).resolve().parent.parent / "bundles" / "gutter-hold"


def decls(f):
    s = re.sub(r"/\*[\s\S]*?\*/", " ", Path(f).read_text())
    out = {}
    for m in re.finditer(r"([^{}]+)\{([^{}]*)\}", s):
        sel = re.sub(r"\s+", " ", m.group(1)).strip()
        if sel.startswith("@"):
            continue
        props = {p.split(":")[0].strip() for p in m.group(2).split(";") if ":" in p}
        out.setdefault(sel, set()).update(props)
    return out


bd = decls(B / "tokens/boundary.css")
co = decls(B / "components/components.css")
la = decls(B / "components/layout.css")
print(f"boundary 的選擇器數：{len(bd)}")
print(f"components：{len(co)}　layout：{len(la)}")
clash = False
for sel, props in bd.items():
    for other, name in ((co, "components"), (la, "layout")):
        if sel in other:
            inter = props & other[sel]
            if inter:
                clash = True
                print(f"🔴 衝突 {sel!r}：boundary 與 {name} 都寫了 {sorted(inter)}")
print("\n結論：" + ("有真實衝突 ⇒ 載入順序真的重要"
                  if clash else
                  "✅ 零衝突 ⇒ 『必須最後載入』在當前內容下是**冗餘的主張**"))
