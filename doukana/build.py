from pathlib import Path
import zipfile
import re
root=Path(__file__).resolve().parent
p=root/'drive'
s=re.sub(r'\.js\?v=[\w.-]+"', '.js"', (p/'index.html').read_text())
for name in ('civilian.js','models.js','gt.js','signs.js','game.js','people.js','metro.js','island.js','interiors.js','railhall.js','transit.js','harbor.js','life.js','navigator.js','garage.js','peer.min.js','online.js'):
    tag=f'<script src="{name}"></script>'
    assert tag in s
    s=s.replace(tag,'<script>\n'+(p/name).read_text()+'\n</script>')
assert 'requestAnimationFrame(frame)' in s and '<script src=' not in s
(root/'sIOkAzE city.html').write_text(s)
with zipfile.ZipFile(root/'sIOkAzE city.zip','w',zipfile.ZIP_DEFLATED) as z:
    for f in ['drive/life.js','drive/garage.js','drive/harbor.js','drive/navigator.js','drive/peer.min.js','drive/PeerJS-LICENSE.txt','drive/online.js','online.py','オンライン起動.command','drive/railhall.js','drive/transit.js','drive/interiors.js','drive/signs.js','drive/civilian.js','drive/metro.js','drive/people.js','drive/island.js','drive/index.html','drive/game.js','drive/gt.js','drive/models.js','README.md','install.py','CC0モデル導入.command','build.py','sIOkAzE city.html']:
        z.write(root/f,f)
