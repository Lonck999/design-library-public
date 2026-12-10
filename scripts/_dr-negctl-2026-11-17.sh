#!/usr/bin/env bash
# _dr-negctl-2026-11-17.sh — device-rule 主張腳本的負向控制
# 每個植入：複製 bundle 到 /tmp/_tmp-drneg-<名>/（不寫進 repo）→ 改一處（全部出現處）→ 重產例頁 → 跑 _dr-claims → 必須「在預期那條」變紅 → 刪副本
# 最後 baseline（未改）必須全綠。
# 用法：bash scripts/_dr-negctl-2026-11-17.sh   （建議包 code_freeze_guard）
set -u
cd "$(dirname "$0")/.."
SRC=bundles/device-rule
pass=0; fail=0
plant() { # $1 名稱  $2 預期紅的主張（前綴，如「② DPR2」）  $3 檔案（相對 bundle） $4 舊字串  $5 新字串
  local name=$1 want=$2 file=$3 old=$4 new=$5
  local dst=/tmp/_tmp-drneg-${name}
  rm -rf "$dst"; cp -R "$SRC" "$dst"
  local n
  n=$(OLD="$old" NEW="$new" F="$dst/$file" python3 -c 'import os;p=os.environ["F"];s=open(p).read();o=os.environ["OLD"];c=s.count(o);open(p,"w").write(s.replace(o,os.environ["NEW"]));print(c)')
  if [ "$n" -lt 1 ]; then echo "🔴 ${name}：植入沒生效（找不到字串）"; fail=$((fail+1)); rm -rf "$dst"; return; fi
  node scripts/_dr-kit-2026-11-17.mjs "$dst" >/dev/null || { echo "🔴 ${name}：重產例頁失敗"; fail=$((fail+1)); rm -rf "$dst"; return; }
  local out; out=$(node scripts/_dr-claims-2026-11-17.mjs "$dst" 2>&1)
  if echo "$out" | grep -q "^✗ $want"; then echo "✅ ${name}（×${n}）→ $want 紅　｜全部紅：$(echo "$out" | grep '^✗' | awk '{print $2 $3}' | tr '\n' ' ')"; pass=$((pass+1));
  else echo "🔴 ${name}：預期 $want 紅，實際："; echo "$out" | grep "^[✓✗]" | sed 's/^/     /'; fail=$((fail+1)); fi
  rm -rf "$dst"
}
plant no2x       "① DPR2" tokens/hairline.css $'@media (min-resolution: 2dppx) {\n  :root { --dr-hairline: .5px; }\n}' ""
plant no3x       "⑤ DPR3" tokens/hairline.css $'@media (min-resolution: 3dppx) {\n  :root { --dr-hairline: calc(1px / 3); }\n}' ""
plant insetlit   "④ DPR1" components/layout.css $'inset: var(--dr-hairline);\n  z-index: -1;' $'inset: .5px;\n  z-index: -1;'
plant afterinset "④ DPR1" components/layout.css $'  inset: 0;\n  border: var(--dr-hairline) solid var(--dr-line-strong);' $'  inset: var(--dr-hairline);\n  border: var(--dr-hairline) solid var(--dr-line-strong);'
plant card1px    "② DPR2" components/layout.css $'  border: var(--dr-hairline) solid var(--dr-line);\n  border-radius: var(--dr-radius-card);' $'  border: 1px solid var(--dr-line);\n  border-radius: var(--dr-radius-card);'
plant lastrow    "② DPR1" components/layout.css '.dr-list__row:last-child { border-bottom: 0; }' ''
plant ruleashair "③ DPR2" components/layout.css 'border-bottom: var(--dr-rule) solid var(--dr-line);' 'border-bottom: var(--dr-hairline) solid var(--dr-line);'
plant shadowlit  "⑥ DPR1" components/layout.css 'inset 0 0 0 var(--dr-hairline) var(--dr-line-strong)' 'inset 0 0 0 .5px var(--dr-line-strong)'
plant shadowlay  "⑥ DPR1" components/layout.css 'box-shadow: inset 0 0 0 var(--dr-hairline) var(--dr-line-strong);' 'border: var(--dr-hairline) solid var(--dr-line-strong);'
plant ringpad    "⑦ DPR2" components/layout.css '  padding: var(--dr-hairline);' '  padding: 1px;'
plant noforced   "⑧ DPR2" components/layout.css $'  :root { --dr-hairline: 1px; }\n' ''
plant lightctrl  "⑨"      tokens/colors.css '--dr-line-control: #8a8f98;' '--dr-line-control: #c4c6ca;'
plant literal    "⑩"      components/layout.css '  border: var(--dr-hairline) solid var(--dr-line-control);' '  border: 0.5px solid var(--dr-line-control);'
plant focushair  "⑪ DPR1" components/layout.css 'outline: 2px solid var(--dr-focus);' 'outline: var(--dr-hairline) solid var(--dr-focus);'
plant overlap    "⑫"      components/layout.css 'inline-size: 24px; block-size: 24px;' 'inline-size: 24px; block-size: 24px; margin-left: -60px;'
plant anyweight  "⑬"      components/components.bundle.js 'if (WEIGHTS.indexOf(w) < 0) throw' 'if (false) throw'
echo "── baseline"
if node scripts/_dr-claims-2026-11-17.mjs >/tmp/_tmp-dr-base.txt 2>&1; then echo "✅ baseline 全綠（$(tail -1 /tmp/_tmp-dr-base.txt)）"; pass=$((pass+1)); else echo "🔴 baseline 不綠"; cat /tmp/_tmp-dr-base.txt; fail=$((fail+1)); fi
echo "負向控制 $pass/$((pass+fail))"
[ "$fail" -eq 0 ]
