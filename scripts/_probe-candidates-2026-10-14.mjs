// 一次性：選站前先驗「它現在真的在用那些特徵」(G-78)
// 抓首頁 HTML + 所有 <link rel=stylesheet> 的 CSS，數特徵命中次數。
const SIGS = {
  'form-stateful': [':user-invalid', ':user-valid', ':invalid', ':valid', 'accent-color',
    '::file-selector-button', ':has(', ':checked', '::placeholder', 'field-sizing',
    '::picker(', 'appearance:base', 'appearance: base'],
  'cjk-line-breaking': ['auto-phrase', 'line-break', 'text-wrap:pretty', 'text-wrap: pretty',
    'palt', 'text-spacing', 'word-break', ':lang(', 'font-feature-settings', 'text-autospace',
    'ruby-', 'proportional-width'],
  'metric-derived-spacing': ['text-box-trim', 'text-box-edge', 'text-box:', 'leading-trim',
    'cap)', 'calc(1lh', '1lh', '0.5lh', 'rlh', 'ex)', 'ch)'],
  'scroll-boundary': ['overscroll-behavior', 'scrollbar-gutter', 'overflow-anchor',
    'overflow:clip', 'overflow: clip', 'scrollbar-width', 'scrollbar-color', 'scroll-padding'],
  'vertical-writing': ['writing-mode', 'vertical-rl', 'text-orientation', 'text-combine-upright',
    'ruby-position', 'block-size', 'inline-size', 'margin-block', 'padding-inline'],
};

const CANDIDATES = process.argv.slice(2);

async function get(url, timeout = 25000) {
  const ac = new AbortController();
  const t = setTimeout(() => ac.abort(), timeout);
  try {
    const r = await fetch(url, {
      signal: ac.signal,
      headers: { 'user-agent': 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/129.0 Safari/537.36' },
    });
    return { ok: r.ok, status: r.status, body: r.ok ? await r.text() : '' };
  } catch (e) {
    return { ok: false, status: String(e.name || e.message), body: '' };
  } finally { clearTimeout(t); }
}

for (const entry of CANDIDATES) {
  const [style, url] = entry.split('|');
  const page = await get(url);
  if (!page.ok) { console.log(`\n=== ${url} [${style}] → ✗ HTTP ${page.status}`); continue; }
  const base = new URL(url);
  const hrefs = [...page.body.matchAll(/<link[^>]+rel=["']?stylesheet["']?[^>]*>/gi)]
    .map(m => (m[0].match(/href=["']([^"']+)["']/) || [])[1]).filter(Boolean)
    .map(h => { try { return new URL(h, base).href; } catch { return null; } }).filter(Boolean);
  const inline = [...page.body.matchAll(/<style[^>]*>([\s\S]*?)<\/style>/gi)].map(m => m[1]).join('\n');
  let css = inline;
  let fetched = 0;
  for (const h of hrefs.slice(0, 12)) {
    const r = await get(h, 20000);
    if (r.ok) { css += '\n' + r.body; fetched++; }
  }
  const hay = (css + '\n' + page.body).replace(/\s*:\s*/g, ':');
  const hits = {};
  for (const sig of SIGS[style]) {
    const needle = sig.replace(/\s*:\s*/g, ':');
    const n = hay.split(needle).length - 1;
    if (n) hits[sig] = n;
  }
  const total = Object.values(hits).reduce((a, b) => a + b, 0);
  console.log(`\n=== ${url} [${style}]`);
  console.log(`    css: ${(css.length / 1024).toFixed(0)}KB (inline ${(inline.length / 1024).toFixed(0)}KB + ${fetched}/${hrefs.length} files)`);
  console.log(`    總命中 ${total}：`, JSON.stringify(hits));
}
