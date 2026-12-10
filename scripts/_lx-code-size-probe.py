"""查原站 code 的 12.92px 是從哪個 parent 算出來的（85% of ?）。

🔴 不要猜：12.92 / 0.85 = 15.2px，但 15.2 從哪來要查，不能推測。
"""
import json, re

c = json.load(open('~/AIAgent/design-library/captures/latex-css/computed.json'))
t = c['typography']['elements']
for k, v in t.items():
    print(f"{k:12s} {v.get('fontSize'):>10s}  lh={v.get('lineHeight')}")

print("\n--- styles.css 裡所有 font-size 百分比／相對值 ---")
s = open('~/AIAgent/design-library/captures/latex-css/styles.css',
         encoding='utf-8').read()
for m in re.finditer(r'([^{}]{0,90})\{([^{}]*font-size:[^;{}]*)[;}]', s):
    sel = re.sub(r'\s+', ' ', m.group(1)).strip()[-80:]
    decl = re.sub(r'\s+', ' ', m.group(2)).strip()
    fs = re.search(r'font-size:\s*([^;]+)', decl)
    if fs:
        print(f"  {fs.group(1).strip():<14s} <- {sel}")
