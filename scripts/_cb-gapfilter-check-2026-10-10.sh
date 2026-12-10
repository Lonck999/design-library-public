#!/usr/bin/env bash
# 2026-10-10 🔴 量測器查證：_gap2 的「排除 unset/initial/inherit/revert」真的生效嗎？
#
# 起因：_gap2 報 overflow-anchor capture=61，但 _cb-anchor-recheck 逐站查
#       **有效宣告只有 5 處**（arena 1 / patternfly 3 / vercel 1，全是 none），
#       其餘 56 處是 reset 樣式表的 `unset`。
#
# 🔴 懷疑的根因：_gap2 的排除用 `grep -vcE ':\s*(unset|initial|inherit|revert)'`，
#    而 **BSD grep（macOS 內建）的 ERE 不支援 `\s`**。
#    若不支援，那個 pattern 就永遠匹配不到任何東西 ⇒ 一個都沒排除掉
#    ⇒ G-20 那條紅線（「prop 模式一律排除展開值」）**從來沒有生效過**。
#
# ⚠️ 這個 bug 的方向特別糟：它讓「缺席維度」的 capture 側數字**虛高**，
#    於是我會把「其實沒人在用、只是 reset 掉了」的軸當成真實缺口去做。
#
# 用法：bash scripts/_cb-gapfilter-check-2026-10-10.sh
# 退出碼：0 = 排除有效；1 = 🔴 排除失效（_gap2 的數字要重算）
cd "$(dirname "$0")/.." || exit 1

probe='overflow-anchor: unset'

echo "=== 測試資料 ==="
printf '%s\n' "$probe"
echo

echo "=== ① \\s 版本（_gap2 現用的寫法）==="
n_bs=$(printf '%s\n' "$probe" | grep -vcE ':\s*(unset|initial|inherit|revert)')
echo "   剩下 $n_bs 筆（預期 0 ＝ 被排除掉）"

echo "=== ② POSIX [[:space:]] 版本 ==="
n_px=$(printf '%s\n' "$probe" | grep -vcE ':[[:space:]]*(unset|initial|inherit|revert)')
echo "   剩下 $n_px 筆（預期 0 ＝ 被排除掉）"

echo
echo "=== grep 實作 ==="
grep --version 2>&1 | head -1

echo
if [ "$n_bs" -ne 0 ] && [ "$n_px" -eq 0 ]; then
  echo "🔴 確認：\\s 在這個 grep 上無效，[[:space:]] 才有效"
  echo "   ⇒ _gap-*.sh / _gap2-*.sh 所有 prop 模式的數字都**沒有排除展開值**"
  echo "   ⇒ capture 側數字虛高，G-20 那條紅線從未生效"
  exit 1
elif [ "$n_bs" -eq 0 ]; then
  echo "✅ \\s 有效（這個 grep 支援它），_gap2 的數字可信"
  exit 0
else
  echo "⚠️ 兩種寫法都沒排除掉 —— pattern 本身有問題，不是 \\s 的事"
  exit 1
fi
