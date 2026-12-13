/* আরবি কুরআন: ১৫ লাইনের ইন্দো-পাক মুসহাফ (৬১০ পাতা). ডেটা: data/quran-mushaf15-N.json, ফন্ট: IndoPak Nastaleeq Waqf Lazim.
   পাতা = স্থির ১৫টা সারি; সূরার ব্যানার ও বিসমিল্লাহ নিজের সারিতে; ওপরে হেডার (পারা/পাতা/সূরা), নিচে মনযিল; বইয়ের মতো পাতা ওল্টানো। */
(function(){
 var SAR="الفاتحة|البقرة|آل عمران|النساء|المائدة|الأنعام|الأعراف|الأنفال|التوبة|يونس|هود|يوسف|الرعد|إبراهيم|الحجر|النحل|الإسراء|الكهف|مريم|طه|الأنبياء|الحج|المؤمنون|النور|الفرقان|الشعراء|النمل|القصص|العنكبوت|الروم|لقمان|السجدة|الأحزاب|سبأ|فاطر|يس|الصافات|ص|الزمر|غافر|فصلت|الشورى|الزخرف|الدخان|الجاثية|الأحقاف|محمد|الفتح|الحجرات|ق|الذاريات|الطور|النجم|القمر|الرحمن|الواقعة|الحديد|المجادلة|الحشر|الممتحنة|الصف|الجمعة|المنافقون|التغابن|الطلاق|التحريم|الملك|القلم|الحاقة|المعارج|نوح|الجن|المزمل|المدثر|القيامة|الإنسان|المرسلات|النبأ|النازعات|عبس|التكوير|الانفطار|المطففين|الانشقاق|البروج|الطارق|الأعلى|الغاشية|الفجر|البلد|الشمس|الليل|الضحى|الشرح|التين|العلق|القدر|البينة|الزلزلة|العاديات|القارعة|التكاثر|العصر|الهمزة|الفيل|قريش|الماعون|الكوثر|الكافرون|النصر|المسد|الإخلاص|الفلق|الناس".split("|"),
 HS="1:1,2:2,50:3,77:4,107:5,128:6,151:7,177:8,187:9,208:10,222:11,236:12,249:13,256:14,262:15,268:16,282:17,293:18,306:19,313:20,322:21,332:22,342:23,350:24,360:25,367:26,377:27,386:28,397:29,405:30,412:31,415:32,418:33,428:34,435:35,441:36,446:37,453:38,459:39,468:40,477:41,483:42,490:43,496:44,499:45,502:46,507:47,511:48,516:49,518:50,521:51,524:52,526:53,529:54,532:55,535:56,538:57,542:58,546:59,549:60,552:61,554:62,555:63,556:64,558:65,560:66,562:67,565:68,568:69,570:70,572:71,574:72,577:73,578:74,581:75,582:76,585:77,586:78,588:79,590:80,591:81,592:82,593:83,595:84,596:85,597:87,598:88,599:89,600:90,601:91,602:92,603:95,604:96,605:98,606:100,607:103,608:106,609:109,610:113".split(",").map(function(x){x=x.split(":");return[+x[0],+x[1]]}),
 BD="০১২৩৪৫৬৭৮৯",AD="٠١٢٣٤٥٦٧٨٩",BIS="بِسْمِ اللّٰهِ الرَّحْمٰنِ الرَّحِیْمِ",TOT=610,
 JST=[1,22,42,62,82,102,122,142,162,182,202,222,242,262,282,302,322,342,362,382,402,422,442,462,482,502,522,542,562,586],
 CNT=[7,286,200,176,120,165,206,75,129,109,123,111,43,52,99,128,111,110,98,135,112,78,118,64,77,227,93,88,69,60,34,30,73,54,45,83,182,88,75,85,54,53,89,59,37,35,38,29,18,45,60,49,62,55,78,96,29,22,24,13,14,11,11,18,12,12,30,52,52,44,28,28,20,56,40,31,50,40,46,42,29,19,36,25,22,17,19,26,30,20,15,21,11,8,8,19,5,8,8,11,11,8,3,9,5,4,7,3,6,3,5,4,5,6],
 PA=null,PAP=null,AU=null,AK=null,SP=1,RP1=false,AUTO=false,
 box=null,PG=1,BM=0,TK=0,CH={},DT={},TR=null,FONT=null,RM=false;
 var bn=function(n){return String(n).replace(/\d/g,function(d){return BD[d]})},ad=function(n){return String(n).replace(/\d/g,function(d){return AD[d]})};
 var UD="۰۱۲۳۴۵۶۷۸۹",ur=function(n){return String(n).replace(/\d/g,function(d){return UD[d]})};
 var SO=[5,87,89,92,112,55,39,88,113,51,52,53,96,72,54,70,50,69,44,45,73,103,74,102,42,47,48,49,85,84,57,75,90,58,43,41,56,38,59,60,61,62,63,64,65,66,95,111,106,34,67,76,23,37,97,46,94,105,101,91,109,110,104,108,99,107,77,2,78,79,71,40,3,4,31,98,33,80,81,24,7,82,86,83,27,36,8,68,10,35,26,9,11,12,28,1,25,100,93,14,30,16,13,32,19,29,17,15,18,114,6,22,20,21],SR=[1,40,20,24,16,20,24,10,16,11,10,12,6,7,6,16,12,12,6,8,7,10,6,9,6,11,7,8,7,6,3,3,9,6,5,5,5,5,8,9,6,5,7,3,4,4,4,4,2,3,3,2,3,3,3,3,4,3,3,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1],SM="100001100111011111111010111111110111111111111100011111010000000000111111111011111111111111111111100111111111101111";
 var SV=[""].concat("الْفَاتِحَةِ|البَقَرَةِ|اٰلِ عِمْرٰنَ|النِّسَآءِ|المَآئِدَةِ|الْاَنْعَامِ|الْاَعْرَافِ|الْاَنْفَالِ|التَّوْبَةِ|يُوْنُسَ|هُوْدٍ|يُوسُفَ|الرَّعْدِ|اِبْرَاهِيْمَ|الْحِجْرِ|النَّحْلِ|الإِسْرَاءِ|الْكَهْفِ|مَرْيَمَ|طٰهٰ|الْاَنْۣبِيَآءِ|الْحَجِّ|الْمُؤْمِنُوْنَ|النُّوْرِ|الْفُرْقَانِ|الشُّعَرَآءِ|النَّمْلِ|الْقَصَصِ|الْعَنْكَبُوْتِ|الرُّوْمِ|لُقْمَانَ|السَّجْدَةِ|الْاَحْزَابِ|سَبَاٍ|فَاطِرٍ|يٰسٓ|الصَّافَّاتِ|صٓ|الزُّمَرِ|الْمُؤْمِنِ|فُصِّلَتْ|الشُّوْرٰي|الزُّخْرُفِ|الدُّخَانِ|الْجَاثِيَةِ|الْاَحْقَافِ|مُحَمَّدٍ|الْفَتْحِ|الْحُجُراتِ|قٓ|الذَّارِياتِ|الطُّوْرِ|النَّجْمِ|الْقَمَرِ|الرَّحْمٰنِ|الْوَاقِعَةِ|الْحَدِيْدِ|الْمُجَادَلَةِ|الْحَشْرِ|الْمُمْتَحِنَةِ|الصَّفِّ|الْجُمُعَةِ|الْمُنَافِقُوْنَ|التَّغَابُنِ|الطَّلَاقِ|التَّحْرِيْمِ|الْمُلْكِ|الْقَلَمِ|الْحَآقَّةِ|الْمَعَارِجِ|نُوْحٍ|الْجِنِّ|الْمُزَّمِّلِ|الْمُدَّثِّرِ|الْقِيَامَةِ|الدَّهْرِ|الْمُرْسَلَاتِ|النَّبَاِ|النَّازِعَاتِ|عَبَسَ|التَّكْوِيْرِ|الْاِنْفِطَارِ|المُطَفِّفِيْنَ|الاِنْشِقَاقِ|الْبُرُوْجِ|الطَّارِقِ|الْاَعْلٰي|الْغَاشِيَةِ|الْفَجْرِ|الْبَلَدِ|الشَّمْسِ|الَّيْلِ|الضُّحٰي|الشَّرْحِ|التِّيْنِ|الْعَلَقِ|الْقَدْرِ|الْبَيِّنَةِ|الزِّلْزَالِ|العٰدِيٰتِ|الْقَارِعَةِ|التَّكَاثُرِ|الْعَصْرِ|الْهُمَزَةِ|الْفِيْلِ|قُرَيْشٍ|الْمَاعُوْنِ|الْكَوْثَرِ|الْكَافِرُوْنَ|النَّصْرِ|المَسَدِ|الْاِخْلَاصِ|الْفَلَقِ|النَّاسِ".split("|"));
 var JN="الٓمّٓ|سَیَقُوْلُ|تِلْكَ الرُّسُلُ|لَنْ تَنَالُوا|وَالْمُحْصَنٰتُ|لَا یُحِبُّ اللّٰهُ|وَاِذَا سَمِعُوْا|وَلَوْ اَنَّنَا|قَالَ الْمَلَاُ|وَاعْلَمُوْا|یَعْتَذِرُوْنَ|وَمَا مِنْ دَآبَّةٍ|وَمَاۤ اُبَرِّئُ|رُبَمَا|سُبْحٰنَ الَّذِیْ|قَالَ اَلَمْ|اِقْتَرَبَ|قَدْ اَفْلَحَ|وَقَالَ الَّذِیْنَ|اَمَّنْ خَلَقَ|اُتْلُ مَاۤ اُوْحِیَ|وَمَنْ یَّقْنُتْ|وَمَالِیَ|فَمَنْ اَظْلَمُ|اِلَیْهِ یُرَدُّ|حٰمٓ|قَالَ فَمَا خَطْبُكُمْ|قَدْ سَمِعَ اللّٰهُ|تَبٰرَكَ الَّذِیْ|عَمَّ".split("|");
 var MG={50:["وقف منزل  وقف لازم","وقف النبي صلى الله عليه وسلم"]};
 var esc=function(s){return String(s==null?"":s).replace(/[&<>"]/g,function(c){return{"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]})};
 var $=function(i){return document.getElementById(i)};
 function hsur(p){var s=1;for(var i=0;i<HS.length;i++){if(HS[i][0]<=p)s=HS[i][1];else break}return s}
 function juz(p){var j=1;for(var i=0;i<JST.length;i++){if(JST[i]<=p)j=i+1;else break}return j}
 function paP(){return PAP||(PAP=fetch(new URL("data/quran-mushaf15-pa.json?v=1",location.href).href).then(function(r){if(!r.ok)throw 0;return r.json()}).then(function(a){PA=a}).catch(function(){PAP=null;PA=null}))}
 function manzil(s){return s<=4?1:s<=9?2:s<=16?3:s<=25?4:s<=36?5:s<=49?6:7}
 function chunk(k){return CH[k]||(CH[k]=fetch(new URL("data/quran-mushaf15-"+k+".json?v=2",location.href).href).then(function(r){if(!r.ok)throw 0;return r.json()}).then(function(j){return DT[k]=j}).catch(function(e){delete CH[k];throw e}))}
 /* ১৫টা স্থির সারি সাজানো: ডেটার ফাঁকা সারিতে ব্যানার (ও বিসমিল্লাহ) বসে; ডেটায় ফাঁক না থাকলে (৫টা পাতা) নিচের লাইন সরে যায়; সূরা মাঝ-লাইনে শুরু হলে লাইন ভেঙে দেয় */
 function mk(t){return /[\uf500-\uf5ff]/.exec(t)}
 function layout(L){
  var R=new Array(16).fill(null),shift=0,ks=Object.keys(L).map(Number).sort(function(a,b){return a-b});
  function gap(p){var g=0;while(g<2&&p-1-g>=1&&!R[p-1-g])g++;return g}
  ks.forEach(function(ln){
   var e=L[ln],t=e.t,s=e.s,pos=ln+shift;
   if(s&&s!==1&&s!==9){var m=mk(t);if(m&&m[0]!=="\uf500"){var cut=t.indexOf(m[0])+1;R[pos]={t:t.slice(0,cut).trim()};shift++;pos++;t=t.slice(cut).trim()}}
   if(s){var need=(s===1||s===9)?1:2,g=gap(pos);if(g<need){shift+=need-g;pos+=need-g}
    if(pos-need>=1){R[pos-need]={ban:s};if(need===2)R[pos-1]={bis:1}}}
   if(pos<=15)R[pos]={t:t};
  });
  return R;
 }
 function words(t){var o=[];t.split(/\s+/).forEach(function(w){if(!w)return;if(o.length&&!/[\u0621-\u064A\u066E-\u06D3\u0671]/.test(w))o[o.length-1]+=" "+w;else o.push(w)});return o}
 function glyph(w){return esc(w.replace(/[\u0614\uf651]/g,"")).replace(/(?:\u06df([\u0615\u0617\u06d6-\u06de\u06e0-\u06ed]*))?([\uf500-\uf61d\uf631-\uf63d\uf690\uf691])|[ \u00a0]*([\u0615\u0617\u06d6\u06d7\u06d9-\u06db]+)/g,function(m,w,c,q){
  /* আয়াতের মাঝের ওয়াকফ-চিহ্ন: অক্ষরের সাথে না মিশিয়ে নিজের জায়গায়, একটু ওপরে */
  if(q)return '<small class="mq-wq">\u00a0'+q+'</small>';var v=VM[c];return v?ayMark(v[0],v[1]+(w||"")):c<="\uf61d"?ayMark(c.charCodeAt(0)-0xf4ff,w):m}).replace(/\u06d8/g,'<small class="mq-wl">م</small>')}
 var VM={"\uf631":[6,"\u0653 \u0645"],"\uf632":[11,"\u0644\u0627 \u0635"],"\uf633":[18,"\u0653"],"\uf634":[31,"\u0644\u0627 \u06db\u062c"],"\uf636":[44,"\u0635\u0644\u06d2 \u06db\u062c"],"\uf637":[54,"\u0632 \u0642"],"\uf638":[58,"\u0644\u0627 \u06db\u062c"],"\uf639":[60,"\u0635\u0644\u06d2 \u06db\u062c"],"\uf63a":[69,"\u0635\u0644\u06d2 \u06db\u062c"],"\uf63c":[171,"\u06e0 ۛج"],"\uf63d":[208,"\u0635\u0644\u06d2 \u06db\u0642"],"\uf690":[36,"\u0653"],"\uf691":[91,"\u0635\u0644\u06d2 \u06db\u062c"]};
 /* ছবির মতো আয়াত-চিহ্ন: আটকোণা বাইরের রেখা, ভেতরে হলদে-সবুজ গোল, মাঝে নম্বর; ওয়াকফ চিহ্ন মাথার ওপরে */
 function ayMark(n,w){
  return '<i class="mq-ay">'+(w?'<small>'+w.replace(/\u06e0/gi,'<b>\u0639</b>')+'</small>':'')+'<svg viewBox="0 0 40 44" aria-label="'+n+'"><path d="M12 2H28L38 13V31L28 42H12L2 31V13Z"/><ellipse cx="20" cy="22" rx="13.5" ry="15"/><text x="20" y="'+(n>99?28:n>9?30:31)+'" font-size="'+(n>99?19:n>9?25:28)+'">'+ur(n)+'</text></svg></i>';
 }
 function spans(a){return a.map(function(w){return"<span>"+glyph(w)+"</span>"}).join("")}
 function ayspans(a,ck,pf,st){var all=a.length>0,h=a.map(function(w){var k=ck?ck[0]+":"+ck[1]:"",ip=!!pf,end=ck&&/\u06df/.test(w.replace(/\u06ec\u06df/g,""));
   if(!ip)all=false;
   var s='<span'+(k?' data-a="'+k+'"':"")+(ip?' class="mq-pf"':"")+">"+glyph(w)+"</span>";
   if(end){ck[1]++;if(ck[1]>CNT[ck[0]-1]){ck[0]++;ck[1]=1}}return s}).join("");st.pf=all;return h}
 function sheetHTML(n,L){
  var R=L?layout(L):[],h="",s=hsur(n),ck=PA&&PA[n]?[Math.floor(PA[n]/1000),PA[n]%1000]:null,first=n<=2,pf=ck&&!first&&JST.indexOf(n)>=0?"1":"",st={},head="",fb=0;  /* পারার শুরু: শুধু পাতার প্রথম লাইন চিহ্নিত (আগে প্রথম আয়াতের সব লাইন হতো) */
  for(var i=1;i<=15;i++){var r=R[i];
   if(!r){if(!first)h+='<div class="mq-r mq-e"></div>'}
   else if(r.ban){if(first)head+=banF(r.ban);else h+=ban(r.ban)}
   else if(r.bis&&first)head+='<div class="mq-r mq-c mq-bis" dir="rtl" lang="ar">'+cart('mq-wide','<b>'+BIS+'</b><i class="mq-dot"></i>')+'</div>';
   else if(r.bis)h+='<div class="mq-r mq-c mq-bis" dir="rtl" lang="ar">'+cart('mq-wide','<b>'+BIS+'</b><i class="mq-dot"></i>')+'</div>';
   else{var sp=ck?ayspans(words(r.t),ck,pf,st):spans(words(r.t));pf="";
    if(first&&s===1&&!fb){fb=1;head+='<div class="mq-r mq-c mq-bis" dir="rtl" lang="ar">'+cart('mq-wide','<b>'+sp+'</b>')+'</div>'}  /* ফাতিহা: প্রথম লাইনই বিসমিল্লাহ (আয়াত ১), ছবির মতো ঘরে */
    else h+='<div class="mq-r'+(st.pf?' mq-pfr':'')+'" dir="rtl" lang="ar">'+sp+'</div>'}}
  var z=juz(n),mg=MG[n]||(/[\u06d8\uf651]/.test(JSON.stringify(L||{}))?["وقف لازم"]:[]);
  return '<div class="mq-hd" dir="rtl" lang="ar"><span>'+esc(JN[z-1])+' '+ur(z)+'</span><button type="button" class="mq-pn" data-pj="1" aria-label="পাতা নম্বর">'+(n+1)+'/'+ur(n+1)+'</button><span>'+esc(SV[s]||SAR[s-1])+' '+ur(s)+'</span></div>'
   +'<button type="button" class="mq-bm'+(BM===n?' on':'')+'" data-bm="1" aria-label="বুকমার্ক"><svg viewBox="0 0 22 34"><path d="M2 1h18v31l-9-8-9 8z"/></svg></button>'
   +(mg.length?'<div class="mq-mg" lang="ar" dir="rtl">'+mg.map(function(x){return'<span>'+esc(x)+'</span>'}).join('')+'</div>':'')
   +(first?'<div class="mq-fr mq-first"><div class="mq-o1"></div><div class="mq-o2"></div><div class="mq-o3"><div class="mq-a0"></div><div class="mq-a1"></div></div><div class="mq-in"><div class="mq-hdr">'+head+'</div><div class="mq-lines">'+h+'</div></div></div>':'<div class="mq-fr">'+h+'</div>')+'<div class="mq-ft"><span lang="ar" dir="rtl">منزل '+ur(manzil(s))+'</span><span class="mq-pj">পারা:'+bn(z)+' পৃ:'+bn(n-JST[z-1]+1)+'</span></div>';
 }
 var SHAPE="M36 1H264C276 1 278 14 284 24C291 24 292 33 289 37C293 42 297 47 299 50C297 53 293 58 289 63C292 67 291 76 284 76C278 86 276 99 264 99H36C24 99 22 86 16 76C9 76 8 67 11 63C7 58 3 53 1 50C3 47 7 42 11 37C8 33 9 24 16 24C22 14 24 1 36 1Z";
 function par(x){return '<u>(</u>'+x+'<u>)</u>'}
 function cart(c,inner){return '<span class="mq-ct '+c+'"><svg viewBox="0 0 300 100" preserveAspectRatio="none" aria-hidden="true"><path d="'+SHAPE+'"/></svg><span>'+inner+'</span></span>'}
 function ban(s){return '<div class="mq-r mq-ban" dir="rtl" lang="ar">'
   +cart('mq-side','<em>اٰیَاتُهَا</em><em>'+ur(CNT[s-1])+'</em>')
   +cart('mq-mid','<b>'+par(ur(s))+' سُوْرَةُ '+esc(SV[s]||SAR[s-1])+' '+(SM[s-1]==="1"?"مَكِّیَّةٌ":"مَدَنِیَّةٌ")+' '+par(ur(SO[s-1]))+'</b>')
   +cart('mq-side','<em>رُكُوْعَاتُهَا</em><em>'+ur(SR[s-1])+'</em>')+'</div>'}
 function banF(s){return '<div class="mq-chr" dir="rtl" lang="ar">'
   +cart('','<em>اٰیَاتُهَا</em><em>'+ur(CNT[s-1])+'</em>')
   +cart('','<em>رُكُوْعَاتُهَا</em><em>'+ur(SR[s-1])+'</em>')+'</div>'
   +'<div class="mq-chr mq-one" dir="rtl" lang="ar">'+cart('','<b>'+par(ur(s))+' سُوْرَةُ '+esc(SV[s]||SAR[s-1])+' '+(SM[s-1]==="1"?"مَكِّیَّةٌ":"مَدَنِیَّةٌ")+' '+par(ur(SO[s-1]))+'</b>')+'</div>'}
 /* ছবির মতো: সূরার শিরোনামের লম্বা লেখা ঘরে ধরানো */
 function squeeze(fr){[].forEach.call(fr.querySelectorAll(".mq-ct>span"),function(x){x.style.transform="";var w=x.parentNode.clientWidth*.86,n=x.scrollWidth;if(n>w)x.style.transform="scaleX("+w/n+")"})}
 /* ছবির মতো লম্বাটে বড় অক্ষর: মাঝারি লাইন পুরো ফ্রেম ভরে এমন ফন্ট-সাইজ; যে লাইন তাতে ধরে না সেটা পাশাপাশি চাপা হয়; বাকি লাইন দু-পাশে সমান ছড়ানো; ছোট লাইন (সূরার শেষ) মাঝখানে */
 function fit(sh){
  var fr=sh&&sh.querySelector(".mq-fr");if(!fr||!fr.clientWidth)return;
  if(fr.classList.contains("mq-first")){var ln=fr.querySelector(".mq-lines"),rw=[].slice.call(ln.children),F0=40,av2=ln.clientWidth,mx=1;
   ln.style.fontSize=F0+"px";rw.forEach(function(r){r.style.width=r.style.transform="";var w=0;[].forEach.call(r.children,function(c){w+=c.offsetWidth});r.__w=w;mx=Math.max(mx,w+(r.children.length-1)*F0*.12)});
   var f2=Math.floor(Math.min(F0*av2/mx,ln.clientHeight/rw.length/1.9)*10)/10;ln.style.fontSize=f2+"px";
   rw.forEach(function(r){var nat=r.__w*f2/F0;r.classList.toggle("mq-c",nat<av2*.8);r.style.transformOrigin="100% 50%";var sw=r.scrollWidth;if(sw>av2+1){var sx=av2/sw;r.style.width=100/sx+"%";r.style.transform="scaleX("+sx+")"}});squeeze(fr);return}
  var cs=getComputedStyle(fr),av=fr.clientWidth-parseFloat(cs.paddingLeft)-parseFloat(cs.paddingRight);
  var rows=[].slice.call(fr.querySelectorAll(".mq-r:not(.mq-e):not(.mq-ban)")),F0=40,needs=[];
  if(!rows.length||av<=0)return;
  fr.style.fontSize=F0+"px";
  rows.forEach(function(r){r.style.width=r.style.transform="";var w=0,n=r.children.length;[].forEach.call(r.children,function(c){w+=c.offsetWidth});r.__w=w;r.__n=(w+Math.max(0,n-1)*F0*.1)/av;if(!r.classList.contains("mq-bis"))needs.push(r.__n)});
  needs.sort(function(a,b){return a-b});
  var worst=needs[needs.length-1]||1,mid=needs[Math.floor(needs.length*.4)]||worst;
  var fs=Math.min(F0/Math.max(mid,worst*.82),fr.clientHeight/15*.7);fs=Math.floor(fs*10)/10;
  fr.style.fontSize=fs+"px";squeeze(fr);
  rows.forEach(function(r){var nx=r.nextElementSibling,end=!nx||nx.classList.contains("mq-e")||nx.classList.contains("mq-ban"),nat=r.__w*fs/F0,bis=r.classList.contains("mq-bis"),k=r.__n*fs/F0;
   r.classList.toggle("mq-c",bis||(nat<av*.7&&end)||nat<av*.4);
   if(!bis&&k>1){var sx=1/k;r.style.width=100/sx+"%";r.style.transform="scaleX("+sx+")"}});
 }
 function foot(){
  var f=$("mqFoot");if(!f)return;
  var on=!!(BM&&BM!==PG);f.hidden=!on;
  f.innerHTML=on?'<button type="button" data-jump="1" aria-label="বুকমার্কে যান">🔖 '+bn(BM+1)+'</button>':'';
 }
 function sheet(n,L){
  var sh=document.createElement("div");sh.className="mq-sheet";sh.dataset.p=n;
  sh.innerHTML=L?sheetHTML(n,L):'<div class="am-load">পাতা পাওয়া যায়নি।</div>';return sh;
 }
 function mount(n,L){
  var st=$("mqStage");if(!st)return;TR=null;
  var sh=sheet(n,L);sh.classList.add("mq-cur");st.textContent="";st.appendChild(sh);fit(sh);hl();
 }
 function mark(n){
  PG=n;if($("mqNote"))$("mqNote").hidden=true;try{localStorage.setItem("mq-pg",n);localStorage.setItem("mq-pgt",Date.now())}catch(e){}try{history.replaceState(null,"","#mushaf/"+n)}catch(e){}
  foot();
  var k=Math.floor((n-1)/30);
  if(n%30>20&&n<TOT)chunk(k+1).catch(function(){});if((n-1)%30<=9&&k>0)chunk(k-1).catch(function(){});
 }
 function show(n){
  mark(n);
  var tk=++TK,k=Math.floor((n-1)/30);
  Promise.all([chunk(k),FONT,paP()]).then(function(a){if(tk===TK)mount(n,a[0][n])})
   .catch(function(){var st=$("mqStage");if(tk===TK&&st){TR=null;st.innerHTML='<div class="mq-sheet mq-cur"><div class="am-load">লোড করা যায়নি। ইন্টারনেট চালু করে আবার চেষ্টা করুন।</div></div>'}});
 }
 /* বইয়ের পাতা ওল্টানো: মলাটের বাঁধাই ডানে। বাঁ কিনারার P0 বিন্দু আঙুলের সাথে P-তে গেলে কাগজ যে রেখায় ভাঁজ হয় সেটা P0-P-এর লম্ব-সমদ্বিখণ্ডক;
    সামনের পাতার বাকি অংশ থাকে, ভাঁজ হওয়া অংশ উল্টো পিঠ হয়ে প্রতিফলিত হয়, নিচে পরের পাতা দেখা যায়। */
 function cut(W,H,mx,my,nx,ny,sg){
  var r=[[0,0],[W,0],[W,H],[0,H]],o=[];
  for(var i=0;i<4;i++){var a=r[i],b=r[(i+1)%4],da=((a[0]-mx)*nx+(a[1]-my)*ny)*sg,db=((b[0]-mx)*nx+(b[1]-my)*ny)*sg;
   if(da>=0)o.push(a);if(da*db<0){var t=da/(da-db);o.push([a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t])}}
  return o.length<3?"polygon(0 0,0 0,0 0)":"polygon("+o.map(function(p){return p[0].toFixed(1)+"px "+p[1].toFixed(1)+"px"}).join(",")+")";
 }
 function paint(x,y){
  var t=TR,W=t.W,H=t.H,y0=t.y0;
  x=Math.max(0,Math.min(2*W,x));
  y-=.055*(t.dir>0?x:2*W-x)*Math.min(1,(2*W-x)/W*(t.dir>0?1:0)+(t.dir>0?0:x/W));
  [0,H].forEach(function(cy){var dx=x-W,dy=y-cy,d=Math.hypot(dx,dy),m=Math.hypot(W,y0-cy);if(d>m){x=W+dx*m/d;y=cy+dy*m/d}});
  t.x=x;t.y=y;
  var vx=x,vy=y-y0,len=Math.hypot(vx,vy);
  if(len<1){t.up.style.clipPath="";t.flapw.hidden=t.shade.hidden=true;return}
  var nx=vx/len,ny=vy/len,mx=x/2,my=(y+y0)/2,k=mx*nx+my*ny;
  t.flapw.hidden=t.shade.hidden=false;
  t.up.style.clipPath=cut(W,H,mx,my,nx,ny,1);
  t.flap.style.clipPath=cut(W,H,mx,my,nx,ny,-1);
  t.flap.style.transform="matrix("+[1-2*nx*nx,-2*nx*ny,-2*nx*ny,1-2*ny*ny,2*k*nx,2*k*ny].join(",")+")";
  /* ভাঁজের রেখা থেকে দূরত্ব অনুযায়ী আলো-ছায়া */
  var ang=Math.atan2(nx,-ny)*180/Math.PI,L=Math.abs(W*nx)+Math.abs(H*ny),at=function(px,py){return (px-W/2)*nx+(py-H/2)*ny+L/2},p=at(mx,my),w=Math.min(1,len/90),
   g=function(stops){return "linear-gradient("+ang+"deg,"+stops.map(function(q){return q[0]+" "+(p+q[1]).toFixed(1)+"px"}).join(",")+")"};
  t.gl.style.background=g([["rgba(0,0,0,0)",-80],["rgba(0,0,0,.04)",-44],["rgba(0,0,0,.015)",-24],["rgba(0,0,0,.19)",0]]);
  /* নিচের পাতার ওপর ভাঁজের ছায়া: ভাঁজের যে পাশটা খোলা (P0-র দিক) */
  t.shade.style.clipPath=t.flap.style.clipPath;
  t.shade.style.background=g([["rgba(0,0,0,0)",-48*w],["rgba(0,0,0,.28)",0]]);
 }
 function begin(dir,y0){
  var st=$("mqStage"),n=PG+dir;if(!st||n<1||n>TOT||!PA)return false;
  var d=DT[Math.floor((n-1)/30)];if(!d){chunk(Math.floor((n-1)/30)).catch(function(){});return false}
  var cur=st.querySelector(".mq-cur");if(!cur||!cur.querySelector(".mq-fr"))return false;
  var nw=sheet(n,d[n]),up=dir>0?cur:nw,under=dir>0?nw:cur,W=st.clientWidth,H=st.clientHeight;
  under.style.zIndex=1;up.style.zIndex=3;st.appendChild(nw);fit(nw);
  var shade=document.createElement("div");shade.className="mq-shade";
  var flapw=document.createElement("div");flapw.className="mq-flapw";
  var flap=document.createElement("div");flap.className="mq-flap";
  flap.innerHTML='<div class="mq-gl"></div>';
  flapw.appendChild(flap);st.appendChild(shade);st.appendChild(flapw);
  TR={dir:dir,n:n,cur:cur,nw:nw,up:up,under:under,shade:shade,flapw:flapw,flap:flap,gl:flap.lastChild,W:W,H:H,y0:Math.max(0,Math.min(H,y0)),x:0,y:y0,raf:0};
  paint(dir>0?0:2*W,TR.y0);return true;
 }
 function end(ok){
  var t=TR;if(!t)return;TR=null;cancelAnimationFrame(t.raf);
  t.shade.remove();t.flapw.remove();t.up.style.clipPath="";t.cur.style.zIndex=t.nw.style.zIndex="";
  if(ok){t.cur.remove();t.nw.classList.add("mq-cur");if(!AUTO)stopAud();mark(t.n);TK++;hl()}else t.nw.remove();
 }
 function settle(ok,ms){
  var t=TR;if(!t)return;t.busy=ok?1:-1;
  var tx=(t.dir>0)===ok?2*t.W:0,x0=t.x,y0=t.y,ty=t.y0,lift=t.auto?-t.H*.08:0,t0=0,D=RM?0:ms||Math.max(180,420*Math.abs(tx-x0)/(2*t.W));
  if(!D){end(ok);return}
  (function step(now){if(TR!==t)return;if(!t0)t0=now||performance.now();
   var q=Math.min(1,((now||t0)-t0)/D),k=t.auto?q*q*(3-2*q):1-Math.pow(1-q,3);
   paint(x0+(tx-x0)*k,y0+(ty-y0)*k+lift*Math.sin(Math.PI*k));
   if(q<1)t.raf=requestAnimationFrame(step);else end(ok)})();
 }
 function drag(){
  var st=box,p=null;
  st.addEventListener("pointerdown",function(e){
   if(!e.isPrimary||e.button>0||!e.target.closest(".mq-stage"))return;
   if(TR)end(TR.busy===1);
   var r=$("mqStage").getBoundingClientRect();p={id:e.pointerId,x:e.clientX,y:e.clientY,top:r.top,dir:0,v:0,lx:e.clientX,lt:e.timeStamp}});
  st.addEventListener("pointermove",function(e){
   if(!p||e.pointerId!==p.id)return;
   var dx=e.clientX-p.x,dy=e.clientY-p.y;
   if(!p.dir){if(Math.abs(dx)<8||Math.abs(dx)<Math.abs(dy))return;
    if(!begin(dx>0?1:-1,p.y-p.top))return;p.dir=TR.dir;p.x=e.clientX;dx=0;try{st.setPointerCapture(p.id)}catch(x){}}
   if(!TR){p=null;return}
   if(e.timeStamp>p.lt){p.v=(e.clientX-p.lx)/(e.timeStamp-p.lt);p.lx=e.clientX;p.lt=e.timeStamp}
   paint((p.dir>0?0:2*TR.W)+2*dx,TR.y0+dy*.45)});
  function up(e){
   if(!p||e.pointerId!==p.id)return;var q=p;p=null;if(!q.dir||!TR)return;
   var done=q.dir>0?TR.x/(2*TR.W):1-TR.x/(2*TR.W),v=e.timeStamp-q.lt<90?q.v*q.dir:0;
   settle(e.type!=="pointercancel"&&(v>.35||(v>-.35&&done>.3)));
  }
  st.addEventListener("pointerup",up);st.addEventListener("pointercancel",up);
 }
 function go(n){n=Math.max(1,Math.min(TOT,n|0||1));
  if(TR)end(TR.busy===1);
  if(n===PG)return;
  var d=n-PG;
  if(Math.abs(d)===1&&!RM&&box&&!box.hidden&&begin(d,($("mqStage")||{}).clientHeight*.8)){TR.auto=true;settle(true,620);return}
  if(!AUTO)stopAud();show(n)}
 /* অডিও: প্রতি আয়াতের আলাদা MP3 (Alafasy), বাজা আয়াত পাতায় হাইলাইট; পাতার শেষে নিজে পরের পাতা */
 var p3=function(n){return String(n).padStart(3,"0")};
 function aurls(k){var q=k.split(":");return["https://everyayah.com/data/Alafasy_64kbps/"+p3(q[0])+p3(q[1])+".mp3","https://everyayah.com/data/Alafasy_128kbps/"+p3(q[0])+p3(q[1])+".mp3"]}
 var RAF=0,WW=null;
 function wlen(x){return Math.max(1,(x.textContent||"").replace(/[\u064b-\u065f\u0670\u06d6-\u06ed\u06f0-\u06f9\uf500-\uf61d\u06df\s]/g,"").length)}
 function wordsOf(){
  var sh=box&&box.querySelector(".mq-cur");if(!sh||!AK)return WW=null;
  var el=[].slice.call(sh.querySelectorAll('[data-a="'+AK+'"]'));if(!el.length)return WW=null;
  var tot=0,cum=el.map(function(x){tot+=wlen(x);return tot});return WW={el:el,cum:cum,tot:tot,k:AK,p:PG};
 }
 function prog(){
  RAF=0;if(!AU||!AK)return;
  if(!WW||WW.k!==AK||WW.p!==PG)wordsOf();
  if(WW){var d=AU.duration,t=AU.currentTime,x=0;
   if(d&&isFinite(d)&&d>0){var lead=Math.min(.32,d*.08),tail=Math.min(.22,d*.06),f=(t-lead)/Math.max(.2,d-lead-tail);f=Math.min(1,Math.max(0,f));
    f=f*f*(3-2*f)*.35+f*.65;x=f*WW.tot}
   WW.el.forEach(function(e,i){var lo=i?WW.cum[i-1]:0,p=Math.min(1,Math.max(0,(x-lo)/(WW.cum[i]-lo)));
    var v=p<=0?0:p>=1?1:Math.round(p*100)/100;if(e.__p!==v){e.__p=v;e.style.setProperty("--p",v*100+"%");e.classList.toggle("mq-on",v>0)}})}
  if(!AU.paused)RAF=requestAnimationFrame(prog)}
 function hl(){var sh=box&&box.querySelector(".mq-cur");if(sh){[].forEach.call(sh.querySelectorAll(".mq-on"),function(x){x.classList.remove("mq-on")});WW=null;
  if(AK){wordsOf();if(AU&&!RAF)RAF=requestAnimationFrame(prog)}}
  var b=$("mqPl");if(b){var pl=!!(AU&&!AU.paused);b.textContent=pl?"⏸":"▶";b.setAttribute("aria-label",pl?"থামান":"চালান");if(pl&&!RAF)RAF=requestAnimationFrame(prog)}}
 function nextK(k){var q=k.split(":"),s=+q[0],a=+q[1]+1;if(a>CNT[s-1]){s++;a=1}return s>114?null:s+":"+a}
 function stopAud(){if(AU){AU.onended=AU.onerror=AU.onplay=AU.onpause=null;try{AU.pause();AU.removeAttribute("src");AU.load()}catch(e){}}AU=null;AK=null;WW=null;if(RAF){cancelAnimationFrame(RAF);RAF=0}hl()}
 function playK(k){
  if(!k){stopAud();return}
  AK=k;var u=aurls(k),i=0;
  if(!AU){AU=new Audio();AU.onplay=AU.onpause=hl;AU.onended=function(){
    if(RP1){playK(AK);return}
    var nk=nextK(AK);if(!nk){stopAud();return}
    var e=nk.split(":");e=e[0]*1000+ +e[1];
    if(PA&&PG<TOT&&PA[PG+1]===e){AUTO=true;go(PG+1);AUTO=false}
    playK(nk)}}
  AU.onerror=function(){i++;if(AU&&i<u.length){AU.src=u[i];AU.play().catch(function(){})}else stopAud()};
  AU.src=u[0];AU.playbackRate=SP;hl();
  var pr=AU.play();if(pr&&pr.catch)pr.catch(function(){stopAud()});
 }
 function togglePlay(){
  if(AU&&AK){if(AU.paused){var pr=AU.play();if(pr&&pr.catch)pr.catch(function(){})}else AU.pause();hl();return}
  if(!PA||!PA[PG])return;
  playK(Math.floor(PA[PG]/1000)+":"+PA[PG]%1000);
 }
 function cycleSpeed(b){var L=[.75,1,1.25,1.5,2];SP=L[(L.indexOf(SP)+1)%L.length];if(AU)AU.playbackRate=SP;b.textContent=SP+"x"}
 function draw(){
  if(!box)return;
  box.innerHTML='<div class="mq-stage" id="mqStage"><div class="mq-sheet mq-cur"><div class="am-load">লোড হচ্ছে…</div></div></div><button type="button" class="mq-note" data-note="1" aria-label="নোট"><svg viewBox="0 0 24 24"><path d="M5 4h13v7M5 4v16h8M8 2v4M15 2v4M8 10h7M8 14h4M14 20l1-3 5-5 2 2-5 5z"/></svg></button><span class="mq-foot" id="mqFoot" hidden></span>'
   +'<div class="mq-nbox" id="mqNote" hidden><textarea placeholder="এই পাতার নোট লিখুন"></textarea><button type="button" data-nsave="1">সেভ</button></div>';
  show(PG);
 }
 function init(){
  box=$("drMushaf");if(!box||box.__w)return;box.__w=1;
  try{RM=window.matchMedia("(prefers-reduced-motion: reduce)").matches}catch(e){}
  FONT=(document.fonts&&document.fonts.load)?document.fonts.load('34px "IndoPak Waqf Lazim"',"ا").catch(function(){}):Promise.resolve();
  try{BM=+localStorage.getItem("mq-bm")||0}catch(e){}
  box.addEventListener("click",function(e){var t=e.target,b;
   if(!t.closest)return;
   if(b=t.closest("[data-g]")){go(PG+ +b.dataset.g)}
   else if(t.closest("[data-bm]")){BM=(BM===PG)?0:PG;try{localStorage.setItem("mq-bm",BM)}catch(x){}var r=box.querySelector(".mq-cur .mq-bm");if(r)r.classList.toggle("on",BM===PG);foot()}
   else if(t.closest("[data-jump]")){if(BM)go(BM)}
   else if(b=t.closest("[data-sp]")){cycleSpeed(b.querySelector("b"))}
   else if(t.closest("[data-pl]")){togglePlay()}
   else if(b=t.closest("[data-rp]")){RP1=!RP1;b.setAttribute("aria-pressed",RP1)}
   
   else if(t.closest("[data-note]")){var nb=$("mqNote");nb.hidden=!nb.hidden;if(!nb.hidden){nb.dataset.p=PG;try{nb.querySelector("textarea").value=localStorage.getItem("mq-note-"+PG)||""}catch(x){}}}
   else if(t.closest("[data-nsave]")){var nx=$("mqNote");try{localStorage.setItem("mq-note-"+nx.dataset.p,nx.querySelector("textarea").value)}catch(x){}nx.hidden=true}
   else if(t.closest("[data-pj]")){var v=prompt("পাতা নম্বর (২–"+bn(TOT+1)+")",bn(PG+1));if(v!=null){v=parseInt(String(v).replace(/[০-৯]/g,function(c){return BD.indexOf(c)}),10);if(v)go(v-1)}}});
  window.addEventListener("hashchange",function(){if(!/^#mushaf/.test(location.hash||"")){end(false);stopAud();document.body.classList.remove("mq-fs")}});
  
  drag();
  document.addEventListener("keydown",function(e){if(!box||box.hidden||/INPUT|TEXTAREA/.test((e.target||{}).tagName||""))return;if(e.key==="ArrowLeft")go(PG+1);else if(e.key==="ArrowRight")go(PG-1)});
  var rz;window.addEventListener("resize",function(){clearTimeout(rz);rz=setTimeout(function(){if(box&&!box.hidden)fit(box.querySelector(".mq-cur"))},120)});
  if(document.fonts&&document.fonts.ready)document.fonts.ready.then(function(){if(box&&!box.hidden)fit(box.querySelector(".mq-cur"))});
 }
 window.__mqT={SST:[1,2,50,77,106,128,151,177,187,208,221,235,249,255,261,267,282,293,305,312,322,331,342,350,359,366,376,385,396,404,411,415,418,428,434,440,445,452,458,467,477,483,489,495,498,502,506,511,515,518,520,523,526,528,531,534,537,542,545,549,551,553,554,556,558,560,562,564,567,569,571,573,576,578,580,582,584,586,587,589,590,591,592,594,595,596,597,597,598,600,600,601,602,602,603,603,604,604,605,605,606,606,607,607,607,608,608,608,608,609,609,609,610,610],SV:SV,JN:JN,HS:HS,JST:JST,TOT:TOT,hsur:hsur,juz:juz};window.__mqStop=function(){stopAud()};
 window.__drMushaf=function(sub){document.body.classList.add("mq-fs");init();if(!box)return;var n=parseInt(sub,10);if(n)PG=Math.max(1,Math.min(TOT,n));else{try{PG=+localStorage.getItem("mq-pg")||PG}catch(e){}}draw()};
 var m=/^#mushaf(?:\/(\d+))?/.exec(location.hash||"");if(m&&m[1])window.__drMushaf(m[1]);
})();
