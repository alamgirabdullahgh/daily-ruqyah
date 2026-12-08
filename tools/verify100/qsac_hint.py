#!/usr/bin/env python3
# সহায়ক ক্রস-চেক (রায় নয়): QSAC (dev-ahmadbilal/quran-semantic-annotation-corpus, CC BY 4.0, এলএলএম-সহায়ক বিষয়-ট্যাগ)।
# ব্যবহার: python3 tools/verify100/qsac_hint.py ghotona <শুরু> <শেষ>   → ঘটনার সারি, যেখানে QSAC-এ কোনো "ঘটনা-সূচক" ট্যাগ নেই (এগুলো বেশি মন দিয়ে পড়ো)
#          python3 tools/verify100/qsac_hint.py aghotona <শুরু> <শেষ>  → অঘটনার সারি, যেখানে ঘটনা-সূচক ট্যাগ আছে (বাদ-পড়া ঘটনা থাকতে পারে)
# চূড়ান্ত রায় সবসময় Claude-এর নিজের বাংলা-পাঠ; এটা শুধু মনোযোগ ঠিক করতে।
import sys,json,re
NARR={'Adam','Al-Khidr','Battles of the Prophet','Conquest of Makkah','Dawud and Sulayman','Destroyed Nations','Dhul-Qarnayn','Hijrah to Madinah','Ibrahim','Isa','Israa and Mi\'raj','Lut','Maryam (Mary)','Musa','Nuh','Other Prophets','Pharaoh and His People','Queen of Sheba (Bilqis)','Yusuf','Zakariyya and Yahya','Wife of Imran (Mother of Maryam)','Wife of Pharaoh (Asiyah)','Trials of the Prophets','Lessons from History','Miracles of Prophets','Creation of Humans','Creation of the Heavens and Earth','Creation of Jinn','Vicegerency on Earth','Blowing of the Trumpet','Life of the Grave','Peace Treaties','The Companions (Sahabah)','Prophetic Dreams','Angel of Death','Rejection of Prophets','Satanic Deception','Dialogue and Debate','Migration for Faith','Abandonment by Family','Comforting the Prophet','Wives of the Prophet','Ahl al-Bayt','Wahy','Stages of Revelation'}
bn=str.maketrans('০১২৩৪৫৬৭৮৯','0123456789')
T=json.load(open('tools/verify100/qsac_tags.json',encoding='utf-8'))
which,a,b=sys.argv[1],int(sys.argv[2]),int(sys.argv[3])
if which=='aghotona':
    L=[l.split('\t')[0] for l in open('tools/audit2/not_in_index.tsv',encoding='utf-8').read().split('\n') if l]
    rows=[(i,r) for i,r in enumerate(L,1)]
else:
    rows=[];i=0
    for l in open('quran_event_verses.md',encoding='utf-8'):
        m=re.match(r'^- \[([০-৯]+:[০-৯]+)\] ',l.rstrip('\n'))
        if m: i+=1; rows.append((i,m.group(1).translate(bn)))
for i,r in rows[a-1:b]:
    tg=T.get(r,[]); has=any(t in NARR for t in tg)
    if (which=='ghotona' and not has) or (which=='aghotona' and has): print(f"{i}|{r}|{', '.join(tg)}")
