#!/usr/bin/env python3
"""python3 tools/books/build.py <slug> : content/<slug>.json + অ্যাপের আয়াত-ডেটা → books/<slug>.html ও .pdf"""
import json,sys,io,pathlib,html
from playwright.sync_api import sync_playwright
from pypdf import PdfReader,PdfWriter
from reportlab.pdfgen import canvas
R=pathlib.Path(__file__).resolve().parents[2]; e=html.escape
bn=lambda n:str(n).translate(str.maketrans('0123456789','০১২৩৪৫৬৭৮৯'))
load=lambda d,s:json.load(open(R/f'data/quran-chunks/{d}/{s}.json',encoding='utf8'))
def verse(ref):
    s,r=ref.split(':');f,t=(r.split('-')+[r])[:2];a,b=load('a',s),load('b',s)
    return ''.join(f'<div class=v><p dir=rtl lang=ar>{a[i-1]}</p><p>{e(b[i-1])} <small>({bn(s)}:{bn(i)})</small></p></div>' for i in range(int(f),int(t)+1))
def block(k,x):
    if k=='v':return verse(x)
    if k=='h':return f'<h3>{e(x)}</h3>'
    if k=='c':return '<ul>'+''.join(f'<li>☐ {e(i)}</li>' for i in x)+'</ul>'
    if k=='t':return '<table>'+''.join('<tr>'+''.join(f'<td>{e(c)}</td>' for c in r)+'</tr>' for r in x)+'</table>'
    return f'<p class="{k}">{e(x)}</p>'
CSS="""@font-face{font-family:B;src:url(../fonts/noto-sans-bengali-bengali-wght.woff2);font-weight:100 900}
@font-face{font-family:B;src:url(../fonts/noto-sans-bengali-latin-wght.woff2);font-weight:100 900;unicode-range:U+0000-00FF}
@font-face{font-family:A;src:url(../fonts/amiri-arabic-400-normal.woff2)}
body{font:11.5pt/1.75 B,sans-serif;color:#1d2a24;background:#fff;margin:0 auto;max-width:42em;padding:12px}
h1{font-size:30pt;margin:.2em 0}h2{color:#0b5d45;border-bottom:2px solid #c9a227}h3{color:#0b5d45;break-after:avoid}
.v{break-inside:avoid;margin:8px 0;border-bottom:1px solid #ddd}.v [lang=ar]{font:19pt/2.1 A,serif;margin:0}.v p{margin:2px 0}
.note{background:#fff5d6;border-left:4px solid #c9a227;padding:8px 10px}ul{list-style:none;padding:0}
table{border-collapse:collapse;width:100%}td{border:1px solid #bbb;padding:5px}tr:first-child{font-weight:700;background:#e8f2ee}
.cover{text-align:center;background:#0b5d45;color:#fff;border:6px double #c9a227;padding:40mm 8mm;min-height:60mm}
.toc a{display:flex;justify-content:space-between;color:inherit;text-decoration:none;border-bottom:1px dotted #999;padding:6px 0}
@media screen{section{margin-bottom:40px}}"""
B=json.load(open(R/f'tools/books/content/{sys.argv[1]}.json',encoding='utf8'));slug=B['slug']
cover=f'<section class=cover><h1>{B["title"]}</h1><p>{B["sub"]}</p><p>— Daily Ruqyah —</p></section>'
ch=[f'<section id=c{i}><h2>{bn(i+1)}. {c["t"]}</h2>'+''.join(block(*x) for x in c['b'])+'</section>' for i,c in enumerate(B['chapters'])]
toc=lambda pg:'<section class=toc><h2>সূচিপত্র</h2>'+''.join(f'<a href="#c{i}"><span>{bn(i+1)}. {c["t"]}</span><span>{bn(pg[i]) if pg else ""}</span></a>' for i,c in enumerate(B['chapters']))+'</section>'
page=lambda body:f'<!doctype html><html lang=bn><meta charset=utf-8><meta name=viewport content="width=device-width,initial-scale=1"><title>{B["title"]}</title><style>{CSS}</style><body>{body}'
tmp=R/'books/_tmp.html'
with sync_playwright() as p:
    br=p.chromium.launch();pg=br.new_page()
    def pdf(body):
        tmp.write_text(page(body),encoding='utf8');pg.goto(tmp.as_uri());pg.evaluate('document.fonts.ready')
        return PdfReader(io.BytesIO(pg.pdf(format='A5',print_background=True,margin=dict(top='12mm',bottom='14mm',left='10mm',right='10mm'))))
    parts=[pdf(x) for x in ch];start=3;nums=[]
    for x in parts:nums.append(start);start+=len(x.pages)
    parts=[pdf(cover),pdf(toc(nums))]+parts;br.close()
tmp.unlink();assert len(parts[0].pages)==1 and len(parts[1].pages)==1
w=PdfWriter()
for x in parts:
    for q in x.pages:w.add_page(q)
for n,q in enumerate(w.pages[1:],2):
    b=io.BytesIO();c=canvas.Canvas(b,pagesize=(float(q.mediabox.width),float(q.mediabox.height)));c.setFont('Helvetica',9);c.drawCentredString(float(q.mediabox.width)/2,18,str(n));c.save();q.merge_page(PdfReader(b).pages[0])
for i,n in enumerate(nums):w.add_outline_item(B['chapters'][i]['t'],n-1)
w.write(R/f'books/{slug}.pdf')
(R/f'books/{slug}.html').write_text(page(f'<p><a href="index.html">← বইসমূহ</a> · <a href="{slug}.pdf" download>PDF নামান</a></p>'+cover+toc(None)+''.join(ch)),encoding='utf8')
print(len(w.pages),'পাতা',nums)
