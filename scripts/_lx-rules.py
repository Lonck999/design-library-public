import re
s = open('/tmp/cand2109b/latexcss.css', encoding='utf-8').read()
# 只取 style.css 部分（prism.css 在後面）
cut = s.find('/* PrismJS')
if cut < 0:
    cut = s.find('code[class*=')
src = s[:cut] if cut > 0 else s
print("style.css 字元數:", len(src))

KEYS = ['sidenote', 'theorem', 'definition', 'proof', 'abstract', 'author',
        'text-indent', 'indent-pars', 'hyphens', 'justify', '80ch',
        'small-caps', 'counter', 'footnotes', 'float', 'lemma', 'equation',
        'figure', 'blockquote', 'table', 'kbd', 'mark', 'title']

# 把 CSS 切成 rule 區塊
blocks = re.findall(r'(?:@media[^{]*\{(?:[^{}]|\{[^{}]*\})*\}|[^{}]+\{[^{}]*\})', src)
print("rule 數:", len(blocks))
for k in KEYS:
    hits = [b.strip() for b in blocks if k in b]
    print(f"\n########## {k}  ({len(hits)})")
    for b in hits[:8]:
        print('  ', re.sub(r'\s+', ' ', b)[:420])
