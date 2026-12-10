#!/usr/bin/env python3
"""量候選站服務端 CSS 的真實規則數（G-20：grep 到字串 != 它被定義）。"""
import re, sys, urllib.request, urllib.parse

UA = ("Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 "
      "(KHTML, like Gecko) Chrome/192.0.2.1 Safari/537.36")


def get(url, timeout=25):
    req = urllib.request.Request(url, headers={"User-Agent": UA})
    with urllib.request.urlopen(req, timeout=timeout) as r:
        return r.read().decode("utf-8", "replace"), r.geturl()


def collect_css(host):
    base = "https://" + host + "/"
    html, final = get(base)
    css = ""
    for m in re.finditer(r'<link[^>]+>', html, re.I):
        tag = m.group(0)
        if not re.search(r'rel=["\']?stylesheet', tag, re.I):
            continue
        h = re.search(r'href=["\']([^"\']+)["\']', tag, re.I)
        if not h:
            continue
        css += "\n" + fetch_quiet(urllib.parse.urljoin(final, h.group(1)))
    for m in re.finditer(r'<style[^>]*>(.*?)</style>', html, re.S | re.I):
        css += "\n" + m.group(1)
    return css


def fetch_quiet(u):
    try:
        return get(u, 20)[0]
    except Exception:
        return ""


METRICS = [
    ("clamp",          r'clamp\('),
    ("@container",     r'@container'),
    ("container-type", r'container-type'),
    ("grid-areas",     r'grid-template-areas'),
    ("minmax",         r'minmax\('),
    ("ch-units",       r'[0-9.]+ch\b'),
    ("@media",         r'@media'),
]

for host in [l.strip() for l in open(sys.argv[1]) if l.strip()]:
    try:
        css = collect_css(host)
    except Exception as e:
        print(f"{host:<26} ERROR {e}")
        continue
    counts = {name: len(re.findall(pat, css)) for name, pat in METRICS}
    line = "  ".join(f"{k}={v}" for k, v in counts.items())
    print(f"{host:<26} {line}  cssBytes={len(css)}")
