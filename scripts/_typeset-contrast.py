"""實算 WCAG 2.x 對比，驗證 colors.css 註解裡的每一個數字。

🔴 G-7：報告裡的數字必須是量到的，不是推論的。
"""
def srgb_lin(c):
    c /= 255
    return c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4

def lum(hexs):
    h = hexs.lstrip('#')
    if len(h) == 3:
        h = ''.join(ch * 2 for ch in h)
    r, g, b = (int(h[i:i+2], 16) for i in (0, 2, 4))
    return 0.2126 * srgb_lin(r) + 0.7152 * srgb_lin(g) + 0.0722 * srgb_lin(b)

def ratio(fg, bg):
    a, b = lum(fg), lum(bg)
    hi, lo = max(a, b), min(a, b)
    return (hi + 0.05) / (lo + 0.05)

PAPER = '#FFFFFF'
rows = [
    ('body text',    '#000000', PAPER, '原樣保留'),
    ('link',         '#333333', PAPER, '原樣保留'),
    ('link:visited', '#666666', PAPER, '原樣保留'),
    ('link:hover 原站', '#888888', PAPER, '不合格 → 校正'),
    ('link:hover 校正', '#595959', PAPER, '本 bundle'),
    ('alert on paper', '#BF1722', PAPER, '原樣保留'),
    ('on-alert',     '#FFFFFF', '#BF1722', '原樣保留'),
    ('code ink',     '#1F1C1B', '#F8F8F8', '原樣保留'),
    ('sidenote ink', '#333333', PAPER, '原樣保留'),
    ('ink on tinted', '#000000', '#F8F8F8', '引文區'),
    ('ink on tinted2', '#000000', '#E6E6E6', '引文第二層'),
    ('selection',    '#FFFFFF', '#333333', '原樣保留'),
]
print(f'{"角色":<20} {"前景":<9} {"背景":<9} {"對比":>6}  AA   備註')
bad = []
for name, fg, bg, note in rows:
    r = ratio(fg, bg)
    ok = '✓' if r >= 4.5 else '✗'
    if r < 4.5:
        bad.append((name, round(r, 2)))
    print(f'{name:<20} {fg:<9} {bg:<9} {r:>6.2f}  {ok}    {note}')

print()
if bad:
    print('未達 AA 4.5:1 的項目（必須在 colors.css 說明理由）:')
    for n, r in bad:
        print(f'   {n}: {r}')
else:
    print('全部達 WCAG AA 4.5:1')
