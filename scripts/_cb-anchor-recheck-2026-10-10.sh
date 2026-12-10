#!/usr/bin/env bash
# 2026-10-10 覆查：overflow-anchor 的 61 處到底在哪些站？
# 🔴 起因：README 第一版寫「primer / gwern-net / daisy-anchor 有 overflow-anchor」，
#    但逐站查證後 primer 的 2 處全是 `unset`（G-20 明訂要排除），
#    gwern-net 與 daisy-anchor 是 0 ——
#    ⚠️ 那三個站名是我從 _gap2 的「capture 側前 6 名」那一行**看錯欄位**抄來的
#       （那一行是 scroll-padding / scroll-margin 的，不是 overflow-anchor 的）。
# ⇒ 本支把「有效宣告」逐站列出來，取代印象。
cd "$(dirname "$0")/.." || exit 1

echo "=== overflow-anchor 逐站（🔴 排除 unset/initial/inherit/revert，G-20）==="
for f in captures/*/styles.css; do
  s=$(basename "$(dirname "$f")")
  n=$(grep -ohE 'overflow-anchor[[:space:]]*:[[:space:]]*[^;}]{0,30}' "$f" 2>/dev/null \
      | grep -vcE ':[[:space:]]*(unset|initial|inherit|revert)')
  if [ "$n" -gt 0 ]; then
    vals=$(grep -ohE 'overflow-anchor[[:space:]]*:[[:space:]]*[a-z-]+' "$f" \
           | grep -vE 'unset|initial|inherit|revert' | sort -u | tr '\n' ' ')
    printf '  %-22s %3s 處   值: %s\n' "$s" "$n" "$vals"
  fi
done

echo
echo "=== 總量對照 ==="
raw=$(grep -rhoE 'overflow-anchor[[:space:]]*:[[:space:]]*[^;}]{0,30}' captures/*/styles.css | wc -l | tr -d ' ')
eff=$(grep -rhoE 'overflow-anchor[[:space:]]*:[[:space:]]*[^;}]{0,30}' captures/*/styles.css \
      | grep -vcE ':[[:space:]]*(unset|initial|inherit|revert)')
echo "  含 unset 等展開值: $raw"
echo "  🔴 有效宣告:       $eff"
echo
echo "⚠️ 若「有效」遠小於「含 unset」，代表 _gap2 報的 capture=61 大半是"
echo "   reset 樣式表的 unset ——「真實網站在用」這個前提就要重新檢查。"
