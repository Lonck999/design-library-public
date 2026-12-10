#!/usr/bin/env bash
# 一次性負向控制：46/46 全綠不代表測試有鑑別力。
# 🔴 植入 bug → 必須變紅；還原 → 必須回綠。兩個方向都測。
# 🔴 全綠有三種解釋，不可預設是「斷言不夠」：
#    ①情境走不到那行 ②斷言無鑑別力 ③那行本來就冗餘
#
# 🔴 2026-10-14 踩雷並修掉：初版只備份 state.css 與 components.css，
#    但植入清單裡有兩項動的是 colors.css 與 layout.css ——
#    於是那兩個植入**永遠沒被還原**，bundle 被靜默改壞
#    （accent-color 整行被換成註解、h2 的顏色變成 h1 的）。
#    更糟的是：負向控制自己印「✅ 每個植入都被抓到」然後結束，
#    **完全沒有訊號**；是後來重跑 claims 掉到 44/46 才發現。
#    ⇒ 改成「備份整個 bundle 目錄、逐檔還原、結束時驗證真的回到原狀」。
#       備份清單不可再用手維護的變數列舉（漏一個就是靜默損壞）。
set -u
cd "$(dirname "$0")/.." || exit 1

BUNDLE="bundles/pico-native"
STATE="$BUNDLE/tokens/state.css"
COMP="$BUNDLE/components/components.css"
COLORS="$BUNDLE/tokens/colors.css"
LAYOUT="$BUNDLE/components/layout.css"
RUN="node scripts/_pn-claims-2026-10-14.mjs"
BK="/tmp/pn-negctl-$$"

# 🔴 備份整個目錄，而不是列舉檔案
mkdir -p "$BK"
cp -R "$BUNDLE/." "$BK/" || { echo "備份失敗，中止"; exit 1; }

# 🔴 逐檔還原（rsync 不一定有，用 find 逐檔 cp）
restore() {
  ( cd "$BK" && find . -name '*.css' -o -name '*.js' -o -name '*.html' ) | \
  while read -r f; do
    cp "$BK/$f" "$BUNDLE/$f" 2>/dev/null
  done
}
trap restore EXIT

inject() {   # $1=檔案 $2=原字串 $3=替換 $4=說明
  local f="$1" old="$2" new="$3" desc="$4"
  # 🔴 先確認植入真的生效（old 可能是多行字串，grep -c 會逐行數而誤判，
  #    所以用 python 數「子字串出現幾次」）
  local n
  n=$(python3 -c '
import sys
t=open(sys.argv[1]).read()
print(t.count(sys.argv[2]))
' "$f" "$old" 2>/dev/null || echo 0)
  if [ "${n:-0}" -eq 0 ] 2>/dev/null; then
    echo "  ⚠️  跳過【${desc}】—— 找不到植入點（測試本身要修）"
    return 2
  fi
  python3 - "$f" "$old" "$new" <<'PY'
import sys
f,old,new=sys.argv[1],sys.argv[2],sys.argv[3]
t=open(f).read()
assert old in t, "植入點不存在"
open(f,'w').write(t.replace(old,new,1))
PY
  echo "  植入【${desc}】（命中 ${n} 處，改第 1 處）"
  if $RUN >/tmp/pn-negctl-out.txt 2>&1; then
    echo "  🔴 全綠 —— 這個 bug 沒有被任何斷言抓到"
    restore; return 1
  else
    local f_count
    f_count=$(grep -oE '失敗 [0-9]+' /tmp/pn-negctl-out.txt | tail -1)
    echo "  ✅ 變紅（${f_count}）—— 斷言有鑑別力"
    restore; return 0
  fi
}

echo "=== 基準：未植入時必須全綠 ==="
if $RUN >/tmp/pn-base.txt 2>&1; then
  echo "  ✅ 基準全綠：$(grep -oE '通過 [0-9]+ / 失敗 [0-9]+' /tmp/pn-base.txt | tail -1)"
else
  echo "  🔴 基準就是紅的，負向控制沒有意義。先修好再跑。"
  grep -E '✗|失敗' /tmp/pn-base.txt | head
  exit 1
fi

echo
echo "=== 逐一植入 ==="
PASS=0; MISS=0; SKIP=0
tally() { case "$1" in 0) PASS=$((PASS+1));; 1) MISS=$((MISS+1));; 2) SKIP=$((SKIP+1));; esac; }

# ① 三態之一被拿掉 —— 「還沒驗」與「通過」會變成同一個顏色
inject "$STATE" \
  '.pn-field[aria-invalid="false"] {
  border-color: var(--pn-valid-border);
}' \
  '.pn-field[aria-invalid="false"] {
  border-color: var(--pn-field-border);
}' \
  '軸① 把「通過」態的綠改成中性色（三態塌成兩態）'
tally $?

# ② 狀態改成動底色而不是邊框 —— 違反「底色留給狀態以外的事」
inject "$STATE" \
  '.pn-field[aria-invalid="true"] {
  border-color: var(--pn-invalid-border);
}' \
  '.pn-field[aria-invalid="true"] {
  background-color: var(--pn-invalid-border);
}' \
  '軸① 失敗態改成動 background 而不是 border'
tally $?

# ③ accent-color 拿掉 —— 原生零件會變回瀏覽器預設色
inject "bundles/pico-native/tokens/colors.css" \
  'accent-color: var(--pn-primary-bg);' \
  '/* accent-color 被拿掉 */' \
  '軸② 拿掉 accent-color'
tally $?

# ④ checkbox 加上 appearance: none —— 等於丟掉原生零件（自刻派）
inject "$STATE" \
  '.pn-check input[type="checkbox"],
.pn-check input[type="radio"] {
  inline-size: 1.25rem;' \
  '.pn-check input[type="checkbox"],
.pn-check input[type="radio"] {
  appearance: none;
  inline-size: 1.25rem;' \
  '軸② 給 checkbox 加 appearance:none'
tally $?

# ⑤ light 主題忘記關掉 filter —— 日曆圖示在亮底上會變成黑塊
inject "$STATE" \
  '[data-theme="light"] .pn-field::-webkit-calendar-picker-indicator {
  filter: none;
}' \
  '[data-theme="light"] .pn-field::-webkit-calendar-picker-indicator {
  /* 忘記關 */
}' \
  '軸③ light 主題忘記關掉 invert'
tally $?

# ⑥ 焦點環沒有從子元素身上拿掉 —— 會變成兩個環
inject "$STATE" \
  '.pn-group > .pn-field:focus,
.pn-group > .pn-btn:focus {
  box-shadow: none;
  border-color: transparent;
}' \
  '.pn-group > .pn-field:focus,
.pn-group > .pn-btn:focus {
  border-color: transparent;
}' \
  '軸④ 忘記把子元素的焦點環拿掉（兩個環）'
tally $?

# ⑦ 不定態的動畫拿掉 —— 與 value="0" 變成同一個樣子
inject "$STATE" \
  'animation: pn-indeterminate 2s infinite linear;' \
  '/* 動畫被拿掉 */' \
  '軸⑤ 拿掉不定態的動畫'
tally $?

# ⑧ 狀態檔的載入順序被破壞（模擬：在 components.css 末尾壓一條更後面的規則）
inject "$COMP" \
  '/* ── 標籤／徽章 ───────────────────────────────────────────── */' \
  '.pn-field[aria-invalid="true"] { border-color: var(--pn-field-border) !important; }
/* ── 標籤／徽章 ───────────────────────────────────────────── */' \
  '載入順序：讓基線用 !important 蓋掉狀態規則'
tally $?

# ⑨ h1/h2/h3 共用同一個顏色 —— 層級只剩字級
inject "bundles/pico-native/components/layout.css" \
  'h2 { font-size: 2rem;    color: var(--pn-h2); }' \
  'h2 { font-size: 2rem;    color: var(--pn-h1); }' \
  '排版：h2 改用 h1 的顏色（三階塌成兩階）'
tally $?

echo
echo "============================================================"
echo "有鑑別力 $PASS ／ 🔴 沒抓到 $MISS ／ ⚠️ 植入點失效 $SKIP"
echo "============================================================"
[ "$MISS" -eq 0 ] && [ "$SKIP" -eq 0 ] && echo "✅ 每個植入都被抓到" || echo "🔴 有植入沒被抓到或植入點已失效 —— 見上面逐項"

# ════════════════════════════════════════════════════════════
# 🔴 收尾必須驗「真的回到原狀」—— 逐檔比對，不是「還原指令跑完了」
#    這一段是 2026-10-14 那次靜默損壞的直接防線：
#    當時九個植入全部報「✅ 被抓到」，但 bundle 其實壞著，
#    因為沒有任何一步去確認還原的結果。
# ════════════════════════════════════════════════════════════
restore
echo
echo "=== 還原驗證（逐檔比對備份）==="
DIRTY=0
while read -r f; do
  if ! cmp -s "$BK/$f" "$BUNDLE/$f"; then
    echo "  🔴 沒還原乾淨：$f"
    DIRTY=$((DIRTY+1))
  fi
done < <( cd "$BK" && find . \( -name '*.css' -o -name '*.js' -o -name '*.html' \) )

if [ "$DIRTY" -eq 0 ]; then
  echo "  ✅ 所有檔案與備份逐位元相同"
else
  echo "  🔴 有 $DIRTY 個檔案沒回到原狀 —— bundle 現在是壞的，必須手動修"
  exit 1
fi

# 🔴 最後再跑一次 claims：還原後必須回到基準的全綠。
#    「比對檔案相同」還不夠 —— 要確認那個狀態真的能通過測試。
echo
echo "=== 還原後重跑 claims（必須回到全綠）==="
if $RUN >/tmp/pn-after.txt 2>&1; then
  echo "  ✅ $(grep -oE '通過 [0-9]+ / 失敗 [0-9]+' /tmp/pn-after.txt | tail -1)"
else
  echo "  🔴 還原後仍是紅的：$(grep -oE '通過 [0-9]+ / 失敗 [0-9]+' /tmp/pn-after.txt | tail -1)"
  grep -E '✗' /tmp/pn-after.txt | head
  exit 1
fi
