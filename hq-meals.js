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
function render(){
  var days=D.guides[st.diet+'-'+st.level]; if(!days) return;
  $('mgDays').innerHTML=days.map(function(d,i){
    return '<section class="mg-day'+(i===st.day?' on':'')+'"><div class="mg-dh"><h3>Day '+(i+1)+'</h3><div class="mg-pills"><span class="g">'+fmt(d.k)+' cals</span><span>'+d.p+'g protein</span></div></div>'+
    d.meals.map(function(m){var R=(window.ZF_RECIPES||{})[m.title];return '<div class="mg-m"><div class="mg-slot">'+esc(m.slot)+'</div><div class="mg-mb"><h4>'+esc(m.title)+'</h4><p>'+esc(m.desc)+'</p>'+(R?'<button class="mg-rb" aria-expanded="false"><span>How to make it</span><em>'+esc(R.t)+'</em><i></i></button><div class="mg-rc" hidden><ol>'+R.s.map(function(x){return '<li>'+esc(x)+'</li>'}).join('')+'</ol>'+(R.tip?'<p class="mg-tip"><b>Tip</b>'+esc(R.tip)+'</p>':'')+'</div>':'')+'</div><div class="mg-n"><b>'+m.k+'</b><span>'+m.p+'g protein</span></div></div>'}).join('')+'</section>';
  }).join('');
  [].forEach.call($('mgTabs').children,function(b,i){b.classList.toggle('on',i===st.day)});
  $('mgSwaps').innerHTML=D.swaps[st.diet].map(function(g){return '<div class="mg-sw"><h4>'+esc(g[0])+'</h4>'+g[1].map(function(r){return '<div class="mg-sr">'+esc(r[0])+'<span>'+r[1]+' cals &middot; '+r[2]+'g protein</span></div>'}).join('')+'</div>'}).join('');
  $('mgVegNote').textContent=st.diet==='vegetarian'?' Check your cheese is vegetarian (no animal rennet), most supermarket own brands are.':st.diet==='vegan'?' Check your bread, wraps and dark chocolate say vegan on the pack. Plant protein is lower than meat, so the protein powder and soya yoghurt are doing a lot of work here.':'';
  $('mgHeroN').textContent=fmt(st.level);$('mgHeroP').textContent=Math.round(days.reduce(function(a,d){return a+d.p},0)/days.length)+'g';$('mgHeroD').textContent=NAME[st.diet];$('mgHeroTag').textContent=st.mine?'Set by Mark':'Your guide';$('mgChange').hidden=!st.mine;
  $('mgPH').textContent=fmt(st.level)+' calories \u00b7 '+(st.diet==='standard'?'Standard':NAME[st.diet]);
  var dn={standard:'Standard',vegetarian:'Vegetarian',vegan:'Vegan'}[st.diet];$('mgPdf').href='Meal-Guide-'+st.level+'-'+dn+'.pdf';$('mgPdf').setAttribute('download','Zenith Fit '+st.level+' '+dn+' Meal Guide.pdf');
  document.title=fmt(st.level)+' calorie guide | Zenith HQ';
}
$('mgLevels').addEventListener('click',function(e){var b=e.target.closest('button');if(!b)return;st.level=+b.getAttribute('data-l');lset('zf_meal_level',st.level);chips();render();});
$('mgDiet').addEventListener('click',function(e){var b=e.target.closest('button');if(!b)return;st.diet=b.getAttribute('data-d');lset('zf_meal_diet',st.diet);chips();render();});
$('mgDays').addEventListener('click',function(e){var b=e.target.closest('.mg-rb');if(!b)return;var c=b.nextElementSibling,o=b.getAttribute('aria-expanded')==='true';b.setAttribute('aria-expanded',o?'false':'true');c.hidden=o;});
$('mgTabs').addEventListener('click',function(e){var b=e.target.closest('button');if(!b)return;st.day=+b.getAttribute('data-i');render();});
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
