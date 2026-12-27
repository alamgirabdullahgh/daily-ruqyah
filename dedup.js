/* বিষয়ভিত্তিক তালিকায় (অঙ্গ, রোগ, অক্ষের ঘর) একই আয়াত-অংশ একবারই।
   অংশ = সোনালি চিহ্নিত অংশ (না থাকলে পুরো আয়াত)। অন্য সূরা/আয়াতে হুবহু একই অংশ (অন্তত ২ শব্দ) থাকলে
   প্রথমটির নিচে তার সূরা:আয়াত বোতাম; চাপলে খোলে। সূরা পড়া ও সাধারণ সার্চে কিছু বদলায় না। */
(()=>{
const HID="dr-dup",SC="#rsBox.dr-topic #rsOut, .ax-p";
const st=document.createElement("style");
st.textContent=".rs-vi.dr-dup{display:none}.rs-vi.dr-dup.dr-show{display:block;margin-top:8px}.dr-also{margin-top:10px;font-size:13px;line-height:2.2;color:var(--text-main)}.dr-also button{margin:0 6px 0 0;padding:2px 10px;border-radius:12px;border:1px solid var(--accent);background:transparent;color:var(--accent);font:inherit;cursor:pointer}.dr-up{padding:6px 4px;font-size:13px;opacity:.7}";
document.head.appendChild(st);
const norm=t=>t.replace(/[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06ED\u08D3-\u08FF\u0640\uE000-\uF8FF]/g,"").replace(/\s+/g," ").trim();
const part=c=>{const tx=c.querySelector(":scope>.rs-vt");if(!tx)return"";const g=tx.querySelectorAll(".rs-gold"),src=g.length?[...g]:[tx];
  return src.map(n=>{const k=n.cloneNode(true);k.querySelectorAll(".rs-wq").forEach(x=>x.remove());return norm(k.textContent)}).join(" … ")};
const ref=c=>{const r=c.querySelector(".rs-vr");if(!r)return"";const m=r.textContent.match(/([০-৯]+):([০-৯]+)/);return m?m[0]:""};
const name=c=>{const r=c.querySelector(".rs-vr");const m=r.textContent.match(/সূরা\s*(.*?)\s*—\s*[০-৯]+:[০-৯]+/);return(m?"সূরা "+m[1]+" — ":"")+ref(c)};
function run(scope){
  const seen=new Map(),txt=new Map();
  for(const c of scope.querySelectorAll(".rs-vi")){
    if(c.classList.contains(HID))continue;
    const r=ref(c),p=part(c);if(!r||!p)continue;
    const id=r+"|"+p;
    if(seen.has(id)){c.classList.add(HID);continue}
    seen.set(id,c);
    const first=p.split(" ").length>1?txt.get(p):null;
    if(!first){txt.set(p,c);continue}
    let box=first.querySelector(":scope>.dr-also");
    if(!box){box=document.createElement("div");box.className="dr-also";box.append("হুবহু এই অংশ আরও আছে: ");first.appendChild(box)}
    const b=document.createElement("button");b.type="button";b.textContent=name(c);
    c.classList.add(HID);b.onclick=e=>{e.stopPropagation();c.classList.toggle("dr-show")};
    box.appendChild(b);first.appendChild(c);
  }
  scope.querySelectorAll(".rs-v").forEach(v=>{const k=[...v.children].filter(x=>x.classList.contains("rs-vi"));
    if(k.length&&k.every(x=>x.classList.contains(HID))&&!v.querySelector(":scope>.dr-up")){const n=document.createElement("div");n.className="dr-up";n.textContent="আয়াতটি এই পাতায় আগেই দেখানো হয়েছে: "+[...new Set(k.map(name))].join(", ");v.appendChild(n)}});
}
let t=0;
new MutationObserver(()=>{clearTimeout(t);t=setTimeout(()=>document.querySelectorAll(SC).forEach(run),250)})
  .observe(document.body,{childList:true,subtree:true});
})();
