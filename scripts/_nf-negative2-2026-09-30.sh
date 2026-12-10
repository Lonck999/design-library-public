#!/usr/bin/env bash
# _nf-negative2-2026-09-30.sh — verify-forced-colors.mjs 的負向控制
#
# 🔴 這一支存在的唯一理由：
#    `_nf-negative-2026-09-30.sh` 證明既有三關對這類 bug **全部 MISS**。
#    新寫的 verify-forced-colors.mjs 必須把那三個抓回來，
#    否則它只是又一個「全綠但什麼都沒驗」的腳本。
#
# 🔴 修完偵測腳本不可只看它變綠 —— 那正是它壞掉時在做的事。
#    要植入 bug → 跑 → 還原 → 再跑，兩個方向都測。
set -u
cd "$(dirname "$0")/.."
CSS=bundles/nhs-forced/components/components.css
BAK=/tmp/nf2-components-$$.css
cp "$CSS" "$BAK"
echo "備份 → $BAK"
restore() { cp "$BAK" "$CSS"; }
trap restore EXIT

check() {
  tag="$1"; expect="$2"      # expect = catch | pass
  out=$(node scripts/verify-forced-colors.mjs nhs-forced 2>&1); rc=$?
  if [ "$rc" != "0" ]; then
    if [ "$expect" = "catch" ]; then echo "  [OK]   ${tag}：被抓到了"
    else echo "  [FAIL] ${tag}：不該報錯卻報錯了"; echo "$out" | sed 's/^/         /'; fi
  else
    if [ "$expect" = "pass" ]; then echo "  [OK]   ${tag}：正確通過"
    else echo "  [FAIL] ${tag}：**沒抓到** —— 這個 bug 會靜默出貨"; fi
  fi
}

echo
echo "=== 基準（未植入，應該通過）==="
check "基準" pass

echo
echo "=== 植入1：拿掉按鈕的透明邊框 ==="
echo "    （既有三關 MISS。高對比下按鈕失去外框，一般模式毫無變化）"
perl -0pi -e 's/border: var\(--nf-edge\) solid transparent;/border: 0 solid transparent;/g' "$CSS"
grep -q 'border: 0 solid transparent;' "$CSS" && echo "    植入生效" || { echo "    植入沒生效，本項作廢"; }
check "植入1" catch
restore

echo
echo "=== 植入2：拿掉 forced-colors 區塊裡的 ButtonBorder ==="
echo "    🔴 這一項的預期是 pass，不是 catch —— 理由見下方。"
echo "    實測發現：Chrome 在 forced-colors 下會把**透明邊框也換成系統色**，"
echo "    所以拿掉 border-color: ButtonBorder 之後邊框照樣可見（實測 2px 白）。"
echo "    → 那不是 bug，是瀏覽器本來就會做的事。作者真正的貢獻是"
echo "      「border-width > 0」這個幾何（植入1 測的正是它），不是那行顏色。"
echo "    ⚠ 本項保留在這裡，是為了記住「我以為的 bug 其實不是 bug」——"
echo "      把它改成 catch 會逼 verify-forced-colors 去驗一件不成立的事。"
perl -0pi -e 's/    border-color: ButtonBorder;/    \/* border-color removed *\//' "$CSS"
grep -q 'border-color removed' "$CSS" && echo "    植入生效" || echo "    植入沒生效，本項作廢"
check "植入2" pass
restore

echo
echo "=== 植入3：焦點環改用 box-shadow ==="
echo "    （既有三關 MISS。高對比下焦點完全消失 —— 鍵盤使用者唯一的訊號）"
perl -0pi -e 's/    outline: var\(--nf-focus-width\) solid Highlight;\n    outline-offset: var\(--nf-focus-offset\);\n    box-shadow: none;/    box-shadow: 0 0 0 4px Highlight;\n    outline: none;/' "$CSS"
grep -q 'box-shadow: 0 0 0 4px Highlight;' "$CSS" && echo "    植入生效" || echo "    植入沒生效，本項作廢"
check "植入3" catch
restore

echo
echo "=== 植入4：卡片拿掉隱形邊框 ==="
echo "    （既有三關 MISS。高對比下卡片整個消失）"
perl -0pi -e 's/  border: 1px solid transparent;     \/\* ← 隱形邊界，見上方說明 \*\//  \/* removed *\//' "$CSS"
perl -0pi -e 's/  \.nf-card,\n  \.nf-panel,\n  \[data-comp="card"\],\n  \[data-comp="panel"\] \{\n    border-color: CanvasText;/  .nf-card,\n  .nf-panel,\n  [data-comp="card"],\n  [data-comp="panel"] {\n    border-color: transparent;/' "$CSS"
grep -q '/\* removed \*/' "$CSS" && echo "    植入生效" || echo "    植入沒生效，本項作廢"
check "植入4" catch
restore

echo
echo "=== 還原後複驗（必須回到通過）==="
check "還原" pass

echo
echo "判讀：任何一項 [FAIL] 都代表 verify-forced-colors.mjs 沒有鑑別力，不可出貨。"
