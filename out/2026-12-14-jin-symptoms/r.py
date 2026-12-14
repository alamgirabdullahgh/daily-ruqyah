import subprocess,sys,glob
from PIL import Image,ImageDraw,ImageFont,ImageFilter
W,H,FPS,DUR=1080,1920,30,104.0
SRC=glob.glob('media/inbox/*jin*/*.mp4')[0]
F=lambda s,b=1:ImageFont.truetype('b.ttf' if b else 'm.ttf',s)
GOLD=(240,196,84,255); NAVY=(12,22,44,238); WHITE=(255,255,255,255); RED=(206,44,52,245); GREEN=(14,92,70,242)
# start,end,type,badge,text
C=[(0.4,4.8,'sec','','জিনে আক্রান্ত ব্যক্তির\nলক্ষণসমূহ'),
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
        rows=([(badge,F(40,0),GOLD)] if badge else [])+[(t,F(64),WHITE) for t in lines]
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
def frame(raw,t):
    im=Image.frombytes('RGB',(W,H),raw)
    # punch-in transition at section changes
    for c in C:
        if c[2]=='sec' and 0<=t-c[0]<0.7:
            z=1+0.09*(1-ease((t-c[0])/0.7)); cw,ch=W/z,H/z
            im=im.resize((W,H),Image.BILINEAR,box=((W-cw)/2,(H-ch)*0.4,(W+cw)/2,(H-ch)*0.4+ch))
    im=im.convert('RGBA')
    for c,b in zip(C,IM):
        s,e=c[:2]
        if s<=t<e:
            i=ease((t-s)/0.45); o=ease((t-(e-0.25))/0.25)
            if c[2]=='card':
                x=int(10+(1-i)*1080-o*1080); im.alpha_composite(alpha(b,i*(1-o)),(max(x,-b.width+1) if x<0 else x,0) if False else (0,0),(0,0)) if False else None
                im.paste(alpha(b,i*(1-o)),(x,405),alpha(b,i*(1-o)))
            else:
                z=0.7+0.3*i+0.04*o; bb=alpha(b,i*(1-o)).resize((int(b.width*z),int(b.height*z)),Image.BILINEAR)
                im.paste(bb,((W-bb.width)//2,530-bb.height//2),bb)
            p=(t-s-0.45)/0.6   # gold light sweep
            if 0<p<1:
                g=Image.new('RGBA',(1000,6)); dg=ImageDraw.Draw(g); x=int(p*1200)-200
                for k in range(200): dg.line([(x+k,0),(x+k,6)],fill=(255,245,200,int(255*(1-abs(k-100)/100))))
                im.alpha_composite(g,(40,622))
    d=ImageDraw.Draw(im); d.rectangle((0,0,int(W*t/DUR),12),fill=GOLD)
    if t>=98.8: im.alpha_composite(alpha(END,(t-98.8)/0.7))
    if t<0.4 or t>DUR-0.6:
        k=min(t/0.4,(DUR-t)/0.6); im=Image.blend(Image.new('RGBA',im.size,(0,0,0,255)),im,max(0,min(k,1)))
    return im.convert('RGB').tobytes()
def run(a,b,out):
    dec=subprocess.Popen(['ffmpeg','-v','error','-ss',str(a),'-i',SRC,'-t',str(b-a),'-vf',
      'fps=30,scale=1080:1920:flags=lanczos:force_original_aspect_ratio=increase,crop=1080:1920,setsar=1,eq=contrast=1.07:saturation=1.1,unsharp=5:5:0.6,vignette=PI/6','-f','rawvideo','-pix_fmt','rgb24','-'],stdout=subprocess.PIPE)
    enc=subprocess.Popen(['ffmpeg','-v','error','-y','-f','rawvideo','-pix_fmt','rgb24','-s','1080x1920','-r','30','-i','-','-c:v','libx264','-preset','veryfast','-crf','23','-maxrate','1900k','-bufsize','3800k','-pix_fmt','yuv420p',out],stdin=subprocess.PIPE)
    for n in range(int(round((b-a)*FPS))):
        raw=dec.stdout.read(W*H*3)
        if len(raw)<W*H*3: break
        enc.stdin.write(frame(raw,a+n/FPS))
    enc.stdin.close(); enc.wait(); dec.kill()
if sys.argv[1]=='test':
    sh=Image.new('RGB',(1620,960))
    for k,t in enumerate([2,24,27,40,92,103]):
        raw=subprocess.check_output(['ffmpeg','-v','error','-ss',str(t),'-i',SRC,'-frames:v','1','-vf','scale=1080:1920,setsar=1','-f','rawvideo','-pix_fmt','rgb24','-'])
        sh.paste(Image.frombytes('RGB',(W,H),frame(raw,t)).resize((270,480)),(k%3*540//2*1 if False else (k%6)*270,0))
    sh.crop((0,0,1620,480)).save('t.png')
else: run(float(sys.argv[1]),float(sys.argv[2]),sys.argv[3])
