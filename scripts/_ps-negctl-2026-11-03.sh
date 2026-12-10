#!/usr/bin/env bash
# _ps-negctl-2026-11-03.sh — part-seam 負向控制
# 每個植入：複製 bundle 到 /tmp → 用 python 精確替換一處（先確認命中 count==1）→ 跑 _ps-claims →
#           必須紅，且**紅的是預期那一條**（G-147）。最後跑一次未植入的基準必須全綠。
# 用法：bash scripts/_ps-negctl-2026-11-03.sh
set -u
cd "$(dirname "$0")/.." || exit 1
SRC=bundles/part-seam
PASS=0; FAIL=0

plant() {   # name file old new expect
  local name="$1" file="$2" old="$3" new="$4" expect="$5"
  local d; d=$(mktemp -d /tmp/_tmp-psneg-XXXX)
  cp -R "$SRC/." "$d/"
  if ! python3 - "$d/$file" "$old" "$new" <<'PY'
import sys
p, old, new = sys.argv[1], sys.argv[2], sys.argv[3]
s = open(p).read()
n = s.count(old)
if n != 1:
    print(f"   植入點命中 {n} 次（必須 1）"); sys.exit(1)
open(p, 'w').write(s.replace(old, new))
PY
  then echo "✗ $name：植入沒生效"; FAIL=$((FAIL+1)); rm -rf "$d"; return; fi
  local out; out=$(BUNDLE_DIR="$d" node scripts/_ps-claims-2026-11-03.mjs 2>&1)
  local red; red=$(printf '%s\n' "$out" | grep -E '^[0-9]+/[0-9]+' | sed -n 's/.*紅：//p')
  if printf '%s' " $red " | grep -q " $expect "; then
    echo "✓ $name → 紅在 [$red]（預期含 ${expect}）"; PASS=$((PASS+1))
  else
    echo "✗ $name → 紅在 [${red:-無}]，預期 ${expect}"; FAIL=$((FAIL+1))
  fi
  rm -rf "$d"
}

# ② variant 值錯（primary 改成藍）
plant primaryblue tokens/seam.css '  --ps-cta-bg: var(--ps-brand);' '  --ps-cta-bg: var(--ps-blue-50);' '②'
# ③ 深區 secondary 的框不跟 color-scheme（寫死淺色值）
plant fixedborder tokens/seam.css '  --ps-cta-border: var(--ps-border-strong);' '  --ps-cta-border: #151515;' '③'
# ④ 把 variant 寫進 shadow
plant variantinshadow components/components.bundle.js '":host([hidden]){display:none}" +' '":host([hidden]){display:none}:host([variant=primary]) [part=container]{letter-spacing:0}" +' '④'
# ④ 每個實例一張新表（拿掉快取）
plant nocache components/components.bundle.js '      if (SHEETS[key]) return SHEETS[key];' '' '④'
# ⑤ ::part 選錯部位（compact 改到 body）
plant wrongpart tokens/seam.css '.ps-compact ps-card::part(container) {' '.ps-compact ps-card::part(body) {' '⑤'
# ⑤ slot 進來的 h3 自己寫死字級（::part(header) 就改不到）
plant headerfixed tokens/seam.css 'ps-card > [slot="header"] { margin: 0; font: inherit; color: inherit; }' 'ps-card > [slot="header"] { margin: 0; font: 500 1.25rem/1.5 sans-serif; color: inherit; }' '⑤'
# ⑥ 把 tag 的外框開成 part
plant tagpart components/components.bundle.js 'tag: '"'"'<span id="container">' 'tag: '"'"'<span id="container" part="container">' '⑥'
# ⑦ 卡片底色寫死白（token 沒穿透）
plant cardwhite components/components.bundle.js 'background-color:var(--ps-card-bg,var(--ps-surface,#fff));' 'background-color:#fff;' '⑦'
# ⑧ 分頁指示線改成 inline-end
plant tabend components/components.bundle.js 'inset-inline-start:0;inline-size:var(--ps-tab-indicator,3px);' 'inset-inline-end:0;inline-size:var(--ps-tab-indicator,1px);' '⑧'
# ⑩ 焦點環只在 :focus（slot 進來的 a 拿焦點時 host 不是 :focus）
plant focusonly components/components.bundle.js ':host(:focus-within) [part=container]' ':host(:focus) [part=container]' '⑩'
# ⑫ 拿掉 CTA 升級前佔位的底色
plant noprebg tokens/seam.css '  background-color: var(--ps-cta-bg);
  color: var(--ps-cta-ink);' '  color: var(--ps-cta-ink);' '⑫'
# ⑬ 升級前少 padding（升級後尺寸跳動）
plant prenopad tokens/seam.css '  padding: var(--ps-cta-padding);
  border: var(--ps-border-sm) solid var(--ps-cta-border);' '  border: var(--ps-border-sm) solid var(--ps-cta-border);' '⑬'
# ⑬ 宿主字級只在升級前（今晚真踩過的那個）
plant hostfontpre tokens/seam.css 'ps-card { font-size: var(--ps-text-md); line-height: 1.5; }' 'ps-card:not(:defined) { font-size: var(--ps-text-md); line-height: 1.5; }' '⑬'
# ⑭ 分頁窄容器不換單欄
plant tabsnarrow components/components.bundle.js '@container (max-width:40rem){:host{grid-template-columns:1fr}' '@container (max-width:1rem){:host{grid-template-columns:1fr}' '⑭'
# ⑮ link 淺色降對比
plant lowlink tokens/colors.css '  --ps-link:           light-dark(var(--ps-blue-50), var(--ps-blue-30));' '  --ps-link:           light-dark(#4394e5, var(--ps-blue-30));' '⑮'
# ⑯ 今晚真踩過的：CTA 文字色不寫在 light DOM 的 <a> 上（外部 a{color} 蓋掉 ::slotted）
plant slottedink tokens/seam.css 'ps-cta > a, ps-cta > button { color: var(--ps-cta-ink); text-decoration: none; font: inherit; }' '' '⑯'
# ⑰ CTA 的 part 拿掉邊框（forced-colors 下底色被拿掉後只剩文字）
plant ctanoborder components/components.bundle.js '"border:var(--ps-border-sm,1px) solid var(--ps-cta-border,transparent);" +' '"border:0;" +' '⑰'
# ⑱ 拿掉包層 div 的 grid（預覽圖上三張卡參差那個）
plant rowstretch components/layout.css '.ps-grid > div { display: grid; }' '' '⑱'

echo
echo "── 基準（未植入）──"
base=$(node scripts/_ps-claims-2026-11-03.mjs 2>&1 | grep -E '^[0-9]+/[0-9]+')
echo "$base"
if printf '%s' "$base" | grep -q '紅'; then FAIL=$((FAIL+1)); fi
echo "負向控制 $PASS/$((PASS+FAIL))"
[ "$FAIL" -eq 0 ]
