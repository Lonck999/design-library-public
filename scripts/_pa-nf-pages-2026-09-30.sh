#!/usr/bin/env bash
# nhsuk-frontend 官方預覽站：找「頂層文件就有真元件、無 iframe」的頁面
set -u
UA="Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) Chrome/126"
B="https://api.example.com/nhsuk-frontend"
for p in button card checkboxes radios input details "warning-callout" "task-list" "action-link" tables tag; do
  u="$B/components/$p/"
  code=$(curl -sL "$u" -A "$UA" -o /tmp/nf2.html -w "%{http_code}")
  printf "%-16s http=%s size=%-7s iframe=%-3s button=%-4s nhsuk-button=%-4s card=%-4s link=%-4s input=%s\n" \
    "$p" "$code" "$(wc -c < /tmp/nf2.html | tr -d ' ')" \
    "$(grep -o '<iframe' /tmp/nf2.html | wc -l | tr -d ' ')" \
    "$(grep -o '<button' /tmp/nf2.html | wc -l | tr -d ' ')" \
    "$(grep -o 'nhsuk-button' /tmp/nf2.html | wc -l | tr -d ' ')" \
    "$(grep -o 'nhsuk-card' /tmp/nf2.html | wc -l | tr -d ' ')" \
    "$(grep -o 'nhsuk-link\|nhsuk-action-link' /tmp/nf2.html | wc -l | tr -d ' ')" \
    "$(grep -o '<input' /tmp/nf2.html | wc -l | tr -d ' ')"
done
