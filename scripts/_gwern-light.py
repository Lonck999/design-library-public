import re, json, sys
css = open('captures/gwern-net/styles.css', encoding='utf-8', errors='replace').read()

# 找出所有 :root{...} 區塊
blocks = []
for m in re.finditer(r':root\s*\{', css):
    i = m.end(); depth = 1
    while i < len(css) and depth:
        if css[i] == '{': depth += 1
        elif css[i] == '}': depth -= 1
        i += 1
    body = css[m.end():i-1]
    if '--GW-body-background-color' in body:
        blocks.append(body)

print(f'找到 {len(blocks)} 個含 body-background 的 :root 區塊', file=sys.stderr)
for b in blocks:
    vars_ = dict(re.findall(r'(--[A-Za-z0-9_-]+)\s*:\s*([^;]+);', b))
    bg = vars_.get('--GW-body-background-color', '?').strip()
    print(f'\n===== 底色 {bg}  變數 {len(vars_)} 個', file=sys.stderr)
    if bg in ('#fff', '#ffffff'):
        json.dump(vars_, open('/tmp/gwern-light-vars.json', 'w'), ensure_ascii=False, indent=1)
        keys = ['--GW-body-background-color','--GW-body-text-color','--GW-body-link-color',
                '--GW-body-link-visited-color','--GW-body-link-hover-color',
                '--GW-blockquote-background-color-level-one','--GW-blockquote-border-color-level-one',
                '--GW-TOC-background-color','--GW-TOC-border-color',
                '--GW-skip-to-content-background-color','--GW-text-selection-background-color',
                '--GW-hyperlink-color','--GW-sidenote-background-color']
        for k in keys:
            if k in vars_: print(f'   {k}: {vars_[k].strip()}')
        print(f'   → 已寫入 /tmp/gwern-light-vars.json（{len(vars_)} 個）')
