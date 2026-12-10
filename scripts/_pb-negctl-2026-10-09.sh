#!/usr/bin/env bash
# 2026-10-09 負向控制：植入 bug → 主張驗證必須抓到 → 還原 → 必須回到 6/6
#
# 🔴 為什麼需要這支（SOUL.md／AGENTS.md 的硬規）：
#    「修完偵測腳本不可只看它變綠 —— 那正是它壞掉時在做的事。」
#    _pb-claims 跑出 6/6 只證明「現在的 bundle 通過了現在的斷言」，
#    **沒有證明斷言有鑑別力**。要證明鑑別力必須兩個方向都測：
#      ① 該響時響：植入 bug → 必須掉分，而且掉在**預期那一條**
#      ② 不該響時靜默：還原 → 必須回到 6/6
#    只測①的話，「永遠都紅」也會通過；只測②的話，「永遠都綠」也會通過。
#
# 🔴 先確認植入真的生效（`grep -c` 必須是 1），否則「植入後仍全綠」
#    會被誤讀成「斷言沒鑑別力」，實際上是植入沒進去（G-61 同形：
#    整個檢查沒有執行，比檢查算錯更難發現）。
#
# ⚠️ 植入分兩類，處理方式相反：
#    - 測試漏了 → 補斷言
#    - 植入無害（那行本來就冗餘）→ 註明原因，不要補斷言
#
# ⚠️ 🔴 中文訊息裡的變數一律寫成 ${var} 不是 $var ——
#    `set -u` 下 `echo "植入 $no：$desc"` 會把**全形冒號**當成變數名的一部分，
#    噴 `no\uff1a: unbound variable` 讓腳本跑到一半就死，
#    而前面已經印出的「基準 6/6」看起來像一切正常。
#    （這個坑在 _ct-negctl-2026-10-04.sh 踩過一次，同一個形狀又犯。）
#
# 用法：bash scripts/_pb-negctl-2026-10-09.sh
set -u
cd "$(dirname "$0")/.." || exit 1

CLAIMS="scripts/_pb-claims-2026-10-09.mjs"
BK="/tmp/_pb-negctl-backup-$$"
mkdir -p "$BK"

FILES=(
  "bundles/pointer-branch/tokens/input.css"
  "bundles/pointer-branch/components/layout.css"
  "bundles/pointer-branch/components/components.css"
  "bundles/pointer-branch/tokens/scale.css"
  "bundles/pointer-branch/examples/home.html"
)
for f in "${FILES[@]}"; do
  mkdir -p "$BK/$(dirname "$f")"
  cp "$f" "$BK/$f"
done

restore() {
  for f in "${FILES[@]}"; do cp "$BK/$f" "$f"; done
}
trap 'restore; rm -rf "$BK"' EXIT

baseline() {
  node "$CLAIMS" >/tmp/_pb-base.txt 2>&1
  grep -oE '結果：[0-9]+/6' /tmp/_pb-base.txt | tail -1
}

echo "═══ 基準（未植入）═══"
BASE=$(baseline)
echo "  $BASE"
if [ "$BASE" != "結果：6/6" ]; then
  echo "  ✗ 基準不是 6/6，先把 bundle 修好再跑負向控制"
  exit 1
fi

PASS=0
FAIL=0

# $1 編號  $2 說明  $3 檔案  $4 原字串  $5 替換字串  $6 預期掉的主張編號（逗號分隔，空=只要掉分就算）
inject() {
  local no="$1" desc="$2" file="$3" old="$4" new="$5" expect="$6"
  echo
  echo "── 植入 ${no}：${desc}"
  echo "   檔案：$file"

  # 🔴 先確認植入真的生效，而且**目標唯一**。
  #    ⚠️ 不可用 `grep -c` —— 它數的是「有命中的行數」，不是出現次數。
  #       第一版用它，於是 `--ri-hit-min: 44px;` 這種多處出現的字串
  #       顯示「出現 7 次」卻只改第一處，而掉分的主張不是預期的那個 ——
  #       看起來像「斷言指向性不精確」，實際上是**我改到了別的地方**。
  local cnt
  cnt=$(python3 -c "
import sys
t = open(sys.argv[1], encoding='utf-8').read()
print(t.count(sys.argv[2]))
" "$file" "$old")
  if [ "$cnt" -eq 0 ]; then
    echo "   ✗ 找不到目標字串，植入沒進去（不是斷言沒鑑別力）"
    FAIL=$((FAIL + 1)); return
  fi
  if [ "$cnt" -gt 1 ]; then
    echo "   ✗ 目標字串出現 ${cnt} 次 —— 植入點不唯一，會改到不確定的位置"
    echo "      → 這個植入不算有效測試，請把 old 字串加長到唯一"
    FAIL=$((FAIL + 1)); return
  fi
  echo "   植入點唯一 ✓"

  python3 - "$file" "$old" "$new" <<'PY'
import sys
p, old, new = sys.argv[1], sys.argv[2], sys.argv[3]
t = open(p, encoding='utf-8').read()
assert old in t, '植入字串不存在'
open(p, 'w', encoding='utf-8').write(t.replace(old, new, 1))
PY

  node "$CLAIMS" >/tmp/_pb-inj.txt 2>&1
  local got failed
  got=$(grep -oE '結果：[0-9]+/6' /tmp/_pb-inj.txt | tail -1)
  # 🔴 排序後比較 —— 預期值的書寫順序不該影響判定（第一版用字串直接比，
  #    寫成 "3,2,6" 就與實際輸出 "2,3,6" 對不上，看起來像沒抓到）
  failed=$(grep -oE '^❌ 主張[0-9]+' /tmp/_pb-inj.txt | grep -oE '[0-9]+' | sort -n | tr '\n' ',' | sed 's/,$//')
  local want
  want=$(echo "$expect" | tr ',' '\n' | sort -n | tr '\n' ',' | sed 's/,$//')
  echo "   植入後：${got}   掉的主張：${failed:-無}（預期 ${want:-任意}）"

  if [ "$got" = "結果：6/6" ]; then
    echo "   ❌ 植入後仍全綠 —— 斷言對這個 bug 沒有鑑別力"
    FAIL=$((FAIL + 1))
  elif [ -n "$want" ] && [ "$failed" != "$want" ]; then
    echo "   ⚠ 掉分了但位置不是預期的"
    echo "      → 仍算抓到，但要查清楚為什麼 —— 可能是真實連動（更新預期），"
    echo "        也可能是我改到了別的地方（修植入字串）"
    PASS=$((PASS + 1))
  else
    echo "   ✅ 抓到了，而且掉在預期的主張"
    PASS=$((PASS + 1))
  fi

  restore
  # 🔴 還原後必須回到基準 —— 否則前一個植入污染了後面全部的結果
  local back
  back=$(baseline)
  if [ "$back" != "結果：6/6" ]; then
    echo "   ✗ 還原後沒有回到 6/6（$back）—— 還原機制自己壞了"
    FAIL=$((FAIL + 1))
  fi
}

# ══════════════════════════════════════════════════════════════
# 八個植入 —— 每一個對準一條特定斷言
#
# 🔴 本份的植入與第 1 份（radix-input）不同型：
#    radix-input 植入的是「值錯了」（44px → 28px）
#    本份植入的是「**路徑少了一條**」—— 那才是本份要防的失敗模式
# ══════════════════════════════════════════════════════════════

# ① 🔴 最重要的一個：把 not (hover: hover) 的 active 分支拿掉。
#    這正是「只是拿掉 hover 效果」的那種錯 ——
#    畫面在桌機上完全正常，只有觸控使用者拿到一顆沒有回饋的透明按鈕。
inject 1 "拿掉 not(hover:hover) 的 active 回饋（＝只拿掉 hover 不換路徑）" \
  "bundles/pointer-branch/tokens/input.css" \
  "  .pb-btn:active:not([disabled]),
  [data-comp=\"button\"]:active:not([disabled]) {
    background-color: var(--pb-c2);
  }

  .pb-icon-btn:active:not([disabled])," \
  "  .pb-btn-DISABLED-BY-NEGCTL:active:not([disabled]),
  [data-comp=\"button-DISABLED\"]:active:not([disabled]) {
    background-color: var(--pb-c2);
  }

  .pb-icon-btn:active:not([disabled])," \
  "1"

# ② 把 hover 樣式搬出能力查詢 —— 等於「所有裝置都給 hover」（會黏住）
inject 2 "hover 底色改成不分裝置都給（會在觸控上黏住）" \
  "bundles/pointer-branch/components/components.css" \
  "  transition: background-color var(--pb-dur-hover) var(--pb-ease) var(--pb-delay-hover);
  /* min-height 由 input.css 的 pointer 分支決定（28px / 36px） */
}" \
  "  transition: background-color var(--pb-dur-hover) var(--pb-ease) var(--pb-delay-hover);
}
.pb-btn:hover:not([disabled]) { background-color: var(--pb-c1); }" \
  "1"

# ③ 兩段式退化成一段：桌機的 active 用與 hover 相同的那階
inject 3 "桌機 active 改用 c1（與 hover 同階 ⇒ 兩段式退化）" \
  "bundles/pointer-branch/tokens/input.css" \
  "  .pb-btn:active:not([disabled]),
  [data-comp=\"button\"]:active:not([disabled]) {
    background-color: var(--pb-c2);   /* 重：真的按下 */
  }" \
  "  .pb-btn:active:not([disabled]),
  [data-comp=\"button\"]:active:not([disabled]) {
    background-color: var(--pb-c1);   /* 重：真的按下 */
  }" \
  "1"

# ④ 🔴 格線改成等比放大 —— 這是本份要與之區別的做法。
#    ⚠️ 關鍵：格線「有變」但「沒有任何一欄變小」。
#       若斷言只檢查「兩輪不同」，這個植入會整組通過（G-147 的教訓：
#       負向控制要檢查掉的是哪一條，不只是有沒有掉分）。
inject 4 "粗指標格線改成每欄都放大（＝等比放大，不是重新分配）" \
  "bundles/pointer-branch/tokens/input.css" \
  "  --pb-item-grid-coarse:  8px 16px 8px auto 24px;" \
  "  --pb-item-grid-coarse:  13px 21px 8px auto 36px;" \
  "2"

# ⑤ 輸入框字級改成 15px —— 有變，但沒變到 ≥16px（iOS 仍會縮放）
#    ⚠️ 這個植入在「只驗有變」的斷言下會通過
inject 5 "觸控輸入框字級改成 15px（有變但 <16px，iOS 仍會縮放）" \
  "bundles/pointer-branch/tokens/input.css" \
  "  --pb-field-coarse: 16px;" \
  "  --pb-field-coarse: 15px;" \
  "3"

# ⑥ 🔴 輸入框的分支從 any-pointer 換成 pointer。
#    ⚠️ 這個 bug 在 headless 下**行為完全一樣**（兩者同時切換），
#       只有「讀 CSSOM 的條件文字」那條斷言抓得到。
#       ⇒ 它測的正是主張 3 的規則存在性驗證有沒有用。
inject 6 "輸入框分支從 any-pointer 換成 pointer（混合裝置會拿到錯字級）" \
  "bundles/pointer-branch/tokens/input.css" \
  "@media (any-pointer: coarse) {
  :root { --pb-cap-any: \"any-pointer: coarse\"; }" \
  "@media (pointer: coarse) {
  :root { --pb-cap-any: \"any-pointer: coarse\"; }" \
  "3"

# ⑦ body 整頁攔手勢 —— 反向斷言（只驗正面的話這個災難會通過）
inject 7 "body 改成 touch-action: none（整頁不能捲）" \
  "bundles/pointer-branch/tokens/input.css" \
  "body {
  touch-action: auto;
}" \
  "body {
  touch-action: none;
}" \
  "4"

# ⑧ 偏好層把能力層蓋掉 —— 關掉動態時順手把命中區也縮回去
inject 8 "prefers-reduced-motion 順手把命中區與字級縮回細指標那套" \
  "bundles/pointer-branch/tokens/input.css" \
  "    transition-duration: 0s !important;
  }
  /* ⚠️ 這裡刻意**不碰** min-height / font-size / grid-template-columns */" \
  "    transition-duration: 0s !important;
    min-height: 28px !important;
    font-size: 13px !important;
  }" \
  "6"

echo
echo "═══════════════════════════════════════════════════════"
echo "負向控制結果：$PASS 個植入被抓到 / $FAIL 個沒抓到"
echo
if [ "$FAIL" -gt 0 ]; then
  echo "🔴 有植入沒被抓到。三種可能，處理方式不同（G-169）："
  echo "   ① 情境走不到那行 → 先確認植入點在生效路徑上"
  echo "   ② 斷言沒鑑別力 → 補斷言"
  echo "   ③ 那行本來就冗餘（拿掉不影響行為）→ 註明原因，不要硬補"
  exit 1
fi
echo "✅ 八個植入全部抓到，且還原後每次都回到 6/6 —— 斷言有鑑別力"
