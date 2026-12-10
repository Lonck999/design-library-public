#!/usr/bin/env bash
# NHS frontend 的元件示範是否有「不用 iframe」的版本？
# 需求：頂層文件就有真按鈕與卡片（capture.mjs 穿不過 iframe），
#       且 CSS 仍是帶 198 個 forced-colors 區塊的 nhsuk-frontend。
set -u
UA="Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) Chrome/126"
for u in \
  "https://api.example.com/nhsuk-frontend/" \
  "https://api.example.com/nhsuk-frontend/components/button.html" \
  "https://api.example.com/nhsuk-frontend/examples/" \
  "https://api.example.com/design-example/components/care-cards/non-urgent" \
  "https://api.example.com/design-example/components/buttons/default"
do
  code=$(curl -sL "$u" -A "$UA" -o /tmp/nf.html -w "%{http_code}")
  printf "%-70s http=%s size=%-7s iframe=%-3s button=%-4s nhsuk-button=%-4s card=%-4s css=%s\n" \
    "$u" "$code" "$(wc -c < /tmp/nf.html | tr -d ' ')" \
    "$(grep -o '<iframe' /tmp/nf.html | wc -l | tr -d ' ')" \
    "$(grep -o '<button' /tmp/nf.html | wc -l | tr -d ' ')" \
    "$(grep -o 'nhsuk-button' /tmp/nf.html | wc -l | tr -d ' ')" \
    "$(grep -o 'nhsuk-card' /tmp/nf.html | wc -l | tr -d ' ')" \
    "$(grep -oE 'href="[^"]*\.css[^"]*"' /tmp/nf.html | head -2 | tr '\n' ' ')"
done
