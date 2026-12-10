"""量任意字型檔的 GSUB/GPOS feature。用法：script.py <glob> [<glob>...]"""
import sys, glob, os
from fontTools.ttLib import TTFont

pats = sys.argv[1:] or ['/tmp/lxfonts/*.woff2']
for pat in pats:
    for p in sorted(glob.glob(pat)):
        try:
            f = TTFont(p, lazy=True)
            feats = set()
            for tag in ('GSUB', 'GPOS'):
                if tag in f:
                    t = f[tag].table  # type: ignore[attr-defined]
                    if t and t.FeatureList:
                        for fr in t.FeatureList.FeatureRecord:
                            feats.add(fr.FeatureTag)
            n = f['maxp'].numGlyphs  # type: ignore[attr-defined]
            key = ['smcp', 'c2sc', 'onum', 'tnum', 'lnum', 'pnum', 'liga', 'dlig', 'kern', 'frac']
            print(f"{os.path.basename(p):38s} glyphs={n:5d}  " +
                  ' '.join(f"{k}{'✓' if k in feats else '✗'}" for k in key))
            print(f"    all: {' '.join(sorted(feats))}")
        except Exception as e:
            print(p, 'ERR', e)
