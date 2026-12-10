#!/usr/bin/env bash
# 2026-10-30 tally-strip 負向控制：在 /tmp 副本植入 bug，_ts-claims 必須紅；原檔一律不動（code_freeze：只寫副本）
# 用法：bash scripts/_ts-negctl-2026-10-30.sh
set -u
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
SRC="$ROOT/bundles/tally-strip"
pass=0; fail=0
run() { # $1 名稱  $2 要紅的斷言編號  $3 python 植入（對副本）
  local name="$1" want="$2" code="$3"
  local T; T="$(mktemp -d /tmp/_ts-neg-XXXX)"; cp -R "$SRC" "$T/b"
  python3 - "$T/b" <<PY
import sys,re,os
b=sys.argv[1]
def sub(f,a,c,n=1):
    p=os.path.join(b,f); s=open(p).read()
    if s.count(a)<1: print("PLANT-MISS",f,a[:40]); sys.exit(3)
    s=s.replace(a,c,n); open(p,'w').write(s)
$code
PY
  local rc=$?
  if [ ${rc} -ne 0 ]; then echo "  ✗ ${name}：植入失敗（rc=${rc}）"; fail=$((fail+1)); rm -rf "$T"; return; fi
  # 例頁是 components.bundle.js 的輸出 ⇒ 植入 JS 後必須用副本重產例頁，否則量到的是舊 HTML（第一版 ③ 因此沒紅）
  BUNDLE_DIR="$T/b" node "$ROOT/scripts/_ts-build-2026-10-30.mjs" >/dev/null 2>&1 || { echo "  ✗ ${name}：重產例頁失敗"; fail=$((fail+1)); rm -rf "$T"; return; }
  local out; out="$(BUNDLE_DIR="$T/b" node "$ROOT/scripts/_ts-claims-2026-10-30.mjs" 2>&1)"
  if echo "$out" | grep -q "✗ ${want}"; then echo "  ✓ ${name} → ${want} 紅"; pass=$((pass+1));
  else echo "  ✗ ${name}：${want} 沒紅"; echo "$out" | grep "✗" | head -3; fail=$((fail+1)); fi
  rm -rf "$T"
}
echo "基準（未植入）："
base="$(node "$ROOT/scripts/_ts-claims-2026-10-30.mjs" 2>&1 | tail -1)"; echo "  $base"
case "$base" in *"✗"*) echo "  ✗ 基準本身是紅的，負向控制無意義"; exit 1;; esac

run "段寬改讀 --total 以外的分母" "①" 'sub("components/strip.css","flex: 0 0 calc(var(--value) / var(--part) * 100%);","flex: 0 0 calc(var(--value) / 30 * 100%);")'
run "組寬拿掉 --part" "①" 'sub("components/strip.css","flex: 0 0 calc(var(--part) / var(--total) * 100%);","flex: 1 1 0;")'
run "縫改成佔幾何（margin）" "②" 'sub("components/strip.css","  overflow: clip;","  overflow: clip; margin-inline-start: 2px;")'
run "縫從段寬扣掉 → ④" "④" 'sub("components/strip.css","  flex: 0 0 calc(var(--value) / var(--part) * 100%);","  flex: 0 0 calc(var(--value) / var(--part) * 100% - var(--ts-seam));")'
run "JS 寫回 --offset" "③" 'sub("components/components.bundle.js","style=\"--value:'"'"' + cssNum(d.value)","style=\"--offset:0;--value:'"'"' + cssNum(d.value)")'
run "數值字永遠顯示（不看段寬）" "⑤a" 'sub("components/strip.css","  clip-path: inset(50%);\n}\n@container (min-width: 3.25rem)","  clip-path: none;\n}\n@container (min-width: 3.25rem)")'
run "數值字改淺色" "⑤b" 'sub("tokens/colors.css","--ts-ink-on-fill: #272325;","--ts-ink-on-fill: #FFF6E6;")'
run "「沒聽過」退回原站色" "⑤b" 'sub("tokens/colors.css","--ts-exp-never: #9A9095;","--ts-exp-never: #8B8085;")'
run "格線不讀 --total" "⑥" 'sub("components/strip.css","  inset-inline-start: calc(var(--tick, 0) / var(--total) * 100%);\n  border-inline-start","  inset-inline-start: calc(var(--tick, 0) * 1.1%);\n  border-inline-start")'
run "拿掉段名" "⑨" 'sub("components/components.bundle.js","ts-seg__name\">'"'"' + esc(name)","ts-seg__name\">'"'"' + \"\"")'
run "組欄退回 auto（min-content 撐開）" "①" 'sub("components/strip.css","  grid-template-columns: minmax(0, 1fr);   /*","  /*")'
run "段不 clip（藏起來的字撐寬）" "⑩" 'sub("components/strip.css","  overflow: clip;","")'
run "情緒分組選擇器失效" "⑧" 'sub("components/strip.css","input[value=\"sentiment\"]:checked) .ts-seg::after","input[value=\"nope\"]:checked) .ts-seg::after")'
run "update() 重建 DOM" "⑦" 'sub("components/components.bundle.js","    if (!stripEl || !Array.isArray(values)) return;","    if (!stripEl || !Array.isArray(values)) return; stripEl.appendChild(document.createElement(\"i\"));")'
run "情緒負面退回原站色" "⑧b" 'sub("tokens/colors.css","--ts-sent-neg: #E86464;","--ts-sent-neg: #E45959;")'
run "字底色跟段色脫鉤" "⑤c" 'sub("components/strip.css","  background-color: var(--fill, var(--ts-exp-used));\n  box-shadow","  background-color: #129DC0;\n  box-shadow")'
echo
echo "負向控制：$pass 通過、$fail 失敗"
[ $fail -eq 0 ]
