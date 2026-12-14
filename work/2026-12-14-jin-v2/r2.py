# ব্যবহার (রিপো-মূল media-inbox থেকে এক ধাপ ওপরে, ফোল্ডারের নাম mi): r2.py test | r2.py <শুরু> <শেষ> out.mp4 ; b.ttf/m.ttf = Hind Siliguri
import subprocess,sys,glob,numpy as np
from PIL import Image,ImageDraw,ImageFont,ImageFilter
W,H,FPS,DUR=1080,1920,30,104.0
SRC=glob.glob('mi/inbox/*jin*/*.mp4')[0]
MAT='mi/work/2026-12-14-jin-v2/m.txt'
F=lambda s,b=1:ImageFont.truetype('b.ttf' if b else 'm.ttf',s)
GOLD=(240,196,84,255); NAVY=(12,22,44,238); WHITE=(255,255,255,255); RED=(206,44,52,245); GREEN=(14,92,70,242)
# start,end,type,badge,text
C=[(0.15,4.8,'sec','করণীয়','জিনে আক্রান্ত?\nলক্ষণ মিলিয়ে নিন'),
(4.9,9.5,'sec','','লক্ষণগুলো\nদুই ভাগে প্রকাশ পায়'),
(9.7,14.0,'card','১','ঘুমজনিত লক্ষণ'),
(14.1,18.0,'card','২','জাগ্রত অবস্থার লক্ষণ'),
(18.1,21.4,'sec','প্রথম ভাগ','ঘুমের সময়ের লক্ষণ'),
(21.6,25.4,'card','১','দুশ্চিন্তা ও অনিদ্রায় ভোগা'),
(25.5,29.1,'card','২','রাতে প্রচণ্ড ভয় পেয়ে\nঘুম থেকে লাফিয়ে ওঠা'),
(29.3,35.7,'card','৩','স্বপ্নে ভীতিকর ও\nভয়ংকর দৃশ্য দেখা'),
(35.9,38.3,'card','৪','উঁচু জায়গা থেকে\nপড়ে যেতে দেখা'),
(38.4,42.2,'card','৫','কাল্পনিক পশুপাখি ও কালো\nঅবয়বকে তাড়া করতে দেখা'),
(42.4,46.8,'card','৬','কালো কুকুর বা সাপের\nতাড়া বা কামড়ের স্বপ্ন'),
(46.9,52.4,'card','৭','ঘুমের মধ্যে হাসা,\nকাঁদা বা চিৎকার করা'),
(52.5,56.7,'sec','দ্বিতীয় ভাগ','জাগ্রত অবস্থার লক্ষণ'),
(56.9,63.9,'card','১','নামাজ, তিলাওয়াত ও\nইবাদতে অনীহা তৈরি হওয়া'),
(64.1,67.4,'card','২','দুর্বলতা ও ক্লান্তি অনুভব করা'),
(67.5,70.9,'card','৩','মাথায় সবসময় অদ্ভুত বা\nঅশ্লীল চিন্তা ঘুরতে থাকা'),
(71.1,74.6,'card','৪','হঠাৎ প্রচণ্ড রাগ ও\nঅস্বাভাবিক আচরণ'),
(74.7,78.2,'card','৫','মেডিকেল রিপোর্টে\nসমস্যা ধরা না পড়া'),
(78.3,83.6,'card','৬','একের পর এক\nরোগব্যাধি লেগে থাকা'),
(83.9,89.0,'sec','করণীয়','এসব লক্ষণ প্রকাশ পেলে'),
(89.1,94.1,'card','✓','অভিজ্ঞ রাকির কাছে রুকইয়াহ\nডায়াগনোসিস করে পরামর্শ নিন'),
(94.3,98.7,'card','✓','পাঁচ ওয়াক্ত নামাজ ও\nসকাল-সন্ধ্যার মাসনুন আমল করুন')]
def box(kind,badge,text):
    w,h=1020,210; im=Image.new('RGBA',(w+40,h+40)); sh=Image.new('RGBA',im.size)
    ImageDraw.Draw(sh).rounded_rectangle((20,30,w+20,h+30),34,fill=(0,0,0,130)); im=sh.filter(ImageFilter.GaussianBlur(12))
    d=ImageDraw.Draw(im); fill=NAVY if kind=='card' else (RED if badge=='করণীয়' else GREEN)
    d.rounded_rectangle((20,20,w+20,h+20),34,fill=fill,outline=GOLD,width=4)
    lines=text.split('\n'); cx=20+w//2
    if kind=='card':
        d.ellipse((48,68,162,182),fill=GOLD)
        if badge=='✓': d.line([(76,127),(98,150),(136,102)],fill=NAVY,width=14,joint='curve')
        else: d.text((105,125),badge,font=F(72),fill=NAVY,anchor='mm')
        cx=(182+w+20)//2; rows=[(t,F(58 if len(lines)==2 else 62),WHITE) for t in lines]
    else:
        rows=([(badge,F(40,0),GOLD)] if badge and 'আক্রান্ত?' not in text else [])+[(t,F(64),WHITE) for t in lines]
    step=78 if len(rows)<3 else 62; y=125-step*(len(rows)-1)/2
    for t,f,c in rows:
        while d.textlength(t,font=f)>(800 if kind=='card' else 960): f=F(f.size-2)
        d.text((cx,y),t,font=f,fill=c,anchor='mm'); y+=step
    return im
IM=[box(*c[2:]) for c in C]
ease=lambda p:1-(1-min(max(p,0),1))**3
def alpha(im,a):
    if a>=1:return im
    o=im.copy();o.putalpha(o.getchannel('A').point(lambda v:int(v*max(a,0))));return o
def end_card():
    im=Image.new('RGBA',(W,H),(9,18,38,255)); d=ImageDraw.Draw(im)
    d.rounded_rectangle((50,330,1030,1500),50,outline=GOLD,width=5)
    for t,y,s,c in [('আস-সাকিনাহ',520,130,GOLD),('রুকইয়াহ এন্ড হিজামা সেন্টার যশোর',680,54,WHITE),('রাকী মাওঃ সালমান হাবিব',770,54,WHITE),('পরামর্শের জন্য যোগাযোগ করুন',1000,56,GOLD),('01308851853',1140,120,WHITE),('WhatsApp',1260,54,(80,220,130,255)),('ভিডিওটি শেয়ার করুন',1420,50,WHITE)]:
        d.text((540,y),t,font=F(s),fill=c,anchor='mm')
    return im
END=end_card()

# --- পেছনের আলো ---
yy,xx=np.mgrid[0:1920,0:1080].astype(np.float32)
def rect(x0,y0,x1,y1,f=25):
    return np.clip(np.minimum(np.minimum(xx-x0,x1-xx),np.minimum(yy-y0,y1-yy))/f+1,0,1)
PROT=np.clip((1450-yy)/90,0,1)*(1-rect(138,198,938,408))*(1-rect(895,0,1056,235))
glow=np.exp(-(((xx-540)/430)**2+((yy-850)/520)**2))
def mood(dark,light):
    return (np.array(dark,np.float32)/255)[None,None,:]+glow[...,None]*((np.array(light,np.float32)-np.array(dark,np.float32))/255)[None,None,:]
MOODS=[(0,(.0),mood((30,8,14),(165,62,52))),(5,0,mood((10,20,34),(60,105,125))),(18.1,0,mood((5,9,30),(55,80,160))),(52.5,0,mood((28,16,8),(170,112,52))),(83.9,0,mood((4,24,20),(45,135,105)))]
def light(a,mk,t):
    m=[x for x in MOODS if t>=x[0]][-1][2]
    f=a.astype(np.float32)/255
    lum=f.mean(axis=2,keepdims=True)
    bg=m*(0.35+0.85*lum)                      # দেয়ালের ছায়া/বুনট থাকবে
    al=mk.astype(np.float32)/255
    k=((1-al)*PROT)[...,None]
    out=f+(bg-f)*k
    small=Image.fromarray(mk).resize((270,480),Image.BILINEAR)
    halo=np.asarray(small.filter(ImageFilter.GaussianBlur(5)).resize((1080,1920),Image.BILINEAR),np.float32)/255
    rim=(halo*(1-al)*PROT)[...,None]
    out+=rim*np.array([0.55,0.40,0.16],np.float32)
    return Image.fromarray((np.clip(out,0,1)*255).astype(np.uint8))
# --- শট ও ট্রানজিশন ---
CUTS=[c[0] for c in C]
SECS=[c[0] for c in C if c[2]=='sec' and c[0]>1]+[98.8]
def zoom(im,t):
    n=sum(1 for c in CUTS if t>=c); s=CUTS[n-1] if n else 0
    z=(1.0 if n%2 else 1.06)+0.004*min(t-s,6)
    for x in SECS+[0]:
        if 0<=t-x<0.45: z+=0.16*(1-ease((t-x)/0.45))
    cw,ch=1080/z,1920/z
    return im.resize((1080,1920),Image.BILINEAR,box=((1080-cw)/2,(1920-ch)*0.3,(1080+cw)/2,(1920-ch)*0.3+ch))
def trans(im,t):
    for x in SECS:
        d=abs(t-x)
        if d<0.2:
            p=1-d/0.2
            small=im.resize((max(24,int(1080*(1-0.95*p))),1920),Image.BILINEAR)   # whip blur
            im=small.resize((1080,1920),Image.BILINEAR)
            im=Image.blend(im,Image.new('RGB',im.size,(255,226,160)),0.55*p*p)
    return im
def frame(raw,mraw,t):
    mk=np.frombuffer(mraw,np.uint8).reshape(1920,1080)
    im=light(np.frombuffer(raw,np.uint8).reshape(1920,1080,3),mk,t)
    im=zoom(im,t).convert('RGBA')
    for c,b in zip(C,IM):
        s,e=c[:2]
        if s<=t<e:
            i=ease((t-s)/0.45); o=ease((t-(e-0.25))/0.25); bb=alpha(b,i*(1-o))
            if c[2]=='card':
                over=1+0.0
                x=int(10+(1-i)*1080-o*1080); im.paste(bb,(x,405),bb)
            else:
                z=(1.25-0.25*i) if s<1 else (0.7+0.3*i); z+=0.04*o
                bb=bb.resize((int(b.width*z),int(b.height*z)),Image.BILINEAR)
                dx=int(14*np.sin(t*55)*max(0,1-(t-s)/0.5)) if s<1 else 0
                im.paste(bb,((1080-bb.width)//2+dx,530-bb.height//2),bb)
            p=(t-s-0.45)/0.6
            if 0<p<1:
                g=Image.new('RGBA',(1000,6)); dg=ImageDraw.Draw(g); x=int(p*1200)-200
                for k in range(200): dg.line([(x+k,0),(x+k,6)],fill=(255,245,200,int(255*(1-abs(k-100)/100))))
                im.alpha_composite(g,(40,622))
    if t>=98.8: im.alpha_composite(alpha(END,(t-98.8)/0.5))
    ImageDraw.Draw(im).rectangle((0,0,int(1080*t/DUR),12),fill=GOLD)
    im=trans(im.convert('RGB'),t)
    if t>DUR-0.6: im=Image.blend(Image.new('RGB',im.size),im,max(0,(DUR-t)/0.6))
    return im.tobytes()
VF='fps=30,scale=1080:1920:flags=lanczos:force_original_aspect_ratio=increase,crop=1080:1920,setsar=1,eq=contrast=1.08:saturation=1.08:gamma=0.98,colorbalance=rs=-.04:bs=.05:rh=.05:bh=-.05,unsharp=5:5:0.6'
def pipes(a,d):
    v=subprocess.Popen(['ffmpeg','-v','error','-ss',str(a),'-i',SRC,'-t',str(d),'-vf',VF,'-f','rawvideo','-pix_fmt','rgb24','-'],stdout=subprocess.PIPE)
    m=subprocess.Popen(['ffmpeg','-v','error','-f','concat','-safe','0','-i',MAT,'-ss',str(a),'-t',str(d),'-vf','fps=30,scale=1080:1920,format=gray','-f','rawvideo','-pix_fmt','gray','-'],stdout=subprocess.PIPE)
    return v,m
def run(a,b,out):
    v,m=pipes(a,b-a+0.2)
    enc=subprocess.Popen(['ffmpeg','-v','error','-y','-f','rawvideo','-pix_fmt','rgb24','-s','1080x1920','-r','30','-i','-','-c:v','libx264','-preset','veryfast','-crf','23','-maxrate','1900k','-bufsize','3800k','-pix_fmt','yuv420p',out],stdin=subprocess.PIPE)
    for n in range(int(round((b-a)*30))):
        raw=v.stdout.read(1080*1920*3); mr=m.stdout.read(1080*1920)
        if len(raw)<1080*1920*3 or len(mr)<1080*1920: break
        enc.stdin.write(frame(raw,mr,a+n/30))
    enc.stdin.close(); enc.wait(); v.kill(); m.kill()
if sys.argv[1]=='test':
    sh=Image.new('RGB',(2160,960))
    for k,t in enumerate([1.5,18.15,27,60,92,103]):
        v,m=pipes(t,0.1); sh.paste(Image.frombytes('RGB',(1080,1920),frame(v.stdout.read(1080*1920*3),m.stdout.read(1080*1920),t)).resize((360,640)),(k*360,0))
    sh.crop((0,0,2160,640)).save('t.png')
else: run(float(sys.argv[1]),float(sys.argv[2]),sys.argv[3])
