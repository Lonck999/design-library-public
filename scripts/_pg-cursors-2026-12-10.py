#!/usr/bin/env python3
"""_pg-cursors-2026-12-10.py — pixel-glove（cursor-drawn 1/2）的游標組：產生 PNG、2x、熱點表與 tokens/cursor.css

為什麼要產生而不是手寫：
  - 原站 NES.css 只畫了兩張（手套＝預設、手指＝可點），其他角色掉回系統游標
    （文字框＝系統 I 字、disabled 鈕＝系統 not-allowed）⇒ 同一頁兩套畫風（_nc-orig-2026-12-10.mjs 實測）
  - 本份把「文字」「不可用」兩個角色也畫成同一套像素：16×16 邏輯格、每格 2px、黑輪廓白填色（＝原站兩張的畫法）
  - 熱點不手打：每張圖用「尖端規則」從像素算出來（見 TIP），寫進 hotspots.json，tokens 讀同一份數字
  - 2x 圖＝1x 最近鄰放大兩倍（逐點相同，像素風不能內插）；image-set() 給 2x，熱點座標以 1x 的 32px 為準

原站兩張圖逐位元組抄自 nes.min.css（MIT，github.com/nostalgic-css/NES.css）：
  html { cursor: url(手套), auto }               —— 沒寫熱點 ⇒ 0 0（透明像素）
  a,button { cursor: url(手指) 14 0, pointer }

輸出（bundles/pixel-glove/）：
  assets/cursors/{glove,hand,beam,stop}.png、*@2x.png、hotspots.json
  tokens/cursor.css（🔴 生成檔：改游標改這支，不要手改 css）
"""
import base64, json, re, struct, zlib, pathlib, hashlib

ROOT = pathlib.Path(__file__).resolve().parent.parent
B = ROOT / 'bundles' / 'pixel-glove'
CAP = ROOT / 'captures' / 'nes-cursor' / 'styles.css'

def png_decode(d):
    o = 8; idat = b''
    while o < len(d):
        l = struct.unpack('>I', d[o:o+4])[0]; t = d[o+4:o+8]
        if t == b'IHDR': w, h = struct.unpack('>II', d[o+8:o+16]); bd, ct = d[o+16], d[o+17]
        if t == b'IDAT': idat += d[o+8:o+8+l]
        o += 12 + l
    assert bd == 8 and ct == 6, f'只處理 8-bit RGBA（得到 bd={bd} ct={ct}）'
    raw = zlib.decompress(idat); bpp = 4; st = w * bpp; out = bytearray(h * st); p = 0
    for y in range(h):
        ft = raw[p]; p += 1
        for x in range(st):
            a = out[y*st+x-bpp] if x >= bpp else 0; b = out[(y-1)*st+x] if y else 0
            c = out[(y-1)*st+x-bpp] if x >= bpp and y else 0; v = raw[p]; p += 1
            if ft == 1: v += a
            elif ft == 2: v += b
            elif ft == 3: v += (a + b) >> 1
            elif ft == 4:
                pa, pb, pc = abs(b-c), abs(a-c), abs(a+b-2*c); v += a if pa <= pb and pa <= pc else (b if pb <= pc else c)
            out[y*st+x] = v & 255
    return w, h, [[tuple(out[y*st+x*4:y*st+x*4+4]) for x in range(w)] for y in range(h)]

def png_encode(px):
    h, w = len(px), len(px[0])
    raw = b''.join(b'\x00' + bytes(v for p in row for v in p) for row in px)
    ch = lambda t, d: struct.pack('>I', len(d)) + t + d + struct.pack('>I', zlib.crc32(t + d) & 0xffffffff)
    return b'\x89PNG\r\n\x1a\n' + ch(b'IHDR', struct.pack('>IIBBBBB', w, h, 8, 6, 0, 0, 0)) + ch(b'IDAT', zlib.compress(raw, 9)) + ch(b'IEND', b'')

BLACK, WHITE, CLEAR = (0, 0, 0, 255), (255, 255, 255, 255), (0, 0, 0, 0)

def draw(fill_cells):
    """16×16 邏輯格：fill_cells＝白填色格；輪廓＝填色 8 鄰域外擴一格（黑）；每格放大成 2×2 ⇒ 32×32"""
    g = [[CLEAR] * 16 for _ in range(16)]
    fill = set(fill_cells)
    for (x, y) in fill:
        for dx in (-1, 0, 1):
            for dy in (-1, 0, 1):
                nx, ny = x + dx, y + dy
                if 0 <= nx < 16 and 0 <= ny < 16 and (nx, ny) not in fill: g[ny][nx] = BLACK
    for (x, y) in fill: g[y][x] = WHITE
    return [[g[y // 2][x // 2] for x in range(32)] for y in range(32)]

def upscale(px, k=2):
    return [[px[y // k][x // k] for x in range(len(px[0]) * k)] for y in range(len(px) * k)]

# ── 原站兩張：從 capture 的 styles.css 抄 base64 ──
css = CAP.read_text()
def grab(selector):
    # capture 的 styles.css 是原站壓縮檔原文：`}html{cursor:url(data:…)` —— 沒引號、選擇器前是 } 或行首
    m = re.search(r'(?:^|[}\n])\s*' + re.escape(selector) + r'\s*\{[^}]*?cursor:\s*url\("?data:image/png;base64,([A-Za-z0-9+/=]+)"?\)', css)
    assert m, f'capture 找不到 {selector} 的游標'
    return base64.b64decode(m.group(1))
glove_bytes, hand_bytes = grab('html'), grab('a,button')

# ── 本份新畫兩張（16×16 邏輯格）──
# I 字：上下各一條橫襯線（中間斷開，像系統 I 字），中間一條直桿
beam = [(x, 2) for x in (5, 6, 8, 9)] + [(7, y) for y in range(3, 13)] + [(x, 13) for x in (5, 6, 8, 9)]
# 禁止：第一版「白環＋白斜線、外擴黑輪廓」⇒ 環內四塊全被輪廓填黑、斜線跟環糊在一起（12-10 看圖第二意見：看不出是禁止牌）
#   改成「黑圓幣上的白禁止記號」：半徑 ≤ 7.4 格整塊黑，白環 5.0～6.4、白斜線（左上→右下，dx−dy∈{0,1} 寬 2 格）只畫在環內
def draw_coin():
    g = [[CLEAR] * 16 for _ in range(16)]
    for y in range(16):
        for x in range(16):
            dx, dy = x - 7.5, y - 7.5; r = (dx * dx + dy * dy) ** .5
            if r <= 7.4: g[y][x] = BLACK
            if 5.0 <= r <= 6.4 or (0 <= dx - dy <= 1 and r < 5.2): g[y][x] = WHITE
    return [[g[y // 2][x // 2] for x in range(32)] for y in range(32)]
beam_px, stop_px = draw(beam), draw_coin()

def opaque(px): return [(x, y) for y in range(len(px)) for x in range(len(px[0])) if px[y][x][3] == 255]

# ── 尖端規則（熱點從像素算，不手打）──
def tip_topleft(px):   # 手套：x+y 最小的不透明點，同分取 y 小的
    return min(opaque(px), key=lambda p: (p[0] + p[1], p[1]))
def tip_top(px):       # 手指：最上面那一列不透明點的中間（取右邊那個 ⇒ 原站 14 落在 12～15 的中間偏右）
    ys = min(y for _, y in opaque(px)); xs = sorted(x for x, y in opaque(px) if y == ys)
    return (xs[len(xs) // 2], ys)
def tip_center(px):    # I 字／禁止：不透明點外框的中心（取整）
    o = opaque(px); xs = [x for x, _ in o]; ys = [y for _, y in o]
    return ((min(xs) + max(xs) + 1) // 2, (min(ys) + max(ys) + 1) // 2)

sets = {}
for name, raw_or_px, tip, role, kw in [
    ('glove', glove_bytes, tip_topleft, 'default', 'default'),
    ('hand', hand_bytes, tip_top, 'pointer', 'pointer'),
    ('beam', beam_px, tip_center, 'text', 'text'),
    ('stop', stop_px, tip_center, 'not-allowed', 'not-allowed'),
]:
    if isinstance(raw_or_px, bytes):
        w, h, px = png_decode(raw_or_px); one = raw_or_px    # 原站兩張：1x 原封不動
    else:
        px = raw_or_px; one = png_encode(px)
    two = png_encode(upscale(px))
    hx, hy = tip(px)
    assert px[hy][hx][3] == 255, f'{name} 熱點 ({hx},{hy}) 落在透明像素'
    (B / 'assets' / 'cursors' / f'{name}.png').write_bytes(one)
    (B / 'assets' / 'cursors' / f'{name}@2x.png').write_bytes(two)
    sets[name] = dict(role=role, keyword=kw, hotspot=[hx, hy], size=32, md5_1x=hashlib.md5(one).hexdigest(), md5_2x=hashlib.md5(two).hexdigest(),
                      source='nes.min.css（MIT）原封不動' if isinstance(raw_or_px, bytes) else '本份新畫（16×16 邏輯格 ×2）',
                      b64_1x=base64.b64encode(one).decode(), b64_2x=base64.b64encode(two).decode())

(B / 'assets' / 'cursors' / 'hotspots.json').write_text(json.dumps({k: {kk: vv for kk, vv in v.items() if not kk.startswith('b64')} for k, v in sets.items()}, ensure_ascii=False, indent=2) + '\n')

# ── tokens/cursor.css ──
def val(n):
    s = sets[n]; hx, hy = s['hotspot']
    return (f'image-set(url("data:image/png;base64,{s["b64_1x"]}") 1x, url("data:image/png;base64,{s["b64_2x"]}") 2x) {hx} {hy}, {s["keyword"]}')
lines = ['/* ══════════════════════════════════════════════════════════════',
         '   Pixel Glove — 游標組（🔴 生成檔：scripts/_pg-cursors-2026-12-10.py；改游標改那支，不要手改這裡）',
         '   一個角色一個 token；token 是「完整的 cursor 值」：image-set(1x, 2x) ＋ 熱點 ＋ 同角色的系統關鍵字當退回值。',
         '   熱點從像素算（尖端規則見生成器），數字與 assets/cursors/hotspots.json 同源：',
]
for n, s in sets.items():
    lines.append(f'     --pg-cursor-{s["role"]:<12} {n:<6} 熱點 {s["hotspot"][0]:>2} {s["hotspot"][1]:<2}  退回 {s["keyword"]:<12} {s["source"]}')
lines += ['   🔴 全 bundle 只有這個檔寫 `cursor:`（主張 A1）；元件只靠角色選擇器拿到游標，不自己寫。',
          '   🔴 退回關鍵字＝同一個角色（不是一律 auto）：圖載不到或使用者關掉畫的游標時，角色仍然對。',
          '   🔴 [data-cursor="system"]（使用者關掉）與 forced-colors：token 換成純關鍵字 —— 系統的放大／反白游標設定才生效。',
          '   ══════════════════════════════════════════════════════════════ */',
          ':root {']
for n, s in sets.items():
    lines.append(f'  --pg-cursor-{s["role"]}: {val(n)};')
lines.append('  /* 熱點座標（給示範頁的「游標表」畫十字用；不是游標本身）*/')
for n, s in sets.items():
    lines.append(f'  --pg-hot-{n}-x: {s["hotspot"][0]}; --pg-hot-{n}-y: {s["hotspot"][1]};')
lines += ['}',
          '/* 使用者關掉畫的游標（components.bundle.js 寫 data-cursor、記在 localStorage）*/',
          ':root[data-cursor="system"] {',
          '  --pg-cursor-default: default;',
          '  --pg-cursor-pointer: pointer;',
          '  --pg-cursor-text: text;',
          '  --pg-cursor-not-allowed: not-allowed;',
          '}',
          '@media (forced-colors: active) {',
          '  :root {',
          '    --pg-cursor-default: default;',
          '    --pg-cursor-pointer: pointer;',
          '    --pg-cursor-text: text;',
          '    --pg-cursor-not-allowed: not-allowed;',
          '  }',
          '}',
          '',
          '/* ── 角色指派（唯一一處）：越後面越具體，同權重 :where() 靠順序 ── */',
          ':where(html) { cursor: var(--pg-cursor-default); }',
          '/* 讀得到、選得到的字：原站是手套（I 字整個消失）*/',
          ':where(p, li, dd, dt, td, th, h1, h2, h3, h4, h5, h6, blockquote, figcaption, pre, code, kbd, caption, label, legend) { cursor: var(--pg-cursor-text); }',
          '/* 圖片與媒體不是字：清單項目裡的圖（游標表）原本會繼承 li 的 I 字（主張 R1 第一輪紅）*/',
          ':where(img, svg, video, canvas, picture, [role="img"]) { cursor: var(--pg-cursor-default); }',
          '/* 打字的地方：原站是系統 I 字（另一套畫風）*/',
          ':where(input:not([type]), input[type=text], input[type=email], input[type=search], input[type=url], input[type=tel], input[type=password], input[type=number], textarea, [contenteditable=""], [contenteditable="true"]) { cursor: var(--pg-cursor-text); }',
          '/* 可以按的：連結（要有 href）、按鈕、勾選／單選的整個 label、下拉、summary */',
          ':where(a[href], button, [role="button"], [role="tab"], summary, select, label:has(> input[type=radio], > input[type=checkbox]), input[type=radio], input[type=checkbox], input[type=file], input[type=range]) { cursor: var(--pg-cursor-pointer); }',
          ':where(a[href], button, [role="button"], [role="tab"], summary, label:has(> input[type=radio], > input[type=checkbox])) :where(*) { cursor: inherit; }',
          '/* 不能按的：原站只有 .nes-btn.is-disabled 是系統 not-allowed；disabled 的 option／label 仍是手指 */',
          ':where(:disabled, [aria-disabled="true"], label:has(> input:disabled)) { cursor: var(--pg-cursor-not-allowed); }',
          ':where(:disabled, [aria-disabled="true"], label:has(> input:disabled)) :where(*) { cursor: inherit; }',
          '']
(B / 'tokens' / 'cursor.css').write_text('\n'.join(lines))
for n, s in sets.items(): print(f'{n:6} {s["role"]:12} 熱點 {s["hotspot"]}  1x {s["md5_1x"][:8]}  2x {s["md5_2x"][:8]}  {s["source"]}')
# 印出兩張新畫的（G-235 動作 1：自寫的繪圖先印出來看）
for n, px in (('beam', beam_px), ('stop', stop_px)):
    print(n); hx, hy = sets[n]['hotspot']
    for y in range(0, 32, 2): print('  ' + ''.join('X' if (x, y) == (hx - hx % 2, hy - hy % 2) else ('#' if px[y][x] == BLACK else 'o' if px[y][x] == WHITE else '.') for x in range(0, 32, 2)))
