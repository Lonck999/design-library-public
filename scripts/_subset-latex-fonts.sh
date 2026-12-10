#!/bin/bash
# 把 Libertinus 上游原版 subset 成拉丁範圍，🔴 但明確保留 OpenType layout features。
#
# 🔴 為什麼不直接用 latex.vercel.app 自己的 woff2：
#    實測（scripts/_lx-font-features.py）原站的 Libertinus-*.woff2
#    只剩 cpsp/kern/mark/mkmk —— **smcp 被 subset 拿掉了**，
#    而原站 CSS 第 557 行寫著 .author { font-variant-caps: small-caps }。
#    照用的話瀏覽器會用「縮小的大寫字母」合成假小型大寫，
#    筆畫粗細與字腔跟真的 smcp 不同，而且**完全不報錯**。
#    這與 gwern 那次（Google Fonts 拿掉 onum/smcp）是同一個坑的第二次。
#
#    上游 Libertinus 7.051 OTF 實測：smcp/c2sc/onum/tnum/lnum/pnum/
#    liga/dlig/kern/frac 全在（2559-2793 glyphs）。
set -e
PY=~/.hermes/hermes-agent/venv/bin/pyftsubset
SRC=/tmp/lxfonts/Libertinus-7.051/static/OTF
OUT=~/AIAgent/design-library/bundles/latex-manuscript/assets/fonts

# 🔴 這些 feature 一定要留，否則 bundle 的前提垮掉
FEATS='smcp,c2sc,onum,lnum,tnum,pnum,liga,dlig,hlig,kern,frac,case,sups,subs,zero,salt,locl,ccmp,mark,mkmk,ss01,ss02,cpsp,calt'
# 拉丁 + 標點 + 數學符號（LaTeX 文稿會用到 ×÷±≤≥∑∫√∞ 與希臘字母）
UNI='U+0000-00FF,U+0100-017F,U+0180-024F,U+02B0-02FF,U+0300-036F,U+0370-03FF,U+1E00-1EFF,U+2000-206F,U+2070-209F,U+20A0-20BF,U+2100-214F,U+2150-218F,U+2190-21FF,U+2200-22FF,U+25A0-25FF,U+2660-266F,U+FB00-FB4F,U+FEFF,U+FFFD'

sub() {
  in="$1"; out="$2"
  mkdir -p "$(dirname "$out")"
  "$PY" "$in" \
    --output-file="$out" \
    --flavor=woff2 \
    --unicodes="$UNI" \
    --layout-features="$FEATS" \
    --name-IDs='*' \
    --drop-tables+=DSIG \
    --no-hinting \
    --desubroutinize
  printf '  %-46s %8s bytes\n' "$(basename "$out")" "$(wc -c < "$out" | tr -d ' ')"
}

rm -rf "$OUT"
echo "=== Libertinus Serif（正文：Regular / Italic / Semibold / SemiboldItalic）"
sub "$SRC/LibertinusSerif-Regular.otf"        "$OUT/LibertinusSerif/LibertinusSerif-Regular.woff2"
sub "$SRC/LibertinusSerif-Italic.otf"         "$OUT/LibertinusSerif/LibertinusSerif-Italic.woff2"
sub "$SRC/LibertinusSerif-Semibold.otf"       "$OUT/LibertinusSerif/LibertinusSerif-Semibold.woff2"
sub "$SRC/LibertinusSerif-SemiboldItalic.otf" "$OUT/LibertinusSerif/LibertinusSerif-SemiboldItalic.woff2"

echo "=== Libertinus Mono（碼區）"
sub "$SRC/LibertinusMono-Regular.otf" "$OUT/LibertinusMono/LibertinusMono-Regular.woff2"

echo "=== 授權"
cp /tmp/lxfonts/Libertinus-7.051/OFL.txt "$OUT/LibertinusSerif/OFL.txt" 2>/dev/null || \
  find /tmp/lxfonts/Libertinus-7.051 -maxdepth 2 -iname 'OFL*' -o -maxdepth 2 -iname 'LICENSE*' | head -1 | xargs -I{} cp {} "$OUT/LibertinusSerif/OFL.txt"
cp "$OUT/LibertinusSerif/OFL.txt" "$OUT/LibertinusMono/OFL.txt"

echo; echo "=== 總計 ==="; du -sh "$OUT"
