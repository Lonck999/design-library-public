#!/usr/bin/env python3
"""_se-kit-2026-11-11.py — 產生 bundles/settle-curve/examples/ui-kit.html 的曲線圖區塊。
曲線停點**直接讀 tokens/spring.css**（不在這裡另寫一份數字），畫成 SVG polyline。
元件區由 node 跑 components.bundle.js 產生（同一份輸出，避免手抄 markup 與元件漂移 —— G-206②）。
用法：python3 scripts/_se-kit-2026-11-11.py [bundle]
"""
import json, re, subprocess, sys
from pathlib import Path
ROOT = Path(__file__).resolve().parent.parent
B = sys.argv[1] if len(sys.argv) > 1 else 'settle-curve'
D = ROOT / 'bundles' / B
spring = (D / 'tokens' / 'spring.css').read_text()
root = spring.split('@supports')[0]
curves = re.findall(r'--se-ease-([a-z-]+):\s*linear\(([^;]*)\);', root)
durs = dict(re.findall(r'--se-dur-([a-z-]+):\s*([0-9.]+s);', root))
def stops(lin):
    pts = [p.strip().split() for p in lin.split(',')]; n = len(pts); out = []
    for i, p in enumerate(pts):
        out.append((float(p[1].rstrip('%')) / 100 if len(p) > 1 else i / (n - 1), float(p[0])))
    return out
W, H, PAD = 160, 96, 10
def plot(st):
    lo, hi = -0.05, 1.08
    pts = ' '.join(f'{PAD + x * (W - 2 * PAD):.1f},{H - PAD - (y - lo) / (hi - lo) * (H - 2 * PAD):.1f}' for x, y in st)
    y1 = H - PAD - (1 - lo) / (hi - lo) * (H - 2 * PAD)
    return (f'<svg class="kit-plot" viewBox="0 0 {W} {H}" role="img" aria-label="曲線圖">'
            f'<line x1="{PAD}" x2="{W-PAD}" y1="{y1:.1f}" y2="{y1:.1f}" class="kit-plot__one"/>'
            f'<polyline points="{pts}" class="kit-plot__line"/>'
            + (f'<text x="{W-PAD}" y="{H-2}" text-anchor="end" class="kit-plot__peak">max {max(v for _, v in st):.4f}</text>' if max(v for _, v in st) > 1.0001 else '')
            + '</svg>')
cells = []
for name, lin in curves:
    st = stops(lin); peak = max(v for _, v in st)
    bounce = peak > 1.0001
    cells.append(f'<figure class="kit-curve" data-curve="{name}">{plot(st)}<figcaption><b>--se-ease-{name}</b>'
                 f'<span>{durs.get(name, "?")} ・ {len(st)} 停點 ・ 峰值 {peak:.4f}{" ・ 回彈" if bounce else ""}</span></figcaption></figure>')
js = (D / 'components' / 'components.bundle.js').read_text()
gen = subprocess.run(['node', '-e', js + r'''
const A = module.exports;
const out = {
  prompt: A.Prompt({ text: "把 Clerk 驗證加進我的 app：clerk.com/SKILL.md", action: "複製提示詞", done: "已複製" }),
  cards: [["使用者驗證", "登入、註冊、多因素，一個元件包完。"], ["組織", "B2B 多租戶、角色與邀請。"], ["帳務", "訂閱方案與付款頁。"], ["Webhooks", "使用者事件同步到你的資料庫。"]].map(([t, x], i) => A.Card({ title: t, text: x, href: "#", icon: ["user", "team", "card", "hook"][i] })).join(""),
  discs: [["為什麼高度用慢、無回彈？", "這一段就是用 slow 展開的：grid-template-rows 從 0fr 走到 1fr，曲線 spring(0.3, 0) 取樣成 20 個停點。", true], ["為什麼按壓用回彈？", "上面膠囊的按鈕放開時會回到 1.0006 再落回 1 —— 位移量 0.06 乘上曲線峰值的 1%。量小到看不出數字，但手指感覺得到。", false], ["減少動作時會怎樣？", "motion.css 整份包在 prefers-reduced-motion: no-preference 裡；系統開了「減少動態效果」，這個手風琴會直接打開，沒有中間幀。", false]].map(([t, x, o]) => A.Disclosure({ title: t, text: x, open: o })).join(""),
  badge: A.Badge({ text: "已儲存設定", hidden: true }),
};
process.stdout.write(JSON.stringify(out));
'''], capture_output=True, text=True, check=True)
g = json.loads(gen.stdout)
html = f'''<!doctype html>
<html lang="zh-Hant">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Settle Curve — UI Kit</title>
<link rel="stylesheet" href="../styles.css">
<style>
  /* 例頁專用（不屬於 bundle）*/
  .kit-head {{ padding-block: 56px 32px; display: grid; gap: 16px; }}
  .kit-head p, .kit-p {{ max-inline-size: 64ch; color: var(--se-ink-soft); }}
  .kit-head code, .kit-p code {{ white-space: nowrap; font: 13px/1 var(--se-mono); background: var(--se-surface); box-shadow: 0 0 0 .5px var(--se-line); padding: 2px 5px; border-radius: 4px; color: var(--se-ink); }}
  .kit-h {{ margin: 56px 0 8px; font-size: 20px; letter-spacing: -.2px; }}
  .kit-p {{ margin: 0 0 20px; font-size: var(--se-small); line-height: var(--se-small-lh); }}
  .kit-curves {{ display: grid; gap: 12px; grid-template-columns: repeat(auto-fill, minmax(min(100%, 17rem), 1fr)); }}
  .kit-curve {{ margin: 0; padding: 12px; border-radius: var(--se-radius-lg); background: var(--se-surface); box-shadow: 0 0 0 .5px var(--se-line); display: grid; gap: 8px; }}
  .kit-curve figcaption {{ display: grid; gap: 2px; align-content: start; min-block-size: 36px; overflow-wrap: anywhere; font-size: 12px; line-height: 16px; }}
  .kit-curve figcaption b {{ font: 500 12px/16px var(--se-mono); }}
  .kit-curve figcaption span {{ color: var(--se-ink-soft); }}
  .kit-plot {{ inline-size: 100%; block-size: auto; }}
  .kit-plot__one {{ stroke: var(--se-gray-500); stroke-width: 1; stroke-dasharray: 3 3; }}
  .kit-plot__peak {{ fill: var(--se-ink); font: 500 9px/1 var(--se-mono); }}
  .kit-plot__line {{ fill: none; stroke: var(--se-ink); stroke-width: 1.75; stroke-linejoin: round; }}
  .kit-hero {{ display: grid; gap: 20px; justify-items: center; padding: 40px 24px; border-radius: var(--se-radius-xl); background: var(--se-surface); box-shadow: 0 0 0 .5px var(--se-line); }}
  .kit-row {{ display: flex; justify-content: center; flex-wrap: wrap; gap: 16px; align-items: center; }}
  .kit-toggle {{ border: 0; padding: 0 14px; line-height: 32px; border-radius: 999px; background: var(--se-surface); box-shadow: 0 0 0 .5px var(--se-line), 0 1px 2px rgb(0 0 0 / .06); color: var(--se-ink); font: 500 13px/32px var(--se-font); cursor: pointer; }}
  .kit-dark {{ padding: 32px 24px; border-radius: var(--se-radius-xl); background: var(--se-bg); color: var(--se-ink); display: grid; gap: 16px; justify-items: center; }}
  .kit-discs {{ max-inline-size: none; }}
  footer {{ padding-block: 64px; font-size: var(--se-small); color: var(--se-ink-soft); }}
</style>
</head>
<body>
<a class="se-skip" href="#main">跳至主要內容</a>
<main id="main" class="se-container">
  <header class="kit-head">
    <h1>Settle Curve</h1>
    <p>每一個動作的速度曲線都是彈簧算出來的：時長＋回彈兩個參數，取樣成 <code>linear()</code> 的多個停點，CSS transition 就能跑出「越過終點再落回」。曲線是有名字的 token，元件只挑名字不寫數字；使用者要求減少動作時，transition 整個不存在。拆解自 <a href="https://api.example.com/">clerk.com</a> 首頁（擷取 2026-11-11）。</p>
  </header>

  <h2 class="kit-h">七條曲線</h2>
  <p class="kit-p">虛線是終點 1。有回彈的三條（<code>quick-bounce</code>、<code>press</code>、<code>std-bounce</code>）越過虛線再落回，右上角標出峰值 —— <code>press</code> 只越過 1%，縮圖上幾乎貼著虛線，那正是按鈕該有的量；其餘四條從下方貼近、不越過。停點逐字取自原站。</p>
  <div class="kit-curves">
    {"".join(cells)}
  </div>

  <h2 class="kit-h">按壓與交換：玻璃膠囊</h2>
  <p class="kit-p">按住右側按鈕會縮到 0.94，放開時回彈（<code>press</code>）。點一下標籤交換成「已複製」：字的 opacity／模糊／縮放用無回彈的 <code>fade</code>。滑過時左邊的頭像散開，位移用 <code>std-bounce</code>。</p>
  <div class="kit-hero">
    {g["prompt"]}
    <div class="kit-row">
      <button type="button" class="kit-toggle" id="kit-badge-btn">顯示／隱藏訊息</button>
      {g["badge"]}
    </div>
  </div>

  <h2 class="kit-h">卡片：hover 時圖示跳一下</h2>
  <p class="kit-p">圖示放大到 1.12，用 <code>quick-bounce</code>，延遲 80ms（原站 <code>group-hover:[transition:scale_spring(0.12,0.3)_80ms]</code>）。</p>
  <div class="se-grid">{g["cards"]}</div>

  <h2 class="kit-h">手風琴：高度用慢、無回彈</h2>
  <p class="kit-p">內容區用 <code>grid-template-rows: 0fr → 1fr</code> 展開，曲線 <code>slow</code>（0.6s）。高度不能回彈：它一過衝，下方整頁都會跟著抖。</p>
  <div class="kit-discs">{g["discs"]}</div>

  <h2 class="kit-h">暗色</h2>
  <p class="kit-p">原站用 class 切主題（不讀 <code>prefers-color-scheme</code>）。祖先掛 <code>.dark</code>，曲線不變、只換色。</p>
  <div class="kit-dark dark">
    {g["prompt"].replace('aria-label="複製提示詞"', 'aria-label="複製提示詞（暗色）"')}
    <div class="kit-curves" style="inline-size:100%">{cells[3]}{cells[5]}</div>
    <div class="kit-row"><button type="button" class="kit-toggle" data-badge="dark">顯示／隱藏訊息</button><span class="se-badge" role="status" hidden>已儲存設定</span></div>
  </div>

  <footer>Settle Curve — design-library bundle。字型改用系統字（原站 suisse／soehneMono 為商用授權）。</footer>
</main>
<script src="../components/components.bundle.js"></script>
<script>
  SettleCurve.wire(document);
  document.querySelectorAll(".kit-toggle").forEach(function (b) {{
    var s = b.parentElement.querySelector(".se-badge");
    b.addEventListener("click", function () {{ s.hidden = !s.hidden; }});
  }});
</script>
</body>
</html>
'''
(D / 'examples' / 'ui-kit.html').write_text(html)
print(f'curves={len(cells)} written {D / "examples" / "ui-kit.html"}')
