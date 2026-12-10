#!/usr/bin/env bash
# _hm-negctl-2026-11-16.sh — hairline-mark 主張腳本的負向控制
# 每個植入（取代所有出現處 —— 暗色值在 media 與 [data-theme] 各一份，只改一份會漏）：複製 bundle 到 /tmp/_tmp-hmneg（不寫進 repo，code_freeze_guard 才不會判作廢）-<名>/ → 改一處 → 跑 _hm-claims → 必須「在預期那條」變紅 → 刪掉副本
# 最後 baseline（未改）必須全綠。
# 用法：bash scripts/_hm-negctl-2026-11-16.sh    （建議包 code_freeze_guard.py --watch .）
set -u
cd "$(dirname "$0")/.."
SRC=bundles/hairline-mark
pass=0; fail=0
plant() { # $1 名稱  $2 預期紅的主張號（①..⑨）  $3 檔案（相對 bundle） $4 python 取代：舊字串  $5 新字串
  local name=$1 want=$2 file=$3 old=$4 new=$5
  local dst=/tmp/_tmp-hmneg-${name}
  rm -rf "$dst"; cp -R "$SRC" "$dst"
  local n
  n=$(OLD="$old" NEW="$new" F="$dst/$file" python3 -c 'import os;p=os.environ["F"];s=open(p).read();o=os.environ["OLD"];c=s.count(o);open(p,"w").write(s.replace(o,os.environ["NEW"]));print(c)')
  if [ "$n" -lt 1 ]; then echo "🔴 ${name}：植入沒生效（找不到字串）"; fail=$((fail+1)); rm -rf "$dst"; return; fi
  # 🔴 例頁是元件產生的靜態 HTML —— 動到 JS 的植入不重產例頁，量到的是舊 markup（第一輪 staraloud 因此全綠）
  node scripts/_hm-kit-2026-11-16.mjs "$dst" >/dev/null || { echo "🔴 ${name}：重產例頁失敗"; fail=$((fail+1)); rm -rf "$dst"; return; }
  local out; out=$(node scripts/_hm-claims-2026-11-16.mjs "$dst" 2>&1)
  if echo "$out" | grep -q "^✗ $want"; then echo "✅ ${name} → $want 紅"; pass=$((pass+1));
  else echo "🔴 ${name}：預期 $want 紅，實際："; echo "$out" | grep "^[✓✗]" | sed 's/^/     /'; fail=$((fail+1)); fi
  rm -rf "$dst"
}
# emwidth：第一版植在 entry（0.0357em×22.4＝0.8px，entry 字級兩寬固定）⇒ 跟原值等價、全綠 —— 改植在流體的 display
plant emwidth   ① tokens/stroke.css   "--hm-stroke-display: 1.5px;"  "--hm-stroke-display: 0.0268em;"
plant flat      ② tokens/stroke.css   "--hm-stroke-ornament: 0.6px;" "--hm-stroke-ornament: 1.5px;"
plant literal   ③ components/layout.css "-webkit-text-stroke: var(--hm-stroke-display) var(--hm-outline);" "-webkit-text-stroke: 1.5px var(--hm-outline);"
plant solid     ④ components/layout.css "color: transparent;             /* 🔴 空心" "color: var(--hm-ink);             /* 🔴 空心"
# darkink：兩處暗色 --hm-outline（media 內帶註解、[data-theme] 內不帶）都改；只用值的前綴才會兩處都命中
plant darkink   ⑤ tokens/colors.css   "--hm-outline:   var(--hm-muted);" "--hm-outline:   var(--hm-ink);"
plant staraloud ⑥ components/components.bundle.js "'\" aria-hidden=\"true\">*</span>';" "'\">*</span>';"
plant noforced  ⑦ components/layout.css "@media (forced-colors: active) {
  /* 特異性" "@media (forced-colors: none) {
  /* 特異性"
# faintline：第一版字串帶 4 格縮排，只命中 media 那份；[data-theme] 那份 2 格 ⇒ 例頁量的那份沒改到
plant faintline ⑧ tokens/colors.css   "#B5A898" "#4A4038"
# redtext：暗色專案名退回原站 #D44030（3.95）
plant redtext   ⑧ tokens/colors.css   "#E05A48" "#D44030"
plant anysize   ⑨ components/components.bundle.js "if (SIZES.indexOf(size) < 0) throw" "if (false) throw"
echo "── baseline"
if node scripts/_hm-claims-2026-11-16.mjs >/tmp/_tmp-hm-base.txt 2>&1; then echo "✅ baseline 全綠"; pass=$((pass+1)); else echo "🔴 baseline 不綠"; cat /tmp/_tmp-hm-base.txt; fail=$((fail+1)); fi
echo "負向控制 $pass/$((pass+fail))"
[ "$fail" -eq 0 ]
