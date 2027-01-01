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
.cover{display:block;width:100%;height:auto;break-after:avoid}
.toc a{display:flex;justify-content:space-between;color:inherit;text-decoration:none;border-bottom:1px dotted #999;padding:6px 0}
@media screen{section{margin-bottom:40px}}"""
B=json.load(open(R/f'tools/books/content/{sys.argv[1]}.json',encoding='utf8'));slug=B['slug']
def cover_svg():
    star=lambda x,y,r,c:f'<g transform="translate({x} {y})" fill="none" stroke="{c}" stroke-width=".5"><rect x="{-r}" y="{-r}" width="{2*r}" height="{2*r}"/><rect x="{-r}" y="{-r}" width="{2*r}" height="{2*r}" transform="rotate(45)"/><circle r="{r*.55}"/></g>'
    t=lambda y,sz,c,x,w=400,f='B':f'<text x="74" y="{y}" text-anchor="middle" font-family="{f}" font-size="{sz}" font-weight="{w}" fill="{c}">{e(x)}</text>'
    G,L='#d4af37','#f3e3ad';name=B['title'];kind=B['sub'].split(':')[0]
    return ('<svg class=cover viewBox="0 0 148 210" xmlns="http://www.w3.org/2000/svg"><defs><radialGradient id="g" cy=".42" r=".75"><stop offset="0" stop-color="#11654c"/><stop offset="1" stop-color="#052b20"/></radialGradient>'
      f'<pattern id="p" width="18" height="18" patternUnits="userSpaceOnUse">{star(9,9,5,G)}</pattern></defs><rect width="148" height="210" fill="url(#g)"/><rect width="148" height="210" fill="url(#p)" opacity=".13"/>'
      f'<g fill="none" stroke="{G}"><rect x="7" y="7" width="134" height="196" stroke-width="1.4"/><rect x="10" y="10" width="128" height="190" stroke-width=".4"/></g>'
      +''.join(star(x,y,4,G) for x in (10,138) for y in (10,200))
      +t(28,11,L,'بِسْمِ اللّٰهِ الرَّحْمٰنِ الرَّحِيْمِ',f='A')+t(46,6,L,'রুকইয়াহ শারইয়্যাহ সিরিজ')
      +star(74,72,15,G)+t(76,11,L,'رُقْيَة',f='A')
      +t(116,17,'#fff',name,800)+f'<path d="M34 125H67M81 125H114" stroke="{G}" stroke-width=".6"/>'+star(74,125,3,G)
      +t(138,8,L,kind,600)+t(150,6,'#fff','লক্ষণ • নির্ণয় • চিকিৎসা')
      +f'<rect x="44" y="178" width="60" height="13" rx="6.5" fill="{G}"/>'+t(186.5,6.5,'#052b20','Daily Ruqyah',800)+'</svg>')
cover=cover_svg()
ch=[f'<section id=c{i}><h2>{bn(i+1)}. {c["t"]}</h2>'+''.join(block(*x) for x in c['b'])+'</section>' for i,c in enumerate(B['chapters'])]
toc=lambda pg:'<section class=toc><h2>সূচিপত্র</h2>'+''.join(f'<a href="#c{i}"><span>{bn(i+1)}. {c["t"]}</span><span>{bn(pg[i]) if pg else ""}</span></a>' for i,c in enumerate(B['chapters']))+'</section>'
page=lambda body:f'<!doctype html><html lang=bn><meta charset=utf-8><meta name=viewport content="width=device-width,initial-scale=1"><title>{B["title"]}</title><style>{CSS}</style><body>{body}'
tmp=R/'books/_tmp.html'
with sync_playwright() as p:
    br=p.chromium.launch();pg=br.new_page()
    def pdf(body,full=False):
        tmp.write_text(page(body),encoding='utf8');pg.goto(tmp.as_uri());pg.evaluate('document.fonts.ready')
        return PdfReader(io.BytesIO(pg.pdf(format='A5',print_background=True,margin=dict(top='0',bottom='0',left='0',right='0') if full else dict(top='12mm',bottom='14mm',left='10mm',right='10mm'))))
    parts=[pdf(x) for x in ch];start=3;nums=[]
    for x in parts:nums.append(start);start+=len(x.pages)
    parts=[pdf('<style>body{margin:0;padding:0;max-width:none}.cover{height:209.5mm}</style>'+cover,True),pdf(toc(nums))]+parts;br.close()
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
