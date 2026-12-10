#!/usr/bin/env bash
# _hw-negctl-2026-11-06.sh — hairline-wrap 負向控制
# 每個植入：複製 bundle 到 /tmp → python 精確替換一處（先確認命中 count==1）→ 跑 _hw-claims →
#           必須紅，且**紅的是預期那一條**（G-147）。主張腳本崩潰或沒摘要行 ⇒ 判失敗（G-204②）。
#           最後跑一次未植入的基準必須全綠。
# 🔴 植入只寫 /tmp 副本；不碰 bundles/hairline-wrap（記憶：背景驗證中不改受測檔）
# 用法：bash scripts/_hw-negctl-2026-11-06.sh
set -u
cd "$(dirname "$0")/.." || exit 1
SRC=bundles/hairline-wrap
PASS=0; FAIL=0

plant() {   # name file old new expect
  local name="$1" file="$2" old="$3" new="$4" expect="$5"
  local d; d=$(mktemp -d /tmp/_tmp-hwneg-XXXX)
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
  local out; out=$(BUNDLE_DIR="$d" node scripts/_hw-claims-2026-11-06.mjs 2>&1); local rc=$?
  if [ "$rc" -eq 2 ] || ! printf '%s\n' "$out" | grep -qE '^[0-9]+/[0-9]+ 成立'; then
    echo "✗ ${name} → 主張腳本崩潰（rc=${rc}，沒有摘要行）：$(printf '%s\n' "$out" | grep -m1 -E 'uncaught|unhandled|Error')"; FAIL=$((FAIL+1)); rm -rf "$d"; return
  fi
  local red; red=$(printf '%s\n' "$out" | grep -E '^[0-9]+/[0-9]+' | sed -n 's/.*紅：//p')
  if printf '%s' " $red " | grep -q " $expect "; then
    echo "✓ ${name} → 紅在 [${red}]（預期含 ${expect}）"; PASS=$((PASS+1))
  else
    echo "✗ ${name} → 紅在 [${red:-無}]，預期 ${expect}"; FAIL=$((FAIL+1))
  fi
  rm -rf "$d"
}

F=tokens/fragment.css
# ② 連結底線加模糊（原站 _hw-pixels ③ 的同一個植入）—— clone/slice 從此看得出差別，「空宣告」主張必須紅
plant linkblur $F '  box-shadow: 0 1.5px 0 var(--hw-primary, #4242FA);
  transition' '  box-shadow: 0 1.5px 3px var(--hw-primary, #4242FA);
  transition' '②'
# ② 連結加左右 padding（_hw-pixels ④）
plant linkpad $F '  text-decoration: none;
  box-shadow: 0 1.5px 0' '  text-decoration: none;
  padding-inline: 4px;
  box-shadow: 0 1.5px 0' '②'
# ② 底線改回 text-decoration（最常見的「其實不用陰影」寫法）
plant textdeco $F '  color: inherit;
  font-weight: var(--hw-weight-medium, 500);
  text-decoration: none;' '  color: inherit;
  font-weight: var(--hw-weight-medium, 500);
  text-decoration: underline;' '②'
# ③ code 拿掉 clone
plant codenoclone $F '  border-radius: var(--hw-radius-chip, 3px);
  -webkit-box-decoration-break: clone;
  box-decoration-break: clone;' '  border-radius: var(--hw-radius-chip, 3px);' '③'
# ④ 命中環拿掉 clone
plant hitnoclone $F '  padding: 0 2px;
  -webkit-box-decoration-break: clone;
  box-decoration-break: clone;' '  padding: 0 2px;' '④'
# ⑤ hover 不讓底線消失
plant nohover $F '.hw-prose a:not(.hw-btn):not(.hw-skip):hover {
  box-shadow: 0 0 0 transparent;' '.hw-prose a:not(.hw-btn):not(.hw-skip):hover {
  box-shadow: 0 1.5px 0 var(--hw-primary);' '⑤'
# ⑥ 今晚真踩過的：:has(> code) 規則少了 :not() 鏈 ⇒ 特異度輸給主規則
plant hasweak $F '.hw-prose a:not(.hw-btn):not(.hw-skip):has(> code) {' '.hw-prose a:has(> code) {' '⑥'
# ⑦ callout 寫一條專屬的連結規則（而不是只換變數）
plant calloutrule $F '.hw-callout > :first-child { margin-top: 0; }' '.hw-callout--warning a { box-shadow: 0 1.5px 0 #CC7000; }
.hw-callout > :first-child { margin-top: 0; }' '⑦'
# ⑦ warning 忘了重設 --hw-primary（底線不換色）
plant warnnoaccent $F '.hw-callout--warning { --hw-primary: var(--hw-warning-accent); ' '.hw-callout--warning { ' '⑦'
# ⑧ kbd 寫 box-decoration-break（inline-block 上的空宣告，clone-mark 原站同型）
plant kbdclone $F '  border-radius: 3px 3px 5px 5px;
  background-color' '  border-radius: 3px 3px 5px 5px;
  box-decoration-break: clone;
  background-color' '⑧'
# ⑨ 拿掉 data-color-mode 強制深色
plant noattr tokens/colors.css ':root[data-color-mode="dark"]  { color-scheme: dark; }' '' '⑨'
# ⑩ warning 底線照抄原站 dark 的 warning-500（淺色奶油底上 1.6）—— 原站 light 特地換深一階，抄錯就是這個
plant warnlight tokens/colors.css '--hw-warning-accent: light-dark(#CC7000, #FFAA00);' '--hw-warning-accent: light-dark(#FF9D00, #FFAA00);' '⑩'
# ⑩ hero 底上的底線：把 primary 換成原站 decorative 天藍（hero 底上 < 3）
plant herosky tokens/colors.css '--hw-primary:     light-dark(#4242FA, #809FFF);' '--hw-primary:     light-dark(#63BCE9, #809FFF);' '⑩'
# ⑪ forced-colors 拿掉連結那行
plant noforced $F '  .hw-link, .hw-prose a:not(.hw-btn):not(.hw-skip) { text-decoration: underline; color: LinkText; }' '' '⑪'
# ⑫ 今晚真踩過的：reduced-motion 少了 :not() 鏈
plant rmweak $F '  .hw-link, .hw-prose a:not(.hw-btn):not(.hw-skip) { transition: none; }   /*' '  .hw-link, .hw-prose a { transition: none; }   /*' '⑫'
# ⑬ print 拿掉
plant noprint $F '  .hw-link, .hw-prose a:not(.hw-btn):not(.hw-skip) { box-shadow: none; text-decoration: underline; transition: none; }' '' '⑬'
# ⑭ code 晶片 padding 改 0（clone 仍在但每段沒東西可複製）
plant codepad0 $F '  letter-spacing: -.5px;
  padding: 2px 6px;' '  letter-spacing: -.5px;
  padding: 2px 0;' '⑭'
# ⑮ 偷塞 @font-face（零載入被破壞）
plant fontface tokens/scale.css ':root {
  --hw-font:' '@font-face { font-family: Wotfard; src: local("Helvetica"); }
:root {
  --hw-font:' '⑮'

echo
echo "── 基準（未植入）必須全綠 ──"
if node scripts/_hw-claims-2026-11-06.mjs >/dev/null 2>&1; then echo "✓ baseline 全綠"; PASS=$((PASS+1)); else echo "✗ baseline 不綠"; FAIL=$((FAIL+1)); fi
echo
echo "${PASS}/$((PASS+FAIL)) 負向控制通過"
[ "$FAIL" -eq 0 ]
