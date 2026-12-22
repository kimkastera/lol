# 쓰는 글자만 골라 글꼴을 작게 만든다
import sys, glob, base64, io
from fontTools import subset
from fontTools.ttLib import TTFont
from fontTools.merge import Merger
chars = set(map(ord, open(sys.argv[1], encoding='utf8').read())) - set(range(32))
d = 'node_modules/@fontsource/black-han-sans/files/'
f = d + 'black-han-sans-korean-400-normal.woff2'
o = subset.Options(); o.flavor = 'woff2'; o.layout_features = ['*']; o.notdef_outline = True
ft = subset.load_font(f, o); have = set(ft.getBestCmap()); print('missing', [chr(c) for c in chars - have if c > 0x3000][:20])
s = subset.Subsetter(o); s.populate(unicodes=chars); s.subset(ft); b = io.BytesIO(); subset.save_font(ft, b, o)
open(sys.argv[2], 'w').write(base64.b64encode(b.getvalue()).decode()); print('font', len(b.getvalue()) // 1024, 'KB')
