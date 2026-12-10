#!/usr/bin/env bash
# _hd-negctl-2026-11-26.sh — headroom-rung 負向控制：每個植入都在 scratch 的 bundle 副本上做，repo 檔案不動
#   （受測物是副本 ⇒ code_freeze_guard 的「未追蹤目錄失明」（KNOWN-ISSUES 11-22）不影響本支；跑前跑後印受測檔 md5）
# 每列：名稱｜要紅的主張（空白分隔，全部要出現在 REDS）｜檔案｜python 取代（old ⇒ new，必須命中恰好一次）
# 用法：bash scripts/_hd-negctl-2026-11-26.sh
cd "$(dirname "$0")/.." || exit 1
SRC=bundles/headroom-rung
SCR="${TMPDIR:-/tmp}/_hd-negctl"
rm -rf "$SCR"; mkdir -p "$SCR"
before=$(find "$SRC" -type f \( -name '*.css' -o -name '*.js' -o -name '*.html' \) -exec md5 -q {} \; | md5 -q)
pass=0; fail=0
plant() { # name expect file old new
  local name="$1" expect="$2" file="$3" old="$4" new="$5" d="$SCR/$1"
  rm -rf "$d"; cp -R "$SRC" "$d"
  if ! OLD="$old" NEW="$new" F="$d/$file" python3 - <<'PY'
import os,sys
f=os.environ['F']; s=open(f,encoding='utf-8').read(); o=os.environ['OLD']; n=os.environ['NEW']
c=s.count(o)
if c!=1: print(f'  植入沒命中（{c} 次）：{o[:60]}'); sys.exit(1)
open(f,'w',encoding='utf-8').write(s.replace(o,n))
PY
  then echo "✗ $name：植入失敗"; fail=$((fail+1)); return; fi
  if cmp -s "$SRC/$file" "$d/$file"; then echo "✗ $name：副本與原檔相同（植入沒生效）"; fail=$((fail+1)); return; fi
  local out reds
  out=$(node scripts/_hd-claims-2026-11-26.mjs "$d" 2>&1); reds=$(printf '%s\n' "$out" | sed -n 's/.*REDS=//p' | tail -1)
  local miss=""
  for e in $expect; do case ",$reds," in *",$e,"*) ;; *) miss="$miss $e";; esac; done
  if [ -z "$miss" ] && [ "$reds" != "-" ]; then echo "✓ $name → REDS=$reds"; pass=$((pass+1))
  else echo "✗ $name → REDS=${reds:-（沒印）} 缺:$miss"; fail=$((fail+1)); fi
}
H=tokens/height.css; S=tokens/scale.css; C=tokens/colors.css; L=components/layout.css; J=components/components.bundle.js; K=examples/ui-kit.html

plant threshold    "H2 H5 H14"  $H "@media (min-height: 40rem) {" "@media (min-height: 41rem) {"
plant maxheight    "H2"         $H "@media (min-height: 40rem) {" "@media (max-height: 40rem) {"
plant compmedia    "H1"         $L ".hd-section--fill { flex-grow: 1; }" ".hd-section--fill { flex-grow: 1; }
@media (min-height: 40rem) { .hd-section--fill { flex-grow: 1; } }"
plant branchprop   "H3"         $H ":root { --hd-room-lg: 1; --hd-pin-lg: sticky; --hd-vis-lg: flex; --hd-hid-lg: none; }" ":root { --hd-room-lg: 1; --hd-pin-lg: sticky; --hd-vis-lg: flex; --hd-hid-lg: none; } .hd-card { opacity: .99; }"
plant branchsel    "H3"         $H ":root { --hd-room-xl: 1;" ".hd-section { --hd-room-xl: 1;"
plant modinmedia   "H4"         $L ".hd-m-sticky-top-on-xl-height " "@media (min-width: 0) { .hd-m-sticky-top-on-xl-height { --hd-edge: 1; } }
.hd-m-sticky-top-on-xl-height "
plant shadowfixed  "H6"         $L "rgba(var(--hd-shadow-rgb), calc(var(--hd-stuck-shadow-a) * var(--hd-room)))" "rgba(var(--hd-shadow-rgb), var(--hd-stuck-shadow-a))"
plant padfixed     "H6"         $L "padding-block-end: calc(var(--hd-stuck-pad-end) * var(--hd-room));" "padding-block-end: var(--hd-stuck-pad-end);"
plant barrung      "H7 H8"      $K "hd-section hd-m-sticky-bottom-on-lg-height" "hd-section hd-m-sticky-bottom-on-md-height"
plant visdefault   "H10"        $H "  --hd-room-lg: 0;  --hd-pin-lg: static;  --hd-vis-lg: none;  --hd-hid-lg: flex;" "  --hd-room-lg: 0;  --hd-pin-lg: static;  --hd-vis-lg: flex;  --hd-hid-lg: flex;"
plant inherits     "H9"         $L "@property --hd-room     { syntax: \"<number>\"; inherits: false; initial-value: 0; }" "@property --hd-room     { syntax: \"<number>\"; inherits: true; initial-value: 0; }"
plant jsreads      "H8"         $J '    var c = opt(o); guard(c, "Section");' '    var c = opt(o); guard(c, "Section"); var _h = typeof window !== "undefined" ? window.innerHeight : 0;'
plant jsguardoff   "H8"         $J '    var c = opt(o); guard(c, "Section");' '    var c = opt(o);'
plant jsrungoff    "H8"         $J '    if (RUNGS.indexOf(v) < 0) throw' '    if (false) throw'
plant overflow     "H11"        $L "minmax(250px, 1fr)" "minmax(420px, 1fr)"
plant contrast     "H12"        $C "  --hd-ink-2: #4D4D4D;" "  --hd-ink-2: #8C8C8C;"
plant motion       "H13"        $L "  .hd-btn, .hd-icon-btn { transition: none; }" "  .hd-icon-btn { transition: none; }"
plant scroller     "H14"        $S "  --hd-mc-gap: 24px;" "  --hd-mc-gap: 20px;"
plant titlegap     "H15"        $L ".hd-title { font:" ".hd-section--breadcrumb + .hd-section { margin-block-start: 8px; }
.hd-title { font:"
plant stuckoffset  "H5 H15"     $L ".hd-m-sticky-top-on-md-height     { --hd-room: var(--hd-room-md);  --hd-pin: var(--hd-pin-md);  --hd-at-start: 0px;" ".hd-m-sticky-top-on-md-height     { --hd-room: var(--hd-room-md);  --hd-pin: var(--hd-pin-md);  --hd-at-start: 8px;"

after=$(find "$SRC" -type f \( -name '*.css' -o -name '*.js' -o -name '*.html' \) -exec md5 -q {} \; | md5 -q)
echo; echo "負向控制 $pass/$((pass+fail))；repo 受測檔 md5 前後 $([ "$before" = "$after" ] && echo 相同 || echo '🔴 不同')"
rm -rf "$SCR"
[ "$fail" -eq 0 ] && [ "$before" = "$after" ]
