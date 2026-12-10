#!/usr/bin/env bash
# 2026-10-08 負向控制：植入 bug → 主張驗證必須抓到 → 還原 → 必須回到 6/6
#
# 🔴 為什麼需要這支（SOUL.md／AGENTS.md 的硬規）：
#    「修完偵測腳本不可只看它變綠 —— 那正是它壞掉時在做的事。」
#    _ri-claims 跑出 6/6 只證明「現在的 bundle 通過了現在的斷言」，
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
# 用法：bash scripts/_ri-negctl-2026-10-08.sh
set -u
cd "$(dirname "$0")/.." || exit 1

CLAIMS="scripts/_ri-claims-2026-10-08.mjs"
BK="/tmp/_ri-negctl-backup-$$"
mkdir -p "$BK"

FILES=(
  "bundles/radix-input/tokens/input.css"
  "bundles/radix-input/components/layout.css"
  "bundles/radix-input/components/components.css"
  "bundles/radix-input/tokens/scale.css"
  "bundles/radix-input/examples/home.html"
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
  node "$CLAIMS" >/tmp/_ri-base.txt 2>&1
  grep -oE '結果：[0-9]+/6' /tmp/_ri-base.txt | tail -1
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

  node "$CLAIMS" >/tmp/_ri-inj.txt 2>&1
  local got failed
  got=$(grep -oE '結果：[0-9]+/6' /tmp/_ri-inj.txt | tail -1)
  # 🔴 排序後比較 —— 預期值的書寫順序不該影響判定（第一版用字串直接比，
  #    寫成 "3,2,6" 就與實際輸出 "2,3,6" 對不上，看起來像沒抓到）
  failed=$(grep -oE '^❌ 主張[0-9]+' /tmp/_ri-inj.txt | grep -oE '[0-9]+' | sort -n | tr '\n' ',' | sed 's/,$//')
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

# ① 把 hover 樣式從能力查詢裡拿出來 —— 等於「所有裝置都給 hover」
inject 1 "hover 位移改成預設就有值（等於不分裝置都給 hover）" \
  "bundles/radix-input/tokens/input.css" \
  "  --ri-hover-lift: 0px;

  /* hover 時底色往上提幾階" \
  "  --ri-hover-lift: 1px;

  /* hover 時底色往上提幾階" \
  "1"

# ② 命中區不分指標 —— 粗指標下也用細指標的值
inject 2 "粗指標的命中區改成 28px（低於 WCAG 44px）" \
  "bundles/radix-input/tokens/input.css" \
  "    --ri-hit-min: 44px;
    --ri-hit-pad-block: 0.75rem;
    --ri-hit-pad-inline: 1rem;
    /* 原站在 label 上用" \
  "    --ri-hit-min: 28px;
    --ri-hit-pad-block: 0.75rem;
    --ri-hit-pad-inline: 1rem;
    /* 原站在 label 上用" \
  "2,6"

# 🔴 為什麼預期是「2,6」而不是只有 2：
#    主張 6 的最後一條斷言是「偏好層生效後 --ri-hit-min 仍 ≥44px」——
#    把粗指標的命中區改成 28px，那條斷言也會紅。
#    ⚠️ 這是**真實的連動**不是測試寫壞：同一個 token 被兩條主張讀到，
#       改它本來就該讓兩條都響。第一版把預期寫成只有「2」是我寫錯了。

# ③ 把混合裝置的複合條件改成單獨 any-pointer —— 失去區分能力
inject 3 "混合裝置條件拿掉 pointer:fine（變成單獨 any-pointer）" \
  "bundles/radix-input/tokens/input.css" \
  "@media (any-pointer: coarse) and (pointer: fine) {
  :root {
    --ri-mixed-input: 1;" \
  "@media (any-pointer: coarse) {
  :root {
    --ri-mixed-input: 1;" \
  "3,2,6"

# 🔴 為什麼預期是「3,2,6」：
#    ① 主張 3 的 ②-b 斷言（全部 any-pointer 規則都要是複合條件）會紅 —— 這是主效果
#    ② 退化成單獨 `(any-pointer: coarse)` 之後，**純觸控裝置也會命中**那段規則，
#       於是 --ri-hit-min 從 44px 被改成 40px ⇒ 主張 2 與 6 的「≥44px」斷言跟著紅
#    ⚠️ ②正是這個 bug 真實的破壞力：它不只是「條件寫得不夠精確」，
#       而是**讓手指使用者的命中區縮小 4px** —— 連動是對的，不是測試寫壞。

# ④ 手勢改用整頁攔截 —— 正是本份要反對的做法
inject 4 "把 touch-action 設在 body 上（整頁攔截）" \
  "bundles/radix-input/components/layout.css" \
  "  line-height: var(--ri-leading-body);" \
  "  line-height: var(--ri-leading-body);
  touch-action: none;" \
  "4"

# ⑤ 捲軸退回非標準屬性
inject 5 "html 的 scrollbar-gutter 改回 auto" \
  "bundles/radix-input/components/layout.css" \
  "  scrollbar-gutter: stable;
  scrollbar-width: thin;
  scrollbar-color: var(--ri-gray-8) transparent;
}

body {" \
  "  scrollbar-gutter: auto;
  scrollbar-width: thin;
  scrollbar-color: var(--ri-gray-8) transparent;
}

body {" \
  "5"

# ⑥ 加一處 ::-webkit-scrollbar —— 與主張 5 的立場矛盾
inject 6 "加入 ::-webkit-scrollbar（與主張 5 矛盾）" \
  "bundles/radix-input/components/components.css" \
  "/* ── 卡片 ───" \
  "/* 植入測試：非標準捲軸 */
.ri-scroll-area::-webkit-scrollbar { width: 8px; }

/* ── 卡片 ───" \
  "5"

# ⑦ 偏好層蓋掉能力層 —— reduced-motion 下把命中區一起縮小
inject 7 "prefers-reduced-motion 下把命中區一起縮小（偏好蓋掉能力）" \
  "bundles/radix-input/tokens/scale.css" \
  "@media (prefers-reduced-motion: reduce) {
  :root {
    --ri-transition: 0s;
  }" \
  "@media (prefers-reduced-motion: reduce) {
  :root {
    --ri-transition: 0s;
    --ri-hit-min: 24px;
  }" \
  "6"

# ⑧ 拿掉量測標記 —— 驗證腳本必須說「找不到元素」而不是靜默通過
inject 8 "拿掉 hover-target 標記（驗證腳本不可靜默通過）" \
  "bundles/radix-input/examples/home.html" \
  'data-ri-claim="hover-target"' \
  'data-ri-claim="hover-target-REMOVED"' \
  "1,2,6"

# 🔴 為什麼預期是「1,2,6」而不是「1,6」：
#    主張 2 也會讀 [data-ri-claim="hover-target"]（量按鈕的實際高度當幾何證據），
#    標記拿掉之後它回報「no touch-target / hover-target」。
#    ⚠️ 這正是這個植入要測的事：驗證腳本**不可以在找不到元素時靜默通過** ——
#       三條都誠實地報「找不到」才是對的行為。

echo
echo "═══════════════════════════════════════════════════════"
echo "負向控制結果：$PASS 個植入被抓到 / $FAIL 個沒抓到"
echo
if [ "$FAIL" -gt 0 ]; then
  echo "🔴 有植入沒被抓到。兩種可能，處理方式相反："
  echo "   ① 斷言漏了 → 補斷言"
  echo "   ② 那行本來就冗餘（拿掉也不影響行為）→ 註明原因，不要硬補"
  exit 1
fi
echo "✅ 八個植入全部抓到，且還原後每次都回到 6/6 —— 斷言有鑑別力"
