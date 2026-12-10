#!/usr/bin/env python3
"""2026-10-22 understudy：從字型檔**算出**替身的四個 override（不是挑數字，G-156）

做法（與 lemonde／next/font／Capsize 同一個公式）：
  size-adjust      = 正式字型的平均字寬 ÷ 系統字的平均字寬
                     （平均字寬以「法文字頻」加權 —— 原站是法文報紙）
  ascent-override  = 正式字型 hhea.ascent  / upm / size-adjust
  descent-override = |正式字型 hhea.descent| / upm / size-adjust
  line-gap-override= 正式字型 hhea.lineGap / upm / size-adjust
  🔴 除以 size-adjust：override 的百分比是相對「縮放後的」替身字身，
     不除的話 size-adjust 一改，行盒高就跟著漂。

可變字型先用 instancer 釘在要用的字重（每個字重一組數字 —— 這正是原站 42 條的原因）。

用法：~/.hermes/hermes-agent/venv/bin/python scripts/_us-metrics-2026-10-22.py [--json]
"""
import json, sys
from fontTools.ttLib import TTFont
from fontTools.varLib import instancer

B = "bundles/understudy/assets/fonts"
SUP = "/System/Library/Fonts/Supplemental"

# 法文字母頻率（%，來源：Wikipedia「Letter frequency」法文欄；空格以英法通用的 ~18% 計）
FREQ = {
 'e':14.7,'s':7.95,'a':7.64,'i':7.53,'t':7.24,'n':7.10,'r':6.69,'u':6.31,'l':5.46,'o':5.80,
 'd':3.67,'c':3.26,'p':3.02,'m':2.97,'é':1.90,'v':1.84,'q':1.36,'f':1.07,'b':0.90,'g':0.87,
 'h':0.74,'j':0.61,'à':0.49,'x':0.43,'y':0.13,'è':0.27,'ê':0.22,'z':0.33,'ç':0.09,'k':0.05,
 'w':0.11,' ':18.0,
}

def load(path, wght=None):
    f = TTFont(path)
    if wght is not None and 'fvar' in f:
        f = instancer.instantiateVariableFont(f, {"wght": wght})
    return f

def avg_width(f):
    upm = f['head'].unitsPerEm
    cmap = f.getBestCmap(); hm = f['hmtx']
    tot = 0.0; wsum = 0.0
    for ch, w in FREQ.items():
        g = cmap.get(ord(ch))
        if g is None:
            continue
        tot += hm[g][0] / upm * w; wsum += w
    return tot / wsum

def metrics(f):
    upm = f['head'].unitsPerEm; h = f['hhea']
    return h.ascent / upm, abs(h.descent) / upm, h.lineGap / upm

PAIRS = [
    # (替身 family, 字重, 正式字型檔, wght 軸, 系統字檔, local() 名稱)
    ("Understudy Serif Fallback", 400, f"{B}/LibertinusSerif/LibertinusSerif-Regular.woff2", None, f"{SUP}/Georgia.ttf", ['Georgia']),
    ("Understudy Serif Fallback", 600, f"{B}/LibertinusSerif/LibertinusSerif-Semibold.woff2", None, f"{SUP}/Georgia Bold.ttf", ['Georgia Bold', 'Georgia-Bold']),
    ("Understudy Sans Fallback", 400, f"{B}/SourceSans3/SourceSans3Var-Upright.woff2", 400, f"{SUP}/Arial.ttf", ['Arial', 'ArialMT']),
    ("Understudy Sans Fallback", 600, f"{B}/SourceSans3/SourceSans3Var-Upright.woff2", 600, f"{SUP}/Arial Bold.ttf", ['Arial Bold', 'Arial-BoldMT']),
]

out = []
for fam, wt, real, axis, sysf, local in PAIRS:
    r = load(real, axis); s = load(sysf)
    ar, as_ = avg_width(r), avg_width(s)
    size = ar / as_
    asc, desc, gap = metrics(r)
    row = dict(family=fam, weight=wt, local=local,
               sizeAdjust=round(size * 100, 2),
               ascent=round(asc / size * 100, 2), descent=round(desc / size * 100, 2), lineGap=round(gap / size * 100, 2),
               realAvg=round(ar, 4), sysAvg=round(as_, 4), realHhea=[round(asc, 4), round(desc, 4), round(gap, 4)])
    out.append(row)

if "--json" in sys.argv:
    print(json.dumps(out, ensure_ascii=False, indent=1))
else:
    for o in out:
        src = ", ".join(f'local("{n}")' for n in o['local'])
        print(f'@font-face {{ font-family: "{o["family"]}"; font-weight: {o["weight"]}; src: {src};\n'
              f'  size-adjust: {o["sizeAdjust"]}%; ascent-override: {o["ascent"]}%; descent-override: {o["descent"]}%; line-gap-override: {o["lineGap"]}%; }}'
              f'   /* 平均字寬 real {o["realAvg"]} ÷ sys {o["sysAvg"]}；hhea {o["realHhea"]} */')
