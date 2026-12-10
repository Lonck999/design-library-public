#!/usr/bin/env bash
# 2026-10-10 🔴 bundle 側逐份列出：那 19 處 overscroll-behavior 是誰的？
#
# 起因：_cb-axes-recount 報 bundle=19，而 _gap2（10-08 跑的）報 bundle=0。
# 🔴 差異必須解釋清楚，否則「真空缺」這個前提就站不住：
#    ① 可能是 chain-brake 自己（我今晚剛寫的 11 條）⇒ 自我計數，要扣掉
#    ② 可能真的有別的 bundle 在用 ⇒ 那 _gap2 的 bundle=0 是錯的，
#       而「這個維度沒人講過」就不成立
#
# ⚠️ 不可以只看總數就宣告「所以還是缺口」——那是拿自己的產出證明自己。
#
# 用法：bash scripts/_cb-bundleside-who-2026-10-10.sh
cd "$(dirname "$0")/.." || exit 1

who() {
  local label="$1" pat="$2"
  echo "########## $label ##########"
  for d in bundles/*/; do
    local s h
    s=$(basename "$d")
    h=$(grep -rhoE "$pat[[:space:]]*:[[:space:]]*[^;}]{0,60}" "$d" --include=*.css 2>/dev/null \
        | grep -vcE ':[[:space:]]*(unset|initial|inherit|revert)')
    if [ "$h" -gt 0 ]; then
      local mark=""
      [ "$s" = "chain-brake" ] && mark="   🔴 本次新增（自我計數，評估缺口時要扣掉）"
      printf '  %-24s %3s 處%s\n' "$s" "$h" "$mark"
      grep -rhoE "$pat[[:space:]]*:[[:space:]]*[^;}]{0,40}" "$d" --include=*.css 2>/dev/null \
        | grep -vE ':[[:space:]]*(unset|initial|inherit|revert)' | sort -u | head -4 \
        | sed 's/^/        /'
    fi
  done
  echo
}

who "① overscroll-behavior" 'overscroll-behavior(-[a-z]+)?'
who "② overflow-anchor"     'overflow-anchor'
who "③ scrollbar-gutter"    'scrollbar-gutter'
