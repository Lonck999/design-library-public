#!/usr/bin/env bash
# 2026-10-13 paint-budget 負向控制
#
# 🔴 為什麼非做不可：「修完偵測腳本只看它變綠」正是它壞掉時在做的事。
#   20/20 全綠只證明「在當前狀態下沒報錯」，不證明「它報得出錯」。
#   所以每個植入都必須：① 真的被寫進檔案 ② 讓驗證器轉紅
#   ③ 掉在**預期的那一條**主張上 ④ 還原後回到 20/20
#
# 🔴 植入全綠有三種解釋，不可預設是「斷言不夠」：
#   ① 情境走不到那行 ② 斷言無鑑別力 ③ 那行本來就冗餘
#   ⇒ 全綠時先追下游消費者，再決定補不補。
#
# ⚠️ 中文訊息裡的變數一律寫成 ${x} —— bash 會把全形逗號當成變數名的一部分
#    （capline-trim 那次 set -u 下噴 unbound variable，而前面印出的 ✅
#    看起來像一切正常）。
#
# 用法：bash scripts/_pb-negctl-2026-10-13.sh
set -u
cd "$(dirname "$0")/.." || exit 1

CLAIMS="scripts/_pb-claims-2026-10-13.mjs"
BUDGET="bundles/paint-budget/tokens/budget.css"
SCALE="bundles/paint-budget/tokens/scale.css"
COMP="bundles/paint-budget/components/components.css"
JS="bundles/paint-budget/components/components.bundle.js"
BAK="/tmp/pb-negctl-bak-$$"
mkdir -p "${BAK}"

# 🔴 基準必須用 git status --porcelain，不可用 git diff --quiet ——
#    後者對**未追蹤檔案**永遠回 0，而本 bundle 是全新的（§二十七）。
DIRTY="$(git status --porcelain bundles/paint-budget scripts/_pb-claims-2026-10-13.mjs | wc -l | tr -d ' ')"
echo "════ 前置：工作區狀態"
echo "   git status --porcelain 命中 ${DIRTY} 個檔案（新 bundle 為未追蹤，屬正常）"

cp "${BUDGET}" "${BAK}/budget.css"
cp "${SCALE}"  "${BAK}/scale.css"
cp "${COMP}"   "${BAK}/components.css"
cp "${JS}"     "${BAK}/components.bundle.js"
cp "bundles/paint-budget/examples/home.html" "${BAK}/home.html"

run() { node "${CLAIMS}" >"/tmp/pb-negctl-out-$$" 2>&1; echo $?; }
score() { grep -oE '══════ [0-9]+/[0-9]+ ══════' "/tmp/pb-negctl-out-$$" | tail -1 | tr -d '═ '; }
reds() { grep -oE '🔴 [0-9]+\.' "/tmp/pb-negctl-out-$$" | tr -d '🔴 .' | sort -n | tr '\n' ',' ; }

echo
echo "════ 基準：未植入"
RC="$(run)"; BASE_SCORE="$(score)"
echo "   exit=${RC}  ${BASE_SCORE}"
if [ "${RC}" != "0" ]; then
  echo "   🔴 基準就不是綠的，負向控制無意義。先修好再跑。"
  exit 1
fi

PASS=0; TOTAL=0

# $1=編號 $2=說明 $3=檔案 $4=舊字串 $5=新字串 $6=預期轉紅的主張編號
inject() {
  local n="$1" desc="$2" file="$3" old="$4" new="$5" expect="$6"
  TOTAL=$((TOTAL + 1))
  echo
  echo "────── 植入 ${n}：${desc}"
  echo "        預期掉在主張 ${expect}"

  # 🔴 先確認植入真的生效（且只命中一次）—— 否則「沒轉紅」會被誤讀成
  #    「斷言沒鑑別力」，而真相是我的替換根本沒改到東西。
  # ⚠️ 不可用 `grep -cF`：它數的是**命中的行數**，而這裡的植入字串
  #    幾乎都是多行的 ⇒ 一個 3 行的字串會回「3」，於是全部被誤判成
  #    「命中多次」而跳過。本輪 10 個植入有 4 個是這樣被跳過的。
  #    ✅ 改用 Python 數子字串出現次數。
  local hits
  hits="$(python3 -c "
import sys
s = open(sys.argv[1], encoding='utf-8').read()
print(s.count(sys.argv[2]))
" "${file}" "${old}")"
  if [ "${hits}" != "1" ]; then
    echo "        🔴 植入字串在 ${file} 出現 ${hits} 次（必須恰好 1 次）⇒ 跳過，不計分"
    return
  fi

  python3 - "${file}" "${old}" "${new}" <<'PY'
import sys
p, old, new = sys.argv[1], sys.argv[2], sys.argv[3]
s = open(p, encoding='utf-8').read()
assert s.count(old) == 1, f"命中 {s.count(old)} 次"
open(p, 'w', encoding='utf-8').write(s.replace(old, new))
PY

  if ! grep -qF "${new}" "${file}"; then
    echo "        🔴 植入沒寫進檔案 ⇒ 跳過"
    cp "${BAK}/$(basename "${file}")" "${file}"
    return
  fi

  local rc s r
  rc="$(run)"; s="$(score)"; r="$(reds)"
  cp "${BAK}/$(basename "${file}")" "${file}"

  if [ "${rc}" = "0" ]; then
    echo "        🔴 植入後仍 exit 0（${s}）—— 沒有鑑別力"
    echo "           ⚠️ 不要預設是「斷言不夠」：先確認情境走不走到那行、"
    echo "              或那行是不是本來就冗餘。"
  else
    if echo ",${r}" | grep -q ",${expect},"; then
      echo "        ✅ 轉紅（${s}）且掉在預期的主張：轉紅的是 ${r%,}"
      PASS=$((PASS + 1))
    else
      echo "        ⚠️ 轉紅（${s}）但掉在別的主張：${r%,}（預期 ${expect}）"
      echo "           ⇒ 算抓到但位置不符，不計入通過"
    fi
  fi

  # 還原後必須回到基準
  rc="$(run)"; s="$(score)"
  if [ "${rc}" = "0" ] && [ "${s}" = "${BASE_SCORE}" ]; then
    echo "        ✅ 還原後回到 ${s}"
  else
    echo "        🔴 還原後沒回到基準（exit=${rc} ${s}）—— 還原手段壞了"
  fi
}

# ── ① 失敗模式①：把佔位值拿掉（auto 卻沒給高度）
#    🔴 第一版跑出「沒有鑑別力」而那**不是斷言不夠**：examples 裡六個
#       defer 全都帶 modifier ⇒ 基底規則的值從未生效（解釋第③種：
#       那行對當時的情境是冗餘的）。
#       ✅ 但基底規則不是真的冗餘 —— 它是給「只寫 .pb-defer」的使用者
#          的安全網，所以處置是在主張 5 的決定性夾具裡補一個
#          **不帶 modifier** 的樣本（d6），不是刪掉那行。
inject 1 "拿掉 .pb-defer 的 contain-intrinsic-size（失敗模式①）" "${BUDGET}" \
  '  content-visibility: auto;
  /* 預設給 band 級，避免漏寫 modifier 時直接變成 0 高 */
  contain-intrinsic-size: 1px var(--pb-budget-band);' \
  '  content-visibility: auto;' \
  1

# ── ② token 收斂失效：五個量級壓成同一個值
inject 2 "把 article 的佔位值改成與 band 相同（token 收斂失效）" "${SCALE}" \
  '  --pb-budget-article: 1500px;' \
  '  --pb-budget-article: 1000px;' \
  2

# ── ③ 本份的核心宣告整個關掉
inject 3 "把 .pb-defer 的 content-visibility 改成 visible（核心關掉）" "${BUDGET}" \
  '.pb-defer,
[data-comp="defer"] {
  content-visibility: auto;' \
  '.pb-defer,
[data-comp="defer"] {
  content-visibility: visible;' \
  4

# ── ④ 失敗模式③：hidden 當 display:none 用（沒有移出畫面的手段）
inject 4 "拿掉 .pb-stash 的 transform（失敗模式③：盒子還佔版面）" "${BUDGET}" \
  '  content-visibility: hidden;
  contain: layout;
  transform: translateX(100%);' \
  '  content-visibility: hidden;
  contain: layout;' \
  7

# ── ⑤ 拿掉 contain: layout
inject 5 "拿掉 .pb-stash 的 contain: layout" "${BUDGET}" \
  '  content-visibility: hidden;
  contain: layout;
  transform: translateX(100%);' \
  '  content-visibility: hidden;
  transform: translateX(100%);' \
  8

# ── ⑥ 本輪真的踩到的那個 bug：把「關」搬回 components.css
#    🔴 這個植入最重要 —— 它重現的是一個**我真的犯過**的錯，
#       而且它在一般瀏覽下完全沒有訊號（桌機導覽整組消失）。
inject 6 "把大螢幕的 cv 還原規則從 budget.css 移除（重現本輪真 bug）" "${BUDGET}" \
  '  .pb-drawer.pb-stash,
  .pb-drawer[data-comp="stash"] {
    content-visibility: visible;
    contain: none;
    transform: none;
  }' \
  '  .pb-drawer.pb-stash-DISABLED {
    content-visibility: visible;
  }' \
  13

# ── ⑦ 輪播第一頁也被延後（相鄰兄弟選擇器失效）
inject 7 "讓輪播第一頁也延後（反向斷言 10 該抓到）" \
  "bundles/paint-budget/examples/home.html" \
  '    <li class="pb-carousel__pane">' \
  '    <li class="pb-carousel__pane pb-defer pb-defer--pane">' \
  10

# ── ⑧ JS 開始自己做虛擬捲動（本份的紅線）
inject 8 "讓 JS 用 IntersectionObserver（違反本份紅線）" "${JS}" \
  '    updateCounters(root);' \
  '    new IntersectionObserver(() => {}).observe(root.body || root);
    updateCounters(root);' \
  11

# ── ⑨ reduced-motion 下連 content-visibility 一起關掉（概念錯誤）
#    🔴 必須植在 budget.css 不是 scale.css —— 第一版植在 scale.css 時
#       植入後仍 20/20，而那**不是斷言沒鑑別力**：scale.css 先載入，
#       所以它的 `.pb-defer { content-visibility: visible }` 會被
#       後載入的 budget.css 蓋回 auto ⇒ **那個 bug 根本不會生效**。
#    ⚠️ 依「植入全綠有三種解釋」的判準，那屬於第①種（情境走不到那行）。
#       ✅ 處置是把植入搬到真的會生效的位置，不是放寬斷言。
#       ⚠️ 附帶證實了一件事：本 bundle 的載入順序**同時也是一道防線** ——
#          元件層想誤關 containment 時關不掉（而那正是真 bug 的反面）。
inject 9 "reduced-motion 下關掉 content-visibility（植在 budget.css 才會生效）" "${BUDGET}" \
  '@media (prefers-reduced-motion: reduce) {
  .pb-stash,
  [data-comp="stash"] {
    transition: none;
    will-change: auto;
  }
}' \
  '@media (prefers-reduced-motion: reduce) {
  .pb-stash,
  [data-comp="stash"] {
    transition: none;
    will-change: auto;
  }
  .pb-defer { content-visibility: visible; contain-intrinsic-size: none; }
}' \
  16

# ── ⑩ forced-colors 下卡片沒有邊界
inject 10 "拿掉 forced-colors 的卡片邊界" "${COMP}" \
  '  .pb-card, [data-comp="card"],
  .pb-panel, [data-comp="panel"] {
    border: 1px solid CanvasText;
  }' \
  '  .pb-card-NOOP { outline: 0; }' \
  18

echo
echo "════════════════════════════════════════════"
echo "   負向控制：${PASS}/${TOTAL} 個植入被抓到且掉在預期的主張"
echo "   基準分數：${BASE_SCORE}"

# 🔴 最後再確認一次工作區真的回到原狀（逐檔比對快照，不是「設成某個值」）
echo
echo "════ 還原驗證：逐檔與快照比對"
ALLOK=1
for f in "${BUDGET}" "${SCALE}" "${COMP}" "${JS}" "bundles/paint-budget/examples/home.html" ; do
  if diff -q "${BAK}/$(basename "${f}")" "${f}" >/dev/null; then
    echo "   ✅ $(basename "${f}") 與快照一致"
  else
    echo "   🔴 $(basename "${f}") 與快照不一致 —— 植入沒還原乾淨！"
    cp "${BAK}/$(basename "${f}")" "${f}"
    ALLOK=0
  fi
done

rm -f "/tmp/pb-negctl-out-$$"
if [ "${PASS}" = "${TOTAL}" ] && [ "${ALLOK}" = "1" ]; then
  echo
  echo "   ✅ 全部植入都有鑑別力，且還原乾淨"
  exit 0
fi
exit 1
