import sys,re
bn=str.maketrans('০১২৩৪৫৬৭৮৯','0123456789')
which,a,b=sys.argv[1],int(sys.argv[2]),int(sys.argv[3])
if which=='aghotona':
    L=[l for l in open('tools/audit2/not_in_index.tsv',encoding='utf-8').read().split('\n') if l]
    for i,l in enumerate(L[a-1:b],a):
        r,t=l.split('\t'); print(f"{i}|{r}|{t}")
else:
    # ঘটনার ফাইল: quran_event_verses.md — সারি ক্রমে (ঘটনার শিরোনামসহ), শুধু বাংলা
    rows=[];ev=''
    for l in open('quran_event_verses.md',encoding='utf-8'):
        l=l.rstrip('\n')
        m=re.match(r'^## (.*)',l)
        if m: ev=m.group(1); continue
        m=re.match(r'^- \[([০-৯]+:[০-৯]+)\] (.*?) — (.*)$',l)
        if m: rows.append((ev,m.group(1).translate(bn),m.group(3)))
    last=None
    for i,(e,r,t) in enumerate(rows[a-1:b],a):
        if e!=last: print(f"## {e}"); last=e
        print(f"{i}|{r}|{t}")
