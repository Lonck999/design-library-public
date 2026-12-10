#!/usr/bin/env python3
"""_sl-build-2026-11-12.py — 產生 spring-ladder 的 tokens/spring.css 與 examples/ui-kit.html 的曲線階梯區。

🔴 曲線停點與時長**逐字**從 captures/airbnb/styles.css 的 :root 讀（--motion-springs-<名>-easing／-duration），
   不在這裡另寫數字。名稱照原站（snappy/fast/standard/slow/gentle × 無/small/medium/large，外加 fast-bounce／slow-bounce／medium-bounce 三條舊名）。
   原站矩陣有洞（standard／slow／gentle 沒有 medium）—— 照原樣留洞，不補。
彈簧參數（ω0、ζ）由 _matrix-fit-2026-11-12.py 同一個模型擬合，只印在註解裡。
用法：python3 scripts/_sl-build-2026-11-12.py   （寫 bundles/spring-ladder/tokens/spring.css 並把曲線格塞進 ui-kit.html 的標記區）
"""
import math, re, sys, pathlib
ROOT = pathlib.Path(__file__).resolve().parent.parent
css = (ROOT / 'captures/airbnb/styles.css').read_text()
ease = dict(re.findall(r'--motion-(springs-[a-z0-9-]+)-easing\s*:\s*(linear\([^;}]+\))', css))
dur = dict(re.findall(r'--motion-(springs-[a-z0-9-]+)-duration\s*:\s*([0-9.]+ms)', css))
SPEEDS = ['snappy', 'fast', 'standard', 'slow', 'gentle']
LEVELS = [('', '無回彈'), ('small-bounce', 'small'), ('medium-bounce', 'medium'), ('large-bounce', 'large')]
LEGACY = ['fast-bounce', 'medium-bounce', 'slow-bounce']

def key(speed, lvl): return f'springs-{speed}' + (f'-{lvl}' if lvl else '')

def x(t, w, z):
    if z >= 1: return 1 - (1 + w * t) * math.exp(-w * t)
    wd = w * math.sqrt(1 - z * z)
    return 1 - math.exp(-z * w * t) * (math.cos(wd * t) + (z * w / wd) * math.sin(wd * t))

def vals(lin): return [float(s.split()[0]) for s in lin[7:-1].split(',')]

def fit(name):
    v = vals(ease[name]); D = float(dur[name][:-2]) / 1000; n = len(v)
    pts = [(i / (n - 1) * D, y) for i, y in enumerate(v)]
    e = lambda w, z: max(abs(x(t, w, z) - y) for t, y in pts)
    best = min(((e(w / 4, z / 100), w / 4, z / 100) for w in range(4, 160) for z in range(40, 101)))
    _, w, z = best
    for _ in range(3):
        cand = [(e(w + dw / 100, min(1, z + dz / 1000)), w + dw / 100, min(1, z + dz / 1000)) for dw in range(-25, 26) for dz in range(-10, 11)]
        best = min(cand + [best]); _, w, z = best
    return best

names = [key(s, l) for s in SPEEDS for l, _ in LEVELS if key(s, l) in ease] + [f'springs-{n}' for n in LEGACY]
missing = [key(s, l) for s in SPEEDS for l, _ in LEVELS if key(s, l) not in ease]
rows = []
for n in names:
    err, w, z = fit(n)
    rows.append((n, len(vals(ease[n])), dur[n], max(vals(ease[n])), w, z, err))

short = lambda n: n.replace('springs-', '')
head = ['/* ══════════════════════════════════════════════════════════════',
        '   Spring Ladder — 彈簧曲線階梯（本份識別度）',
        '   拆解自 airbnb.com 首頁，擷取 2026-11-12。風格分類 spring-eased 第 2 份。',
        '',
        '   > 速度與回彈各是一根軸；曲線和時長都是從同一組彈簧參數「算出來」的一對 token。',
        '',
        '   🔴 每一條 linear() 與每一個時長都是**逐字從原站 :root 抄的**',
        '      （captures/airbnb/styles.css 的 --motion-springs-<名>-easing／-duration），',
        '      由 scripts/_sl-build-2026-11-12.py 產生 —— 不要手改這份，改了 ① 會紅。',
        '   🔴 時長不是人挑的整數：355.263…ms、762.280…ms —— 是彈簧收尾到靜止的時間，跟曲線一起被算出來。',
        '      同一個 ζ 下 時長 × ω0 幾乎是常數（無回彈 7.3–8.0、medium 7.1–7.6），也就是「時長隨剛度縮放、形狀不變」。',
        '   ⚠ 原站矩陣有洞：standard／slow／gentle 沒有 medium-bounce。照原樣留洞，本份**不補**（補了就是我算的、不是原站的）。',
        '   ⚠ 原站另有三條舊名 fast-bounce／medium-bounce／slow-bounce（ζ≈0.70），一併收；',
        '      fast-medium-bounce 與 slow-bounce 停點相同到 1e-13、時長差 2 倍（381 vs 762ms）＝同一個形狀換剛度。',
        '',
        '   擬合（ζ<1：x(t) = 1 − e^(−ζω0t)[cos ωd t + (ζω0/ωd) sin ωd t]，停點均分於 [0, 時長]）：',
        f"   {'token':22s} {'停點':>4s} {'時長':>20s} {'峰值':>7s} {'ω0':>6s} {'ζ':>5s} {'誤差':>6s}"]
for n, k, d, p, w, z, e in rows:
    head.append(f'   {short(n):22s} {k:4d} {d:>20s} {p:7.4f} {w:6.2f} {z:5.3f} {e:6.4f}')
head.append(f'   最大擬合誤差 {max(r[6] for r in rows):.4f}（{len(rows)} 條）　矩陣的洞：{", ".join(short(m) for m in missing)}')
head.append('   ══════════════════════════════════════════════════════════════ */')
body = [':root {']
for n, *_ in rows:
    body.append(f'  --sl-dur-{short(n)}: {dur[n]};')
    body.append(f'  --sl-ease-{short(n)}: {ease[n]};')
body.append('')
body.append('  /* 原站自己的 cubic-bezier：只當 linear() 不支援時的退路（--motion-standard-curve-animation-timing-function，逐字）*/')
body.append('  --sl-ease-fallback: cubic-bezier(0.2,0,0,1);')
body.append('}')
body.append('')
body.append('/* 🔴 本份加的（原站沒寫）：不支援 linear() 的瀏覽器（Chrome < 113、Safari < 17.2）整條 transition 宣告會被丟掉。')
body.append('   退回原站的 standard cubic-bezier —— 回彈會消失，但至少有過渡。 */')
body.append('@supports not (transition-timing-function: linear(0, 1)) {')
body.append('  :root {')
for n, *_ in rows:
    body.append(f'    --sl-ease-{short(n)}: var(--sl-ease-fallback);')
body.append('  }')
body.append('}')
out = ROOT / 'bundles/spring-ladder/tokens/spring.css'
out.write_text('\n'.join(head + body) + '\n')
print(f'wrote {out.relative_to(ROOT)}  {len(rows)} 條  最大誤差 {max(r[6] for r in rows):.4f}  洞 {missing}')

# ── 例頁曲線階梯：5 速度 × 4 回彈，洞畫成虛框 ──
def plot(n):
    v = vals(ease[n]); k = len(v); lo, hi = -0.02, 1.32
    X = lambda i: 8 + i / (k - 1) * 104
    Y = lambda y: 70 - (y - lo) / (hi - lo) * 62
    pts = ' '.join(f'{X(i):.1f},{Y(y):.1f}' for i, y in enumerate(v))
    one = Y(1)
    pk = max(v)
    peak = f'<text x="112" y="76" text-anchor="end" class="kit-plot__peak">{pk:.4f}</text>' if pk > 1.0001 else ''
    return (f'<svg class="kit-plot" viewBox="0 0 120 80" role="img" aria-label="{short(n)} 曲線，峰值 {pk:.4f}">'
            f'<line x1="8" x2="112" y1="{one:.1f}" y2="{one:.1f}" class="kit-plot__one"/>'
            f'<polyline points="{pts}" class="kit-plot__line"/>{peak}</svg>')
cells = ['<div class="kit-ladder" role="table" aria-label="速度 × 回彈">',
         '<div role="row" class="kit-ladder__row kit-ladder__row--head"><span role="columnheader"></span>' +
         ''.join(f'<span role="columnheader">{lab}</span>' for _, lab in LEVELS) + '</div>']
for s in SPEEDS:
    r = [f'<div role="row" class="kit-ladder__row"><span role="rowheader" class="kit-ladder__speed">{s}</span>']
    for l, _ in LEVELS:
        n = key(s, l)
        if n in ease:
            r.append(f'<figure role="cell" class="kit-cell" data-token="{short(n)}">{plot(n)}<figcaption><b>{short(n)}</b><span>{float(dur[n][:-2]):.0f}ms</span></figcaption></figure>')
        else:
            r.append(f'<figure role="cell" class="kit-cell kit-cell--hole" data-token="{short(n)}"><figcaption><b>{short(n)}</b><span>原站沒有</span></figcaption></figure>')
    r.append('</div>')
    cells.append(''.join(r))
cells.append('</div>')
kit = ROOT / 'bundles/spring-ladder/examples/ui-kit.html'
if kit.exists():
    t = kit.read_text()
    new = re.sub(r'<!-- LADDER:BEGIN -->.*?<!-- LADDER:END -->', '<!-- LADDER:BEGIN -->\n' + '\n'.join(cells) + '\n<!-- LADDER:END -->', t, flags=re.S)
    if new == t and '<!-- LADDER:BEGIN -->' not in t: sys.exit('ui-kit.html 沒有 LADDER 標記區')
    kit.write_text(new); print('filled ladder in', kit.relative_to(ROOT))
