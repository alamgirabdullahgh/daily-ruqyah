import sys
which,a,b=sys.argv[1],int(sys.argv[2]),int(sys.argv[3])
if which=='aghotona':
    L=[l for l in open('tools/audit2/not_in_index.tsv',encoding='utf-8').read().split('\n') if l]
    for i,l in enumerate(L[a-1:b],a):
        r,t=l.split('\t'); print(f"{i}|{r}|{t}")
else:
    print('ঘটনার পাঠ-ফাইলের ফরম্যাট অনুযায়ী পরে যোগ হবে')
