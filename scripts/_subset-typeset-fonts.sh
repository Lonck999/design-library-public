#!/bin/bash
# 把上游原版字型 subset 成拉丁範圍，🔴 但明確保留 OpenType layout features。
#
# 為什麼不用 Google Fonts 的 subset：實測（scripts/verify-otf-features.py）
# Google 的 subset **把 onum / smcp / ss01-03 整個拿掉了**，
# 而那正是這份 bundle 的核心前提 —— 照用的話 CSS 寫了也不會有任何視覺變化，
# 且完全不報錯（靜默失效）。
set -e
PY=~/.hermes/hermes-agent/venv/bin/pyftsubset
SRC=/tmp/fontsrc
OUT=~/AIAgent/design-library/bundles/typeset-flow/assets/fonts

# 🔴 這些 feature 一定要留，否則 bundle 的前提垮掉
FEATS='onum,lnum,tnum,pnum,smcp,c2sc,ss01,ss02,ss03,liga,dlig,kern,frac,case,ordn,sups,subs,zero,salt,locl,ccmp,mark,mkmk,numr,dnom,titl,hlig'
# 拉丁 + 常用標點 + 數學符號（涵蓋排版示範需要的全形引號、破折號、箭頭）
UNI='U+0000-00FF,U+0100-017F,U+0180-024F,U+0259,U+02B0-02FF,U+0300-036F,U+0370-03FF,U+1E00-1EFF,U+2000-206F,U+2070-209F,U+20A0-20BF,U+2100-214F,U+2150-218F,U+2190-21FF,U+2200-22FF,U+2500-257F,U+25A0-25FF,U+2600-26FF,U+FB00-FB4F,U+FEFF,U+FFFD'

sub() {
  in="$1"; out="$2"; flav="${3:-woff2}"
  mkdir -p "$(dirname "$out")"
  "$PY" "$in" \
    --output-file="$out" \
    --flavor="$flav" \
    --unicodes="$UNI" \
    --layout-features="$FEATS" \
    --name-IDs='*' \
    --drop-tables+=DSIG \
    --no-hinting \
    --desubroutinize
  printf '  %-52s %8s bytes\n' "$(basename "$out")" "$(wc -c < "$out" | tr -d ' ')"
}

rm -rf "$OUT"
echo "=== Source Serif 4（可變：wght 200-900 + opsz 8-60）"
sub "$SRC/ss4/source-serif-4.005_WOFF2/VAR/SourceSerif4Variable-Roman.otf.woff2"  "$OUT/SourceSerif4/SourceSerif4Var-Roman.woff2"
sub "$SRC/ss4/source-serif-4.005_WOFF2/VAR/SourceSerif4Variable-Italic.otf.woff2" "$OUT/SourceSerif4/SourceSerif4Var-Italic.woff2"

echo "=== Source Sans 3（可變：wght 200-900）"
sub "$SRC/ss3/WOFF2/VF/SourceSans3VF-Upright.otf.woff2" "$OUT/SourceSans3/SourceSans3Var-Upright.woff2"
sub "$SRC/ss3/WOFF2/VF/SourceSans3VF-Italic.otf.woff2"  "$OUT/SourceSans3/SourceSans3Var-Italic.woff2"

echo "=== IBM Plex Mono（靜態：Regular / SemiBold / Italic）"
P="$SRC/plex/ibm-plex-mono/fonts/complete/woff2"
sub "$P/IBMPlexMono-Regular.woff2"  "$OUT/IBMPlexMono/IBMPlexMono-Regular.woff2"
sub "$P/IBMPlexMono-SemiBold.woff2" "$OUT/IBMPlexMono/IBMPlexMono-SemiBold.woff2"
sub "$P/IBMPlexMono-Italic.woff2"   "$OUT/IBMPlexMono/IBMPlexMono-Italic.woff2"

echo; echo "=== 總計 ==="; du -sh "$OUT"
