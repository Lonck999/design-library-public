#!/usr/bin/env bash
# _py-negctl-2026-11-25.sh — pin-yield 負向控制：每個植入都在 scratch 的 bundle 副本上做，repo 檔案不動
#   （G-? 背景驗證期間不改受測檔：受測物是副本，所以 code_freeze_guard 的「未追蹤目錄失明」不影響本支）
# 每列：名稱｜要紅的主張（空白分隔，全部要出現在 REDS）｜檔案｜python 取代（old ⇒ new，必須命中恰好一次）
# onethreshold 第一輪預期 P2 沒紅：P2 每條只在一個代表寬度量 ⇒ 改量寬度兩端後才紅（同一輪修）
# 用法：bash scripts/_py-negctl-2026-11-25.sh
cd "$(dirname "$0")/.." || exit 1
SRC=bundles/pin-yield
SCR="${TMPDIR:-/tmp}/_py-negctl"
rm -rf "$SCR"; mkdir -p "$SCR"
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
  out=$(node scripts/_py-claims-2026-11-25.mjs "$d" 2>&1); reds=$(printf '%s\n' "$out" | sed -n 's/.*REDS=//p' | tail -1)
  local miss=""
  for e in $expect; do case ",$reds," in *",$e,"*) ;; *) miss="$miss $e";; esac; done
  if [ -z "$miss" ] && [ "$reds" != "-" ]; then echo "✓ $name → REDS=$reds"; pass=$((pass+1))
  else echo "✗ $name → REDS=${reds:-（沒印）} 缺:$miss"; fail=$((fail+1)); fi
}
H=tokens/height.css; L=components/layout.css; J=components/components.bundle.js

plant floormismatch "P2"      $H "(max-width: 1068px) and (max-height: 680px)" "(max-width: 1068px) and (max-height: 725px)"
plant onethreshold  "P2 P14"  $H "@media (min-width: 1069px) and (max-height: 725px) {" "@media (min-width: 735px) and (max-height: 725px) {"
plant compmedia     "P1"      $L ".py-stage__pin {" "@media (max-height: 725px) { .py-stage__pin { top: 0; } }
.py-stage__pin {"
plant branchprop    "P3"      $H ":root { --py-scrim-h: 75%; --py-scrim-a: .85; }" ":root { --py-scrim-h: 75%; --py-scrim-a: .85; } .py-stage__scrim { opacity: .99; }"
# nopinswitch：第一輪預期 P4，實際只紅 P2 —— pin 高＝舞台 100% 時 sticky 根本黏不住，position 那一行是冗餘的（G-205③型）；
#   紅 P2 是因為 P2 用 --py-pin: relative 認「放棄分支」。保留那一行是為了跟原站一致、且 pin-h 被改掉時仍放棄 ⇒ 預期改 P2
plant nopinswitch   "P2"      $H "@media (min-width: 1069px) and (max-height: 725px) {
  :root { --py-pin: relative;" "@media (min-width: 1069px) and (max-height: 725px) {
  :root { --py-pin: sticky;"
plant noheightswitch "P5"     $H "@media (min-width: 1069px) and (max-height: 725px) {
  :root { --py-pin: relative; --py-pin-top: 0px; --py-stage-h: calc(var(--py-floor) - var(--py-nav));" "@media (min-width: 1069px) and (max-height: 725px) {
  :root { --py-pin: relative; --py-pin-top: 0px;"
plant overlapstays  "P6"      $H "--py-pin-h: 100%; --py-overlap: 0px; }
}
@media (min-width: 735px)" "--py-pin-h: 100%; }
}
@media (min-width: 735px)"
plant scrimflat     "P7"      $H ":root { --py-scrim-h: 75%; --py-scrim-a: .85; }" ":root { --py-scrim-h: 45%; --py-scrim-a: .85; }"
plant scrimalpha    "P7"      $L "rgba(var(--py-scrim), var(--py-scrim-a))" "rgba(var(--py-scrim), .65)"
plant nocompact     "P8"      $H ":root { --py-copy-pb: 25px; --py-copy-gap: 12px; }" ":root { --py-copy-pb: 38px; }"
plant copyoutside   "P9"      $L "padding-block-end: var(--py-copy-pb);" "padding-block-end: var(--py-copy-pb); transform: translateY(-420px);"
plant navoverflow   "P10"     $L ".py-globalnav { gap: 14px; }" ".py-globalnav { gap: 36px; }"
plant coverunder    "P11"     $L "position: relative; z-index: 1;
  margin-block-start: var(--py-overlap);" "position: relative; z-index: -1;
  margin-block-start: var(--py-overlap);"
plant ledegrey      "P12"     $L "color: var(--py-ink-3); /* 原站 #86868B" "color: var(--py-ink-2); /* 原站 #86868B"
plant motion        "P13"     $L "  .py-btn { transition: none; }" "  .py-btn { }"
plant portraityield "P4"      $H "(max-width: 734px) and (orientation: landscape) and (max-height: 560px)" "(max-width: 734px) and (max-height: 600px)"
# tabletfloor：第一輪預期含 P14，P14 量的是門檻（仍 680）不是地板 ⇒ 預期改 P2 P5
plant tabletfloor   "P2 P5"  $H ":root { --py-floor: 680px; }" ":root { --py-floor: 640px; }"
plant pintopstays   "P16"     $H "@media (min-width: 1069px) and (max-height: 725px) {
  :root { --py-pin: relative; --py-pin-top: 0px;" "@media (min-width: 1069px) and (max-height: 725px) {
  :root { --py-pin: relative;"
plant nopullunder   "P16"     $L "  margin-block-start: calc(-1 * var(--py-top));
  block-size: var(--py-stage-h);" "  block-size: var(--py-stage-h);"
plant jsheight      "P15"     $J 'var FORBIDDEN = ["pinned", "sticky", "height", "floor", "short", "tall", "vh", "viewport"];' 'var FORBIDDEN = ["sticky", "short", "tall", "vh", "viewport"];'
plant jsguardoff    "P15"     $J '    var c = opt(o); guard(c, "Stage");' '    var c = opt(o);'
plant jsmarkup      "P15"     $J '<div class="py-stage__scrim"></div>' '<div class="py-scrim"></div>'

echo; echo "負向控制 $pass/$((pass+fail))"
rm -rf "$SCR"
[ "$fail" -eq 0 ]
