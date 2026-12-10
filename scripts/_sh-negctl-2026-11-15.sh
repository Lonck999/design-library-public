#!/usr/bin/env bash
# _sh-negctl-2026-11-15.sh — sticker-halo 負向控制：每個植入必須讓預期那條主張變紅，baseline 必須全綠
# 植入用 _tc-plant-2026-11-09.py（old 必須恰好出現 1 次，否則算植入失敗 —— G-208）
# 讀主張腳本最後一行 REDS=,1,5,；沒有 REDS 行＝崩了＝判失敗（G-204②）
# 🔴 改元件「輸出字串」的植入一律重建 kit 後才量（G-206②）
# 用法：~/.hermes/hermes-agent/venv/bin/python ~/.hermes/scripts/code_freeze_guard.py --watch . -- bash scripts/_sh-negctl-2026-11-15.sh
cd "$(dirname "$0")/.." || exit 1
SRC=bundles/sticker-halo
TMP=bundles/_tmp-sh-neg
PASS=0; TOTAL=0

run() { # name expect file old new [rebuild]
  local name="$1" expect="$2" file="$3" old="$4" new="$5" rebuild="$6"
  rm -rf "$TMP"; cp -R "$SRC" "$TMP"
  TOTAL=$((TOTAL+1))
  if [ "$name" != "baseline" ]; then
    if ! python3 scripts/_tc-plant-2026-11-09.py "$TMP/$file" "$old" "$new"; then echo "✗ ${name} 植入失敗（找不到原字串或不唯一）"; return; fi
    if [ "$rebuild" = "kit" ]; then node scripts/_sh-kit-2026-11-15.mjs _tmp-sh-neg >/dev/null || { echo "✗ ${name} kit 重建失敗"; return; }; fi
  fi
  local reds; reds=$(node scripts/_sh-claims-2026-11-15.mjs _tmp-sh-neg 2>&1 | grep '^REDS=' | sed 's/^REDS=//')
  if [ -z "$reds" ]; then echo "✗ ${name} → 主張腳本沒有輸出 REDS（崩了？）"; return; fi
  if [ "$name" = "baseline" ]; then
    if [ "$reds" = "," ]; then PASS=$((PASS+1)); echo "✓ baseline 全綠"; else echo "✗ baseline 紅 ${reds}"; fi
  else
    if echo "$reds" | grep -q ",$expect,"; then PASS=$((PASS+1)); echo "✓ ${name} → 紅 ${reds}（預期含 ${expect}）"; else echo "✗ ${name} → 紅 ${reds}（預期含 ${expect}）"; fi
  fi
}

run baseline "" styles.css "" ""
# ① 光暈寫成 px（1280 寬剛好對，390 寬根字級變 17 就歪）
run pxwidth     "1"  tokens/halo.css "  --sh-halo-w:      0.21em;" "  --sh-halo-w:      11.8125px;"
# ① 兩組寬度合成一組（大標題也用 0.21）
run onewidth    "1"  tokens/halo.css "  --sh-halo-w-puff: 0.1833em;" "  --sh-halo-w-puff: 0.21em;"
# ② 元件直接寫 px 描邊
run literal     "2"  components/layout.css "  -webkit-text-stroke-width: var(--sh-halo-w-puff);" "  -webkit-text-stroke-width: 12px;"
# ③ 🔴 墨色層拿掉（只剩被描邊撐胖的剪影；naive 版另由例頁中欄量）
#    ⚠ 11-15 第一版植入改的是「底層填色 → 墨色」：畫面完全不變（::before 墨色層照樣蓋在原位）⇒ 那行在有 ::before 時是冗餘的，
#      只有 ⑦ 紅（⑦ 當時拿底層填色當光暈，量錯東西，已改成描邊色）。真正的壞法是「沒有墨色層」。
run nolayer     "3"  components/layout.css '  content: attr(data-text) / "";' '  content: none;'
# ③ 墨色層也帶描邊（::before 沒歸 0 ⇒ 墨色字也被撐胖）
run beforestroke "3" components/layout.css "  -webkit-text-stroke-width: 0;
  color: var(--sh-ink);" "  color: var(--sh-ink);"
# ③ 墨色層沒對齊（inset 掉了 ⇒ 錯位）
run misalign    "3"  components/layout.css "  position: absolute;
  inset: 0;
  -webkit-text-stroke-width: 0;" "  position: absolute;
  inset: .12em 0 0 .12em;
  -webkit-text-stroke-width: 0;"
# ④ 卡片光暈色改成頁面紫（光暈還在，但不再是卡片底色 ⇒ 挖不出卡片色剪影）
run cardhalo    "4"  components/layout.css "  --sh-halo: var(--sh-cream);
}" "  --sh-halo: var(--sh-page);
}"
# ⑤ ::before 照原站 attr() 不帶替代文字 ⇒ 名稱念兩次
run altmissing  "5"  components/layout.css '  content: attr(data-text) / "";' '  content: attr(data-text);'
# ⑥ forced-colors 區塊拿掉
run noforced    "6"  components/layout.css "@media (forced-colors: active) {
  .sh-puffy, .sh-puffy--puff { -webkit-text-stroke-width: 0; }
  .sh-puffy::before { content: none; }
}" ""
# ⑦ 按鈕照原站奶油字（2.32:1）
run btncream    "7"  components/layout.css "  color: var(--sh-ink-dark);           /* 🔴" "  color: var(--sh-cream);           /* 🔴"
# ⑦ deep 墨色換成原站粉墨 #FF7BF5（2.19:1）
run pinkink     "7"  components/layout.css ".sh-puffy[data-ink=\"deep\"]  { --sh-ink: var(--sh-page-2); }" ".sh-puffy[data-ink=\"deep\"]  { --sh-ink: var(--sh-pink-ink); }"
# ⑧ ink 不再驗證
run inkany      "8"  components/components.bundle.js '    if (INKS.indexOf(ink) < 0) throw new Error("ink 只能是：" + INKS.join("／"));' '    /* 不驗證 */'
# ⑧ data-text 允許外部另給（與可見文字脫鉤）—— 要重建 kit
run dtextfree   "8"  components/components.bundle.js "'\" data-text=\"' + esc(t) + '\"'" "'\" data-text=\"' + esc(c.dataText || t.toUpperCase()) + '\"'" kit

rm -rf "$TMP"
echo ""
echo "${PASS}/${TOTAL}"
[ "$PASS" = "$TOTAL" ]
