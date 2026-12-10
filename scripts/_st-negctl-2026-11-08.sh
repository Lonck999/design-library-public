#!/usr/bin/env bash
# _st-negctl-2026-11-08.sh — sprite-tint 負向控制
# 每個植入：複製 bundle 到 /tmp → python 精確替換一處（命中必須 ==1）→（改 JS 就重建 kit）→ 跑 _st-claims →
#           必須紅，且**紅的是預期那一條**（G-147）。主張腳本崩潰或沒摘要行 ⇒ 判失敗（G-204②）。
#           最後跑未植入的基準必須全綠。
# 🔴 植入只寫 /tmp 副本；不碰 bundles/sprite-tint
set -u
cd "$(dirname "$0")/.." || exit 1
SRC=bundles/sprite-tint
PASS=0; FAIL=0

plant() {   # name file old new expect
  local name="$1" file="$2" old="$3" new="$4" expect="$5"
  local d; d=$(mktemp -d /tmp/_tmp-stneg-XXXX)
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
  then echo "✗ ${name}：植入沒生效"; FAIL=$((FAIL+1)); rm -rf "$d"; return; fi
  case "$file" in *.js) node scripts/_st-build-kit-2026-11-08.mjs "$d" >/dev/null || { echo "✗ ${name}：重建 kit 失敗"; FAIL=$((FAIL+1)); rm -rf "$d"; return; } ;; esac
  local out; out=$(BUNDLE_DIR="$d" node scripts/_st-claims-2026-11-08.mjs 2>&1); local rc=$?
  if [ "$rc" -eq 2 ] || ! printf '%s\n' "$out" | grep -qE '^[0-9]+/[0-9]+ 成立'; then
    echo "✗ ${name} → 主張腳本崩潰（rc=${rc}）：$(printf '%s\n' "$out" | grep -m1 -E 'Error|eval')"; FAIL=$((FAIL+1)); rm -rf "$d"; return
  fi
  local reds; reds=$(printf '%s\n' "$out" | grep -E '^✗' | sed -E 's/^✗ ([^ ]+).*/\1/' | tr '\n' ' ')
  if printf '%s\n' "$out" | grep -qE "^✗ ${expect}"; then
    echo "✓ ${name} → 紅在 ${expect}（全部紅：${reds}）"; PASS=$((PASS+1))
  else
    echo "✗ ${name} → 預期紅 ${expect}，實際紅：${reds:-（全綠）}"; FAIL=$((FAIL+1))
  fi
  rm -rf "$d"
}

# ① 圖示寫死顏色（.ionicon 不再跟字）
plant "iconhex"    tokens/icon.css ".ionicon { fill: currentColor; stroke: currentColor; }" ".ionicon { fill: #373737; stroke: #373737; }" "①"
# ② 元件替圖示上色（打在 use 上 —— 穿不過 .ionicon 的明寫，但違反紅線）
plant "usefill"    components/layout.css ".st-cell[aria-pressed=\"true\"] { background: var(--st-catskill); box-shadow: none; cursor: default; }" ".st-cell[aria-pressed=\"true\"] { background: var(--st-catskill); box-shadow: none; cursor: default; }
.st-cell use { fill: #3171E0; }" "②"
# ② JS 輸出 inline style
plant "inlinestyle" components/components.bundle.js "return '<svg class=\"st-icon' + size + '\"'" "return '<svg style=\"color:#000\" class=\"st-icon' + size + '\"'" "②"
# ④ 線寬寫死（旋鈕失效）
plant "swfixed"    tokens/icon.css ".ionicon-stroke-width { stroke-width: calc(var(--st-stroke) * 1px); }" ".ionicon-stroke-width { stroke-width: 32px; }" "④"
# ④ 紅線 3：旋鈕寫成 px 長度
plant "swunit"     tokens/icon.css ".st-stroke--bold  { --st-stroke: 48; }" ".st-stroke--bold  { --st-stroke: 48px; }" "④"
# ⑤ 尺寸旋鈕沒接上
plant "sizenoop"   tokens/icon.css "  inline-size: var(--st-icon-size);
  block-size: var(--st-icon-size);" "  inline-size: 24px;
  block-size: 24px;" "⑤"
# ⑥ toggle 改成換 class 而不是換 href
plant "variantcls" examples/ui-kit.html "grid.querySelectorAll('.st-cell').forEach(function (c) { c.querySelector('use').setAttribute('href', '#' + c.dataset.name + suffix[variant]); });" "grid.querySelectorAll('.st-cell').forEach(function (c) { c.querySelector('svg').setAttribute('class', 'st-icon is-' + variant); });" "⑥"
# ⑦ 紅線 4：品牌色寫回 svg 上
plant "fcsvg"      components/layout.css ".st-brand__mark { display: inline-flex; color: var(--st-link); }" ".st-brand__mark { display: inline-flex; }
.st-brand__mark .st-icon { color: var(--st-link); }" "⑦"
# ⑧ 搜尋圖示回原站 heather（1.70）
plant "heather"    tokens/colors.css "  --st-search-icon: #868B95;" "  --st-search-icon: #BEC7D5;" "⑧"
# ⑨ 拿掉 sprite 內建的退路 <style>
plant "nofallback" components/components.bundle.js "<style>:where(.ionicon){fill:currentColor;stroke:currentColor}:where(.ionicon-fill-none){fill:none}:where(.ionicon-stroke-width){stroke-width:32px}</style>" "" "⑨"
# ⑩ toggle 未選中回原站 opacity .5 藍
# ⚠ 第一輪全綠：⑩ 只讀 color 不算 opacity（植入全綠第②種：斷言沒有分辨力）⇒ ⑩ 改成 color×opacity 混底色
plant "toggleorig" components/layout.css "  color: var(--st-pale-sky); border-bottom: 2px solid transparent;" "  color: var(--st-link); opacity: .5; border-bottom: 2px solid transparent;" "⑩"
# ⑩ 連結回原站藍 #3880FF（3.68）
plant "linkorig"   tokens/colors.css "  --st-link:        #3171E0;" "  --st-link:        #3880FF;" "⑩"
# ⑪ 點選不更新 toast
plant "toastdead"  examples/ui-kit.html "      toast.dataset.open = 'true';" "" "⑪"

echo
base=$(node scripts/_st-claims-2026-11-08.mjs 2>&1 | tail -1)
if [ "${base}" = "11/11 成立" ]; then echo "✓ baseline 全綠（${base}）"; PASS=$((PASS+1)); else echo "✗ baseline：${base}"; FAIL=$((FAIL+1)); fi
echo "負向控制 ${PASS}/$((PASS+FAIL))"
[ "$FAIL" -eq 0 ]
