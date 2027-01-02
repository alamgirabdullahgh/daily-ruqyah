/* বইসমূহ: #books তালিকা, #books/<slug> বই। অ্যাপের রাউটার ও ব্যাক বাটনই চলে। */
(function(){
var get=function(u){return fetch(u).then(function(r){if(!r.ok)throw 0;return r})};
var dl=function(b){get('books/'+b.slug+'.pdf?v=2').then(function(r){return r.blob()}).then(function(x){window.__drSaveBlob(new Blob([x],{type:'application/pdf'}),b.title+'.pdf')}).catch(function(){alert('ডাউনলোড করা যায়নি। আবার চেষ্টা করুন।')})};
window.__drBooks=function(slug){
 var box=document.getElementById('drBooks');box.textContent='';
 var fail=function(){box.textContent='বই লোড করা যায়নি। ইন্টারনেট দেখে আবার চেষ্টা করুন।'};
 if(slug){get('books/'+encodeURIComponent(slug)+'.html?v=2').then(function(r){return r.text()}).then(function(h){
   if(location.hash!=='#books/'+slug)return;
   var d=new DOMParser().parseFromString(h,'text/html'),w=document.createElement('article');w.className='bk-read';
   d.body.querySelectorAll(':scope>svg,:scope>section').forEach(function(n){w.appendChild(document.importNode(n,true))});
   w.addEventListener('click',function(e){var a=e.target.closest('.toc a');if(!a)return;e.preventDefault();var t=w.querySelector(a.getAttribute('href'));if(t)t.scrollIntoView()});
   box.textContent='';box.appendChild(w)}).catch(fail);return}
 get('books/list.json').then(function(r){return r.json()}).then(function(L){box.textContent='';L.forEach(function(b){
   var c=document.createElement('div');c.className='drq-ban drq-ban-bk';
   c.innerHTML='<a href="#books/'+b.slug+'"><img src="books/'+b.slug+'.jpg" alt=""><span class="drq-ban-t"><b></b><small></small></span></a><button type="button" class="drq-ban-b">ডাউনলোড</button>';
   c.querySelector('b').textContent=b.title;c.querySelector('small').textContent=b.sub;
   c.querySelector('button').onclick=function(){dl(b)};box.appendChild(c)})}).catch(fail)};
})();
