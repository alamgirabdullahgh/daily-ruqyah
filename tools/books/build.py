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
# কাভারের রং (ওপর, মাঝ) ও ছবি (১০০×১০০ ঘরে রেখা-চিত্র)
ART={
'bodnazar':('#06283d','#0b6e7a','M5 50Q50 5 95 50Q50 95 5 50ZM50 32a18 18 0 1 0 .1 0M50 44a6 6 0 1 0 .1 0M15 90L85 10'),
'bachcha':('#102a54','#3d6fa8','M50 22a13 13 0 1 0 .1 0M28 92Q50 35 72 92ZM8 60Q8 5 50 5Q92 5 92 60'),
'biye':('#3a0d24','#8a2d52','M37 35a24 24 0 1 0 .1 0M65 35a24 24 0 1 0 .1 0M38 22V12a12 12 0 0 1 24 0v10M34 22h32v14h-32z'),
'bichched':('#2b0b0b','#7a2222','M47 88C5 65 5 25 27 20Q42 18 47 32L38 48L50 58L40 70ZM57 88C95 65 95 25 73 20Q60 18 55 32L47 48L60 58L50 70Z'),
'somporko':('#261a05','#6e5212','M5 55H30L42 45L50 55M95 55H70L58 65L50 55M50 10V35M35 15L43 35M65 15L57 35'),
'porasona':('#0b1f3a','#27517d','M50 30Q30 15 8 22V75Q30 68 50 85Q70 68 92 75V22Q70 15 50 30V85M50 5v12'),
'unnoti':('#08261c','#1d6b48','M8 90H28V72H46V54H64V36H82M55 20L82 10L76 38'),
'rizik':('#2a2104','#7d6410','M25 40Q5 90 50 90Q95 90 75 40ZM30 40Q50 25 70 40M38 30L30 10H70L62 30M50 55a12 12 0 1 0 .1 0'),
'bidesh':('#061a33','#1a5a8f','M8 55L92 12L62 88L48 60ZM48 60L92 12M10 85Q30 70 44 72'),
'jadu_s':('#170a2b','#46257a','M44 66L34 76A14 14 0 0 1 14 56L30 40A14 14 0 0 1 50 40M56 34L66 24A14 14 0 0 1 86 44L70 60A14 14 0 0 1 50 60M30 10l4 12M10 30l12 4M70 90l-4 -12M90 70l-12 -4'),
'makul':('#25140a','#73421c','M22 30H78L68 72Q50 85 32 72ZM20 90H80M38 20Q30 12 40 4M55 22Q47 12 58 4M50 78V90'),
'rabt':('#2a0a2e','#6d2a6f','M15 50C15 20 45 20 50 50C55 80 85 80 85 50C85 20 55 20 50 50C45 80 15 80 15 50M50 38a12 12 0 1 0 .1 0'),
'junun':('#081c24','#1f5566','M50 50Q62 44 60 58Q52 72 38 60Q30 40 50 32Q78 30 76 58Q68 90 34 80Q6 60 22 28Q45 2 80 18'),
'hawatif':('#05081c','#22306b','M60 12A34 34 0 1 0 88 62A28 28 0 0 1 60 12M10 78q10 -12 20 0t20 0t20 0t20 0M14 92q10 -12 20 0t20 0t20 0'),
'marad':('#06291f','#117a63','M18 82Q12 25 84 16Q88 76 18 82ZM10 92L62 40'),
'nazif':('#2d0508','#861a25','M50 8Q18 52 22 68Q28 92 50 92Q72 92 78 68Q82 52 50 8ZM36 68Q40 80 52 80'),
'khumul':('#14161f','#454b66','M20 12H80M20 90H80M28 12Q28 38 50 50Q72 62 72 90M72 12Q72 38 50 50Q28 62 28 90M38 82h24'),
'ashek':('#28051f','#6e1457','M50 92C20 82 18 55 36 38C34 55 46 58 46 58C38 35 55 22 58 8C68 30 88 45 80 68Q72 90 50 92M50 84q-14 -8 0 -24q14 16 0 24'),
'chalan':('#230b02','#7c2d0c','M8 92L70 30M70 30L52 32M70 30L68 48M74 10a16 16 0 1 0 .1 0M20 55L8 67M45 85L33 97'),
'jinn':('#1c0802','#6b2b10','M50 94C10 90 20 55 40 45C30 35 40 15 55 6C50 25 80 35 72 52C95 60 90 92 50 94M38 66l10 5M64 66l-10 5'),
'waswasa':('#0d1626','#33486e','M30 92V70Q12 58 16 36Q24 8 52 8Q82 10 84 40L92 58H82V74Q80 82 62 78V92M40 38q8 -10 16 0t16 0M38 52q8 -10 16 0t16 0'),
}
def generic_svg():
    c1,c2,d=ART[B['slug']];G,L='#e7b955','#ffe9b0';words=B['title'].split()
    k=min(range(1,len(words)+1),key=lambda i:max(len(' '.join(words[:i])),len(' '.join(words[i:]))))
    lines=[' '.join(words[:k]),' '.join(words[k:])] if words[k:] else [B['title']]
    t=lambda y,sz,col,x,w=400,f='B':f'<text x="74" y="{y}" text-anchor="middle" font-family="{f}" font-size="{sz}" font-weight="{w}" fill="{col}">{e(x)}</text>'
    title=''.join(t(58+i*23,min(21 if len(lines)>1 else 25,190/max(len(x) for x in lines)*1.25),'#fff' if i==0 else G,x,800) for i,x in enumerate(lines))
    return (f'<svg class=cover viewBox="0 0 148 210" xmlns="http://www.w3.org/2000/svg"><defs><linearGradient id="g{B["slug"]}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="{c1}"/><stop offset=".65" stop-color="{c2}"/><stop offset="1" stop-color="{c1}"/></linearGradient></defs>'
      f'<rect width="148" height="210" fill="url(#g{B["slug"]})"/><rect x="8" y="8" width="132" height="194" rx="6" fill="none" stroke="{G}" stroke-width=".9"/>'
      +t(25,8,L,'بِسْمِ اللّٰهِ الرَّحْمٰنِ الرَّحِيْمِ',f='A')+title+t(99,6.5,L,B['sub'].split(':')[0],600)
      +f'<circle cx="74" cy="137" r="31" fill="#fff" opacity=".07"/><g transform="translate(46 109) scale(.56)" fill="none" stroke="{G}" stroke-width="3.6" stroke-linecap="round" stroke-linejoin="round"><path d="{d}"/></g>'
      +t(177,6,'#fff','লক্ষণ  •  রোগ নির্ণয়  •  চিকিৎসা',500)+f'<rect x="34" y="183" width="80" height="12" rx="6" fill="{G}"/>'+t(191.4,6.5,c1,'Daily Ruqyah',800)+'</svg>')
def cover_svg():
    import random,math;rnd=random.Random(7)
    G,L='#e7b955','#ffe9b0'
    def t(y,sz,c,x,w=400,f='B',sh=False):
        a=f'<text x="74" text-anchor="middle" font-family="{f}" font-size="{sz}" font-weight="{w}" '
        return (a+f'y="{y+.9}" fill="#14020f" opacity=".7">{e(x)}</text>' if sh else '')+a+f'y="{y}" fill="{c}">{e(x)}</text>'
    stars=''.join(f'<circle cx="{rnd.uniform(6,142):.1f}" cy="{rnd.uniform(6,165):.1f}" r="{rnd.choice([.25,.35,.6])}" fill="{L}" opacity="{rnd.uniform(.25,.8):.2f}"/>' for _ in range(110))
    rays=''.join(f'<path d="M74 88L{74+x-5} 190L{74+x+5} 190Z" fill="{L}" opacity=".05"/>' for x in range(-64,65,22))
    heart='M74 166C40 145 35 128 41 117C49 104 68 106 74 119C80 106 99 104 107 117C113 128 108 145 74 166Z'
    def chain(x0,y0,x1,y1,n,skip=()):
        a=math.degrees(math.atan2(y1-y0,x1-x0));o=''
        for k in range(n):
            if k in skip:continue
            x,y=x0+(x1-x0)*k/(n-1),y0+(y1-y0)*k/(n-1)
            o+=f'<ellipse cx="{x:.1f}" cy="{y:.1f}" rx="4" ry="{2.4 if k%2==0 else .8}" transform="rotate({a:.1f} {x:.1f} {y:.1f})" fill="none" stroke="#b9b3c4" stroke-width="1.3"/>'
        return o
    sparks=''.join(f'<path d="M{74+9*math.cos(a):.1f} {133+9*math.sin(a):.1f}L{74+15*math.cos(a):.1f} {133+15*math.sin(a):.1f}" stroke="{L}" stroke-width=".8"/>' for a in [i*math.pi/5 for i in range(10)])
    return ('<svg class=cover viewBox="0 0 148 210" xmlns="http://www.w3.org/2000/svg"><defs>'
      '<linearGradient id="bg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1a0b2e"/><stop offset=".55" stop-color="#4a0f3f"/><stop offset="1" stop-color="#16040f"/></linearGradient>'
      '<radialGradient id="ht" cx=".4" cy=".3" r=".8"><stop offset="0" stop-color="#e0456b"/><stop offset="1" stop-color="#5c0a28"/></radialGradient>'
      f'<radialGradient id="gl"><stop offset="0" stop-color="#fff6d5"/><stop offset="1" stop-color="{G}" stop-opacity="0"/></radialGradient></defs>'
      '<rect width="148" height="210" fill="url(#bg)"/>'+stars+rays
      +f'<path d="M9 201V42Q9 30 26 27Q62 22 74 8Q86 22 122 27Q139 30 139 42V201Z" fill="none" stroke="{G}" stroke-width="1.1"/><path d="M12 198V43Q12 33 28 30Q63 25 74 13Q85 25 120 30Q136 33 136 43V198Z" fill="none" stroke="{G}" stroke-width=".35"/>'
      +t(36,8,L,'بِسْمِ اللّٰهِ الرَّحْمٰنِ الرَّحِيْمِ',f='A')
      +t(60,23,'#fff','ভালোবাসার' if B['slug']=='valobasha' else B['title'],800,sh=True)+(t(87,30,G,'জাদু',900,sh=True) if B['slug']=='valobasha' else '')
      +t(99,6.4,L,B['sub'].split(':')[0],600)
      +f'<circle cx="74" cy="133" r="40" fill="url(#gl)" opacity=".35"/><path d="{heart}" fill="url(#ht)" stroke="{G}" stroke-width=".8"/>'
      +chain(30,120,116,151,15,(7,))+chain(116,119,32,153,15,(7,))
      +f'<circle cx="74" cy="133" r="11" fill="url(#gl)"/>'+sparks
      +t(177,6,'#fff','লক্ষণ  •  রোগ নির্ণয়  •  চিকিৎসা',500)
      +f'<rect x="26" y="183" width="96" height="13" rx="6.5" fill="#14020f" stroke="{G}" stroke-width=".6"/>'+t(191.8,7,L,'Daily Ruqyah',800)+'</svg>')
cover=cover_svg() if B['slug']=='valobasha' else generic_svg()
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
(R/f'books/{slug}.html').write_text(page(cover+toc(None)+''.join(ch)),encoding='utf8')
import subprocess
subprocess.run(['pdftoppm','-jpeg','-r','30','-f','1','-singlefile',str(R/f'books/{slug}.pdf'),str(R/f'books/{slug}')],check=True)
lf=R/'books/list.json';L=[x for x in (json.load(open(lf,encoding='utf8')) if lf.exists() else []) if x['slug']!=slug]+[dict(slug=slug,title=B['title'],sub=B['sub'])]
lf.write_text(json.dumps(L,ensure_ascii=False),encoding='utf8')
print(len(w.pages),'পাতা',nums)
