#!/bin/bash
# 證明 _lc-render-check.mjs 真的會抓 —— 植入 → 跑 → 還原 → 再跑
# 🔴 AGENTS.md §十四：只看它變綠 = 它壞掉時在做的事。
#    每個植入都必須讓「對應的那一項」變紅。
set -u
cd ~/AIAgent/design-library
COL=bundles/layer-cascade/tokens/colors.css
CMP=bundles/layer-cascade/components/components.css
FNT=bundles/layer-cascade/tokens/fonts.css
BCOL=/tmp/lc-colors-base.css
BCMP=/tmp/lc-components-base.css
BFNT=/tmp/lc-fonts-base.css

fail=0
run () { node scripts/_lc-render-check.mjs >/tmp/render.out 2>&1; echo $?; }
tail_n () { grep -E '通過 / |✗' /tmp/render.out | tail -4; }

echo "===== 基準 ====="
cp "$COL" "$BCOL"; cp "$CMP" "$BCMP"; cp "$FNT" "$BFNT"
base=$(run); echo "  exit=$base"; grep -E '通過 / ' /tmp/render.out
[ "$base" = "0" ] || { echo "  ❌ 基準本身不綠，後面測試無意義"; exit 1; }
echo

probe () {  # $1=描述 $2=檔案 $3=python 片段 $4=預期抓到的關鍵字
  local desc file py kw before after
  desc="$1"; file="$2"; py="$3"; kw="$4"
  echo "===== 植入：${desc} ====="
  before=$(shasum -a 256 "$file" | cut -d' ' -f1)
  python3 -c "$py" "$file"
  after=$(shasum -a 256 "$file" | cut -d' ' -f1)
  # 🔴 確認植入真的生效。
  #    ⚠ 不可用 `git diff --quiet` 判斷 —— 這些是**未追蹤的新檔案**，
  #    git diff 永遠回報無變更，於是這個守衛永遠誤報「植入沒生效」
  #    （2026-09-18 實際踩到）。改比對 sha256。
  if [ "$before" = "$after" ]; then
    echo "  ❌ 植入沒有改到檔案（測試無效，請修 python 片段）"; fail=1
  else
    echo "  ${C_OK:-}✓ 植入已生效（sha 改變）"
  fi
  local code
  code=$(run)
  echo "  exit=$code"
  tail_n
  if [ "$code" != "0" ] && grep -q "$kw" /tmp/render.out; then
    echo "  ✅ 抓到，且失敗項目是預期的那個（含「${kw}」）"
  elif [ "$code" != "0" ]; then
    echo "  ⚠ 有抓到但失敗項目不是預期的（含「${kw}」）—— 斷言可能測錯機制"; fail=1
  else
    echo "  ❌ 沒抓到（這項等於沒被驗證）"; fail=1
  fi
  cp "$BCOL" "$COL"; cp "$BCMP" "$CMP"; cp "$BFNT" "$FNT"
  local back; back=$(run)
  [ "$back" = "0" ] || { echo "  ❌ 還原後仍不綠"; fail=1; }
  echo
}

# ① 拿掉層序宣告 → 【1】該紅
probe "刪掉 @layer 層序宣告" "$COL" '
import sys
p=sys.argv[1]; s=open(p,encoding="utf-8").read()
s=s.replace("@layer lc.reset, lc.tokens, lc.base, lc.layout, lc.components, lc.variants, lc.states, lc.utilities;","/* removed */",1)
open(p,"w",encoding="utf-8").write(s)
' "層序宣告"

# ② 把 states 層序排到 variants 前面 → 【3】該紅
probe "層序錯位（states 排到 variants 前）" "$COL" '
import sys
p=sys.argv[1]; s=open(p,encoding="utf-8").read()
s=s.replace("lc.components, lc.variants, lc.states, lc.utilities","lc.components, lc.states, lc.variants, lc.utilities",1)
open(p,"w",encoding="utf-8").write(s)
' "states 層序在 variants 之後"

# ③ 把 depth 旋鈕寫死（不再由 --lc-depth 控制）→ 【4】該紅
probe "陰影不再乘 --lc-depth（旋鈕失效）" "$CMP" '
import sys
p=sys.argv[1]; s=open(p,encoding="utf-8").read()
s=s.replace("oklch(100% 0 0 / calc(var(--lc-depth) * 0.06))","oklch(100% 0 0 / 0.06)",1)
s=s.replace("var(--lc-btn-bg) calc(var(--lc-depth) * 30%), transparent),\n      0 4px 3px -2px color-mix(in oklab,\n        var(--lc-btn-bg) calc(var(--lc-depth) * 30%), transparent)","var(--lc-btn-bg) 30%, transparent),\n      0 4px 3px -2px color-mix(in oklab,\n        var(--lc-btn-bg) 30%, transparent)",1)
open(p,"w",encoding="utf-8").write(s)
' "陰影色全透明"

# ④ 破壞對比（把 secondary 文字色改回原站不合格值）→ 【7】該紅
probe "secondary 文字色改回原站不合格值" "$COL" '
import sys
p=sys.argv[1]; s=open(p,encoding="utf-8").read()
s=s.replace("--lc-secondary-content: oklch(24% 0.028 354.308);","--lc-secondary-content: oklch(94% 0.028 342.258);")
open(p,"w",encoding="utf-8").write(s)
' "secondary  對比"

# ⑤ 移除 light 主題那一路 → 【5】該紅
probe "刪掉 [data-theme=light] 區塊" "$COL" '
import sys, re
p=sys.argv[1]; s=open(p,encoding="utf-8").read()
i=s.find("    :root:has(input.lc-theme-controller[value=\"light\"]:checked),")
start=s.rfind("  :is(", 0, i)
# 找該 :is(...) 區塊的結束大括號
j=s.find("\n  }\n", i)
s=s[:start]+s[j+5:]
open(p,"w",encoding="utf-8").write(s)
' "data-theme=light"

# ⑥ 換掉字型路徑（模擬無聲 fallback）→ 【6】該紅
probe "字型路徑寫錯（無聲 fallback）" "$FNT" '
import sys
p=sys.argv[1]; s=open(p,encoding="utf-8").read()
s=s.replace("Outfit-latin.woff2","Outfit-MISSING.woff2").replace("Outfit-latin-ext.woff2","Outfit-MISSING2.woff2")
open(p,"w",encoding="utf-8").write(s)
' "Outfit"

echo "===== 最終還原 ====="
cp "$BCOL" "$COL"; cp "$BCMP" "$CMP"; cp "$BFNT" "$FNT"
final=$(run); echo "  exit=$final"; grep -E '通過 / ' /tmp/render.out
[ "$final" = "0" ] || fail=1
echo
if [ "$fail" = "0" ]; then
  echo "🟢 六種植入全部被抓到、且失敗項目正確，還原後全綠 —— 這支驗證有效"
else
  echo "🔴 有植入沒抓到或抓錯項目，驗證不可信"
fi
exit $fail
