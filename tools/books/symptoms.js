// lkd.js থেকে লক্ষণ-তথ্য JSON হিসেবে বের করে
const s=require('fs').readFileSync(__dirname+'/../../lkd.js','utf8');
const a=s.search(/(var|const|let) diagData\b/),b=s.indexOf('var diagStepOrder');
const D=new Function(s.slice(a,b)+';return diagData')();
for(const k in D){const v=D[k];if(v.groups)continue;let i=0;v.groups=v.parts.map(([n,label])=>({label,items:v.items.slice(i,i+=n)}))}
console.log(JSON.stringify(Object.fromEntries(Object.entries(D).map(([k,v])=>[k,v.groups.map(g=>[g.label,g.items.map(i=>i.text)])]))));
