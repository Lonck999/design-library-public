#!/usr/bin/env bash
# _ft-negctl-2026-11-14.sh — flyover-tier 負向控制：每個植入必須讓預期那條主張變紅，baseline 必須全綠
# 植入用 _tc-plant-2026-11-09.py（old 必須恰好出現 1 次，否則算植入失敗 —— G-208）
# 讀主張腳本最後一行 REDS=,1,5,；沒有 REDS 行＝崩了＝判失敗（G-204②）
# 🔴 改元件「輸出字串」的植入一律重建 kit 後才量（G-206②）
# 用法：~/.hermes/hermes-agent/venv/bin/python ~/.hermes/scripts/code_freeze_guard.py --watch . -- bash scripts/_ft-negctl-2026-11-14.sh
cd "$(dirname "$0")/.." || exit 1
SRC=bundles/flyover-tier
TMP=bundles/_tmp-ft-neg
PASS=0; TOTAL=0

run() { # name expect file old new [rebuild]
  local name="$1" expect="$2" file="$3" old="$4" new="$5" rebuild="$6"
  rm -rf "$TMP"; cp -R "$SRC" "$TMP"
  TOTAL=$((TOTAL+1))
  if [ "$name" != "baseline" ]; then
    if ! python3 scripts/_tc-plant-2026-11-09.py "$TMP/$file" "$old" "$new"; then echo "✗ ${name} 植入失敗（找不到原字串或不唯一）"; return; fi
    if [ "$rebuild" = "kit" ]; then node scripts/_ft-kit-2026-11-14.mjs _tmp-ft-neg >/dev/null || { echo "✗ ${name} kit 重建失敗"; return; }; fi
  fi
  local reds; reds=$(node scripts/_ft-claims-2026-11-14.mjs _tmp-ft-neg 2>&1 | grep '^REDS=' | sed 's/^REDS=//')
  if [ -z "$reds" ]; then echo "✗ ${name} → 主張腳本沒有輸出 REDS（崩了？）"; return; fi
  if [ "$name" = "baseline" ]; then
    if [ "$reds" = "," ]; then PASS=$((PASS+1)); echo "✓ baseline 全綠"; else echo "✗ baseline 紅 ${reds}"; fi
  else
    if echo "$reds" | grep -q ",$expect,"; then PASS=$((PASS+1)); echo "✓ ${name} → 紅 ${reds}（預期含 ${expect}）"; else echo "✗ ${name} → 紅 ${reds}（預期含 ${expect}）"; fi
  fi
}

run baseline "" styles.css "" ""
# ① 有人把階「整理成等距」（flyover 改回跟 Bootstrap 一樣排在最低）
run flyoverlow   "1"  tokens/stack.css "  --ft-z-flyover:      1500;" "  --ft-z-flyover:      1000;"
# ② 元件寫回數字字面值（值一樣，只是不走 token）
run literal      "2"  components/layout.css "position: fixed; z-index: var(--ft-z-modal);" "position: fixed; z-index: 1300;"
# ③ dialog 調到 flyover 之上（「對話框當然最上面」的直覺）——選單被關在 dialog 下面
run modalhigh    "3"  tokens/stack.css "  --ft-z-modal:        1300;" "  --ft-z-modal:        1600;"
# ④ scrim 自己挑數字（看起來合理，但壓不過 appHeader）
run scrimfixed   "4"  tokens/stack.css "  --ft-z-scrim: calc(var(--ft-z-drawer) - 1);" "  --ft-z-scrim: 1050;"
# ⑤ 🔴 別名被元件自己宣告 ⇒ 實例設的別名被蓋掉（右格回 1500）
run aliasdecl    "5"  components/layout.css ".ft-overlay {
  position: absolute;" ".ft-overlay {
  --ftOverlay-zIndex: var(--ft-z-flyover);
  position: absolute;"
# ⑥⑦ 選取格不升層（下緣那 1px 被下一格 hover 底蓋掉）
run noselz       "6"  components/layout.css "  z-index: var(--ft-z-default);                          /* 原站" "  /* 拿掉 */                          /* 原站"
# ⑦ 例頁右欄反事實失效（兩欄長一樣）
run zoomsame     "7"  examples/ui-kit.html ' style="--ft-z-default:auto"' ''
# ⑧ tooltip 掉到 popout（不再蓋過 toast）
run ttlow        "8"  components/layout.css "z-index: var(--ftTooltip-zIndex, var(--ft-z-flyover));" "z-index: var(--ftTooltip-zIndex, var(--ft-z-popout));"
# ⑨ 暗色 accent-fg 退回淺色值（暗底上不夠亮）—— 只壞一部分：主題機制仍在
run darkfg       "9"  tokens/colors.css "  --ft-fg:            #FFFFFF;" "  --ft-fg:            #3A4148;"
# ⑩ 把階搬到 :root（看起來更「全域」，但巢狀 provider 不能整段改寫、html 上改會生效）
run onroot       "10" tokens/stack.css ".ft-provider {
  /* 段一：元件內 */" ":root {
  /* 段一：元件內 */"
# ⑪ 元件輸出 inline z-index（要重建 kit）
run inlinez      "11" components/components.bundle.js "'<div class=\"ft-toast\" role=\"status\">'" "'<div class=\"ft-toast\" role=\"status\" style=\"z-index:1401\">'" kit
# ⑪ zAlias 不再驗證（任何字串都收）
run aliasany     "11" components/components.bundle.js '    if (TIERS.indexOf(t) < 0) throw new Error("zAlias 只能指向既有的階：" + TIERS.join("／"));' '    /* 不驗證 */'
# ⑫ 實心鈕底改用較亮的 hover 色（白字不到 AA）
run lowcontrast  "12" tokens/colors.css "  --ft-accent:        #1B7F9E;" "  --ft-accent:        #4CA1C2;"
# ③ 選單 position 變 static（z-index 全部失效、而且不報錯）
run staticov     "3"  components/layout.css ".ft-overlay {
  position: absolute;" ".ft-overlay {
  position: static;"

rm -rf "$TMP"
echo ""
echo "${PASS}/${TOTAL}"
[ "$PASS" = "$TOTAL" ]
