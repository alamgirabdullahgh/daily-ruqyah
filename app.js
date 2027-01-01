(()=>{"use strict";
const BASE=new URL("data/",location.href).href,DV="6",$=i=>document.getElementById(i);
const SN="الفاتحة,البقرة,آل عمران,النساء,المائدة,الأنعام,الأعراف,الأنفال,التوبة,يونس,هود,يوسف,الرعد,إبراهيم,الحجر,النحل,الإسراء,الكهف,مريم,طه,الأنبياء,الحج,المؤمنون,النور,الفرقان,الشعراء,النمل,القصص,العنكبوت,الروم,لقمان,السجدة,الأحزاب,سبأ,فاطر,يس,الصافات,ص,الزمر,غافر,فصلت,الشورى,الزخرف,الدخان,الجاثية,الأحقاف,محمد,الفتح,الحجرات,ق,الذاريات,الطور,النجم,القمر,الرحمن,الواقعة,الحديد,المجادلة,الحشر,الممتحنة,الصف,الجمعة,المنافقون,التغابن,الطلاق,التحريم,الملك,القلم,الحاقة,المعارج,نوح,الجن,المزمل,المدثر,القيامة,الإنسان,المرسلات,النبأ,النازعات,عبس,التكوير,الانفطار,المطففين,الانشقاق,البروج,الطارق,الأعلى,الغاشية,الفجر,البلد,الشمس,الليل,الضحى,الشرح,التين,العلق,القدر,البينة,الزلزلة,العاديات,القارعة,التكاثر,العصر,الهمزة,الفيل,قريش,الماعون,الكوثر,الكافرون,النصر,المسد,الإخلاص,الفلق,الناس".split(",");
const MARKS=/[\u0610-\u061A\u064B-\u065F\u06D6-\u06ED\u0640]/g;
const nz=(s,dag)=>String(s||"").replace(/\u0670/g,dag?"ا":"").replace(MARKS,"").replace(/[أإآٱ]/g,"ا").replace(/ؤ/g,"و").replace(/ئ/g,"ي").replace(/[ىی]/g,"ي").replace(/ة/g,"ه").replace(/[^\u0621-\u064A]/g,"");
const lk=s=>nz(s).replace(/[اويء]/g,"");
const lessAl=s=>s.length>3&&s.startsWith("ال")?s.slice(2):s;
let R=null,AY=null,ayP=null,BN=null,WB=null;
const el=(t,c,x)=>{const e=document.createElement(t);c&&(e.className=c);x!=null&&(e.textContent=x);return e};
const bn2=n=>String(n).replace(/\d/g,d=>"০১২৩৪৫৬৭৮৯"[d]);
const POSBN={N:"বিশেষ্য",ADJ:"বিশেষণ",PN:"নামবাচক বিশেষ্য",V:"ক্রিয়া"};
const rsFetch=async u=>{let c=null;try{c=window.caches&&await caches.open("rs-"+DV);const m=c&&await c.match(u);if(m)return await m.json()}catch(e){c=null}const r=await fetch(u);if(!r.ok)throw new Error(r.status);try{c&&await c.put(u,r.clone())}catch(e){}return await r.json()};
// নামবাচক শব্দের আরবি রুট নেই বলে রুট-তালিকায় আসে না (ইবলিস, হারুত, মারুত); এখানে নিজে যোগ করা হলো। ফরম্যাট রুট-ফাইলের মতোই: [রুট,[[শব্দ,মূল রূপ,"সূরা:আয়াত:শব্দনং,…",বাংলা অর্থ,ধরন]]]
const EXTRA=[["إبليس",[["إِبْلِيسَ","إِبْلِيس","2:34:8,7:11:12,15:31:2,15:32:2,17:61:8,18:50:8,20:116:8,26:95:2,34:20:4,38:74:2,38:75:2","ইবলিস","PN"]]],["مدخل صدق",[["أَدْخِلْنِى","أَدْخَلَ","17:80:3","আমাকে প্রবেশ করাও","V"],["مُدْخَلَ","مُدْخَل","17:80:4","প্রবেশ করা","N"],["صِدْقٍ","صِدْق","17:80:5,17:80:8","সত্যের","N"],["وَأَخْرِجْنِى","أَخْرَجَ","17:80:6","এবং আমাকে বের করো","V"],["مُخْرَجَ","مُخْرَج","17:80:7","বের করা","N"]]],["هاروت",[["هَٰرُوتَ","هَٰرُوت","2:102:22","হারুত","PN"],["وَمَٰرُوتَ","مَٰرُوت","2:102:23","মারুত","PN"]]]];
async function loadRoots(){if(R)return R;const j=await rsFetch(BASE+"quran-roots.json?v="+DV+"p");
let XR=[];for(const fn of["organ-extra.json","topic-extra.json"])try{XR=XR.concat((await rsFetch(BASE+fn+"?v="+DV)).roots||[])}catch(e){console.error(e)}j.roots=j.roots.concat(EXTRA,XR);
R=j.roots.map(([r,fs])=>{const forms=fs.map(([t,l,refs,m,p])=>({t,l,m:m||"",p:p||"",refs:refs.split(","),k1:nz(t,1),k2:nz(t),k3:lk(t),kl:nz(l)}));return{r,rn:nz(r),r3:lk(r),forms,syn:/^ملحق(?:اعضاء|موضوع)/.test(r),n:forms.reduce((a,f)=>a+f.refs.length,0)}});return R}
const jf=n=>fetch(BASE+n+"?v="+DV).then(r=>r.json());
const CH={a:{},b:{},w:{},m:{}};
let actN=0;const qN=[],qL=[];const lim=(f,low)=>new Promise((ok,no)=>{const run=()=>{actN++;f().then(ok,no).finally(()=>{actN--;const n=qN.shift()||qL.shift();n&&n()})};if(actN<5&&(!low||!qN.length))run();else(low?qL:qN).push(run)});
const TR="b";
const chunk0=(k,s,low)=>CH[k][s]||(CH[k][s]=lim(async()=>{for(let i=0;;i++){try{return await rsFetch(BASE+"quran-chunks/"+k+"/"+s+".json?v="+DV)}catch(e){if(i>=3)throw e;await new Promise(z=>setTimeout(z,500*(i+1)))}}},low).catch(e=>{delete CH[k][s];throw e}));const ENC={};const chunk=(k,s,low)=>chunk0(k,s,low);
const enAt=()=>"",pronOf=()=>"",enEl=()=>[];window.__drChunk=chunk;
function search(q){const out=[];for(const r of R){if(r.syn&&r.rn!==q)continue;let sc=0,mf=null;
 if(r.rn===q)sc=100;
 else{const ex=r.forms.filter(f=>f.k1===q||f.k2===q||lessAl(f.k1)===q||lessAl(f.k2)===q);
  if(ex.length){sc=80;mf=ex}
  else if(q.length>=2&&r.rn.includes(q))sc=60;
  else if(q.length>=2){const p=r.forms.filter(f=>f.k1.includes(q)||f.k2.includes(q));if(p.length){sc=40;mf=p}else{const l=r.forms.filter(f=>f.kl.includes(q));if(l.length){sc=30;mf=l}}}}
 if(sc)out.push({r,sc,mf})}
 if(!out.length){const q3=lk(q);if(q3.length>=2)for(const r of R){if(r.syn)continue;let sc=0,mf=null;
  if(r.r3===q3)sc=50;else{const p=r.forms.filter(f=>f.k3.includes(q3));if(p.length){sc=35;mf=p}}
  if(sc)out.push({r,sc,mf,loose:1})}}
 return out.sort((a,b)=>b.sc-a.sc||b.r.n-a.r.n)}
let ALLF=false,GEN=0;
const fb=s=>String(s||"").normalize("NFC").replace(/[\u200c\u200d\u0981]/g,"").replace(/\u09df|য\u09bc/g,"য").replace(/ী/g,"ি").replace(/ূ/g,"ু").replace(/ঈ/g,"ই").replace(/ঊ/g,"উ").replace(/ভালো/g,"ভাল").replace(/ণ/g,"ন").replace(/য/g,"জ").replace(/জ্দু/g,"জাদু");
/* শব্দের ভেতরের টুকরো নয়, পুরো শব্দ (বা অল্প প্রত্যয়সহ) মিললেই হিট — নইলে "রায়িনা"-তে "জিনা" মিলে যেত */
const SUFRE=new RegExp("^(?:"+["দেরকে","েরকে","গুলোকে","গুলোর","গুলোতে","গুলো","সমূহকে","সমূহের","সমূহে","সমূহ","কারীদের","কারীরা","কারীর","কারী","গ্রস্তদের","গ্রস্ত","করদের","কররা","করকে","করের","করা","কর","শীল","শীলদের","ময়","ময়ী","লু","পরবশ","দের","ের","রা","কে","তে","টি","টা","য়ে","ে","য়","র","ও","ই"].map(x=>fb(x)).join("|")+")(?:ও|ই)?$");
// ছোট (২ অক্ষরের) শব্দ, যেমন "পা"/"মন": শুধু বিশেষ্যের প্রত্যয় চলবে — নইলে "পাও/পাই/পার" (পাওয়া) বা "মনে করো" ভুলে মিলে যায়
const SUFNOUN=new RegExp("^(?:"+["গুলোকে","গুলোর","গুলোতে","গুলো","সমূহকে","সমূহের","সমূহে","সমূহ","য়ের","য়ে","ের"].map(x=>fb(x)).join("|")+")$");
const wordHas=(fm,k)=>fm.split(/[\s,()।;:\-–—'"‘’“”]+/).filter(Boolean).some(w=>w===k||(w.startsWith(k)&&(k.length<=2?SUFNOUN:SUFRE).test(w.slice(k.length))));
/* ক্রিয়া-রূপ: "ভালোবাসা" লিখলে ভালোবাসে/ভালোবাসেন/ভালোবাসবেন... এর মতো রূপও ধরা পড়ে (শুধু "া"-তে শেষ হওয়া শব্দের ধাতু ধরে) */
const VSUF=new RegExp("^(?:"+["ে","েন","ি","ো","ছে","ছেন","ছি","েছে","েছেন","েছি","েছিল","েছিলেন","তে","ব","বে","বেন","বো","ল","লে","লেন","ত","তো","তেন","ক","ুক","ন","নি","েনি","ো না","ে না","ে।"].map(x=>fb(x)).join("|")+")$");
const verbHas=(fm,s)=>fm.split(/[\s,()।;:\-–—'"‘’“”]+/).filter(Boolean).some(w=>w.length>s.length&&w.startsWith(s)&&VSUF.test(w.slice(s.length)));
/* ভালোবাসা-গুচ্ছ: এই শব্দ লিখলে ভালোবাসা/প্রেম/মহব্বতের আরবি রুপের (হুব্ব, আহবাব, মাহাব্বাহ, ওয়াদুদ, মাওয়াদ্দাহ...) সব আয়াত আসে */
const LOVEL=new Set(["أَحْبَبْ","حُبّ","مَحَبَّة","اسْتَحَبُّ","أَحَبّ","حَبَّبَ","أَحِبّاؤ","وَدُود","وُدّ","مَوَدَّة"]);
/* এই শব্দ লিখলে নির্দিষ্ট আরবি রুটের সব আয়াত আসবে (অর্থে ঠিক ওই শব্দ না থাকলেও) */
const BROOT=[[["জিনা","জেনা","যিনা","যেনা"],"زني"]];
// একমুখী সংযোজন: প্রথম তালিকার যেকোনো শব্দ লিখলে দ্বিতীয় তালিকার শব্দগুলোর আয়াতও আসে (উল্টোটা হয় না)। যেমন "চোখ" লিখলে "অন্ধ"-ও, কিন্তু "অন্ধ" লিখলে সব চোখের আয়াত নয়
const BEXT=[[["চোখ","নয়ন","চক্ষু","আঁখি","দৃষ্টি"],["অন্ধ"]]];
// বাদ-দেওয়া বাক্যাংশ: গুচ্ছের কোনো শব্দ লিখলে যেসব অর্থে (ইডিয়ম) আসল অঙ্গ বোঝায় না সেগুলো বাদ। যেমন "মুখ ফিরিয়ে নেওয়া" মুখের আয়াত নয়
const BEXCL=[[["মুখ","চেহারা","মুখমণ্ডল","বদন","আনন"],["মুখ ফির","মুখ ফের","মুখ ঘুর"]]];
// জিন-জাতি গুচ্ছ (একমুখী): জিন/জ্বিন লিখলে জিন, শয়তান, ইবলিস, মারিদ, ইফরিত, খান্নাস ইত্যাদির সব আয়াত আসে (উল্টোটা হয় না: শুধু "শয়তান" লিখলে সব জিন আসবে না)
const JINNL=new Set(["جِنّ","جانّ","شَيْطان","إِبْلِيس","مارِد","مَرِيد","عِفْرِيت","خَنّاس"]);
// আগুন-গুচ্ছ: আগুন/অগ্নি/অনল/নার লিখলে আরবির নার ছাড়াও সা'ঈর, হারীক, ওয়াক্বূদ, জায্ওয়াহ, ক্বাবাস, তালাযযা, হাত্বাব, শিহাব ইত্যাদির আয়াতও আসে
const FIREL=new Set(["نار","سَعِير","حَرِيق","جَذْوَة","قَبَس","وَقُود","أَوْقَدُ","اسْتَوْقَدَ","مُوقَدَة","تَلَظَّى","حَطَب","شِهاب","شُهُب"]);
const BLEM=[[["কপাল","ললাট"],f=>f.refs.some(r=>["37:103:4","11:56:13","55:41:5","96:15:6","96:16:1"].includes(r))],[["চুল","কেশ"],f=>f.refs.includes("2:196:12")],[["মাথা","মস্তক","শির","শিরোদেশ","মাথাব্যথা","মাথা ব্যথা","শিরঃপীড়া","মাথাধরা","মাথা ধরা","মাথাঘোরা","মাথা ঘোরা","মাথাঘুরা","মাথা ঘুরা"],f=>f.refs.includes("56:19:2")||/মাথাঘুর|মাথাব্যথা|শিরঃপীড়া/.test(f.m)],[["ভালোবাসা","ভালবাসা","প্রেম","মহব্বত","মুহাব্বত","মুহব্বত","ভালোবাসি","ভালোবাসে","ভালোবাসেন","ভালোবাসতে"],f=>LOVEL.has(f.l)&&!/প্রাধান্য/.test(f.m)],[["আগুন","অগ্নি","অনল","নার"],f=>FIREL.has(f.l)||/আগুন|অগ্নি|অনল/.test(f.m)],[["জিন","জ্বিন","জ্বীন","জীন","জিন জাতি","জ্বিন জাতি","জিনজাতি","জিনের","জিনদের"],f=>JINNL.has(f.l)||(f.l==="جِنَّة"&&/জ্বিন|জিন/.test(f.m))||/শয়তান|ইবলিস|ইবলীস|মারিদ|ইফরিত|জ্বিন/.test(f.m)]];
function searchBn(q){const out=[];const xs=[];for(const[k,ph]of BEXCL)if(k.some(x=>fb(x)===fb(q)))ph.forEach(p=>xs.push(fb(p)));let qs=[q];for(const g of BSYN)if(g.some(x=>fb(x)===fb(q))){qs=g.slice();break}
 for(const[k,ex]of BEXT)if(k.some(x=>fb(x)===fb(q)))qs=qs.concat(ex.filter(x=>!qs.includes(x)));
 const fq=qs.map(fb);const vst=fq.filter(x=>x.endsWith("া")&&x.length>=4).map(x=>x.slice(0,-1));
 const lm=[];for(const[g,fn]of BLEM)if(g.some(x=>fb(x)===fb(q)))lm.push(fn);
 const rt=[];for(const[g,rr]of BROOT)if(g.some(x=>fb(x)===fb(q)))rt.push(rr);
 for(const r of R){const ex=[],pt=[];for(const f of r.forms){if(!f.m)continue;const fm=f._b||(f._b=fb(f.m));if(xs.length&&xs.some(p=>fm.includes(p)))continue;if(fq.some(k=>fm===k))ex.push(f);else if(fq.some(k=>wordHas(fm,k))||vst.some(s=>verbHas(fm,s)))pt.push(f)}
  if(rt.some(rr=>r.r===rr||r.rn===nz(rr))){const seen=new Set(ex.concat(pt));r.forms.forEach(f=>{if(!seen.has(f))ex.push(f)})}
  if(lm.length){const seen=new Set(ex.concat(pt));r.forms.forEach(f=>{if(!seen.has(f)&&lm.some(fn=>fn(f)))ex.push(f)})}
  if(ex.length||pt.length)out.push({r,sc:ex.length?60:40,mf:ex.concat(pt),bn:1})}
 return out.sort((a,b)=>b.sc-a.sc||b.mf.length-a.mf.length||b.r.n-a.r.n)}
// কাছাকাছি শব্দ: কিছু না পেলে অনুবাদের শব্দভান্ডার থেকে ১ অক্ষর ভুল বা একই শুরুর শব্দ দেখায় (বেশি আয়াতে থাকা শব্দ আগে)
let BWL=null;
const near1=(a,b)=>{if(a===b)return true;const la=a.length,lb=b.length;if(Math.abs(la-lb)>1)return false;let i=0;while(i<la&&i<lb&&a[i]===b[i])i++;if(la===lb)return a.slice(i+1)===b.slice(i+1);if(la>lb)return a.slice(i+1)===b.slice(i);return b.slice(i+1)===a.slice(i)};
async function bnSuggest(q){const fq=fb(bnw(q));if(fq.length<3)return[];BWL=BWL||(await rsFetch(BASE+"quran-bn-words.json?v="+DV+"w")).w;
 const seen=new Set(),out=[];for(const x of BWL){const w=x[0],fw=fb(bnw(w));if(!fw||fw===fq||seen.has(fw))continue;if(near1(fw,fq)||(fq.length>=4&&fw.startsWith(fq))){seen.add(fw);out.push([w,x[2]||0])}}
 return out.sort((a,b)=>b[1]-a[1]).slice(0,8).map(x=>x[0])}
const BSTOP=new Set(["সহ","ও","এবং","এর","তার","তাদের","যে","এই","সে","কি","কী","না","তো","হয়","করে","থেকে","দ্বারা","জন্য","একটি","এক","তাঁর","তিনি","আর","বা","যারা","তারা","আমার","আমি","আমাকে","আমাদের","আমরা","আমাদেরকে","তোমার","তুমি","তোমাকে","তোমরা","তোমাদের","তাকে","তাঁকে","তাঁদের","তিনি","সে","এটি","ওই","ঐ","সেই","এর","ওর","তা","যা","কে","হে","নিশ্চয়","অবশ্যই","কিন্তু","যদি","তবে","পর","মধ্যে","উপর","প্রতি","সাথে","সঙ্গে","করা","করো","করুন","হবে","হল","হলো","ছিল","আছে","তাহলে","এবং","অথবা"]);
const bnw=x=>x.replace(/[()\[\],.;:!?"'“”‘’।–—-]/g,"");
function bnHit(w,toks){w=fb(bnw(w));if(w.length<2)return false;for(let k of toks){k=fb(k);if(w===k)return true;let n=0;const L=Math.min(w.length,k.length);while(n<L&&w[n]===k[n])n++;if(n>=3&&n>=Math.ceil(L*0.7))return true}return false}
const BSYN=[["ভালোবাসা","ভালবাসা","প্রেম","মহব্বত","মুহাব্বত","মুহব্বত","ভালোবাসি","ভালোবাসে","ভালোবাসেন","ভালোবাসতে"],["আগুন","অগ্নি","অনল","নার"],["জিনা","জেনা","যিনা","যেনা"],["ইবলিস","ইবলীস","ইবলিশ","ইবলীশ"],["চুল","কেশ","কেশগুচ্ছ","কেশরাজি","কেশদাম","ঝুঁটি"],["মাথা","মস্তক","শির","শিরোদেশ"],["চোখ","নয়ন","চক্ষু","আঁখি","দৃষ্টি","দৃষ্টিশক্তি"],["হাত","হস্ত"],["পা","চরণ"],["মুখ","চেহারা","মুখমণ্ডল","বদন","আনন"],["কান","কর্ণ","শ্রবণ","শ্রবণশক্তি"],["পেট","উদর","জঠর"],["পিঠ","পৃষ্ঠ","পৃষ্ঠদেশ"],["বুক","বক্ষ","সিনা","ছাতি"],["ঘাড়","গর্দান","গ্রীবা","গলা"],["কণ্ঠ","কণ্ঠদেশ","কণ্ঠনালী"],["অন্তর","হৃদয়","মন","কলব"],["রক্ত","খুন","শোণিত"],["কপাল","ললাট","ভ্রূ"],["জিহ্বা","জিহবা","জিভ","জবান","রসনা"],["দাঁত","দন্ত"],["নাক","নাসিকা","নাসারন্ধ্র"],["আঙুল","অঙ্গুলি","আঙ্গুল","আঙ্গুলি","আঙুলি"],["চামড়া","ত্বক","চর্ম"],["মাংস","গোশত","গোস্ত"],["হাড়","অস্থি","অস্তি","হাড্ডি"],["গর্ভ","গর্ভাশয়","মাতৃগর্ভ","জরায়ু"]];
/* আরবির মতো সরাসরি অবস্থান: quran-chunks/m — প্রতিটা আয়াতে "আরবি শব্দ নং:অনুবাদের শব্দ-শুরু-শেষ"। না থাকলে নিচের আন্দাজ-পদ্ধতি (markBn) কাজ করে */
function alRange(str,w){for(const it of String(str||"").split(",")){const p=it.split(":");if(+p[0]===w&&p[1]){const r=p[1].split("-").map(Number);if(r.length===2&&r[0]>=0&&r[1]>=r[0])return r}}return null}
/* দুই রঙের মার্ক: <mark> = মূল শব্দ; span.rs-gold = সমস্যার সাথে সংশ্লিষ্ট অংশ (box.__port = [শুরু, শেষ], ০-ভিত্তিক শব্দ-সূচক) */
function paintBn(box,ws,hit){box.__st={ws,hit};const pr=box.__port;box.textContent="";let seg=null,i=0;
 while(i<ws.length){const inP=!!(pr&&i>=pr[0]&&i<=pr[1]);
  if(i)(inP&&seg?seg:box).appendChild(document.createTextNode(" "));
  if(inP&&!seg){seg=el("span","rs-gold");box.appendChild(seg)}else if(!inP)seg=null;
  const h=seg||box;
  if(hit[i]){let j=i;while(j+1<ws.length&&hit[j+1]&&(!pr||((j+1>=pr[0]&&j+1<=pr[1])===inP)))j++;h.appendChild(el("mark",null,ws.slice(i,j+1).join(" ")));i=j+1}
  else{h.appendChild(document.createTextNode(ws[i]));i++}}}
/* আরবি অংশ → বাংলা অনুবাদের শব্দ-সীমা (০-ভিত্তিক): অ্যালাইনমেন্ট (quran-chunks/m) থেকে ওই অংশের শব্দগুলোর সবচেয়ে বাঁয়ের ও ডানের বাংলা শব্দ; আয়াতের শুরু/শেষ ছুঁয়ে থাকলে অনুবাদের শুরু/শেষ পর্যন্ত */
function bnPortion(al,PR,N,nb){let b=1e9,e=-1;for(const it of String(al||"").split(",")){const p=it.split(":");const w=+p[0];if(!p[1]||w<PR[0]||w>PR[1])continue;const r=p[1].split("-").map(Number);if(r.length!==2||!(r[1]>=r[0]))continue;b=Math.min(b,r[0]);e=Math.max(e,r[1])}
 if(e<0)return null;if(PR[0]<=1)b=0;if(PR[1]>=N)e=nb-1;e=Math.min(e,nb-1);return b<=e?[b,e]:null}
function setBnPort(box,r){box.__port=r;if(box.__st)paintBn(box,box.__st.ws,box.__st.hit)}
function markRange(box,text,r){const ws=String(text||"").split(" ");if(r[0]>=ws.length)return false;const b=r[0],e=Math.min(r[1],ws.length-1);if(ws.slice(b,e+1).every(x=>LV.test(bnw(x))))return false;const hit=ws.map((x,i)=>i>=b&&i<=e);paintBn(box,ws,hit);return true}
/* বাংলা সার্চে: যে শব্দ লিখে খোঁজা হয়েছে অনুবাদে সরাসরি সেই শব্দই মার্ক হয় (আন্দাজ নয়); পেলে true */
const QX=new Set(["কাজেই"]);
function markQ(box,text,q){q=String(q||"").trim();if(!q||!/[\u0980-\u09FF]/.test(q))return false;const toks=q.split(/[\s,،，、]+/).map(bnw).filter(x=>x.length>1&&!BSTOP.has(x));if(!toks.length)return false;
 const ws=String(text||"").split(" "),hit=ws.map(w=>{const n=bnw(w);return !!n&&!QX.has(n)&&bnHit(w,toks)});if(!hit.some(Boolean))return false;paintBn(box,ws,hit);return true}
/* "করছ/কর/হও" জাতীয় সাধারণ ক্রিয়া একা মার্ক করা হয় না — এতে ভুল জায়গায় মার্ক পড়ত */
const LV=/^(কর|করছ|করছো|করেছ|করেছো|করবে|করবো|করো|করুন|করে|করেন|করল|করলো|করত|করতে|করি|করব|করা|হও|হই|হয়|হবে|হলো|হল|দাও|দেয়|দেন|নিন|নাও)$/;
function markBn(box,text,gloss){box.textContent="";const toks=bnw(String(gloss||"").replace(/[()]/g," ")).split(/\s+/).map(bnw).filter(x=>x.length>1&&!BSTOP.has(x)&&!LV.test(x));for(const g of BSYN)if(toks.some(k=>bnHit(g[0],[k])||g.some(x=>fb(x)===fb(k))))for(const x of g)toks.push(x);
 const ws=String(text||"").split(" "),hit=ws.map(w=>!!(toks.length&&bnHit(w,toks)));paintBn(box,ws,hit)}
async function vtext(s,a){const t=((await chunk("a",s))||[])[a-1],b=((await chunk(TR,s))||[])[a-1];return t==null?"":"সূরা "+SN[s-1]+" — "+s+":"+a+"\n"+t+"\n"+(b||"")}
async function copyTxt(x){try{await navigator.clipboard.writeText(x);return true}catch(e){try{const t=document.createElement("textarea");t.value=x;t.style.cssText="position:fixed;opacity:0";document.body.appendChild(t);t.select();const ok=document.execCommand("copy");t.remove();return ok}catch(e2){return false}}}
function copyBtn(label,get,sh){if(label==="📋 কপি"){label="📋";sh=1}const b=el("button","rs-wb"+(sh?" rs-ic":""),label);if(sh){b.title="কপি";b.setAttribute("aria-label","কপি")}b.type="button";b.onclick=async()=>{b.disabled=true;const o=b.textContent;b.textContent=sh?"⏳":"কপি হচ্ছে…";let ok=false;try{ok=await copyTxt(await get())}catch(e){}b.textContent=sh?(ok?"✅":"⚠️"):(ok?"✅ কপি হয়েছে":"কপি করা যায়নি");setTimeout(()=>{b.textContent=o;b.disabled=false},1500)};return b}
function legend(info){}
function allCopy(info,forms,ord){legend(info);const set=new Set();WORDS.clear();forms.forEach(f=>f.refs.forEach(r=>{const p=r.split(":");if(p.length>2&&+p[2]){const k=p[0]+":"+p[1];let st=WORDS.get(k);if(!st){st=new Set();WORDS.set(k,st)}st.add(+p[2])}}));forms.forEach(f=>f.refs.forEach(r=>set.add(r.split(":").slice(0,2).join(":"))));const all=ord&&ord.length?ord:[...set].map(r=>r.split(":").map(Number)).sort((x,y)=>x[0]-y[0]||x[1]-y[1]);if(!all.length)return;
 const b=copyBtn("📋 কপি\n("+bn2(all.length)+")",async()=>{await Promise.all([...new Set(all.map(x=>x[0]))].map(z=>Promise.all([chunk("a",z),chunk(TR,z)])));const o=[];for(const [z,y] of all)o.push(await vtext(z,y));return o.join("\n\n")});
 b.className="rs-wb rs-act";audioBar(info,all,b)}
const AYN=[7,286,200,176,120,165,206,75,129,109,123,111,43,52,99,128,111,110,98,135,112,78,118,64,77,227,93,88,69,60,34,30,73,54,45,83,182,88,75,85,54,53,89,59,37,35,38,29,18,45,60,49,62,55,78,96,29,22,24,13,14,11,11,18,12,12,30,52,52,44,28,28,20,56,40,31,50,40,46,42,29,19,36,25,22,17,19,26,30,20,15,21,11,8,8,19,5,8,8,11,11,8,3,9,5,4,7,3,6,3,5,4,5,6];
const RECS=[["ar.alafasy","মিশারি আলাফাসি","Alafasy_128kbps"],["ar.mahermuaiqly","মাহের আল-মুআইকলি","MaherAlMuaiqly128kbps"],["ar.abdurrahmaansudais","আব্দুর রহমান আস-সুদাইস","Abdurrahmaan_As-Sudais_192kbps"],["ar.saoodshuraym","সাউদ আশ-শুরাইম","Saood_ash-Shuraym_128kbps"]];
const gNum=(s,a)=>AYN.slice(0,s-1).reduce((x,y)=>x+y,0)+a;
const recId=()=>{try{const v=localStorage.getItem("rsRec");if(RECS.some(r=>r[0]===v))return v}catch(e){}return RECS[0][0]};
const audUrls=(s,a)=>{const r=RECS.find(x=>x[0]===recId())||RECS[0],p3=n=>String(n).padStart(3,"0");return[...[128,64,192].map(b=>"https://cdn.islamic.network/quran/audio/"+b+"/"+r[0]+"/"+gNum(s,a)+".mp3"),"https://everyayah.com/data/"+r[2]+"/"+p3(s)+p3(a)+".mp3"]};
window.__drAud={urls:audUrls,AYN:AYN,local:localUrl}; // alarm.js (রুকইয়াহ অডিও অ্যালার্ম) ব্যবহার করে
const els=(t,css,x)=>{const e=el(t,null,x);e.style.cssText=css;return e};
const SELV=new Set(),SELM=new Map(),selUp=[];
const selChange=()=>selUp.forEach(f=>{try{f()}catch(e){}});
/* একটি আয়াত শোনা: ফোনে ফাইল থাকলে সরাসরি সেই ফাইল প্লেয়ারে (নামানো/মেমরিতে কপি ছাড়াই, সঙ্গে সঙ্গে চলে); না থাকলে নেট থেকে। নামানো দরকার শুধু মার্জের সময় (fetchAud) */
async function localUrl(s,a){const p=NAO();if(!p)return null;try{if(!NADIR)NADIR=(await p.status()).dir||"";if(!NADIR)return null;return window.Capacitor.convertFileSrc("file://"+NADIR+"/"+gNum(s,a)+".mp3")}catch(e){return null}}
function playBtn(s,a,rg){const b=el("button","rs-wb rs-ic","🔊");b.type="button";b.title="শুনুন";b.setAttribute("aria-label","শুনুন");let au=null,box=null;
 /* rg = মার্কের জায়গা (ctx-এর নাম বা তালিকা) অথবা [f,t] ফেরত দেওয়া ফাংশন; মার্ক থাকলে শুধু ওই অংশ কেটে শোনায়, না থাকলে পুরো আয়াত */
 const stop=()=>{if(box){box.querySelectorAll("audio").forEach(x=>{try{x.pause()}catch(e){}});box.remove();box=null}if(au){au.remove();au=null}b.textContent="🔊"};
 b.onclick=async()=>{if(au||box){stop();return}
  let m=null;try{const L=typeof rg==="function"?rg():rg;if(Array.isArray(L)&&typeof L[0]==="number"){if(L[0]>0&&L[1]>=L[0]&&!(L[0]===1&&L[1]>=999))m=[s,a,0,L[0],L[1],1]}else if(L){const r=mkList([[s,a]],L)[0];if(r[3])m=r}}catch(e){}
  if(m){const me=box=el("div");me.style.cssText="flex:1 1 100%;min-width:0;width:100%";const pl=el("div"),nt=els("div","font-size:12px;color:var(--text-muted);margin-top:4px");me.append(pl,nt);b.parentNode.appendChild(me);b.textContent="⏹";nt.textContent="মার্ক করা অংশ তৈরি হচ্ছে…";
   try{await mergeAudio([m],pl,t=>{if(box===me)nt.textContent=t},{rep:1,set:1,forceCut:true})}catch(e){console.error(e)}
   if(box===me){if(pl.querySelector("audio"))nt.textContent="";else{nt.textContent="অডিও পাওয়া যায়নি"}}return}
  const me=document.createElement("audio");au=me;me.controls=true;me.autoplay=true;me.style.cssText="flex:1 1 0;min-width:0;width:100%;height:38px;margin:0";
  b.parentNode.appendChild(me);b.textContent="⏹";
  const c=[];
  if(offOn()){const lu=await localUrl(s,a);if(au!==me)return;if(lu)c.push(lu);else{const x=await offGet(s,a);if(au!==me)return;if(x)c.push(URL.createObjectURL(new Blob([x],{type:"audio/mpeg"})))}}
  c.push(...audUrls(s,a));let i=0;
  me.onerror=()=>{if(au!==me)return;if(++i<c.length){me.src=c[i];me.play().catch(()=>{})}else{b.textContent="অডিও পাওয়া যায়নি"}};
  me.src=c[0]};return b}
window.__drPlayBtn=(s,a,rg)=>playBtn(s,a,rg);
/* একটি আয়াত, পুনরাবৃত্তি ১: মার্জ/ডাউনলোড ছাড়াই সরাসরি প্লেয়ারে (ফোনে ফাইল থাকলে সেই ফাইল, না থাকলে নেট থেকে) */
async function playOne(s,a,out,note){out.textContent="";note.textContent="";const me=document.createElement("audio");me.controls=true;me.autoplay=true;me.style.cssText="display:block;width:100%;margin-top:8px";out.appendChild(me);
 const c=[];if(offOn()){const lu=await localUrl(s,a);if(lu)c.push(lu);else{const x=await offGet(s,a);if(x)c.push(URL.createObjectURL(new Blob([x],{type:"audio/mpeg"})))}}
 c.push(...audUrls(s,a));let i=0;me.onerror=()=>{if(++i<c.length){me.src=c[i];me.play().catch(()=>{})}else note.textContent="অডিও পাওয়া যায়নি"};me.src=c[0]}
function selBox(s,a,meta){const k=s+":"+a,l=els("label","display:inline-flex;align-items:center;gap:5px;margin:6px 0 0 6px;font-size:12px;color:var(--primary);cursor:pointer"),c=document.createElement("input");c.type="checkbox";c.checked=SELV.has(k);if(c.checked&&meta)SELM.set(k,meta);c.onchange=()=>{if(c.checked){SELV.add(k);if(meta)SELM.set(k,meta)}else{SELV.delete(k);SELM.delete(k)}selChange()};c.setAttribute("aria-label","বাছাই");l.append(c,document.createTextNode("বাছাই"));
 const rs=numBox("rs-num rs-num-s",REP.get(k)||repAll(),v=>{REP.set(k,v)});rs.title="এই আয়াত কতবার";REPBX.push({k,i:rs});l.append(rs,document.createTextNode(" বার"));return l}
/* ───── মিশারি আলাফাসির অডিও অফলাইনে: একবার নামালে ফোনের ভেতরে (Cache) থাকে; মার্জ/শোনা আগে সেখান থেকে, না থাকলে নেট থেকে ───── */
const OFFC="dr-aud-alafasy",OFFID="ar.alafasy",OFFN=6236,OFFU=n=>"https://cdn.islamic.network/quran/audio/64/ar.alafasy/"+n+".mp3";
const offOn=()=>recId()===OFFID;
const offSrc=(s,a)=>{const p3=n=>String(n).padStart(3,"0"),n=gNum(s,a);return["https://everyayah.com/data/Alafasy_64kbps/"+p3(s)+p3(a)+".mp3",OFFU(n),"https://everyayah.com/data/Alafasy_128kbps/"+p3(s)+p3(a)+".mp3","https://cdn.islamic.network/quran/audio/128/ar.alafasy/"+n+".mp3"]};
const offRev=n=>{let s=1;for(const c of AYN){if(n<=c)return[s,n];n-=c;s++}return[114,1]};
const NAO=()=>{try{return window.Capacitor&&window.Capacitor.Plugins&&window.Capacitor.Plugins.OfflineAudio||null}catch(e){return null}};
let NADIR="";
async function nativeGet(s,a){const p=NAO();if(!p)return null;try{if(!NADIR)NADIR=(await p.status()).dir||"";if(!NADIR)return null;
 const r=await fetch(window.Capacitor.convertFileSrc("file://"+NADIR+"/"+gNum(s,a)+".mp3"));if(!r.ok)return null;const b=await r.arrayBuffer();return b.byteLength>1024?b:null}catch(e){return null}}
async function offGet(s,a){const nb=await nativeGet(s,a);if(nb)return nb;try{const c=await caches.open(OFFC),r=await c.match(OFFU(gNum(s,a)));return r?await r.arrayBuffer():null}catch(e){return null}}
async function offPut(n,buf){const c=await caches.open(OFFC);await c.put(OFFU(n),new Response(buf,{headers:{"Content-Type":"audio/mpeg"}}))}
async function offCount(){try{return(await(await caches.open(OFFC)).keys()).length}catch(e){return 0}}
let OFFRUN=false,OFFTRY=0;
const OFFSAY=(t,pct)=>{const e=document.getElementById("drOff");if(!e)return;const x=e.querySelector(".off-t"),f=e.querySelector(".off-f");if(x)x.textContent=t;if(f)f.style.width=Math.max(0,Math.min(100,pct||0))+"%"};
/* পুরো মিশারি আলাফাসি ৬৪kbps — অ্যাপ খুললেই নিজে নামে, সাইডবারে অগ্রগতি; ব্যর্থ হলে নিজে আবার চেষ্টা করে */
async function offDownload(){
 if(OFFRUN)return;OFFRUN=true;
 try{navigator.storage&&navigator.storage.persist&&navigator.storage.persist()}catch(e){}
 let c;try{c=await caches.open(OFFC)}catch(e){OFFRUN=false;OFFSAY("অফলাইন অডিও: এই ফোনে সংরক্ষণ চালু করা যায়নি");return}
 const have=new Set((await c.keys()).map(r=>r.url)),todo=[];for(let n=1;n<=OFFN;n++)if(!have.has(OFFU(n)))todo.push(n);
 let done=OFFN-todo.length,i=0,bytes=0,stop=false,full="",lastErr="",hi=0;const base=done;
 const show=()=>{const mb=bytes/1e6,est=done>base?Math.round(mb/(done-base)*todo.length):0;OFFSAY("📥 অফলাইন অডিও নামছে "+bn2(done)+"/"+bn2(OFFN)+(est?" · আনুমানিক মোট "+bn2(est)+" MB":"")+(hi?" · ১২৮kbps: "+bn2(hi):""),done*100/OFFN)};
 const work=async()=>{while(!stop&&i<todo.length){const n=todo[i++];let ok=false;const sa=offRev(n);
   for(const u of offSrc(sa[0],sa[1])){let b;try{const r=await fetch(u);if(!r.ok){lastErr="HTTP "+r.status;continue}b=await r.arrayBuffer()}catch(e){lastErr=String(e&&e.message||e).slice(0,30);continue}
    try{await offPut(n,b);bytes+=b.byteLength;ok=true;if(u.indexOf("128kbps")>=0||u.indexOf("/audio/128/")>=0)hi++}catch(e){stop=true;full="📥 অফলাইন অডিও: ফোনের জায়গা শেষ — কিছু ফাইল মুছুন"}break}
   if(ok)done++;if(done%5===0)show()}};
 show();await Promise.all([work(),work(),work(),work()]);OFFRUN=false;
 if(full){OFFSAY(full,done*100/OFFN);return}
 if(done>=OFFN){OFFSAY("✅ অফলাইন অডিও সম্পূর্ণ (সব "+bn2(OFFN)+"টি আয়াত)"+(hi?" · ১২৮kbps: "+bn2(hi):""),100);return}
 OFFSAY("📥 অফলাইন অডিও "+bn2(done)+"/"+bn2(OFFN)+" — নেট ঠিক হলে নিজে আবার নামবে"+(lastErr?" ("+lastErr+")":""),done*100/OFFN);
 if(++OFFTRY<=20)setTimeout(offDownload,60000)}
/* অ্যান্ড্রয়েড অ্যাপে: নামানো নেটিভ ফোরগ্রাউন্ড সার্ভিসে (স্ক্রিন বন্ধ/অন্য অ্যাপে গেলেও চলে); এখানে শুধু অগ্রগতি দেখানো */
let NATIVE_ON=false;
async function offNative(p){
 if(NATIVE_ON)return;NATIVE_ON=true;let lastStart=0;
 const kick=async()=>{lastStart=Date.now();try{await p.start()}catch(e){}};
 await kick();
 const poll=async()=>{
  try{const r=await p.status();NADIR=r.dir||NADIR;const mb=Math.round(r.bytes/1e6);
   if(r.done>=r.total){OFFSAY("✅ অফলাইন অডিও সম্পূর্ণ (সব "+bn2(r.total)+"টি আয়াত · "+bn2(mb)+" MB)",100);try{caches.delete(OFFC)}catch(e){}return}
   OFFSAY("📥 অফলাইন অডিও "+bn2(r.done)+"/"+bn2(r.total)+" · "+bn2(mb)+" MB"+(r.running?" — ব্যাকগ্রাউন্ডেও নামছে":" — থেমে আছে, নেট এলে নিজে চলবে")+(!r.running&&r.last?" ("+String(r.last).slice(0,30)+")":""),r.done*100/r.total);
   if(!r.running&&Date.now()-lastStart>30000)await kick()}catch(e){}
  setTimeout(poll,2500)};
 poll()}
async function offAuto(){
 return; /* মালিকের নির্দেশ: ব্যাকগ্রাউন্ড অফলাইন অডিও ডাউনলোড বন্ধ (৩২kbps মান খারাপ); জোড়ার সময় ১২৮kbps সরাসরি আনা হয় */
 try{const np=NAO();if(np){offNative(np);return}
  if(OFFRUN||!window.caches)return;
  if(lsGet("drOff64","")!=="1"){try{await caches.delete(OFFC)}catch(e){}lsSet("drOff64","1")} // আগের (১২৮kbps) ফাইল মুছে ৬৪kbps-এ নতুন করে
  const n=await offCount();if(n>=OFFN){OFFSAY("✅ অফলাইন অডিও সম্পূর্ণ (সব "+bn2(OFFN)+"টি আয়াত)",100);return}
  OFFSAY("📥 অফলাইন অডিও শুরু হচ্ছে…",n*100/OFFN);offDownload()}catch(e){}}
window.addEventListener("load",()=>setTimeout(offAuto,3000));
window.addEventListener("online",()=>{OFFTRY=0;offAuto()});
const AS={loc:0,net:0}; // মার্জে কয়টা আয়াত ফোনের ফাইল থেকে, কয়টা নেট থেকে এল
async function fetchAud(s,a){if(s==="dua"){const r=await fetch(new URL("dua/"+a+".mp3",location.href).href);if(!r.ok)throw new Error("dua");AS.net++;return await r.arrayBuffer()}if(offOn()){const p3=n=>String(n).padStart(3,"0");for(const u of["https://everyayah.com/data/Alafasy_128kbps/"+p3(s)+p3(a)+".mp3","https://cdn.islamic.network/quran/audio/128/ar.alafasy/"+gNum(s,a)+".mp3"]){try{const r=await fetch(u);if(r.ok){const b=await r.arrayBuffer();if(b.byteLength>1024){AS.net++;try{b.__hq=1}catch(x){}return b}}}catch(x){}}}let e;for(const u of audUrls(s,a)){try{const r=await fetch(u);if(r.ok){AS.net++;return await r.arrayBuffer()}}catch(x){e=x}}throw e||new Error("audio")}
/* ───── MP3 এনকোডিং একাধিক কোরে (Web Worker পুল): প্রতিটি আয়াত আলাদা এনকোড হয়ে ক্রমানুসারে জোড়া লাগে; Worker না চললে আগের মতো মূল থ্রেডে ───── */
function encWorkerMain(){self.onmessage=function(e){var d=e.data;try{var en=new lamejs.Mp3Encoder(1,d.sr,64),o=[],t=0,p=d.pcm,i,m;for(i=0;i<p.length;i+=1152){m=en.encodeBuffer(p.subarray(i,i+1152));if(m.length){o.push(new Uint8Array(m));t+=m.length}}m=en.flush();if(m.length){o.push(new Uint8Array(m));t+=m.length}var r=new Uint8Array(t),q=0;for(i=0;i<o.length;i++){r.set(o[i],q);q+=o[i].length}self.postMessage({mp3:r},[r.buffer])}catch(x){self.postMessage({err:String(x)})}}}
function encMain(L,p,sr){const en=new L.Mp3Encoder(1,sr,64),o=[];let t=0,m;for(let i=0;i<p.length;i+=1152){m=en.encodeBuffer(p.subarray(i,i+1152));if(m.length){o.push(new Uint8Array(m));t+=m.length}}m=en.flush();if(m.length){o.push(new Uint8Array(m));t+=m.length}const r=new Uint8Array(t);let q=0;for(const x of o){r.set(x,q);q+=x.length}return r}
/* কাটা অংশওয়ালা অডিও: পুরো ফাইল একটাই এনকোডারে ধারাবাহিক (ফাঁক ছাড়া জোড়ার জন্য), কিন্তু ব্যাকগ্রাউন্ড ওয়ার্কারে — তাই এনকোডিংয়ের সময় অ্যাপ আটকে যায় না; ফলের বাইট আগের মেইন-থ্রেড এনকোডিংয়ের হুবহু একই */
function streamWorkerMain(){var en=null,o=[],t=0,offs=[];function enc(p){var i,m;for(i=0;i<p.length;i+=1152){m=en.encodeBuffer(p.subarray(i,i+1152));if(m.length){o.push(new Uint8Array(m));t+=m.length}}}
self.onmessage=function(e){var d=e.data;try{if(d.pcm){if(!en)en=new lamejs.Mp3Encoder(1,d.sr,64);var g=d.gl?new Int16Array(d.gl):null,q;for(q=0;q<d.rp;q++){enc(d.pcm);if(g)enc(g)}offs.push(t);self.postMessage({ack:1})}
if(d.end){if(!en){self.postMessage({mp3:new Uint8Array(0),offs:[]});return}var m=en.flush();if(m.length){o.push(new Uint8Array(m));t+=m.length}var r=new Uint8Array(t),p=0,i;for(i=0;i<o.length;i++){r.set(o[i],p);p+=o[i].length}self.postMessage({mp3:r,offs:offs},[r.buffer])}}catch(x){self.postMessage({err:String(x)})}}}
async function mkStreamEnc(sr){if(typeof Worker==="undefined")return null;const src=await(await fetch(BASE+"lame.min.js?v=1")).text();
 const url=URL.createObjectURL(new Blob([src+";("+streamWorkerMain.toString()+")();"],{type:"application/javascript"})),w=new Worker(url);let pend=0,wk=[],fin=null,fail=null;const wake=()=>{wk.splice(0).forEach(r=>r())},done=()=>{try{w.terminate();URL.revokeObjectURL(url)}catch(e){}};
 w.onmessage=e=>{const d=e.data||{};if(d.ack){pend--;wake();return}if(d.err){fail=new Error(d.err);fin&&fin.rej(fail);wake();return}if(d.mp3&&fin)fin.res(d)};
 w.onerror=()=>{fail=new Error("enc worker");fin&&fin.rej(fail);wake()};
 return{async push(pcm,rp,gl){if(fail)throw fail;while(pend>4&&!fail)await new Promise(r=>wk.push(r));if(fail)throw fail;pend++;const c=pcm.slice();w.postMessage({sr,pcm:c,rp,gl},[c.buffer])},
  end(){return new Promise((res,rej)=>{if(fail)return rej(fail);fin={res,rej};w.postMessage({end:1})}).finally(done)},close:done}}
async function mkEncPool(){if(typeof Worker==="undefined")return null;const src=await(await fetch(BASE+"lame.min.js?v=1")).text();
 const url=URL.createObjectURL(new Blob([src+";("+encWorkerMain.toString()+")();"],{type:"application/javascript"}));
 const n=Math.max(2,Math.min(8,(navigator.hardwareConcurrency||4)-1)),ws=[],idle=[],q=[],waiters=[];let inflight=0;
 const wake=()=>{waiters.splice(0).forEach(r=>r())};
 const pump=()=>{while(idle.length&&q.length){const w=idle.pop(),j=q.shift();w.cur=j;const c=j.pcm.slice();w.postMessage({sr:j.sr,pcm:c},[c.buffer])}};
 for(let i=0;i<n;i++){const w=new Worker(url);w.cur=null;
  w.onmessage=e=>{const j=w.cur;w.cur=null;inflight--;idle.push(w);const d=e.data;j&&j.res(d&&d.mp3?d.mp3:null);wake();pump()};
  w.onerror=()=>{const j=w.cur;w.cur=null;if(j){inflight--;j.res(null)}try{w.terminate()}catch(x){}const k=ws.indexOf(w);if(k>=0)ws.splice(k,1);const id=idle.indexOf(w);if(id>=0)idle.splice(id,1);
   if(!ws.length)while(q.length){inflight--;q.shift().res(null)}wake();pump()};
  ws.push(w);idle.push(w)}
 return{run:(pcm,sr)=>new Promise(res=>{if(!ws.length)return res(null);inflight++;q.push({pcm,sr,res});pump()}),
  room:async()=>{while(inflight>=n*3&&ws.length)await new Promise(r=>waiters.push(r))},
  close:()=>{ws.forEach(w=>{try{w.terminate()}catch(x){}});try{URL.revokeObjectURL(url)}catch(x){}}}}
function wavOf(parts,sr){let n=0;parts.forEach(p=>n+=p.length);const buf=new ArrayBuffer(44+n*2),v=new DataView(buf),w=(o,t)=>[...t].forEach((c,i)=>v.setUint8(o+i,c.charCodeAt(0)));
 w(0,"RIFF");v.setUint32(4,36+n*2,true);w(8,"WAVEfmt ");v.setUint32(16,16,true);v.setUint16(20,1,true);v.setUint16(22,1,true);v.setUint32(24,sr,true);v.setUint32(28,sr*2,true);v.setUint16(32,2,true);v.setUint16(34,16,true);w(36,"data");v.setUint32(40,n*2,true);
 let o=44;for(const p of parts)for(let i=0;i<p.length;i++){const x=Math.max(-1,Math.min(1,p[i]));v.setInt16(o,x<0?x*32768:x*32767,true);o+=2}return new Blob([buf],{type:"audio/wav"})}
function playList(list,out){const w=els("div","margin-top:8px"),lab=els("div","font-size:12.5px;color:var(--primary);margin-bottom:4px"),au=document.createElement("audio");au.controls=true;au.autoplay=true;au.style.cssText="display:block;width:100%";
 const nx=els("button","margin-top:6px","⏭ পরের আয়াত");nx.className="rs-wb";nx.type="button";let i=0,u=[],k=0;
 const go=n=>{i=n;if(i>=list.length){lab.textContent="✅ সব আয়াত শেষ";return}lab.textContent="আয়াত "+bn2(i+1)+"/"+bn2(list.length)+" — সূরা "+SN[list[i][0]-1]+" "+bn2(list[i][0])+":"+bn2(list[i][1]);u=audUrls(list[i][0],list[i][1]);k=0;au.src=u[0];au.play().catch(()=>{})};
 au.onended=()=>go(i+1);au.onerror=()=>{if(++k<u.length){au.src=u[k];au.play().catch(()=>{})}else go(i+1)};nx.onclick=()=>go(i+1);
 w.append(lab,au,nx);out.appendChild(w);go(0)}
let LAMEP=null;
const loadLame=()=>LAMEP||(LAMEP=new Promise((ok,no)=>{if(window.lamejs)return ok(window.lamejs);const t=document.createElement("script");t.src=BASE+"lame.min.js?v=1";t.onload=()=>window.lamejs?ok(window.lamejs):no(new Error("lamejs"));t.onerror=()=>no(new Error("lamejs load"));document.head.appendChild(t)}).catch(e=>{LAMEP=null;throw e}));
async function mp3Of(parts,sr,note){const L=await loadLame();let n=0;parts.forEach(p=>n+=p.length);const pcm=new Int16Array(n);let o=0;
 for(const p of parts)for(let i=0;i<p.length;i++){const x=Math.max(-1,Math.min(1,p[i]));pcm[o++]=x<0?x*32768:x*32767}
 const enc=new L.Mp3Encoder(1,sr,64),out=[],B=1152;let t=0;
 for(let i=0;i<n;i+=B){const m=enc.encodeBuffer(pcm.subarray(i,i+B));if(m.length)out.push(m);if(++t%300===0){note("MP3 বানানো হচ্ছে "+bn2(Math.round(i/n*100))+"%…");await new Promise(r=>setTimeout(r))}}
 const f=enc.flush();if(f.length)out.push(f);return new Blob(out,{type:"audio/mpeg"})}
// আয়াতের কোন কোন শব্দ সার্চে মিলেছে (আয়াত → শব্দ-নম্বরের সেট); মার্জ অডিওতে "শুধু সংশ্লিষ্ট অংশ" কাটার জন্য
const WORDS=new Map();
// পুনরাবৃত্তি: সবার জন্য সাধারণ বার (rsRep) + কোনো আয়াতের আলাদা বার (REP, পাতা খোলা থাকা পর্যন্ত)
const REP=new Map();
const repClamp=v=>{v=Math.floor(+v);return v>=1?Math.min(v,999):1};
const repAll=()=>{try{return repClamp(localStorage.getItem("rsRep"))}catch(e){}return 1};
const setAll=()=>{try{return repClamp(localStorage.getItem("rsSet"))}catch(e){}return 1}; // পুরো সেট একটানা কতবার
const REPBX=[];
const numBox=(cls,val,on)=>{const i=document.createElement("input");i.type="number";i.min="1";i.max="999";i.step="1";i.inputMode="numeric";i.className=cls;i.value=String(val);i.onchange=()=>{const v=repClamp(i.value);i.value=String(v);on(v)};i.onfocus=()=>{try{i.select()}catch(e){}};return i};
function spdBox(){const l=el("label","rs-rb"),sp=el("span","rs-rt","গতি"),i=document.createElement("input");i.type="number";i.min="0.8";i.max="1.6";i.step="0.05";i.inputMode="decimal";i.className="rs-num";i.value=String(spdOf());i.onchange=()=>{const v=spdClamp(i.value);i.value=String(v);try{localStorage.setItem("rsSpd2",String(v))}catch(e){}};i.onfocus=()=>{try{i.select()}catch(e){}};l.append(sp,i,el("span",null,"×"));return l}
function repCtl(){const w=el("div","rs-rep"),mk=(t,key,val,cb)=>{const l=el("label","rs-rb"),sp=el("span","rs-rt",t),b=numBox("rs-num",val,v=>{try{localStorage.setItem(key,String(v))}catch(e){}cb&&cb(v)});l.append(sp,b,el("span",null,"বার"));return l};
 w.append(mk("প্রতিটি আয়াত","rsRep",repAll(),()=>{for(let n=REPBX.length;n--;){const x=REPBX[n];if(!x.i.isConnected)REPBX.splice(n,1);else if(!REP.has(x.k))x.i.value=String(repAll())}}),mk("পুরো সেট","rsSet",setAll()));return w}
const repOf=(s,a)=>REP.get(s+":"+a)||repAll();
const cutMode=()=>"full"; // সব ডাউনলোড সবসময় পুরো আয়াত
// শব্দের সীমা অনুমান: অডিওর শক্তি-রেখার (energy) গর্তগুলো থেকে ডিপি দিয়ে বাছাই, শব্দের অক্ষর-সংখ্যার অনুপাতে সময় মিলিয়ে — তাই যেকোনো ক্বারীর অডিওতে চলে, বাইরের সার্ভিস লাগে না; ফল আনুমানিক
function wordBounds(x,sr,W){
 const F=Math.round(sr*0.01),nF=Math.floor(x.length/F),N=W.length;if(N<1||nF<N*3)return null;
 const env=new Float32Array(nF);for(let i=0;i<nF;i++){let s=0;for(let j=i*F;j<(i+1)*F;j++)s+=x[j]*x[j];env[i]=Math.sqrt(s/F)}
 const sm=new Float32Array(nF);for(let i=0;i<nF;i++){let a=0,c=0;for(let j=Math.max(0,i-1);j<=Math.min(nF-1,i+1);j++){a+=env[j];c++}sm[i]=a/c}
 let mx=0;for(let i=0;i<nF;i++)if(sm[i]>mx)mx=sm[i];if(mx<=0)return null;
 const th=mx*0.06;let s0=0,s1=nF-1;while(s0<nF&&sm[s0]<th)s0++;while(s1>s0&&sm[s1]<th)s1--;s1++;if(s1-s0<N*3)return null;
 if(N===1)return[s0*F,s1*F];
 const C=[];for(let i=s0+2;i<s1-2;i++){const v=sm[i];if(v<=sm[i-1]&&v<=sm[i+1]&&v<=sm[i-2]&&v<=sm[i+2])C.push(i)}
 if(C.length<N-1)return null;
 const tot=W.reduce((a,b)=>a+b,0),E=(s1-s0)/tot,P=[s0].concat(C,[s1]),M=P.length,last=M-1;
 const pen=P.map((p,i)=>i===0||i===last?0:0.5*sm[p]/mx);
 const cost=(k,a,b)=>{const d=b-a;if(d<=1)return 1e3;const l=Math.log(d/(E*W[k-1]));return l*l};
 const INF=1e18;let prev=new Float64Array(M).fill(INF);prev[0]=0;const par=[];
 for(let k=1;k<N;k++){const cur=new Float64Array(M).fill(INF),pr=new Int32Array(M).fill(-1);
  for(let j=1;j<last;j++){let best=INF,bi=-1;for(let i=(k===1?0:1);i<j;i++){if(prev[i]>=INF)continue;if(k===1&&i!==0)continue;const v=prev[i]+cost(k,P[i],P[j]);if(v<best){best=v;bi=i}}if(bi>=0){cur[j]=best+pen[j];pr[j]=bi}}
  par.push(pr);prev=cur}
 let best=INF,bj=-1;for(let i=1;i<last;i++){if(prev[i]>=INF)continue;const v=prev[i]+cost(N,P[i],P[last]);if(v<best){best=v;bj=i}}
 if(bj<0)return null;
 const nodes=new Array(N+1);nodes[N]=last;nodes[N-1]=bj;for(let k=N-1;k>=2;k--)nodes[k-1]=par[k-1][nodes[k]];nodes[0]=0;
 return nodes.map(n=>P[n]*F)}
// ওয়াক্ফ চিহ্নের অবস্থান (quran-waqf.json: "সূরা:আয়াত" → "শব্দনম্বর+চিহ্ন,…"); কেবল থামার চিহ্ন (ۘ ۗ ۚ ۜ ۙ) অংশের সীমা; ۖ (মিলিয়ে পড়া) ও ۛ (দুইয়ের একটিতে থামা) সীমা ধরা হয় না
// অর্থ অনুযায়ী কাটার তালিকা (quran-meaning-cuts.json): রোগ নির্ণয় (dg) ও চিকিৎসা (tr) আলাদা সীমা
let MC=null;const meanLoad=async()=>{if(MC)return MC;try{MC=await rsFetch(BASE+"quran-meaning-cuts.json?v="+DV+"m29")}catch(e){MC={}}return MC};
let WQ=null;const wqLoad=async()=>{if(WQ)return WQ;try{WQ=await rsFetch(BASE+"quran-waqf.json?v="+DV)}catch(e){WQ={}}return WQ};
// আয়াতের শব্দ-নম্বর → ওয়াক্ফ চিহ্ন (শব্দের গায়ে লাগিয়ে দেখানো হয়)
const wqMarks=(s,a)=>{const v=WQ&&WQ[s+":"+a],m={};if(v)v.split(",").forEach(x=>{const r=/^(\d+)(.+)$/.exec(x);if(r)m[+r[1]]=r[2]});return m};
const WQL={"ۖ":"صلى","ۗ":"قلى","ۘ":"م","ۙ":"لا","ۚ":"ج","ۛ":"∴","ۜ":"س"};
// চিহ্ন শব্দের গায়ে না লাগিয়ে মুদ্রিত কুরআনের মতো শব্দের মাঝে আলাদা ছোট অক্ষর (ج, قلى, صلى, م, ∴…) হিসেবে বসে
const arFill=(box,s,a,t,hl,pr)=>{const m=wqMarks(s,a);let seg=null;t.split(" ").forEach((x,i)=>{const inP=!!(pr&&i+1>=pr[0]&&i+1<=pr[1]);if(i)(inP&&seg?seg:box).appendChild(document.createTextNode(" "));if(inP&&!seg){seg=el("span","rs-gold");box.appendChild(seg)}else if(!inP)seg=null;const h=seg||box;
 if(i===hl-1)h.appendChild(el("mark",null,x));else h.appendChild(document.createTextNode(x));const k=m[i+1];if(k){h.appendChild(document.createTextNode(" "));h.appendChild(el("span","rs-wq",[...k].map(c=>WQL[c]||"").filter(Boolean).join(" ")))}})};
/* সংশ্লিষ্ট অংশ (আরবি শব্দ-সীমা, ১-ভিত্তিক): অডিও কাটার নিয়মেরই হুবহু একই — ওয়াক্ফ-চিহ্নের মধ্যবর্তী বাক্যাংশ; অর্থ-অনুযায়ী কাটার তালিকায় (quran-meaning-cuts.json, tr) থাকলে সেটাই */
const AR_DIA=/[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06ED\u0640]/g,arNz=x=>x.replace(AR_DIA,"").replace(/[ٱأإآ]/g,"ا").replace(/[ىی]/g,"ي");
/* বাক্য শুরু করে এমন শব্দ (ফামা, ইয, লাকাদ, ছুম্মা, কুল, কালূ…): মিলে যাওয়া শব্দের বাক্যাংশ এখান থেকে শুরু/এখানে শেষ ধরা হয় */
const AR_ST=new Set("فما فلما فاذا فان فمن فهل فكيف فقد ولقد لقد ولما لما واذ اذ واذا اذا حتي ثم بل لكن ولكن انما وانما كيف هل ام الم افلم افلا اولم انه انهم انا اننا وانه وانا قل قال وقال فقال قالوا وقالوا فقالوا يا لو ولو لولا ومن فلا".split(" "));
const arPortion=(s,a,w,N,t)=>{if(!w||!N)return null;const al=wqAll(s,a),st=[];(t?t.split(" "):[]).forEach((x,i)=>{if(AR_ST.has(arNz(x)))st.push(i+1)});
 let lo=1,hi=N;for(const k of al)if(k<w)lo=Math.max(lo,k+1);for(const k of st)if(k<=w)lo=Math.max(lo,k);
 for(const k of al)if(k>=w)hi=Math.min(hi,k);for(const k of st)if(k>w)hi=Math.min(hi,k-1);
 if(hi-lo+1<4){const c=[N,...al.filter(k=>k>hi),...st.filter(k=>k-1>hi).map(k=>k-1)];hi=Math.min(Math.min(...c),lo+9)}
 if(hi-lo+1>14){lo=Math.max(lo,w-6);hi=Math.min(hi,w+5)}
 const ce=MC&&Array.isArray(MC[s+":"+a])?MC[s+":"+a].find(c=>c.w&&c.w.includes(w)&&Array.isArray(c.tr)):null;if(ce){lo=Math.max(1,ce.tr[0]);hi=Math.min(N,ce.tr[1])}
 return[Math.min(lo,w),Math.max(hi,w)]};
const wqAll=(s,a)=>{const v=WQ&&WQ[s+":"+a];return v?v.split(",").map(x=>{const m=/^(\d+)/.exec(x);return m?+m[1]:0}).filter(Boolean):[]};
const wqStops=(s,a)=>{const v=WQ&&WQ[s+":"+a];if(!v)return[];return v.split(",").map(x=>{const m=/^(\d+)(.+)$/.exec(x);return m&&/[ۘۗۚۜۙ]/.test(m[2])?+m[1]:0}).filter(Boolean)};
async function verseSegs(s,a,x,sr,ws,pad,mm){const t=((await chunk("a",s))||[])[a-1];if(!t)return null;const words=String(t).split(" "),N=words.length;
 const W=words.map(w=>Math.max(1,nz(w,true).length)),b=wordBounds(x,sr,W);if(!b)return null;
 const stops=pad<0?wqStops(s,a):[];
 const iv=[];[...ws].filter(w=>w>=1&&w<=N).sort((p,q)=>p-q).forEach(w=>{let lo=Math.max(1,w-pad),hi=Math.min(N,w+pad);if(pad<0){lo=1;for(const k of stops)if(k<w)lo=k+1;hi=N;for(const k of stops)if(k>=w){hi=k;break}const ce=mm&&MC&&Array.isArray(MC[s+":"+a])?MC[s+":"+a].find(c=>c.w&&c.w.includes(w)&&Array.isArray(c[mm])):null;if(ce){lo=Math.max(1,ce[mm][0]);hi=Math.min(N,ce[mm][1])}}const l=iv[iv.length-1];if(l&&lo<=l[1]+1)l[1]=Math.max(l[1],hi);else iv.push([lo,hi])});
 if(!iv.length||(iv.length===1&&iv[0][0]===1&&iv[0][1]===N))return null;const mg=Math.round(sr*0.04);
 return iv.map(r=>[Math.max(0,b[r[0]-1]-mg),Math.min(x.length,b[r[1]]+mg)])}
function i16(ch,a,b,fd){const n=Math.max(0,b-a),o=new Int16Array(n);for(let k=0;k<n;k++){let v=Math.max(-1,Math.min(1,ch[a+k]));if(fd){if(k<fd)v*=k/fd;else if(n-k<fd)v*=(n-k)/fd}o[k]=v<0?v*32768:v*32767}return o}
// নির্দিষ্ট শব্দ-সীমা [শুরু, শেষ] ধরে আয়াতের অডিও কাটা (রোগ নির্ণয়ের তালিকার জন্য)
async function rangeSegs(s,a,x,sr,rg){const t=((await chunk("a",s))||[])[a-1];if(!t)return null;const words=String(t).split(" "),N=words.length;
 const W=words.map(w=>Math.max(1,nz(w,true).length)),b=wordBounds(x,sr,W);if(!b)return null;const lo=Math.max(1,rg[0]),hi=Math.min(N,rg[1]);if(hi<lo||(lo===1&&hi===N))return null;const mg=Math.round(sr*0.04);
 return[[Math.max(0,b[lo-1]-mg),Math.min(x.length,b[hi]+mg)]]}
// পুরো আয়াত অক্ষত রেখে শুধু শুরু-শেষের ফাঁকা নীরবতা ছাঁটা + ভলিউম সমান + ছোট ফেড: ফলে আয়াত জোড়ার জায়গা (এমনকি ভিন্ন সূরার আয়াত) কানে ধরা পড়ে না
/* গতি: পিচ না বদলে সময় ছোট করা (WSOLA); rate>1 মানে দ্রুত। ডিফল্ট ১.০০ (সাধারণ গতি) */
const spdClamp=v=>{v=parseFloat(v);return v>=0.8&&v<=1.6?Math.round(v*100)/100:1};
const spdOf=()=>{try{const v=localStorage.getItem("rsSpd2");return v==null?1:spdClamp(v)}catch(e){}return 1};
function tsm(x,sr,rate){if(!(rate>1.005||rate<0.995))return x;const n=x.length,N=2*Math.round(sr*0.015),H=N/2,Ha=H*rate,D=Math.round(sr*0.008),L=Math.ceil(n/rate)+N,y=new Float32Array(L),nw=new Float32Array(L),w=new Float32Array(N);
 if(n<N*3)return x;for(let i=0;i<N;i++)w[i]=0.5-0.5*Math.cos(2*Math.PI*i/N);let prev=0,end=0;
 for(let k=0;;k++){const o=k*H;if(o+N>L)break;let s=Math.round(k*Ha);
  if(k>0){const t=prev+H;let best=s,bc=-1e30;if(t+H<=n)for(let d=-D;d<=D;d+=4){const c=s+d;if(c<0||c+N>n)continue;let r=0;for(let i=0;i<H;i+=8)r+=x[c+i]*x[t+i];if(r>bc){bc=r;best=c}}s=best}
  if(s+N>n)break;for(let i=0;i<N;i++){y[o+i]+=x[s+i]*w[i];nw[o+i]+=w[i]}prev=s;end=o+N}
 for(let i=0;i<end;i++)if(nw[i]>1e-3)y[i]/=nw[i];return y.subarray(0,end)}
function smoothAyah(ch,sr){const n=ch.length;let pk=0;for(let i=0;i<n;i++){const v=Math.abs(ch[i]);if(v>pk)pk=v}
 if(pk<=0.0005)return new Int16Array(Math.round(sr*0.05));
 const th=pk*0.02;let a=0,b=n-1;while(a<n&&Math.abs(ch[a])<th)a++;while(b>a&&Math.abs(ch[b])<th)b--;
 a=Math.max(0,a-Math.round(sr*0.03));b=Math.min(n,b+1+Math.round(sr*0.06));const m=b-a;if(m<=0)return new Int16Array(0);
 let e=0;for(let i=a;i<b;i++)e+=ch[i]*ch[i];const rms=Math.sqrt(e/m)||0.1;let g=Math.max(0.6,Math.min(1.8,0.1/rms));g=Math.min(g,0.97/pk);
 const fi=Math.min(Math.round(sr*0.02),m>>1),fo=Math.min(Math.round(sr*0.04),m>>1),o=new Int16Array(m);
 for(let k=0;k<m;k++){let v=ch[a+k]*g;if(k<fi)v*=k/fi;else if(m-k<fo)v*=(m-k)/fo;v=Math.max(-1,Math.min(1,v));o[k]=v<0?v*32768:v*32767}return o}
const edKeys=()=>{const S=new Set();try{const o=(JSON.parse(localStorage.getItem("drEd")||"{}")||{}).cells||{};for(const ck in o)for(const id in o[ck]){const ty=id[0];if(ty!=="b"&&ty!=="m")continue;const v=o[ck][id];if(Array.isArray(v)&&v.length===2)S.add(id.slice(2).split(":").slice(0,2).join(":")+":"+v[0]+"-"+v[1])}}catch(e){}return S};
let CUTP=null;const loadCuts=()=>CUTP||(CUTP=rsFetch(BASE+"audio-cuts.json?v=12").then(j=>{const c=j.cuts||{};try{const e=(JSON.parse(localStorage.getItem("drEd")||"{}")||{}).cuts;if(e)Object.assign(c,e)}catch(x){}return c}).catch(e=>{CUTP=null;throw e}));
/* কাটা টুকরো: শুধু ঠিক এই অংশ, সামনে-পিছনে ৬ মি.সে. মসৃণ ফেড (ক্লিক নেই), শূন্য ফাঁক; ভলিউম smoothAyah-এর মতোই সমান করা — তাই পরপর জোড়া লাগলে আলাদা বোঝা যায় না */
function roomTone(ch,sr){const w=Math.round(sr*0.25),h=Math.round(sr*0.05);if(!ch||ch.length<w*2)return null;let best=1e9,bi=0;for(let i=0;i+w<=ch.length;i+=h){let e=0;for(let k=i;k<i+w;k+=4)e+=ch[k]*ch[k];if(e<best){best=e;bi=i}}const t=Float32Array.from(ch.subarray(bi,bi+w));let m=0;for(let k=0;k<t.length;k++)m+=t[k];m/=t.length;for(let k=0;k<t.length;k++)t[k]-=m;return t}
function cutPcm(ch,sr,tone){const n=ch.length;if(!n)return new Int16Array(0);let pk=0,e=0;for(let i=0;i<n;i++){const v=Math.abs(ch[i]);if(v>pk)pk=v;e+=ch[i]*ch[i]}
 if(pk<=0.0005)return new Int16Array(n);const rms=Math.sqrt(e/n)||0.1;let g=Math.max(0.6,Math.min(1.8,0.1/rms));g=Math.min(g,0.97/pk);
 /* জোড়া: আগের অংশ ৪০ মি.সে. ধরে আস্তে শেষ, তারপর ওই রেকর্ডিংয়েরই নিচু পরিবেশ-আওয়াজে ভরা ০.১৬ সে. বিরতি (নিঃশব্দ নয়; ওভারল্যাপ নেই), পরের অংশ ২৫ মি.সে. ধরে আস্তে শুরু */
 const fo=Math.min(Math.round(sr*0.04),n>>1),fi=Math.min(Math.round(sr*0.025),n>>1),G=tone?Math.round(sr*0.16):0,o=new Int16Array(n+G);
 for(let k=0;k<n;k++){let v=ch[k]*g;if(k<fi)v*=0.5-0.5*Math.cos(Math.PI*k/fi);if(n-k<fo)v*=0.5-0.5*Math.cos(Math.PI*(n-k)/fo);v=Math.max(-1,Math.min(1,v));o[k]=v<0?v*32768:v*32767}
 for(let k=0;k<G;k++){const env=Math.pow(Math.sin(Math.PI*(k+0.5)/G),2),q=Math.floor(k/tone.length)%2?tone.length-1-(k%tone.length):k%tone.length;let v=tone[q]*g*0.5*env;v=Math.max(-1,Math.min(1,v));o[n+k]=v<0?v*32768:v*32767}
 return o}
async function mergeAudio(list,out,note,opt){if(!list.length)return;const RP=k=>k[2]||(opt&&opt.rep?opt.rep:repOf(k[0],k[1])),ST=()=>opt&&opt.set?opt.set:setAll();
 // কোনো সীমা নেই: প্রতিটি আয়াত নামিয়েই সাথে সাথে MP3-তে এনকোড হয়, মেমোরিতে শুধু ছোট MP3 টুকরো জমে — তাই হাজারো আয়াতেও একটাই ফাইল
 out.textContent="";let L=null;try{L=await loadLame()}catch(e){console.error(e)}
 if(!L){note("MP3 বানানোর লাইব্রেরি পাওয়া যায়নি (ইন্টারনেট দেখুন), তাই আয়াতগুলো ক্রমানুসারে একটার পর একটা চলছে");playList(ST()>1?Array.from({length:ST()},()=>list).flat():list,out);return}
 let CUTS=null;if(list.some(k=>k[3])){try{CUTS=await loadCuts()}catch(e){console.error(e);CUTS=null}}
 const EDK=edKeys(),cutKey=k=>k[3]?k[0]+":"+k[1]+":"+k[3]+"-"+k[4]:null,anyCut=!!(list.some(k=>{const c=cutKey(k);return c&&((CUTS&&CUTS[c])||EDK.has(c))})||(opt&&opt.forceCut&&list.some(k=>k[3]&&k[0]!=="dua"))||list.some(k=>k[3]&&k[5]&&k[0]!=="dua")); /* কাটা অংশ থাকলে পুরো ফাইল একটাই এনকোডারে ধারাবাহিক — আলাদা MP3 টুকরোর জোড়ায় যে সামান্য ফাঁক থাকে তা এড়াতে */
 const sr=22050,AC=window.AudioContext||window.webkitAudioContext,ctx=new AC({sampleRate:sr}),enc=new L.Mp3Encoder(1,sr,64),mp3=[],B=1152,gap=new Int16Array(Math.round(sr*0.12));AS.loc=AS.net=0;let pool=null,sw=null;try{if(!anyCut)pool=await mkEncPool();else sw=await mkStreamEnc(sr)}catch(e){console.error(e);pool=null;sw=null}const jobs=[],marks=[],oi=[],memo=(opt&&opt.memoMap)||new Map(),MK=x=>x[0]+":"+x[1]+(x[2]?"*"+x[2]:"")+(x[3]?":"+x[3]+"-"+x[4]:"");
 let wl=null;try{wl=await navigator.wakeLock.request("screen")}catch(e){}
 const push=pcm=>{for(let i=0;i<pcm.length;i+=B){const m=enc.encodeBuffer(pcm.subarray(i,i+B));if(m.length)mp3.push(new Uint8Array(m))}};
 const W=6,pf=[],get=i=>pf[i]||(pf[i]=fetchAud(list[i][0],list[i][1]).then(ab=>ab?ctx.decodeAudioData(ab).then(d=>({d,off:!!ab.__off,hq:!!ab.__hq}),()=>({err:1})):null).catch(()=>null));/* সামনের ১৪টি আয়াত একসাথে আনা ও ডিকোড হয় (আগে ৪টি, ডিকোড ক্রমে); এনকোডার ওয়ার্কারগুলো তাই বসে থাকে না */let ok=0,bad=0,cutN=0;
 for(let i=0;i<list.length;i++){for(let j=i;j<Math.min(i+W,list.length);j++)if(!(opt&&opt.memo&&memo.has(MK(list[j]))))get(j);
  if(opt&&opt.memo&&pool&&memo.has(MK(list[i]))){jobs.push(memo.get(MK(list[i])));oi.push(i);ok++;if(i%200===0){note("অডিও জোড়া লাগানো হচ্ছে "+bn2(i+1)+"/"+bn2(list.length)+"…");await new Promise(r=>setTimeout(r))}continue}
  note("অডিও প্রস্তুত ও জোড়া লাগানো হচ্ছে "+bn2(i+1)+"/"+bn2(list.length)+(bad?" (বাদ: "+bn2(bad)+")":"")+"…");
  const dr=await get(i);pf[i]=null;
  if(!dr){bad++;if(!ok&&bad>=5)break;continue}
  try{if(dr.err)throw 0;const d=dr.d;let ch=d.getChannelData(0),cr=null;const full=ch;if(CUTS&&(dr.off||dr.hq)&&list[i][3]){cr=CUTS[cutKey(list[i])]||null;if(cr&&dr.hq)cr=[cr[0]*1.2,cr[1]*1.2]}/* ✂ কাস্টমাইজে বদলানো আরবি মার্ক: কাট-তালিকায় সময় নেই, তাই এই আয়াতের অডিওতেই শব্দ-সীমা মেপে ঠিক মার্ক-করা অংশটুকু কাটা হয় (আনুমানিক; না মাপা গেলে পুরো আয়াত) */if(!cr&&list[i][3]&&(EDK.has(cutKey(list[i]))||(opt&&opt.forceCut)||list[i][5])&&list[i][0]!=="dua"){const rs=await rangeSegs(list[i][0],list[i][1],ch,sr,[list[i][3],list[i][4]]);if(rs&&rs[0]&&rs[0][1]>rs[0][0])cr=[rs[0][0]/sr,rs[0][1]/sr]} /* কাটের সময় ×১.২০ প্যাকের হিসাবে লেখা; ১২৮kbps মূল গতির ফাইলে ×১.২০ */if(cr){const a0=Math.max(0,Math.round(cr[0]*sr)),b0=Math.min(ch.length,Math.round(cr[1]*sr));if(b0-a0>sr*0.1)ch=ch.subarray(a0,b0);else cr=null}const pcm=list[i][0]==="dua"?smoothAyah(ch,sr):cr?cutPcm(tsm(ch,sr,spdOf()),sr,roomTone(full,sr)):smoothAyah(tsm(ch,sr,spdOf()),sr),rp=RP(list[i]);/* "dua" ক্লিপ আগেই ×১.২০ করা (edge-tts), তাই আবার গতি বদলানো হয় না */if(cr)cutN++;
    if(pool){const fl=new Int16Array(pcm.length+gap.length);fl.set(pcm);fl.set(gap,pcm.length);await pool.room();{const jb={p:null,pcm:fl,rp};jb.p=pool.run(fl,sr).then(c=>{if(c)jb.pcm=null;return c});/* এনকোড হলেই কাঁচা PCM ছেড়ে দেওয়া হয়: আগে হাজারো আয়াতের PCM শেষ পর্যন্ত মেমোরিতে জমে ফোনে অ্যাপ সাদা হয়ে বেরিয়ে যেত */jobs.push(jb);if(opt&&opt.memo)memo.set(MK(list[i]),jb)}}else if(sw){await sw.push(pcm,rp,cr?0:gap.length);marks.push(marks.length+1)}else{for(let q=0;q<rp;q++){push(pcm);if(!cr)push(gap)}marks.push(mp3.length)}
    oi.push(i);ok++}catch(e){bad++;if(!ok&&bad>=5)break}
  if(i%10===0)await new Promise(r=>setTimeout(r))}
 try{ctx.close()}catch(x){}try{wl&&wl.release()}catch(x){}
 if(sw){note("MP3 ফাইল শেষ করা হচ্ছে…");try{const r=await sw.end();let p0=0;for(const o of r.offs){mp3.push(r.mp3.subarray(p0,o));p0=o}if(mp3.length&&p0<r.mp3.length){const ls=p0-mp3[mp3.length-1].length;mp3[mp3.length-1]=r.mp3.subarray(ls,r.mp3.length)}}catch(e){console.error(e);ok=0}}
 if(pool){note("MP3 ফাইল শেষ করা হচ্ছে…");for(const j of jobs){let c=await j.p;if(!c)c=encMain(L,j.pcm,sr);else if(opt&&opt.memoMap)j.pcm=null;for(let q=0;q<j.rp;q++)mp3.push(c);marks.push(mp3.length)}pool.close()}
 if(!ok){console.error("merge failed");note("একটা ফাইলে জোড়া লাগানো যায়নি (অডিও সার্ভার ফাইল দিতে দেয়নি), তাই আয়াতগুলো ক্রমানুসারে একটার পর একটা চলছে");out.textContent="";playList(ST()>1?Array.from({length:ST()},()=>list).flat():list,out);return}
 if(!pool&&!sw){const f=enc.flush();if(f.length)mp3.push(new Uint8Array(f))}if(opt&&opt.grp&&marks.length){/* জোড়া-পুনরাবৃত্তি: প্রতি opt.grp টি আয়াতের দল (যেমন বদনজরের ১টি + অঙ্গের ১টি) পরপর opt.grpRep বার */marks[marks.length-1]=mp3.length;const nm=[],g=opt.grp,gr=opt.grpRep||11;for(let s=0;s<marks.length;s+=g){const from=s?marks[s-1]:0,to=marks[Math.min(s+g,marks.length)-1],seg=mp3.slice(from,to);for(let q=0;q<gr;q++)for(const c of seg)nm.push(c)}mp3.length=0;for(const c of nm)mp3.push(c)}
 if(opt&&opt.onmarks){try{const pb=[0];for(const c of mp3)pb.push(pb[pb.length-1]+c.length);opt.onmarks(marks.map((m,k)=>({i:oi[k],t:pb[Math.min(m,mp3.length)]*8/64000})).filter(x=>x.i!=null))}catch(e){console.error(e)}}
 if(opt&&opt.stat){opt.stat.ok=ok;opt.stat.bad=bad}const SR=ST(),parts=[];for(let q=0;q<SR;q++)for(const c of mp3)parts.push(c);const blob=new Blob(parts,{type:"audio/mpeg"}),ext="mp3";
 const url=URL.createObjectURL(blob),au=document.createElement("audio");au.controls=true;au.src=url;au.style.cssText="display:block;width:100%;margin-top:8px";
 const FN=(String((opt&&opt.name)||window.__sq||"").trim().replace(/\s*[,،，、]\s*/g,"-").replace(/[\\\/:*?"<>|\u0000-\u001f]+/g,"-").replace(/\s+/g," ").replace(/^[-_.]+|[-_.]+$/g,"").slice(0,150)||"আয়াতের অডিও")+"."+ext;nameAudio(au,url,FN);const dl=els("a","display:none;pointer-events:none;flex-direction:column;align-items:center;gap:1px;flex:none;margin:0;padding:6px 12px;border-radius:12px;font-size:13px;background:var(--primary);color:#fff;text-decoration:none;font-weight:600;line-height:1.3","");dl.href=url;{const t1=document.createElement("span"),t2=document.createElement("span");t1.textContent="⬇ Download";t2.textContent=(Math.round(blob.size/1048576*10)/10)+" MB";t2.style.cssText="font-size:12px;font-weight:400;opacity:.9";dl.append(t1,t2)}dl.download=FN;dl.setAttribute("aria-hidden","true");dl.tabIndex=-1;dl.onclick=e=>{e.preventDefault();e.stopPropagation()};{const row=els("div","display:flex;align-items:center;gap:8px;margin-top:8px"),sh=document.createElement("button");au.style.cssText="flex:1 1 0;min-width:0;width:100%;margin:0";sh.type="button";sh.title="শেয়ার";sh.setAttribute("aria-label","শেয়ার");sh.style.cssText="flex:none;width:42px;height:42px;border-radius:50%;border:0;background:var(--primary);color:#fff;display:inline-flex;align-items:center;justify-content:center;cursor:pointer;padding:0";
  sh.innerHTML='<svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M18 16.1c-.76 0-1.44.3-1.96.77L8.91 12.7c.05-.23.09-.46.09-.7s-.04-.47-.09-.7l7.05-4.11c.54.5 1.25.81 2.04.81 1.66 0 3-1.34 3-3s-1.34-3-3-3-3 1.34-3 3c0 .24.04.47.09.7L8.04 9.81C7.5 9.31 6.79 9 6 9c-1.66 0-3 1.34-3 3s1.34 3 3 3c.79 0 1.5-.31 2.04-.81l7.12 4.16c-.05.21-.08.43-.08.65 0 1.61 1.31 2.92 2.92 2.92 1.61 0 2.92-1.31 2.92-2.92s-1.31-2.92-2.92-2.92z"/></svg>';
  sh.onclick=()=>shareBlob(blob,FN);const xb=document.createElement("button");xb.type="button";xb.title="প্লেয়ার সরান";xb.setAttribute("aria-label","প্লেয়ার সরান");xb.textContent="✕";xb.style.cssText="flex:none;width:42px;height:42px;border-radius:50%;border:1px solid var(--border-light,#ccc);background:transparent;color:var(--text-muted,#666);font-size:18px;cursor:pointer;padding:0";xb.onclick=()=>{try{au.pause()}catch(e){}au.removeAttribute("src");try{au.load()}catch(e){}try{URL.revokeObjectURL(url)}catch(e){}row.remove();dl.remove();note("")};row.append(au,sh,xb);out.append(row,dl)};
 note("✅ "+bn2(ok)+"টি আয়াতের অডিও একটি ফাইলে তৈরি হয়েছে"+(SR>1?" · পুরো সেট "+bn2(SR)+" বার":"")+(cutN?" (অংশ কাটা: "+bn2(cutN)+"টি আয়াত)":"")+(bad?" · "+bn2(bad)+"টির অডিও পাওয়া যায়নি, বাদ গেছে":"")+(AS.net?" · "+bn2(AS.net)+"টি আয়াত নেট থেকে এসেছে (ফোনে ফাইল ছিল না)":""));if(!(opt&&opt.noplay))au.play().catch(()=>{})}
// ---------- অ্যাপের ভেতরে ফাইল সেভ (ওয়েবভিউ blob ডাউনলোড করে না, তাই নেটিভ DRDl দিয়ে Downloads ফোল্ডারে) ----------
async function saveBlob(blob,name){
 if(!window.DRDl){const a=document.createElement("a");a.href=URL.createObjectURL(blob);a.download=name;document.body.appendChild(a);a.click();a.remove();return}
 try{const id=String(Date.now()),S=3*512*1024;DRDl.begin(id,name,blob.type||"audio/mpeg");
  for(let o=0;o<blob.size;o+=S){const u8=new Uint8Array(await blob.slice(o,o+S).arrayBuffer());let b="";for(let i=0;i<u8.length;i+=8192)b+=String.fromCharCode.apply(null,u8.subarray(i,i+8192));DRDl.chunk(id,btoa(b))}
  DRDl.end(id)}catch(e){try{DRDl.fail(String(e))}catch(x){}}}
window.__drSaveBlob=saveBlob;
/* অডিওর নাম: ডিফল্ট প্লেয়ারের তিন-ডট "Download" blob-এর url ধরে এখান থেকে নাম নেয়। আগে-থেকে বানানো অনেক ফাইলের মধ্যে যেটা বাজছে/ছোঁয়া হয়েছে, তারই নাম যায় */
const AFN=new Map();
function nameAudio(au,url,name){AFN.set(url,name);const set=()=>{window.__lastFN=name};["play","playing","pointerdown","touchstart","focus"].forEach(ev=>au.addEventListener(ev,set,{passive:true}))}
/* অদৃশ্য ডাউনলোড-লিংক: দেখা যায় না, শুধু ফাইলের নামটা প্লেয়ারের কাছে পৌঁছে দেয় */
function hiddenDl(url,name){const a=document.createElement("a");a.href=url;a.download=name;a.hidden=true;a.style.cssText="display:none;pointer-events:none";a.setAttribute("aria-hidden","true");a.tabIndex=-1;a.onclick=e=>{e.preventDefault();e.stopPropagation()};return a}
window.__drSave=(b,u)=>saveBlob(b,(u&&AFN.get(u))||window.__lastFN||"quran-audio.mp3");
// ---------- শেয়ার: অডিও ফাইলই যায়, কিন্তু WhatsApp-এ "ডকুমেন্ট" হিসেবে (অডিও হিসেবে গেলে ১৬MB সীমা থাকে, ডকুমেন্টে থাকে না) ----------
// অ্যাপে (APK): নেটিভ শেয়ার-শিট; ফাইল শেয়ারের ক্যাশে যায় ও MIME application/x-mp3 হয় — WhatsApp তাই ডকুমেন্ট ধরে (১৬MB সীমা নেই); নাম/.mp3 একই থাকে।
// সাধারণ ব্রাউজারে: Web Share (ব্রাউজার নিজের নিয়মে MIME ঠিক করে)।
async function shareBlob(blob,name){
 const DOC="application/octet-stream"; // শুধু নেটিভকে বলে "শেয়ারের ক্যাশে রাখো"; শেয়ারের আসল MIME নেটিভ ঠিক করে (AudioShareProvider.docMime)
 if(window.DRDl&&DRDl.endShare){
  try{const id="s"+Date.now(),S=3*512*1024;DRDl.begin(id,name,DOC);
   for(let o=0;o<blob.size;o+=S){const u8=new Uint8Array(await blob.slice(o,o+S).arrayBuffer());let b="";for(let i=0;i<u8.length;i+=8192)b+=String.fromCharCode.apply(null,u8.subarray(i,i+8192));DRDl.chunk(id,btoa(b))}
   DRDl.endShare(id,DOC);return}catch(e){try{DRDl.fail(String(e))}catch(x){}return}}
 try{const f=new File([blob],name,{type:blob.type||"audio/mpeg"});if(navigator.canShare&&navigator.canShare({files:[f]})){await navigator.share({files:[f],title:name.replace(/\.[^.]+$/,"")});return}}catch(e){if(e&&e.name==="AbortError")return}
 alert("এই ফোনে শেয়ার চালু করা যায়নি")}
// ---------- আয়াতের অডিও থেকে অংশ কাটা ----------
const CUT=new Map(); // "সূরা:আয়াত" → [শুরু সেকেন্ড, শেষ সেকেন্ড]
/* বাছাই-বারের মার্জের জন্য: প্রতিটি আয়াতের সঙ্গে মার্ক (✂ কাস্টমাইজ বা বিষয়ের নির্দিষ্ট অংশ) যায়, যাতে শুধু মার্ক-করা অংশই কাটা হয় */
const selListM=()=>[...SELV].map(k=>{const[s,a]=k.split(":").map(Number),m=SELM.get(k);let f=0,t=0;if(m){let mk=null;if(m.ctx)mk=xmGet(m.ctx,s,a);if(!mk&&m.h){for(const c of ["ax|"+m.h,"dg|"+m.h,"tr|"+m.h]){mk=xmGet(c,s,a);if(mk&&mk.f)break;mk=null}}if(mk&&mk.f){f=mk.f;t=mk.t}else if(m.f){f=m.f;t=m.t}}return f>0&&t>=f&&!(f===1&&t>=999)?[s,a,0,f,t]:[s,a]}).sort((x,y)=>x[0]-y[0]||x[1]-y[1]);
const selHead=l=>{const hs=[];l.forEach(k=>{const m=SELM.get(k[0]+":"+k[1]),h=(m&&m.h)||"";if(h&&!hs.includes(h))hs.push(h)});return hs};
const selList=()=>[...SELV].map(k=>k.split(":").map(Number)).sort((x,y)=>x[0]-y[0]||x[1]-y[1]);
/* ───── সব পাতার সম্মিলিত "বাছাই" বার: যেকোনো পাতায় আয়াতের নিচের “বাছাই” বক্সে টিক দিলে নিচে ভেসে ওঠে; বাছাই করা আয়াত একসাথে মার্জ অডিও বা PDF ───── */
function selBoxG(s,a,meta){const l=selBox(s,a,meta);l.classList.add("gsel");return l}
window.__drSelBox=selBoxG;
/* ✂ কাস্টমাইজ সর্বত্র (axes.js-এর __drMkBtn/__drMk): জায়গার নাম ctx; মার্ক থাকলে {f,t,bn} */
const GDE=()=>{try{return JSON.parse(localStorage.getItem("drGdEd")||"{}")||{}}catch(e){return{}}};
function gdSave(h,fn){const o=GDE(),r=o[h]=o[h]||{};r.del=r.del||[];r.add=r.add||[];fn(r);try{localStorage.setItem("drGdEd",JSON.stringify(o))}catch(e){alert("ফোনে জমানো যায়নি")}}
function gdList(b){const r=GDE()[b.h]||{},dl=r.del||[],L=[];for(let a=b.f;a<=b.t;a++)L.push(b.s+":"+a);(r.add||[]).forEach(k=>{if(!L.includes(k))L.push(k)});return L.filter(k=>!dl.includes(k)).map(k=>k.split(":").map(Number))}
function xmBtn(ctx,s,a,d){return window.__drMkBtn?window.__drMkBtn(ctx,s,a,d||{}):document.createDocumentFragment()}
function xmGet(ctx,s,a){try{return window.__drMk?window.__drMk(ctx,s,a):null}catch(e){return null}}
/* ✂ অডিওতে কাস্টমাইজ মার্ক: [s,a] তালিকাকে [s,a,rp,f,t]-তে বদলায় (ctx = জায়গার নাম, বা তালিকা, বা কী→ctx ফাংশন); মার্ক না থাকলে বা আগেই কাট-সীমা থাকলে যেমন ছিল তেমন। mergeAudio-তে {forceCut:true} দিলে ঠিক ওই অংশটুকুই কেটে জোড়া লাগে */
function mkList(list,ctxs){return list.map(k=>{if(k[3])return k;const cl=typeof ctxs==="function"?ctxs(k):ctxs,cs=Array.isArray(cl)?cl:[cl];for(const c of cs){if(!c)continue;const m=xmGet(c,k[0],k[1]);if(m&&m.f>0&&m.t>=m.f&&!(m.f===1&&m.t>=999))return[k[0],k[1],k[2]||0,m.f,m.t,1]}return k})}
/* কাস্টমাইজ-ছাপ: ফোনের যেকোনো কাস্টমাইজ (মার্ক, বাদ, যোগ) বদলালে ছাপ বদলায়; জমানো/মনে-রাখা অডিওর কী-তে যোগ হয়, ফলে বদলের পর পুরনো অডিও না এসে নতুন তৈরি হয় */
const mkSig=()=>{try{const x=(localStorage.getItem("drEd")||"")+"|"+(localStorage.getItem("drDgEd")||"")+"|"+(localStorage.getItem("drGdEd")||"");return x.length>6?tHash(x):""}catch(e){return""}};window.__drEdSig=mkSig;
/* অর্থের মার্ক (বাংলা শব্দ-নম্বর ১ থেকে) সোনালি করে আঁকা */
function xmBnPaint(box,text,r){const ws=String(text||"").split(" ");paintBn(box,ws,[]);setBnPort(box,[r[0]-1,Math.min(r[1],ws.length)-1])}
(()=>{let bar=null,out,note,cnt,lst,sig="";
 const build=()=>{bar=els("div","position:fixed;left:8px;right:8px;bottom:calc(8px + env(safe-area-inset-bottom,0px));z-index:60;background:var(--card-bg,#fff);border:1px solid var(--border-light,#ccc);border-radius:14px;box-shadow:0 4px 18px rgba(0,0,0,.28);padding:8px 10px;max-height:55vh;overflow:auto");
  bar.hidden=true;cnt=els("div","font-weight:700;color:var(--primary);margin-bottom:6px");
  const row=els("div","display:flex;flex-wrap:wrap;gap:6px;align-items:center");out=el("div");note=els("div","font-size:12px;color:var(--text-muted);margin-top:6px");lst=els("div","font-size:12.5px;margin-top:6px;line-height:1.7");
  const clr=()=>{out.querySelectorAll("audio").forEach(x=>{try{x.pause()}catch(e){}});out.textContent="";note.textContent=""};
  const ba=mkBtn("🔊 মার্জ অডিও",()=>{const l=selListM();if(!l.length)return;clr();const hs=selHead(l);window.__sq=hs.length?hs.join("-"):"বাছাই করা আয়াত";mergeAudio(l,out,t=>note.textContent=t,{forceCut:true})});ba.className="rs-wb rs-act pri";
  const bp=mkBtn("📄 PDF",async()=>{const l=selList();if(!l.length)return;if(l.length>300&&!confirm("আয়াত অনেক ("+bn2(l.length)+"টি) — PDF বানাতে সময় লাগবে। চালিয়ে যাবেন?"))return;bp.disabled=true;const ttl="বাছাই করা আয়াত";try{await window.__drDockSave("pdf",ttl,async nt=>{const r=await ayatPdfBuild(l,ttl,nt);return{blob:r.pdf,name:r.nm,imgs:r.imgs}})}catch(e){console.error(e)}bp.disabled=false});bp.className="rs-wb rs-act";
  const bx=mkBtn("✕ বাছাই মুছুন",()=>{SELV.clear();document.querySelectorAll(".gsel input[type=checkbox]").forEach(c=>{c.checked=false});clr();selChange()});bx.className="rs-wb rs-act";
  row.append(ba,bp,bx);bar.append(cnt,lst,row,note,out);document.body.appendChild(bar)};
 const upd=()=>{const on=SELV.size>0&&!!document.querySelector(".gsel");if(on&&!bar)build();if(!bar)return;bar.hidden=!on;if(on){cnt.textContent="বাছাই করা "+bn2(SELV.size)+"টি আয়াত";const l=selListM(),sg=l.map(k=>k.join(",")+"|"+((SELM.get(k[0]+":"+k[1])||{}).h||"")).join(";");if(sg!==sig){sig=sg;lst.textContent="";l.forEach((k,i)=>{const m=SELM.get(k[0]+":"+k[1]),d=document.createElement("div");d.textContent=bn2(i+1)+". "+((m&&m.h)||("সূরা "+SN[k[0]-1]+" "+bn2(k[0])+":"+bn2(k[1])));lst.append(d)})}}document.body.style.paddingBottom=on?"130px":""};
 selUp.push(upd);setInterval(upd,700)})();
const mkBtn=(t,f)=>{const b=el("button","rs-wb",t);b.type="button";b.onclick=f;return b};
let CURT=null,SHOWT=null;
function cutEditor(list,host,res,note,topic){
 host.textContent="";res.textContent="";
 if(list.length>40){alert("অংশ কাটার জন্য একবারে সর্বোচ্চ "+bn2(40)+"টি আয়াত বাছুন");return}
 const fmt=x=>bn2((Math.round(x*10)/10).toFixed(1))+" সে.";
 host.append(els("div","font-size:12.5px;color:var(--primary);margin:6px 0","✂ প্রতিটি আয়াতের যতটুকু দরকার ততটুকু বেছে নিন: অডিও চালিয়ে যেখানে শুরু করতে চান সেখানে ‘শুরু এখানে’, যেখানে শেষ করতে চান সেখানে ‘শেষ এখানে’ চাপুন (বা স্লাইডার টানুন)। কিছু না বদলালে পুরো আয়াত যাবে।"));
 const sum=els("div","font-size:12.5px;margin:6px 0"),S={};
 const upd=()=>{let t=0,c=0;list.forEach(([a,b])=>{const x=S[a+":"+b];if(x&&x.d){t+=x.e-x.s;if(x.s>0.05||x.e<x.d-0.05)c++}});sum.textContent="কাটা হয়েছে "+bn2(c)+"টি আয়াতে · বেছে নেওয়া অংশ মোট প্রায় "+bn2(Math.round(t))+" সেকেন্ড (আয়াতের মাঝে ০.৫ সেকেন্ড করে বিরতি যোগ হবে)"};
 list.forEach(([s,a])=>{
  const k=s+":"+a,x=S[k]={d:0,s:0,e:0},row=els("div","border:1px solid var(--border-light);border-radius:10px;padding:8px;margin:6px 0"),head=els("div","font-weight:700;font-size:13px","সূরা "+SN[s-1]+" — "+bn2(s)+":"+bn2(a)),au=document.createElement("audio");
  au.controls=true;au.preload="metadata";au.setAttribute("controlsList","nodownload");au.style.cssText="display:block;width:100%;margin:6px 0";
  const urls=audUrls(s,a);let ui=0;au.src=urls[0];au.onerror=()=>{if(++ui<urls.length)au.src=urls[ui];else head.textContent+=" — অডিও পাওয়া যায়নি"};
  const r1=document.createElement("input"),r2=document.createElement("input"),l1=els("div","font-size:12.5px"),l2=els("div","font-size:12.5px");
  [r1,r2].forEach(r=>{r.type="range";r.min="0";r.max="1";r.step="0.05";r.value="0";r.style.cssText="width:100%;margin:2px 0 6px"});
  const set=(sv,ev)=>{if(!x.d)return;let A=Math.max(0,Math.min(+sv||0,x.d)),B=Math.max(0,Math.min(+ev||0,x.d));if(B-A<0.1){if(A+0.1<=x.d)B=A+0.1;else A=Math.max(0,B-0.1)}
   x.s=A;x.e=B;r1.value=A;r2.value=B;l1.textContent="শুরু: "+fmt(A);l2.textContent="শেষ: "+fmt(B)+" (পুরো অডিও "+fmt(x.d)+")";
   if(A>0.05||B<x.d-0.05)CUT.set(k,[A,B]);else CUT.delete(k);upd()};
  au.addEventListener("loadedmetadata",()=>{if(!isFinite(au.duration)||!au.duration)return;x.d=au.duration;r1.max=r2.max=String(x.d);const c=CUT.get(k);set(c?c[0]:0,c?c[1]:x.d)});
  r1.oninput=()=>set(r1.value,x.e);r2.oninput=()=>set(x.s,r2.value);
  const bs=mkBtn("শুরু এখানে",()=>set(au.currentTime,x.e)),be=mkBtn("শেষ এখানে",()=>set(x.s,au.currentTime)),
   bp=mkBtn("▶ নির্বাচিত অংশ শুনুন",()=>{if(!x.d)return;au.currentTime=x.s;au.play().catch(()=>{});const stop=()=>{if(au.currentTime>=x.e-0.02){au.pause();au.removeEventListener("timeupdate",stop)}};au.addEventListener("timeupdate",stop)}),
   br=mkBtn("↺ পুরোটা",()=>set(0,x.d)),bt=els("div","display:flex;flex-wrap:wrap;gap:6px;margin-top:4px");bt.append(bs,be,bp,br);
  row.append(head,au,l1,r1,l2,r2,bt);host.appendChild(row)});
 const go=mkBtn("🔊 বেছে নেওয়া অংশগুলো মার্জ ও ডাউনলোড",async()=>{if(topic){topic.cuts={};CUT.forEach((v,k)=>{if(topic.refs.includes(k))topic.cuts[k]=v});TS.save()}await mergeAudio(list,res,note)});
 go.style.margin="6px 0";host.append(sum,go)}

// ---------- নিজের বিষয়-তালিকা (সংরক্ষণ: নিজের ইউজার-ডকুমেন্টে + এই ডিভাইসে) ----------
const TS={list:[],ok:false,
 local(){try{return JSON.parse(localStorage.getItem("rsTopics")||"null")}catch(e){return null}},
 async cloud(){return null},
 clean(d){return(d&&Array.isArray(d.topics)?d.topics:[]).filter(t=>t&&typeof t.name==="string"&&Array.isArray(t.refs)).map(t=>({id:String(t.id||("t"+Math.random().toString(36).slice(2,8))),name:t.name.slice(0,60),refs:t.refs.filter(r=>/^\d{1,3}:\d{1,3}$/.test(r)),cuts:t.cuts&&typeof t.cuts==="object"?t.cuts:{}}))},
 async load(force){if(this.ok&&!force)return this.list;let d=null;try{const c=await this.cloud();if(c){const v=await c.get();if(v)d=JSON.parse(v)}}catch(e){console.error(e)}
  if(!d)d=this.local();this.list=this.clean(d);this.ok=true;return this.list},
 async save(){const v=JSON.stringify({v:1,topics:this.list});try{localStorage.setItem("rsTopics",v)}catch(e){}let ok=false;try{const c=await this.cloud();if(c){await c.set(v);ok=true}}catch(e){console.error(e)}return ok},
 addRefs(name,keys){name=name.trim().slice(0,60);let t=this.list.find(x=>x.name===name);const isNew=!t;if(!t){t={id:"t"+Date.now().toString(36)+Math.random().toString(36).slice(2,5),name,refs:[],cuts:{}};this.list.push(t)}
  const have=new Set(t.refs);let added=0;keys.forEach(k=>{if(!have.has(k)){have.add(k);added++}});
  t.refs=[...have].map(k=>k.split(":").map(Number)).sort((x,y)=>x[0]-y[0]||x[1]-y[1]).map(x=>x[0]+":"+x[1]);return{t,added,isNew}}};
async function topicAddPanel(host){
 if(host.firstChild){host.textContent="";return}
 if(!SELV.size)return alert("আগে আয়াতের নিচের “বাছাই” বক্সে টিক দিন");
 await TS.load();
 const w=els("div","border:1px solid var(--border-light);border-radius:10px;padding:8px;margin:6px 0"),inp=document.createElement("input"),dl=document.createElement("datalist"),msg=els("div","font-size:12.5px;margin-top:6px");
 dl.id="rsTl"+Date.now();TS.list.forEach(t=>{const o=document.createElement("option");o.value=t.name;dl.appendChild(o)});
 inp.setAttribute("list",dl.id);inp.placeholder="বিষয়ের নাম (নতুন লিখুন বা তালিকা থেকে বাছুন)";inp.maxLength=60;inp.style.cssText="width:100%;box-sizing:border-box;padding:8px;border:1px solid var(--border-light);border-radius:8px;background:var(--card-bg);color:inherit;font:inherit;margin-bottom:6px";
 const go=mkBtn("➕ যোগ করুন",async()=>{const name=inp.value.trim();if(!name){msg.textContent="বিষয়ের নাম লিখুন";return}
  const r=TS.addRefs(name,selList().map(x=>x[0]+":"+x[1]));go.disabled=true;msg.textContent="সংরক্ষণ হচ্ছে…";const cloud=await TS.save();go.disabled=false;
  msg.textContent=(r.isNew?"নতুন বিষয় “"+name+"” তৈরি হয়েছে। ":"")+bn2(r.added)+"টি আয়াত “"+name+"” বিষয়ে যোগ হয়েছে (মোট "+bn2(r.t.refs.length)+"টি)"+" (এই ফোনেই সংরক্ষিত)"});
 w.append(inp,dl,go,msg);host.appendChild(w);inp.focus()}
function topicTools(t){const d=els("div","display:flex;flex-wrap:wrap;gap:6px;margin-top:6px");
 d.append(
  mkBtn("🗑 বাছাই করা আয়াত বিষয় থেকে বাদ দিন",async()=>{const l=[...SELV].filter(k=>t.refs.includes(k));if(!l.length)return alert("আগে যে আয়াত বাদ দেবেন তার নিচের “বাছাই” বক্সে টিক দিন");
   t.refs=t.refs.filter(k=>!l.includes(k));l.forEach(k=>{SELV.delete(k);delete t.cuts[k];CUT.delete(k)});selChange();await TS.save();openTopic(t)}),
  mkBtn("✏ নাম বদলান",async()=>{const n=prompt("বিষয়ের নতুন নাম",t.name);if(n&&n.trim()){t.name=n.trim().slice(0,60);await TS.save();openTopic(t)}}),
  mkBtn("❌ বিষয়টি মুছুন",async()=>{if(!confirm("“"+t.name+"” বিষয়টি (এর "+bn2(t.refs.length)+"টি আয়াতের তালিকাসহ) মুছে ফেলবেন? আয়াত নিজে মুছবে না, শুধু এই তালিকাটা।"))return;TS.list=TS.list.filter(x=>x!==t);await TS.save();$("rsOut").innerHTML="";$("rsInfo").textContent="";CURT=null;SHOWT&&SHOWT(true)}));return d}
async function openTopic(t){window.__bq="";GEN++;CURT=t;SELV.clear();selChange();const out=$("rsOut"),info=$("rsInfo");out.innerHTML="";info.textContent="";window.__sq=t.fname||t.name;
 CUT.clear();Object.keys(t.cuts||{}).forEach(k=>{const v=t.cuts[k];if(Array.isArray(v)&&v.length===2)CUT.set(k,v)});
 if(!t.refs.length){info.textContent="“"+t.name+"” বিষয়ে এখনো কোনো আয়াত নেই। সার্চ করে আয়াত বাছাই করে ‘বিষয়ে যোগ’ করুন।";info.appendChild(topicTools(t));return}
 SB.set(new Set(t.refs));info.textContent="📚 বিষয়: “"+t.name+"” — "+bn2(t.refs.length)+"টি আয়াত (আপনার সংরক্ষিত তালিকা)";
 allCopy(info,[{refs:t.refs}],t.refs.map(r=>r.split(":").map(Number)));info.appendChild(topicTools(t));verses(out,t.refs.map(r=>r+":0"),"",0)}
function exportTopics(){const b=new Blob([JSON.stringify({v:1,topics:TS.list},null,1)],{type:"application/json"}),a=document.createElement("a");a.href=URL.createObjectURL(b);a.download="research-topics-backup.json";document.body.appendChild(a);a.click();a.remove()}
async function importTopics(file){try{const d=TS.clean(JSON.parse(await file.text()));let n=0;d.forEach(t=>{const r=TS.addRefs(t.name,t.refs);Object.assign(r.t.cuts,t.cuts);n+=r.added});await TS.save();alert(bn2(d.length)+"টি বিষয় ফেরানো হয়েছে ("+bn2(n)+"টি আয়াত যোগ হয়েছে)");SHOWT&&SHOWT(true)}catch(e){alert("ফাইলটি পড়া যায়নি — এটি এই পেজ থেকে নামানো ব্যাকআপ ফাইল তো?")}}
// ---------- আয়াত PDF ডাউনলোড: প্রতিটি পেজ ক্যানভাসে আঁকা হয় (ব্রাউজারের নিজের টেক্সট ইঞ্জিনে, তাই আরবি ও বাংলা হরফ ঠিকঠাক জোড়া লাগে), তারপর ছবিগুলো একটি PDF ফাইলে জোড়া হয় ----------
function jpegPdf(imgs,W,H){
 const enc=new TextEncoder(),parts=[],offs=[],N=imgs.length;let len=0;
 const add=d=>{const u=typeof d==="string"?enc.encode(d):d;parts.push(u);len+=u.length};
 const obj=(n,fn)=>{offs[n]=len;add(n+" 0 obj\n");fn();add("\nendobj\n")};
 const PW=595.28,PH=Math.round(595.28*H/W*100)/100;
 add("%PDF-1.4\n");
 obj(1,()=>add("<< /Type /Catalog /Pages 2 0 R >>"));
 obj(2,()=>add("<< /Type /Pages /Count "+N+" /Kids ["+imgs.map((_,i)=>(3+i*3)+" 0 R").join(" ")+"] >>"));
 imgs.forEach((u8,i)=>{const pg=3+i*3,ct=pg+1,im=pg+2,cs="q "+PW+" 0 0 "+PH+" 0 0 cm /Im0 Do Q";
  obj(pg,()=>add("<< /Type /Page /Parent 2 0 R /MediaBox [0 0 "+PW+" "+PH+"] /Resources << /XObject << /Im0 "+im+" 0 R >> >> /Contents "+ct+" 0 R >>"));
  obj(ct,()=>add("<< /Length "+cs.length+" >>\nstream\n"+cs+"\nendstream"));
  obj(im,()=>{add("<< /Type /XObject /Subtype /Image /Width "+W+" /Height "+H+" /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length "+u8.length+" >>\nstream\n");add(u8);add("\nendstream")})});
 const xr=len,T=3+3*N;let x="xref\n0 "+T+"\n0000000000 65535 f \n";
 for(let i=1;i<T;i++)x+=String(offs[i]).padStart(10,"0")+" 00000 n \n";
 add(x+"trailer\n<< /Size "+T+" /Root 1 0 R >>\nstartxref\n"+xr+"\n%%EOF\n");
 return new Blob(parts,{type:"application/pdf"})}
async function ayatPdfBuild(list,title,say){
 const W=1240,H=1754,M=96,CW=W-2*M,FOOT=70,BOT=H-M-FOOT;
 const AR='"DR Arabic","Noto Naskh Arabic",serif',BNF='"DR Bangla",sans-serif';
 const f=(w,px,fam)=>w+" "+px+"px "+fam;
 say("⏳ আয়াত লোড হচ্ছে…");
 try{await Promise.all([document.fonts.load(f(400,38,AR),"بِسْمِ"),document.fonts.load(f(700,38,AR),"بِسْمِ"),document.fonts.load(f(400,26,BNF),"আয়াত"),document.fonts.load(f(700,26,BNF),"আয়াত")])}catch(e){}
 await Promise.all([...new Set(list.map(x=>x[0]))].map(z=>Promise.all([chunk("a",z),chunk(TR,z)])));
 const mc=document.createElement("canvas").getContext("2d");
 const wrap=(text,font,maxW,rtl)=>{mc.font=font;mc.direction=rtl?"rtl":"ltr";const ws=String(text||"").split(/\s+/).filter(Boolean),out=[];let cur="";
  for(const w of ws){const t=cur?cur+" "+w:w;if(cur&&mc.measureText(t).width>maxW){out.push(cur);cur=w}else cur=t}
  if(cur)out.push(cur);return out};
 const pages=[[]];let y=M;
 const put=(o,h)=>{if(y+h>BOT){pages.push([]);y=M}o.y=y;pages[pages.length-1].push(o);y+=h};
 // শিরোনাম (প্রথম পেজ)
 let dt="";try{dt=new Date().toLocaleDateString("bn-BD",{year:"numeric",month:"long",day:"numeric"})}catch(e){}
 put({t:"Daily Ruqyah",font:f(700,40,BNF),c:"#0a5240",x:M,al:"left",dir:"ltr"},60);
 wrap(title,f(700,34,BNF),CW,false).forEach(l=>put({t:l,font:f(700,34,BNF),c:"#111",x:M,al:"left",dir:"ltr"},50));
 put({t:"মোট "+bn2(list.length)+"টি আয়াত"+(dt?" · "+dt:""),font:f(400,22,BNF),c:"#666",x:M,al:"left",dir:"ltr"},40);
 put({line:1,c:"#0a5240",w:3},30);
 for(let i=0;i<list.length;i++){
  const L=list[i],s=L[0],a=L[1];let A=((await chunk("a",s))||[])[a-1],B=((await chunk(TR,s))||[])[a-1];if(A==null)continue;/* ছাঁটা অংশ: L[3..4] = আরবি শব্দ-পাল্লা, L[5..6] = অনুবাদের শব্দ-পাল্লা (১-ভিত্তিক) — অডিওর কাটের সাথে মিল রেখে */const part=!!(L[3]&&L[4]);if(part){A=A.split(" ").slice(L[3]-1,L[4]).join(" ");if(B&&L[5]&&L[6])B=B.split(" ").slice(L[5]-1,L[6]).join(" ")}
  const al=wrap(A,f(400,38,AR),CW,true),bl=wrap(B||"",f(400,26,BNF),CW,false);
  const ref="সূরা "+(typeof SBN!=="undefined"?SBN[s-1]:SN[s-1])+" — "+bn2(s)+":"+bn2(a)+(part?" (অংশ: শব্দ "+bn2(L[3])+"–"+bn2(L[4])+")":""),hh=44+al.length*76+(bl.length?10+bl.length*42:0)+40;
  if(hh<=BOT-M&&y+hh>BOT){pages.push([]);y=M}
  put({t:ref,font:f(700,24,BNF),c:"#0a5240",x:M,al:"left",dir:"ltr"},44);
  al.forEach(l=>put({t:l,font:f(400,38,AR),c:"#111",x:W-M,al:"right",dir:"rtl"},76));
  if(bl.length){y+=10;bl.forEach(l=>put({t:l,font:f(400,26,BNF),c:"#333",x:M,al:"left",dir:"ltr"},42))}
  put({line:1,c:"#d8e2dd",w:1},40);
  if(i%10===9){say("⏳ সাজানো হচ্ছে… "+bn2(i+1)+"/"+bn2(list.length));await new Promise(r=>setTimeout(r))}}
 const N=pages.length,imgs=[];
 for(let p=0;p<N;p++){
  say("⏳ পেজ বানানো হচ্ছে… "+bn2(p+1)+"/"+bn2(N));
  const cv=document.createElement("canvas");cv.width=W;cv.height=H;const g=cv.getContext("2d");
  g.fillStyle="#fff";g.fillRect(0,0,W,H);g.textBaseline="alphabetic";
  for(const o of pages[p]){
   if(o.line){g.fillStyle=o.c;g.fillRect(M,o.y+o.w,CW,o.w);continue}
   g.font=o.font;g.fillStyle=o.c;g.direction=o.dir;g.textAlign=o.al;
   const fs=parseInt(o.font.match(/(\d+)px/)[1]);g.fillText(o.t,o.x,o.y+Math.round(fs*(o.dir==="rtl"?1.25:1.05)))}
  g.direction="ltr";g.fillStyle="#d8e2dd";g.fillRect(M,H-M-FOOT+18,CW,1);
  g.font=f(400,20,BNF);g.fillStyle="#777";g.textAlign="left";g.fillText("Daily Ruqyah",M,H-M-FOOT+52);
  g.textAlign="right";g.fillText("পৃষ্ঠা "+bn2(p+1)+" / "+bn2(N),W-M,H-M-FOOT+52);
  const bl=await new Promise(r=>cv.toBlob(r,"image/jpeg",0.85));
  imgs.push(new Uint8Array(await bl.arrayBuffer()));cv.width=cv.height=0;
  await new Promise(r=>setTimeout(r))}
 say("⏳ PDF ফাইল জোড়া হচ্ছে…");
 const pdf=jpegPdf(imgs,W,H),nm=("আয়াত "+String(title).replace(/[\\\/:*?"<>|\n\r]+/g," ").trim().slice(0,40)).trim()+".pdf";
 return{pdf,nm,imgs,N}}
/* লেখা-ভিত্তিক PDF (বাধা দূর করার রুকইয়াহ): আমলের লেখা পাতায় যেমন আছে হুবহু তেমন — নির্দেশনা, আরবি আয়াত, অনুবাদ, দোয়া। ব্লক: {k:"g|h|p|ar|tr|m",t} */
const TDOC=new Map();window.__drTextDoc=(c,b)=>{TDOC.set(c,b)};
const tHash=s=>{let h=5381;for(let i=0;i<s.length;i++)h=((h<<5)+h+s.charCodeAt(i))|0;return(h>>>0).toString(36)};
async function textPdfBuild(blocks,title,say){
 const W=1240,H=1754,M=96,CW=W-2*M,FOOT=70,BOT=H-M-FOOT;
 const AR='"DR Arabic","Noto Naskh Arabic",serif',BNF='"DR Bangla",sans-serif';
 const f=(w,px,fam)=>w+" "+px+"px "+fam;
 say("⏳ প্রস্তুত হচ্ছে…");
 try{await Promise.all([document.fonts.load(f(400,38,AR),"بِسْمِ"),document.fonts.load(f(700,38,AR),"بِسْمِ"),document.fonts.load(f(400,26,BNF),"আয়াত"),document.fonts.load(f(700,26,BNF),"আয়াত")])}catch(e){}
 const mc=document.createElement("canvas").getContext("2d");
 const wrap=(text,font,maxW,rtl)=>{mc.font=font;mc.direction=rtl?"rtl":"ltr";const ws=String(text||"").split(/\s+/).filter(Boolean),out=[];let cur="";
  for(const w of ws){const t=cur?cur+" "+w:w;if(cur&&mc.measureText(t).width>maxW){out.push(cur);cur=w}else cur=t}
  if(cur)out.push(cur);return out};
 const pages=[[]];let y=M;
 const put=(o,h)=>{if(y+h>BOT){pages.push([]);y=M}o.y=y;pages[pages.length-1].push(o);y+=h};
 const L=(t,font,c,h)=>put({t,font,c,x:M,al:"left",dir:"ltr"},h);
 let dt="";try{dt=new Date().toLocaleDateString("bn-BD",{year:"numeric",month:"long",day:"numeric"})}catch(e){}
 L("Daily Ruqyah",f(700,40,BNF),"#0a5240",60);
 wrap(title,f(700,34,BNF),CW,false).forEach(l=>L(l,f(700,34,BNF),"#111",50));
 if(dt)L(dt,f(400,22,BNF),"#666",40);
 put({line:1,c:"#0a5240",w:3},30);
 for(let i=0;i<blocks.length;i++){
  const b=blocks[i];
  if(b.k==="g"){if(y+60+150>BOT){pages.push([]);y=M}y+=12;wrap(b.t,f(700,32,BNF),CW,false).forEach(l=>L(l,f(700,32,BNF),"#0a5240",50));put({line:1,c:"#d8e2dd",w:1},18)}
  else if(b.k==="h"){if(y+46+150>BOT){pages.push([]);y=M}y+=8;wrap(b.t,f(700,28,BNF),CW,false).forEach(l=>L(l,f(700,28,BNF),"#111",46))}
  else if(b.k==="ar"){const al=wrap(b.t,f(400,38,AR),CW,true);if(al.length*76<=BOT-M&&y+al.length*76>BOT){pages.push([]);y=M}al.forEach(l=>put({t:l,font:f(400,38,AR),c:"#111",x:W-M,al:"right",dir:"rtl"},76));y+=6}
  else{const col=b.k==="m"?"#0a5240":b.k==="tr"?"#333":"#222";wrap(b.t,f(400,26,BNF),CW,false).forEach(l=>L(l,f(400,26,BNF),col,42));y+=10}
  if(i%10===9){await new Promise(r=>setTimeout(r))}}
 const N=pages.length,imgs=[];
 for(let p=0;p<N;p++){
  say("⏳ পেজ বানানো হচ্ছে… "+bn2(p+1)+"/"+bn2(N));
  const cv=document.createElement("canvas");cv.width=W;cv.height=H;const g=cv.getContext("2d");
  g.fillStyle="#fff";g.fillRect(0,0,W,H);g.textBaseline="alphabetic";
  for(const o of pages[p]){
   if(o.line){g.fillStyle=o.c;g.fillRect(M,o.y+o.w,CW,o.w);continue}
   g.font=o.font;g.fillStyle=o.c;g.direction=o.dir;g.textAlign=o.al;
   const fs=parseInt(o.font.match(/(\d+)px/)[1]);g.fillText(o.t,o.x,o.y+Math.round(fs*(o.dir==="rtl"?1.25:1.05)))}
  g.direction="ltr";g.fillStyle="#d8e2dd";g.fillRect(M,H-M-FOOT+18,CW,1);
  g.font=f(400,20,BNF);g.fillStyle="#777";g.textAlign="left";g.fillText("Daily Ruqyah",M,H-M-FOOT+52);
  g.textAlign="right";g.fillText("পৃষ্ঠা "+bn2(p+1)+" / "+bn2(N),W-M,H-M-FOOT+52);
  const bl=await new Promise(r=>cv.toBlob(r,"image/jpeg",0.85));
  imgs.push(new Uint8Array(await bl.arrayBuffer()));cv.width=cv.height=0;
  await new Promise(r=>setTimeout(r))}
 say("⏳ PDF ফাইল জোড়া হচ্ছে…");
 const pdf=jpegPdf(imgs,W,H),nm=String(title).replace(/[\\\/:*?"<>|\n\r]+/g," ").trim().slice(0,60)+".pdf";
 return{pdf,nm,imgs,N}}
/* সিমটম ডায়াগনোসিস PDF: টুলের (symptom.js) পুরো রেফারেন্স — প্রতিটি ক্ষেত্র × অপশনের বিবরণ, গ্রেডসহ — পেজ ক্যানভাসে এঁকে PDF */
async function symPdfBuild(cat,say){
 const W=1240,H=1754,M=96,CW=W-2*M,FOOT=70,BOT=H-M-FOOT,BNF='"DR Bangla",sans-serif';
 const f=(w,px)=>w+" "+px+"px "+BNF;
 say("⏳ প্রস্তুত হচ্ছে…");
 try{await Promise.all([document.fonts.load(f(400,26),"আয়াত"),document.fonts.load(f(700,26),"আয়াত")])}catch(e){}
 if(!window.__drLkd)await new Promise((ok,no)=>{const sc=document.createElement("script");sc.src="lkd.js?v=14";sc.onload=ok;sc.onerror=no;document.head.appendChild(sc)});window.__drLkd($("drLkd"));
 const secs=window.__drLkdDoc(),title=homeTitle("sym",cat);
 const mc=document.createElement("canvas").getContext("2d");
 const wrap=(text,font,maxW)=>{mc.font=font;const ws=String(text||"").split(/\s+/).filter(Boolean),out=[];let cur="";
  for(const w of ws){const t=cur?cur+" "+w:w;if(cur&&mc.measureText(t).width>maxW){out.push(cur);cur=w}else cur=t}
  if(cur)out.push(cur);return out};
 const pages=[[]];let y=M;
 const put=(o,h)=>{if(y+h>BOT){pages.push([]);y=M}o.y=y;pages[pages.length-1].push(o);y+=h};
 const T=(t,font,c,x,h)=>put({t,font,c,x:x==null?M:x,al:"left",dir:"ltr"},h);
 let dt="";try{dt=new Date().toLocaleDateString("bn-BD",{year:"numeric",month:"long",day:"numeric"})}catch(e){}
 T("Daily Ruqyah",f(700,40),"#0a5240",M,60);
 wrap(title,f(700,34),CW).forEach(l=>T(l,f(700,34),"#111",M,50));
 T("গবেষণা সংস্করণ"+(dt?" · "+dt:""),f(400,22),"#666",M,40);
 put({line:1,c:"#0a5240",w:3},30);
 const DOT=["🟢","🟠","🔴"];
 for(const sec of secs){
  if(y+200>BOT){pages.push([]);y=M}
  T(sec.title,f(700,34),"#0a5240",M,56);
  for(const it of sec.items){
   const hl=wrap(it.head,f(700,26),CW),blocks=[];
   it.rows.forEach(r=>wrap(r[1],f(400,24),CW-44).forEach((l,i)=>blocks.push({t:(i?"":(r[0]<0?"⚪":DOT[r[0]]||"•")+" ")+l,x:M+(i?44:16),font:f(400,24),c:"#222",h:36})));
   blocks.push({t:it.fl,x:M+16,font:f(400,20),c:"#777",h:34});
   if(it.x){const xl=it.x.slice(1);blocks.push({t:it.x[0],x:M+16,font:f(700,22),c:"#0a5240",h:36});
    xl.forEach(t=>{if(t[0]==="#")blocks.push({t:t.slice(1),x:M+16,font:f(700,22),c:"#0a5240",h:36});else wrap(t,f(400,22),CW-60).forEach((l,i)=>blocks.push({t:(i?"":"• ")+l,x:M+(i?60:32),font:f(400,22),c:"#333",h:32}))})}
   const hh=hl.length*40+blocks.reduce((s,b)=>s+b.h,0)+30;
   if(hh<=BOT-M&&y+hh>BOT){pages.push([]);y=M}
   hl.forEach(l=>T(l,f(700,26),"#111",M,40));
   blocks.forEach(b=>T(b.t,b.font,b.c,b.x,b.h));
   put({line:1,c:"#d8e2dd",w:1},30)}
  await new Promise(r=>setTimeout(r))}
 const N=pages.length,imgs=[];
 for(let p=0;p<N;p++){
  say("⏳ পেজ বানানো হচ্ছে… "+bn2(p+1)+"/"+bn2(N));
  const cv=document.createElement("canvas");cv.width=W;cv.height=H;const c=cv.getContext("2d");
  c.fillStyle="#fff";c.fillRect(0,0,W,H);c.textBaseline="alphabetic";
  for(const o of pages[p]){
   if(o.line){c.fillStyle=o.c;c.fillRect(M,o.y+o.w,CW,o.w);continue}
   c.font=o.font;c.fillStyle=o.c;c.direction="ltr";c.textAlign="left";
   const fs=parseInt(o.font.match(/(\d+)px/)[1]);c.fillText(o.t,o.x,o.y+Math.round(fs*1.05))}
  c.fillStyle="#d8e2dd";c.fillRect(M,H-M-FOOT+18,CW,1);
  c.font=f(400,20);c.fillStyle="#777";c.textAlign="left";c.fillText("Daily Ruqyah",M,H-M-FOOT+52);
  c.textAlign="right";c.fillText("পৃষ্ঠা "+bn2(p+1)+" / "+bn2(N),W-M,H-M-FOOT+52);
  const bl=await new Promise(r=>cv.toBlob(r,"image/jpeg",0.85));
  imgs.push(new Uint8Array(await bl.arrayBuffer()));cv.width=cv.height=0;
  await new Promise(r=>setTimeout(r))}
 say("⏳ PDF ফাইল জোড়া হচ্ছে…");
 const pdf=jpegPdf(imgs,W,H),nm=homeTitle("sym",cat).trim()+".pdf";
 return{pdf,nm,imgs,N}}
async function ayatPdf(list,title,say){const r=await ayatPdfBuild(list,title,say);await saveBlob(r.pdf,r.nm);return r.N}
function audioBar(info,all,cb,title){if(!all.length)return;const box=els("div","margin-top:8px"),note=els("div","font-size:12px;color:var(--text-muted);margin-top:4px"),out=el("div"),row=els("div","display:flex;flex-wrap:wrap;gap:6px;align-items:center");
 const sel=el("select","rs-sel");RECS.forEach(r=>{const o=document.createElement("option");o.value=r[0];o.textContent=r[1];sel.appendChild(o)});sel.value=recId();sel.onchange=()=>{try{localStorage.setItem("rsRec",sel.value)}catch(e){}};
 const b1=el("button","rs-wb","🔊 অডিও\n("+bn2(all.length)+")"),b2=el("button","rs-wb","🔊 অডিও\n(০)");b1.type=b2.type="button";b1.className="rs-wb rs-act pri";b2.className="rs-wb rs-act";
 const pdfB=(label,get,empty)=>{const b=el("button","rs-wb rs-act",label);b.type="button";b.onclick=async()=>{const l=get();if(!l.length)return alert("আগে আয়াতের নিচের “বাছাই” বক্সে টিক দিন");if(l.length>300&&!confirm("আয়াত অনেক ("+bn2(l.length)+"টি) — PDF বানাতে সময় লাগবে ও ফাইল বড় হবে। চালিয়ে যাবেন?"))return;b.disabled=true;const ttl=title||window.__sq||"কুরআনের আয়াত";try{await window.__drDockSave("pdf",ttl,async note=>{const r=await ayatPdfBuild(l,ttl,note);return{blob:r.pdf,name:r.nm,imgs:r.imgs}})}catch(e){console.error(e)}b.disabled=false};return b};
 const b5=pdfB("📄 PDF\n("+bn2(all.length)+")",()=>all),b6=pdfB("📄 PDF\n(০)",()=>selList());
 selUp.push(()=>{b6.textContent="📄 PDF\n("+bn2(SELV.size)+")"});
 const mkRes=()=>[els("div","font-size:12px;color:var(--text-muted);margin-top:10px"),el("div")],[n1,o1]=mkRes(),[n2,o2]=mkRes(),clr=(o,n)=>{o.querySelectorAll("audio").forEach(a=>{try{a.pause()}catch(e){}});o.textContent="";n.textContent=""};
 b1.onclick=()=>{clr(o2,n2);mergeAudio(mkList(all,["sr","rd"]),o1,t=>n1.textContent=t,{forceCut:true})};
 b2.onclick=()=>{const l=selListM();if(!l.length)return alert("আগে আয়াতের নিচের “বাছাই” বক্সে টিক দিন");clr(o1,n1);mergeAudio(l,o2,t=>n2.textContent=t,{forceCut:true})};
 selUp.push(()=>{b2.textContent="🔊 অডিও\n("+bn2(SELV.size)+")"});
 
  
  const b3=el("button","rs-wb","📚 যোগ\n("+bn2(SELV.size)+")"),pn=el("div"),ed=el("div");b3.type="button";b3.className="rs-wb rs-act";
  b3.onclick=()=>topicAddPanel(pn);
  selUp.push(()=>{b3.textContent="📚 যোগ\n("+bn2(SELV.size)+")"});
    const grp=(t,cls,ex,...k)=>{const g=el("div","rs-grp"),r=el("div","rs-gr"+(cls?" "+cls:""));g.append(el("div","rs-gh",t));r.append(...k);g.appendChild(r);if(ex)g.append(...ex);return g};
  const panel=el("div","rs-panel");const ag=grp("অডিও সেটিং","one",null,sel,repCtl());
  {const outs=el("div","rs-outs");outs.append(n1,o1,n2,o2);panel.append(grp("সব আয়াত","",null,...(cb?[cb]:[]),b1,b5),grp("বাছাই করা আয়াত","",null,b2,b6,b3),ag,outs)}
  box.append(panel,pn,ed);info.appendChild(box)}
const SB={n:0,t:0,m:new Map,set(u){this.t=u.size;this.m=new Map([...u].map((k,i)=>[k,i+1]))}};
function verses(host,refs,fgl,off){let shown=0,fail=[];const step=15,g=GEN;
 const more=el("button","rs-more","আয়াত লোড হচ্ছে…");more.type="button";
 const one=async([s,a,w])=>{const n=SB.m.get(s+":"+a);const[A,B]=await Promise.all([chunk("a",s),chunk(TR,s)]);const t=(A||[])[a-1];if(t==null)return null;const bn=B||[];await wqLoad();
   const box=el("div","rs-vi"),rf=el("div","rs-vr");rf.append("সূরা ",el("span","rs-ar",SN[s-1])," — "+bn2(s)+":"+bn2(a));
   if(n){const nb=els("span","display:inline-block;margin:0 0 4px;padding:1px 9px;border-radius:10px;background:color-mix(in srgb,var(--primary) 14%,transparent);color:var(--primary);font-size:12px;font-weight:700","ক্রমিক "+bn2(n)+" / "+bn2(SB.t));rf.prepend(nb,document.createElement("br"))}
   const tx=el("div","rs-vt rs-ar"),tb=el("div","rs-vb"),wb=el("button","rs-wb","শব্দে শব্দে অর্থ"),wh=el("div","rs-ww");
   wb.type="button";
   if(!markQ(tb,bn[a-1]||"",window.__bq)){markBn(tb,bn[a-1]||"",fgl);
   chunk("w",s,1).then(async W=>{const m=(W[a-1]||"").split("|")[w-1];let ok=false;try{const M=await chunk("m",s,1);const r=alRange((M||[])[a-1],w);if(r)ok=markRange(tb,bn[a-1]||"",r)}catch(e){}if(!ok&&m&&m!==fgl)markBn(tb,bn[a-1]||"",m)}).catch(()=>{});}
   try{await meanLoad()}catch(e){}
   const NW=t.split(" ").length,MK=xmGet("sr",s,a);let PR=arPortion(s,a,w,NW,t);if(MK&&MK.f)PR=[MK.f,Math.min(MK.t,NW)];
   arFill(tx,s,a,t,w,PR);
   if(PR){const nb=(bn[a-1]||"").split(" ").length;const ceb=MC&&Array.isArray(MC[s+":"+a])?MC[s+":"+a].find(c=>c.w&&c.w.includes(w)&&Array.isArray(c.bn)&&c.bn.length===2&&c.bn[0]>=1&&c.bn[1]>=c.bn[0]):null;if(MK&&MK.bn)setBnPort(tb,[MK.bn[0]-1,Math.min(MK.bn[1],nb)-1]);else if(ceb)setBnPort(tb,[ceb.bn[0]-1,Math.min(ceb.bn[1],nb)-1]);else if(PR[0]<=1&&PR[1]>=NW)setBnPort(tb,[0,nb-1]);else chunk("m",s,1).then(M=>{const r=bnPortion((M||[])[a-1],PR,NW,nb);if(r)setBnPort(tb,r)}).catch(()=>{})}
   let wl=false;wb.onclick=async()=>{wh.classList.toggle("on");if(wl)return;wl=true;wh.textContent="লোড হচ্ছে…";
    try{const m=((await chunk("w",s))||[])[a-1].split("|");wh.textContent="";t.split(" ").forEach((x,i)=>{const c=el("div","rs-wc"+(i===w-1?" hl":"")),ar=el("div","rs-wa rs-ar",x),b=el("div","rs-wm",m[i]||"");c.append(ar,b,...enEl(s,a,i));wh.appendChild(c)})}catch(e){wh.textContent="লোড করা যায়নি — আবার চাপুন";wl=false}};
   const ft=el("div","rs-vf"),va=el("div","rs-va");ft.append(rf,el("span","rs-vw rs-ar",t.split(" ")[w-1]||""),el("span","rs-vm",fgl||""));va.append(wb,copyBtn("📋 কপি",()=>vtext(s,a)),playBtn(s,a,["sr"]),selBox(s,a,{h:"সার্চের ফল",ctx:"sr",f:PR?PR[0]:0,t:PR?PR[1]:0}),xmBtn("sr",s,a,{f:PR?PR[0]:0,t:PR?PR[1]:0,cn:"সার্চের আয়াত",after:()=>{one([s,a,w]).then(nb=>nb&&box.replaceWith(nb))}}));if(!PR&&MK&&MK.bn)setBnPort(tb,[MK.bn[0]-1,Math.min(MK.bn[1],(bn[a-1]||"").split(" ").length)-1]);box.append(tx,tb,ft,va,wh);return box};
 let busy=false,vis=false,io=null;
 const add=async()=>{if(busy)return;busy=true;more.disabled=true;more.style.display="";more.textContent="আয়াত লোড হচ্ছে…";
  const st=shown,batch=fail.splice(0).concat(refs.slice(shown,shown+step).map((r,i)=>[...r.split(":").map(Number),off+st+i+1]));shown=Math.min(refs.length,shown+step);
  for(const r of batch){if(g!==GEN){busy=false;io&&io.disconnect();return}let box=null;try{box=await one(r)}catch(e){fail.push(r);continue}if(g!==GEN){busy=false;io&&io.disconnect();return}if(box)host.insertBefore(box,more);await new Promise(z=>setTimeout(z))}
  busy=false;more.disabled=false;
  if(fail.length){more.style.display="";more.textContent=bn2(fail.length)+"টি আয়াত লোড হয়নি — আবার চেষ্টা করতে চাপুন"}
  else if(shown<refs.length){more.style.display="";more.textContent="⏳ আরও আয়াত আসছে… ("+bn2(refs.length-shown)+" বাকি)";if(vis)add()}
  else{more.style.display="none";io&&io.disconnect()}};
 host.appendChild(more);more.onclick=add;
 if("IntersectionObserver"in window){io=new IntersectionObserver(es=>{vis=es[es.length-1].isIntersecting;if(g!==GEN){io.disconnect();return}if(vis&&!fail.length&&shown<refs.length)add()},{rootMargin:"800px 0px"});io.observe(more)}
 add()}
window.__drVerses=(h,r,f,o)=>{SB.set(new Set());return verses(h,r,f,o)};
const vset=l=>{const u=new Set();let o=0;l.forEach(f=>f.refs.forEach(r=>{o++;u.add(r.split(":").slice(0,2).join(":"))}));return{o,u:u.size,s:u}};
const lst=(it,exact)=>it.bn?(ALLF?it.r.forms:it.mf):((exact||it.sc===60||!it.mf)?it.r.forms:it.mf);
function card(it,exact){const r=it.r,c=el("div","rs-root"),h=el("div","rs-rh"),
 l=el("div","rs-rl rs-ar"),
 m=el("div","rs-rm"),ch=el("div","rs-ch","▾");
 {const L=lst(it,exact),v=vset(L);m.innerHTML="<b>"+bn2(v.o)+"</b>টি ফলাফল · <b>"+bn2(L.length)+"</b>টি রূপ"+(v.o!==r.n&&!(it.bn&&!ALLF)?"<br><small>(রুটে মোট "+bn2(r.n)+"টি)</small>":"")}
 [...r.r].forEach(x=>l.appendChild(el("span",null,x)));h.append(l,m,ch);const fb=el("div","rs-forms");c.append(h,fb);let built=false;
 const list=lst(it,exact),base=SB.n;SB.n+=vset(list).o;
 h.onclick=()=>{c.classList.toggle("open");if(built)return;built=true;
  {const set=new Set();list.forEach(f=>f.refs.forEach(r=>set.add(r.split(":").slice(0,2).join(":"))));const all=[...set].map(r=>r.split(":").map(Number)).sort((x,y)=>x[0]-y[0]||x[1]-y[1]);
   const cb=copyBtn("📋 এই শব্দের সব আয়াত কপি ("+bn2(all.length)+")",async()=>{await Promise.all([...new Set(all.map(x=>x[0]))].map(z=>Promise.all([chunk("a",z),chunk(TR,z)])));const o=[];for(const [z,y] of all)o.push(await vtext(z,y));return o.join("\n\n")});
   cb.style.margin="6px 0";fb.append(cb)}
  {let o=base;[...list].sort((a,b)=>b.refs.length-a.refs.length).forEach(f=>{f.__off=o;o+=f.refs.length})}
  [...list].sort((a,b)=>b.refs.length-a.refs.length).forEach(f=>{const row=el("div","rs-f"),w=el("div"),fw=el("div","rs-fw rs-ar",f.t),fm=el("div","rs-fm",f.m||""),fl=el("div","rs-fl rs-ar",f.l||""),ct=el("div","rs-fc",bn2(f.refs.length)+" বার"+(f.p&&POSBN[f.p]?" · "+POSBN[f.p]:"")),vh=el("div","rs-v");
   row.append(el("span","rs-fa","▾"),ct,el("span","rs-fd","—"),fw,fm);let vb=false;
   row.onclick=()=>{row.classList.toggle("open");if(vb)return;vb=true;verses(vh,f.refs,f.m,f.__off)};
   fb.append(row,vh)});
  {let bud=24;const fs=[...fb.querySelectorAll(".rs-f")],srt=[...list].sort((a,b)=>b.refs.length-a.refs.length);fs.forEach((f,i)=>{if(bud>0){f.click();bud-=Math.min(srt[i].refs.length,15)}})}
  if(it.mf&&it.sc!==60&&list.length<r.forms.length){const all=el("button","rs-more","এই রুটের সব রূপ দেখান ("+bn2(r.forms.length)+")");all.type="button";all.onclick=()=>{fb.innerHTML="";built=false;it.sc=100;c.classList.remove("open");h.onclick()};fb.append(all)}};
 return c}
let tm=0;
async function refView(s,a,e){GEN++;CURT=null;const out=$("rsOut"),info=$("rsInfo");
 if(s<1||s>114){info.textContent="সূরা নম্বর ১ থেকে ১১৪-এর মধ্যে হতে হবে";return}
 info.textContent="⏳ আয়াত লোড হচ্ছে…";let A,B;
 try{[A,B]=await Promise.all([chunk("a",s),chunk(TR,s)])}catch(x){info.textContent="ডেটা লোড করা যায়নি — ইন্টারনেট দেখে আবার চেষ্টা করুন";return}
 A=A||[];B=B||[];
 if(a<1||a>A.length){info.textContent="সূরা "+SN[s-1]+"-এ মোট "+bn2(A.length)+"টি আয়াত — "+bn2(a)+" নম্বর আয়াত নেই";return}
 e=Math.min(Math.max(e,a),A.length,a+29);
 info.textContent="সূরা "+SN[s-1]+" — "+bn2(s)+":"+bn2(a)+(e>a?" থেকে "+bn2(e):"");out.innerHTML="";await wqLoad();
 for(let i=a;i<=e;i++){const box=el("div","rs-vi"),rf=el("div","rs-vr");rf.append("সূরা ",el("span","rs-ar",SN[s-1])," — "+bn2(s)+":"+bn2(i));
  const tx=el("div","rs-vt rs-ar"),tb=el("div","rs-vb",B[i-1]||""),va=el("div","rs-va"),wb=el("button","rs-wb","শব্দে শব্দে অর্থ"),wh=el("div","rs-ww");wb.type="button";const MKm=xmGet("rd",s,i);arFill(tx,s,i,A[i-1],0,MKm&&MKm.f?[MKm.f,Math.min(MKm.t,A[i-1].split(" ").length)]:null);if(MKm&&MKm.bn)xmBnPaint(tb,B[i-1],MKm.bn);
  let wl=false;wb.onclick=async()=>{wh.classList.toggle("on");if(wl)return;wl=true;wh.textContent="লোড হচ্ছে…";
   try{const m=((await chunk("w",s))||[])[i-1].split("|");wh.textContent="";A[i-1].split(" ").forEach((x,k)=>{const c=el("div","rs-wc"),ar=el("div","rs-wa rs-ar",x),bm=el("div","rs-wm",m[k]||"");c.append(ar,bm,...enEl(s,i,k));wh.appendChild(c)})}catch(e){wh.textContent="লোড করা যায়নি — আবার চাপুন";wl=false}};
  va.append(wb,copyBtn("📋 কপি",()=>vtext(s,i)),playBtn(s,i,["rd"]),selBox(s,i,{h:"সূরা "+SN[s-1],ctx:"rd"}),xmBtn("rd",s,i,{cn:"সূরা "+SN[s-1],after:()=>refView(s,a,e)}));box.append(rf,tx,tb,va,wh);out.appendChild(box)}}
// অঙ্গ-প্রত্যঙ্গ/বদনজর ইত্যাদির আয়াত: কুরআনে সরাসরি নেই এমন বিষয়, যেমন বদনজর — সংশ্লিষ্ট শব্দগুলোর আয়াত আলাদা ভাগে দেখায়।
// নতুন বিষয় যোগ করতে TOPICS-এ একটা অংশ বাড়ান: {name:"বিষয়", desc:"তালিকায় ছোট বিবরণ", intro:"ফল দেখানোর আগের ব্যাখ্যা", terms:[["ভাগের শিরোনাম","সার্চের শব্দ (বাংলা অর্থ বা আরবি)"], ...]}
const TOPICS=[
 {name:"বদনজর",alias:["বদনজর","বদ নজর","নজর","নজর লাগা","নজরলাগা","নজর দোষ","কুনজর","কুদৃষ্টি","চোখ লাগা","evil eye","evileye"],desc:"চোখ · হাসাদ (হিংসা)",intro:"কুরআনে “বদনজর” শব্দটি সরাসরি নেই; এই বিষয়ের সাথে সংশ্লিষ্ট চোখ ও হাসাদ (হিংসা) সংক্রান্ত আয়াতগুলো আলাদা ভাগে দেখানো হচ্ছে",terms:[["চোখ সংক্রান্ত আয়াত","চোখ"],["হাসাদ (হিংসা) সংক্রান্ত আয়াত","حسد"],["মুগ্ধতার নজর — ইয়াকূব (আ.)-এর আলাদা দরজায় ঢোকার নির্দেশ (১২:৬৭)","দরজা",{"v":"12:67"}]]},
 {name:"জাদু",desc:"সিহর · হারুত-মারুত · গিঁটে ফুঁক",intro:"কুরআনে জাদু (সিহর), জাদুকর ও জাদুগ্রস্ত সংক্রান্ত আয়াত, হারুত-মারুতের ঘটনা এবং গিঁটে ফুঁক দেওয়ার উল্লেখ আলাদা ভাগে দেখানো হচ্ছে; একই রুটের “সাহার” (রাতের শেষ প্রহর) অর্থের শব্দ বাদ দেওয়া হয়েছে",terms:[["জাদু ও জাদুকর (সিহর)","سحر",{"x":"রাতের শেষ"}],["হারুত ও মারুত (সূরা বাকারা ২:১০২)","هاروت"],["গিঁটে ফুঁক দেওয়া (সূরা ফালাক)","نفث"],["গিঁট/গিরা (উকদা — সূরা ফালাক)","عقد",{"m":"গিঁট|গিরা"}],["চোখে ভেলকি — মনে হওয়া (ইউখাইয়ালু, ২০:৬৬)","خيل",{"m":"মনে হ"}],["জাদুকরদের বানানো জিনিস গিলে ফেলা (লাকাফ)","لقف"],["চোখ ধাঁধানো/সন্ত্রস্ত করা (ইস্তারহাব, ৭:১১৬)","رهب",{"m":"সন্ত্রস্ত"}]]},
 {name:"জাদুর প্রকার",desc:"কবর · দরজা · বিছানা · পানি · আগুন · বাতাস · কাপড় · মূর্তি · বাঁধন · বিয়ে-বিচ্ছেদ · রিজিক · বিদেশযাত্রা · বাধা",intro:"“কবরে পুঁতা”, “চৌকাঠ ও দরজায়”, “পানিতে”, “গাছে ঝুলানো”, “আগুনে পোড়ানো”, “ছবি ও পুতুলে” ইত্যাদি জাদুর ধরনের নাম কুরআনে সরাসরি নেই; প্রতিটি ধরনের সাথে সংশ্লিষ্ট শব্দ (কবর, দরজা, বিছানা, পানি, আগুন, বাতাস, কাপড়, মূর্তি, শিকল…) যেসব আয়াতে এসেছে সেগুলো ওই ধরনের ভাগে দেখানো হচ্ছে — এগুলো শব্দভিত্তিক সংগ্রহ, ধরনের প্রমাণ নয়। একইভাবে “বিয়েতে বাধা/বন্ধ”, “বিচ্ছেদ”, “রিজিকে বাধা/বন্ধ” ও “বিদেশযাত্রায় বাধা” নামের জাদুও কুরআনে সরাসরি নেই; এগুলোর সাথে সংশ্লিষ্ট শব্দ (নিকাহ, তালাক, বিচ্ছেদ, রিজিক, দারিদ্র্য, সফর, হিজরত, বাধা দেওয়া…) যেসব আয়াতে এসেছে সেগুলো আলাদা ভাগে দেখানো হচ্ছে",terms:[
  ["ছবি ও পুতুলে — মূর্তি/প্রতিমা (আসনাম)","صنم"],
  ["ছবি ও পুতুলে — ভাস্কর্য ও আকৃতি ধারণ (তামাসীল)","مثل",{"m":"মূর্তি|ভাস্কর্য|আকৃতি ধারণ"}],
  ["ছবি ও পুতুলে — প্রতিমা/বেদী (আওসান)","وثن"],
  ["ছবি ও পুতুলে — আকৃতি/ছবি গড়া (সুরাত)","صور",{"m":"আকৃতি|ছবি|রূপ"}],
  ["কাপড়-জামায় — কাপড়/পোশাক (সিয়াব)","ثوب",{"m":"কাপড়|পো[শষ]াক"}],
  ["কাপড়-জামায় — জামা (কামীস)","قمص"],
  ["বালিশ-তোষক-বিছানায় — বিছানা (ফারাশ)","فرش",{"m":"বিছানা|শয্যা"}],
  ["বালিশ-তোষক-বিছানায় — শয্যা (মাযজা‘)","ضجع",{"m":"শয্যা"}],
  ["বালিশ-তোষক-বিছানায় — শয্যা/বিছানা (মিহাদ)","مهد",{"m":"বিছানা|শয্যা"}],
  ["চৌকাঠে ও দরজায়","بوب",{"m":"দরজা"}],
  ["সম্পর্ক/বন্ধন ছিন্ন (আরবি “সবাব” = সম্পর্ক, উপায়) — সম্পর্ক ও উপায়","سبب",{"x":"গালি"}],
  ["সম্পর্ক/বন্ধন ছিন্ন (আরবি “সবাব” = সম্পর্ক, উপায়) — ছিন্ন করা (কাতা‘)","قطع",{"m":"সম্পর্ক|ছিন্ন|বিচ্ছিন্ন"}],
  ["সম্পর্ক/বন্ধন ছিন্ন (আরবি “সবাব” = সম্পর্ক, উপায়) — সংযুক্ত করা (ওয়াসল)","وصل",{"m":"সম্পর্ক|যুক্ত|মিল"}],
  ["কবরে পুঁতে রাখা — কবর","قبر"],
  ["কবরে পুঁতে রাখা — লুকানো/আড়াল (ওয়ারা)","وري",{"m":"লুকা|গোপন"}],
  ["কবরে পুঁতে রাখা — মাটিতে পুঁতে ফেলা (দাস্স)","دسس"],
  ["কবরে পুঁতে রাখা — মাটি (তুরাব)","ترب",{"m":"মাটি","x":"সমবয়"}],
  ["গাছে ঝুলানো — ঝুলন্ত (আল্লাকা)","علق",{"m":"ঝুল"}],
  ["গাছে ঝুলানো — বাতাস (রীহ)","روح",{"m":"বাতাস|বায়ু"}],
  ["চৌরাস্তা-ডাস্টবিন, চেহারা নষ্ট — চেহারা কালো হওয়া","سود",{"m":"কালো|মলিন","x":"রংও"}],
  ["চৌরাস্তা-ডাস্টবিন, চেহারা নষ্ট — অপবিত্রতা (রিজস)","رجس"],
  ["পানিতে — সাগর/নদী (ইয়াম্ম)","يمم",{"m":"সাগর|নদী"}],
  ["পানিতে — সাগর (বাহর)","بحر",{"x":"বাহীরা"}],
  ["পানিতে — ডুবিয়ে দেওয়া","غرق"],
  ["পানিতে — বন্যা/প্লাবন","طوف",{"m":"বন্যা|প্লাবন"}],
  ["আগুনে পোড়ানো — পুড়িয়ে ফেলা","حرق"],
  ["আগুনে পোড়ানো — ছাই","رمد",{"m":"ছাই"}],
  ["আগুনে পোড়ানো — আগুন জ্বালানো (ওয়াকদ)","وقد",{"m":"আগুন|জ্বাল|ইন্ধন"}],
  ["বিয়েতে বাধা/বন্ধ — বিয়ে (নিকাহ)","نكح"],
  ["বিয়েতে বাধা/বন্ধ — বিয়েতে বাধা দেওয়া (আদল)","عضل"],
  ["বিয়েতে বাধা/বন্ধ — বিয়ের প্রস্তাব (খিতবা)","خطب",{"m":"প্রস্তাব"}],
  ["বিয়েতে বাধা/বন্ধ — স্ত্রী/স্বামী (যাওজ)","زوج",{"m":"স্ত্রী|স্বামী"}],
  ["বিচ্ছেদের জাদু — তালাক","طلق",{"m":"তালাক"}],
  ["বিচ্ছেদের জাদু — বিচ্ছেদ ঘটানো (ফার্ক)","فرق",{"m":"বিচ্ছেদ|দুজনে পৃথক|তোমরা পৃথক করবে"}],
  ["বিচ্ছেদের জাদু — অবাধ্যতা/মনোমালিন্য (নুশুয)","نشز",{"m":"অবাধ্য|অবাধ্যতা|উপেক্ষা"}],
  ["বিচ্ছেদের জাদু — স্বামী-স্ত্রীর বিরোধ (শিকাক)","شقق",{"m":"সম্পর্কচ্ছেদ"}],
  ["বিচ্ছেদের জাদু — ছেড়ে দেওয়া (তাসরীহ)","سرح",{"m":"বিদায়|মুক্ত করে"}],
  ["বিচ্ছেদের জাদু — ঈলা (শপথ করে স্ত্রীর কাছে না যাওয়া)","ألو",{"m":"শপথ|কসম|বিরত"}],
  ["রিজিকে বাধা/বন্ধ — রিজিক","رزق"],
  ["রিজিকে বাধা/বন্ধ — দারিদ্র্য (ফকর)","فقر"],
  ["রিজিকে বাধা/বন্ধ — রিজিক সংকুচিত করা (কদর)","قدر",{"m":"সীমিত|সংকীর্ণ|সংকুচিত|কমিয়ে|পরিমিত"}],
  ["রিজিকে বাধা/বন্ধ — রিজিক প্রশস্ত করা (বাসত)","بسط",{"m":"প্রশস্ত|প্রসারিত|বাড়িয়ে"}],
  ["বিদেশযাত্রায় বাধা — হিজরত/দেশত্যাগ","هجر",{"m":"হিজরত|দেশত্যাগ"}],
  ["বিদেশযাত্রায় বাধা — সফর (সাফার)","سفر",{"m":"সফর|ভ্রমণ|মুসাফির"}],
  ["বিদেশযাত্রায় বাধা — ভ্রমণ (সায়র)","سير",{"m":"ভ্রমণ|চল|ঘুর"}],
  ["বিদেশযাত্রায় বাধা — যাত্রা (রিহলা)","رحل"],
  ["বিদেশযাত্রায় বাধা — যাত্রার দোয়া (সূরা ইসরা ১৭:৮০)","مدخل صدق"],
  ["বন্দি জাদু — শিকল/বাঁধন (আগলাল)","غلل",{"m":"শিকল|শৃংখল"}],
  ["বন্দি জাদু — তালা (আকফাল)","قفل"],
  ["বন্দি জাদু — বন্দি করা (আসর)","اسر"],
  ["বন্দি জাদু — কারাগার (সিজন)","سجن"],
  ["বন্দি জাদু — শিকল/বেড়ি (আসফাদ)","صفد"],
  ["বন্দি জাদু — দৃঢ় করে বাঁধা (রাবত)","ربط",{"m":"দৃঢ়"}],
  ["সব ধরনের বাধা/আটকানো — বাধা দেওয়া (সদ্দ)","صدد",{"m":"বাধা|নিবৃত্ত|বিরত|ফিরিয়ে"}],
  ["সব ধরনের বাধা/আটকানো — নিষেধ করা (মানা‘)","منع"],
  ["সব ধরনের বাধা/আটকানো — আটক (হাবস)","حبس"],
  ["সব ধরনের বাধা/আটকানো — পর্দা/আড়াল (হিজাব)","حجب"],
  ["সব ধরনের বাধা/আটকানো — অন্তরায় (হাওল)","حول",{"m":"অন্তরায়|আড়াল|বাধা|প্রতিবন্ধক"}],
  ["বাচ্চা/জরায়ু বন্দি — বন্ধ্যা (আকীম)","عقم"],
  ["বাচ্চা/জরায়ু বন্দি — বন্ধ্যা নারী (আকির)","عقر",{"m":"বন্ধ্যা"}],
  ["বাচ্চা/জরায়ু বন্দি — রহমত আটকানো (ইমসাক)","مسك",{"m":"প্রতিরোধকারী|বন্ধ করেন"}],
  ["ঘর/মাথা বন্দি — প্রাচীর/বাধা (সাদ্দ)","سدد",{"m":"প্রাচীর"}],
  ["ঘর/মাথা বন্দি — দরজা বন্ধ করা (গাল্লাকা)","غلق"],
  ["ঘর/মাথা বন্দি — সিলমোহর মারা (খতম)","ختم",{"m":"সিল|সীল|মোহর"}],
  ["ঘর/মাথা বন্দি — আটকে পড়া/অবরোধ (হাসর)","حصر",{"m":"বাধা|আটক|অবরোধ"}],
  ["খাওয়ানো ও পান করানো — পান করানো (ইশরাব)","شرب",{"m":"সিঞ্চিত"}],
  ["খাওয়ানো ও পান করানো — পান করানো (সাকা)","سقي",{"m":"পান করা|পান করান"}],
  ["বান মারা — উল্কাবাণ (শিহাব)","شهب"],
  ["বান মারা — নিক্ষেপ (রামী)","رمي",{"m":"নিক্ষেপ"}],
  ["বান মারা — পাথর/ঢিল ছোড়া (রাজম)","رجم",{"m":"পাথর"}],
  ["বান মারা — ছুড়ে মারা (কায্ফ)","قذف",{"m":"নিক্ষেপ|ছুঁড়|ছুড়|আঘাত"}],
  ["বশীকরণ — ভালোবাসা/বন্ধুত্ব (মাওয়াদ্দা)","ودد",{"m":"বন্ধুত্ব"}],
  ["বশীকরণ — প্রীতি সঞ্চার (আলাফা)","ألف",{"m":"প্রীতি|মিলন|জুড়ে"}]]},
 {name:"জিন",desc:"জিনের প্রকার · ইবলিস · শয়তান · মারিদ · ইফরীত",intro:"কুরআনে জিন জাতি এবং তাদের অন্তর্ভুক্ত ইবলিস, শয়তান, মারিদ (অবাধ্য), ইফরীত, সত্যবিমুখ জিন ও কুমন্ত্রণাদাতাদের আয়াত আলাদা ভাগে দেখানো হচ্ছে। “সাধারণ / চালান / খাদেম / আশিক / জাবালী” জিনের এই নামগুলো কুরআনে নেই — এখানে শুধু কুরআনে যেসব প্রকার ও নাম এসেছে সেগুলোই আছে; একই আরবি রুটের অন্য অর্থের শব্দ (জান্নাত, বাগান, পাগল, সাপ) বাদ দেওয়া হয়েছে",terms:[
  ["জিন জাতি (জিন্ন ও জান্ন)","جنن",{"m":"জিন|জ্বিন|জ্বীন","x":"পাগল"}],
  ["ইবলিস","إبليس"],
  ["শয়তান","شطن"],
  ["বিতাড়িত শয়তান (রাজীম)","رجم",{"m":"অভিশপ্ত|বিতাড়িত"}],
  ["মারিদ (অবাধ্য শয়তান)","مرد",{"m":"বিদ্রোহী|উদ্ধত|অবাধ্য"}],
  ["ইফরীত (শক্তিশালী জিন)","عفر"],
  ["সত্যবিমুখ জিন (কাসিতুন, সূরা জিন)","قسط",{"m":"সত্যবিমুখ"}],
  ["কুমন্ত্রণা (ওয়াসওয়াসা)","وسوس"],
  ["খান্নাস (আত্মগোপনকারী কুমন্ত্রণাদাতা)","خنس",{"x":"পশ্চাদপসরণ"}],
  ["প্ররোচনা (নাযগ)","نزغ"],
  ["প্ররোচনা (হামযাত)","همز",{"m":"প্ররোচনা"}],
  ["শয়তানের স্পর্শে পাগল (খাবত, ২:২৭৫)","خبط"]]},
 {name:"চালানের প্রকার",desc:"হাঁড়ি · পুতুল · কবর · পানি · আগুন · বাতাস · মাছ · পাখি · চুল · ডিম · জুতা · চাঁদ · তারা",intro:"চালানের ১২ প্রকার ও চন্দ্র-তারার চালানের নাম কুরআনে সরাসরি নেই; প্রতিটি প্রকারের সাথে সংশ্লিষ্ট শব্দ (হাঁড়ি, পুতুল/মূর্তি, কবর, মাটি, পানি, আগুন, বাতাস, মাছ, পাখি, চুল, ডিম, জুতা, চাঁদ, তারা…) যেসব আয়াতে এসেছে সেগুলো ওই প্রকারের ভাগে দেখানো হচ্ছে — এগুলো শব্দভিত্তিক সংগ্রহ, প্রকারের প্রমাণ নয়। ছবি/ফটো চালানের সাথে মেলে এমন সরাসরি শব্দ নেই; কাছাকাছি হিসেবে পুতুলের ভাগের মূর্তি-ভাস্কর্যের আয়াত দেখুন",terms:[
  ["১. হাঁড়ি/পাতিল চালান — ডেগ (কুদূর)","قدر",{"m":"ডেগ|হাঁড়ি|পাতিল"}],
  ["১. হাঁড়ি/পাতিল চালান — বড় পাত্র (জিফান)","جفن"],
  ["২. পুতুল চালান — মূর্তি/প্রতিমা","صنم"],
  ["২. পুতুল চালান — ভাস্কর্য ও আকৃতি ধারণ","مثل",{"m":"মূর্তি|ভাস্কর্য|আকৃতি ধারণ"}],
  ["৩. কবর/মাটি চালান — কবর","قبر"],
  ["৩. কবর/মাটি চালান — মাটি (তুরাব)","ترب",{"m":"মাটি"}],
  ["৪. পানি/নদী চালান — সাগর/নদী (ইয়াম্ম)","يمم",{"m":"সাগর|নদী"}],
  ["৪. পানি/নদী চালান — ডুবিয়ে দেওয়া","غرق"],
  ["৫. আগুন/চিতা চালান — পুড়িয়ে ফেলা","حرق"],
  ["৫. আগুন/চিতা চালান — ছাই","رمد",{"m":"ছাই"}],
  ["৬. বাতাস/হাওয়া চালান","روح",{"m":"বাতাস|বায়ু"}],
  ["৭. মাছ চালান","حوت"],
  ["৮. পাখি/কবুতর চালান — পাখি","طير",{"m":"পাখি"}],
  ["৮. পাখি/কবুতর চালান — পাখি দিয়ে শুভ-অশুভ লক্ষণ (তাতাইয়ুর)","طير",{"m":"মন্দভাগ্য"}],
  ["৯. ছবি/ফটো চালান — মূর্তি/প্রতিমা (আসনাম)","صنم"],
  ["৯. ছবি/ফটো চালান — ভাস্কর্য ও আকৃতি ধারণ (তামাসীল)","مثل",{"m":"মূর্তি|ভাস্কর্য|আকৃতি ধারণ"}],
  ["১০. চুল-নখ চালান — চুল","চুল",{"x":"তার চুলগুলো"}],
  ["১১. ডিম চালান","بيض",{"m":"ডিম"}],
  ["১২. পায়ের ধুলা/জুতা চালান — জুতা","نعل",{"m":"জুতা"}],
  ["চন্দ্র চালান — চাঁদ","قمر"],
  ["চন্দ্র চালান — নতুন চাঁদ (আহিল্লা)","هلل",{"m":"চাঁদ"}],
  ["তারা/জ্যোতিষীর চালান — তারকা","نجم",{"m":"তারা|তারকা|নক্ষত্র"}],
  ["তারা/জ্যোতিষীর চালান — গ্রহ-নক্ষত্র (বুরুজ)","برج",{"m":"নক্ষত্র|গ্রহ"}],
  ["তারা/জ্যোতিষীর চালান — গণক (কাহিন)","كهن",{"m":"গণক"}],
  ["তারা/জ্যোতিষীর চালান — ভাগ্য নির্ধারক তীর (আযলাম)","زلم"]]}
];
// অঙ্গ-প্রত্যঙ্গ: কুরআনে মানুষের শরীরের যে যে অঙ্গের নাম এসেছে, অঙ্গ অনুযায়ী আলাদা বিষয়। প্রতিটি [অঙ্গের নাম, আরবি রুট (তালিকায় ছোট বিবরণ), [[ভাগের শিরোনাম, সার্চের শব্দ (আরবি রুট বা বাংলা), ছাঁকনি], ...]]
// নতুন অঙ্গ যোগ করতে ORG-এ একটা অংশ বাড়ালেই হবে
const ORG=[["মাথা","رأس",[["মাথা (রা’স)","رأس",{"m":"মাথা","x":"মূলধন"}],["মাথা (রা’স) — শয়তানদের মাথা (শব্দের অন্য অর্থের রূপে)","رأس",{"m":"মূলধন","v":"37:65"}],["মাথা — মাথাব্যথা/শিরঃপীড়া (ইউসাদ্দাঊন)","صدع",{"v":"56:19"}],["মাথা — অনুবাদে অঙ্গের শব্দ আছে এমন অতিরিক্ত আয়াত","ملحقاعضاءاا",{}]]],["চুল","شعر · نصي · حلق",[["চুল","চুল",{"x":"তার চুলগুলো"}],["মাথা মুণ্ডন (হালক)","حلق",{"m":"মুণ্ডন"}],["চুল — অনুবাদে অঙ্গের শব্দ আছে এমন অতিরিক্ত আয়াত","ملحقاعضاءاب",{}]]],["কপাল","جبه · جبن · نصي",[["কপাল (জাবহা)","جبه",{"m":"কপাল"}],["কপালের পাশ (জাবীন)","جبن",{}],["কপালের সামনের অংশ (নাসিয়া)","نصي",{}]]],["চেহারা (মুখমণ্ডল)","وجه",[["চেহারা (ওয়াজহ)","وجه",{"m":"মুখ|চেহারা|মুখমন্ডল|মুখমণ্ডল|গালে","x":"মুখ ফির|মুখ ফের|মুখ ঘুর|সত্তা"}],["চেহারা (ওয়াজহ) — মানুষের মুখ (শব্দের অন্য অর্থের রূপে)","وجه",{"m":"সত্তাকে|দিক|সন্তুষ্টি","v":"2:112|4:125|12:9|12:93"}],["চেহারা — অনুবাদে অঙ্গের শব্দ আছে এমন অতিরিক্ত আয়াত","ملحقاعضاءاث",{}]]],["মুখের ভেতর (মুখগহ্বর)","فوه",[["মুখের ভেতর (ফাম/আফওয়াহ)","فوه",{"m":"মুখ"}],["মুখের ভেতর — অনুবাদে অঙ্গের শব্দ আছে এমন অতিরিক্ত আয়াত","ملحقاعضاءاج",{}]]],["জিহ্বা","لسن",[["জিহ্বা (লিসান)","لسن",{"m":"জিহ্?বা|রসনা","x":"ভাষা"}],["জিহ্বা (লিসান) — জবান (শব্দের অন্য অর্থের রূপে)","لسن",{"m":"ভাষা","v":"5:78|19:50|26:84|19:97|44:58|28:34|33:19"}]]],["ঠোঁট","شفه",[["ঠোঁট (শাফাহ)","شفه",{}]]],["দাঁত","سنن",[["দাঁত (সিন্ন)","سنن",{"m":"দাঁত"}]]],["চোখ","عين · بصر",[["চোখ (আইন)","عين",{"m":"চোখ|চক্ষু|নয়ন|দৃষ্টি|আয়তলোচনা","x":"ঝর্ণা|ঝরনা|জলাশয়|ফোয়ারা|পর্যবেক্ষণ|চাক্ষুস"}],["চোখ (আইন) — চোখ (শব্দের অন্য অর্থের রূপে)","عين",{"m":"ঝর্ণা|চাক্ষুস","v":"19:26|3:13"}],["চোখ/দৃষ্টি (বাসার)","بصر",{"p":"N","m":"চোখ|চক্ষু|দৃষ্টি|দর্শনশক্তি","x":"অন্তর্দৃষ্টি|প্রত্যক্ষ|সূক্ষ্ম|চক্ষুষ্মান|দৃষ্টিসম্পন্ন|দৃষ্টি সম্পন্ন|উজ্জ্বল|প্রসারণ"}],["চোখ/দৃষ্টি (বাসার) — আবসার (চোখসমূহ)","بصر",{"m":"অন্তর্দৃষ্টি সম্পন্নদের|সূক্ষ্মদৃষ্টি","v":"3:13|24:44|59:2|38:45"}],["চোখ — অনুবাদে অঙ্গের শব্দ আছে এমন অতিরিক্ত আয়াত","ملحقاعضاءاذ",{}]]],["কান","أذن · سمع",[["কান (উযুন)","اذن",{"m":"কান"}],["কান/শ্রবণশক্তি (সামউ)","سمع",{"m":"কান|শ্রবণশক্তি","x":"শ্রবণশীল"}],["কান/শ্রবণশক্তি (সামউ) — শোনার শক্তি","سمع",{"m":"শুনতে|শোনা|শুনার জন্য","v":"18:101|46:26|26:212|72:9"}],["কান — অনুবাদে অঙ্গের শব্দ আছে এমন অতিরিক্ত আয়াত","ملحقاعضاءار",{}]]],["নাক","أنف",[["নাক (আনফ)","انف",{"m":"নাক"}],["নাক — অনুবাদে অঙ্গের শব্দ আছে এমন অতিরিক্ত আয়াত","ملحقاعضاءاز",{}]]],["গাল","خد",[["গাল (খাদ্দ)","خدد",{"m":"গাল"}]]],["চিবুক","ذقن",[["চিবুক (যাকান)","ذقن",{}]]],["ঘাড় ও গলা","عنق · جيد · ورد",[["ঘাড়/গলা (উনুক)","عنق",{}],["গলা (জীদ)","جيد",{}],["ঘাড়ের শিরা (ওয়ারীদ)","ورد",{"m":"ঘাড়"}],["ঘাড় ও গলা — অনুবাদে অঙ্গের শব্দ আছে এমন অতিরিক্ত আয়াত","ملحقاعضاءاص",{}]]],["কণ্ঠনালী ও কণ্ঠার হাড়","حلقوم · حنجر · ترق",[["কণ্ঠনালী (হুলকুম)","حلق",{"m":"কণ্ঠনালী"}],["কণ্ঠ (হানজারা)","حنجر",{}],["কণ্ঠার হাড় (তারাকী)","ترق",{}]]],["ধমনী","وتين",[["ধমনী (ওয়াতীন)","وتن",{}],["ধমনী — অনুবাদে অঙ্গের শব্দ আছে এমন অতিরিক্ত আয়াত","ملحقاعضاءاط",{}]]],["বুক ও বক্ষ","صدر · ترائب",[["বুক/বক্ষ (সাদ্র)","صدر",{"p":"N"}],["বক্ষপিঞ্জর (তারাইব)","ترب",{"m":"বক্ষপিঞ্জর"}],["বুক ও বক্ষ — অনুবাদে অঙ্গের শব্দ আছে এমন অতিরিক্ত আয়াত","ملحقاعضاءاظ",{}]]],["অন্তর (হৃদয়)","قلب · فؤاد",[["অন্তর (কলব)","قلب",{"m":"অন্তর|হৃদয়|মন"}],["অন্তর (ফুয়াদ)","فاد",{}],["অন্তর — অনুবাদে অঙ্গের শব্দ আছে এমন অতিরিক্ত আয়াত","ملحقاعضاءاع",{}]]],["পেট","بطن",[["পেট (বাতন)","بطن",{"m":"পেট"}],["পেট — অনুবাদে অঙ্গের শব্দ আছে এমন অতিরিক্ত আয়াত","ملحقاعضاءاغ",{}]]],["পিঠ ও মেরুদণ্ড","ظهر · صلب",[["পিঠ (যাহর)","ظهر",{"m":"পিঠ|পৃষ্ঠ"}],["মেরুদণ্ড (সুলব)","صلب",{"m":"মেরুদণ্ড|ঔরস"}],["পিঠ ও মেরুদণ্ড — অনুবাদে অঙ্গের শব্দ আছে এমন অতিরিক্ত আয়াত","ملحقاعضاءاف",{}]]],["পার্শ্বদেশ","جنب",[["পার্শ্বদেশ (জানব)","جنب",{"m":"পার্শ্ব|পাশগুলো|পাশগুলোর|পাশের তার|ও পাশে তাদের"}],["পার্শ্বদেশ — অনুবাদে অঙ্গের শব্দ আছে এমন অতিরিক্ত আয়াত","ملحقاعضاءاق",{}]]],["হাত","يد · كف",[["হাত (ইয়াদ)","يدي",{}],["হাতের তালু (কাফ্‌ফ)","كفف",{"m":"হাত"}],["হাত — অনুবাদে অঙ্গের শব্দ আছে এমন অতিরিক্ত আয়াত","ملحقاعضاءاك",{}]]],["বাহু ও বগল","عضد · جناح",[["বাহু (আদুদ)","عضد",{"m":"বাহু"}],["বাহু (আদুদ) — সাহায্যকারী (বাহুরূপে)","عضد",{"m":"সাহায্যকারীরূপে"}],["বাহু/বগল (জানাহ)","جنح",{"m":"বাহু|বগল"}],["বাহু ও বগল — অনুবাদে অঙ্গের শব্দ আছে এমন অতিরিক্ত আয়াত","ملحقاعضاءال",{}]]],["আঙুল","أصبع · بنان · أنامل",[["আঙুল (ইসবা)","صبع",{}],["আঙুলের অগ্রভাগ (বানান)","بنن",{}],["আঙুলের ডগা (আনামিল)","نمل",{"m":"আঙ্গুল"}]]],["পা","رجل · قدم · ساق",[["পা (রিজল)","رجل",{"m":"(?:^|[^\\u0980-\\u09FF])পা(?:য়|গুলো|সমূহ|\\s?গুলো|\\s?সমূহ|(?![\\u0980-\\u09FF]))"}],["পা (কাদাম)","قدم",{"m":"(?:^|[^\\u0980-\\u09FF])পা(?:য়|গুলো|সমূহ|\\s?গুলো|\\s?সমূহ|(?![\\u0980-\\u09FF]))"}],["পা (কাদাম) — পদ (সত্যের পদ)","قدم",{"m":"মর্যাদা","v":"10:2"}],["পায়ের গোছা (সাক)","سوق",{"m":"পিণ্ডলী|পিন্ডলি|গোড়ালী|পাগুলোর"}],["পা — অনুবাদে অঙ্গের শব্দ আছে এমন অতিরিক্ত আয়াত","ملحقاعضاءان",{}]]],["গোড়ালি","عقب",[["গোড়ালি (আকিব)","عقب",{"m":"গোড়ালি|গোঁড়ালি|গোড়ালী"}]]],["চামড়া (ত্বক)","جلد",[["চামড়া (জিলদ)","جلد",{"m":"চামড়া|ত্বক|দেহ","x":"দোররা"}],["চামড়া — অনুবাদে অঙ্গের শব্দ আছে এমন অতিরিক্ত আয়াত","ملحقاعضاءاو",{}]]],["হাড়","عظم",[["হাড় (আযম)","عظم",{"m":"হাড়|অস্তি|মজ্জা"}],["হাড় — অনুবাদে অঙ্গের শব্দ আছে এমন অতিরিক্ত আয়াত","ملحقاعضاءاي",{}]]],["মাংস","لحم",[["মাংস (লাহম)","لحم",{}]]],["রক্ত","دم",[["রক্ত (দাম)","دمو",{}],["রক্ত — অনুবাদে অঙ্গের শব্দ আছে এমন অতিরিক্ত আয়াত","ملحقاعضاءبب",{}]]],["লজ্জাস্থান","فرج · سوأة",[["লজ্জাস্থান (ফারজ)","فرج",{"m":"লজ্জাস্থান|সতীত্ব"}],["লজ্জাস্থান (সাউআহ)","سوأ",{"m":"লজ্জাস্থান"}],["লজ্জাস্থান (সাউআহ) — মৃতদেহ আবৃত করা","سوأ",{"m":"লাশ"}]]],["গর্ভ (জরায়ু)","رحم",[["গর্ভ/জরায়ু (রাহিম)","رحم",{"m":"গর্ভ|জরায়ু"}],["গর্ভ/জরায়ু (রাহিম) — আত্মীয়তার বন্ধন (আরহাম)","رحم",{"m":"আত্মীয়তার বন্ধন|আত্মীয়দের","v":"4:1|47:22|60:3"}],["গর্ভ — অনুবাদে অঙ্গের শব্দ আছে এমন অতিরিক্ত আয়াত","ملحقاعضاءبث",{}]]],["অন্ত্র ও নাড়িভুঁড়ি","حوايا · أمعاء",[["অন্ত্র (হাওয়ায়া)","حوي",{"m":"অন্ত্র"}],["নাড়িভুঁড়ি (আমআ)","معي",{}]]],["দাড়ি","لحية",[["দাড়ি (লিহইয়া)","لحي",{}]]]];
/* অনুবাদে বিষয়ের শব্দ আছে এমন অতিরিক্ত আয়াত (data/topic-extra.json) */{const TXT=[["বদনজর","চোখ সংক্রান্ত — অনুবাদে শব্দ আছে এমন অতিরিক্ত আয়াত","ملحقموضوعاا"],["জাদু","জাদু ও জাদুকর — অনুবাদে শব্দ আছে এমন অতিরিক্ত আয়াত","ملحقموضوعاب"],["জাদু","গিঁটে ফুঁক — অনুবাদে শব্দ আছে এমন অতিরিক্ত আয়াত","ملحقموضوعات"],["জাদুর প্রকার","ছবি ও পুতুলে — অনুবাদে শব্দ আছে এমন অতিরিক্ত আয়াত","ملحقموضوعاث"],["জাদুর প্রকার","কাপড়-জামায় — অনুবাদে শব্দ আছে এমন অতিরিক্ত আয়াত","ملحقموضوعاج"],["জাদুর প্রকার","বালিশ-তোষক-বিছানায় — অনুবাদে শব্দ আছে এমন অতিরিক্ত আয়াত","ملحقموضوعاح"],["জাদুর প্রকার","চৌকাঠে ও দরজায় — অনুবাদে শব্দ আছে এমন অতিরিক্ত আয়াত","ملحقموضوعاخ"],["জাদুর প্রকার","কবরে পুঁতে রাখা — অনুবাদে শব্দ আছে এমন অতিরিক্ত আয়াত","ملحقموضوعاد"],["জাদুর প্রকার","পানিতে — অনুবাদে শব্দ আছে এমন অতিরিক্ত আয়াত","ملحقموضوعاذ"],["জাদুর প্রকার","আগুনে পোড়ানো — অনুবাদে শব্দ আছে এমন অতিরিক্ত আয়াত","ملحقموضوعار"],["জাদুর প্রকার","বিয়েতে বাধা/বন্ধ — অনুবাদে শব্দ আছে এমন অতিরিক্ত আয়াত","ملحقموضوعاز"],["জাদুর প্রকার","রিজিকে বাধা/বন্ধ — অনুবাদে শব্দ আছে এমন অতিরিক্ত আয়াত","ملحقموضوعاس"],["জাদুর প্রকার","বিদেশযাত্রায় বাধা — অনুবাদে শব্দ আছে এমন অতিরিক্ত আয়াত","ملحقموضوعاش"],["জাদুর প্রকার","বন্দি জাদু — অনুবাদে শব্দ আছে এমন অতিরিক্ত আয়াত","ملحقموضوعاص"],["জিন","জিন জাতি — অনুবাদে শব্দ আছে এমন অতিরিক্ত আয়াত","ملحقموضوعاض"],["জিন","শয়তান — অনুবাদে শব্দ আছে এমন অতিরিক্ত আয়াত","ملحقموضوعاط"],["জিন","কুমন্ত্রণা — অনুবাদে শব্দ আছে এমন অতিরিক্ত আয়াত","ملحقموضوعاظ"],["জিন","প্ররোচনা — অনুবাদে শব্দ আছে এমন অতিরিক্ত আয়াত","ملحقموضوعاع"],["চালানের প্রকার","২. পুতুল — অনুবাদে শব্দ আছে এমন অতিরিক্ত আয়াত","ملحقموضوعاغ"],["চালানের প্রকার","৩. কবর/মাটি — অনুবাদে শব্দ আছে এমন অতিরিক্ত আয়াত","ملحقموضوعاف"],["চালানের প্রকার","৪. পানি/নদী — অনুবাদে শব্দ আছে এমন অতিরিক্ত আয়াত","ملحقموضوعاق"],["চালানের প্রকার","৫. আগুন/চিতা — অনুবাদে শব্দ আছে এমন অতিরিক্ত আয়াত","ملحقموضوعاك"],["চালানের প্রকার","৬. বাতাস — অনুবাদে শব্দ আছে এমন অতিরিক্ত আয়াত","ملحقموضوعال"],["চালানের প্রকার","৭. মাছ — অনুবাদে শব্দ আছে এমন অতিরিক্ত আয়াত","ملحقموضوعام"],["চালানের প্রকার","৮. পাখি — অনুবাদে শব্দ আছে এমন অতিরিক্ত আয়াত","ملحقموضوعان"],["চালানের প্রকার","৯. ছবি — অনুবাদে শব্দ আছে এমন অতিরিক্ত আয়াত","ملحقموضوعاه"],["চালানের প্রকার","১০. চুল — অনুবাদে শব্দ আছে এমন অতিরিক্ত আয়াত","ملحقموضوعاو"],["চালানের প্রকার","তারা/জ্যোতিষীর — অনুবাদে শব্দ আছে এমন অতিরিক্ত আয়াত","ملحقموضوعاي"]];TXT.forEach(([n,lab,root])=>{const t=TOPICS.find(x=>x.name===n);if(t)t.terms.push([lab,root,{}])})}
ORG.forEach(o=>TOPICS.push({name:o[0],desc:o[1],intro:"কুরআনে “"+o[0]+"” যেসব আয়াতে এসেছে সেগুলো আরবি রুট ধরে আলাদা ভাগে দেখানো হচ্ছে; একই রুটের অন্য অর্থের শব্দ (যেমন চোখের রুটে ঝর্ণা) বাদ দেওয়া হয়েছে। সবশেষে ভাগে সার্চে “"+o[0].split(" (")[0]+"” লিখলে যা যা আসে (সমার্থক ও জোড়া শব্দসহ) সবই আছে — সার্চ আর এই পাতার মধ্যে কোনো ফারাক নেই।",terms:o[2].concat(o[0].split(" (")[0].split(" ও ").map(w=>["সার্চে আসা সব আয়াত — "+w.trim(),w.trim()]))}));
// সম্মিলিত বিষয়: বদনজর → জাদু → জিন (চালানসহ) → অঙ্গ-প্রত্যঙ্গ — প্রতিটি অঙ্গের আয়াতও এই তিনের অন্তর্ভুক্ত (অঙ্গে থাকা গিঁট/দুর্গ ভাঙার জন্য); এই ক্রমেই আয়াত, কপি ও মার্জ অডিও হয়, একই আয়াত দুবার এলে প্রথমবারেই থাকে
{const nm=n=>TOPICS.find(t=>t.name===n),T=[];
 const add=(pre,n)=>nm(n).terms.forEach(x=>T.push([pre+" — "+x[0]].concat(x.slice(1))));
 add("বদনজর","বদনজর");add("জাদু","জাদু");add("জাদু","জাদুর প্রকার");add("জিন","জিন");add("জিন (চালান)","চালানের প্রকার");
 ORG.forEach(o=>o[2].forEach(x=>T.push([ "অঙ্গ: "+o[0]+" — "+x[0]].concat(x.slice(1)))));
 TOPICS.unshift({name:"বদনজর · জাদু · জিন (সব একসাথে)",desc:"বদনজর → জাদু → জিন → প্রতিটি অঙ্গ-প্রত্যঙ্গ · মার্জ অডিও",ordered:true,intro:"ক্রম: প্রথমে বদনজর, তারপর জাদু (জাদুর প্রকারসহ), তারপর জিন (চালানের প্রকারসহ), সবশেষে শরীরের প্রতিটি অঙ্গ-প্রত্যঙ্গের আয়াত — অঙ্গে থাকা বদনজর, জাদু ও জিনের দুর্গ ভাঙার জন্য এগুলোও এর অন্তর্ভুক্ত। একই আয়াত একাধিক ভাগে এলে অডিও ও কপিতে শুধু প্রথমবারই আসে। প্রতিটি ভাগের ভেতরে আয়াত সূরার ক্রমে। এগুলো শব্দভিত্তিক সংগ্রহ।",terms:T});
 // শুধু অঙ্গ-প্রত্যঙ্গ, সব একসাথে (বদনজর/জাদু/জিন ছাড়া): প্রতিটি অঙ্গের আলাদা বিষয়ও আগের মতোই আছে
 const T2=[];ORG.forEach(o=>o[2].forEach(x=>T2.push([o[0]+" — "+x[0]].concat(x.slice(1)))));
 TOPICS.splice(1,0,{name:"অঙ্গ-প্রত্যঙ্গ (সব একসাথে)",desc:"মাথা → চুল → কপাল → চেহারা → … সব অঙ্গ · মার্জ অডিও",ordered:true,org:true,intro:"কুরআনে শরীরের যেসব অঙ্গ-প্রত্যঙ্গের নাম এসেছে সবগুলোর আয়াত একসাথে, অঙ্গের ক্রমে। প্রতিটি অঙ্গের ভাগে আয়াত সূরার ক্রমে। একই আয়াত একাধিক ভাগে এলে অডিও ও কপিতে শুধু প্রথমবারই আসে। এগুলো শব্দভিত্তিক সংগ্রহ।",terms:T2})}
// কমা দিয়ে একাধিক বিষয় (যেমন "জিনা, চুল"): প্রথমে প্রথম বিষয়ের সব আয়াত, তারপর পরের বিষয়ের; সিরিয়াল, কপি ও মার্জ অডিও সব বিষয় মিলিয়ে একসাথে
// অঙ্গ-প্রত্যঙ্গের ছাঁকনি: রুটের অন্য অর্থের শব্দ (যেমন عين = ঝর্ণা, أذن = অনুমতি) বাদ দিতে। {m: বাংলা অর্থে যা থাকতে হবে, x: যা থাকলে বাদ, p: শব্দের ধরন (N = বিশেষ্য)}
// আরবি রুটে ছাঁকনি থাকলে শুধু হুবহু সেই রুটই ধরা হয় (আংশিক মিল নয়)
const nfc=s=>String(s||"").normalize("NFC");
function applyFl(items,fl){const rg=s=>s?new RegExp(nfc(s)):null,m=rg(fl.m),x=rg(fl.x),out=[],vs=fl.v?String(fl.v).split("|"):null;
 for(const it of items){if(!it.bn&&it.sc!==100)continue;
  const src=it.bn?it.mf:it.r.forms;let mf=src.filter(f=>{const t=nfc(f.m);return(!m||m.test(t))&&(!x||!x.test(t))&&(!fl.p||f.p===fl.p)});
  /* v: শুধু নির্দিষ্ট আয়াত(গুলো) ("সূরা:আয়াত|…") — রূপের বাকি আয়াত বাদ */
  if(vs)mf=mf.map(f=>({...f,refs:f.refs.filter(r=>vs.includes(r.split(":").slice(0,2).join(":")))})).filter(f=>f.refs.length);
  if(mf.length)out.push({r:it.r,sc:it.bn?it.sc:80,mf,bn:it.bn,loose:it.loose})}
 return out}
// বিষয়ের তালিকায় আয়াত সংখ্যা: runMulti-র মতো একই নিয়মে (সার্চ + ছাঁকনি) গোনা হয়, একই আয়াত একবারই
const TSET=new Map();
function topicSet(t){const u=new Set();for(const pp of t.terms){const t0=typeof pp==="string"?pp:pp[1],q=nz(t0),isBn=!q&&/[\u0980-\u09FF]/.test(t0);let items=[];
  if(isBn){if(t0.length>=2)items=searchBn(t0)}else if(q){if(q.length>=2)items=search(q)}
  const fl=typeof pp==="string"?null:pp[2];if(fl&&items.length)items=applyFl(items,fl);
  items.forEach(it=>[...lst(it,it.sc===100)].forEach(f=>f.refs.forEach(r=>u.add(r.split(":").slice(0,2).join(":")))))}return u}
async function fillCounts(cnt){try{await loadRoots()}catch(e){cnt.forEach(c=>c[1].textContent="");return}
 for(const [t,n] of cnt){if(t.ordered)continue;if(!TSET.has(t.name)){try{TSET.set(t.name,topicSet(t))}catch(e){TSET.set(t.name,new Set())}await new Promise(r=>setTimeout(r))}n.textContent=bn2(TSET.get(t.name).size)+" আয়াত"}
 for(const [t,n] of cnt)if(t.ordered){const u=new Set();TOPICS.forEach(x=>{if(!x.ordered&&(!t.org||ORG.some(o=>o[0]===x.name))&&TSET.has(x.name))TSET.get(x.name).forEach(k=>u.add(k))});n.textContent=bn2(u.size)+" আয়াত"}}
async function runMulti(parts,out,info,intro,ordered){
 await loadRoots();
 const intros=intro?[intro]:[];
 const G=[];
 for(const pp of parts){const t0=typeof pp==="string"?pp:pp[1],lab=typeof pp==="string"?pp:pp[0],t=t0,q=nz(t),isBn=!q&&/[\u0980-\u09FF]/.test(t);let items=[],note="";
  if(isBn){if(t.length<2)note="কমপক্ষে ২টি অক্ষর লিখুন";else items=searchBn(t)}
  else if(q){if(q.length<2)note="কমপক্ষে ২টি হরফ লিখুন";else items=search(q)}
  else note="বোঝা যায়নি";
  {const fl=typeof pp==="string"?null:pp[2];if(fl&&items.length)items=applyFl(items,fl)}
  G.push({t:lab,items,note})}
 const ex=it=>it.sc===100,fl=it=>[...lst(it,ex(it))].sort((a,b)=>b.refs.length-a.refs.length);
 if(!G.some(g=>g.items.length)){info.textContent="কিছু পাওয়া যায়নি — বানান বদলে বা কম লিখে দেখুন";return}
 const key=r=>r.split(":").slice(0,2).join(":"),all=new Set();let o=0;
 G.forEach(g=>{const u=new Set();g.items.forEach(it=>fl(it).forEach(f=>f.refs.forEach(r=>{o++;u.add(key(r));all.add(key(r))})));g.u=u.size});
 SB.set(all);
 let ORD=null;
 if(ordered){const seen=new Set();ORD=[];G.forEach(g=>{const u=new Set();g.items.forEach(it=>fl(it).forEach(f=>f.refs.forEach(r=>u.add(key(r)))));[...u].filter(k=>!seen.has(k)).map(k=>k.split(":").map(Number)).sort((x,y)=>x[0]-y[0]||x[1]-y[1]).forEach(x=>{seen.add(x[0]+":"+x[1]);ORD.push(x)})})}
 info.textContent="সর্বমোট "+bn2(o)+"টি ফলাফল"+(o>all.size?" ("+bn2(all.size)+"টি আয়াত)":"")+" · "+G.map(g=>"“"+g.t+"” "+(g.u?bn2(g.u)+"টি আয়াত":"পাওয়া যায়নি")).join(" · ");
 
 allCopy(info,G.flatMap(g=>g.items.flatMap(it=>lst(it,ex(it)))),ORD);
 let bud=60;
 G.forEach(g=>{
  out.appendChild(els("div","margin:16px 0 6px;padding:6px 12px;border-radius:10px;font-weight:700;background:color-mix(in srgb,var(--primary) 14%,transparent);color:var(--primary)","“"+g.t+"” — "+(g.u?bn2(g.u)+"টি আয়াত":(g.note||"কিছু পাওয়া যায়নি"))));
  g.items.forEach(it=>{const c=card(it,ex(it));out.appendChild(c);if(bud>0){c.querySelector(".rs-rh").click();bud-=Math.min(vset(lst(it,ex(it))).o,24)}})})}
/* ───── হোমের প্রতিটি লাইনের "অডিও" বোতাম: রেসপন্স ডায়াগনোসিস / ট্রিটমেন্ট — ওই ক্যাটাগরির সব আয়াত এক ফাইলে (মার্জ অডিও)।
   ডাউনলোডের নাম window.__sq থেকে আসে (যেমন "রেসপন্স ডায়াগনোসিস বদনজর" → রেসপন্স_ডায়াগনোসিস_বদনজর.mp3); লুকানো ডাউনলোড বোতাম mergeAudio নিজেই বসায়। ───── */
async function topicKeys(topic){
 await loadRoots();const key=r=>r.split(":").slice(0,2).join(":"),seen=new Set(),out=[];
 for(const pp of topic.terms){const t=typeof pp==="string"?pp:pp[1],q=nz(t),isBn=!q&&/[\u0980-\u09FF]/.test(t);let items=[];
  if(isBn){if(t.length>=2)items=searchBn(t)}else if(q&&q.length>=2)items=search(q);
  {const f=typeof pp==="string"?null:pp[2];if(f&&items.length)items=applyFl(items,f)}
  const u=new Set();items.forEach(it=>[...lst(it,it.sc===100)].forEach(f=>f.refs.forEach(r=>u.add(key(r)))));
  [...u].filter(k=>!seen.has(k)).map(k=>k.split(":").map(Number)).sort((x,y)=>x[0]-y[0]||x[1]-y[1]).forEach(x=>{seen.add(x[0]+":"+x[1]);out.push(x)})}
 return out}
/* প্রতিক্রিয়া/চিকিৎসার হোম-অডিও ও PDF-এর আয়াত-তালিকা এখন সাতটি অক্ষের চার্ট (axes.js) থেকে: প্রতিক্রিয়া = প্রতিটি বাটনের শুধু মৌলিক আয়াত (শরীরে বাটনে এর পর প্রতিটি অঙ্গের একটি মূল আয়াত), চিকিৎসা = প্রতিটি বাটনের সংশ্লিষ্ট সব আয়াত; cat = বদনজর | জাদু | জিন | সব (তিন চার্ট পরপর) */
const AXSLUG={"বদনজর":"nazar","জাদু":"jadu","জিন":"jin","সব":""};
async function axList(kind,cat){for(let i=0;i<80&&!window.__drAxList;i++)await new Promise(r=>setTimeout(r,250));if(!window.__drAxList)throw new Error("noax");return window.__drAxList(kind,AXSLUG[cat]||"")}
const respKeys=cat=>axList("resp",cat),treatKeys=cat=>axList("treat",cat);
async function bodyKeys(file){const D=await dgFetch(file),seen=new Set(),out=[];D.groups.forEach(g=>g.cats.forEach(c=>c.keys.forEach(k=>{const id=k.s+":"+k.a;if(!seen.has(id)){seen.add(id);out.push(mkList([[k.s,k.a]],"dg|"+dgId(file,g,c))[0])}})));return out}
const XKEYS=new Map();window.__drXKeys=(c,l)=>XKEYS.set(c,l);
/* সাতটি অক্ষের চার্টে "অবস্থান → শরীরে" ঘরের অডিওর জন্য: দৈনন্দিন রুকইয়াহর "শারীরিক → অঙ্গভিত্তিক" তালিকার ক্রমে প্রতিটি অঙ্গ ও তার আয়াত ([{name,keys}]) */
/* দৈনন্দিন রুকইয়াহ কার্ড: শারীরিক/মানসিক × অঙ্গভিত্তিক/রোগভিত্তিক — প্রতিটি গ্রুপের আইটেম (অঙ্গ বা রোগ) ক্রমানুসারে [{name,keys}]; PDF ও লাইভ অডিও একই ক্রমে */
const GRPN={"শারীরিক অঙ্গভিত্তিক":"শারীরিক অঙ্গ","শারীরিক রোগভিত্তিক":"শারীরিক রোগ","মানসিক অঙ্গভিত্তিক":"মানসিক অঙ্গ","মানসিক রোগভিত্তিক":"মানসিক সমস্যা"},GRPP={},GRPC={"শারীরিক ও মানসিক অঙ্গভিত্তিক":["শারীরিক অঙ্গভিত্তিক","মানসিক অঙ্গভিত্তিক"],"শারীরিক ও মানসিক রোগভিত্তিক":["শারীরিক রোগভিত্তিক","মানসিক রোগভিত্তিক"]};
window.__drGroupItems=cat=>{if(GRPC[cat])return GRPP[cat]||(GRPP[cat]=Promise.all(GRPC[cat].map(c=>window.__drGroupItems(c))).then(arr=>{const out=[],ix={};arr.forEach(a=>a.forEach(it=>{if(ix[it.name]!=null){out[ix[it.name]].keys=out[ix[it.name]].keys.concat(it.keys)}else{ix[it.name]=out.length;out.push({name:it.name,keys:it.keys.slice()})}}));return out}).catch(e=>{delete GRPP[cat];throw e}));const pre=GRPN[cat];if(!pre)return Promise.resolve([]);
 return GRPP[cat]||(GRPP[cat]=(async()=>{if(!window.__drXReg)throw new Error("noreg");const cats=await window.__drXReg(),out=[];
  for(const c of cats){if(c.indexOf(pre+"|")!==0)continue;const v=XKEYS.get(c),keys=typeof v==="function"?await v():(v||[]);if(keys.length)out.push({name:c.slice(pre.length+1),keys})}return out})().catch(e=>{delete GRPP[cat];throw e}))};
const groupKeys=cat=>window.__drGroupItems(cat).then(items=>{const seen=new Set(),out=[];items.forEach(it=>it.keys.forEach(k=>{const i=k[0]+":"+k[1];if(!seen.has(i)){seen.add(i);out.push(k)}}));return out});
let ORGP=null;window.__drOrgans=()=>ORGP||(ORGP=(async()=>{const out=[];for(const o of ORG){const t=TOPICS.find(x=>x.name===o[0]);if(!t)continue;const keys=await topicKeys(t);let base=null;/* অঙ্গের মূল (মৌলিক) আয়াত: অঙ্গের প্রধান (প্রথম) শব্দ-রুটে সরাসরি মেলা আয়াতগুলোর মধ্যে কুরআনের ক্রমে প্রথমটি; না মিললে অঙ্গের তালিকার প্রথম আয়াত */try{const k1=await topicKeys({terms:[o[2][0]]});base=k1[0]||null}catch(e){}out.push({name:o[0],keys,base:base||keys[0]||null})}return out})().catch(e=>{ORGP=null;throw e}));
const homeKeys=(kind,cat)=>kind==="x"&&(GRPN[cat]||GRPC[cat])?groupKeys(cat):kind==="x"?Promise.resolve().then(()=>{const v=XKEYS.get(cat);return typeof v==="function"?v():(v||[])}):kind==="resp"?respKeys(cat):kind==="phys"?bodyKeys(DISEASE.file):kind==="ment"?bodyKeys(MENTAL.file):treatKeys(cat);
const homeTitle=(kind,cat)=>{const c=String(cat==null?"":cat),all=c==="সব"?"বদনজর জাদু জিন":c;
 if(kind==="x"&&GRPC[c])return c.replace("শারীরিক ও মানসিক ","")+" চিকিৎসা";
 if(kind==="x"){if(/^বাধা\|/.test(c))return c.slice(5).replace(/ · সম্পূর্ণ আমল$/,"").replace(/ · /g," ");if(/^(শারীরিক রোগ|মানসিক সমস্যা)\|/.test(c))return c.split("|").slice(1).join(" ");return c.replace("|"," ")}
 if(kind==="sym")return"সিমটম ডায়াগনোসিস "+all;
 if(kind==="resp")return"প্রতিক্রিয়া ভিত্তিক রোগ নির্ণয় "+all;
 if(kind==="treat")return"চিকিৎসা "+all;
 if(kind==="phys"||kind==="ment"){const w=kind==="phys"?"শারীরিক":"মানসিক";return"দৈনন্দিন রুকইয়াহ "+((c===""||c==="সব"||c==="দৈনন্দিন")?w:c)}
 return c||"ডেইলি রুকইয়াহ"};
/* পুনরাবৃত্তি: রেসপন্স ডায়াগনোসিস — প্রতিটি আয়াত ১১ বার, পুরো সেট ৩ বার; ট্রিটমেন্ট — প্রতিটি আয়াত ৩ বার, সেট ১ বার */
const SFX_R=" · প্রতিক্রিয়া",SFX_T=" · চিকিৎসা";
const homeRep=(kind,cat)=>kind==="x"&&/^বাধা\|/.test(String(cat))?{rep:21,set:1}:kind==="x"&&/^চিকিৎসা ·/.test(String(cat))?{rep:1,set:1}:kind==="resp"?{rep:11,set:1}:kind==="treat"?{rep:1,set:1}:kind==="x"&&String(cat).endsWith(SFX_R)?{rep:11,set:1}:kind==="x"&&String(cat).endsWith(SFX_T)?{rep:1,set:1}:kind==="x"&&/^অক্ষ /.test(String(cat))?{rep:3,set:1}:{rep:11,set:1};/* শারীরিক/মানসিক (অঙ্গ, রোগ, সব): প্রতিটি আয়াত ১১ বার, সেট একবার */
window.__drSfx={resp:SFX_R,treat:SFX_T};
/* অঙ্গের অডিওর নিয়ম: প্রতিটি অঙ্গ মোট ১১ আয়াত-পাঠ। অঙ্গের আয়াত ১১টি বা বেশি হলে প্রতিটি একবার (রিপিট নেই); ১১টির কম হলে ১১ পূর্ণ করতে ভাগ করে রিপিট (যেমন ২টি আয়াত = ৫ + ৬ বার)। পুরো সেট একবারই */
const ORGCAT=c=>/^(শারীরিক|মানসিক)( ও মানসিক)? অঙ্গ/.test(String(c));
let ORGR=null;const loadOrgR=()=>ORGR?Promise.resolve(ORGR):rsFetch(BASE+"organ-ranges.json?v=3").then(j=>ORGR=j||{}).catch(()=>ORGR={});window.__drOrgRL=loadOrgR;loadOrgR();
/* শারীরিক→অঙ্গভিত্তিক: আয়াতের শুধু মার্ক-করা অংশ (data/organ-ranges.json, কাট audio-cuts.json-এ); না থাকলে পুরো আয়াত */
const orgSeg=(k,rep)=>{const r=ORGR&&ORGR[k[0]+":"+k[1]];return r&&r.length?r.map(p=>[k[0],k[1],rep,p[0],p[1]]):[[k[0],k[1],rep]]};
const orgRep=keys=>{const sn=new Set(),u=[];keys.forEach(k=>{const i=k[0]+":"+k[1];if(!sn.has(i)){sn.add(i);u.push(k)}});const n=u.length;if(!n)return u;if(n>=11)return u.flatMap(k=>orgSeg(k,1));const b=Math.floor(11/n),x=11%n;return u.flatMap((k,i)=>orgSeg(k,b+(i>=n-x?1:0)))};
window.__drOrgRep=orgRep;
const orgList=async cat=>{await loadOrgR();if(GRPN[cat]||GRPC[cat]){const items=await window.__drGroupItems(cat);return items.flatMap(it=>orgRep(it.keys))}const v=XKEYS.get(cat);return orgRep(typeof v==="function"?await v():(v||[]))};

/* PDF আগে থেকে বানানো থাকে (হোম খোলার কিছুক্ষণ পর ব্যাকগ্রাউন্ডে); বোতাম চাপলে সাথে সাথে পড়া ও ডাউনলোড */
/* ===== স্থায়ী ভাণ্ডার: একবার বানানো অডিও/PDF ফোনের ভেতরে (Cache Storage) জমা থাকে। অ্যাপ বন্ধ করে আবার খুললেও আর নতুন করে বানাতে হয় না — বোতাম চাপলেই সাথে সাথে। কোড/তালিকা বদলালে PREV বাড়ালে পুরনোগুলো মুছে নতুন করে বানায়। ===== */
/* বিল্ড-নম্বর: APK বিল্ডে CI "__BUILD_ID__"-র জায়গায় রান-নম্বর বসায়; ওয়েবে/স্থানীয়ে নম্বর না বসলে স্ক্রিপ্টের ?v= নম্বর। প্রতি নতুন বিল্ডে জমানো অডিও/PDF-এর ভাণ্ডারের নাম বদলে যায়, তাই সব নতুন করে তৈরি হয় */
const BLD=(()=>{const b="__BUILD_ID__";if(b.charAt(0)!=="_")return b;try{const m=((document.currentScript&&document.currentScript.src)||"").match(/[?&]v=(\d+)/);return m?m[1]:"0"}catch(e){return"0"}})();
const EDV=(()=>{try{return localStorage.getItem("drEdV")||""}catch(e){return""}})(),PREV="p36"+EDV+"b"+BLD,PREC="dr-pre-"+PREV; /* মালিকের সম্পাদনা (✂ কাস্টমাইজ) বদলালে drEdV বদলায় — তাই জমানো অডিও/PDF নতুন করে তৈরি হয় */
const preUrl=(t,k)=>"https://dr.local/pre/"+t+"/"+encodeURIComponent(k);
const PRE={
 async get(t,k){try{const c=await caches.open(PREC),r=await c.match(preUrl(t,k));if(!r)return null;const m=await c.match(preUrl(t,k)+"/meta");let meta={};try{meta=m?await m.json():{}}catch(e){}return{blob:await r.blob(),meta}}catch(e){return null}},
 async put(t,k,blob,meta){try{const c=await caches.open(PREC);await c.put(preUrl(t,k)+"/meta",new Response(JSON.stringify(meta||{}),{headers:{"Content-Type":"application/json"}}));await c.put(preUrl(t,k),new Response(blob,{headers:{"Content-Type":blob.type||"application/octet-stream"}}))}catch(e){console.error("pre-put",e)}},
 async gc(){try{for(const n of await caches.keys())if(n.indexOf("dr-pre-")===0&&n!==PREC)await caches.delete(n)}catch(e){}}
};
PRE.gc();try{navigator.storage&&navigator.storage.persist&&navigator.storage.persist()}catch(e){}
window.__drPre=PRE;
const audKey=k=>k+"|"+spdOf();
/* ভাণ্ডার থেকে ফেরত আসা অডিও-ফাইল একটি <audio>-তে বসিয়ে দেয় (mergeAudio-র ফলের মতোই, যাতে বাকি কোড একই থাকে) */
const SHSVG='<svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M18 16.1c-.76 0-1.44.3-1.96.77L8.91 12.7c.05-.23.09-.46.09-.7s-.04-.47-.09-.7l7.05-4.11c.54.5 1.25.81 2.04.81 1.66 0 3-1.34 3-3s-1.34-3-3-3-3 1.34-3 3c0 .24.04.47.09.7L8.04 9.81C7.5 9.31 6.79 9 6 9c-1.66 0-3 1.34-3 3s1.34 3 3 3c.79 0 1.5-.31 2.04-.81l7.12 4.16c-.05.21-.08.43-.08.65 0 1.61 1.31 2.92 2.92 2.92 1.61 0 2.92-1.31 2.92-2.92s-1.31-2.92-2.92-2.92z"/></svg>';
const DLSVG='<svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M5 20h14v-2H5v2zM19 9h-4V3H9v6H5l7 7 7-7z"/></svg>';
/* গোল আইকন-বোতাম (শেয়ার/ডাউনলোড): সব জায়গায় একই চেহারা */
const iconBtn=(svg,label,fn)=>{const b=document.createElement("button");b.type="button";b.title=label;b.setAttribute("aria-label",label);b.style.cssText="flex:none;width:42px;height:42px;border-radius:50%;border:0;background:var(--primary);color:#fff;display:inline-flex;align-items:center;justify-content:center;cursor:pointer;padding:0";b.innerHTML=svg;b.onclick=fn;return b};
const fileNm=(t,ext)=>(String(t||"file").trim().replace(/[\\\/:*?"<>|\u0000-\u001f]+/g,"-").replace(/\s+/g," ").replace(/^[-_.]+|[-_.]+$/g,"").slice(0,60)||"ডেইলি রুকইয়াহ")+"."+ext;
/* ভাণ্ডার থেকে ফেরত আসা অডিও-ফাইল: mergeAudio-র ফলের মতোই [প্লেয়ার | ⬇ | শেয়ার] সারি */
const preAudioInto=(out,blob,name)=>{out.textContent="";const nm=fileNm(name,"mp3"),au=document.createElement("audio");au.controls=true;au.src=URL.createObjectURL(blob);au.style.cssText="flex:1 1 0;min-width:0;width:100%;margin:0";
 const row=els("div","display:flex;align-items:center;gap:8px;margin-top:8px");nameAudio(au,au.src,nm);row.append(au,iconBtn(SHSVG,"শেয়ার",()=>shareBlob(blob,nm)));out.append(row,hiddenDl(au.src,nm));return au};
const HPDF=new Map();
async function prePdfGet(k){const h=await PRE.get("pdf",k);if(!h||!h.blob)return null;const m=h.meta||{},lens=m.lens||[];
 const r={pdf:h.blob,nm:m.nm||"ডেইলি রুকইয়াহ.pdf",N:m.N||lens.length,cached:true};
 if(lens.length)r.imgsP=async()=>{const g=await PRE.get("img",k);if(!g||!g.blob)return[];const ab=await g.blob.arrayBuffer(),out=[];let o=0;for(const n of lens){out.push(new Uint8Array(ab,o,n));o+=n}return out};
 return r}
async function prePdfPut(k,r){if(!r||!r.pdf)return;try{const lens=(r.imgs||[]).map(u=>u.length);if(lens.length)await PRE.put("img",k,new Blob(r.imgs,{type:"application/octet-stream"}),{});await PRE.put("pdf",k,r.pdf,{nm:r.nm,N:r.N,lens})}catch(e){console.error(e)}}
function homePdf(kind,cat,say){const td=kind==="x"?TDOC.get(cat):null,k=kind+"|"+cat+(td?"|"+tHash(JSON.stringify(td)):"");let e=HPDF.get(k);
 if(!e){e={say:()=>{}};e.p=(async()=>{const hit=await prePdfGet(k);if(hit){e.cached=true;return hit}let r;if(td)r=await textPdfBuild(td,homeTitle(kind,cat),t=>e.say(t));else if(kind==="sym")r=await symPdfBuild(cat,t=>e.say(t));else{const list=await homeKeys(kind,cat).then(l=>{const sn=new Set();return l.filter(k=>{const i=k[0]+":"+k[1];if(sn.has(i))return false;sn.add(i);return true})});if(!list.length)throw new Error("empty");r=await ayatPdfBuild(list,homeTitle(kind,cat),t=>e.say(t))}prePdfPut(k,r);return r})().catch(err=>{HPDF.delete(k);throw err});HPDF.set(k,e)}
 if(say)e.say=say;return e.p}
/* জোড়া অডিওও আগে থেকে বানানো থাকে: ফোনে অফলাইন অডিও নামানো থাকলে (সব আয়াত) ব্যাকগ্রাউন্ডে প্রতিটি ক্যাটাগরির ফাইল জোড়া হয়ে বসে; বোতাম চাপলে সাথে সাথে বাজে ও ডাউনলোড/শেয়ার করা যায় */
const HAUD=new Map();
function homeAudio(kind,cat,say){const k=kind+"|"+cat+(mkSig()?"|m"+mkSig():"");let e=HAUD.get(k);
 if(!e){e={say:()=>{},out:el("div")};e.p=(async()=>{const{rep,set}=homeRep(kind,cat);e.rep=rep;e.set=set;const oc=kind==="x"&&ORGCAT(cat),ak="v3|"+(oc?"v2|"+k:k);const hit=await PRE.get("aud",audKey(ak));if(hit&&hit.blob&&hit.blob.size>2048){e.n=(hit.meta&&hit.meta.n)||0;preAudioInto(e.out,hit.blob,homeTitle(kind,cat));e.cached=true;e.done=true;return e}
   const list=oc?await orgList(cat):await homeKeys(kind,cat);if(!list.length)throw new Error("empty");e.n=list.length;const st={};
   await mergeAudio(list,e.out,t=>e.say(t),{rep,set,memo:true,noplay:true,name:homeTitle(kind,cat),stat:st});e.done=true;
   try{const a=e.out.querySelector("audio");if(a&&st.ok&&!st.bad){const b=await(await fetch(a.src)).blob();if(b.size>2048)PRE.put("aud",audKey(ak),b,{n:list.length})}}catch(x){console.error(x)}return e})().catch(err=>{HAUD.delete(k);throw err});HAUD.set(k,e)}
 if(say)e.say=say;return e}
let HPRE=false;
/* তৈরির অগ্রগতি: স্ক্রিনে ছোট লাইভ সূচক + ফোনের নোটিফিকেশন (মিনিমাইজ করলেও দেখা যায়, অ্যাপ জেগে থাকে) */
const PB={d:0,t:0,last:0,on:false,el:null};
function pbPaint(force){const now=Date.now();if(!force&&now-PB.last<1500)return;PB.last=now;const tx="⚙ অডিও ও PDF তৈরি হচ্ছে "+bn2(PB.d)+"/"+bn2(PB.t);
 try{if(!PB.el){PB.el=els("div","position:fixed;left:6px;bottom:calc(54px + env(safe-area-inset-bottom,0px));z-index:9998;pointer-events:none;background:var(--primary);color:#fff;font-size:10px;font-weight:700;line-height:1.3;padding:1px 8px;border-radius:10px;opacity:.85");document.body.appendChild(PB.el)}PB.el.hidden=!PB.on;PB.el.textContent=tx}catch(e){}
 try{const np=NAO();if(np&&np.prebuild)np.prebuild({on:PB.on,text:tx}).catch(()=>{})}catch(e){}}
window.__drPreAdd=n=>{PB.t+=n;pbPaint()};window.__drPreTick=()=>{PB.d++;pbPaint()};
/* আগে থেকে (ব্যাকগ্রাউন্ডে) PDF/অডিও বানানো বন্ধ — অ্যাপ ধীর/হ্যাং হচ্ছিল। এখন বোতাম চাপলেই তৈরি হয়; আগে বানানো জমা-থাকা ফাইল থাকলে সেটাই কাজে লাগে। */
window.__drHomePrebuild=async()=>{return;if(HPRE)return;HPRE=true;PB.on=true;pbPaint(true);try{await prebuildAll()}catch(e){console.error(e)}finally{PB.on=false;PB.d=PB.t;pbPaint(true)}};
async function prebuildAll(){
 /* অফলাইন অডিও সম্পূর্ণ কি না: অ্যান্ড্রয়েডে নেটিভ সার্ভিসের স্ট্যাটাস, না হলে Cache-এর সংখ্যা। সম্পূর্ণ না হলে অডিও আগে-থেকে বানানো হয় না (নেটে ডেটা খরচ এড়াতে); PDF তবু বানানো হয়। */
 let offReady=false;
 for(let t=0;t<40&&!offReady;t++){
  try{const np=NAO();if(np){const r=await np.status();offReady=r.done>=r.total}else offReady=offOn()&&(await offCount())>=OFFN}catch(e){}
  if(!offReady)break}
 /* বদনজর/জাদু/জিন চার্টের হেডিং-অডিও (সব ঘর এক ফাইলে) সবার আগে ব্যাকগ্রাউন্ডে তৈরি */
 try{window.__drAxPre&&await window.__drAxPre()}catch(e){console.error(e)}
 window.__drPreAdd(12);
 for(const cat of["বদনজর","জাদু","জিন","সব"])for(const kind of["sym","resp","treat"]){
  let hot=false;
  try{const r=await homePdf(kind,cat);hot=!!(r&&r.cached)}catch(e){console.error(e)}
  if(kind!=="sym"){try{const ae=await homeAudio(kind,cat).p;if(!ae.cached)hot=false}catch(e){console.error(e);hot=false}}
  window.__drPreTick();if(!hot)await new Promise(r=>setTimeout(r,300))}
 /* শারীরিক/মানসিক পাতার প্রতিটি অঙ্গ ও রোগের PDF ও জোড়া অডিওও একইভাবে আগে থেকে বানানো থাকে */
 let xs=[];try{xs=window.__drXReg?await window.__drXReg():[]}catch(e){console.error(e)}
 window.__drPreAdd(xs.length);
 for(const cat of xs){
  let hot=false;
  try{const r=await homePdf("x",cat);hot=!!(r&&r.cached)}catch(e){console.error(e)}
  try{const ae=await homeAudio("x",cat).p;if(!ae.cached)hot=false}catch(e){console.error(e);hot=false}
  window.__drPreTick();if(!hot)await new Promise(r=>setTimeout(r,300))}
 for(const k of["বদনজর","জাদু","জিন"]){const n=window.__drGitCount?window.__drGitCount(k):1;window.__drPreAdd(n);for(let i=0;i<n;i++){try{await window.__drGitAudio(k,i?String(i-1):"").p}catch(e){console.error(e)}window.__drPreTick();await new Promise(r=>setTimeout(r,300))}}}
/* ===== অডিও/PDF বাটন: পাতার সাজ একটুও বদলায় না। তৈরির অগ্রগতি নিচে ভাসমান একটি বক্সে (dock) দেখায়; তৈরি হলে নিজে ডাউনলোড হয়, বক্সে শেয়ার/প্লেয়ার/(PDF-এ) দেখার বোতাম থাকে ===== */
const dockEl=()=>{let d=document.getElementById("drDock");if(!d){d=els("div","position:fixed;left:8px;right:8px;bottom:calc(68px + env(safe-area-inset-bottom,0px));z-index:9999;background:var(--card-bg,#fff);border:1.5px solid var(--primary);border-radius:14px;box-shadow:0 6px 24px rgba(0,0,0,.28);padding:10px 12px;max-height:68vh;overflow:auto");d.id="drDock";document.body.appendChild(d)}return d};
const dockOpen=title=>{const d=dockEl();d.hidden=false;d.textContent="";const hd=els("div","display:flex;align-items:center;gap:8px;margin-bottom:4px"),t=els("div","flex:1;min-width:0;font-weight:800;color:var(--primary);font-size:14px",title||""),x=mkBtn("✕",()=>{d.hidden=true;d.textContent=""});x.style.cssText+=";flex:none;margin:0;padding:2px 10px;width:auto";hd.append(t,x);const n=els("div","font-size:13px;color:var(--text-muted);margin:2px 0"),body=el("div");d.append(hd,n,body);return{n,body}};
const dockName=(cat,kind)=>String(homeTitle(kind,cat)||"").trim().replace(/[\\\/:*?"<>|\u0000-\u001f]+/g,"-").replace(/\s+/g," ").replace(/^[-_.\s]+|[-_.\s]+$/g,"").slice(0,60).trim()||"ডেইলি রুকইয়াহ";
window.__drDockSave=async(kind,cat,job,ttl)=>{const title=ttl||String(cat||"").split("|").pop().trim(),ctx=dockOpen(title),isP=kind==="pdf";ctx.n.textContent="⏳ প্রস্তুত হচ্ছে…";
 let r;try{r=await job(t=>{ctx.n.textContent=t})}catch(e){console.error(e);ctx.n.textContent=/empty/.test(String(e&&e.message))?"এখানে এখনো কিছু যোগ করা হয়নি":(isP?"PDF বানানো যায়নি":"অডিও তৈরি করা যায়নি")+" — ইন্টারনেট দেখে আবার চেষ্টা করুন";return}
 const {blob,name}=r;ctx.n.textContent=isP?"✅ PDF তৈরি — নিচে পড়ুন; ডাউনলোড বা শেয়ার চাইলে বোতাম চাপুন":"✅ অডিও তৈরি — বাজছে";
 /* নিজে থেকে ডাউনলোড হয় না: ডাউনলোড শুধু ⬇ চাপলে */
 const dl=iconBtn(DLSVG,"ডাউনলোড",async()=>{try{await saveBlob(blob,name);ctx.n.textContent="✅ ডাউনলোড হয়েছে — "+name}catch(e){console.error(e);ctx.n.textContent="⚠ ডাউনলোড হয়নি"}}),sh=iconBtn(SHSVG,"শেয়ার",()=>shareBlob(blob,name));
 if(isP&&(r.imgs||r.imgsP)){const row=els("div","display:flex;align-items:center;gap:8px;margin:6px 0");row.append(els("div","flex:1;font-size:13px;color:var(--text-muted)",name),dl,sh);
  const pg=els("div","max-height:52vh;overflow:auto;border:1px solid var(--border-light);border-radius:10px;background:#fff;margin-top:6px");ctx.body.append(row,pg);
  try{const arr=r.imgs||(await r.imgsP());arr.forEach(u8=>{const im=document.createElement("img");im.loading="lazy";im.style.cssText="display:block;width:100%;height:auto";im.src=URL.createObjectURL(new Blob([u8],{type:"image/jpeg"}));pg.appendChild(im)})}catch(e){console.error(e);pg.textContent="পাতা দেখানো যায়নি — ⬇ চাপলে ফাইল পাবেন"}}
 else{const au=document.createElement("audio");au.controls=true;au.src=URL.createObjectURL(blob);au.style.cssText="flex:1 1 0;min-width:0;width:100%;margin:0";const row=els("div","display:flex;align-items:center;gap:8px;margin-top:8px");nameAudio(au,au.src,name);row.append(au,sh);ctx.body.append(row,hiddenDl(au.src,name));au.play().catch(()=>{})}};
const PDFC=new Map();
window.__drHomePdf=(kind,cat,host)=>{const key=kind+"|"+cat;return window.__drDockSave("pdf",cat,async note=>{let r=PDFC.get(key);if(!r){r=await homePdf(kind,cat,t=>note(t));PDFC.set(key,r)}return{blob:r.pdf,name:fileNm(homeTitle(kind,cat),"pdf"),imgs:r.imgs,imgsP:r.imgsP}},homeTitle(kind,cat))};
/* অডিও: চাপলেই সাথে সাথে বাজে (আয়াত একটার পর একটা, নির্ধারিত পুনরাবৃত্তিসহ); পাশাপাশি পেছনে একটি ফাইল জোড়া হয় — তৈরি হলে নিচে প্লেয়ার, শেয়ার ও ডাউনলোড আসে */
/* একটি হেডিংয়ের সব ঘরের আয়াত একটাই অডিও ফাইলে (প্রতিটি ঘরের আয়াত পরপর, প্রতিটি ৩ বার); cb তে প্রতিটি আয়াতের শেষ-সময় (সেকেন্ড) আসে, যাতে বাজার সময় কোন ঘর চলছে বোঝা যায় */
const AXM=new Map(); /* আয়াত→এনকোড-করা MP3 টুকরো: ঘর, সারি ও হেডিংয়ের অডিও একই আয়াত বারবার এনকোড করে না */
window.__drGroupAudio=async(list,out,note,name,cb,rep)=>{const sg=mkSig(),k=audKey((/অঙ্গভিত্তিক/.test(String(name))?"g2|":"g|")+"v3|"+name+(sg?"|m"+sg:"")),hit=await PRE.get("aud",k);
 if(hit&&hit.blob&&hit.blob.size>2048&&hit.meta&&hit.meta.marks){preAudioInto(out,hit.blob,name);try{cb&&cb(hit.meta.marks)}catch(e){}return}
 let marks=null;const st={};await mergeAudio(list,out,note,{rep:rep||(/^অক্ষ /.test(String(name))?3:11),set:1,noplay:true,name,onmarks:m=>{marks=m;if(cb)cb(m)},memo:true,memoMap:AXM,stat:st});
 try{const a=out.querySelector("audio");if(a&&marks&&st.ok&&!st.bad){const b=await(await fetch(a.src)).blob();if(b.size>2048)PRE.put("aud",k,b,{marks})}}catch(e){console.error(e)}};
window.__drHomePdfPre=cat=>homePdf("x",cat);
const AUB=new Map();
window.__drHomeAudio=(kind,cat,host)=>{const key=kind+"|"+cat,name=dockName(cat,kind)+".mp3";return window.__drDockSave("audio",cat,async note=>{let b=AUB.get(key);if(!b){const e=homeAudio(kind,cat,t=>note("⬇ "+t));if(!e.done)note("⏳ অডিও জোড়া লাগছে — হলেই বাজবে…");await e.p;const a=e.out.querySelector("audio");if(!a)throw new Error("empty");b=await(await fetch(a.src)).blob();AUB.set(key,b)}return{blob:b,name}},homeTitle(kind,cat))};
const SRX=/(?:সূরা|সুরা|ছুরা|সূরাহ|سورة|سوره|\bsura[h]?\b|\bsurat\b)/i;
async function srOpen(s,a,e){const info=$("rsInfo");await refView(s,a,e);try{const A=(await chunk("a",s))||[],end=Math.min(Math.max(e,a),A.length,a+29);if(end<A.length){const b=els("button","margin:10px 0;border:1px solid var(--border-light);background:var(--card-bg);color:var(--primary);border-radius:999px;padding:6px 16px;font-size:14px;cursor:pointer","পরের আয়াতগুলো দেখুন ("+bn2(end+1)+" থেকে)");b.type="button";b.onclick=()=>srOpen(s,end+1,end+30);$("rsOut").appendChild(b)}}catch(x){}}
async function run(topic){
 if(!topic&&window.SearchResolve){const raw0=($("rsQ").value||"").trim(),r=window.SearchResolve.parse(raw0);
  if(r&&r.amb){window.__sq=raw0;const info=$("rsInfo"),out=$("rsOut");out.innerHTML="";info.textContent="কোন সূরা? বেছে নিন: ";r.amb.forEach(n=>{const b=els("button","margin:2px 3px;border:1px solid var(--border-light);background:var(--card-bg);color:var(--primary);border-radius:999px;padding:2px 12px;font-size:14px;cursor:pointer",bn2(n)+". "+SN[n-1]);b.type="button";b.onclick=()=>srOpen(n,r.a||1,r.e||(r.a?r.a:30));info.appendChild(b)});return}
  if(r&&r.s&&r.names.length&&(r.a!=null||SRX.test(raw0))){window.__sq=raw0;GEN++;return srOpen(r.s,r.a||1,r.e||(r.a?r.a:30))}
  if(r&&r.s&&r.names.length){await run0(topic);const info=$("rsInfo"),out=$("rsOut");if(info&&out){const b=els("button","margin:4px 0 8px;border:1px solid var(--primary);background:var(--card-bg);color:var(--primary);border-radius:999px;padding:6px 16px;font-size:14px;cursor:pointer","📖 সূরা "+SN[r.s-1]+" পড়ুন");b.type="button";b.onclick=()=>srOpen(r.s,1,30);out.insertBefore(b,out.firstChild);if(!out.children.length||/পাওয়া যায়নি/.test(info.textContent)){b.click()}}return}}
 return run0(topic)}
async function run0(topic){const p=run0b(topic),g=GEN;await p;if(topic||g!==GEN||!window.__drAppHits)return;try{await window.__drAppHits($("rsQ").value,$("rsOut"))}catch(e){console.error(e)}}
async function run0b(topic){window.__bq="";GEN++;CURT=null;{const gp=document.getElementById("drGit");if(gp)gp.remove()}if(topic&&!topic.terms)topic=null;const raw=topic?topic.name:$("rsQ").value;window.__sq=(topic&&topic.fname)||raw;const q=nz(raw),out=$("rsOut"),info=$("rsInfo");out.innerHTML="";if(!R)info.textContent="⏳ ডেটা লোড হচ্ছে… (প্রথমবার ইন্টারনেট ধীর হলে সময় লাগে, পরে দ্রুত হবে)";
 if(topic)return runMulti(topic.terms,out,info,topic.intro,topic.ordered);
 {const parts=raw.split(/[,،，、]/).map(x=>x.trim()).filter(Boolean);if(parts.length>1)return runMulti(parts,out,info)}
 const bq=raw.trim();
 {const dg=bq.replace(/[০-৯]/g,d=>"০১২৩৪৫৬৭৮৯".indexOf(d)).replace(/[٠-٩]/g,d=>"٠١٢٣٤٥٦٧٨٩".indexOf(d)),mr=dg.match(/^(\d{1,3})\s*[:.\/]\s*(\d{1,3})(?:\s*[-–]\s*(\d{1,3}))?$/);
  if(mr)return refView(+mr[1],+mr[2],+(mr[3]||mr[2]));
  if(/^\d{1,3}$/.test(dg)){info.textContent="আয়াত খুঁজতে সূরা:আয়াত লিখুন — যেমন 10:49 বা 2:255-257";return}}
 {const key=x=>String(x||"").normalize("NFC").replace(/[\s\u200c\u200d]/g,"").toLowerCase(),k=key(bq);
  const tp=k&&TOPICS.find(t=>(t.alias||[]).some(a=>key(a)===k));
  if(tp){ALLF=false;return run(tp)}}
 if(!q&&/[\u0980-\u09FF]/.test(bq)){if(bq.length<2){info.textContent="কমপক্ষে ২টি অক্ষর লিখুন";return}
  await loadRoots();const rb=searchBn(bq);if(!rb.length){info.textContent="এই বাংলা অর্থে কিছু পাওয়া যায়নি।";let sg=[];try{sg=await bnSuggest(bq)}catch(e){}
   if(sg.length){info.append(" কাছাকাছি শব্দ: ");sg.forEach(w=>{const b=els("button","margin:2px 3px;border:1px solid var(--border-light);background:var(--card-bg);color:var(--primary);border-radius:999px;padding:2px 12px;font-size:14px;cursor:pointer",w);b.type="button";b.onclick=()=>{$("rsQ").value=w;$("rsGo").click()};info.appendChild(b)})}else info.append(" অন্য শব্দ লিখে দেখুন (যেমন: কিতাব, জ্ঞান, দয়া)");return}
  const tv=(()=>{const u=new Set();let o=0;rb.forEach(it=>[...lst(it,!1)].sort((a,b)=>b.refs.length-a.refs.length).forEach(f=>f.refs.forEach(r=>{o++;u.add(r.split(":").slice(0,2).join(":"))})));return{o,u:u.size,s:u}})();SB.set(tv.s);info.textContent="সর্বমোট "+bn2(tv.o)+"টি ফলাফল"+(tv.o>tv.u?" ("+bn2(tv.u)+"টি আয়াত) · ":" · ")+"বাংলা অর্থে "+bn2(rb.length)+"টি রুট পাওয়া গেছে";
  {const cnt=f=>{const u=new Set();rb.forEach(it=>f(it).forEach(x=>x.refs.forEach(r=>u.add(r.split(":").slice(0,2).join(":")))));return u.size};
   const n1=cnt(it=>it.mf),n2=cnt(it=>it.r.forms),row=el("div","rs-seg");
   [[false,"“"+bq+"” অর্থের আয়াত ("+bn2(n1)+")"],[true,"রুটগুলোর সব আয়াত ("+bn2(n2)+")"]].forEach(([v,t])=>{const b=el("button","rs-seg-b"+(ALLF===v?" on":""),t);b.type="button";b.onclick=()=>{if(ALLF===v)return;ALLF=v;run().catch(e=>console.error(e))};row.appendChild(b)});
   info.appendChild(row)}
  window.__bq=bq;allCopy(info,rb.flatMap(it=>lst(it,!1)));
  {let bud=60;rb.forEach((it,i)=>{const c=card(it,!1);out.appendChild(c);if(bud>0){c.querySelector(".rs-rh").click();bud-=Math.min(vset(lst(it,!1)).o,24)}})};return}
 if(!q){info.textContent="";return}
 if(q.length<2){info.textContent="কমপক্ষে ২টি হরফ লিখুন";return}
 await loadRoots();const res=search(q);
 if(!res.length){info.textContent="কিছু পাওয়া যায়নি — হরফ বদলে বা কম লিখে দেখুন";return}
 const LIM=Infinity;const tv=(()=>{const u=new Set();let o=0;res.slice(0,LIM).forEach(it=>[...lst(it,it.sc===100)].sort((a,b)=>b.refs.length-a.refs.length).forEach(f=>f.refs.forEach(r=>{o++;u.add(r.split(":").slice(0,2).join(":"))})));return{o,u:u.size,s:u}})();SB.set(tv.s);info.textContent="সর্বমোট "+bn2(tv.o)+"টি ফলাফল"+(tv.o>tv.u?" ("+bn2(tv.u)+"টি আয়াত) · ":" · ")+bn2(res.length)+"টি রুট পাওয়া গেছে"+(res[0].loose?" (হুবহু মেলেনি, কাছাকাছি বানান ধরে খোঁজা হয়েছে)":"")+(res.length>LIM?" (প্রথম "+bn2(LIM)+"টি দেখানো হচ্ছে; আরও হরফ লিখে সংকীর্ণ করুন)":"");allCopy(info,res.slice(0,LIM).flatMap(it=>lst(it,it.sc===100)));
 {let bud=60;res.slice(0,LIM).forEach((it,i)=>{const c=card(it,it.sc===100);out.appendChild(c);if(bud>0){c.querySelector(".rs-rh").click();bud-=Math.min(vset(lst(it,it.sc===100)).o,24)}})}}
function init(){const q=$("rsQ"),pad=$("rsPad");let mode="ar",BW=null,kb=false;
 const setDir=()=>{q.placeholder=mode==="bn"?"সার্চ করুন":"সার্চ করুন"};
 const AR="ا ب ت ث ج ح خ د ذ ر ز س ش ص ض ط ظ ع غ ف ق ك ل م ن ه و ي".split(" "),BNL="অ আ ই ঈ উ ঊ ঋ এ ঐ ও ঔ ক খ গ ঘ ঙ চ ছ জ ঝ ঞ ট ঠ ড ঢ ণ ত থ দ ধ ন প ফ ব ভ ম য র ল শ ষ স হ ড় ঢ় য় ৎ ং ঃ ঁ".split(" ");
 const drawPad=()=>{pad.innerHTML="";pad.classList.toggle("bn",mode==="bn");
  const lg=el("div","rs-lg");[["ar","আরবি"],["bn","বাংলা"]].forEach(([m,t])=>{const b=el("button",m===mode?"on":null,t);b.type="button";b.onclick=()=>{if(mode===m)return;mode=m;q.value="";rs.classList.remove("on");drawPad();setDir();$("rsOut").innerHTML="";$("rsInfo").textContent=""};lg.appendChild(b)});pad.appendChild(lg);
  (mode==="bn"?BNL:AR).forEach(ch=>{const b=el("button",null,ch);b.type="button";b.onclick=()=>{q.value=mode==="bn"?ch:q.value+ch;setDir();pad.classList.remove("on");padGo()};pad.appendChild(b)});
  const cm=el("button",null,",");cm.type="button";cm.onclick=()=>{q.value=q.value.replace(/\s+$/,"")+", ";setDir()};pad.appendChild(cm);
  const bs=el("button",null,"⌫");bs.type="button";bs.onclick=()=>{q.value=q.value.slice(0,-1);setDir();padGo()};pad.appendChild(bs)};
 $("rsKb").onclick=()=>{pad.classList.toggle("on");kb=true;if(pad.classList.contains("on"))padGo()};
 $("rsX").onpointerdown=e=>e.preventDefault();
 $("rsX").onclick=()=>{q.value="";rs.classList.remove("on");setDir();go();q.focus()};
 q.oninput=()=>{{const v=q.value,n=v.replace(/[০-৯]/g,d=>"০১২৩৪৫৬৭৮৯".indexOf(d));if(n!==v)q.value=n}setDir()};
 q.onkeydown=e=>{if(e.key==="Enter"){e.preventDefault();q.blur();padGo()}};
 $("rsGo").onpointerdown=e=>e.preventDefault();
 $("rsGo").onclick=()=>{q.blur();padGo()};
 const rs=el("div","rs-rs");rs.id="rsRs";pad.insertAdjacentElement("afterend",rs);
 drawPad();
 const bnList=async()=>{const p=q.value.trim();rs.classList.toggle("bn",true);
  if(!p||!/^[\u0980-\u09FF]+$/.test(p)){rs.classList.remove("on");return go()}
  try{BW=BW||(await rsFetch(BASE+"quran-bn-words.json?v="+DV+"w")).w}catch(e){rs.classList.remove("on");return go()}
  const fp=fb(p),l=BW.filter(x=>fb(x[0]).startsWith(fp));
  if(!l.length){rs.classList.remove("on");return go()}
  rs.innerHTML="";rs.classList.add("on");$("rsOut").innerHTML="";$("rsInfo").textContent="";
  rs.appendChild(el("div","rs-rh2","“"+p+"” দিয়ে শুরু "+bn2(l.length)+"টি শব্দ — একটি বেছে নিন"));
  l.forEach(x=>{const row=el("div","rs-ri"),b=el("b",null,x[0]+(x[3]&&x[3].length?" ("+x[3].join(", ")+")":"")),c=el("span",null,bn2(x[1])+" রুট · "+bn2(x[2])+" আয়াত");row.append(b,c);row.onclick=()=>{q.value=x[0];setDir();rs.classList.remove("on");go();window.scrollTo({top:rs.getBoundingClientRect().top+scrollY-60,behavior:"smooth"})};rs.appendChild(row)})}; const padGo=async()=>{rs.classList.toggle("bn",mode==="bn");if(kb&&mode==="bn")return bnList();const p=nz(q.value);if(!kb||!p||p.length>=3){rs.classList.remove("on");return go()}
  try{await loadRoots()}catch(e){rs.classList.remove("on");return go()}
  const l=R.filter(r=>r.rn.length>p.length&&r.rn.startsWith(p));
  if(!l.length){rs.classList.remove("on");return go()}
  rs.innerHTML="";rs.classList.add("on");$("rsOut").innerHTML="";$("rsInfo").textContent="";
  const hd=el("div","rs-rh2","“"+[...p].join(" ")+"” দিয়ে শুরু "+bn2(l.length)+"টি রুট — একটি বেছে নিন");rs.appendChild(hd);
  l.slice().sort((a,b)=>a.rn<b.rn?-1:a.rn>b.rn?1:0).forEach(r=>{const row=el("div","rs-ri"),b=el("b",null,[...r.rn].join(" ")),c=el("span",null,bn2(r.n)+" বার");row.append(b,c);row.onclick=()=>{q.value=r.rn;rs.classList.remove("on");go();window.scrollTo({top:rs.getBoundingClientRect().top+scrollY-60,behavior:"smooth"})};rs.appendChild(row)})};
 const go=()=>(ALLF=false,run()).catch(e=>{console.error(e);$("rsInfo").textContent="ডেটা লোড করা যায়নি — ইন্টারনেট দেখে আবার চেষ্টা করুন"});
 const goTopic=t=>(ALLF=false,run(t)).catch(e=>{console.error(e);$("rsInfo").textContent="ডেটা লোড করা যায়নি — ইন্টারনেট দেখে আবার চেষ্টা করুন"});
/* ===== ডায়াগনোসিস/চিকিৎসার আয়াত বাদ-যোগ (শুধু লগইন করা অবস্থায়) ও প্রকার-ভাগ করা চিকিৎসা পাতা =====
   জমা: data/dgn-edits.json {"cats":{"ফাইল|ভাগ|প্রকার":{k:{add:[[s,a,from,to]],del:["s:a"]},t:{add:["s:a"],del:["s:a"]}}}}
   k = ডায়াগনোসিসের আয়াত, t = চিকিৎসার আয়াত। এই ফোনের বদল localStorage "drDgEd"-এ; "রিপোতে পাঠান" চাপলে সবার জন্য। */
const DG_PATH="data/dgn-edits.json",dgJ=k=>{try{return JSON.parse(localStorage.getItem(k)||"{}")||{}}catch(e){return{}}};
let DGREP=null;
const dgRepo=()=>DGREP||(DGREP=(async()=>{try{const r=await fetch(BASE+"dgn-edits.json?_c="+Date.now(),{cache:"no-store"});if(!r.ok)throw 0;const j=await r.json();try{localStorage.setItem("drDgRepo",JSON.stringify(j))}catch(e){}return j}catch(e){return dgJ("drDgRepo")}})());
const dgAll=async()=>Object.assign({},(await dgRepo()).cats||{},dgJ("drDgEd").cats||{});
const dgId=(file,g,c)=>file.split("?")[0]+"|"+(g.section||g.name)+"|"+c.name;
const dgRec=(E,id)=>{const r=E[id]||{};return{k:{add:[...((r.k||{}).add||[])],del:[...((r.k||{}).del||[])]},t:{add:[...((r.t||{}).add||[])],del:[...((r.t||{}).del||[])]}}};
async function dgFetch(file){const D=JSON.parse(JSON.stringify(await rsFetch(BASE+file))),E=await dgAll();
 if(/^quran-diagnosis/.test(file)){const K=await rsFetch(BASE+"quran-disease.json?v="+DV+"x10").catch(()=>null);((K||{}).groups||[]).filter(g=>g.name==="শিশুর সুরক্ষা").forEach(g=>D.groups.push({section:"বাচ্চাদের সমস্যা",name:g.name,cats:JSON.parse(JSON.stringify(g.cats)).map(c=>Object.assign(c,{tk:c.keys.map(k=>k.s+":"+k.a)}))}))}
 D.groups.forEach(g=>g.cats.forEach(c=>{c._id=dgId(file,g,c);const R=dgRec(E,c._id);c.keys=c.keys.filter(k=>!R.k.del.includes(k.s+":"+k.a));R.k.add.forEach(x=>{if(!c.keys.some(k=>k.s===x[0]&&k.a===x[1]))c.keys.push({s:x[0],a:x[1],from:x[2]||1,to:x[3]||999})})}));return D}
const dgResolve=sel=>{const terms=[];(sel||[]).forEach(x=>{const t=TOPICS.find(y=>y.name===x.topic);if(t)t.terms.forEach(y=>{if(x.all||(x.prefix?y[0].split(" — ")[0]===x.prefix:(x.titles||[]).includes(y[0])))terms.push(y)})});return terms};
async function dgTreatKeys(c,E){const R=dgRec(E,c._id),base=(c.treat?await topicKeys({terms:dgResolve(c.treat)}):[]).slice();(c.tk||[]).forEach(v=>{const x=v.split(":").map(Number);if(!base.some(k=>k[0]===x[0]&&k[1]===x[1]))base.push(x)});const out=base.filter(k=>!R.t.del.includes(k[0]+":"+k[1])),seen=new Set(out.map(k=>k[0]+":"+k[1]));R.t.add.forEach(id=>{if(!seen.has(id)){seen.add(id);out.push(id.split(":").map(Number))}});return out}
const dgAdmin=()=>document.body.classList.contains("dr-cust");
{const s=document.createElement("style");s.textContent=".dg-ad{display:flex;flex-wrap:wrap;gap:6px;margin:6px 0;align-items:center;font-size:12.5px}body:not(.dr-cust) .dg-ad{display:none!important}body:not(.dr-unlocked) .dg-own{display:none!important}.dg-sum{cursor:pointer;font-weight:700;font-size:15px;padding:4px 0}";document.head.appendChild(s)}
async function dgSave(id,part,fn){const E=await dgAll(),R=dgRec(E,id);fn(R[part]);const L=dgJ("drDgEd");L.cats=L.cats||{};L.cats[id]=R;try{localStorage.setItem("drDgEd",JSON.stringify(L));localStorage.setItem("drEdV",Date.now().toString(36))}catch(e){alert("ফোনে জমানো যায়নি");return false}return true}
const dgDrop=(id,part,key,redraw)=>dgSave(id,part,p=>{p.add=p.add.filter(x=>(Array.isArray(x)?x[0]+":"+x[1]:x)!==key);if(!p.del.includes(key))p.del.push(key)}).then(ok=>ok&&redraw());
const icBtn=(ic,label,f)=>{const b=mkBtn(ic,f);b.classList.add("rs-ic");b.title=label;b.setAttribute("aria-label",label);return b};
const dgDelBtn=(id,part,key,redraw)=>{const b=icBtn("🗑","এই প্রকার থেকে বাদ",()=>{if(confirm("আয়াত "+bn2(key)+" এই প্রকার থেকে বাদ দেবেন?"))dgDrop(id,part,key,redraw)});b.classList.add("dg-ci");return b};
/* যোগ ও বাদ-দেওয়া আয়াত ফেরানোর সারি */
function dgTools(id,part,E,redraw){const w=el("div","dg-ad"),R=dgRec(E,id)[part];
 w.appendChild(mkBtn("＋ আয়াত যোগ",async()=>{const x=prompt(part==="k"?"সূরা:আয়াত লিখুন (যেমন 2:255)। শুধু অংশ চাইলে 2:255:1-7":"সূরা:আয়াত লিখুন (যেমন 2:255)");if(x==null)return;
  const m=x.replace(/[০-৯]/g,d=>"০১২৩৪৫৬৭৮৯".indexOf(d)).trim().match(/^(\d+)\s*:\s*(\d+)(?:\s*:\s*(\d+)\s*-\s*(\d+))?$/);
  if(!m)return alert("এভাবে লিখুন: 2:255");const s=+m[1],a=+m[2];let A=null;if(s>=1&&s<=114)A=await chunk("a",s).catch(()=>null);if(!A||!A[a-1])return alert("এই আয়াত পাওয়া যায়নি");
  const key=s+":"+a;if(await dgSave(id,part,p=>{p.del=p.del.filter(y=>y!==key);p.add=p.add.filter(y=>(Array.isArray(y)?y[0]+":"+y[1]:y)!==key);p.add.push(part==="k"?[s,a,+m[3]||1,+m[4]||999]:key)}))redraw()}));
 R.del.forEach(key=>w.appendChild(mkBtn("↩ "+bn2(key)+" ফেরান",()=>dgSave(id,part,p=>{p.del=p.del.filter(y=>y!==key)}).then(ok=>ok&&redraw()))));
 return w}
async function dgPush(){let tok="";try{tok=localStorage.getItem("drGhTok")||""}catch(e){}
 if(!tok&&window.__drLoginTok)tok=await window.__drLoginTok();
 if(!tok){tok=(prompt("GitHub টোকেন দিন (শুধু এই রিপোর, Contents: Read and write)। এটা শুধু এই ফোনে থাকবে।")||"").trim();if(!tok)return"টোকেন ছাড়া পাঠানো যায় না";localStorage.setItem("drGhTok",tok)}
 const loc=dgJ("drDgEd").cats||{},n=Object.keys(loc).length;if(!n)return"পাঠানোর মতো কোনো বদল নেই";
 const H={Authorization:"Bearer "+tok,Accept:"application/vnd.github+json"},U="https://api.github.com/repos/alamgirabdullahgh/daily-ruqyah/contents/"+DG_PATH;
 let sha=null,rem={};const g=await fetch(U+"?ref=main",{headers:H,cache:"no-store"});
 if(g.status===200){const j=await g.json();sha=j.sha;rem=JSON.parse(decodeURIComponent(escape(atob(j.content.replace(/\s/g,""))))).cats||{}}
 else if(g.status!==404){if(g.status===401)localStorage.removeItem("drGhTok");return"রিপো পড়া যায়নি ("+g.status+")। টোকেন দেখুন"}
 const all={cats:Object.assign(rem,loc)},body={message:"অ্যাপ থেকে ডায়াগনোসিস/চিকিৎসার আয়াত বদল ("+n+"টি প্রকার)",content:btoa(unescape(encodeURIComponent(JSON.stringify(all,null,1)+"\n"))),branch:"main"};if(sha)body.sha=sha;
 const p=await fetch(U,{method:"PUT",headers:H,body:JSON.stringify(body)});
 if(p.status!==200&&p.status!==201)return"পাঠানো যায়নি ("+p.status+")";
 return"✓ রিপোতে জমা হয়েছে ("+n+"টি প্রকার)। কয়েক মিনিটে সবার অ্যাপে দেখাবে।"}
const dgBar=()=>{const w=el("div","dg-ad dg-own");const b=mkBtn("☁ বদল রিপোতে পাঠান",async()=>{b.disabled=true;let r;try{r=await dgPush()}catch(e){r="নেট বা অনুমতির সমস্যা — পাঠানো যায়নি"}b.disabled=false;alert(r)});w.append(b,mkBtn("🔑 টোকেন",()=>{const x=prompt("নতুন GitHub টোকেন (ফাঁকা রাখলে মুছবে)","");if(x===null)return;x.trim()?localStorage.setItem("drGhTok",x.trim()):localStorage.removeItem("drGhTok")}));return w};
function dgVerse(s,a,ctx,after,hd){const v=el("div","rs-vi"),rf=el("div","rs-vr"),ar=el("div","rs-vt rs-ar"),bn=el("div","rs-vb"),va=el("div","rs-va");rf.append("সূরা ",el("span","rs-ar",SN[s-1])," — "+bn2(s)+":"+bn2(a));
 va.appendChild(copyBtn("📋",()=>"সূরা "+SN[s-1]+" — "+s+":"+a+"\n"+ar.textContent+"\n"+bn.textContent,1));va.appendChild(playBtn(s,a,ctx?[ctx]:null));va.appendChild(selBoxG(s,a,{h:hd||"চিকিৎসার আয়াত",ctx:ctx||null}));if(ctx)va.appendChild(xmBtn(ctx,s,a,{cn:"চিকিৎসার আয়াত",after}));v.append(rf,ar,bn,va);
 Promise.all([chunk("a",s),chunk(TR,s),wqLoad().catch(()=>0)]).then(([A,B])=>{const t=(A||[])[a-1]||"",x=(B||[])[a-1]||"",MK=ctx?xmGet(ctx,s,a):null;ar.textContent="";if(MK&&MK.f)arFill(ar,s,a,t,0,[MK.f,Math.min(MK.t,t.split(" ").length)]);else ar.textContent=t;if(MK&&MK.bn)xmBnPaint(bn,x,MK.bn);else bn.textContent=x}).catch(()=>{ar.textContent="লোড করা যায়নি"});return v}
/* ───── সমস্যাভিত্তিক বাটন (নির্ণয় ও চিকিৎসা), সিমটম পাতার সাজে (২০২৭-০১-০২): ওপরে নাম-নম্বর, তারপর "সবগুলো একসাথে", নিচে দুই কলামে বাটন।
   প্রতিটি ভাগ প্রথম যে নিয়মে মেলে সেই বাটনে যায়; কোনো নিয়মে না মিললে নিজের ভাগের নামে আলাদা বাটন হয়, কিছু বাদ পড়ে না ───── */
const DGBTN=[
 ["বদনজর","বদনজর",/^বদনজর\|/],["বাচ্চাদের সমস্যা","",/^বাচ্চাদের সমস্যা\|/],
 ["বিয়ে বন্ধের জাদু","জাদু",/\|[^|]*বিয়ে বন্ধের[^|]*\||\|[^|]*বিয়ে বন্দি/],["বিচ্ছেদের জাদু","জাদু",/^জাদু\|.*\|বিচ্ছেদের জাদু/],
 ["ভালোবাসার জাদু","জাদু",/বশীকরণ \(/],["সম্পর্ক নষ্টের জাদু","জাদু",/\|সম্পর্ক\/বন্ধন/],
 ["পড়ালেখায় বাধার জাদু","জাদু",/ঘর\/মাথা বন্দি/],["উন্নতিতে বাধার জাদু","জাদু",/\|বন্দি জাদু$|বাধা\/আটকানো$/],
 ["রিজিকে বাধার জাদু","জাদু",/রিজিক বন্দি/],["বিদেশযাত্রায় বাধার জাদু","জাদু",/রাস্তা\/পা বন্দি/],
 ["সাধারণ জাদু","জাদু",/^জাদু\|[^|]*জাদুর স্বরূপ/],["খাওয়ানো ও পান করানো জাদু","জাদু",/\|খাওয়ানো/],["রোগের জাদু","জাদু",/সিহরুল মারাদ/],["বাচ্চা/জরায়ু বন্দি","জাদু",/বাচ্চা\/জরায়ু বন্দি/],
 ["লুকানো জাদু","জাদু",/^জাদু\|[^|]*লুকানোর জায়গা/],["শরীরের ভেতরে জাদু","জাদু",/^জাদু\|[^|]*শরীরের ভেতরে/],["জাদু করার পদ্ধতি","জাদু",/^জাদু\|[^|]*(জাদুর পদ্ধতি|করার ধরন|পাহাড়ি)/],
 ["জাদুকরের ধরন","জাদু",/^জাদু\|[^|]*জাদুকরের ধরন/],["১১ গিটের ভাগ","জাদু",/^জাদু\|[^|]*১১ গিট/],["জাদু কত পুরনো","জাদু",/^জাদু\|[^|]*রোগীর ৪ ধরন/],
 ["আশেক জিন","জিন",/\|আশিক জিন/],["চালান জিন","জিন",/^জিন\|[^|]*(চালান|তারার জাদু)|\|চালান জিন/],["সাধারণ জিন","জিন",/\|সাধারণ জিন$/],
 ["ওয়াসওয়াসা","জিন",/\|কুমন্ত্রণা/],["খাদেম জিন","জিন",/খাদেম/],["জিন ও শয়তানের প্রভাব","জিন",/^জিন\|/],
 ["সমস্যা কখন বাড়ে","",/^সমস্যা কখন বাড়ে\|/],["সমস্যা কত দিনের","",/^সমস্যা কত সময়/]];
/* রোগের নাম নয় এমন ভাগে বাটন নেই, "সবগুলো একসাথে"-তেও আসে না (মালিকের নির্দেশ, ২০২৭-০১-০২); ডেটা থাকে, সার্চ থেকে খোলে */
const DGNOBTN=["লুকানো জাদু","শরীরের ভেতরে জাদু","জাদু করার পদ্ধতি","জাদুকরের ধরন","১১ গিটের ভাগ","জাদু কত পুরনো","জিন ও শয়তানের প্রভাব","সমস্যা কখন বাড়ে","সমস্যা কত দিনের"];
function dgDiseases(groups){const L=DGBTN.map(([name,cat])=>({name,cat,cats:[]}));
  for(const g of groups)for(const c of g.cats){const sec=g.section||g.name,key=sec+"|"+g.name+"|"+c.name;let i=DGBTN.findIndex(r=>r[2].test(key));
    if(i<0){i=L.findIndex(d=>d.name===sec);if(i<0){L.push({name:sec,cat:"",cats:[]});i=L.length-1}}L[i].cats.push(c)}
  return L.filter(d=>d.cats.length)}
const DGOPEN={},DGPAT={name:"",phone:""};
/* প্রতিটি অপশন আলাদা পেজ: ইতিহাসে একটি উপ-ধাপ; ফোনের/অ্যাপের ব্যাক বাটনে তালিকায় ফেরে */
let DGCLOSE=null;const dgBack=()=>DGCLOSE?DGCLOSE():false;
addEventListener("hashchange",()=>{for(const k in DGOPEN)delete DGOPEN[k];DGCLOSE=null});
{const s=document.createElement("style");s.textContent=".dg-pat{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin:8px 0 26px}.dg-pat input{box-sizing:border-box;width:100%;min-width:0;height:44px;padding:0 10px;border:1.5px solid color-mix(in srgb,var(--primary) 38%,transparent);border-radius:10px;background:transparent;color:var(--text-main);font:inherit;font-size:14px}.dg-pat[hidden]{display:none}.dg-flat .drq-btn.drq-btn{background:transparent;box-shadow:none}.dg-flat .drq-btn.drq-btn[aria-expanded=\"true\"]{background:var(--primary)}.dg-flat :is(.rs-vi,.dg-t){background:transparent!important;box-shadow:none!important}";document.head.appendChild(s)}
/* বাটনে চাপলে শুধু সেই সমস্যা; "সবগুলো একসাথে" চাপলে সব পরপর। allExtra: সব-একসাথে দৃশ্যের ওপরে বসে */
function dgMenu(host,key,groups,fill,allExtra){
  const list=dgDiseases(groups),wrap=el("div"),pat=el("div"),grid=el("div"),body=el("div"),head=el("div"),panes=[],ALL="*all";wrap.className="dg-flat";pat.className="dg-pat";grid.className="dg-grid";head.hidden=true;
  [["name","নাম","text"],["phone","WhatsApp নম্বর","tel"]].forEach(([k,ph,t])=>{const f=el("input");f.type=t;f.placeholder=ph;f.setAttribute("aria-label",ph);f.value=DGPAT[k];f.oninput=()=>DGPAT[k]=f.value;pat.appendChild(f)});
  const style=b=>{b.classList.add("drq-btn");b.style.height="100%";b.setAttribute("aria-expanded","false")},mark=(b,on)=>b.setAttribute("aria-expanded",on?"true":"false");
  const shutAll=()=>{panes.forEach(p=>p._shut());head.hidden=true;mark(allB,false)};
  let listY=0,hid=[];
  const page=on=>{
    if(on){if(!pat.hidden){listY=scrollY;hid=[...host.children,$("rsInfo")].filter(x=>x&&x!==wrap&&!x.hidden&&(x.parentNode===host||host.id==="rsOut"));hid.forEach(x=>x.hidden=true);pat.hidden=aw.hidden=grid.hidden=true}
      DGCLOSE=()=>{if(!wrap.isConnected||!pat.hidden)return false;DGCLOSE=null;DGOPEN[key]=null;shutAll();page(false)};
      if(window.__drPushSub&&!window.__drSubs.includes(dgBack))window.__drPushSub(dgBack)}
    else{hid.forEach(x=>x.hidden=false);hid=[];pat.hidden=aw.hidden=grid.hidden=false;window.scrollTo(0,listY)}};
  const toPage=()=>{const r=wrap.getBoundingClientRect();if(r.top<0||r.top>innerHeight/2)window.scrollTo(0,Math.max(0,r.top+scrollY-70))};
  const showAll=()=>{shutAll();page(true);DGOPEN[key]=ALL;mark(allB,true);if(allExtra&&!head.firstChild)allExtra(head);head.hidden=false;panes.forEach(p=>p._no||p._show(true));toPage()};
  const allB=mkBtn("সবগুলো একসাথে",showAll);style(allB);allB.style.width="100%";
  body.appendChild(head);
  for(const d of list){const pane=el("div"),inner=el("div");let done=false,auto=false;
    const b=mkBtn(d.name,()=>open());style(b);
    if(d.cat)b.dataset.cat=pane.dataset.cat=d.cat;
    const shut=()=>{pane.hidden=true;mark(b,false)};
    const show=all=>{if(!done||(!all&&auto)){inner.textContent="";fill(inner,d,all);done=true;auto=!!all}if(!pane.firstChild)pane.append(els("div","margin:18px 0 6px;font-weight:800;font-size:17px;color:var(--primary)",d.name),inner);pane.hidden=false};
    const open=()=>{shutAll();page(true);DGOPEN[key]=d.name;show(false);mark(b,true);toPage()};
    pane.dataset.dgp="1";pane.dataset.names=d.cats.map(c=>c.name).join("\n");pane._shut=shut;pane._show=show;pane._open=open;shut();pane._no=DGNOBTN.includes(d.name);if(!pane._no)grid.appendChild(b);body.appendChild(pane);panes.push(pane)}
  const aw=el("div");aw.style.margin="8px 0";aw.appendChild(allB);wrap.append(pat,aw,grid,body);host.appendChild(wrap);
  if(DGOPEN[key]===ALL)showAll();else{const i=list.findIndex(d=>d.name===DGOPEN[key]);if(i>=0)panes[i]._open()}}
/* একটি প্রকারের চিকিৎসার বক্স (খুললে আয়াত আসে) */
function dgTreatBox(c,openNow,label){const box=document.createElement("details");box.className="dg-t";box.style.cssText="border:1px solid var(--border-light);border-radius:12px;padding:10px;margin:8px 0";const nm=(label||"")+(c.show||c.name),sm=el("summary","dg-sum",nm),body=el("div");box.append(sm,body);
  const draw=async()=>{body.textContent="লোড হচ্ছে…";await loadRoots();let E=await dgAll();const keys=await dgTreatKeys(c,E);body.textContent="";sm.textContent=nm+" — "+bn2(keys.length)+"টি আয়াত";
    const res=el("div"),note=els("div","font-size:12px;color:var(--text-muted)");if(keys.length)body.append(mkBtn("🔊 এই প্রকারের সব অডিও",()=>{window.__sq="চিকিৎসা "+c.name;mergeAudio(mkList(keys,"tr|"+c._id),res,t=>note.textContent=t)}),note,res);
    body.appendChild(dgTools(c._id,"t",E,draw));const list=el("div"),more=mkBtn("আরও দেখুন",()=>page());let at=0;
    const page=()=>{keys.slice(at,at+20).forEach(([s,a])=>{const v=dgVerse(s,a,"tr|"+c._id,draw,"চিকিৎসা — "+(c.show||c.name));v.querySelector(".rs-va").appendChild(dgDelBtn(c._id,"t",s+":"+a,draw));list.appendChild(v)});at+=20;more.hidden=at>=keys.length};body.append(list,more);page()};
  box.addEventListener("toggle",()=>{if(box.open&&!body.firstChild)draw()});if(openNow)box.open=true;return box}
const dgHasTreat=(c,E)=>c.treat||c.tk||dgRec(E,c._id).t.add.length;
/* চিকিৎসা পাতা: ডায়াগনোসিসের মতোই ভাগ ও প্রকার; প্রকারে চাপলে তার সব আয়াত */
let DGGEN=0;
async function dgTreatPage(onlyId){const gen=++DGGEN;GEN++;CURT=null;rs.classList.remove("on");pad.classList.remove("on");const out=$("rsOut"),info=$("rsInfo");out.innerHTML="";info.textContent="লোড হচ্ছে…";q.value="";setDir();
 let D,E;try{await loadRoots();D=await dgFetch("quran-diagnosis.json?v="+DV+"d29");E=await dgAll()}catch(e){console.error(e);info.textContent="তালিকা লোড করা যায়নি — ইন্টারনেট দেখে আবার চেষ্টা করুন";return}
 if(gen!==DGGEN)return;info.textContent="";info.appendChild(els("div","font-weight:700;color:var(--primary);margin-bottom:4px","📚 চিকিৎসা — বদনজর · জাদু · জিন (প্রকার অনুযায়ী)"));out.appendChild(dgBar());
 
  if(!onlyId){const G=D.groups.map(g=>Object.assign({},g,{cats:g.cats.filter(c=>dgHasTreat(c,E))})).filter(g=>g.cats.length);
   dgMenu(out,"tr",G,(p,d,all)=>d.cats.forEach(c=>p.appendChild(dgTreatBox(c,!all&&d.cats.length===1))))}
  else for(const g of D.groups)for(const c of g.cats)if(c._id===onlyId){if(g.section)out.appendChild(els("div","margin:14px 0 4px;font-weight:800;color:var(--primary)",g.section));out.appendChild(dgTreatBox(c,true))}
window.scrollTo({top:0})}
 // ---------- রোগ নির্ণয়ের তালিকা (quran-diagnosis.json) ----------

 /* ধাপভিত্তিক গাইড: জ্বর / সাদা স্রাব / অনিয়মিত মাসিক / অনবরত মাসিক / মাসিক বন্ধ / দাঁত লেগে যাওয়া — রোগভিত্তিক তালিকায় ওই নামে চাপলে ওপরে দেখায় */
 const GUIDES={
 "জ্বর":[
  {k:"info",h:"📌 আগে জেনে নিন",p:"এই পদ্ধতি শুধু সাধারণ জ্বরের জন্য — যে জ্বর জিন, জাদু বা বদনজরের কারণে নয়।"},
  {k:"dua",h:"📖 দোয়া",ar:"بِسْمِ اللَّهِ الْكَبِيرِ، أَعُوذُ بِاللَّهِ الْعَظِيمِ مِنْ شَرِّ كُلِّ عِرْقٍ نَعَّارٍ، وَمِنْ شَرِّ حَرِّ النَّارِ",pr:"বিসমিল্লাহিল কাবীর, আ‘ঊযু বিল্লাহিল ‘আযীম, মিন শাররি কুল্লি ‘ইরকিন না‘‘আর, ওয়া মিন শাররি হাররিন নার।",bn:"অর্থ: মহান আল্লাহর নামে। উথলে ওঠা প্রতিটি রগের অনিষ্ট থেকে এবং জাহান্নামের আগুনের তাপের অনিষ্ট থেকে আমি মহান আল্লাহর কাছে আশ্রয় চাই।"},
  {k:"steps",h:"🧾 পদ্ধতি — ধাপে ধাপে",st:[
   ["পানি নিন","একটি পাত্রে পরিষ্কার পানি নিন। পরিমাণ এমন হবে যাতে তিন ঢোক খাওয়া ও মাথায় দেওয়ার পরও কাপড় ভেজানোর মতো পানি থাকে।"],
   ["দোয়া ১১ বার পড়ুন","ওপরের দোয়াটি ১১ বার পড়ুন।"],
   ["পানিতে ফুঁ দিন","১১ বার পড়া শেষ হলে পানিতে ফুঁ দিন।"],
   ["তিন ঢোক পান করুন","ফুঁ দেওয়া পানি থেকে তিন ঢোক খান।"],
   ["মাথায় দিন","এরপর অল্প একটু পানি মাথায় দিন।"],
   ["কাপড় ভিজিয়ে শরীর মুছুন","বাকি পানিতে একটি কাপড় ভিজিয়ে মাথা থেকে পা পর্যন্ত সম্পূর্ণ শরীর ভালোভাবে মুছুন। কাপড়টি অবশ্যই ভেজা ভেজা থাকবে, যাতে পানি শরীরে লাগে।"]]},
  {k:"ref",h:"📚 রেফারেন্স (চাপলে হাদিস দেখুন)",lb:"জামে‘ আত-তিরমিযী ২০৭৫ · সুনানু ইবনি মাজাহ ৩৫২৬ · মুসনাদ আহমাদ ২৭২৯",ar:"عَنِ ابْنِ عَبَّاسٍ، أَنَّ النَّبِيَّ ﷺ كَانَ يُعَلِّمُهُمْ مِنَ الْحُمَّى وَمِنَ الْأَوْجَاعِ كُلِّهَا أَنْ يَقُولُوا: «بِسْمِ اللَّهِ الْكَبِيرِ، أَعُوذُ بِاللَّهِ الْعَظِيمِ مِنْ شَرِّ كُلِّ عِرْقٍ نَعَّارٍ، وَمِنْ شَرِّ حَرِّ النَّارِ»",bn:"ইবনু আব্বাস (রাযি.) থেকে বর্ণিত: নবী ﷺ জ্বর ও সব ধরনের ব্যথার জন্য তাঁদের শেখাতেন যে তাঁরা বলবে — “বিসমিল্লাহিল কাবীর, আ‘ঊযু বিল্লাহিল ‘আযীম, মিন শাররি কুল্লি ‘ইরকিন না‘‘আর, ওয়া মিন শাররি হাররিন নার।”",gr:"হাদিসের মান: ইমাম তিরমিযী বলেছেন, হাদিসটি গরীব; ইবরাহীম ইবনু ইসমাঈল ইবনু আবী হাবীবার সূত্র ছাড়া তাঁরা এটি জানেন না, আর তিনি হাদিসে দুর্বল গণ্য। আলবানী ও শু‘আইব আরনাঊত সনদকে যঈফ বলেছেন; ইমাম হাকিম সহীহ বলেছেন এবং যাহাবী তাতে একমত হয়েছেন। অর্থাৎ সনদ নিয়ে মতভেদ আছে।",src:[["জামে‘ আত-তিরমিযী ২০৭৫","https://sunnah.com/tirmidhi:2075"],["সুনানু ইবনি মাজাহ ৩৫২৬","https://sunnah.com/ibnmajah:3526"]]}
 ],
 "অনবরত মাসিক":[
  {k:"steps",h:"🧾 এক দফার পদ্ধতি",st:[
   ["হাত রাখুন","লজ্জাস্থানে হাত রাখুন।"],
   ["আয়াতুল কুরসি পড়ুন","আয়াতুল কুরসি (সূরা বাকারা ২:২৫৫) পড়ুন।"],
   ["হাতে ফুঁ দিয়ে মাসেহ করুন","প্রতিবার পড়ার পর হাতে ফুঁ দিয়ে লজ্জাস্থানে মাসেহ করুন।"],
   ["মোট ১১ বার","এভাবে পড়া–ফুঁ–মাসেহ মোট ১১ বার করুন। এই ১১ বার মিলে এক দফা।"]]},
  {k:"steps",h:"⏱ ফল না হলে — ১০ মিনিট পরপর",st:[
   ["১ম দফা","ওপরের নিয়মে ১১ বার। ইনশাআল্লাহ ১০ মিনিটের মধ্যে ভালো হয়ে যাবে।"],
   ["২য় দফা","১০ মিনিটের মধ্যে ভালো না হলে আবার একই নিয়মে ১১ বার।"],
   ["৩য় দফা","এরপরও না হলে আরও ১০ মিনিট পর আবার একই নিয়মে ১১ বার। এভাবে ১০ মিনিট পরপর মোট তিনবার করবেন — ইনশাআল্লাহ অবশ্যই বন্ধ হবে।"]]},
  {k:"v",h:"📖 আয়াতুল কুরসি",s:2,f:255,t:255}
 ],
 "দাঁত লেগে যাওয়া":[
  {k:"steps",h:"🧾 এক দফার পদ্ধতি",st:[
   ["ঠোঁট ফাঁক করুন","রোগীর ঠোঁট ফাঁক করুন, যাতে দাঁত দেখা যায়।"],
   ["দাঁতের ওপর সূরা ফাতিহা পড়ুন","দাঁতের ওপর সূরা ফাতিহা পড়ুন।"],
   ["প্রতিবার পড়ার পর একটি ফুঁ","সূরা ফাতিহা পড়তে হবে সাতবার। প্রতিবার পড়া শেষে একবার করে ফুঁ দিন — মোট সাতবার পড়া, সাতটি ফুঁ।"],
   ["ফল","ইনশাআল্লাহ প্রথমবারেই রোগীর দাঁত খুলে যাবে এবং জ্ঞান ফিরে আসবে।"]]},
  {k:"steps",h:"🔁 না খুললে",st:[
   ["আবার করুন","কোনো কারণে প্রথমবারে না খুললে একই নিয়মে (৭ বার পাঠ, প্রতিবার একটি ফুঁ) পরপর তিনবার করুন — ইনশাআল্লাহ অবশ্যই খুলবে।"]]},
  {k:"v",h:"📖 সূরা ফাতিহা",s:1,f:1,t:7},
  {k:"info",h:"📚 সূরা ফাতিহা দিয়ে রুকইয়ার হাদিস",p:"আবু সাঈদ খুদরী (রাযি.)-এর বর্ণনায় সূরা ফাতিহা দিয়ে ঝাড়ফুঁকের ঘটনা সহীহ বুখারী ও সহীহ মুসলিমে আছে; তিরমিযীর বর্ণনায় “সাতবার”-এর উল্লেখ আছে (তিরমিযী ২০৬৩)।"}
 ]};
 /* আলাদা চারটি অপশন: সাদা স্রাব ও অনবরত মাসিকের পদ্ধতি একই (প্রবাহ বন্ধের এক দফা পদ্ধতি); অনিয়মিত মাসিক ও মাসিক বন্ধের পদ্ধতি আব্দুল্লাহ আল মাহমুদের "রুকইয়াহ" বইয়ের "ইস্তিহাযা বা অনিয়মিত শ্রাবের সমস্যা" অধ্যায়ের প্রেসক্রিপশন (বইয়ে মাসিক একেবারে বন্ধ হওয়াও এই সমস্যার লক্ষণ হিসেবে আছে) */
 const MCNOTE="মাসিকের অনিয়ম বা বন্ধ হওয়ার পেছনে গর্ভাবস্থা, হরমোন, ওজনের হঠাৎ পরিবর্তন, জন্মনিয়ন্ত্রণ পিল বা অন্য শারীরিক কারণ থাকতে পারে, তাই রুকইয়ার পাশাপাশি অভিজ্ঞ ডাক্তার/ডাক্তারনি দেখান। কয়েক সপ্তাহ রুকইয়ার পরও উল্লেখযোগ্য উন্নতি না হলে অবশ্যই ডাক্তার দেখাতে হবে। রুকইয়া চিকিৎসার বিকল্প নয়।";
 const MCSRC="সূত্র: আব্দুল্লাহ আল মাহমুদ, “রুকইয়াহ” বই — ইস্তিহাযা বা অনিয়মিত শ্রাবের সমস্যা (প্রেসক্রিপশন)।";
 const mcGuide=(lead)=>[
  {k:"info",h:"📌 আগে জেনে নিন",p:lead+"\n\n"+MCNOTE+"\n\n"+MCSRC},
  {k:"steps",h:"🧾 পানিতে ফুঁ দেওয়ার পদ্ধতি",st:[
   ["পানি নিন","একটি পাত্রে পানি নিন। সম্ভব হলে সাথে মধু রাখুন।"],
   ["প্রথম দফার পাঠ","সূরা ফাতিহা, আয়াতুল কুরসি, সূরা আরাফ ১১৭–১২২, সূরা ইউনুস ৮১–৮২, সূরা তৃহা ৬৯, সূরা ইখলাস, ফালাক ও নাস পড়ে পানিতে (ও মধুতে) ফুঁ দিন।"],
   ["আয়াতে শিফা","এরপর ছয়টি আয়াতে শিফা তিনবার করে পড়ে ফুঁ দিন: সূরা তাওবাহ ১৪, ইউনুস ৫৭, নাহল ৬৯, বনী ইসরাঈল ৮২, শুআরা ৮০, হা-মীম সাজদা ৪৪।"]]},
  {k:"steps",h:"💧 পানি ব্যবহারের নিয়ম",st:[
   ["পান করা","এই পানি প্রতিদিন দুইবেলা খাবেন। মধু থাকলে ১ চামচ মধু মিশিয়ে নেবেন।"],
   ["গোসল","গোসলের পানিতে মিশিয়ে প্রতিদিন অথবা একদিন পরপর গোসল করবেন।"],
   ["শোনা","কোনো ক্বারীর সাধারণ রুকইয়াহ একবার অথবা আধাঘণ্টা আয়াতুল কুরসির রুকইয়াহ শুনবেন। রুকইয়াহ যিনাও এই সমস্যায় উপকারী বলা হয়েছে।"],
   ["তিন–চার সপ্তাহে ভালো না হলে","৭ দিনের ডিটক্স রুকইয়াহ করুন। অথবা সূরা আনআম ৬:৬৭-এর প্রথমাংশ হালাল ফুডগ্রেড কালিতে কাগজে বা পাত্রে লিখে পানিতে গুলিয়ে দুই–তিন সপ্তাহ সেবন করুন (বইয়ে ইবনু তাইমিয়া রহ.-এর উদ্ধৃতিসহ এটাকে জায়িয পদ্ধতি বলা হয়েছে)।"]]},
  {k:"info",h:"🩺 হিজামা",p:"বইয়ে বলা হয়েছে, অভিজ্ঞ কাউকে দিয়ে হিজামা (cupping) করানো যায়; এই সমস্যায় তা উপকারী। ইস্তিহাযার ফিকহি বিধান (নামাজ-রোজা ইত্যাদি) আলাদা ও দীর্ঘ, তাই আহকামে নিসা/ফিকহুন নিসা বা নির্ভরযোগ্য আলেম থেকে জেনে নিন।"},
  {k:"v",h:"📖 সূরা ফাতিহা",s:1,f:1,t:7},
  {k:"v",h:"📖 আয়াতুল কুরসি",s:2,f:255,t:255},
  {k:"v",h:"📖 সূরা আরাফ ১১৭–১২২",s:7,f:117,t:122},
  {k:"v",h:"📖 সূরা ইউনুস ৮১–৮২",s:10,f:81,t:82},
  {k:"v",h:"📖 সূরা তৃহা ৬৯",s:20,f:69,t:69},
  {k:"v",h:"📖 সূরা ইখলাস",s:112,f:1,t:4},
  {k:"v",h:"📖 সূরা ফালাক",s:113,f:1,t:5},
  {k:"v",h:"📖 সূরা নাস",s:114,f:1,t:6},
  {k:"v",h:"📖 আয়াতে শিফা — তাওবাহ ১৪",s:9,f:14,t:14},
  {k:"v",h:"📖 আয়াতে শিফা — ইউনুস ৫৭",s:10,f:57,t:57},
  {k:"v",h:"📖 আয়াতে শিফা — নাহল ৬৯",s:16,f:69,t:69},
  {k:"v",h:"📖 আয়াতে শিফা — বনী ইসরাঈল ৮২",s:17,f:82,t:82},
  {k:"v",h:"📖 আয়াতে শিফা — শুআরা ৮০",s:26,f:80,t:80},
  {k:"v",h:"📖 আয়াতে শিফা — হা-মীম সাজদা ৪৪",s:41,f:44,t:44},
  {k:"v",h:"📖 সূরা আনআম ৬৭ (লেখার জন্য প্রথমাংশ)",s:6,f:67,t:67}];
 const MCALL=GUIDES["অনবরত মাসিক"].concat(mcGuide("মাসিক-কেন্দ্রিক সব সমস্যায় (সাদা স্রাব, অনিয়মিত মাসিক, অনবরত মাসিক, মাসিক বন্ধ) একই সমাধান। প্রথমে নিচের এক দফার পদ্ধতি, তারপর পানিতে ফুঁ দেওয়ার প্রেসক্রিপশন। বইয়ে মাসিক ৩ দিনের কম বা ১০ দিনের বেশি হওয়া, সর্বদা স্রাব, সাদা স্রাব ও মাসিক একেবারে বন্ধ হওয়া একই সমস্যার লক্ষণ ধরে এই প্রেসক্রিপশন দেওয়া হয়েছে।").filter(x=>!(x.k==="v"&&x.s===2&&x.f===255)));
 ["সাদা স্রাব","অনিয়মিত মাসিক","অনবরত মাসিক","মাসিক বন্ধ"].forEach(n=>{GUIDES[n]=MCALL});
 const GSECS=["সাদা স্রাব","অনিয়মিত মাসিক","অনবরত মাসিক","মাসিক বন্ধ","দাঁত লেগে যাওয়া"];
 const secNote=x=>x.note||(GUIDES[x.name]?"দোয়া ও পদ্ধতি + ":"")+bn2(x.ids.size)+"টি আয়াত";
 const guideIds=(x,blocks)=>(blocks||[]).forEach(b=>{if(b.k==="v"&&b.s&&b.f)for(let a=b.f;a<=(b.t||b.f);a++)x.ids.add(b.s+":"+a)});
 /* অঙ্গের পাতার আলাদা চিকিৎসা (data/organ-treat.json, যেমন মাথা → মাথাব্যথা) রোগভিত্তিক তালিকায়ও যুক্ত হয়: একই নামের রোগ থাকলে তাতে পদ্ধতি বসে, না থাকলে নতুন নামে */
 const otGuide=it=>{const b=[];(it.ayah||[]).forEach(a=>b.push({k:"v",h:"📖 "+(a.ref||"আয়াত"),s:a.s,f:a.a,t:a.a}));if((it.steps||[]).length)b.push({k:"steps",h:"🧾 পদ্ধতি — ধাপে ধাপে",st:it.steps.map((t,i)=>["ধাপ "+bn2(i+1),t])});if(it.result)b.push({k:"info",h:"✅ ফল",p:it.result});if(it.ifNot)b.push({k:"info",h:"⚠ না কমলে",p:it.ifNot});return b};
 const addGSecs=(secs,CFG)=>{if(CFG!==DISEASE)return;
  Object.values(OT.d||{}).forEach(list=>(list||[]).forEach(it=>{if(!it||!it.title)return;let x=secs.find(y=>y.name===it.title);if(!x){x={name:it.title,ids:new Set(),note:"ধাপে ধাপে পদ্ধতি"};secs.push(x)}(it.ayah||[]).forEach(a=>x.ids.add(a.s+":"+a.a));if(!GUIDES[x.name])GUIDES[x.name]=otGuide(it)}));
  GSECS.forEach(n=>{let x=secs.find(y=>y.name===n);if(!x){x={name:n,ids:new Set(),note:"ধাপে ধাপে পদ্ধতি"};secs.push(x)}guideIds(x,GUIDES[n])})};
 const guideNode=blocks=>{const root=els("div","margin:8px 0 14px");
  const card=(h,warn)=>{const c=els("div","border:1px solid var(--border-light);border-radius:12px;padding:12px;margin:10px 0;background:var(--card-bg);"+(warn?"border-inline-start:4px solid #c0392b":""));if(h)c.appendChild(els("div","font-weight:800;font-size:15px;color:var(--primary);margin-bottom:8px",h));return c};
  const para=t=>els("div","line-height:1.75;font-size:14.5px;white-space:pre-line;margin-top:4px",t);
  blocks.forEach(b=>{
   if(b.k==="warn"||b.k==="info"){const c=card(b.h,b.k==="warn");c.appendChild(para(b.p));root.appendChild(c)}
   else if(b.k==="dua"){const c=card(b.h);c.appendChild(els("div","direction:rtl;text-align:center;font-size:23px;line-height:2.1;padding:6px 4px;border-radius:10px;background:color-mix(in srgb,var(--primary) 8%,transparent)",b.ar)).className="rs-ar";c.appendChild(els("div","margin-top:8px;font-size:14px;color:var(--text-muted);line-height:1.7",b.pr));c.appendChild(para(b.bn));const cp=copyBtn("📋 কপি",()=>b.ar+"\n"+b.pr+"\n"+b.bn,1);cp.style.marginTop="8px";c.appendChild(cp);if(b.p)c.appendChild(els("div","margin-top:8px;font-size:12.5px;color:var(--text-muted);line-height:1.6",b.p));root.appendChild(c)}
   else if(b.k==="steps"){const c=card(b.h);b.st.forEach((x,i)=>{const r=els("div","display:flex;gap:10px;align-items:flex-start;margin:10px 0 0");r.appendChild(els("div","flex:none;width:26px;height:26px;border-radius:50%;background:var(--primary);color:#fff;font-weight:800;font-size:13px;display:flex;align-items:center;justify-content:center",bn2(i+1)));const t=el("div");t.appendChild(els("div","font-weight:700;font-size:14.5px",x[0]));t.appendChild(els("div","font-size:14px;line-height:1.7;margin-top:2px;color:var(--text-muted)",x[1]));r.appendChild(t);c.appendChild(r)});root.appendChild(c)}
   else if(b.k==="v"){const c=card(null),d=document.createElement("details"),sm=document.createElement("summary");sm.style.cssText="cursor:pointer;font-weight:800;font-size:15px;color:var(--primary)";sm.textContent=b.h+" (দেখতে চাপুন)";d.appendChild(sm);const bx=el("div");bx.style.marginTop="8px";d.appendChild(bx);let ld=0;d.ontoggle=()=>{if(!d.open||ld)return;ld=1;bx.textContent="লোড হচ্ছে…";const L=gdList(b),unl=document.body.classList.contains("dr-cust"),rd=()=>{ld=0;d.ontoggle()};Promise.all([...new Set(L.map(x=>x[0]))].map(s=>Promise.all([chunk("a",s),chunk(TR,s)]).then(r=>[s,r]))).then(rs=>{const AB=Object.fromEntries(rs);bx.textContent="";if(unl){const tl=el("div","dg-ad");tl.appendChild(mkBtn("＋ আয়াত যোগ",async()=>{const x=prompt("সূরা:আয়াত লিখুন (যেমন 2:255)");if(x==null)return;const m=x.replace(/[০-৯]/g,q=>"০১২৩৪৫৬৭৮৯".indexOf(q)).trim().match(/^(\d+)\s*:\s*(\d+)$/);if(!m)return alert("এভাবে লিখুন: 2:255");const s=+m[1],a=+m[2];let A=null;if(s>=1&&s<=114)A=await chunk("a",s).catch(()=>null);if(!A||!A[a-1])return alert("এই আয়াত পাওয়া যায়নি");const k=s+":"+a;gdSave(b.h,r=>{r.del=r.del.filter(y=>y!==k);if(!r.add.includes(k))r.add.push(k)});rd()}));((GDE()[b.h]||{}).del||[]).forEach(k=>tl.appendChild(mkBtn("↩ "+bn2(k)+" ফেরান",()=>{gdSave(b.h,r=>{r.del=r.del.filter(y=>y!==k)});rd()})));bx.appendChild(tl)}L.forEach(([s,a])=>{const[A,B]=AB[s],v=el("div","rs-vi"),ar=el("div","rs-vt rs-ar"),bn=el("div","rs-vb");ar.textContent=(A||[])[a-1]||"";bn.textContent=((B||[])[a-1]||"");const MKg=xmGet("gd",s,a);if(MKg&&MKg.f){const t0=ar.textContent;ar.textContent="";arFill(ar,s,a,t0,0,[MKg.f,Math.min(MKg.t,t0.split(" ").length)])}if(MKg&&MKg.bn)xmBnPaint(bn,bn.textContent,MKg.bn);v.append(els("div","font-size:12px;color:var(--text-muted)","সূরা "+SN[s-1]+" — "+bn2(s)+":"+bn2(a)),ar,bn,playBtn(s,a,["gd"]),selBoxG(s,a,{h:b.h,ctx:"gd"}),xmBtn("gd",s,a,{cn:b.h,after:()=>{ld=0;d.ontoggle()}}));if(unl)v.append(icBtn("🗑","বাদ",()=>{if(!confirm("আয়াত "+bn2(s+":"+a)+" এই তালিকা থেকে বাদ দেবেন?"))return;const k=s+":"+a;gdSave(b.h,r=>{r.add=r.add.filter(y=>y!==k);if(s===b.s&&a>=b.f&&a<=b.t&&!r.del.includes(k))r.del.push(k)});rd()}));bx.appendChild(v)})}).catch(()=>{bx.textContent="লোড করা যায়নি"})};c.appendChild(d);root.appendChild(c)}
   else if(b.k==="ref"){const c=card(b.h),d=document.createElement("details"),sm=document.createElement("summary");sm.style.cssText="cursor:pointer;font-weight:700;font-size:14.5px;line-height:1.6;color:var(--accent)";sm.textContent=b.lb;d.appendChild(sm);const bx=el("div");bx.style.cssText="margin-top:10px;padding-top:8px;border-top:1px dashed var(--border-light)";bx.appendChild(els("div","direction:rtl;text-align:right;font-size:20px;line-height:2.1","")).className="rs-ar";bx.firstChild.textContent=b.ar;bx.appendChild(para(b.bn));bx.appendChild(els("div","margin-top:8px;font-size:13px;line-height:1.7;color:var(--text-muted)",b.gr));const ls=els("div","margin-top:8px;display:flex;flex-wrap:wrap;gap:8px");b.src.forEach(x=>{const a=document.createElement("a");a.href=x[1];a.target="_blank";a.rel="noopener";a.textContent="🔗 "+x[0]+" (sunnah.com)";a.style.cssText="font-size:13px;color:var(--primary);text-decoration:underline";ls.appendChild(a)});bx.appendChild(ls);d.appendChild(bx);c.appendChild(d);root.appendChild(c)}
  });return root};
 const showDiag=async(cfg)=>{window.__bq="";const CF=Object.assign({file:"quran-diagnosis.json?v="+DV+"d29",title:"🩺 রোগ নির্ণয় (ডায়াগনোসিস)",sq:"রোগ নির্ণয়",nm:"নির্ণয়",badge:["আয়াতে সরাসরি আছে","শব্দভিত্তিক"],intro:null},cfg&&(cfg.file||cfg.host)?cfg:{});GEN++;CURT=null;rs.classList.remove("on");pad.classList.remove("on");const out=CF.host||$("rsOut"),info=CF.infoEl||$("rsInfo");out.innerHTML="";info.textContent="লোড হচ্ছে…";q.value="";setDir();window.__sq=CF.sq;
  let D,DE;try{D=await dgFetch(CF.file);DE=await dgAll()}catch(e){info.textContent="তালিকা লোড করা যায়নি — ইন্টারনেট দেখে আবার চেষ্টা করুন";return}
  info.textContent="";D.groups.forEach(g=>g.cats=g.cats.filter(c=>c.keys.length));D.groups=D.groups.filter(g=>g.cats.length);if(CF.only!=null){D=Object.assign({},D,{groups:D.groups.filter(g=>g.section===CF.only)});}if(!CF.host)info.appendChild(els("div","font-weight:700;color:var(--primary);margin-bottom:4px",CF.only!=null?CF.only:CF.title));
  const resolve=sel=>{const terms=[];sel.forEach(x=>{const t=TOPICS.find(y=>y.name===x.topic);if(t)t.terms.forEach(y=>{if(x.all||(x.prefix?y[0].split(" — ")[0]===x.prefix:(x.titles||[]).includes(y[0])))terms.push(y)})});return terms};
  const keyList=cs=>{const list=[],seen=new Set();cs.forEach(c=>c.keys.forEach(k=>{const id=k.s+":"+k.a;if(!seen.has(id)){seen.add(id);const m=xmGet("dg|"+c._id,k.s,k.a),f=m&&m.f?m.f:((k.from>1||k.to<999)?k.from:0),t=m&&m.f?m.t:((k.from>1||k.to<999)?k.to:0);list.push(f>0&&t>=f?(m&&m.f?[k.s,k.a,0,f,t,1]:[k.s,k.a,0,f,t]):[k.s,k.a])}}));return{list}};
  const dz=/quran-(disease|mental)/.test(CF.file||""),secName=x=>dz?x:CF.sq+" "+x,audio=(cs,label,nm)=>{const w=els("div","margin-top:6px"),note=els("div","font-size:12px;color:var(--text-muted);margin-top:4px"),res=el("div"),b=mkBtn("🔊 "+label,()=>{window.__sq=nm||(CF.sq+" "+(cs.length===1?cs[0].name:label));const k=keyList(cs);if(k.list.length===1&&!k.list[0][3]&&setAll()<=1&&repOf(k.list[0][0],k.list[0][1])<=1){playOne(k.list[0][0],k.list[0][1],res,note);return}mergeAudio(k.list,res,t=>note.textContent=t)});b.style.margin="0";w.append(b,note,res);w.btn=b;return w};
  const ACATS=/quran-diagnosis/.test(CF.file||"")?dgDiseases(D.groups).filter(d=>!DGNOBTN.includes(d.name)).flatMap(d=>d.cats):D.groups.flatMap(g=>g.cats);let ALLROW=[];const allB=audio(ACATS,"সব রোগের "+CF.nm+" অডিও একসাথে ("+bn2(new Set(ACATS.flatMap(c=>c.keys.map(k=>k.s+":"+k.a))).size)+"টি আয়াত)",CF.only!=null?secName(CF.only):CF.sq);if(CF.only!=null&&GUIDES[CF.only]&&/quran-disease/.test(CF.file||""))out.appendChild(guideNode(GUIDES[CF.only]));if(D.groups.length){const rc=repCtl(),row=el("div","rs-top"),nAy=new Set(D.groups.flatMap(g=>g.cats.flatMap(c=>c.keys.map(k=>k.s+":"+k.a)))).size;
  allB.btn.textContent="🔊 সব অডিও ("+bn2(nAy)+"টি)";allB.btn.classList.add("rs-mb");
  row.dataset.all="1";allB.dataset.all="1";row.append(...rc.children,allB.btn);allB.style.marginTop="0";allB.style.marginBottom="10px";if(/quran-diagnosis/.test(CF.file||""))ALLROW=[row,allB];else out.append(row,allB)}
  out.appendChild(dgBar());const redraw=()=>{const y=scrollY;showDiag(cfg).then(()=>setTimeout(()=>window.scrollTo(0,y),400))};
  let curSec="";const MENU=/quran-diagnosis/.test(CF.file||""),BOX=new Map();
  const CATS=["বদনজর","জাদু","জিন"];
  for(const g of D.groups){const st0=out.children.length;
   if(!MENU&&g.section&&g.section!==curSec){curSec=g.section;const sg=D.groups.filter(x=>x.section===curSec),sc=sg.flatMap(x=>x.cats);
    out.appendChild(els("div","margin:22px 0 4px;padding:9px 12px;border-radius:10px;font-weight:800;font-size:16px;background:var(--primary);color:#fff",(g.sechd||("শুধু "+curSec+"-এর "+CF.nm))+" — "+bn2(sc.length)+"টি"));
    out.appendChild(audio(sc,(g.sechd||("শুধু "+curSec+"-এর "+CF.nm))+" অডিও",secName(curSec)))}
   const multi=D.groups.filter(x=>x.section===g.section).length>1;
   if(!MENU&&multi){out.appendChild(els("div","margin:14px 0 4px;padding:5px 12px;border-radius:10px;font-weight:700;background:color-mix(in srgb,var(--primary) 14%,transparent);color:var(--primary)",g.name+" — "+bn2(g.cats.length)+"টি"));out.appendChild(audio(g.cats,"এই ভাগের "+CF.nm+" অডিও",(g.section?secName(g.section):CF.sq)+" "+g.name))}
   for(const c of g.cats){
    const box=els("div","border:1px solid var(--border-light);border-radius:12px;padding:10px;margin:8px 0"),hd=els("div","display:flex;justify-content:space-between;align-items:baseline;gap:8px;flex-wrap:wrap");
    hd.append(els("b","font-size:15px",c.show||c.name),els("span","font-size:11.5px;padding:1px 8px;border-radius:9px;border:1px solid var(--border-light);color:"+(c.direct?"var(--primary)":"var(--text-muted)"),c.direct?CF.badge[0]:CF.badge[1]));box.appendChild(hd);if(c.loc)box.appendChild(els("div","font-size:12.5px;color:var(--primary);margin:2px 0 4px","📍 স্থান: "+c.loc));
    let KV=null;if(MENU)BOX.set(c,box);
    for(const k of c.keys){
     const v=el("div","rs-vi"),rf=el("div","rs-vr"),ar=el("div","rs-vt rs-ar"),bn=el("div","rs-vb"),va=el("div","rs-va"),wh=el("div","rs-ww"),wb=el("button","rs-wb","শব্দে শব্দে অর্থ");wb.type="button";
     rf.append("সূরা ",el("span","rs-ar",SN[k.s-1])," — "+bn2(k.s)+":"+bn2(k.a));
     let WW=null;
     wb.onclick=()=>{wh.classList.toggle("on");if(wh.firstChild||!WW)return;WW.forEach(([x,m,en])=>{const cl=el("div","rs-wc"),a2=el("div","rs-wa rs-ar",x),b2=el("div","rs-wm",m||"");cl.append(a2,b2);if(en){cl.append(el("div","rs-we",en));const pp=pronOf(en);if(pp)cl.append(el("div","rs-wp","উচ্চারণ: "+pp))}wh.appendChild(cl)})};
     const cpb=copyBtn("📋",()=>"সূরা "+SN[k.s-1]+" — "+k.s+":"+k.a+"\n"+ar.textContent+"\n"+bn.textContent,1);cpb.title="কপি";const sbx=selBoxG(k.s,k.a,{h:c.show||c.name,ctx:"dg|"+c._id,f:(k.from>1||k.to<999)?k.from:0,t:(k.from>1||k.to<999)?k.to:0}),MKC="dg|"+c._id,MK=xmGet(MKC,k.s,k.a),kf=MK&&MK.f?MK.f:k.from,kt=MK&&MK.f?MK.t:k.to,pt0=k.from>1||k.to<999,ebn=xmBtn(MKC,k.s,k.a,{f:pt0?k.from:0,t:pt0?k.to:0,cn:c.show||c.name,after:redraw});va.append(wb,cpb,playBtn(k.s,k.a,()=>((MKC&&xmGet(MKC,k.s,k.a)||{}).f||pt0)?(()=>{const mm=xmGet(MKC,k.s,k.a);return mm&&mm.f?[mm.f,mm.t]:[k.from,k.to]})():null),sbx,ebn);KV={va,wb,cpb,sbx,ebn};
     if(CF.pick)va.append(CF.pick(c,k,g));const dlb=dgDelBtn(c._id,"k",k.s+":"+k.a,redraw);va.append(dlb);if(KV)KV.del=dlb;v.append(rf,ar,bn,va,wh);box.appendChild(v);
     Promise.all([chunk("a",k.s),chunk(TR,k.s),chunk("w",k.s).catch(()=>null),wqLoad()]).then(([A,B,W])=>{const t=((A||[])[k.a-1]||"").split(" "),mk=wqMarks(k.s,k.a),sl=t.slice(kf-1,kt);sl.forEach((x,i)=>{if(i)ar.appendChild(document.createTextNode(" "));ar.appendChild(document.createTextNode(x));const q=mk[kf+i];if(q){ar.appendChild(document.createTextNode(" "));ar.appendChild(el("span","rs-wq",[...q].map(c=>WQL[c]||"").filter(Boolean).join(" ")))}});
      const ms=((W||[])[k.a-1]||"").split("|").slice(kf-1,kt);WW=sl.map((x,i)=>[x,ms[i],enAt(k.s,k.a,kf-1+i)]);
      const part=!(kf<=1&&kt>=t.length);let x=(B||[])[k.a-1]||"";if(MK&&MK.bn)x=x.split(" ").slice(MK.bn[0]-1,MK.bn[1]).join(" ");else if(k.bn)x=k.bn;else if(part){/* আয়াতের শুধু দেখানো অংশের অর্থ: bn না থাকলে শব্দার্থ — পুরো আয়াতের অনুবাদ নয় */const m=ms.join(" ").replace(/["“”]/g,"").trim();x=m?"শব্দার্থ: "+m:""}bn.textContent=x}).catch(()=>{ar.textContent="লোড করা যায়নি"})}
    const bt=els("div","display:flex;flex-wrap:wrap;gap:6px;margin-top:8px"),gt=o=>{if(CF.host){location.hash="#search";setTimeout(()=>goTopic(o),90)}else goTopic(o)};
    let tb=null;if(!MENU&&(c.treat||c.tk))bt.appendChild(tb=mkBtn("📚 চিকিৎসা",()=>{if(/quran-diagnosis/.test(CF.file||"")){const go=()=>dgTreatPage(c._id);if(CF.host){location.hash="#search";setTimeout(go,90)}else go();return}const terms=resolve(c.treat);if(!terms.length)return alert("এই রোগের জন্য আয়াতের তালিকা পাওয়া যায়নি");gt({name:c.name,fname:cnm,terms,intro:"“"+c.name+"” — সংশ্লিষ্ট সব আয়াত",ordered:false});window.scrollTo({top:0,behavior:"smooth"})}));
    const cnm=(g.section&&g.section!==c.name?secName(g.section)+" ":CF.sq+" ")+c.name,au=audio([c],"অডিও",cnm);if(KV&&c.keys.length===1){KV.va.className="rs-va rs-va1";KV.va.replaceChildren(...[tb,KV.cpb,au.btn,KV.wb,KV.sbx,KV.ebn,KV.del].filter(Boolean));box.append(au)}else{/* চিকিৎসা ও অডিও বোতাম এক লাইনে; জায়গা কম হলে লেখার সাইজ নিজে ছোট হয় */const pr=el("div","rs-pair");pr.append(...[tb,au.btn].filter(Boolean));box.append(pr,au)}const tl=dgTools(c._id,"k",DE,redraw);if(KV&&c.keys.length===1){const ad=tl.firstChild;ad.classList.add("dg-ci");KV.va.append(ad)}else{const ad=tl.firstChild;ad.classList.add("dg-ci");hd.append(ad)}if(tl.firstChild)box.appendChild(tl);if(!MENU)out.appendChild(box)}if(g.hd&&g.hd.length)out.appendChild(hdBox(g));if(CATS.includes(g.section))for(let i=st0;i<out.children.length;i++)out.children[i].dataset.cat=g.section}
   if(MENU)dgMenu(out,CF.host?"dgh":"dg",D.groups,(p,d,all)=>{if(d.cats.length>1)p.appendChild(audio(d.cats,"এই রোগের "+CF.nm+" অডিও",CF.sq+" "+d.name));d.cats.forEach(c=>p.appendChild(BOX.get(c)));const T=d.cats.filter(c=>dgHasTreat(c,DE));if(T.length){p.appendChild(els("div","margin:16px 0 4px;font-weight:800;font-size:16px;color:var(--primary)","📚 চিকিৎসা"));T.forEach(c=>p.appendChild(dgTreatBox(c,!all&&T.length===1,T.length>1?"":"চিকিৎসা: ")))}},h=>h.append(...ALLROW));
  if(!CF.host)window.scrollTo({top:rs.getBoundingClientRect().top+scrollY-60,behavior:"smooth"})};
 /* হাদীস ও দু'আ বক্স: ভাগের "hd" তালিকা (ডেটায় হুবহু বসানো, উৎস fawazahmed0/hadith-api; রেফারেন্স ও মান যাচাই করা) */
const hdBox=g=>{const box=els("div","border:1px solid var(--border-light);border-radius:12px;padding:10px;margin:12px 0;background:color-mix(in srgb,var(--primary) 5%,transparent)");box.appendChild(els("b","font-size:15px;display:block;margin-bottom:6px","📖 হাদীস ও দু’আ — "+bn2(g.hd.length)+"টি"));if(g.hdnote)box.appendChild(els("div","font-size:12.5px;color:var(--text-muted);margin:0 0 8px",g.hdnote));for(const h of g.hd){const d=document.createElement("details");d.style.cssText="margin:6px 0";const sm=document.createElement("summary");sm.style.cssText="cursor:pointer;font-weight:600;font-size:14px";sm.textContent=bn2(h.ref)+(h.gr?" · "+h.gr:"");const ar=el("div","rs-vt rs-ar",h.ar),bn=el("div","rs-vb",h.bn),va=el("div","rs-va");ar.style.cssText="margin-top:8px";const cp=copyBtn("📋",()=>h.ref+"\n"+h.ar+"\n"+h.bn,1);cp.title="কপি";va.append(cp);d.append(sm,ar,bn,va);box.appendChild(d)}return box};
const DISEASE={file:"quran-disease.json?v="+DV+"x10",title:"💊 শারীরিক রোগ ও আরোগ্যের আয়াত",sq:"শারীরিক রোগ",nm:"আয়াত",badge:["সরাসরি আছে","অঙ্গ অনুযায়ী কাছের আয়াত"],intro:"প্রথমে ঠিক করা হয়েছে রোগটি শরীরের কোন কোন অঙ্গ বা বিষয়ের সাথে সম্পর্কিত; তারপর প্রতিটির জন্য সবচেয়ে কাছের একটি আয়াত (শুধু প্রাসঙ্গিক অংশ)। প্রতিটির নিচে “মিল” লেখা আছে — আয়াতে সরাসরি রোগ/অঙ্গের শব্দ আছে, নাকি শুধু অর্থ বা শব্দের মিল। কুরআনে রোগের নাম (যেমন অর্শ/বাওয়াসির) নেই, তাই অঙ্গ ও লক্ষণের শব্দ ধরে কাছের আয়াত নেওয়া হয়েছে; কোনোটি আয়াতে সরাসরি রোগের কথা নয়। প্রতিটি অঙ্গের নিচে ‘চিকিৎসা: এই রোগের সব আয়াত’ বোতামে ওই অঙ্গের সব আয়াত ও মার্জ অডিও। খসড়া তালিকা: ব্যবহারের আগে আলেম বা অভিজ্ঞদের পর্যালোচনা প্রয়োজন।"};
 const MENTAL={file:"quran-mental.json?v="+DV+"m4",title:"🧠 মানসিক সমস্যা ও সান্ত্বনার আয়াত",sq:"মানসিক সমস্যা",nm:"আয়াত",badge:["সরাসরি আছে","অর্থের মিল"],intro:null};

 /* ───── হোম: রোগীর তথ্য + পুরো রোগ নির্ণয় একসাথে; প্রতিটি আয়াতের পাশে টিক; নিচে WhatsApp-এ পাঠানো ───── */
 window.__drHomeF=f=>{const H=$("drHome"),M={nazar:"বদনজর",jadu:"জাদু",jin:"জিন"},c=M[f];if(!H)return;if(c)H.dataset.f=c;else delete H.dataset.f;const t=$("drHomeT");if(t)t.textContent=c?"🩺 প্রতিক্রিয়া ভিত্তিক রোগ নির্ণয়":"🩺 রোগ নির্ণয় (ডায়াগনোসিস)"};
 {let built=false;const SEL=new Map();
  window.__drHome=()=>{if(built)return;built=true;const H=$("drHome");if(!H)return;
   H.innerHTML="";const lg=k=>lsGet(k,"");
   {const t0=els("div","font-weight:800;font-size:18px;color:var(--primary);margin:4px 2px 10px","🩺 রোগ নির্ণয় (ডায়াগনোসিস)");t0.id="drHomeT";H.appendChild(t0)}
   /* আগের "চিকিৎসা" অপশনে যা আসত (বদনজর·জাদু·জিনের চিকিৎসা ও আমল) এখন আমলের ভেতরে */
   const card=els("div","display:flex;gap:8px;padding:10px;border:1px solid var(--border-light);border-radius:16px;background:var(--card-bg);margin:0 0 12px");
   
   const nm=document.createElement("input"),ph=document.createElement("input");
   [[nm,"Patient name","text","hmName","drPtN"],[ph,"WhatsApp","tel","hmPh","drPtP"]].forEach(([i,pl,t,id,key])=>{i.className="dr-find";i.style.cssText="flex:1;min-width:0;width:auto;margin:0;";i.type=t;i.id=id;i.placeholder=pl;i.autocomplete="off";i.value=lg(key);i.oninput=()=>lsSet(key,i.value);if(t==="tel")i.inputMode="tel";card.appendChild(i)});
   H.appendChild(card);
   /* সময়/মেয়াদের আয়াত এখন রোগ নির্ণয়ের অন্য ভাগগুলোর মতোই তালিকার একেবারে নিচে (data/quran-diagnosis.json) */
   const TM=[],DU=[],TSEL=new Set();let DSEL=null;const refTxt=r=>"সূরা "+SBN[r[0]-1]+" "+bn2(r[0])+":"+bn2(r[1]);
   const info=el("div"),out=el("div");H.append(info,out);
   const bar=els("div","margin:18px 0 6px;padding:12px;border:1px solid var(--border-light);border-radius:16px;background:var(--card-bg);text-align:center");
   const cnt=els("div","font-size:13px;color:var(--text-muted);margin-bottom:8px","কোনো আয়াত বাছা হয়নি");
   const upd=()=>{cnt.textContent=SEL.size?"✔ "+bn2(SEL.size)+"টি আয়াতে রিয়্যাকশন বাছা হয়েছে":"কোনো আয়াত বাছা হয়নি"};
   const send=mkBtn("📤 রোগীর WhatsApp-এ পাঠান",()=>{
    const name=nm.value.trim();let n=ph.value.replace(/[০-৯]/g,d=>"০১২৩৪৫৬৭৮৯".indexOf(d)).replace(/\D/g,"");
    if(!n){alert("রোগীর WhatsApp নম্বর লিখুন");ph.focus();return}
    if(n.startsWith("00"))n=n.slice(2);else if(n.startsWith("0"))n="88"+n;else if(n.length===10)n="880"+n;
    if(!SEL.size&&!TSEL.size&&!DSEL){alert("কমপক্ষে একটি আয়াতের পাশে টিক দিন বা সময় বাছুন");return}
    const by=new Map();SEL.forEach(x=>{const k=(x.sec?x.sec+" — ":"")+x.name;if(!by.has(k))by.set(k,[]);by.get(k).push("সূরা "+x.sn+" "+bn2(x.s)+":"+bn2(x.a))});
    let m="আসসালামু আলাইকুম"+(name?", "+name:"")+"।\n"+(SEL.size?"রুকইয়াহ রোগ নির্ণয়ে আয়াত শোনার সময় আপনার রিয়্যাকশন হয়েছে যেগুলোতে:\n":"");
    by.forEach((l,k)=>{m+="\n• "+k+"\n   "+l.join("، ")});
    if(TSEL.size){m+="\n\n⏱ সমস্যা বাড়ে: "+[...TSEL].join(", ");TM.forEach(([n,r])=>{if(TSEL.has(n))m+="\n   "+n+" — আয়াত: "+r.map(refTxt).join("، ")});}
    if(DSEL){const r=DU.find(x=>x[0]===DSEL)[1];m+="\n\n⏳ সমস্যা চলছে: "+DSEL+"\n   আয়াত (সময়-এককের উল্লেখ): "+r.map(refTxt).join("، ")}
    m+="\n\n— Daily Ruqyah";
    const a=document.createElement("a");a.href="https://wa.me/"+n+"?text="+encodeURIComponent(m);a.target="_blank";a.rel="noopener";document.body.appendChild(a);a.click();a.remove()});
   send.style.margin="0";bar.append(cnt,send);H.appendChild(bar);
   const pick=(c,k,g)=>{const id=c.name+"|"+k.s+":"+k.a+":"+k.from,lb=els("label","display:inline-flex;align-items:center;gap:6px;margin:0 0 0 auto;padding:4px 10px;border:1px dashed var(--accent);border-radius:999px;font-size:12.5px;color:var(--primary);cursor:pointer;white-space:nowrap"),cb=document.createElement("input");
    cb.type="checkbox";cb.style.cssText="width:18px;height:18px;accent-color:var(--primary)";cb.checked=SEL.has(id);
    cb.onchange=()=>{if(cb.checked)SEL.set(id,{sec:g.section||"",name:c.name,s:k.s,a:k.a,sn:SN[k.s-1]});else SEL.delete(id);upd()};
    lb.append(els("span",null,"রিয়্যাকশন হয়েছে"),cb);return lb};
   showDiag({host:out,infoEl:info,pick})};}
  window.__drOpenTopic=n=>{const t=TOPICS.find(x=>x.name===n);if(t){q.value=t.name;setDir();rs.classList.remove("on");$("rsBox").classList.add("dr-tonly","dr-topic");goTopic(t);if(GITN[n])window.__drGit($("rsOut").parentNode,n,$("rsOut"))}};
 /* ───── শরীরের প্রতিটি পয়েন্টে থাকা গিঁট ধ্বংসের রুকইয়াহ (বদনজর / জাদু / জিন): একটি আয়াত (বদনজর/জাদু/জিনের) একবার + একটি অঙ্গের আয়াত একবার, এই জোড়া ১১ বার; তারপর পরের জোড়া — সবগুলো অঙ্গ ও সবগুলো আয়াত শেষ হওয়া পর্যন্ত। অডিও শোনার সময় সমস্যা হওয়া অঙ্গে টিক দেওয়ার তালিকাও থাকে। ───── */
 const GITN={"বদনজর":{noun:"বদনজরের",src:["বদনজর"],types:null},"জাদু":{noun:"জাদুর",src:["জাদু","জাদুর প্রকার"],types:"জাদুর প্রকার"},"জিন":{noun:"জিনের",src:["জিন","চালানের প্রকার"],types:"চালানের প্রকার"}};
 const gitMarks=k=>{try{return new Set(JSON.parse(localStorage.getItem("drGitMarks:"+k)||"[]"))}catch(e){return new Set()}};
 const gitSave=(k,s)=>{try{localStorage.setItem("drGitMarks:"+k,JSON.stringify([...s]))}catch(e){}};
 const GAUD=new Map();
 const gitGroups=C=>{const tp=C.types?TOPICS.find(x=>x.name===C.types):null,G=[],ix=new Map();if(tp)tp.terms.forEach(x=>{const n=String(x[0]).split(" — ")[0];if(!ix.has(n)){ix.set(n,G.length);G.push({name:n,terms:[]})}G[ix.get(n)].terms.push(x)});return G};
 function gitAudio(kind,sv,say){const C=GITN[kind],k=kind+"|"+sv;let e=GAUD.get(k);
  if(!e){e={say:()=>{},out:el("div")};e.p=(async()=>{{const hit=await PRE.get("aud",audKey("git|"+k));if(hit&&hit.blob&&hit.blob.size>2048){preAudioInto(e.out,hit.blob,"শরীরের গিঁট ধ্বংসের রুকইয়াহ "+k);e.cached=true;e.done=true;return e}}await loadRoots();const B=[],seen=new Set(),add=l=>l.forEach(x=>{const id=x[0]+":"+x[1];if(!seen.has(id)){seen.add(id);B.push(x)}});
    if(sv!==""){const tp=TOPICS.find(x=>x.name===C.types);add(await topicKeys({terms:gitGroups(C)[+sv].terms}))}else for(const n of C.src){const tt=TOPICS.find(x=>x.name===n);if(tt)add(await topicKeys(tt))}
    const O=[],s2=new Set();for(const o of ORG)for(const x of await topicKeys({terms:o[2]}))if(!s2.has(x[0]+":"+x[1])){s2.add(x[0]+":"+x[1]);O.push(x)}
    if(!B.length||!O.length)throw new Error("empty");
    const list=[];/* প্রতিটি অঙ্গের আয়াত স্থির; তার সাথে ১১টি আলাদা আয়াত (বদনজর/জাদু/জিনের) পরপর: আয়াত-১, অঙ্গ, আয়াত-২, অঙ্গ … ; পরের অঙ্গে ওই তালিকার পরের ১১টি */for(let j=0;j<O.length;j++)for(let k=0;k<11;k++)list.push(B[(11*j+k)%B.length],O[j]);
    const st={};await mergeAudio(list,e.out,t=>e.say(t),{rep:1,set:1,memo:true,noplay:true,name:"শরীরের গিঁট ধ্বংসের রুকইয়াহ "+kind+(sv!==""?" "+String(tp0(C,sv)):""),stat:st});e.done=true;
    try{const a=e.out.querySelector("audio");if(a&&st.ok&&!st.bad){const b=await(await fetch(a.src)).blob();if(b.size>2048)PRE.put("aud",audKey("git|"+k),b,{})}}catch(x){console.error(x)}return e})().catch(err=>{GAUD.delete(k);throw err});GAUD.set(k,e)}
  if(say)e.say=say;return e}
 const tp0=(C,sv)=>{const g=gitGroups(C)[+sv];return g?g.name:""};
 /* মৌলিক নীতি ৫: অডিও শোনার সময় টিক করা অঙ্গগুলো দিয়েই একই প্যাটার্নে (আয়াত-১, অঙ্গ, আয়াত-২, অঙ্গ … ১১ বার) নতুন অডিও। আয়াতের জোড়া পুরো অডিওর সাথে হুবহু মেলে (যে জোড়া শুনে প্রতিক্রিয়া হয়েছিল সেটাই থাকে) */
 function gitTickAudio(kind,marks,say){const C=GITN[kind],e={say:say||(()=>{}),out:el("div")};
  e.p=(async()=>{await loadRoots();const B=[],seen=new Set(),add=l=>l.forEach(x=>{const id=x[0]+":"+x[1];if(!seen.has(id)){seen.add(id);B.push(x)}});
   for(const n of C.src){const tt=TOPICS.find(x=>x.name===n);if(tt)add(await topicKeys(tt))}
   const idx=new Map(),s2=new Set();let j0=0;for(const o of ORG)for(const x of await topicKeys({terms:o[2]})){const id=x[0]+":"+x[1];if(!s2.has(id)){s2.add(id);idx.set(id,j0++)}}
   const T=[],s3=new Set();let fb=j0;for(const o of ORG){const nm=o[0].split(" (")[0];if(!marks.has(nm))continue;for(const x of await topicKeys({terms:o[2]})){const id=x[0]+":"+x[1];if(s3.has(id))continue;s3.add(id);T.push([idx.has(id)?idx.get(id):fb++,x])}}
   if(!B.length||!T.length)throw new Error("empty");T.sort((a,b)=>a[0]-b[0]);
   const list=[];for(const [j,x] of T)for(let k=0;k<11;k++)list.push(B[(11*j+k)%B.length],x);
   await mergeAudio(list,e.out,t=>e.say(t),{rep:1,set:1,memo:true,noplay:true,name:"শরীরের গিঁট ধ্বংসের রুকইয়াহ "+kind+" (টিক করা অঙ্গ)"});e.done=true;return e})();return e}
 window.__drGitAudio=gitAudio;window.__drGitCount=k=>{const C=GITN[k],tp=C.types?TOPICS.find(x=>x.name===C.types):null;return 1+gitGroups(C).length};
 window.__drGit=(host,kind,before,uid)=>{const C=GITN[kind];if(!C||!host)return;const gid=uid?"drGit-"+uid:"drGit",old=document.getElementById(gid);if(old){old.querySelectorAll("audio").forEach(a=>{try{a.pause()}catch(e){}});old.remove()}
  const box=els("div","margin:14px 0 16px;padding:12px 12px 14px;border-radius:14px;background:var(--primary-light,#e6efe9);border:1.5px solid var(--accent)");box.id=gid;
  box.append(els("div","font-weight:800;font-size:17px;line-height:1.6;color:var(--accent);text-align:center;margin:0 0 8px","শরীরের প্রতিটি পয়েন্টে থাকা "+C.noun+" গিঁট ধ্বংসের রুকইয়াহ"));
  box.append(els("div","font-size:13.5px;line-height:1.7;color:var(--text-main);margin:0 0 10px","অডিও তৈরি হবে এভাবে: শরীরের একটি অঙ্গের আয়াত স্থির থাকে; তার সাথে "+C.noun.replace(/র$/,"")+"র ১১টি আলাদা আয়াত একটার পর একটা আঘাত করে — আয়াত-১, অঙ্গ, আয়াত-২, অঙ্গ, আয়াত-৩, অঙ্গ… ১১ বার। এরপর পরের অঙ্গে একইভাবে। এভাবে অঙ্গে থাকা গিঁটগুলো ভাঙা হয়।"));
  const tpD=C.types?TOPICS.find(x=>x.name===C.types):null,names=[C.types?"সব "+C.noun.replace(/র$/,""):C.noun.replace(/র$/,"")].concat(gitGroups(C).map(g=>g.name));
  const rw=els("div","display:flex;flex-direction:column;gap:8px");
  names.forEach((nm,i)=>{const sv=i===0?"":String(i-1),r=els("div","border-radius:12px;background:var(--card-bg);border:1px solid var(--border-light);padding:8px 10px"),hd=els("div","display:flex;align-items:center;gap:8px"),host2=els("div","margin-top:6px"),stt=els("div","font-size:12.5px;color:var(--text-muted)");host2.hidden=true;
   const b=mkBtn("🔊 অডিও",async()=>{if(!host2.hidden){host2.hidden=true;host2.querySelectorAll("audio").forEach(a=>{try{a.pause()}catch(e){}});return}host2.hidden=false;host2.textContent="";const g=gitAudio(kind,sv,t=>stt.textContent=t);stt.textContent=g.done?"":"⏳ তৈরি হচ্ছে…";host2.append(stt);try{await g.p;stt.textContent="";host2.append(g.out);const au=g.out.querySelector("audio");if(au&&!host2.hidden&&host2.isConnected)au.play().catch(()=>{})}catch(x){console.error(x);stt.textContent="অডিও তৈরি করা যায়নি"}});
   b.style.cssText+=";margin:0;flex:none";hd.append(els("b","flex:1;font-size:15.5px;line-height:1.5",nm),b);r.append(hd,host2);rw.append(r)});
  box.append(rw);
  box.append(els("div","font-weight:700;color:var(--accent);margin:12px 0 4px","📍 অডিও শোনার সময় যে অঙ্গে সমস্যা বা প্রতিক্রিয়া হবে, সাথে সাথে এই তালিকায় সেই অঙ্গে টিক দিন"));
  const mk=gitMarks(kind),grid=els("div","display:grid;grid-template-columns:1fr 1fr;gap:6px");
  ORG.forEach(o=>{const nm=o[0].split(" (")[0],lb=els("label","display:flex;align-items:center;gap:8px;padding:8px 10px;border-radius:10px;background:var(--card-bg);border:1px solid var(--border-light);font-size:14.5px;cursor:pointer"),cb=document.createElement("input");cb.type="checkbox";cb.checked=mk.has(nm);cb.style.cssText="width:20px;height:20px;accent-color:var(--primary);flex:none";cb.onchange=()=>{if(cb.checked)mk.add(nm);else mk.delete(nm);gitSave(kind,mk)};lb.append(cb,els("span",null,nm));grid.append(lb)});
  box.append(grid);const clr=mkBtn("✖ সব টিক মুছুন",()=>{mk.clear();gitSave(kind,mk);grid.querySelectorAll("input").forEach(c=>c.checked=false)});clr.style.margin="10px 0 0";box.append(clr);
   {const stt2=els("div","font-size:12.5px;color:var(--text-muted);margin-top:8px"),h2=els("div","margin-top:6px");
   const gb=mkBtn("🔊 টিক করা অঙ্গের অডিও তৈরি করুন",async()=>{h2.textContent="";if(!mk.size){stt2.textContent="আগে অন্তত একটি অঙ্গে টিক দিন";return}stt2.textContent="⏳ টিক করা "+mk.size+"টি অঙ্গের অডিও তৈরি হচ্ছে…";const g=gitTickAudio(kind,new Set(mk),t=>stt2.textContent=t);try{await g.p;stt2.textContent="";h2.append(g.out);const au=g.out.querySelector("audio");if(au&&h2.isConnected&&!h2.hidden)au.play().catch(()=>{})}catch(x){console.error(x);stt2.textContent="অডিও তৈরি করা যায়নি"}});
   gb.style.margin="10px 0 0";gb.style.display="block";box.append(gb,stt2,h2)}
 if(before&&before.parentNode)before.parentNode.insertBefore(box,before);else host.prepend(box)};
const DGNSEC={nazar:"বদনজর",jadu:"জাদু",jin:"জিন"};window.__drOpenDiag=(slug)=>DGNSEC[slug]?showDiag({file:"quran-diagnosis.json?v="+DV+"d29",only:DGNSEC[slug]}):showDiag();
/* হোমের নিচের কার্ড (ডায়াগনোসিস/চিকিৎসা), তিন গ্রুপ একসাথে:
   ডায়াগনোসিস = quran-diagnosis.json-এর প্রতিটি বিষয়ের মৌলিক আয়াত; চিকিৎসা = ওই প্রতিটি বিষয়ের (c.treat) সংশ্লিষ্ট সব আয়াত */
{const DGNF="quran-diagnosis.json?v="+DV+"d29",
 dgnKeys=async()=>{const D=await dgFetch(DGNF),seen=new Set(),out=[];D.groups.forEach(gr=>gr.cats.forEach(c=>c.keys.forEach(k=>{const id=k.s+":"+k.a;if(!seen.has(id)){seen.add(id);out.push([k.s,k.a])}})));return out.sort((a,b)=>a[0]-b[0]||a[1]-b[1])},
 dtxKeys=async()=>{await loadRoots();const D=await dgFetch(DGNF),E=await dgAll(),seen=new Set(),out=[];for(const g of D.groups)for(const c of g.cats)for(const k of await dgTreatKeys(c,E)){const id=k[0]+":"+k[1];if(!seen.has(id)){seen.add(id);out.push(k)}}return out};
 window.__drXKeys("ডায়াগনোসিস · বদনজর জাদু জিন",dgnKeys);
 window.__drXKeys("চিকিৎসা · বদনজর জাদু জিন",dtxKeys);
 /* সাত-অক্ষের চার্টের চিকিৎসা-পাতার জন্য: ধরনের নাম → ওই ধরনের চিকিৎসা-বিষয়ের সংশ্লিষ্ট সব আয়াত ([{name,keys:[[s,a]]}]); নিচের কার্ডের চিকিৎসা পাতার মতোই (c.treat + কাস্টমাইজের যোগ/বাদ) */
  window.__drTyTreat=async names=>{await loadRoots();const D=await dgFetch(DGNF),E=await dgAll(),by={};D.groups.forEach(g=>g.cats.forEach(c=>by[c.name]=c));const out=[];for(const n of names){const c=by[n];if(c)out.push({name:n,keys:await dgTreatKeys(c,E)})}return out};
  window.__drOpenTreatAll=()=>dgTreatPage();window.__drTreatId=id=>dgTreatPage(id)}window.__drOpenDisease=()=>showDiag(DISEASE);window.__drOpenMental=()=>showDiag(MENTAL);
 /* নামের তালিকা: প্রতিটি রোগ/অঙ্গের নাম আলাদা; নামে চাপলে শুধু সেটার আয়াত */
 const DIS_KEEP=new Set(["পাইলস (অর্শ/বাওয়াসির)","জ্বর","ক্যান্সার","পাতলা পায়খানা","আমাশয়","কোষ্ঠকাঠিন্য (পায়খানা কষা)","যৌন দুর্বলতা","চর্মরোগ (শ্বেতী/কুষ্ঠ)","জন্ডিস","তোতলামি ও কথা আটকে যাওয়া","ডায়াবেটিস ও স্থূলতা","উচ্চ রক্তচাপ ও হৃদরোগ","কিডনি ও প্রস্রাবের সমস্যা","মৃগী, খিঁচুনি ও অজ্ঞান হয়ে পড়া","স্ট্রোক, অবশ হওয়া ও প্যারালাইসিস","স্মৃতিশক্তি দুর্বলতা ও ভুলে যাওয়া","সন্তান না হওয়া (বন্ধ্যাত্ব)","মাসিক ও জরায়ুর সমস্যা","গর্ভাবস্থা ও প্রসববেদনা","দীর্ঘমেয়াদি ও জটিল রোগে ধৈর্য","হাড় ভাঙা, ক্ষত ও আঘাত","বার্ধক্যজনিত দুর্বলতা","সংক্রামক রোগ ও মহামারী","থাইরয়েড ও গলার গ্রন্থির সমস্যা","চুল পড়া ও অকালে চুল পাকা","শিশুর দুধপান ও পুষ্টি","লিভার ও পরিপাকতন্ত্রের রোগ","হাঁপানি ও শ্বাসনালীর সমস্যা","অ্যালার্জি, ব্রণ ও ত্বকের সমস্যা","রক্তস্বল্পতা ও রক্তের সমস্যা","খাওয়ার অভ্যাসের সমস্যা (অতিভোজন/অরুচি)","শিশুর কান্না, অস্থিরতা ও সুরক্ষা","অনিদ্রা, ঘুমে ভয় ও দুঃস্বপ্ন"].map(x=>x.normalize("NFC")));
 const keepDis=(secs,CFG)=>CFG===DISEASE?secs.filter(x=>DIS_KEEP.has(String(x.name).normalize("NFC"))):secs;
 const showNames=(title,items,sub,up)=>{GEN++;$("rsBox").classList.add("dr-tonly");CURT=null;window.__bq="";rs.classList.remove("on");pad.classList.remove("on");const out=$("rsOut"),info=$("rsInfo");out.innerHTML="";info.textContent="";if(title)info.appendChild(els("div","font-weight:700;color:var(--primary);margin-bottom:4px",title));if(sub)info.appendChild(els("div","font-size:13px;color:var(--text-muted);margin-bottom:8px",sub));
  const w=els("div","display:flex;flex-direction:column;gap:8px;margin-top:8px");
  items.forEach(it=>{if(it.head){w.appendChild(els("div","margin:12px 2px 0;padding-bottom:6px;border-bottom:1.5px solid var(--accent);font-weight:800;font-size:15px;color:var(--accent)",it.head));return}const b=document.createElement("button");b.type="button";b.className="dr-btn dr-btn-row";b.appendChild(els("span",null,it.name));const e=els("span","font-size:12px;font-weight:400;color:var(--text-muted);white-space:nowrap",(it.note?it.note+"  ":"")+"›");b.appendChild(e);b.onclick=()=>{window.__drPushSub&&window.__drPushSub(()=>showNames(title,items,sub,up));it.fn()};w.appendChild(b)});
  out.appendChild(w);window.scrollTo({top:rs.getBoundingClientRect().top+scrollY-60,behavior:"smooth"})};
 const nameList=async(CFG,title,sub,up)=>{GEN++;$("rsInfo").textContent="লোড হচ্ছে…";$("rsOut").innerHTML="";let D;try{D=await rsFetch(BASE+CFG.file)}catch(e){$("rsInfo").textContent="তালিকা লোড করা যায়নি — ইন্টারনেট দেখে আবার চেষ্টা করুন";return}
  const secs=[];D.groups.forEach(g=>{let x=secs.find(y=>y.name===g.section);if(!x)secs.push(x={name:g.section,ids:new Set()});g.cats.forEach(c=>c.keys.forEach(k=>x.ids.add(k.s+":"+k.a)))});
  {const f=keepDis(secs,CFG).slice();secs.length=0;f.forEach(x=>secs.push(x))}await loadOT();addGSecs(secs,CFG);const back=()=>nameList(CFG,title,sub,up);
  showNames(title,secs.map(x=>({name:x.name,note:secNote(x),fn:()=>{$("rsBox").classList.add("dr-tonly");showDiag(Object.assign({},CFG,{only:x.name,back}));}})),sub,up)};
 const OT={d:null};
 const loadOT=async()=>{if(OT.d)return OT.d;try{OT.d=await rsFetch(BASE+"organ-treat.json?v=3")}catch(e){OT.d={}}return OT.d};
 /* অঙ্গে চাপলে: ওই অঙ্গের জন্য সমস্যাভিত্তিক চিকিৎসা (data/organ-treat.json) থাকলে সমস্যার হেডিং + নিচে চিকিৎসার আয়াত ও নিয়ম; না থাকলে আগের মতো শব্দভিত্তিক আয়াত */
 /* সম্পূর্ণ আমল একসাথে কপি/শেয়ার: শিরোনাম, আয়াত, নিয়ম, ফল — সব এক লেখায় */
window.__drAmolBar=(host,getText,title)=>{const row=els("div","display:flex;gap:8px;margin:10px 0 2px;flex-wrap:wrap");row.className="dr-ab";
 const cp=mkBtn("📋 সম্পূর্ণ আমল কপি",async()=>{const ok=await copyTxt(getText());const o=cp.textContent;cp.textContent=ok?"✅ কপি হয়েছে":"⚠️ কপি হয়নি";setTimeout(()=>cp.textContent=o,1800)}),
  sh=mkBtn("📤 শেয়ার",async()=>{const t=getText();try{if(navigator.share){await navigator.share({title:title||"আমল",text:t});return}}catch(e){if(e&&e.name==="AbortError")return}const ok=await copyTxt(t);const o=sh.textContent;sh.textContent=ok?"✅ কপি হয়েছে (পেস্ট করে পাঠান)":"⚠️";setTimeout(()=>sh.textContent=o,2200)});
 cp.style.margin=sh.style.margin="0";row.append(cp,sh);host.appendChild(row);return row};
const organText=it=>{const o=[String(it.title||"")];(it.ayah||[]).forEach(a=>{o.push("",a.ar||"");if(a.ref)o.push(a.ref)});if(it.steps&&it.steps.length){o.push("");it.steps.forEach((x,i)=>o.push(bn2(i+1)+". "+x))}if(it.result)o.push("",it.result);if(it.ifNot)o.push("",it.ifNot);o.push("","— ডেইলি রুকইয়াহ অ্যাপ");return o.join("\n")};
const renderOrganTreat=(n,list)=>{GEN++;CURT=null;window.__bq="";window.__sq=n;rs.classList.remove("on");pad.classList.remove("on");const box=$("rsBox");box.classList.add("dr-tonly","dr-topic");const out=$("rsOut"),info=$("rsInfo");out.innerHTML="";info.textContent="";
  const wrap=els("div","display:flex;flex-direction:column;gap:12px");
  list.forEach(it=>{const g=el("div","rs-grp");g.appendChild(el("div","rs-gh",it.title));g.lastChild.style.cssText="font-size:19px;font-weight:800;letter-spacing:0;margin-bottom:12px;padding-left:56px";
   (it.ayah||[]).forEach(a=>{const c=els("div","text-align:center;padding:12px 8px;margin-bottom:10px;border-radius:12px;background:var(--primary-light,#e6efe9)");const ar=el("div","rs-ar",a.ar);ar.style.cssText="font-size:calc(var(--ar-size,26px) + 2px);line-height:2;color:var(--primary);font-weight:700";c.appendChild(ar);if(a.ref)c.appendChild(els("div","font-size:12.5px;color:var(--text-muted);margin-top:2px",a.ref));g.appendChild(c)});
   if(it.steps&&it.steps.length){const ol=els("div","margin:0 0 10px;line-height:1.9;font-size:16px;color:var(--text-main)");it.steps.forEach((x,i)=>ol.appendChild(els("div","display:flex;gap:8px","")).append(els("span","flex:none;font-weight:700;color:var(--primary)",bn2(i+1)+"."),el("span",null,x)));g.appendChild(ol)}
   if(it.result)g.appendChild(els("div","margin:0 0 8px;padding:9px 12px;border-radius:10px;background:var(--primary-light,#e6efe9);color:var(--primary);font-size:15px;line-height:1.7",it.result));
   if(it.ifNot){const w=els("div","padding:9px 12px;border-radius:10px;background:var(--accent-light,#f6efdc);color:var(--text-main);font-size:15px;line-height:1.7",it.ifNot);if(it.diag){const b=mkBtn("🩺 রোগ নির্ণয় (ডায়াগনোসিস) করুন",()=>{location.hash="#diag"});b.style.margin="8px 0 0";b.style.display="block";w.appendChild(b)}g.appendChild(w)}
   window.__drAmolBar(g,()=>organText(it),it.title);wrap.appendChild(g)});
  out.appendChild(wrap);window.scrollTo(0,0);
   /* মৌলিক নীতি: চিকিৎসার আয়াতের নিচে ওই অঙ্গ সম্পর্কিত বাকি সব আয়াতও থাকবে */
   {const tp=TOPICS.find(x=>x.name===n);if(tp&&tp.terms){const hd=els("div","margin:18px 2px 10px;padding:9px 12px;border-radius:12px;background:var(--primary-light,#e6efe9);border-right:5px solid var(--accent);border-left:5px solid var(--accent);font-weight:800;font-size:16px;color:var(--accent);text-align:center","📖 "+n+" সম্পর্কিত অন্যান্য আয়াত");const sub=el("div"),sinfo=el("div");out.append(hd,sinfo,sub);runMulti(tp.terms,sub,sinfo,tp.intro,tp.ordered).catch(e=>console.error(e))}}};
 window.__drOpenOrgan=async n=>{window.__drOpenTopic(n)}; /* অঙ্গের পাতায় আলাদা চিকিৎসা-কার্ড নেই; চিকিৎসা শুধু রোগভিত্তিক তালিকায় */
 const organList=(names,title,sub,up)=>showNames(title,names.map(n=>({name:n,fn:()=>window.__drOpenOrgan(n)})),sub,up);
 /* অঙ্গ ও রোগের PDF/অডিওর আয়াত-তালিকা: নাম → [[সূরা,আয়াত]…] (অঙ্গের তালিকা ব্যবহারের সময় গণনা হয়) */
 const XS={p:null};
 const regX=()=>XS.p||(XS.p=(async()=>{const cats=[];
  const mk=async CFG=>{const D=await rsFetch(BASE+CFG.file),secs=[];D.groups.forEach(g=>{let x=secs.find(y=>y.name===g.section);if(!x)secs.push(x={name:g.section,ids:new Set()});g.cats.forEach(c=>c.keys.forEach(k=>x.ids.add(k.s+":"+k.a)))});{const f=keepDis(secs,CFG).slice();secs.length=0;f.forEach(x=>secs.push(x))}await loadOT();addGSecs(secs,CFG);return secs};
  const org=(pre,names)=>names.forEach(n=>{const t=TOPICS.find(x=>x.name===n);if(!t)return;XKEYS.set(pre+"|"+n,()=>topicKeys(t));cats.push(pre+"|"+n)});
  const dis=(pre,secs)=>secs.forEach(x=>{if(!x.ids.size)return;XKEYS.set(pre+"|"+x.name,[...x.ids].map(i=>i.split(":").map(Number)).sort((a,b)=>a[0]-b[0]||a[1]-b[1]));cats.push(pre+"|"+x.name)});
  const[sd,sm]=await Promise.all([mk(DISEASE),mk(MENTAL)]);
  org("শারীরিক অঙ্গ",ORG.map(o=>o[0]));dis("শারীরিক রোগ",sd);
  org("মানসিক অঙ্গ",["অন্তর (হৃদয়)","বুক ও বক্ষ"]);dis("মানসিক সমস্যা",sm);
  return cats})().catch(e=>{XS.p=null;throw e}));
 window.__drXReg=regX;
 const combo=async(kind,only,ext)=>{const mental=kind==="mental",CFG=mental?MENTAL:DISEASE,title=mental?"🧠 মানসিক":"🩺 শারীরিক",app=!!(ext&&ext.app);if(!app){GEN++;$("rsInfo").textContent="লোড হচ্ছে…";$("rsOut").innerHTML=""}let D;try{D=await rsFetch(BASE+CFG.file)}catch(e){$("rsInfo").textContent="তালিকা লোড করা যায়নি — ইন্টারনেট দেখে আবার চেষ্টা করুন";return}
  const secs=[];D.groups.forEach(g=>{let x=secs.find(y=>y.name===g.section);if(!x)secs.push(x={name:g.section,ids:new Set()});g.cats.forEach(c=>c.keys.forEach(k=>x.ids.add(k.s+":"+k.a)))});
  {const f=keepDis(secs,CFG).slice();secs.length=0;f.forEach(x=>secs.push(x))}await loadOT();addGSecs(secs,CFG);const back=()=>ext?comboBoth(only):combo(kind,only),organs=mental?["অন্তর (হৃদয়)","বুক ও বক্ষ"]:ORG.map(o=>o[0]);
  /* উপরে "অঙ্গভিত্তিক" হেডিং, নিচে "রোগভিত্তিক" হেডিং; প্রতিটি নাম হোমের "দৈনন্দিন রুকইয়াহ"-র মতো দুই কলামে — নাম + 📄 PDF + 🔊 অডিও */
  const HS="display:flex;align-items:center;gap:8px;margin:16px 2px 10px;padding:9px 12px;border-radius:12px;background:var(--primary-light,#e6efe9);border-right:5px solid var(--accent);border-left:5px solid var(--accent);font-weight:800;font-size:17px;color:var(--accent);justify-content:center";
  const SHORT={"কণ্ঠনালী ও কণ্ঠার হাড়":"কণ্ঠনালী","বুক ও বক্ষ":"বুক","অন্ত্র ও নাড়িভুঁড়ি":"অন্ত্র"};
  const shortL=n=>{const k=String(n).normalize("NFC");if(SHORT[k])return SHORT[k];return k.replace(/\s*\([^)]*\)/g,"").trim()||k};
  if(!app)showNames("",[],"");
  const host=els("div",null);host.className="dr-physhost";
  const fitX=()=>{const as=[].slice.call(document.querySelectorAll(".dr-physhost .drq-air>a"));if(!as.length||!as[0].clientWidth)return;/* সব নামের লেখা একই মাপের; বাটনের মাপ বদলায় না — লম্বা নাম দুই লাইনে ভাঙে, সবচেয়ে লম্বা নামটা যে মাপে দুই লাইনে আঁটে সেটাই সবার মাপ */const ok=f=>{as.forEach(el=>{el.style.fontSize=f+"px"});return as.every(el=>el.scrollHeight<=el.clientHeight+.5&&el.scrollWidth<=el.clientWidth+.5)};let f=17;while(f>8&&!ok(f))f-=.5;as.forEach(el=>{el.style.fontSize=f+"px"})};   window.__drFitNow=fitX;
  if(!window.__drFitBound){window.__drFitBound=1;let ft=0;window.addEventListener("resize",()=>{clearTimeout(ft);ft=setTimeout(()=>window.__drFitNow&&window.__drFitNow(),120)});if(document.fonts&&document.fonts.ready)document.fonts.ready.then(()=>window.__drFitNow&&window.__drFitNow())}
  const qa=x=>String(x).replace(/"/g,"&quot;");
  const mkList=(items,pre)=>{const ul=document.createElement("ul");ul.className="drq-opts drq-two";
   items.forEach((it,i)=>{const li=document.createElement("li");li.className="drq-ai";const air=document.createElement("div");air.className="drq-air";air.style.order=String(i*2+1);air.dataset.nm=it.name;
    const a=document.createElement("a");a.href="#search";a.textContent=shortL(it.name);a.setAttribute("aria-label",it.name);a.onclick=e=>{e.preventDefault();window.__drPushSub&&window.__drPushSub(back);it.fn()};air.appendChild(a);
    const cat=pre+"|"+it.name;
    if(it.has){const bt=document.createElement("span");bt.className="drq-bt";
     bt.innerHTML='<button type="button" class="drq-pd" data-au="x" data-c="'+qa(cat)+'" aria-label="'+qa(it.name)+' — PDF"><span class="drq-bi">📄</span><span class="drq-bl"> PDF</span></button><button type="button" class="drq-au" data-au="x" data-c="'+qa(cat)+'" aria-label="'+qa(it.name)+' — অডিও">🔊<span class="drq-bl"> অডিও</span></button>';air.appendChild(bt)}
    li.appendChild(air);
    if(it.has)["pdf","au"].forEach(k=>{const h=document.createElement("div");h.className="drq-aup";h.setAttribute("data-k",k);h.hidden=true;h.style.order=String(i*2+2);li.appendChild(h)});
    ul.appendChild(li)});return ul};
  {const hasBt=only==="organ"||only==="disease",lab0=(ext?(mental?"মানসিক\n":"শারীরিক\n"):"")+(only==="disease"?"রোগভিত্তিক":"অঙ্গভিত্তিক");
   const h1=els("div",HS.replace("margin:16px 2px 10px","margin:0 2px 10px")+";position:relative",hasBt?"":(ext?(mental?"🧠 মানসিক — ":"🩺 শারীরিক — "):"")+(only==="disease"?"💊 রোগভিত্তিক":"🫀 অঙ্গভিত্তিক"));h1.className="dr-combo-h";
   /* হেডিং এখন বাটন: বাঁয়ে PDF, ডানে অডিও (তিনটির মাপ সমান); হেডিংয়ে চাপলে নিচের সব অঙ্গ/রোগের আয়াত লিখিতভাবে একসাথে (আয়াত একবারই, PDF/অডিওর তালিকার মতো) */
   if(hasBt){const bt=document.createElement("span");bt.className="drq-bt";const cq=(mental?"মানসিক ":"শারীরিক ")+(only==="disease"?"রোগভিত্তিক":"অঙ্গভিত্তিক");
    bt.innerHTML='<button type="button" class="drq-pd" data-au="x" data-c="'+cq+'" aria-label="'+cq+' — PDF"><span class="drq-bi">📄</span><span class="drq-bl"> PDF</span></button><button type="button" class="dr-hb" aria-label="'+cq+' — সব আয়াত লিখিত দেখান"></button><button type="button" class="drq-au drq-hv" data-au="x" data-c="'+cq+'" aria-label="'+cq+' — অডিও">🔊<span class="drq-bl"> অডিও</span></button>';
    const hb=bt.querySelector(".dr-hb");hb.textContent=lab0;
    hb.onclick=async()=>{const old=host.querySelector(".dr-hpn"),was=hb.classList.contains("on");if(old)old.remove();hb.classList.remove("on");if(was)return;
     hb.classList.add("on");const pn=els("div",null);pn.className="dr-hpn";const hd=els("div",null);hd.className="dr-hph";const tt=els("span",null,cq+" — সব আয়াত");const xb=document.createElement("button");xb.type="button";xb.className="dr-hpx";xb.textContent="✕";xb.setAttribute("aria-label","বন্ধ করুন");xb.onclick=()=>{pn.remove();hb.classList.remove("on")};hd.append(tt,xb);
     const body=els("div",null,"⏳ আয়াত লোড হচ্ছে…");pn.append(hd,body);h1.after(pn);
     let items;try{items=await window.__drGroupItems(cq)}catch(e){body.textContent="আয়াত লোড করা যায়নি — ইন্টারনেট দেখে আবার চেষ্টা করুন";return}
     if(!pn.isConnected||!window.__drVerses)return;body.textContent="";const seen=new Set();let tot=0;const secs=[];
     items.forEach(it=>{const refs=[];it.keys.forEach(k=>{const id=k[0]+":"+k[1];if(!seen.has(id)){seen.add(id);refs.push(id)}});if(refs.length){secs.push({n:it.name,refs});tot+=refs.length}});
     tt.textContent=cq+" — সব আয়াত ("+bn2(tot)+"টি)";if(!secs.length){body.textContent="এখনো কোনো আয়াত যোগ হয়নি।";return}
     secs.forEach(x=>{const hh=els("div","margin:14px 2px 6px;padding-bottom:5px;border-bottom:1.5px solid var(--accent);font-weight:800;font-size:15px;color:var(--accent)",x.n+" ("+bn2(x.refs.length)+"টি)"),c=els("div","min-height:140px");c.className="rs-v";body.append(hh,c);
      let on=false;const go=()=>{if(on)return;on=true;c.style.minHeight="";window.__drVerses(c,x.refs,"",0)};
      if(!("IntersectionObserver"in window)){go();return}
      const io=new IntersectionObserver(es=>{if(es.some(e=>e.isIntersecting)){io.disconnect();go()}},{rootMargin:"900px 0px"});io.observe(c)})};
    h1.appendChild(bt)}
   host.appendChild(h1)}
  const prO=mental?"মানসিক অঙ্গ":"শারীরিক অঙ্গ",prD=mental?"মানসিক সমস্যা":"শারীরিক রোগ";
  if(only!=="disease")host.appendChild(mkList(organs.map(n=>({name:n,has:true,fn:()=>window.__drOpenOrgan(n)})),prO));
  if(!only){const h2=els("div",HS,mental?"💊 সমস্যাভিত্তিক":"💊 রোগভিত্তিক");h2.className="dr-combo-h2";host.appendChild(h2)}
  if(only!=="organ")host.appendChild(mkList(secs.map(x=>({name:x.name,has:x.ids.size>0,fn:()=>{$("rsBox").classList.add("dr-tonly");showDiag(Object.assign({},CFG,{only:x.name,back}))}})),prD));
  /* লাইভ: হেডিংয়ের অডিও চালালে কোন অঙ্গ/রোগের আয়াত চলছে সেটি তালিকায় জ্বলে; সারির নিজের অডিও চললেও ওই সারির নাম জ্বলে */
   const AUH2='🔊<span class="drq-bl"> অডিও</span>';let LVS=null;
   const airs=()=>[].slice.call(host.querySelectorAll(".drq-air[data-nm]"));
   const clr=()=>host.querySelectorAll(".drq-air.live-now").forEach(x=>x.classList.remove("live-now"));
   const stopLv=()=>{if(!LVS)return;const t=LVS;LVS=null;t.stop=true;try{if(t.a){t.a.pause();t.a.ontimeupdate=t.a.onended=t.a.onplay=null}}catch(e){}if(t.panel)t.panel.remove();if(t.btn){t.btn.classList.remove("on");t.btn.innerHTML=AUH2}clr()};
   const liveList=async btn=>{const cat=btn.getAttribute("data-c"),same=LVS&&LVS.btn===btn;stopLv();if(same)return;
    const panel=els("div",null);panel.className="dr-lvp";const tx=els("div",null,"▶ "+cat),nt=els("div",null,"⏳ তালিকা তৈরি হচ্ছে…");tx.className="dr-lvt";nt.className="dr-lvn";panel.append(tx,nt);
    const h1=host.querySelector(".dr-combo-h");h1.after(panel);
    const st={btn,a:null,stop:false,panel};LVS=st;btn.classList.add("on");btn.innerHTML='⏹<span class="drq-bl"> থামান</span>';
    const fail=e=>{console.error(e);if(LVS===st){nt.textContent="অডিও তৈরি করা যায়নি — ইন্টারনেট দেখে আবার চেষ্টা করুন";btn.classList.remove("on");btn.innerHTML=AUH2;LVS=null}};
    let items,list=[],segs=[],seen={},out=els("div",null);
    try{items=await window.__drGroupItems(cat)}catch(e){return fail(e)}
    if(st.stop||LVS!==st)return;
    try{await window.__drOrgRL()}catch(e){}const OR=/অঙ্গভিত্তিক/.test(cat);items.forEach((it,k)=>{const f=list.length;if(OR)window.__drOrgRep(it.keys).forEach(x=>list.push(x));else it.keys.forEach(x=>{const id=x[0]+":"+x[1];if(!seen[id]){seen[id]=1;list.push(x)}});if(list.length>f)segs.push({k,from:f,to:list.length})});
    if(!list.length)return fail(new Error("empty"));
    nt.textContent="⏳ অডিও প্রস্তুত হচ্ছে…";let marks=null;
    try{await window.__drGroupAudio(list,out,t=>{if(LVS===st)nt.textContent="⏳ "+t},cat+" +লাইভ",m=>{marks=m});if(!out.querySelector("audio"))throw new Error("noaudio")}catch(e){return fail(e)}
    if(st.stop||LVS!==st)return;
    nt.remove();panel.appendChild(out);const a=out.querySelector("audio");st.a=a;let cur=-2;
    const bnum=n=>String(n).replace(/\d/g,d=>"০১২৩৪৫৬৭৮৯"[d]);
    const upd=()=>{if(!host.isConnected){stopLv();return}let m=marks||[];if(!m.length&&a.duration)m=list.map((_,i)=>({i,t:(i+1)/list.length*a.duration}));if(!m.length)return;
     const t=a.currentTime+.03;let k=-1;for(let q=0;q<m.length;q++){if(m[q].t>t){k=q;break}}if(k<0)k=m.length-1;
     const sg=segs.find(z=>m[k].i>=z.from&&m[k].i<z.to);if(!sg||sg.k===cur)return;cur=sg.k;
     clr();const nm=items[sg.k].name,el0=airs().find(x=>x.dataset.nm===nm);
     tx.textContent="▶ "+cat+" › "+nm+"  ("+bnum(sg.k+1)+"/"+bnum(items.length)+")";
     if(el0){el0.classList.add("live-now");const r=el0.getBoundingClientRect();if(r.top<60||r.bottom>innerHeight-60)el0.scrollIntoView({behavior:"smooth",block:"center"})}};
    a.ontimeupdate=upd;a.onplay=upd;a.onended=()=>{if(LVS===st)stopLv()};
    try{a.currentTime=0;await a.play()}catch(e){}upd()};
   host.addEventListener("play",e=>{const li=e.target.closest&&e.target.closest("li.drq-ai");if(!li)return;if(LVS&&e.target!==LVS.a)stopLv();clr();const ar=li.querySelector(".drq-air");if(ar)ar.classList.add("live-now")},true);
   host.addEventListener("pause",e=>{const li=e.target.closest&&e.target.closest("li.drq-ai");if(li){const ar=li.querySelector(".drq-air");if(ar)ar.classList.remove("live-now")}},true);
   host.addEventListener("ended",e=>{const li=e.target.closest&&e.target.closest("li.drq-ai");if(li){const ar=li.querySelector(".drq-air");if(ar)ar.classList.remove("live-now")}},true);
   window.addEventListener("hashchange",()=>{if(!host.isConnected)stopLv()});
   host.addEventListener("click",e=>{const au=e.target.closest&&e.target.closest(".drq-au,.drq-pd");if(!au)return;e.preventDefault();if(au.classList.contains("drq-hv")){liveList(au);return}const li=au.closest("li"),isP=au.classList.contains("drq-pd"),hp=li&&li.querySelector('.drq-aup[data-k="'+(isP?"pdf":"au")+'"]');const fn=isP?window.__drHomePdf:window.__drHomeAudio;fn&&fn("x",au.getAttribute("data-c"),hp)});
  $("rsOut").appendChild(host);
  regX().catch(()=>{});setTimeout(()=>window.__drHomePrebuild&&window.__drHomePrebuild(),800);
  fitX();setTimeout(fitX,250);{const sec=window.__drSec;window.__drSec="";if(sec==="disease")setTimeout(()=>{const t=host.querySelector(".dr-combo-h2");if(t)t.scrollIntoView({block:"start"})},350)}};
 const comboBoth=async only=>{await combo("physical",only,{both:1});await combo("mental",only,{both:1,app:1})};  window.__drOpenList=k0=>{const sp=String(k0).split("@"),k=sp[0];window.__drSec=sp[1]||"";
  const phys=()=>showNames("🩺 শারীরিক",[{name:"অঙ্গভিত্তিক",fn:()=>window.__drOpenList("organ")},{name:"রোগভিত্তিক",fn:()=>window.__drOpenList("disease")}],"একটি বেছে নিন");
  const ment=()=>showNames("🧠 মানসিক",[{name:"অঙ্গভিত্তিক",fn:()=>window.__drOpenList("mentalorgan")},{name:"রোগভিত্তিক",fn:()=>window.__drOpenList("mental")}],"একটি বেছে নিন");
  if(k==="both")comboBoth(sp[1]);   else if(k==="physical")combo("physical",sp[1]);
  else if(k==="mentalmain")combo("mental",sp[1]);
  else if(k==="disease")nameList(DISEASE,"💊 শারীরিক — রোগভিত্তিক","রোগের নামে চাপুন, সেই রোগ সম্পর্কিত আয়াত দেখা যাবে",phys);
  else if(k==="mental")nameList(MENTAL,"🧠 মানসিক — রোগভিত্তিক","সমস্যার নামে চাপুন, সেই সম্পর্কিত আয়াত দেখা যাবে",ment);
  else if(k==="organ")organList(ORG.map(o=>o[0]),"🫀 শারীরিক — অঙ্গভিত্তিক","অঙ্গের নামে চাপুন, সেই অঙ্গ সম্পর্কিত আয়াত দেখা যাবে",phys);
  else if(k==="mentalorgan")organList(["অন্তর (হৃদয়)","বুক ও বক্ষ"],"🧠 মানসিক — অঙ্গভিত্তিক","অঙ্গের নামে চাপুন, সেই অঙ্গ সম্পর্কিত আয়াত দেখা যাবে",ment)};
 document.querySelectorAll(".rs-ex").forEach(b=>b.onclick=()=>{q.value=b.dataset.q;go()});
 go();loadRoots().catch(()=>{})}
loadRoots().catch(()=>{});
let dlDone=false,dlLast="";try{dlDone=localStorage.getItem("rsAll")===DV}catch(e){}
const dlNote=t=>{const i=$("rsInfo");if(!i)return;if(t){if(!i.textContent||i.textContent===dlLast){i.textContent=t;dlLast=t}}else if(i.textContent===dlLast){i.textContent="";dlLast=""}};
if(!dlDone)setTimeout(async()=>{try{if(navigator.connection&&navigator.connection.saveData)return;
 const ks=["a","b","w"],tot=114*ks.length;let done=0,bad=0;
 for(let z=1;z<=114;z+=3){await Promise.all([0,1,2].filter(d=>z+d<=114).flatMap(d=>ks.map(k=>chunk(k,z+d,1).then(()=>{done++},()=>{done++;bad++}))));dlNote("⬇ ডেটা সেভ হচ্ছে "+bn2(Math.round(done/tot*100))+"%…")}
 dlNote("");if(!bad)try{localStorage.setItem("rsAll",DV)}catch(e){}}catch(e){}},1200);
// ---------- সাইডবার, পেজ-রুট ও সম্পূর্ণ কুরআন রিডার ----------
const SBN="আল-ফাতিহা,আল-বাকারা,আলে ইমরান,আন-নিসা,আল-মায়িদা,আল-আনআম,আল-আরাফ,আল-আনফাল,আত-তাওবা,ইউনুস,হূদ,ইউসুফ,আর-রাদ,ইবরাহীম,আল-হিজর,আন-নাহল,আল-ইসরা,আল-কাহফ,মারইয়াম,ত্বা-হা,আল-আম্বিয়া,আল-হজ্জ,আল-মুমিনূন,আন-নূর,আল-ফুরকান,আশ-শুআরা,আন-নামল,আল-কাসাস,আল-আনকাবূত,আর-রূম,লুকমান,আস-সাজদা,আল-আহযাব,সাবা,ফাতির,ইয়াসীন,আস-সাফফাত,সোয়াদ,আয-যুমার,গাফির,ফুসসিলাত,আশ-শূরা,আয-যুখরুফ,আদ-দুখান,আল-জাসিয়া,আল-আহকাফ,মুহাম্মাদ,আল-ফাতহ,আল-হুজুরাত,ক্বাফ,আয-যারিয়াত,আত-তূর,আন-নাজম,আল-ক্বামার,আর-রহমান,আল-ওয়াকিয়া,আল-হাদীদ,আল-মুজাদালা,আল-হাশর,আল-মুমতাহিনা,আস-সফ,আল-জুমুআ,আল-মুনাফিকূন,আত-তাগাবুন,আত-তালাক,আত-তাহরীম,আল-মুলক,আল-কলম,আল-হাক্কাহ,আল-মাআরিজ,নূহ,আল-জিন,আল-মুযযাম্মিল,আল-মুদ্দাসসির,আল-কিয়ামাহ,আদ-দাহর,আল-মুরসালাত,আন-নাবা,আন-নাযিআত,আবাসা,আত-তাকভীর,আল-ইনফিতার,আল-মুতাফফিফীন,আল-ইনশিকাক,আল-বুরূজ,আত-তারিক,আল-আলা,আল-গাশিয়াহ,আল-ফাজর,আল-বালাদ,আশ-শামস,আল-লাইল,আদ-দুহা,আল-ইনশিরাহ,আত-তীন,আল-আলাক,আল-কদর,আল-বাইয়্যিনাহ,আয-যিলযাল,আল-আদিয়াত,আল-কারিআহ,আত-তাকাসুর,আল-আসর,আল-হুমাযাহ,আল-ফীল,কুরাইশ,আল-মাউন,আল-কাওসার,আল-কাফিরূন,আন-নাসর,আল-লাহাব,আল-ইখলাস,আল-ফালাক,আন-নাস".split(",");
const AC="7,286,200,176,120,165,206,75,129,109,123,111,43,52,99,128,111,110,98,135,112,78,118,64,77,227,93,88,69,60,34,30,73,54,45,83,182,88,75,85,54,53,89,59,37,35,38,29,18,45,60,49,62,55,78,96,29,22,24,13,14,11,11,18,12,12,30,52,52,44,28,28,20,56,40,31,50,40,46,42,29,19,36,25,22,17,19,26,30,20,15,21,11,8,8,19,5,8,8,11,11,8,3,9,5,4,7,3,6,3,5,4,5,6".split(",").map(Number);
/* ১৫ লাইনের কুরআন: সূরা/পারা সূচি (মাসনুন রুকইয়াহ থেকে) */
/* সূরার নামের বাংলা অর্থ (উৎস: quran-json, CC-BY-4.0) ও প্রতিটি পারার প্রথম সূরা:আয়াত */
const SMN=["সূচনা","বকনা-বাছুর","ইমরানের পরিবার","নারী","খাদ্য পরিবেশিত টেবিল","গৃহপালিত পশু","উচু স্থান","যুদ্ধ-লব্ধ ধনসম্পদ","অনুশোচনা","নবী ইউনুস","নবী হুদ","নবী ইউসুফ","বজ্রপাত","নবী ইবরাহীম","পাথুরে পাহাড়","মৌমাছি","ইহুদি জাতি","গুহা","মারইয়াম (ঈসা নবীর মা)","ত়া হা","নবীগণ","হ়াজ্জ","বিশ্বাসী","আলো","মানদণ্ড","কবি","পিঁপড়া","কাহিনি","মাকড়শা","রোমান জাতি","এক জ্ঞানী ব্যাক্তি","সিজদা","জোট","রানী সাবা/শেবা","আদি স্রষ্টা","ইয়াসীন","সারিবদ্ধভাবে দাঁড়ানো","আরবি বর্ণ সাদ","দলবদ্ধ জনতা","ক্ষমাকারী","সুস্পষ্ট বিবরণ","পরামর্শ","সোনাদানা","ধোঁয়া","নতজানু","বালুর পাহাড়","নবী মুহাম্মদ","বিজয়","আবাস","কাফ","বিক্ষেপকারী বাতাস","পাহাড়","তারা","চাঁদ","পরম করুণাময়","নিশ্চিত ঘটনা","লোহা","অনুযোগকারিণী","সমাবেশ","নারী, যাকে পরীক্ষা করা হবে","সারিবদ্ধ সৈন্যদল","সম্মেলন/শুক্রবার","ভণ্ড বিশ্বাসী","মোহ অপসারণ","তালাক","নিষিদ্ধকরণ","সার্বভৌম কর্তৃত্ব","কলম","নিশ্চিত সত্য","উন্নয়নের সোপান","নবী নূহ","জিন সম্প্রদায়","বস্ত্রাচ্ছাদনকারী","পোশাক পরিহিত","পুনরুত্থান","মানবজাতি","প্রেরিত পুরুষ","মহাসংবাদ","প্রচেষ্টাকারী","সে ভ্রু কুঁচকালো","অন্ধকারাচ্ছন্ন","বিদীর্ণ করা","প্রতারণা করা","খণ্ড-বিখণ্ডকরণ","নক্ষত্রপুঞ্জ","রাতের আগন্তুক","সর্বোন্নত","বিহ্বলকর ঘটনা","ভোরবেলা","নগর","সূর্য","রাত","পূর্বাহ্নের সুর্যকিরণ","বক্ষ প্রশস্তকরণ","ডুমুর","রক্তপিণ্ড","মহিমান্বিত","প্রমাণ","ভূমিকম্প","অভিযানকারী","মহাসংকট","প্রাচুর্যের প্রতিযোগিতা","সময়","পরনিন্দাকারী","হাতি","কুরাইশ গোত্র","সাহায্য সহায়তা","কাউসার/প্রাচুর্য","অবিশ্বাসী","সাহায্য","খেজুরের পাকানো (রশি)","আন্তরিকতা","নিশিভোর","মানুষ জাতি"];
const JAY="1:1,2:142,2:253,3:92,4:24,4:148,5:83,6:111,7:88,8:41,9:94,11:6,12:53,15:2,17:1,18:75,21:1,23:1,25:21,27:60,29:45,33:31,36:22,39:32,41:47,46:1,51:31,58:1,67:1,78:1".split(",").map(x=>x.split(":").map(Number));
window.__drQIdx=function(kind,sub){
 const H=$("mpQIdx");if(!H)return;H.innerHTML="";const T=window.__mqT,mush=kind==="mushaf";
 const pgOf=s=>T?T.SST[s-1]:1;
 const goTo=(s,p,a)=>{location.hash=mush?"#mushaf/"+p:"#read/arbn/"+s+(a>1?"/"+a:"")},base=mush?"#mushaf/":"#read/arbn/";
 const ago=t=>{t=+t;if(!t)return"";const m=Math.floor((Date.now()-t)/6e4);if(m<1)return" · এইমাত্র";if(m<60)return" · "+bn2(m)+" মিনিট আগে";const h=Math.floor(m/60);if(h<24)return" · "+bn2(h)+" ঘণ্টা আগে";return" · "+bn2(Math.floor(h/24))+" দিন আগে"};
 const W=el("div","qi"),hd=el("div","qi-h");
 if(sub)hd.append(el("b",null,sub==="para"?"পারা সূচি":"সূরা সূচি"));else hd.append(el("b",null,"আল-কুরআনুল কারীম"),el("small",null,mush?"১৫ লাইনের হাফিজি কুরআন":"আরবি ও বাংলা অর্থসহ কুরআন"));W.appendChild(hd);
 const row=(ic,t,sub,fn,badge,cls)=>{const r=el("button","qi-r"+(cls?" "+cls:""));r.type="button";const i=el("i",null,ic);if(badge)i.appendChild(el("em",null,bn2(badge)));const d=el("span","qi-t");d.appendChild(el("b",null,t));if(sub)d.appendChild(el("small",null,sub));r.append(i,d);r.onclick=fn;return r};
 if(mush&&!T){W.appendChild(el("div","rs-info","মুসহাফ লোড হচ্ছে… একটু পরে আবার খুলুন"));H.appendChild(W);return}
 /* সূচি: আলাদা পুরো পর্দায়, এক সারিতে দুটো (বাঁয়ে ১, ডানে ২) */
 if(sub){
  const card=(n,name,isAr,info,fn)=>{const r=el("button","qc");r.type="button";const b=el("b",isAr?"qc-ar":null,name);if(isAr){b.lang="ar";b.dir="rtl"}r.append(el("i",null,bn2(n)),b);if(info)r.append(el("small",null,info));r.onclick=fn;return r};
  const grid=el("div","qg");
  if(sub==="para"){for(let j=1;j<=30&&T;j++){const pg=T.JST[j-1],[s,a]=JAY[j-1];grid.appendChild(card(j,T.JN[j-1],true,mush?"পৃ. "+bn2(pg+1):"",()=>goTo(s,pg,a)))}W.appendChild(grid)}
  else{const f=document.createElement("input");f.className="dr-find";f.type="search";f.placeholder="সূরার নাম বা নম্বর লিখে খুঁজুন";f.autocomplete="off";W.append(f,grid);
   const draw=()=>{const q=f.value.trim().replace(/[০-৯]/g,d=>"০১২৩৪৫৬৭৮৯".indexOf(d)),qa=nz(q),qb=fb(q);grid.innerHTML="";let c=0;
    SBN.forEach((n,i)=>{if(q&&!(String(i+1)===q||(qa&&nz(SN[i]).includes(qa))||(/[ঀ-৿]/.test(q)&&(fb(n).includes(qb)||fb(SMN[i]).includes(qb)))))return;c++;
     grid.appendChild(card(i+1,n,false,mush?"পৃ. "+bn2(pgOf(i+1)+1):"",()=>goTo(i+1,pgOf(i+1))))});
    if(!c)grid.appendChild(el("div","rs-info","কোনো সূরা পাওয়া যায়নি"))};f.oninput=draw;draw()}
  H.appendChild(W);return}
 /* পুনরায় শুরু (রিজিউম) */
 if(mush){const pg=+lsGet("mq-pg","0");if(pg>=1&&pg<=T.TOT)W.appendChild(row("📖","পুনরায় শুরু করুন","পারা "+bn2(T.juz(pg))+" · পৃষ্ঠা "+bn2(pg+1)+" · সূরা "+SBN[T.hsur(pg)-1]+ago(lsGet("mq-pgt","0")),()=>goTo(0,pg),0,"hi"));
  const bm=+lsGet("mq-bm","0");if(bm>=1)W.appendChild(row("🔖","বুকমার্ক","পৃষ্ঠা "+bn2(bm+1)+" · সূরা "+SBN[T.hsur(bm)-1],()=>goTo(0,bm)))}
 else{const last=+lsGet("drLast","0");if(last>=1&&last<=114)W.appendChild(row("📖","পুনরায় শুরু করুন","সূরা "+SBN[last-1]+ago(lsGet("drLastT","0")),()=>goTo(last,0),0,"hi"))}
 W.appendChild(row("☰","পারা সূচি","৩০টি পারা থেকে বেছে নিন",()=>{location.hash=base+"para"},30));
 W.appendChild(row("☰","সূরা সূচি","১১৪টি সূরা থেকে বেছে নিন",()=>{location.hash=base+"sura"},114));
  /* পৃষ্ঠায় যান (১৫ লাইন): পারা ও পারার ভেতরের পৃষ্ঠা, দুটোই ৫ কলামের গ্রিড থেকে (মালিকের নির্দেশ, ২০২৬-১২-২৮) */
  if(mush){const g=el("div","qi-r qi-go"),ic=el("i",null,"📄"),t=el("b","qi-gt","পৃষ্ঠায় যান");
   let pa=0,pg=0;const cnt=p=>(p<30?T.JST[p]:T.TOT+1)-T.JST[p-1];
   const fP=el("button","qi-pf","পারা"),fG=el("button","qi-pf","পৃষ্ঠা"),b=el("button","qi-gb","যান");fP.type=fG.type=b.type="button";
   const pick=(title,n,cur,done)=>{const ov=el("div","qi-ov"),bx=el("div","qi-bx"),gr=el("div","qi-gr"),shut=()=>{ov.remove();removeEventListener("hashchange",shut)};
    bx.append(el("div","qi-bh",title),gr);for(let k=1;k<=n;k++){const c=el("button",k===cur?"on":null,bn2(k));c.type="button";c.onclick=()=>{shut();done(k)};gr.appendChild(c)}
    ov.onclick=e=>{if(e.target===ov)shut()};addEventListener("hashchange",shut);ov.appendChild(bx);document.body.appendChild(ov)};
   const pickG=()=>pick("পারা "+bn2(pa)+" — পৃষ্ঠা",cnt(pa),pg,k=>{pg=k;fG.textContent=bn2(k)});
   const pickP=()=>pick("পারা বেছে নিন",30,pa,k=>{pa=k;pg=0;fP.textContent=bn2(k);fG.textContent="পৃষ্ঠা";pickG()});
   fP.onclick=pickP;fG.onclick=()=>pa?pickG():pickP();
   b.onclick=()=>pa?goTo(0,T.JST[pa-1]+(pg||1)-1):pickP();
   g.append(ic,t,fP,fG,b);W.appendChild(g)}
 H.appendChild(W)}
const RMODES=[["arbn","আরবি + বাংলা"]]; /* ভেতরে আর মোড-বোতাম নেই; আরবি আলাদা আছে ১৫ লাইনের কুরআনে (মালিকের নির্দেশ, ২০২৬-১২-১৩) */ /* "শুধু বাংলা" ও "শব্দে শব্দে" মোড বাদ (মালিকের নির্দেশ, ২০২৬-১২-১২); পুরনো #read/bn, #read/word লিংক আরবি + বাংলায় যায় */
const lsGet=(k,d)=>{try{const v=localStorage.getItem(k);return v==null?d:v}catch(e){return d}};
const lsSet=(k,v)=>{try{localStorage.setItem(k,v)}catch(e){}};
function setFs(n){n=Math.max(20,Math.min(44,n));document.documentElement.style.setProperty("--ar-size",n+"px");lsSet("drFs",String(n));return n}
function readerTop(mode,s){
 const top=el("div","dr-rtop");
 const nv=el("div","dr-nv"),pv=el("button",null,"‹"),nx=el("button",null,"›"),sel=document.createElement("select");
 pv.type=nx.type="button";pv.title="আগের সূরা";nx.title="পরের সূরা";sel.setAttribute("aria-label","সূরা বেছে নিন");
 const o0=document.createElement("option");o0.value="0";o0.textContent="সূরার তালিকা — ১১৪টি";sel.appendChild(o0);
 SBN.forEach((n,i)=>{const o=document.createElement("option");o.value=i+1;o.textContent=bn2(i+1)+". "+n;sel.appendChild(o)});
 sel.value=String(s||0);
 const go=n=>{location.hash="#read/"+mode+(n?"/"+n:"")};
 sel.onchange=()=>go(+sel.value);pv.disabled=!s||s<=1;nx.disabled=!s||s>=114;pv.onclick=()=>go(s-1);nx.onclick=()=>go(s+1);
 const fm=el("button","fs","A−"),fp=el("button","fs","A+");fm.type=fp.type="button";fm.title="লেখা ছোট";fp.title="লেখা বড়";
 const cur=()=>parseInt(getComputedStyle(document.documentElement).getPropertyValue("--ar-size"))||26;
 fm.onclick=()=>setFs(cur()-2);fp.onclick=()=>setFs(cur()+2);
 nv.append(pv,sel,nx,fm,fp);top.append(nv);return top}
function surahList(body,mode){
 const f=document.createElement("input");f.className="dr-find";f.type="search";f.placeholder="সূরার নাম বা নম্বর লিখে খুঁজুন";f.setAttribute("aria-label","সূরা খুঁজুন");f.autocomplete="off";
 const last=+lsGet("drLast","0");
 if(last>=1&&last<=114){const r=el("div","dr-sl"),n=el("div","dr-no");n.appendChild(el("span",null,bn2(last)));const t=el("div","dr-sn");t.append(el("b",null,"চালিয়ে যান — সূরা "+SBN[last-1]),el("small",null,"সর্বশেষ যে সূরা খুলেছিলেন"));r.append(n,t,el("div","dr-sa",SN[last-1]));r.onclick=()=>{location.hash="#read/"+mode+"/"+last};r.style.borderColor="var(--accent)";body.appendChild(r)}
 body.appendChild(f);
 const list=el("div");body.appendChild(list);
 const draw=()=>{const q=f.value.trim().replace(/[০-৯]/g,d=>"০১২৩৪৫৬৭৮৯".indexOf(d)),qa=nz(q),qb=fb(q);list.innerHTML="";let c=0;
  SBN.forEach((n,i)=>{if(q&&!(String(i+1)===q||(qa&&nz(SN[i]).includes(qa))||(/[ঀ-৿]/.test(q)&&fb(n).includes(qb))))return;c++;
   const r=el("div","dr-sl"),no=el("div","dr-no"),t=el("div","dr-sn");no.appendChild(el("span",null,bn2(i+1)));t.append(el("b",null,n),el("small",null,bn2(AC[i])+" আয়াত"));r.append(no,t,el("div","dr-sa",SN[i]));r.onclick=()=>{location.hash="#read/"+mode+"/"+(i+1)};list.appendChild(r)});
  if(!c)list.appendChild(el("div","rs-info","কোনো সূরা পাওয়া যায়নি"))};
 f.oninput=draw;draw()}
async function surahView(body,mode,s,g){
 const N=AC[s-1];lsSet("drLast",String(s));SELV.clear();selChange();CURT=null;
 const hero=el("div","dr-hero");hero.append(el("span","ar",SN[s-1]),el("b",null,"সূরা "+SBN[s-1]),el("small",null,"সূরা নং "+bn2(s)+" · মোট "+bn2(N)+" আয়াত"));body.appendChild(hero);
 // আয়াত নম্বরে লাফ
 const jr=els("div","display:flex;gap:8px;margin:0 0 12px"),ji=document.createElement("input");ji.className="dr-find";ji.style.margin="0";ji.type="number";ji.inputMode="numeric";ji.min=1;ji.max=N;ji.placeholder="আয়াত নং (১–"+bn2(N)+")";
 const jb=el("button","rs-wb","যান");jb.type="button";jb.style.cssText="margin:0;flex:none;padding:0 20px;border-radius:14px";jr.append(ji,jb);body.appendChild(jr);
 const ad=el("details","dr-audio"),as=el("summary",null,"🎧 অডিও ও অন্যান্য অপশন"),ab=el("div");ad.append(as,ab);body.appendChild(ad);
 audioBar(ab,Array.from({length:N},(_,i)=>[s,i+1]),null,"সূরা "+SBN[s-1]);
 const host=el("div");body.appendChild(host);
 host.appendChild(el("div","rs-info","লোড হচ্ছে…"));
 let A,B,W=null;
 try{[A,B]=await Promise.all([chunk("a",s),chunk(TR,s)]);await wqLoad()}catch(e){if(g!==RG)return;host.textContent="";const b=el("button","rs-more","লোড করা যায়নি — ইন্টারনেট দেখে আবার চেষ্টা করুন");b.type="button";b.onclick=()=>renderReader(mode,s);host.appendChild(b);return}
 if(mode==="word"||mode==="ar"||mode==="arbn"||mode==="bn")chunk("w",s).then(x=>{W=x}).catch(()=>{});
 if(mode==="word")try{W=await chunk("w",s)}catch(e){W=null}
 if(g!==RG)return;host.textContent="";
 if(s!==1&&s!==9){try{const[A1,B1]=await Promise.all([chunk("a",1),chunk(TR,1)]);if(g!==RG)return;
  if(mode==="bn"){const d=el("div","dr-bis");d.style.cssText="font-family:inherit;font-size:15px;direction:ltr";d.textContent=(B1||[])[0]||"";host.appendChild(d)}else host.appendChild(el("div","dr-bis",(A1||[])[0]||""))}catch(e){}}
 const mk=a=>{const t=A[a-1]||"",tb=(B||[])[a-1]||"";
  const box=el("div","dr-ay"+(mode==="bn"?" bnonly":"")+(mode==="word"?" wordm":""));box.id="ay-"+a;
  const hd=el("div","dr-ah");hd.append(el("span","dr-an",bn2(a)),el("em",null,"সূরা "+SBN[s-1]+" · "+bn2(s)+":"+bn2(a)));
  const MKr=xmGet("rd",s,a),tx=el("div","rs-vt rs-ar");arFill(tx,s,a,t,0,MKr&&MKr.f?[MKr.f,Math.min(MKr.t,t.split(" ").length)]:null);
  const tr=el("div","rs-vb");if(MKr&&MKr.bn)xmBnPaint(tr,tb,MKr.bn);else tr.textContent=tb;
  const wh=el("div","rs-ww"),va=el("div","rs-va");
  let filled=false;const fill=()=>{if(filled)return true;if(!W)return false;filled=true;const m=(W[a-1]||"").split("|");t.split(" ").forEach((x,i)=>{const c=el("div","rs-wc"),a2=el("div","rs-wa rs-ar",x),b2=el("div","rs-wm",m[i]||"");c.append(a2,b2,...enEl(s,a,i));wh.appendChild(c)});return true};
  box.append(hd);
  if(mode==="ar"||mode==="arbn")box.append(tx);
  if(mode==="word"){fill();if(!filled){wh.textContent="শব্দার্থ লোড করা যায়নি";}wh.classList.add("on");box.append(wh,tr)}
  if(mode==="bn"||mode==="arbn")box.append(tr);
  if(mode!=="word"){const wb=el("button","rs-wb","শব্দে শব্দে অর্থ");wb.type="button";
   wb.onclick=async()=>{wh.classList.toggle("on");if(filled)return;wh.textContent="লোড হচ্ছে…";try{W=W||await chunk("w",s);wh.textContent="";if(!fill())wh.textContent="শব্দার্থ পাওয়া যায়নি"}catch(e){wh.textContent="লোড করা যায়নি — আবার চাপুন"}};
   va.appendChild(wb)}
  va.append(copyBtn("📋 কপি",()=>{const h="সূরা "+SN[s-1]+" — "+s+":"+a;return mode==="ar"?h+"\n"+t:mode==="bn"||mode==="word"?h+"\n"+tb:h+"\n"+t+"\n"+tb}),playBtn(s,a),selBox(s,a,{h:"সূরা "+SBN[s-1],ctx:"rd"}),xmBtn("rd",s,a,{cn:"সূরা "+SBN[s-1],after:()=>{box.replaceWith(mk(a))}}));
  box.append(va);if(mode!=="word")box.append(wh);return box};
 let i=0;const step=mode==="word"?10:20,more=el("button","rs-more","");more.type="button";host.appendChild(more);
 let io=null;
 const add=n=>{const to=Math.min(N,n||i+step);while(i<to){i++;host.insertBefore(mk(i),more)}
  if(i>=N){more.style.display="none";io&&io.disconnect()}else more.textContent="আরও আয়াত দেখুন ("+bn2(N-i)+" বাকি)"};
 more.onclick=()=>add();
 if("IntersectionObserver"in window){io=new IntersectionObserver(es=>{if(g!==RG){io.disconnect();return}if(es[es.length-1].isIntersecting)add()},{rootMargin:"700px 0px"});io.observe(more)}
 add();
 const jump=()=>{const n=Math.round(+ji.value);if(!n||n<1||n>N)return alert("১ থেকে "+bn2(N)+"-এর মধ্যে আয়াত নম্বর দিন");add(n);const e=$("ay-"+n);e&&e.scrollIntoView({behavior:"smooth",block:"start"})};
 jb.onclick=jump;ji.onkeydown=e=>{if(e.key==="Enter"){e.preventDefault();jump()}};
 const en=el("div","dr-end-nav"),pv=el("button",null,"‹ আগের সূরা"),nx=el("button",null,"পরের সূরা ›");pv.type=nx.type="button";pv.disabled=s<=1;nx.disabled=s>=114;
 pv.onclick=()=>{location.hash="#read/"+mode+"/"+(s-1)};nx.onclick=()=>{location.hash="#read/"+mode+"/"+(s+1)};en.append(pv,nx);body.appendChild(en)}
let RG=0;
function renderReader(mode,s){const g=++RG,rd=$("drReader");GEN++;rd.innerHTML="";rd.appendChild(readerTop(mode,s));const body=el("div","dr-rbody");rd.appendChild(body);if(!s)surahList(body,mode);else surahView(body,mode,s,g)}
// ফেরার তীর (←): যে পাতা খোলা, সেই পাতার কার্ডের ভেতরে উপরের বাম কোনায় বসে (পাতা বদলালে নতুন কার্ডে সরে যায়; কার্ডের ভেতরের লেখা নতুন করে আঁকলেও আবার বসে যায়)
{let ob=null,cur=null;
 const place=(key,tries)=>{const bk=document.getElementById("drBackRow");if(!bk)return;const lh=location.hash||"#home";
  if(ob){ob.disconnect();ob=null}
  const tgt=key==="home"?null:document.querySelector(".dr-main > .rs-box:not([hidden])");
  if(!tgt){const hd=document.querySelector("header");if(hd&&bk.parentNode!==hd.parentNode)hd.insertAdjacentElement("afterend",bk);cur=null;if(key!=="home"&&(tries||0)<4)setTimeout(()=>{if((location.hash||"#home")===lh)place(key,(tries||0)+1)},[0,120,350,800][tries||0]+60);return}
  cur=tgt;const put=()=>{if(bk.parentNode!==tgt||tgt.firstElementChild!==bk){if(ob)ob.disconnect();tgt.insertBefore(bk,tgt.firstChild);if(ob)ob.observe(tgt,{childList:true})}};
  ob=new MutationObserver(put);put();ob.observe(tgt,{childList:true})};
 window.__drPlaceBack=place}
function drShell(){
 setFs(+lsGet("drFs","26")||26);
 const side=$("drSide"),scrim=$("drScrim"),menu=$("drMenu"),box=$("rsBox"),rd=$("drReader");
 const open=on=>{side.classList.toggle("on",on);scrim.classList.toggle("on",on);document.body.classList.toggle("dr-lock",on);side.setAttribute("aria-hidden",on?"false":"true");menu.setAttribute("aria-expanded",on?"true":"false")};
 menu.onclick=()=>open(true);$("drClose").onclick=scrim.onclick=()=>open(false);
 document.addEventListener("keydown",e=>{if(e.key==="Escape")open(false)});
 const navs=[...document.querySelectorAll(".dr-nav,.dr-bn,.dr-sbtn")].filter(x=>x.id!=="drMenu");
 let prev="";
 let lastH="home";
 const route=()=>{open(false);const h=(location.hash||"#home").replace(/^#/,""),p=h.split("/");{const rb=$("rsBox"),hd=window.__drHold;window.__drHold=false;if(rb){if(hd)rb.classList.add("dr-tonly");else{if(rb.classList.contains("dr-tonly")){const ro=$("rsOut"),ri=$("rsInfo");if(ro)ro.innerHTML="";if(ri)ri.textContent=""}rb.classList.remove("dr-tonly","dr-topic")}}}
  document.querySelectorAll("audio").forEach(a=>{try{a.pause()}catch(e){}});
  {const mf0=$("drMushaf"),qi0=$("mpQIdx");if(mf0)mf0.hidden=true;if(qi0)qi0.hidden=true;if(!(p[0]==="mushaf"&&/^\d+$/.test(p[1]||""))){document.body.classList.remove("mq-fs");window.__mqStop&&window.__mqStop()}}
  const al=$("drAlarm");if(al)al.hidden=true;const tt=$("drTts");if(tt)tt.hidden=true;const bd=$("drBadha");if(bd)bd.hidden=true;const hm=$("drHome");if(hm)hm.hidden=true;const ln=$("drLanding");if(ln)ln.hidden=true;const sy=$("drSym");if(sy)sy.hidden=true;const ax=$("drAxes");if(ax)ax.hidden=true;const sx=$("drSys");if(sx)sx.hidden=true;const qn=$("drQuran");if(qn)qn.hidden=true;const lk=$("drLkd");if(lk)lk.hidden=true;const bk9=$("drBooks");if(bk9)bk9.hidden=true;
  if(p[0]==="timewidget"){window.DRALARM&&DRALARM.openWidget();location.hash="#"+lastH;return}
  let key="search";
  if(p[0]==="home"&&ln){key="home";box.hidden=true;rd.hidden=true;ln.hidden=false;window.__drLanding&&window.__drLanding();window.scrollTo(0,0)}
  else if(p[0]==="resp"&&ax){key="resp";box.hidden=true;rd.hidden=true;ax.hidden=false;window.__drAxes&&window.__drAxes(p[1]||"","প্রতিক্রিয়া ভিত্তিক রোগ নির্ণয়","resp");window.scrollTo(0,0)}
  else if(p[0]==="treat"&&ax){key="treat";box.hidden=true;rd.hidden=true;ax.hidden=false;window.__drAxes&&window.__drAxes(p[1]||"","চিকিৎসা","treat");window.scrollTo(0,0)}
  else if(p[0]==="amal"||p[0]==="amol"){location.replace("#home");return}
  else if((p[0]==="resp"||p[0]==="home")&&hm){key=p[0];box.hidden=true;rd.hidden=true;hm.hidden=false;window.__drHome&&window.__drHome();window.__drHomeF&&window.__drHomeF(p[0]==="resp"?p[1]:"");window.scrollTo(0,0)}
  else if(p[0]==="lkd"&&lk){key="lkd";box.hidden=true;rd.hidden=true;lk.hidden=false;{const go=()=>window.__drLkd&&window.__drLkd(lk);if(window.__drLkd)go();else if(!window.__drLkdLoading){window.__drLkdLoading=1;const sc=document.createElement("script");sc.src="lkd.js?v=14";sc.onload=go;sc.onerror=()=>{window.__drLkdLoading=0;lk.textContent="এই পাতা লোড করা যায়নি। ইন্টারনেট দেখে আবার চেষ্টা করুন।"};document.head.appendChild(sc)}}window.scrollTo(0,0)}
  else if(p[0]==="diag"&&sy){key="diag";box.hidden=true;rd.hidden=true;sy.hidden=false;if(window.__drSymInit&&!window.__drSymDone){window.__drSymDone=1;window.__drSymInit()}window.__drSymF&&window.__drSymF(p[1]||"");window.scrollTo(0,0)}
  else if(p[0]==="quran"&&qn){key="quran";box.hidden=true;rd.hidden=true;qn.hidden=false;if(!qn.firstChild)qn.innerHTML='<div class="drq-grid"><a class="dr-nav" href="#mushaf"><i class="ar">١٥</i><span class="nv"><b>১৫ লাইনের কুরআন</b><small>হাফেজি মুসহাফ, পাতা উল্টে পড়ুন</small></span><u aria-hidden="true">›</u></a><a class="dr-nav" href="#read/arbn"><i class="ar">عب</i><span class="nv"><b>সম্পূর্ণ কুরআন</b><small>আরবি ও বাংলা অনুবাদসহ</small></span><u aria-hidden="true">›</u></a></div>';window.scrollTo(0,0)}
  else if(p[0]==="sys"&&sx){key="sys/"+(+p[1]||0);box.hidden=true;rd.hidden=true;sx.hidden=false;window.__drSysPage&&window.__drSysPage(p[1]||0);window.scrollTo(0,0)}
  else if(p[0]==="books"&&bk9){key="books";box.hidden=true;rd.hidden=true;bk9.hidden=false;window.__drBooks&&window.__drBooks(p[1]||"");window.scrollTo(0,0)}
  else if(p[0]==="dgn"){key="dgn";rd.hidden=true;box.hidden=false;{const rb=$("rsBox");if(rb)rb.classList.add("dr-tonly")}window.__drOpenDiag&&window.__drOpenDiag(p[1]);window.scrollTo(0,0)}
  else if(p[0]==="dtx"){key="dtx";rd.hidden=true;box.hidden=false;{const rb=$("rsBox");if(rb)rb.classList.add("dr-tonly")}window.__drOpenTreatAll&&window.__drOpenTreatAll();window.scrollTo(0,0)}
  else if(p[0]==="axes"&&ax){key="axes";box.hidden=true;rd.hidden=true;ax.hidden=false;window.__drAxes&&window.__drAxes(p[1]||"");window.scrollTo(0,0)}
  else if(p[0]==="badha"&&bd){key="badha";box.hidden=true;rd.hidden=true;bd.hidden=false;window.__drBadha&&window.__drBadha(p[1]||"");window.scrollTo(0,0)}
  else if(p[0]==="tts"&&tt){key="tts";box.hidden=true;rd.hidden=true;tt.hidden=false;window.DRTTS&&DRTTS.show();window.scrollTo(0,0)}
   else if(p[0]==="alarm"&&al){key="alarm";box.hidden=true;rd.hidden=true;al.hidden=false;window.DRALARM&&DRALARM.show();window.scrollTo(0,0)}
  else if(p[0]==="mushaf"&&(!p[1]||p[1]==="para"||p[1]==="sura")&&$("mpQIdx")){key="mushaf";box.hidden=true;rd.hidden=true;$("mpQIdx").hidden=false;window.__drQIdx("mushaf",p[1]);window.scrollTo(0,0)}
  else if(p[0]==="mushaf"&&$("drMushaf")){key="mushaf";box.hidden=true;rd.hidden=true;$("drMushaf").hidden=false;window.__drMushaf&&window.__drMushaf(p[1]);window.scrollTo(0,0)}
  else if(p[0]==="read"&&p[1]==="arbn"&&(!p[2]||p[2]==="para"||p[2]==="sura")&&$("mpQIdx")){key="read/arbn";box.hidden=true;rd.hidden=true;$("mpQIdx").hidden=false;window.__drQIdx("arbn",p[2]);window.scrollTo(0,0)}
   else if(p[0]==="read"&&p[1]==="ar"){const s=+p[2]||0,T=window.__mqT;location.replace("#mushaf"+(s>=1&&s<=114&&T?"/"+(T.SST[s-1]+1>0?T.SST[s-1]:1):""));return}
  else if(p[0]==="read"&&(p[1]==="bn"||p[1]==="word"||RMODES.some(m=>m[0]===p[1]))){const pm=(p[1]==="bn"||p[1]==="word")?"arbn":p[1];key="read/"+pm;const s=+p[2]||0;box.hidden=true;rd.hidden=false;renderReader(pm,s>=1&&s<=114?s:0);window.scrollTo(0,0)}
  else{rd.hidden=true;box.hidden=false;RG++;if(p[0]==="topics"){location.replace("#home");return}else if(prev.startsWith("read/")||prev===""||prev==="home"||prev==="resp"||prev==="alarm")window.scrollTo(0,0)}
  prev=key;lastH=h;{const bk=$("drBackRow");if(bk)bk.hidden=key==="home";window.__drPlaceBack&&window.__drPlaceBack(key);window.__drNav=(window.__drNav||0)+1}document.body.classList.toggle("is-home",key==="home");{const sh=key==="home"?"":"none";["drWidget","drWBar"].forEach(i=>{const x=$(i);if(x)x.style.display=sh})}navs.forEach(a=>a.classList.toggle("on",a.dataset.nav===key||(a.dataset.nav==="quran"&&(key==="mushaf"||key==="read/arbn"))))};
 window.__drSubs=[];
 window.__drPushSub=fn=>{try{history.pushState({drSub:1},"");window.__drSubs.push(fn)}catch(e){}};
 try{if(history.state&&history.state.drSub)history.replaceState(null,"")}catch(e){}
 addEventListener("popstate",e=>{
  /* ইতিহাসে পুরনো (মৃত) উপ-ধাপে নামলে সেটা ডিঙিয়ে আরেক ধাপ পেছনে */
  if(!window.__drSubs.length){if(e.state&&e.state.drSub){try{history.back()}catch(x){}}return}
  const fn=window.__drSubs.pop();let r;try{r=fn&&fn()}catch(err){console.error(err)}
  if(r===false){try{history.back()}catch(x){}}});
 {const bk=$("drBack");if(bk)bk.onclick=()=>{if(window.__drSubs.length)history.back();else if((window.__drNav||0)>1)history.back();else location.hash="#home"}}
 // ফোনের নিজের ব্যাক বাটন (নেটিভ MainActivity থেকে ডাকা): true = অ্যাপ নিজে ধাপে ধাপে ফিরেছে, false = হোমে আছি, অ্যাপ বন্ধ হোক
 window.__drBackKey=()=>{
  if(side.classList.contains("on")){open(false);return true}
  if(window.__drSubs.length){history.back();return true}
  const h=location.hash||"#home";
  if(h==="#home"||h==="#"||h==="")return false;
  if((window.__drNav||0)>1)history.back();else location.hash="#home";
  return true};
 navs.forEach(a=>a.addEventListener("click",e=>{e.preventDefault();const h=a.getAttribute("href");if(location.hash===h)route();else location.hash=h;open(false)}));
 addEventListener("hashchange",()=>{window.__drSubs.length=0;route()});
 /* ── সম্পূর্ণ অ্যাপের সার্চ: বিষয়-তালিকা (TOPICS/অঙ্গ, ডায়াগনোসিস-চিকিৎসার প্রকার, সাত-অক্ষ) — ভিন্ন বানান/ভুল বানানেও মেলে; আয়াতের ফলের ওপরে "অ্যাপের বিষয়" বসে ── */
 {const GEN_W=new Set(["জাদু","জিন","বদনজর","ধরন","প্রকার","আয়াত","ও","এর","থেকে","জন্য"]);
  const SFX=["গুলোর","গুলো","ের","কে","তে","রা","টি","টা","র","ে"];
  const ph=s=>fb(s).replace(/[শষ]/g,"স").replace(/ণ/g,"ন").replace(/য/g,"জ").replace(/[ড়ঢ়]/g,"র").replace(/[ঃংঁৎ]/g,"").replace(/্/g,"").replace(/চছ/g,"ছ").replace(/[ািীুূৃেৈোৌ]/g,"").replace(/(.)\1+/g,"$1");
  const stem=w=>{let x=fb(w);for(const s of SFX){const f=fb(s);if(x.length>f.length+1&&x.endsWith(f)){x=x.slice(0,-f.length);break}}return x};
  const toks=s=>String(s||"").normalize("NFC").split(/[^\u0980-\u09FFa-zA-Z0-9\u0600-\u06FF]+/).filter(Boolean).map(w=>({raw:w,p:ph(stem(w))})).filter(t=>t.p);
  const lev=(a,b,m)=>{if(Math.abs(a.length-b.length)>m)return m+1;let p=Array.from({length:b.length+1},(_,i)=>i);for(let i=1;i<=a.length;i++){const c=[i];let lo=i;for(let j=1;j<=b.length;j++){const v=Math.min(p[j]+1,c[j-1]+1,p[j-1]+(a[i-1]===b[j-1]?0:1));c.push(v);if(v<lo)lo=v}if(lo>m)return m+1;p=c}return p[b.length]};
  const tokSc=(q,t)=>{if(q===t)return 1;if(q.length>=2&&t.length>=2&&(t.startsWith(q)||q.startsWith(t))&&Math.min(q.length,t.length)>=Math.max(3,Math.ceil(Math.max(q.length,t.length)*.6)))return .92;const m=Math.max(q.length,t.length)<=3?0:Math.max(q.length,t.length)<=6?1:2;if(!m)return 0;const d=lev(q,t,m);return d<=m?(d===1?.85:.75):0};
  let CAT=null;
  const SLUGS={"বদনজর":"nazar","জাদু":"jadu","জিন":"jin"},slugOf=sec=>SLUGS[sec]||"";
  const build=async()=>{const it=[];const add=(label,sub,name,ctx,go,go2,go2t)=>it.push({label,sub,n:toks(name),c:toks(ctx),go,go2,go2t});
   TOPICS.forEach(t=>add(t.name,t.desc||"আয়াতের তালিকা",t.name+" "+(t.alias||[]).join(" "),(t.desc||"")+" "+(t.terms||[]).map(x=>x[0]).join(" "),()=>{ALLF=false;Promise.resolve(run(t)).catch(e=>console.error(e))}));
   try{const DF="quran-diagnosis.json?v="+DV+"d29",D=await rsFetch(BASE+DF),sl=sec=>slugOf(sec);
    D.groups.forEach(g=>g.cats.forEach(c=>{const sec=g.section||g.name,s=sl(sec);add(c.name,"ডায়াগনোসিস › "+sec,c.name,sec+" "+g.name,()=>{location.hash="#dgn"+(s?"/"+s:"");const nm=c.name.replace(/\s*\(.*$/,"").trim(),tryScroll=(n)=>{const p=[...document.querySelectorAll("#rsOut [data-dgp]")].find(x=>x.dataset.names.includes(nm));if(p){p._open(true);return}const e=[...document.querySelectorAll("#rsOut *")].filter(x=>!x.children.length&&x.textContent.includes(nm))[0];if(e)e.scrollIntoView({behavior:"smooth",block:"center"});else if(n>0)setTimeout(()=>tryScroll(n-1),300)};setTimeout(()=>tryScroll(8),400)},c.treat?()=>{location.hash="#search";setTimeout(()=>window.__drTreatId&&window.__drTreatId(DF.split("?")[0]+"|"+sec+"|"+c.name),120)}:null,"📚 চিকিৎসা")}));
    D.groups.forEach(g=>{const sec=g.section||g.name;if(!it.some(x=>x.label===sec))add(sec,"ডায়াগনোসিস",sec,g.name,()=>{const s=slugOf(sec);location.hash="#dgn"+(s?"/"+s:"")})})}catch(e){console.error(e)}
   try{const A=await rsFetch(BASE+"axis-ayat.json?v="+DV);(A.axes||[]).forEach(a=>{add(a.name+" — সাত-অক্ষের চার্ট","সাত অক্ষ",a.name+" চার্ট অক্ষ",(a.cols||[]).map(c=>c.name+" "+c.opts.join(" ")).join(" "),()=>{location.hash="#axes/"+a.slug});(a.cols||[]).forEach(c=>(c.opts||[]).forEach(o=>add(a.name+" › "+c.name+" › "+o,"সাত-অক্ষের চার্ট",o+" "+c.name,a.name,()=>{location.hash="#axes/"+a.slug})))});
    const ty=new Map();Object.entries(A.cells||{}).forEach(([k,c])=>(c.ty||[]).forEach(n=>{if(!ty.has(n))ty.set(n,["#axes/"+["nazar","jadu","jin"][+k.split(".")[0]]])}));ty.forEach((v,n)=>it.some(x=>fb(x.label)===fb(n))||add(n,"সাত-অক্ষের চার্ট › ধরন",n,"",()=>{location.hash=v[0]}))}catch(e){console.error(e)}
   CAT=it};
  window.__drAppHits=async(raw,out)=>{const qt=toks(raw).filter(t=>t.p.length>=2);if(!qt.length||!/[\u0980-\u09FF]/.test(raw))return;if(!CAT)await build();
   const nq=qt.filter(t=>!GEN_W.has(t.raw)).length,res=[];
   CAT.forEach(x=>{let sum=0,spec=0;for(const q of qt){let b=0;for(const t of x.n){const s=tokSc(q.p,t.p);if(s>b)b=s}let bc=0;for(const t of x.c){const s=tokSc(q.p,t.p);if(s>bc)bc=s}const s=Math.max(b,.55*bc);sum+=s;if(s>=.7&&!GEN_W.has(q.raw))spec++}const sc=sum/qt.length;if(nq?(spec>=1&&sc>=.6):sc>=.7)res.push([sc+(x.n.length<=3?.02:0)-x.n.length*.001,x])});
   res.sort((a,b)=>b[0]-a[0]);const top=res.slice(0,14);if(!top.length)return;
   const box=el("div","rs-app"),h=el("div",null,"📌 অ্যাপের মধ্যে এই বিষয়ে ("+bn2(res.length)+")");h.style.cssText="font-weight:700;margin:6px 0";box.appendChild(h);
   top.forEach(([,x])=>{const row=el("div",null);row.style.cssText="display:flex;flex-wrap:wrap;align-items:center;gap:6px;margin:4px 0;padding:8px 10px;border:1px solid var(--border-light);border-radius:12px;background:var(--card-bg)";
    const b=el("button",null,x.label);b.type="button";b.style.cssText="border:0;background:none;color:var(--primary);font:inherit;font-weight:600;text-align:left;cursor:pointer;padding:0;flex:1 1 60%";b.onclick=()=>x.go();const s=el("span",null,x.sub);s.style.cssText="font-size:12px;opacity:.7;flex:1 0 100%";row.append(b);if(x.go2){const b2=el("button",null,x.go2t);b2.type="button";b2.style.cssText="border:1px solid var(--border-light);background:var(--card-bg);color:var(--primary);border-radius:999px;padding:2px 12px;cursor:pointer";b2.onclick=()=>x.go2();row.append(b2)}row.append(s);box.appendChild(row)});
   const old=out.querySelector(".rs-app");if(old)old.remove();out.insertBefore(box,out.firstChild)}}
 route()}
init();drShell();
// ---------- অ্যাপের নিজের আপডেট (শুধু ইনস্টল করা APK-তে; ওয়েবে ব্রাউজার নিজেই নতুন করে) ----------
function drUpdater(){
 const ver=$("drVer"),shr=$("drShare"),fl=$("drUfl"),btn=$("drUbtn"),ph=$("drUph"),pt=$("drUpt");
 const C=window.Capacitor,P=C&&C.Plugins&&C.Plugins.AppUpdater,native=!!(C&&C.isNativePlatform&&C.isNativePlatform()&&P);
 const NAME="Daily Ruqyah",WEB=location.href.split("#")[0];
 ver.textContent=NAME;
 shr.onclick=async()=>{
  if(native){try{await P.share();return}catch(e){}}
  try{if(navigator.share){await navigator.share({title:NAME,url:WEB});return}}catch(e){return}
  try{await navigator.clipboard.writeText(WEB);{const ic=shr.innerHTML;shr.textContent="✓";setTimeout(()=>shr.innerHTML=ic,1800)}}catch(e){}};
 if(!native)return; // ওয়েবে ব্রাউজার নিজেই নতুন করে; আপডেট বোতাম শুধু ইনস্টল করা অ্যাপে
 let cur=null,nw=null,busy=false,pend=false,can=true,t0=0;
 // আপডেট বোতাম: আকার একই থাকে। চাপলে "Update" ঝাপসা প্লেসহোল্ডার হয়ে যায়, বোতামের ভেতরেই পার্সেন্টেজ/Installing… দেখায় ও বোতামটাই প্রগ্রেস বার
 const label=()=>{btn.classList.remove("msg");ph.textContent=can?"Update":"Allow update"};
 const show=()=>{const has=!!(nw&&cur&&nw.versionCode>cur.versionCode);fl.hidden=!(has||busy);if(!busy)label()};
 const setP=(p,t)=>{btn.style.setProperty("--p",p+"%");pt.textContent=t==null?p+"%":t};
 const idle=()=>{busy=false;btn.disabled=false;btn.classList.remove("busy");btn.style.removeProperty("--p");pt.textContent="";show()};
 const toast=t=>{btn.classList.add("msg");ph.textContent=t;setTimeout(()=>{if(!busy)label()},3500)};
 const closeSide=()=>{const sd=$("drSide");sd.classList.remove("on");$("drScrim").classList.remove("on");document.body.classList.remove("dr-lock")};
 const check=async()=>{if(busy)return;
  try{cur=await P.info();can=!!cur.canInstall;nw=await P.check();lsSet("drChk",String(Date.now()))}catch(e){}
  show();
  if(nw&&cur&&nw.versionCode>cur.versionCode&&can&&!busy&&lsGet("drAutoV","")!==nw.tag){lsSet("drAutoV",nw.tag);go(true)}};
 const go=async auto=>{if(busy||!nw)return;
  let i;try{i=await P.info()}catch(e){return}
  can=!!i.canInstall;
  if(!can){if(auto)return;pend=true;closeSide();try{await P.openSettings()}catch(e){}return}
  busy=true;label();btn.disabled=true;btn.classList.add("busy");fl.hidden=false;t0=Date.now();setP(0);
  let h=null;try{h=await P.addListener("progress",e=>setP(e.pct))}catch(e){}
  try{await P.install({url:nw.url});setP(100,"Installing…");setTimeout(idle,60000)}
  catch(e){idle();toast("ব্যর্থ — আবার চাপুন")}
  if(h&&h.remove)try{h.remove()}catch(e){}};
 btn.onclick=()=>go(false);
 document.addEventListener("visibilitychange",async()=>{if(document.hidden)return;
  if(pend){try{const i=await P.info();if(i.canInstall){pend=false;can=true;go(false);return}}catch(e){}}
  if(Date.now()-(+lsGet("drChk","0")||0)>5*1000)check()});
 setInterval(()=>{if(!document.hidden)check()},5*1000);
 P.info().then(i=>{cur=i;ver.textContent=NAME+" v"+i.versionName}).catch(()=>{});
 setTimeout(check,4000)}
drUpdater();
})();

/* এক লাইনের জোড়া বোতাম (.rs-pair): লেখা বড় হলে ফন্ট ছোট হয়ে এক লাইনেই থাকে, কাটে না */
window.__drFit=function(root){try{(root||document).querySelectorAll(".rs-pair>button,.dsy-fit").forEach(b=>{b.style.fontSize="";if(!b.clientWidth)return;let f=parseFloat(getComputedStyle(b).fontSize)||12.5;while(b.scrollWidth>b.clientWidth+.5&&f>8.5){f-=.5;b.style.fontSize=f+"px"}})}catch(e){}};
window.addEventListener("resize",()=>window.__drFit());
new MutationObserver(()=>{clearTimeout(window.__drFitT);window.__drFitT=setTimeout(()=>window.__drFit(),60)}).observe(document.documentElement,{childList:true,subtree:true});

/* ভাসমান "অডিও বন্ধ করুন": যে অডিও চলছে অথচ পর্দায় প্লেয়ার দেখা যাচ্ছে না (লুকানো/সরানো), তার জন্য */
(function(){try{const A=new Set(),op=HTMLMediaElement.prototype.play;HTMLMediaElement.prototype.play=function(){A.add(this);return op.apply(this,arguments)};
const pill=document.createElement("button");pill.type="button";pill.textContent="🔇 অডিও চলছে (প্লেয়ার লুকানো) — বন্ধ করুন";
pill.style.cssText="position:fixed;left:50%;transform:translateX(-50%);bottom:76px;z-index:99999;padding:10px 16px;border-radius:24px;border:0;background:#b3261e;color:#fff;font:700 14px/1.4 inherit;box-shadow:0 2px 10px rgba(0,0,0,.35);display:none;max-width:92vw";
const hiddenPlaying=a=>{if(a.paused||a.ended)return false;if(!a.isConnected)return true;const r=a.getBoundingClientRect();return !a.offsetParent||r.width<2||r.height<2};
pill.onclick=()=>{A.forEach(a=>{try{a.pause()}catch(e){}});pill.style.display="none"};
const tick=()=>{let h=false;A.forEach(a=>{if(a.paused&&!a.isConnected)A.delete(a);else if(hiddenPlaying(a))h=true});pill.style.display=h?"block":"none"};
const add=()=>{document.body.appendChild(pill);setInterval(tick,800)};document.body?add():document.addEventListener("DOMContentLoaded",add)}catch(e){console.error(e)}})();
