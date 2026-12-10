#!/usr/bin/env bash
# _ss-negctl-2026-11-18.sh — scale-seam 主張腳本的負向控制（從 _dr-negctl-2026-11-17.sh 複製外殼）
# 每個植入：複製 bundle 到 /tmp/_tmp-ssneg-<名>/（不寫進 repo）→ 改一處（全部出現處）→ 重產例頁（G-215④）→ 跑 _ss-claims → 必須「在預期那條」變紅 → 刪副本
# 最後 baseline（未改）必須全綠。
# 用法：python3 ~/.hermes/scripts/code_freeze_guard.py --watch bundles/scale-seam --watch scripts -- bash scripts/_ss-negctl-2026-11-18.sh
set -u
cd "$(dirname "$0")/.."
SRC=bundles/scale-seam
pass=0; fail=0
plant() { # $1 名稱  $2 預期紅的主張（前綴）  $3 檔案（相對 bundle） $4 舊字串  $5 新字串
  local name=$1 want=$2 file=$3 old=$4 new=$5
  local dst=/tmp/_tmp-ssneg-${name}
  rm -rf "$dst"; cp -R "$SRC" "$dst"
  local n
  n=$(OLD="$old" NEW="$new" F="$dst/$file" python3 -c 'import os;p=os.environ["F"];s=open(p).read();o=os.environ["OLD"];c=s.count(o);open(p,"w").write(s.replace(o,os.environ["NEW"]));print(c)')
  if [ "$n" -lt 1 ]; then echo "🔴 ${name}：植入沒生效（找不到字串）"; fail=$((fail+1)); rm -rf "$dst"; return; fi
  node scripts/_ss-kit-2026-11-18.mjs "$dst" >/dev/null || { echo "🔴 ${name}：重產例頁失敗"; fail=$((fail+1)); rm -rf "$dst"; return; }
  local out; out=$(node scripts/_ss-claims-2026-11-18.mjs "$dst" 2>&1)
  if echo "$out" | grep -q "^✗ $want"; then echo "✅ ${name}（×${n}）→ $want 紅　｜全部紅：$(echo "$out" | grep '^✗' | awk '{print $2 $3}' | tr '\n' ' ')"; pass=$((pass+1));
  else echo "🔴 ${name}：預期 $want 紅，實際："; echo "$out" | grep "^[✓✗]" | cut -c1-220 | sed 's/^/     /'; fail=$((fail+1)); fi
  rm -rf "$dst"
}
plant no2x        "① DPR2" tokens/hairline.css $'@media (min-resolution: 2dppx) {\n  :root { --ss-hair-scale: .5; }\n}' ""
plant no3x        "① DPR3" tokens/hairline.css $'@media (min-resolution: 3dppx) {\n  :root { --ss-hair-scale: calc(1 / 3); }\n}' ""
plant fixedhalf   "① DPR3" tokens/hairline.css ':root { --ss-hair-scale: calc(1 / 3); }' ':root { --ss-hair-scale: .5; }'
plant ruleashair  "① DPR2" tokens/hairline.css '  --ss-rule-scale: 1;' '  --ss-rule-scale: var(--ss-hair-scale);'
plant centerorig  "② DPR1" components/layout.css 'transform: scaleY(var(--ss-seam-scale)); transform-origin: 0 100%;' 'transform: scaleY(var(--ss-seam-scale)); transform-origin: 50% 50%;'
plant literal     "⑩"      components/layout.css 'border-bottom-width: 1px; transform: scaleY(var(--ss-seam-scale));' 'border-bottom-width: 1px; transform: scaleY(.5);'
plant borderlay   "④"      components/layout.css $'.ss-cell {\n  display: flex;' $'.ss-cell {\n  border-bottom: calc(1px * var(--ss-hair-scale)) solid transparent;\n  display: flex;'
plant noindent    "⑥ DPR1" components/layout.css $'  --ss-seam-from: var(--ss-seam-indent);\n}\n.ss-cell--icon' $'  --ss-seam-from: 0;\n}\n.ss-cell--icon'
plant lastline    "⑥ DPR1" components/layout.css '.ss-cell:last-child::after { display: none; }' ''
plant ringsize    "⑦ DPR1" components/layout.css '  width: calc(100% / var(--ss-seam-scale));' '  width: 200%;'
plant ringscale   "⑦ DPR1" components/layout.css '  transform: scale(var(--ss-seam-scale));' '  transform: scale(.98);'
plant noforced    "⑧ DPR2" tokens/hairline.css $'@media (forced-colors: active) {\n  :root { --ss-hair-scale: 1; }\n}' ""
plant faintctrl   "⑨"      tokens/colors.css '--ss-line-control: #858585;' '--ss-line-control: #cfcfcf;'
plant focushair   "⑪"      components/layout.css '  outline: 2px solid var(--ss-focus);' '  outline: 1px solid var(--ss-focus);'   # 錨點原本帶 .ss-search:focus-within，那條規則刪掉後植入沒生效（負向控制第二輪抓到）
plant overlap     "⑫"      components/layout.css $'.ss-btn {\n  display: inline-flex;' $'.ss-btn {\n  margin-left: -60px;\n  display: inline-flex;'
plant anyweight   "⑬"      components/components.bundle.js 'if (WEIGHTS.indexOf(w) < 0) throw' 'if (false) throw'
echo "── baseline"
if node scripts/_ss-claims-2026-11-18.mjs >/tmp/_tmp-ss-base.txt 2>&1; then echo "✅ baseline 全綠（$(tail -1 /tmp/_tmp-ss-base.txt)）"; pass=$((pass+1)); else echo "🔴 baseline 不綠"; cat /tmp/_tmp-ss-base.txt; fail=$((fail+1)); fi
echo "負向控制 $pass/$((pass+fail))"
[ "$fail" -eq 0 ]
