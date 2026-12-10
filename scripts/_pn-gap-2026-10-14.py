#!/usr/bin/env python3
# 一次性：找 form-stateful 第 2 份的真空缺。
# 🔴 剝 CSS 註解再數（G-20：grep 不懂註解，會把解釋文字數成宣告），
#    排除 unset/initial/revert/inherit 等展開值，並把 pico-native 自己扣掉。
import re, pathlib, collections

ROOT = pathlib.Path('~/AIAgent/design-library')
PROPS = [
    'accent-color', '::file-selector-button', 'field-sizing',
    ':user-invalid', ':user-valid', ':has(', ':indeterminate',
    ':placeholder-shown', ':autofill', '::placeholder',
    '-webkit-calendar-picker-indicator', '::marker', 'appearance:',
    ':read-only', ':out-of-range', ':in-range', ':required', ':optional',
    ':checked', ':disabled', ':focus-visible', ':focus-within',
]
EXPANDED = re.compile(r':\s*(unset|initial|revert|revert-layer|inherit)\b')

def strip_comments(t):
    return re.sub(r'/\*.*?\*/', '', t, flags=re.S)

def count(text, needle):
    text = strip_comments(text)
    n = 0
    for line in text.splitlines():
        if needle not in line:
            continue
        if needle.endswith(':') and EXPANDED.search(line):
            continue
        n += line.count(needle)
    return n

def tally(globs, skip=()):
    agg = collections.Counter()
    per = collections.defaultdict(collections.Counter)
    for pat in globs:
        for f in ROOT.glob(pat):
            if any(s in str(f) for s in skip):
                continue
            try:
                t = f.read_text(errors='ignore')
            except Exception:
                continue
            for p in PROPS:
                c = count(t, p)
                if c:
                    agg[p] += c
                    per[p][f.parts[len(ROOT.parts)+1]] += c
    return agg, per

print('=' * 72)
print('bundle 側（扣掉 pico-native）vs capture 側')
print('=' * 72)
b_agg, b_per = tally(['bundles/**/*.css'], skip=('pico-native',))
c_agg, _ = tally(['captures/**/styles.css'])
print(f'{"屬性":38} {"bundle":>8} {"capture":>8}   主要在哪些 bundle')
for p in PROPS:
    who = ', '.join(f'{k}({v})' for k, v in b_per[p].most_common(3))
    print(f'{p:38} {b_agg[p]:>8} {c_agg[p]:>8}   {who}')

print()
print('=' * 72)
print('pico-native 原站（captures/pico-native/styles.css）')
print('=' * 72)
pico = (ROOT / 'captures/pico-native/styles.css').read_text(errors='ignore')
for p in PROPS:
    c = count(pico, p)
    if c:
        print(f'  {p:38} {c:>5}')

print()
print('=' * 72)
print('verdant-form（form-stateful 第 1 份）用了什麼 —— 要避開的重疊')
print('=' * 72)
vf = ''.join(f.read_text(errors='ignore') for f in (ROOT / 'bundles/verdant-form').rglob('*.css'))
for p in PROPS:
    c = count(vf, p)
    print(f'  {p:38} {c:>5}' + ('   ← 第 1 份已有' if c else '   ← 空缺'))
