#!/usr/bin/env bash
# 找 service-manual.nhs.uk 上「元件在頂層文件、不在 iframe 裡」且樣本夠多的頁面。
# 背景：/design-system/components/buttons 的示範元件全包在 <iframe> 裡，
#       capture.mjs 的 deepQueryAll 穿得過 shadow DOM 但穿不過 iframe → 按鈕抽到 0 顆（G-7 同型）。
set -u
UA="Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) Chrome/126"
for p in \
  "/" \
  "/design-system" \
  "/design-system/styles" \
  "/design-system/styles/colour" \
  "/design-system/styles/typography" \
  "/design-system/components" \
  "/design-system/patterns" \
  "/content" \
  "/accessibility" \
  "/design-system/components/action-link" \
  "/design-system/components/care-cards" \
  "/design-system/components/warning-callout" \
  "/design-system/components/task-list"
do
  u="https://api.example.com${p}"
  code=$(curl -sL "$u" -A "$UA" -o /tmp/sm.html -w "%{http_code}")
  ifr=$(grep -o '<iframe' /tmp/sm.html | wc -l | tr -d ' ')
  btn=$(grep -o 'nhsuk-button' /tmp/sm.html | wc -l | tr -d ' ')
  # 扣掉 cookie banner 與搜尋鍵這兩種一定會被當第三方／單顆的
  ck=$(grep -o 'nhsuk-cookie-banner__link' /tmp/sm.html | wc -l | tr -d ' ')
  card=$(grep -o 'nhsuk-card' /tmp/sm.html | wc -l | tr -d ' ')
  link=$(grep -o 'nhsuk-action-link\|nhsuk-link' /tmp/sm.html | wc -l | tr -d ' ')
  printf "%-46s http=%s size=%-7s iframe=%-3s nhsuk-button=%-4s (cookie=%s) card=%-4s link=%s\n" \
    "$p" "$code" "$(wc -c < /tmp/sm.html | tr -d ' ')" "$ifr" "$btn" "$ck" "$card" "$link"
done
