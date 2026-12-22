(function(){
var D=window.ZF_MEALS; if(!D) return;
var LV=[1200,1400,1600,1800,2000,2200,2400];
var NAME={standard:'Everything',vegetarian:'Vegetarian',vegan:'Vegan'};
var q=new URLSearchParams(location.search);
function ls(k){try{return localStorage.getItem(k)||''}catch(e){return''}}
function lset(k,v){try{localStorage.setItem(k,v)}catch(e){}}
var st={diet:ls('zf_meal_diet')||'standard',level:+(ls('zf_meal_level')||1600),day:0,mine:false};
if(LV.indexOf(st.level)<0) st.level=1600;
if(!NAME[st.diet]) st.diet='standard';
function fmt(n){return n.toLocaleString('en-GB')}
function esc(s){return String(s).replace(/[&<>"]/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]})}
var $=function(id){return document.getElementById(id)};
function chips(){
  $('mgLevels').innerHTML=LV.map(function(l){return '<button data-l="'+l+'"'+(l===st.level?' class="on"':'')+'>'+fmt(l)+'</button>'}).join('');
  [].forEach.call($('mgDiet').children,function(b){b.classList.toggle('on',b.getAttribute('data-d')===st.diet)});
}
var AV=[['eggs','Eggs'],['fish','Fish'],['dairy','Dairy'],['pork','Pork'],['beef','Beef'],['chicken','Chicken or turkey'],['mushrooms','Mushrooms'],['peanuts','Peanut butter'],['soya','Tofu or soya']];
var avoid=(ls('zf_meal_avoid')||'').split(',').filter(Boolean);
var ALLOW={standard:['standard','vegetarian','vegan'],vegetarian:['vegetarian','vegan'],vegan:['vegan']};
function ok(m){return !(m.tags||[]).some(function(t){return avoid.indexOf(t)>=0})}
function pool(slot){var seen={},out=[];ALLOW[st.diet].forEach(function(d){(D.guides[d+'-'+st.level]||[]).forEach(function(day){day.meals.forEach(function(m){if(m.slot===slot&&!seen[m.title]){seen[m.title]=1;out.push(m)}})})});return out}
function resolve(i,orig){
  var P=pool(orig.slot);
  if(ok(orig)) return {m:orig,sw:false,auto:false};
  var c=P.filter(ok).sort(function(x,y){return Math.abs(x.k-orig.k)-Math.abs(y.k-orig.k)})[0];
  return c?{m:c,sw:true,auto:true}:{m:orig,sw:false,auto:false,warn:true};
}
function avoidRow(){
  $('mgAvoid').innerHTML=AV.map(function(a){return '<button data-a="'+a[0]+'" aria-pressed="'+(avoid.indexOf(a[0])>=0)+'">'+esc(a[1])+'</button>'}).join('');
  $('mgAvoidN').textContent=avoid.length?'We\u2019ve swapped out anything with '+avoid.map(function(x){for(var i=0;i<AV.length;i++)if(AV[i][0]===x)return AV[i][1].toLowerCase()}).join(', ')+'.':'Tick anything you don\u2019t eat and we\u2019ll swap it out for you.';
}
function mealHTML(i,orig){
  var r=resolve(i,orig),m=r.m,R=(window.ZF_RECIPES||{})[m.title];
  return '<div class="mg-m'+(r.sw?' sw':'')+'"><div class="mg-slot">'+esc(m.slot)+(r.sw?'<span class="mg-swt">Swapped</span>':'')+'</div><div class="mg-mb"><h4>'+esc(m.title)+'</h4><p>'+esc(m.desc)+'</p>'+(r.warn?'<p class="mg-warn">Contains something you don\u2019t eat. Use the swaps below or Create a Meal.</p>':'')+
  (R?'<button class="mg-rb" aria-expanded="false"><span>How to make it</span><em>'+esc(R.t)+'</em><i></i></button><div class="mg-rc" hidden><ol>'+R.s.map(function(x){return '<li>'+esc(x)+'</li>'}).join('')+'</ol>'+(R.tip?'<p class="mg-tip"><b>Tip</b>'+esc(R.tip)+'</p>':'')+'</div>':'')+
  '</div><div class="mg-n"><b>'+m.k+'</b><span>'+m.p+'g protein</span></div></div>';
}
function render(){
  var days=D.guides[st.diet+'-'+st.level]; if(!days) return;
  avoidRow();
  var tp=0;
  $('mgDays').innerHTML=days.map(function(d,i){
    var ms=d.meals.map(function(o){return resolve(i,o).m}),K=ms.reduce(function(a,m){return a+m.k},0),P=ms.reduce(function(a,m){return a+m.p},0);tp+=P;
    return '<section class="mg-day'+(i===st.day?' on':'')+'"><div class="mg-dh"><h3>Day '+(i+1)+'</h3><div class="mg-pills"><span class="g">'+fmt(K)+' cals</span><span>'+P+'g protein</span></div></div>'+d.meals.map(function(o){return mealHTML(i,o)}).join('')+'</section>';
  }).join('');
  [].forEach.call($('mgTabs').children,function(b,i){b.classList.toggle('on',i===st.day)});
  $('mgSwaps').innerHTML=D.swaps[st.diet].map(function(g){return '<div class="mg-sw"><h4>'+esc(g[0])+'</h4>'+g[1].map(function(r){return '<div class="mg-sr">'+esc(r[0])+'<span>'+r[1]+' cals &middot; '+r[2]+'g protein</span></div>'}).join('')+'</div>'}).join('');
  $('mgVegNote').textContent=st.diet==='vegetarian'?' Check your cheese is vegetarian (no animal rennet), most supermarket own brands are.':st.diet==='vegan'?' Check your bread, wraps and dark chocolate say vegan on the pack. Plant protein is lower than meat, so the protein powder and soya yoghurt are doing a lot of work here.':'';
  $('mgHeroN').textContent=fmt(st.level);$('mgHeroP').textContent=Math.round(tp/days.length)+'g';$('mgHeroD').textContent=NAME[st.diet];$('mgHeroTag').textContent=st.mine?'Set by Mark':'Your guide';$('mgChange').hidden=!st.mine;
  $('mgPH').textContent=fmt(st.level)+' calories \u00b7 '+(st.diet==='standard'?'Standard':NAME[st.diet]);
  var dn={standard:'Standard',vegetarian:'Vegetarian',vegan:'Vegan'}[st.diet];$('mgPdf').href='Meal-Guide-'+st.level+'-'+dn+'.pdf';$('mgPdf').setAttribute('download','Zenith Fit '+st.level+' '+dn+' Meal Guide.pdf');
  document.title=fmt(st.level)+' calorie guide | Zenith HQ';
  if($('mgShop'))shop();
}
$('mgLevels').addEventListener('click',function(e){var b=e.target.closest('button');if(!b)return;st.level=+b.getAttribute('data-l');lset('zf_meal_level',st.level);chips();render();});
$('mgDiet').addEventListener('click',function(e){var b=e.target.closest('button');if(!b)return;st.diet=b.getAttribute('data-d');lset('zf_meal_diet',st.diet);chips();render();});
$('mgDays').addEventListener('click',function(e){var b=e.target.closest('.mg-rb');if(!b)return;var c=b.nextElementSibling,o=b.getAttribute('aria-expanded')==='true';b.setAttribute('aria-expanded',o?'false':'true');c.hidden=o;});
$('mgAvoid').addEventListener('click',function(e){var b=e.target.closest('button');if(!b)return;var a=b.getAttribute('data-a'),i=avoid.indexOf(a);if(i>=0)avoid.splice(i,1);else avoid.push(a);lset('zf_meal_avoid',avoid.join(','));render();});
$('mgTabs').addEventListener('click',function(e){var b=e.target.closest('button');if(!b)return;st.day=+b.getAttribute('data-i');render();});
/* Shopping list: everything across the 3 days, after swaps and foods I don't eat. Ticks saved per guide on this phone. */
var SN={'bacon medallions':'bacon medallion','bagel thins':'bagel thin','eggs':'egg','rice cakes':'rice cake','slices wholemeal toast':'slice wholemeal toast','wholemeal pittas':'wholemeal pitta','wholemeal wraps':'wholemeal wrap','frozen berries':'berries','veg':'mixed veg'};
var SL={'bacon medallion':['Bacon medallions'],'bagel thin':['Bagel thins'],'egg':['Eggs'],'rice cake':['Rice cakes'],'slice wholemeal toast':['Wholemeal bread','slices'],'wholemeal pitta':['Wholemeal pittas'],'wholemeal wrap':['Wholemeal wraps'],'tin of tuna':['Tins of tuna'],'berries':['Berries, fresh or frozen'],'protein yoghurt':['Protein yoghurts'],'apple':['Apples'],'medium banana':['Bananas'],'light hot chocolate':['Light hot chocolate sachets']};
var AI=[['Meat, fish and veggie protein',/chicken|beef|mince|bacon|tuna|salmon|tofu|tempeh|seitan|quorn|edamame/],['Dairy and eggs',/^(?!.*(peanut|coconut)).*(egg|milk|yoghurt|cheese|skyr|cottage|feta|halloumi|hummus)/],['Fruit and veg',/berr|apple|banana|veg|salad|spinach|mushroom|potato/],['Bread and cupboard',/./]];
var tick={};try{tick=JSON.parse(ls('zf_shop_ticks')||'{}')}catch(e){tick={}}
function skey(){return st.diet+'-'+st.level}
function shopItems(){
  var days=D.guides[skey()]||[],map={},order=[];
  days.forEach(function(d,i){d.meals.forEach(function(o){var m=resolve(i,o).m;m.desc.split(/,\s*/).forEach(function(x){
    x=x.trim();if(!x)return;var r=x.match(/^(\d+(?:\.\d+)?)\s*(g|ml|kg)?\s+(.*)$/i),q=r?+r[1]:0,u=r?(r[2]||'').toLowerCase():'',n=(r?r[3]:x).replace(/\(dry\)/i,'').trim().toLowerCase();
    n=SN[n]||n;var k=n+'|'+u;if(!map[k]){map[k]={n:n,u:u,q:0};order.push(k)}map[k].q+=q;});});});
  var G=AI.map(function(a){return{t:a[0],r:a[1],it:[]}});
  order.forEach(function(k){var it=map[k];for(var i=0;i<G.length;i++)if(G[i].r.test(it.n)){G[i].it.push(it);break}});
  return G.filter(function(g){return g.it.length});
}
function label(it){var L=SL[it.n];if(L)return L[0];var s=it.n.replace(/\bgreek\b/,'Greek');return s.charAt(0).toUpperCase()+s.slice(1)}
function amt(it){if(!it.q)return'';if(it.u==='g'||it.u==='ml'){return it.q>=1000?(Math.round(it.q/100)/10)+(it.u==='g'?'kg':'l'):it.q+it.u}var L=SL[it.n];return L&&L[1]?it.q+' '+L[1]:'x'+it.q}
function shop(){
  var G=shopItems(),t=tick[skey()]||{},n=0;
  $('mgShopList').innerHTML=G.map(function(g){return '<div class="mg-sg"><h5>'+esc(g.t)+'</h5>'+g.it.map(function(it){n++;var id=it.n+'|'+it.u;return '<button type="button" class="mg-si" data-k="'+esc(id)+'" aria-pressed="'+(!!t[id])+'"><i></i><span>'+esc(label(it))+'</span><em>'+esc(amt(it))+'</em></button>'}).join('')+'</div>'}).join('');
  $('mgShopSub').textContent=n+' items for '+fmt(st.level)+' calories, '+NAME[st.diet].toLowerCase();
}
$('mgShopList').addEventListener('click',function(e){var b=e.target.closest('.mg-si');if(!b)return;var k=b.getAttribute('data-k'),s=skey(),on=b.getAttribute('aria-pressed')!=='true';tick[s]=tick[s]||{};if(on)tick[s][k]=1;else delete tick[s][k];b.setAttribute('aria-pressed',on);lset('zf_shop_ticks',JSON.stringify(tick));});
$('mgShopClear').addEventListener('click',function(){delete tick[skey()];lset('zf_shop_ticks',JSON.stringify(tick));shop();});
$('mgShopCopy').addEventListener('click',function(){
  var txt='Shopping list, '+fmt(st.level)+' calories\n'+shopItems().map(function(g){return '\n'+g.t+'\n'+g.it.map(function(it){var a=amt(it);return '- '+label(it)+(a?' ('+a+')':'')}).join('\n')}).join('\n');
  var b=this,done=function(){b.textContent='Copied';setTimeout(function(){b.textContent='Copy list'},1800)};
  if(navigator.clipboard&&navigator.clipboard.writeText){navigator.clipboard.writeText(txt).then(done,function(){fb()})}else fb();
  function fb(){var a=document.createElement('textarea');a.value=txt;a.style.position='fixed';a.style.opacity='0';document.body.appendChild(a);a.select();try{document.execCommand('copy');done()}catch(e){}document.body.removeChild(a)}
});

chips();render();
/* Assigned guide: Mark sets a "Meal Guide" entry {level,diet} on the client's account. Latest wins. ?all=1 always shows the picker. */
var t=ls('zenith_token'),API='https://zenith-fit.mark-5a5.workers.dev';
if(t && !q.get('all')){
  fetch(API+'/entries?tool='+encodeURIComponent('Meal Guide')+'&limit=1',{headers:{'Authorization':'Bearer '+t}}).then(function(r){return r.ok?r.json():null}).then(function(d){
    var rows=d&&(d.entries||d.results||d.rows||d); if(!rows||!rows.length) return;
    var x=rows[0].data; if(typeof x==='string'){try{x=JSON.parse(x)}catch(e){return}}
    if(!x||LV.indexOf(+x.level)<0||!NAME[x.diet]) return;
    st.level=+x.level;st.diet=x.diet;st.mine=true;
    $('mgPick').hidden=true;
    $('mgSub').textContent='The guide I\u2019ve set for you. 3 example days at your calories, plus swaps. Mix and match, pre log it the night before, job done.';
    render();
  }).catch(function(){});
}
})();
