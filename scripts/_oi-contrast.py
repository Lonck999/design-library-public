#!/usr/bin/env python3
"""Compute WCAG contrast for the optical-index palette and find compliant darkenings."""


def srgb_to_lin(c):
    c = c / 255
    return c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4


def lum(hexstr):
    h = hexstr.lstrip('#')
    r, g, b = (int(h[i:i + 2], 16) for i in (0, 2, 4))
    return 0.2126 * srgb_to_lin(r) + 0.7152 * srgb_to_lin(g) + 0.0722 * srgb_to_lin(b)


def ratio(a, b):
    la, lb = lum(a), lum(b)
    hi, lo = max(la, lb), min(la, lb)
    return (hi + 0.05) / (lo + 0.05)


WHITE = '#FFFFFF'
print('=== 原站實測值 vs 白底 ===')
for name, c in [('blue 內文 #3397D9', '#3397D9'), ('pink 標題 #FF0066', '#FF0066'),
                ('gray #999999', '#999999'), ('yellow #FFF457', '#FFF457')]:
    print(f'  {name:26} {ratio(c, WHITE):.2f}')

print('\n=== 白字配底色 ===')
for name, c in [('pink 底 #FF0066', '#FF0066'), ('blue 底 #3397D9', '#3397D9')]:
    print(f'  {name:26} {ratio(c, WHITE):.2f}')

print('\n=== 找合規替代（維持色相，只壓明度）===')


def scale(hexstr, f):
    h = hexstr.lstrip('#')
    r, g, b = (int(h[i:i + 2], 16) for i in (0, 2, 4))
    return '#%02X%02X%02X' % (round(r * f), round(g * f), round(b * f))


for base, target, label in [('#3397D9', 4.5, 'blue 內文'),
                            ('#FF0066', 4.5, 'pink 標題'),
                            ('#FF0066', 4.5, 'pink 底(白字)')]:
    f = 1.0
    while f > 0.2:
        cand = scale(base, f)
        r = ratio(cand, WHITE)
        if r >= target:
            print(f'  {label:16} {base} → {cand}  對比 {r:.2f} (f={f:.2f})')
            break
        f -= 0.01

print('\n=== 候選定案值檢查 ===')
for c in ['#1F6FA8', '#1A5F90', '#C4004E', '#B00046', '#CC0052', '#666666']:
    print(f'  {c} on white = {ratio(c, WHITE):.2f} | white on {c} = {ratio(WHITE, c):.2f}')
print('\n=== 黃底上的文字 ===')
for c in ['#FF0066', '#C4004E', '#1A5F90']:
    print(f'  {c} on #FFF457 = {ratio(c, "#FFF457"):.2f}')

# 🔴 深色模式是本 bundle 補的（原站 dualTheme=false），
#    所以每一個值都必須在這裡算過才寫進 colors.css，不可憑感覺。
DARK_BG = '#16161A'
DARK_NOTE = '#3A3512'
print(f'\n=== 深色模式 on {DARK_BG} ===')
for name, c in [('ink 藍', '#7FC4EE'), ('ink-muted 灰', '#A0A0A8'),
                ('ink-display 粉', '#FF6B9D'), ('border-soft', '#35353C')]:
    r = ratio(c, DARK_BG)
    print(f'  {name:16} {c} = {r:.2f} {"✓" if r >= 4.5 else "✗"}')

print('\n=== 深色 note 底 #3A3512 上的文字 ===')
for c in ['#7FC4EE', '#FF6B9D', '#FFFFFF', '#C4004E', '#F7D94A']:
    r = ratio(c, DARK_NOTE)
    print(f'  {c} = {r:.2f} {"✓" if r >= 4.5 else "✗"}')

print('\n=== 深色模式的 surface（配白字）===')
for name, c in [('accent-surface', '#A8003F'), ('track-fill', '#7FC4EE')]:
    r = ratio(WHITE, c)
    print(f'  {name:16} 白字 on {c} = {r:.2f} {"✓" if r >= 4.5 else "✗"}')
    rd = ratio(DARK_BG, c)
    print(f'  {"":16} 深底文字 on {c} = {rd:.2f}')
