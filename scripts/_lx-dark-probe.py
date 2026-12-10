import re, json, sys
s = open('~/AIAgent/design-library/captures/latex-css/styles.css', encoding='utf-8').read()
h = open('~/AIAgent/design-library/captures/latex-css/page.html', encoding='utf-8').read()

print("=== CSS 裡的 dark 線索 ===")
for pat in ['prefers-color-scheme', 'latex-dark', 'data-theme', '\\[dark', '.dark']:
    print(f"  {pat}: {len(re.findall(pat, s))}")

i = s.find('latex-dark')
print("\n=== latex-dark 區塊（前 1800 字）===")
print(s[max(0, i-150):i+1800] if i > 0 else '(CSS 裡沒有)')

print("\n=== HTML 裡的 toggle ===")
for m in re.finditer(r'<button[^>]*>.*?</button>', h, re.S):
    print(' ', m.group(0)[:300])
for m in re.finditer(r'latex-dark[^\s"\']{0,40}', h):
    print('  html:', m.group(0))

print("\n=== prefers-color-scheme 區塊 ===")
j = s.find('prefers-color-scheme')
print(s[max(0, j-100):j+900] if j > 0 else '(無)')
