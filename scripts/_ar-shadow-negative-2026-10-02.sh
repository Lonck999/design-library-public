#!/usr/bin/env bash
# 2026-10-02 agent-reel 的 assertNoShadowState() 負向控制
#
# 🔴 修完偵測機制不可只看它變綠 —— 那正是它壞掉時在做的事。
#    要「植入 bug → 跑 → 必須紅」＋「還原 → 跑 → 必須綠」，兩個方向都測。
#
# 🔴 本次特別要防的失敗模式（AGENT-LESSONS 多次踩到）：
#    ① 植入沒生效（regex 沒配到）→ 看起來像「檢查器沒鑑別力」
#    ② 植入的是 no-op（那個寫法本來就不該觸發）→ 不掉分是對的
#    所以每一次植入前先 assert 原字串存在且唯一。
#
# 用法：bash scripts/_ar-shadow-negative-2026-10-02.sh
set -u
cd "$(dirname "$0")/.." || exit 1

JS=bundles/agent-reel/components/components.bundle.js
BAK=/tmp/ar-bundle-$$.js
cp "$JS" "$BAK"

restore() { cp "$BAK" "$JS"; }
trap restore EXIT

run() {
  # 裸跑，不包 || echo —— 要真的 exit code
  node -e "
global.CSS = { supports: () => true };
try {
  require('./$JS');
  console.log('LOADED-OK');
  process.exit(0);
} catch (e) {
  console.log('THREW: ' + String(e.message).slice(0, 110));
  process.exit(3);
}
" 2>&1
}

pass=0; fail=0

# ---------- 先確認基準是綠的 ----------
echo "=== 基準（未植入）==="
out=$(run); code=$?
echo "  $out"
if [ "$code" = "0" ]; then
  echo "  ✅ 基準綠燈（應該綠）"; pass=$((pass+1))
else
  echo "  ❌ 基準就紅了 —— 後面的植入測試全部沒意義"; exit 1
fi
echo

# ---------- 逐一植入 ----------
# 格式：說明|要被取代的原字串（必須唯一）|植入後的字串
INJECTIONS=(
"① 在 Reel 裡監聽 scroll 事件|var dots = !!o.dots;        // ⚠ ::scroll-marker 是本份補寫的，原站沒有|var dots = !!o.dots; document.addEventListener('scroll', function(){});"
"② 讀 scrollLeft 判斷能不能捲|var items = Array.isArray(o.items) ? o.items : [];\n    var dots|var items = Array.isArray(o.items) ? o.items : []; var at0 = (o.el||{}).scrollLeft === 0;\n    var dots"
"③ 讀 scrollWidth|return '<div class=\"ar-relative\">' +|var _w = (o.el||{}).scrollWidth; return '<div class=\"ar-relative\">' +"
"④ 在 Disclosure 量 scrollHeight|return '<details class=\"ar-disclosure\" data-comp=\"disclosure\"'|var _h = (o.el||{}).scrollHeight; return '<details class=\"ar-disclosure\" data-comp=\"disclosure\"'"
"⑤ 用 IntersectionObserver 做目錄高亮|function Toc(o) {|function Toc(o) { if (global.IntersectionObserver) { var io = new IntersectionObserver(function(){}); }"
"⑥ 用 matchMedia 讀主題偏好|var current = o.current == null ? 0 : o.current;|var current = o.current == null ? 0 : o.current; var dark = global.matchMedia && matchMedia('(prefers-color-scheme: dark)').matches;"
"⑦ 用 JS 設 disabled|var tag = o.href ? 'a' : 'button';|var tag = o.href ? 'a' : 'button'; if (o.el) { o.el.disabled = true; }"
"⑧ 用 max-height 做展開|'<summary>' + esc(o.summary|'<span style=\"max-height: 0\"></span><summary>' + esc(o.summary"
)

for entry in "${INJECTIONS[@]}"; do
  label="${entry%%|*}"
  rest="${entry#*|}"
  oldstr="${rest%%|*}"
  newstr="${rest#*|}"

  restore

  # 🔴 先確認植入真的會發生（原字串存在且唯一）
  n=$(python3 - "$JS" "$oldstr" <<'PY'
import sys
src = open(sys.argv[1], encoding='utf-8').read()
old = sys.argv[2].replace('\\n', '\n')
print(src.count(old))
PY
)
  if [ "$n" != "1" ]; then
    echo "=== $label ==="
    echo "  ⚠ 跳過：原字串出現 $n 次（需要剛好 1 次才能確定植入生效）"
    echo
    continue
  fi

  python3 - "$JS" "$oldstr" "$newstr" <<'PY'
import sys
p, old, new = sys.argv[1], sys.argv[2].replace('\\n','\n'), sys.argv[3].replace('\\n','\n')
src = open(p, encoding='utf-8').read()
assert src.count(old) == 1
open(p, 'w', encoding='utf-8').write(src.replace(old, new, 1))
PY

  echo "=== $label ==="
  out=$(run); code=$?
  echo "  $out"
  if [ "$code" = "3" ]; then
    echo "  ✅ 被抓到（應該紅）"; pass=$((pass+1))
  else
    echo "  ❌ 沒抓到 —— 檢查器對這個寫法零鑑別力"; fail=$((fail+1))
  fi
  echo
done

# ---------- 還原後必須回到綠 ----------
restore
echo "=== 還原後 ==="
out=$(run); code=$?
echo "  $out"
if [ "$code" = "0" ]; then
  echo "  ✅ 還原後綠燈（應該綠）"; pass=$((pass+1))
else
  echo "  ❌ 還原後仍紅 —— 還原不完整或檢查器有狀態殘留"; fail=$((fail+1))
fi

echo
echo "────────────────────────────────────────"
echo "通過 $pass / 失敗 $fail"
[ "$fail" = "0" ] || exit 1
