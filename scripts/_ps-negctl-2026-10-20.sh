#!/usr/bin/env bash
# 2026-10-20 presence-slot 負向控制：植入 → 跑 → 還原 → 再跑
# 🔴 每個植入都先確認「真的改到了」（count==1），還原用逐檔快照（不是設成某個值）
# 用法：bash scripts/_ps-negctl-2026-10-20.sh
set -u
cd "$(dirname "$0")/.."
B=bundles/presence-slot
SNAP=$(mktemp -d /tmp/ps-negctl-XXXX)
cp "$B/tokens/presence.css" "$B/components/components.css" "$SNAP/"
restore() { cp "$SNAP/presence.css" "$B/tokens/presence.css"; cp "$SNAP/components.css" "$B/components/components.css"; }
trap restore EXIT

run() {  # $1 名稱  $2 預期轉紅的主張關鍵字
  out=$(node scripts/_ps-claims-2026-10-20.mjs 2>&1); rc=$?
  red=$(printf '%s\n' "$out" | grep '🔴 ' | grep -v '✅' | sed 's/^ *//')
  if [ $rc -ne 0 ] && printf '%s' "$red" | grep -q -- "$2"; then
    echo "✅ [$1] 轉紅且落在預期主張：$(printf '%s' "$red" | head -1)"
  else
    echo "🔴 [$1] 沒有落在預期主張（rc=$rc）"; printf '%s\n' "$red" | head -3; FAIL=1
  fi
  restore
}
plant() {  # $1 檔案 $2 原字串 $3 新字串
  n=$(grep -cF -- "$2" "$1")
  [ "$n" = "1" ] || { echo "🔴 植入目標不唯一或不存在（$n）：$2"; FAIL=1; return 1; }
  python3 - "$1" "$2" "$3" <<'PY'
import sys; p,a,b=sys.argv[1:]; s=open(p).read(); open(p,'w').write(s.replace(a,b,1))
PY
}
FAIL=0

# ① 標籤：拿掉 :not(:empty) ⇒ 空槽也長出 pill
plant $B/tokens/presence.css ".ps-tags > span:not(:empty) {" ".ps-tags > span {" && run "標籤去掉 :not(:empty)" "空槽：寬 0"
# ② 訊息區：status 去掉 :not(:empty) ⇒ 平時就有 16px 外框
plant $B/tokens/presence.css '[role="status"]:not(:empty) {' '[role="status"] {' && run "status 去掉 :not(:empty)" "注入前"
# ② status 的 ::before 關閉規則拿掉 ⇒ 若同時有 assertive 會套到圖示（本例頁無此組合 ⇒ 預期不轉紅，屬 G-185 ③）
# ③ p:empty 拿掉
plant $B/tokens/presence.css "p:empty { display: none; margin: 0; }" "" && run "拿掉 p:empty" "3 個 p"
# ④ :has 拿掉
plant $B/tokens/presence.css ".ps-meta:has(> .ps-meta__extra:empty) > .ps-meta__sep { display: none; }" "" && run "拿掉 :has 分隔符" "extra 空"
# ⑤ components.css 偷放一條 :empty
plant $B/components/components.css ".ps-meta { display: flex;" ".ps-meta:empty { display: none; }
.ps-meta { display: flex;" && run "components 偷放 :empty" "layout.css 與 components.css"

# 還原後必須回到全綠
restore
node scripts/_ps-claims-2026-10-20.mjs >/dev/null 2>&1 && echo "✅ 還原後全綠" || { echo "🔴 還原後不是全綠"; FAIL=1; }
git diff --quiet -- "$B" 2>/dev/null; true
exit $FAIL
