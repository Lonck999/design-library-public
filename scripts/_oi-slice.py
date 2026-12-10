#!/usr/bin/env python3
"""Slice a tall screenshot into viewport-sized tiles so they can be eyeballed."""
import subprocess
import sys
from pathlib import Path

src = Path(sys.argv[1])
outdir = Path(sys.argv[2])
tile_h = int(sys.argv[3]) if len(sys.argv) > 3 else 900
outdir.mkdir(parents=True, exist_ok=True)

# use macOS sips to read dimensions
info = subprocess.run(['sips', '-g', 'pixelHeight', '-g', 'pixelWidth', str(src)],
                      capture_output=True, text=True).stdout
h = w = None
for line in info.splitlines():
    if 'pixelHeight' in line:
        h = int(line.split(':')[1])
    if 'pixelWidth' in line:
        w = int(line.split(':')[1])
print(f'{src.name}: {w}x{h}')

n = (h + tile_h - 1) // tile_h
for i in range(n):
    top = i * tile_h
    ht = min(tile_h, h - top)
    out = outdir / f'{src.stem}-{i:02d}.png'
    subprocess.run(['sips', '-c', str(ht), str(w), '--cropOffset', str(top), '0',
                    str(src), '--out', str(out)],
                   capture_output=True)
    print(f'  {out}')
