#!/bin/bash
# 反向驗證 _verify-cdp-cleanup.mjs：植入 bug → 必須抓到 → 還原 → 必須全綠
#
# 🔴 只看測試變綠沒有意義 —— 那正是它壞掉時在做的事。
#
# ⚠️ 2026-09-17 第一版有兩個假綠燈，都是「沒有斷言在測那件事」：
#    · close() 不冪等 → 25/25 全過（二次呼叫的錯誤被 node 吞掉，exit 仍 0）
#    · attached 也殺 → 25/25 全過（根本沒有 attach 情境的 case）
#    → 補了 ⑥ 冪等（連續呼叫三次）與 ⑦ attached 安全（起一個假裝是他的瀏覽器）
#
# 🔴 每個 case 之間必須清場，否則上一輪的孤兒會讓下一輪的
#    「起始時乾淨」斷言失敗 → 看起來像植入被抓到，實際是污染。
set -u
cd ~/AIAgent/design-library/scripts

# 🔴 用 git 當還原基準，不要用「執行時的 cp 備份」。
#    2026-09-17 踩雷：第一版在 case 中途 crash，`restore()` 沒跑到，
#    於是**下一次執行時的 `cp capture.mjs $BAK` 備份到的是植入後的版本** ——
#    ⑥ 的「前綴檢查拿掉」就這樣悄悄留在檔案裡，
#    而最後一行照樣印「✅ capture.mjs 無殘留」（它只比對自己那份髒備份）。
#    ⚠️ **自我比對的「無殘留」是假的保證。**
if ! git diff --quiet -- capture.mjs 2>/dev/null; then
  echo "⚠️  capture.mjs 有未 commit 的改動 —— 先 commit 或 stash，"
  echo "    否則這支腳本的還原會把你的改動一起蓋掉。"
  git diff --stat -- capture.mjs
  exit 2
fi

restore() {
  git checkout -- capture.mjs
  # 🔴 驗還原真的成功（不信 git 的回傳值）
  git diff --quiet -- capture.mjs || { echo "🔴 還原失敗！"; exit 3; }
}

clean() {
  ~/.hermes/hermes-agent/venv/bin/python \
    ~/.hermes/scripts/headless_chrome_reaper.py --min-age 0 --force >/dev/null 2>&1
  for d in $(ls -d /tmp/dl-capture-* /tmp/_foreign-* /tmp/_cdpcleanup-* 2>/dev/null); do
    rm -rf "$d"
  done
  sleep 2
}

run() {
  printf '%-44s → ' "$1"
  # 🔴 抓最後一行的 N/M；crash 時印出的是 "Node.js vXX" —— 要看得出差別
  out=$(node _verify-cdp-cleanup.mjs 2>&1 | tail -1)
  echo "$out"
  restore
  clean
}

inject() { python3 - "$1" "$2" <<'PY'
import pathlib, sys
p = pathlib.Path('capture.mjs'); s = p.read_text()
old, new = sys.argv[1], sys.argv[2]
assert old in s, f'找不到植入點: {old[:60]}'
p.write_text(s.replace(old, new))
PY
}

clean
echo "=== 基準（必須全綠）==="
run "（未植入）"

echo
echo "=== 植入（每一條都必須讓分數下降）==="

inject "    this.#hook();

    const t0" "    // INJECTED: no hook

    const t0"
run "① #hook 不掛（回到舊行為）"

inject "    if (!this.persistProfile && this.profile?.startsWith('/tmp/')) {" "    if (false) {"
run "② profile 不刪"

inject "    if (this.closed) return;
    this.closed = true;" "    // INJECTED: not idempotent"
run "③ close() 不冪等"

inject "this.onSignal = (sig) => { this.close(); process.exit(sig === 'SIGINT' ? 130 : 143); };" \
       "this.onSignal = (sig) => { this.close(); };"
run "④ SIGINT handler 不 exit"

inject "    if (this.attached) { this.#unhook(); return; }" "    // INJECTED: kill even when attached"
run "⑤ attached 也殺（預期不掉分，見下註）"

inject "    if (!this.persistProfile && this.profile?.startsWith('/tmp/')) {" \
       "    if (!this.persistProfile) {"
run "⑥ profile 前綴檢查拿掉（預期不掉分，見下註）"

cat <<'NOTE'

🔴 ⑤⑥ 預期「不掉分」—— 這不是測試漏了，是那兩個植入在現況下無害。
   2026-09-17 逐一實測過（`/tmp/_att2/probe.mjs`、`/tmp/_pfx_probe.mjs`）：

   ⑤ attached 模式下 `this.proc` 是 **null** →
      就算拿掉 `if (this.attached) return`，`process.kill(-this.proc.pid)`
      也會拋 TypeError 並被 catch 吞掉，瀏覽器仍然活著。
      → 那個 guard 是**第二道防線**。必須留著：哪天 attached 模式
        補上 `this.proc`，它就是唯一防線。

   ⑥ `launch()` 裡 `profile = opts.userDataDir || '/tmp/dl-capture-...'`
      且 `persistProfile = !!opts.userDataDir` —— 兩者連動，所以
      「profile 不在 /tmp 但 persistProfile 是 false」**無法發生**。
      → 前綴檢查防的是「未來有人改掉預設 profile 路徑」。

   ⚠️ **分不清「測試漏了」與「植入無害」時，去讀那段程式碼的前後條件，
      不要直接加斷言** —— 為無法觸發的情境寫斷言，等於給自己一個
      永遠綠燈、永遠不會響的假防線。
NOTE

echo
echo "=== 還原後（必須回到全綠）==="
restore
run "（還原）"
git diff --quiet -- capture.mjs && echo "✅ capture.mjs 與 git HEAD 一致（真的無殘留）"
