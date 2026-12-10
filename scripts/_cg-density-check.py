import re
css = open('~/AIAgent/design-library/captures/cloudscape/styles.css', encoding='utf-8', errors='replace').read()

# 找出所有含 --space-scaled 定義的規則區塊
blocks = re.findall(r'([^{}]{0,400})\{([^{}]*--space-scaled-[^{}]*)\}', css)
print('含 --space-scaled 定義的區塊數:', len(blocks))
for sel, body in blocks:
    sel = sel.strip().replace('\n', ' ')[-180:]
    n_scaled = len(re.findall(r'--space-scaled-[a-z0-9-]+-[a-z0-9]{6}\s*:', body))
    n_static = len(re.findall(r'--space-static-[a-z0-9-]+-[a-z0-9]{6}\s*:', body))
    n_base = len(re.findall(r'--space-(none|xxxs|xxs|xs|s|m|l|xl|xxl|xxxl)-[a-z0-9]{6}\s*:', body))
    print(f'\n=== SEL: ...{sel}')
    print(f'    scaled定義={n_scaled}  static定義={n_static}  base定義={n_base}')
    # 印出 scaled 尺標的對應
    for m in re.finditer(r'--space-scaled-(xxxs|xxs|xs|s|m|l|xl|xxl|xxxl)-[a-z0-9]{6}\s*:\s*var\(--space-([a-z0-9-]+)-[a-z0-9]{6}\)', body):
        print(f'      scaled-{m.group(1):5s} -> {m.group(2)}')
