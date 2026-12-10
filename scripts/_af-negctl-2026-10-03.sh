#!/usr/bin/env bash
# 2026-10-03 負向控制：_af-usable 真的抓得到 bug 嗎？
#
# 🔴 26/26 全綠也可能是「斷言量錯目標」。所以逐一植入**真的會犯的** bug，
#    每個都必須讓它變紅；還原後必須回到全綠。
#    「該響時響」與「不該響時靜默」兩個方向都要測（少了後者
#    「永遠都響」也會看起來很健康）。
#
# ⚠ 還原方式是「逐檔從備份複製回來」，不是「把值設成某個數」。

set -u
cd "$(dirname "$0")/.." || exit 1

BUNDLE=bundles/anchor-follow
BACKUP=$(mktemp -d /tmp/af-negctl-XXXXXX)
cp -R "$BUNDLE" "$BACKUP/orig"

restore() { rm -rf "$BUNDLE"; cp -R "$BACKUP/orig" "$BUNDLE"; }
trap 'restore; rm -rf "$BACKUP"' EXIT

run() { node scripts/_af-usable-2026-10-03.mjs > /tmp/af-negctl-out.txt 2>&1; echo $?; }

# 🔴 數「真的宣告」而不是「字串出現過」—— 註解裡也會寫同一個屬性名
decl() { grep -cE "^[[:space:]]+$1[[:space:]]*:" "$2"; }

pass=0; fail=0
expect() {  # expect <期望exit> <說明> <實得exit>
  local want name got
  want="$1"; name="$2"; got="$3"
  if [ "$got" = "$want" ]; then
    echo "  ok   ${name}（exit=${got}）"; pass=$((pass+1))
  else
    echo "  FAIL ${name}（期望 exit=${want}，實得 ${got}）"; fail=$((fail+1))
    grep -E "FAIL" /tmp/af-negctl-out.txt | head -3 | sed 's/^/        /'
  fi
}

echo "=== 基準：未植入時必須全綠 ==="
# 🔴 先確認基準乾淨（用 git status 判，不用 git diff --quiet
#    —— 後者對未追蹤檔案永遠回 0）
if [ -n "$(git status --porcelain "$BUNDLE" | grep -v '^??')" ]; then
  echo "  ⚠ bundle 有未提交的修改，基準仍可跑但請注意"
fi
expect 0 "基準全綠" "$(run)"

echo
echo "=== 植入 1：拿掉 position-anchor（只寫一半 → 孤兒錨點）==="
# 真的會犯：寫了 anchor-name 忘了 position-anchor，浮層安靜退回一般定位
before=$(grep -c 'position-anchor: var(--af-anchor-target);' "$BUNDLE/components/anchor.css")
[ "$before" = "1" ] || { echo "  ⚠ 植入點找不到或不唯一（找到 ${before} 處），跳過"; }
perl -0pi -e 's/  position-anchor: var\(--af-anchor-target\);\n//' "$BUNDLE/components/anchor.css"
after=$(grep -c 'position-anchor: var(--af-anchor-target);' "$BUNDLE/components/anchor.css")
if [ "$after" = "0" ]; then expect 1 "植入生效且被抓到" "$(run)"
else echo "  FAIL 植入沒生效"; fail=$((fail+1)); fi
restore

echo
echo "=== 植入 2：拿掉退路（position-try-fallbacks 整段刪掉）==="
# 宣告跨三行（屬性名一行、值兩行），所以要吃到分號為止
# 🔴 驗植入是否生效時**不能用 grep -q '屬性名'** —— 這些檔案的註解裡
#    也寫著同一個字串（anchor.css 頭段就在解釋 position-try），
#    於是「刪掉了但註解還在」會被誤判成「植入沒生效」。
#    判準改成：數**宣告**（行首空白 ＋ 屬性名 ＋ 冒號）。
perl -0pi -e 's/  position-try-fallbacks:[^;]*;\n//s' "$BUNDLE/components/anchor.css"
if [ "$(decl 'position-try-fallbacks' "$BUNDLE/components/anchor.css")" = "0" ]; then
  expect 1 "植入生效且被抓到" "$(run)"
else echo "  FAIL 植入沒生效（fallbacks 宣告還在）"; fail=$((fail+1)); fi
restore

echo
echo "=== 植入 3：token 名字拼錯（--af-base-100 → --af-base-1OO）==="
# 真的會犯：改名字時漏改一處，var() 靜默回退、畫面只是「怪怪的」
perl -pi -e 's/--af-base-100:/--af-base-1OO:/ if $. < 200' "$BUNDLE/tokens/colors.css"
if grep -q -- '--af-base-1OO' "$BUNDLE/tokens/colors.css"; then
  expect 1 "植入生效且被抓到" "$(run)"
else echo "  FAIL 植入沒生效"; fail=$((fail+1)); fi
restore

echo
echo "=== 植入 4：拿掉 position-area（整個座標系失效）==="
# 🔴 初版這裡植入的是「inset: auto → inset: 0」，並斷言它會壞。
#    實測**完全不會**（座標一個像素都沒變，理由寫在 anchor.css）——
#    那是我拿推測當事實，不是測試的鑑別力不足。
#    換成真正會壞的：把唯一那條 position-area 拿掉。
perl -0pi -e 's/^  position-area: var\(--af-anchor-v[^;]*;\n//ms' "$BUNDLE/components/anchor.css"
# ⚠ 兩個陷阱：① `position-area` 也出現在 4 個 @position-try 區塊
#    ② 註解裡（本檔第 11 行）也有一份縮排的同字串。
#    所以判準是「**行首剛好兩個空白** ＋ 屬性 ＋ 兩軸變數」= 真宣告。
if [ "$(grep -cE '^  position-area:[[:space:]]*var\(--af-anchor-v' "$BUNDLE/components/anchor.css")" = "0" ]; then
  expect 1 "植入生效且被抓到" "$(run)"
else echo "  FAIL 植入沒生效"; fail=$((fail+1)); fi
restore

echo
echo "=== 植入 5：深色主題整段刪掉（雙主題失效）==="
perl -0pi -e 's/\[data-theme="dark"\] \{.*?\n\}\n//s' "$BUNDLE/tokens/colors.css"
if ! grep -q '^\[data-theme="dark"\] {' "$BUNDLE/tokens/colors.css"; then
  expect 1 "植入生效且被抓到" "$(run)"
else echo "  FAIL 植入沒生效"; fail=$((fail+1)); fi
restore

echo
echo "=== 植入 6：拿掉 Outfit 的 @font-face（字型 404）==="
if [ -f "$BUNDLE/tokens/fonts.css" ]; then
  # 🔴 區塊跨多行，必須用 -0（整檔）＋ /s；初版漏了 /s 的非貪婪配對
  perl -0pi -e 's/\@font-face\s*\{.*?\}//gs' "$BUNDLE/tokens/fonts.css"
  # ⚠ 同樣不能用 grep -q '@font-face'：本檔註解裡寫著
  #    「原站 CSS 裡有 274 個 @font-face」。只數**行首**的 at-rule。
  if [ "$(grep -cE '^@font-face' "$BUNDLE/tokens/fonts.css")" = "0" ]; then
    expect 1 "植入生效且被抓到" "$(run)"
  else echo "  FAIL 植入沒生效"; fail=$((fail+1)); fi
fi
restore

echo
echo "=== 還原後必須回到全綠（不該響時要靜默）==="
# 🔴 逐檔比對快照，不是「設成某個值」
if diff -r "$BACKUP/orig" "$BUNDLE" > /tmp/af-negctl-diff.txt 2>&1; then
  echo "  ok   還原後與快照逐檔一致"
  pass=$((pass+1))
else
  echo "  FAIL 還原不完全："; head -5 /tmp/af-negctl-diff.txt | sed 's/^/        /'
  fail=$((fail+1))
fi
expect 0 "還原後全綠" "$(run)"

echo
echo "====================================================="
echo "負向控制結果：${pass} 通過 / ${fail} 失敗"
[ "$fail" = "0" ] || exit 1
