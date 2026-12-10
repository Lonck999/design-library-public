#!/usr/bin/env python3
"""2026-10-23 body-double：從字型檔**算出**替身的四個描述子，並判斷**哪幾個可以不寫**。

承 understudy 的 _us-metrics-2026-10-22.py（同一套公式），本份多一步：

  原站 astro.build 三個替身各寫不同數量的描述子：
    inter-fallback     → Arial        四個全寫
    obviously-fallback → Verdana      只寫 size-adjust ＋ line-gap
    md-io-fallback     → Courier New  只寫 line-gap（等寬對等寬，字寬本來就一樣）
  ⇒ 本份的規則（從原站寫法歸納，不是原站文件寫的）：**只寫「系統字跟正式字型不一樣」的那幾項**。

  所以本支除了算四個數字，還印「省略判斷」：
    size-adjust 與 100% 差 < 0.5 個百分點 ⇒ 可省（平均字寬已經相同 —— 等寬對等寬的典型情況）
    三個 override 與「系統字自己的值」差 < 0.5 個百分點 ⇒ 可省（寫了等於沒寫）
  🔴 比的是「系統字自己的度量」，不是 0：
     override 沒寫時，瀏覽器用的是系統字自己的 hhea（macOS／Chrome），
     所以「可不可以省」要比 正式值 vs 系統字值。
  ⚠ 這個判斷只對 macOS 的系統字檔成立（Windows 的 Arial 度量可能不同）——
     省略＝把「別台機器的系統字也長這樣」當成前提。README 有寫這個代價。

公式（同 understudy）：
  size-adjust      = 正式字型平均字寬 ÷ 系統字平均字寬（英文字頻加權含空格）
  ascent-override  = 正式 hhea.ascent  / upm / size-adjust
  descent-override = |正式 hhea.descent| / upm / size-adjust
  line-gap-override= 正式 hhea.lineGap / upm / size-adjust
  系統字不覆寫時的等效值 = 系統字 hhea.x / upm

可變字型先用 instancer 釘在要用的 wdth／wght（**同一個檔、不同寬度 = 不同一組數字**）。

用法：~/.hermes/hermes-agent/venv/bin/python scripts/_bd-metrics-2026-10-23.py [--json]
"""
import json, sys
from fontTools.ttLib import TTFont
from fontTools.varLib import instancer

B = "bundles/body-double/assets/fonts"
SUP = "/System/Library/Fonts/Supplemental"

# 英文字母頻率（%，Wikipedia「Letter frequency」英文欄；空格 ~18%）
FREQ = {
 'e':12.7,'t':9.06,'a':8.17,'o':7.51,'i':6.97,'n':6.75,'s':6.33,'h':6.09,'r':5.99,'d':4.25,
 'l':4.03,'c':2.78,'u':2.76,'m':2.41,'w':2.36,'f':2.23,'g':2.02,'y':1.97,'p':1.93,'b':1.29,
 'v':0.98,'k':0.77,'j':0.15,'x':0.15,'q':0.10,'z':0.07,' ':18.0,
}
TOL = 0.5  # 百分點

def load(path, loc=None):
    f = TTFont(path)
    if loc and 'fvar' in f:
        f = instancer.instantiateVariableFont(f, loc)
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

# 🔴 Mona Sans 有 opsz 軸（0–100），而 font-optical-sizing 預設 auto ＝ Chrome 把 opsz 設成 CSS px 字級。
#    第一版釘 opsz 0（軸預設值）：內文平均字寬 0.4647，但瀏覽器在 16px 實際用 opsz 16 ＝ 0.4551（差 2.1%）。
#    ⇒ 釘在「這組替身實際會被用到的字級」：內文 16（body 1rem）、展示字 36（h2 .heading-2 2.25rem，
#       h1 30～48、h2 24～36 的中段）。展示字 opsz 24→48 平均字寬只變 0.4%，所以一組就夠。
MONA_TEXT = {"opsz": 16, "ital": 0}
MONA_DISPLAY = {"opsz": 36, "ital": 0}
PAIRS = [
    # (替身 family, 字重, 正式字型檔, 可變軸, 系統字檔, local() 名稱)
    ("Body Double Display Fallback", 700, f"{B}/MonaSans/MonaSans-VF.woff2", {"wdth": 125, "wght": 700, **MONA_DISPLAY},
     f"{SUP}/Verdana Bold.ttf", ["Verdana Bold", "Verdana-Bold"]),
    ("Body Double Sans Fallback", 400, f"{B}/MonaSans/MonaSans-VF.woff2", {"wdth": 100, "wght": 400, **MONA_TEXT},
     f"{SUP}/Arial.ttf", ["Arial", "ArialMT"]),
    ("Body Double Sans Fallback", 600, f"{B}/MonaSans/MonaSans-VF.woff2", {"wdth": 100, "wght": 600, **MONA_TEXT},
     f"{SUP}/Arial Bold.ttf", ["Arial Bold", "Arial-BoldMT"]),
    ("Body Double Mono Fallback", 400, f"{B}/IBMPlexMono/IBMPlexMono-Regular.woff2", None,
     f"{SUP}/Courier New.ttf", ["Courier New", "CourierNewPSMT"]),
]

out = []
for fam, wt, real, loc, sysf, local in PAIRS:
    r = load(real, loc); s = load(sysf)
    ar, as_ = avg_width(r), avg_width(s)
    size = ar / as_
    asc, desc, gap = metrics(r)
    sasc, sdesc, sgap = metrics(s)
    val = dict(size=size * 100, ascent=asc / size * 100, descent=desc / size * 100, lineGap=gap / size * 100)
    sysv = dict(size=100.0, ascent=sasc * 100, descent=sdesc * 100, lineGap=sgap * 100)
    keep = {k: abs(val[k] - sysv[k]) >= TOL for k in val}
    out.append(dict(family=fam, weight=wt, local=local, axes=loc,
                    values={k: round(v, 2) for k, v in val.items()},
                    systemDefault={k: round(v, 2) for k, v in sysv.items()},
                    keep=keep, realAvg=round(ar, 4), sysAvg=round(as_, 4)))

if "--json" in sys.argv:
    print(json.dumps(out, ensure_ascii=False, indent=1))
else:
    NAME = dict(size="size-adjust", ascent="ascent-override", descent="descent-override", lineGap="line-gap-override")
    for o in out:
        src = ", ".join(f'local("{n}")' for n in o['local'])
        body = "; ".join(f'{NAME[k]}: {o["values"][k]}%' for k in NAME if o['keep'][k])
        dropped = [f'{NAME[k]}（算出 {o["values"][k]}% ≈ 系統字 {o["systemDefault"][k]}%）' for k in NAME if not o['keep'][k]]
        print(f'@font-face {{ font-family: "{o["family"]}"; font-weight: {o["weight"]}; src: {src};\n  {body}; }}')
        print(f'   /* 平均字寬 real {o["realAvg"]} ÷ sys {o["sysAvg"]}；軸 {o["axes"]}；省略：{"、".join(dropped) or "無"} */')
