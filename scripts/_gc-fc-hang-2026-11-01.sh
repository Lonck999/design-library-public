#!/usr/bin/env bash
# 2026-11-01 最小重現：Chrome forced-colors ＋ 直排 ＋ text-combine-upright ≥2 字 ＋ 拉丁字型 ⇒ 渲染器卡死
# 用法：bash scripts/_gc-fc-hang-2026-11-01.sh
# 預期（Chrome 156.0.8078.74 headless，macOS）：
#   卡死 a1 Arial 80        卡死 a2 Georgia 80     卡死 a3 system-ui 80
#   OK   b1 Arial 8（1 字） OK   b2 Hiragino 80     OK   b3 forced-color-adjust:none
#   OK   c1 forced-colors 關閉（同 a1）
# 卡死的判準：導覽後 Runtime.evaluate('document.title') 6 秒不回。
set -euo pipefail
cd "$(dirname "$0")/.."
D=$(mktemp -d /tmp/_tmp-fchang.XXXX)
p(){ printf '<!doctype html><title>x</title><p style="writing-mode:vertical-rl;font-family:%s;%s"><span style="text-combine-upright:all">%s</span></p>' "$2" "$3" "$4" > "$D/$1.html"; }
p a1 'Arial' '' '80'
p a2 'Georgia' '' '80'
p a3 'system-ui' '' '80'
p b1 'Arial' '' '8'
p b2 '"Hiragino Kaku Gothic ProN"' '' '80'
p b3 'Arial' 'forced-color-adjust:none' '80'
echo "== forced-colors: active =="
node scripts/_gc-fc-hang-probe.mjs "$D"/a1.html "$D"/a2.html "$D"/a3.html "$D"/b1.html "$D"/b2.html "$D"/b3.html
echo "== forced-colors 關閉（對照）=="
node scripts/_gc-fc-hang-probe-nf.mjs "$D"/a1.html
rm -r "$D"
