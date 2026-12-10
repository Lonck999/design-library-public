#!/usr/bin/env bash
# 2026-10-04 候選新維度「字型度量決定留白」的叢集驗真
#
# 這一族要問的是同一件事：
#   垂直方向的留白是**作者挑的數字**，還是**從字型度量算出來的**？
#   text-box-trim 砍掉 half-leading、cap/ex/lh 單位把長度綁在字型上、
#   margin-trim 砍掉容器邊緣的外距、font-size-adjust 對齊不同字型的 x-height。
#
# 🔴 G-20：每一項都排除 unset/initial/inherit/revert 的展開值
#    （09-28／09-29／10-02 三次假陽性都是 all:unset）
# 🔴 單位類（cap/ex/lh）必須用「數字緊貼單位」的 pattern，
#    否則 `ex` 會命中 flex / text / index 等任何含 ex 的字（會假陽性到爆）
#
# 用法：bash scripts/_gap-metric-2026-10-04.sh
cd "$(dirname "$0")/.." || exit 1

echo "=== 範圍：$(ls -d bundles/*/ | wc -l | tr -d ' ') bundle / $(ls captures/*/styles.css | wc -l | tr -d ' ') capture ==="
echo

# $1 標籤  $2 pattern  $3=raw 代表不做 unset 過濾（單位類沒有 prop:value 形狀）
row() {
  local label="$1" pat="$2" mode="${3:-prop}"
  local b c bn cn
  if [ "$mode" = "prop" ]; then
    b=$(grep -rhoE "$pat\s*:\s*[^;}]{0,60}" bundles/*/ --include=*.css 2>/dev/null | grep -vcE ':\s*(unset|initial|inherit|revert)')
    c=$(grep -rhoE "$pat\s*:\s*[^;}]{0,60}" captures/*/styles.css 2>/dev/null | grep -vcE ':\s*(unset|initial|inherit|revert)')
    bn=$(grep -rlE "$pat\s*:\s*[^;}]*" bundles/*/ --include=*.css 2>/dev/null | cut -d/ -f2 | sort -u | tr '\n' ' ')
    cn=$(for f in captures/*/styles.css; do
          h=$(grep -ohE "$pat\s*:\s*[^;}]{0,60}" "$f" 2>/dev/null | grep -vcE ':\s*(unset|initial|inherit|revert)')
          [ "$h" -gt 0 ] && echo "$(basename "$(dirname "$f")"):$h"
        done | sort -t: -k2 -rn | head -6 | tr '\n' ' ')
  else
    b=$(grep -rhoE "$pat" bundles/*/ --include=*.css 2>/dev/null | wc -l | tr -d ' ')
    c=$(grep -rhoE "$pat" captures/*/styles.css 2>/dev/null | wc -l | tr -d ' ')
    bn=$(grep -rlE "$pat" bundles/*/ --include=*.css 2>/dev/null | cut -d/ -f2 | sort -u | tr '\n' ' ')
    cn=$(for f in captures/*/styles.css; do
          h=$(grep -ohE "$pat" "$f" 2>/dev/null | wc -l | tr -d ' ')
          [ "$h" -gt 0 ] && echo "$(basename "$(dirname "$f")"):$h"
        done | sort -t: -k2 -rn | head -6 | tr '\n' ' ')
  fi
  printf '%-26s bundle=%-5s capture=%-5s\n' "$label" "$b" "$c"
  printf '%s\n' "    bundle側: ${bn:-—}"
  printf '%s\n' "    capture側: ${cn:-—}"
}

echo "########## A. 砍掉 half-leading（本族核心） ##########"
row "text-box-trim"        'text-box-trim'
row "text-box-edge"        'text-box-edge'
row "text-box(簡寫)"       'text-box'
row "leading-trim(舊名)"   'leading-trim'
echo
echo "########## B. 長度單位綁在字型度量上 ##########"
row "[0-9]cap"             '[0-9.]+cap\b' raw
row "[0-9]ex"              '[0-9.]+ex\b' raw
row "[0-9]ch"              '[0-9.]+ch\b' raw
row "[0-9]lh / rlh"        '[0-9.]+r?lh\b' raw
row "[0-9]ic"              '[0-9.]+ic\b' raw
echo
echo "########## C. 字型之間的度量對齊 ##########"
row "font-size-adjust"     'font-size-adjust'
row "font-synthesis"       'font-synthesis'
row "font-palette"         'font-palette'
row "font-optical-sizing"  'font-optical-sizing'
echo
echo "########## D. 容器邊緣的外距裁切 ##########"
row "margin-trim"          'margin-trim'
echo
echo "########## 對照組（尺沒壞） ##########"
row "line-height"          'line-height'
row "[0-9]rem"             '[0-9.]+rem\b' raw
