#!/usr/bin/env bash
# NHS 候選頁面比較：哪一頁的元件在「頂層文件」而不是 iframe 裡
# （capture.mjs 的 deepQueryAll 穿得過 shadow DOM，穿不過 iframe —— G-7 同型）
set -u
for u in \
  "https://api.example.com/" \
  "https://api.example.com/nhs-services/gps/" \
  "https://api.example.com/conditions/" \
  "https://api.example.com/design-example/components/buttons/default" \
  "https://api.example.com/design-system/styles/colour"
do
  code=$(curl -sL "$u" -A "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) Chrome/126" -o /tmp/nhsp.html -w "%{http_code}")
  echo "=== $u  http=$code size=$(wc -c < /tmp/nhsp.html)"
  echo "    iframe=$(grep -o '<iframe' /tmp/nhsp.html | wc -l | tr -d ' ')" \
       "button=$(grep -o '<button' /tmp/nhsp.html | wc -l | tr -d ' ')" \
       "nhsuk-button=$(grep -o 'nhsuk-button' /tmp/nhsp.html | wc -l | tr -d ' ')" \
       "nhsuk-card=$(grep -o 'nhsuk-card' /tmp/nhsp.html | wc -l | tr -d ' ')" \
       "nhsuk-link=$(grep -o 'nhsuk-link' /tmp/nhsp.html | wc -l | tr -d ' ')"
done
