def lum(h):
    h = h.lstrip('#')
    c = [int(h[i:i+2], 16)/255 for i in (0, 2, 4)]
    c = [x/12.92 if x <= 0.03928 else ((x+0.055)/1.055)**2.4 for x in c]
    return 0.2126*c[0] + 0.7152*c[1] + 0.0722*c[2]

def cr(a, b):
    la, lb = lum(a), lum(b)
    hi, lo = max(la, lb), min(la, lb)
    return (hi+0.05)/(lo+0.05)

pairs = [
    ('內文 #0F141A on 白', '#0F141A', '#FFFFFF'),
    ('次要 #424650 on 白', '#424650', '#FFFFFF'),
    ('連結 #006CE0 on 白', '#006CE0', '#FFFFFF'),
    ('白字 on 主色 #006CE0', '#FFFFFF', '#006CE0'),
    ('錯誤 #DB0000 on 白', '#DB0000', '#FFFFFF'),
    ('成功 #00802F on 白', '#00802F', '#FFFFFF'),
    ('警告 #855900 on 白', '#855900', '#FFFFFF'),
    ('warning-600 #F2B100 on 白 (反例)', '#F2B100', '#FFFFFF'),
    ('內文 on 頁面底 #F6F6F9', '#0F141A', '#F6F6F9'),
    ('內文 on 列hover #F3F3F7', '#0F141A', '#F3F3F7'),
    ('內文 on 選取列 #F0FBFF', '#0F141A', '#F0FBFF'),
    ('連結 on 選取列 #F0FBFF', '#006CE0', '#F0FBFF'),
    ('禁用 #B4B4BB on 白', '#B4B4BB', '#FFFFFF'),
    ('hover連結 #002B66 on 白', '#002B66', '#FFFFFF'),
]
for name, f, b in pairs:
    v = cr(f, b)
    tag = 'AAA' if v >= 7 else ('AA' if v >= 4.5 else ('AA-large' if v >= 3 else 'FAIL'))
    print(f'{v:6.2f}  {tag:9s}  {name}')
