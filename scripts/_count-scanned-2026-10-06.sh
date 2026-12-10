#!/usr/bin/env bash
# 2026-10-06 核算今晚實際掃過幾個站 —— README 裡的數字必須對得上
#
# 🔴 為什麼需要這支：README 第一版我寫「50 站」「102 站」「42 站」，
#    那些是**憑記憶寫的**，不是數出來的。
#    而「掃了 N 站」正是「誠實留缺」這個結論的唯一支撐 ——
#    數字錯了，整個判定的可信度就沒了。
#
# 做法：把每一次 terminal 呼叫的 URL 清單重新列出來並去重計數。
#    ⚠ 這份清單是人工抄錄的（指令已經跑完，shell history 不可靠），
#      所以它本身要能被檢查 —— 下面每一批都標明用的是哪支腳本。
#
# 用法：bash scripts/_count-scanned-2026-10-06.sh
cd "$(dirname "$0")/.." || exit 1

tmp=$(mktemp -d)
trap 'rm -rf "$tmp"' EXIT

# ── A. _cand-metric2（metric-derived-spacing 第 2 份）────────────
cat > "$tmp/A" <<'EOF'
https://api.example.com/
https://api.example.com/
https://api.example.com/
https://api.example.com/
https://api.example.com/
https://api.example.com/
https://api.example.com/
https://api.example.com/
https://api.example.com/
https://api.example.com/
https://api.example.com/inter/
https://api.example.com/
https://api.example.com/
https://api.example.com/
https://api.example.com/
https://api.example.com/
https://api.example.com/
https://api.example.com/
https://api.example.com/
https://api.example.com/
https://api.example.com/
https://api.example.com/
https://api.example.com/
https://api.example.com/
https://api.example.com/
https://api.example.com/
https://api.example.com/
https://api.example.com/
https://api.example.com/
https://api.example.com/blog/
https://api.example.com/
https://api.example.com/
https://api.example.com/
https://api.example.com/
https://api.example.com/
https://api.example.com/
https://api.example.com/
https://api.example.com/
https://api.example.com/
https://api.example.com/
https://api.example.com/
https://api.example.com/
https://api.example.com/
https://api.example.com/
https://api.example.com/
https://api.example.com/
EOF

# ── B. _cand-corner（圓角形狀）──────────────────────────────────
cat > "$tmp/B" <<'EOF'
https://api.example.com/
https://spectrum.adobe.com/
https://api.example.com/
https://api.example.com/
https://api.example.com/
https://api.example.com/
https://api.example.com/
https://api.example.com/blog/
https://api.example.com/
https://api.example.com/
https://api.example.com/corner-shape/
https://api.example.com/
https://api.example.com/
https://api.example.com/
https://developer.mozilla.org/en-US/docs/Web/CSS/corner-shape
https://api.example.com/codrops/
https://api.example.com/
https://api.example.com/
https://api.example.com/
https://api.example.com/
https://api.example.com/
https://api.example.com/
https://tailwindcss.com/
https://api.example.com/
https://getbootstrap.com/
https://api.example.com/
https://api.example.com/
https://api.example.com/
https://api.example.com/
https://api.example.com/
https://api.example.com/
https://api.example.com/
https://api.example.com/
https://unocss.dev/
https://vite.dev/
https://api.example.com/
https://api.example.com/
https://api.example.com/
https://api.example.com/
https://api.example.com/
https://api.example.com/
https://api.example.com/
https://api.example.com/
https://api.example.com/
https://api.example.com/
https://api.example.com/
https://developer.apple.com/design/
https://www.apple.com/
https://vercel.com/design
https://api.example.com/
https://api.example.com/
https://api.example.com/blog
https://api.example.com/
https://api.example.com/
https://api.example.com/
https://api.example.com/
https://api.example.com/
https://api.example.com/
https://api.example.com/
https://gsap.com/
https://api.example.com/
https://api.example.com/
https://api.example.com/
https://api.example.com/
https://api.example.com/
https://nuxt.com/
https://api.example.com/
https://api.example.com/
https://api.example.com/
https://api.example.com/
EOF

# ── C. _cand-textspace（斷行與字間）─────────────────────────────
cat > "$tmp/C" <<'EOF'
https://www.w3.org/TR/clreq/
https://api.example.com/jlreq/
https://api.example.com/
https://api.example.com/
https://api.example.com/
https://api.example.com/
https://api.example.com/
https://api.example.com/
https://api.example.com/
https://api.example.com/blog/
https://api.example.com/
https://api.example.com/
https://api.example.com/
https://api.example.com/
https://api.example.com/
https://api.example.com/
https://api.example.com/
https://api.example.com/
https://api.example.com/
https://api.example.com/
https://api.example.com/
https://api.example.com/
https://api.example.com/
https://api.example.com/
https://api.example.com/
https://api.example.com/jp/
https://api.example.com/
https://api.example.com/
https://api.example.com/
https://api.example.com/
EOF

norm() { sed -E 's#^https?://##; s#/$##' "$1" | sort -u; }

a=$(norm "$tmp/A" | wc -l | tr -d ' ')
b=$(norm "$tmp/B" | wc -l | tr -d ' ')
c=$(norm "$tmp/C" | wc -l | tr -d ' ')
cat "$tmp/A" "$tmp/B" "$tmp/C" > "$tmp/ALL"
all=$(norm "$tmp/ALL" | wc -l | tr -d ' ')

echo "=== 2026-10-06 候選站實測：實際掃過幾站 ==="
printf '%-46s %s\n' "A. _cand-metric2（metric-derived-spacing 第2份）" "$a 站"
printf '%-46s %s\n' "B. _cand-corner（圓角形狀）" "$b 站"
printf '%-46s %s\n' "C. _cand-textspace（斷行與字間）" "$c 站"
echo "----------------------------------------------------"
printf '%-46s %s\n' "三批合計（網域去重後）" "$all 站"
echo
echo "🔴 README 裡的數字必須用這三個，不是憑記憶寫的。"
echo "⚠ A+B+C = $((a+b+c))，去重後 $all —— 差額是三批之間重複掃的站"
echo "  （moderncss / thathtml / sarasoueidan / frontendmasters / thetype / 12daysofweb）"
