#!/usr/bin/env python3
"""ऐप में इस्तेमाल आइकनों का छोटा फ़ॉन्ट बनाता है (src/assets/fonts/)।
नया material-symbols आइकन जोड़ें तो यह चलाएँ; भूल जाएँ तो tests/iconFont.test.ts बता देगा।

  npm i --no-save material-symbols && pip install fonttools brotli && python3 scripts/subset-icons.py
"""
import json, re, sys
from io import BytesIO
from pathlib import Path
from fontTools.subset import Options, Subsetter
from fontTools.ttLib import TTFont
from fontTools.varLib.instancer import instantiateVariableFont

ROOT = Path(__file__).resolve().parent.parent
PACK = Path(sys.argv[1]) if len(sys.argv) > 1 else ROOT / 'node_modules/material-symbols'
OUT = ROOT / 'src/assets/fonts'
code = '\n'.join(p.read_text() for p in (ROOT / 'src').rglob('*') if p.suffix in {'.ts', '.tsx', '.json'} and 'assets' not in p.parts)
words = set(re.findall(r"['\"`>\s]([a-z][a-z0-9_]{2,})(?=['\"`<\s])", code))

font = TTFont(PACK / 'material-symbols-outlined.woff2')
font = instantiateVariableFont(font, {'GRAD': 0, 'opsz': 24, 'wght': 450})
# बीच में सहेजकर खोलना ज़रूरी है: बिना बदलाव वाले चित्र gvar से हट चुके होते हैं
buf = BytesIO()
font.flavor = None
font.save(buf)
buf.seek(0)
font = TTFont(buf)
if 'gvar' in font:
    for g in font.getGlyphOrder():
        font['gvar'].variations.setdefault(g, [])
order = set(font.getGlyphOrder())
cmap = font.getBestCmap()
letters = {cmap[ord(c)] for c in 'abcdefghijklmnopqrstuvwxyz0123456789_ ' if ord(c) in cmap}
# नाम के अक्षर मिलकर जिस चित्र में बदलते हैं
target = {}
for lookup in font['GSUB'].table.LookupList.Lookup:
    for sub in lookup.SubTable:
        sub = getattr(sub, 'ExtSubTable', sub)
        for first, ligs in getattr(sub, 'ligatures', {}).items():
            for lig in ligs:
                target[tuple([first, *lig.Component])] = lig.LigGlyph
names = sorted(w for w in words if all(ord(c) in cmap for c in w) and tuple(cmap[ord(c)] for c in w) in target)
keep, missing = set(letters), []
for n in names:
    g = target.get(tuple(cmap[ord(c)] for c in n))
    keep.add(g) if g in order else missing.append(n)
opt = Options()
opt.layout_closure = False
opt.layout_features = ['*']
opt.flavor = 'woff2'
opt.notdef_outline = True
s = Subsetter(opt)
s.populate(glyphs=keep)
s.subset(font)
font.flavor = 'woff2'
OUT.mkdir(parents=True, exist_ok=True)
font.save(OUT / 'app-icons.woff2')
(OUT / 'app-icons.json').write_text(json.dumps([n for n in names if n not in missing], indent=0) + '\n')
print(len(names) - len(missing), 'icons', (OUT / 'app-icons.woff2').stat().st_size, 'bytes; missing', missing)
