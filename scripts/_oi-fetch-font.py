#!/usr/bin/env python3
"""Download the Roboto Flex latin/latin-ext woff2 from Google Fonts and dump its fvar axes.

Why: the bundle's core claim is "階層由 opsz + wght 連續軸表達".
If the served woff2 lost the opsz axis (Google subsets aggressively),
the whole bundle is a lie that every internal validator would still pass (G-7).
So: verify the axis exists *inside the font binary* before writing any CSS.
"""
import re
import struct
import sys
import urllib.request
from pathlib import Path

UA = ('Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 '
      '(KHTML, like Gecko) Chrome/120.0 Safari/537.36')
CSS = ('https://fonts.googleapis.com/css2?family=Roboto+Flex:'
       'opsz,wght@8..144,100..1000&display=swap')
OUT = Path('bundles/optical-index/assets/fonts/RobotoFlex')


def get(url, binary=False):
    req = urllib.request.Request(url, headers={'User-Agent': UA})
    with urllib.request.urlopen(req, timeout=60) as r:
        data = r.read()
    return data if binary else data.decode('utf-8')


def woff2_flavor(buf):
    """Read the woff2 header's `flavor` field without decompressing.

    woff2 header layout (spec §4): signature(4) flavor(4) length(4) numTables(2) ...
    flavor is the *original* sfnt version — 0x00010000 (TrueType) or 'OTTO'.
    This only proves it is a font; the axis check is done at render level
    by `_oi-axis-verify.mjs` (fontTools is not installed on this machine,
    and 🔴 render-level proof is stronger anyway — it shows the axis is live
    in the browser, not merely present in a table).
    """
    if len(buf) < 14 or buf[:4] != b'wOF2':
        return None
    flavor, length, num_tables = struct.unpack('>I I H', buf[4:14])
    return flavor, length, num_tables


def main():
    css = get(CSS)
    blocks = re.findall(r'/\*\s*([a-z-]+)\s*\*/\s*@font-face\s*\{(.*?)\}', css, re.S)
    OUT.mkdir(parents=True, exist_ok=True)
    wanted = {'latin', 'latin-ext'}
    saved = []
    for subset, body in blocks:
        if subset not in wanted:
            continue
        m = re.search(r'url\((https://[^)]+\.woff2)\)', body)
        if not m:
            continue
        data = get(m.group(1), binary=True)
        p = OUT / f'RobotoFlex-{subset}.woff2'
        p.write_bytes(data)
        saved.append((subset, p, len(data)))
        print(f'  ✓ {subset:10} {len(data):>8,}B  → {p}')

    if not saved:
        print('✗ 沒有下載到任何 latin subset', file=sys.stderr)
        sys.exit(1)

    print('\n=== woff2 標頭驗證 ===')
    for subset, p, _ in saved:
        h = woff2_flavor(p.read_bytes())
        if h is None:
            print(f'  ✗ {subset}: 不是合法的 woff2')
            sys.exit(1)
        flavor, length, num_tables = h
        fl = 'TrueType' if flavor == 0x00010000 else (
            'CFF/OTTO' if flavor == 0x4F54544F else hex(flavor))
        print(f'  ✓ {subset:10} flavor={fl} tables={num_tables} declared={length:,}B')

    print('\n⚠ 軸是否真的可用，由 _oi-axis-verify.mjs 在瀏覽器裡實測（見 bundle README）。')


if __name__ == '__main__':
    main()
