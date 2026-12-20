#!/bin/bash
# Paint every scene layer once in headless Chrome and save them as images in public/layers (run with the dev server up).
set -e
cd "$(dirname "$0")/.."
timeout 900 google-chrome --headless=new --no-sandbox --enable-unsafe-swiftshader --use-angle=swiftshader --window-size=1280,720 --virtual-time-budget=600000 --dump-dom "http://localhost:${PORT:-5173}/?bake=1&still=0&at=house" 2>/dev/null > /tmp/_bake.html
python3 -I - <<'PY'
import re, json, base64, os, html
d = open('/tmp/_bake.html').read()
e = re.search(r'data-err="([^"]*)"', d)
if e: print('PAGE ERROR:', e.group(1)[:400])
m = re.search(r'<pre id="bake" hidden="">(.*?)</pre>', d, re.S)
data = json.loads(html.unescape(m.group(1)))
os.makedirs('public/layers', exist_ok=True)
for f in os.listdir('public/layers'): os.remove(os.path.join('public/layers', f))
man = {}
for key, v in data.items():
    name = key.replace('/', '-') + '.webp'
    open('public/layers/' + name, 'wb').write(base64.b64decode(v['url'].split(',', 1)[1]))
    man[key] = {'file': name, 'meta': v['meta']}
json.dump(man, open('public/layers/manifest.json', 'w'))
tot = sum(os.path.getsize('public/layers/' + f) for f in os.listdir('public/layers'))
print(len(man), 'layers,', round(tot / 1e6, 2), 'MB')
PY
