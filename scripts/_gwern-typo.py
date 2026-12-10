import re, json
css = open('captures/gwern-net/styles.css', encoding='utf-8', errors='replace').read()

def rules_for(prop):
    """回傳 [(選擇器, 宣告)] —— 找出真的用了該屬性的規則"""
    out = []
    for m in re.finditer(r'([^{}]+)\{([^{}]*)\}', css):
        sel, body = m.group(1).strip(), m.group(2)
        for d in re.finditer(rf'(?<![\w-]){re.escape(prop)}\s*:\s*([^;]+)', body):
            v = d.group(1).strip()
            if v.lower() in ('unset', 'initial', 'normal', 'none', 'auto', 'inherit'):
                continue
            sel_short = re.sub(r'\s+', ' ', sel)[-120:]
            out.append((sel_short, v))
    return out

for prop in ['font-variant-numeric', 'font-variant-caps', 'font-feature-settings',
             'text-indent', 'hyphens', 'float', 'column-count', 'column-gap',
             'shape-outside', 'initial-letter', 'text-wrap', 'letter-spacing',
             'font-synthesis', 'text-rendering', 'font-variant-ligatures']:
    rs = rules_for(prop)
    if not rs:
        continue
    print(f'\n########## {prop}  ({len(rs)} 條)')
    seen = set()
    for sel, v in rs:
        key = (sel, v)
        if key in seen: continue
        seen.add(key)
        if len(seen) > 12: break
        print(f'  {v:<42} ← {sel}')
