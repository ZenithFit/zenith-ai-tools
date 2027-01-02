/* Zenith HQ Meals page (v8, 29 Dec 2026).
   Mark sets the calories (or no numbers), photo or track, and can lock the option. Stored on the server, the client can't change it.
   The client picks diet, foods they don't eat, option and swaps. Saved to their HQ account, separate from Mark's settings. */
(function(){
var EN=window.ZF_MEALENGINE,D=window.ZF_MEALS,RC=window.ZF_RECIPES||{};if(!EN)return;
var API='https://zenith-fit.mark-5a5.workers.dev',$=function(id){return document.getElementById(id)};
var DIETS=[['standard','Everything'],['vegetarian','Vegetarian'],['vegan','Vegan']];
var AVOID=[['dairy','Dairy'],['gluten','Gluten'],['eggs','Eggs'],['fish','Fish'],['shellfish','Shellfish'],['redmeat','Red meat'],['pork','Pork'],['chicken','Chicken or turkey'],['nuts','Nuts'],['soya','Soya'],['mushrooms','Mushrooms']];
var OPTS=[['balanced','Balanced','Not sure? Start here. It works for most people and it\u2019s the easiest one to stick to.'],
['protein','Higher protein','Best if you\u2019re trying to drop body fat. Protein keeps you fuller for longer and helps you hold on to muscle while the weight comes down.'],
['carbs','Higher carbs','Best if you\u2019re training for a marathon, a half or anything like that. Carbs are your fuel, so you\u2019ll run better and recover better.'],
['fats','Higher fats','Best if you feel better on fewer carbs, or you know your fats have been really low. Your body needs fats to make hormones, so we don\u2019t want them too low.']];
var SLOTN={b:'Breakfast',l:'Lunch',d:'Dinner',s:'Snack',x:'Bonus'},SLOTP={b:'breakfasts',l:'lunches',d:'dinners',s:'snacks',x:'bonuses'};
var NONUM_K=1500;
function ls(k){try{return localStorage.getItem(k)}catch(e){return null}}
function lset(k,v){try{localStorage.setItem(k,v)}catch(e){}}
function jget(k){try{return JSON.parse(ls(k)||'null')}catch(e){return null}}
function esc(s){return String(s==null?'':s).replace(/[&<>"]/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]})}
function fmt(n){return Number(n).toLocaleString('en-GB')}
function name(list,id){for(var i=0;i<list.length;i++)if(list[i][0]===id)return list[i][1];return id}

/* ---------- state ---------- */
var cache=jget('zf_meal_cache')||{};
var S={settings:cache.settings||null,loaded:false,day:Math.max(0,Math.min(2,parseInt(new URLSearchParams(location.search).get('day')||'0',10)||0))};
lset('zf_meals_seen','1');
var CH=jget('zf_meal_choices');
if(!CH){ /* first time: carry over the old page's picks, then Mark's starting point */
  var oldD=ls('zf_meal_diet'),oldA=(ls('zf_meal_avoid')||'').split(',').filter(Boolean),map={beef:'redmeat',peanuts:'nuts'};
  CH={diet:oldD||'',avoid:oldA.map(function(a){return map[a]||a}).filter(function(a){return name(AVOID,a)!==a}),opt:'',swaps:{},at:0};
}
CH.swaps=CH.swaps||{};
function startFromSettings(){
  var st=S.settings||{};
  if(!CH.diet)CH.diet=st.diet||'standard';
  if(!CH.at&&!CH.avoid.length&&st.avoid)CH.avoid=st.avoid.slice();
  if(!CH.opt)CH.opt='balanced';
}
startFromSettings();
/* log 'none' with a calorie target = hidden target: portions are built to it, the numbers never show */
function nonum(){return !S.settings||S.settings.kcal==null||S.settings.log==='none'}
function kcal(){return (S.settings&&S.settings.kcal)||NONUM_K}
function opt(){return (S.settings&&S.settings.lock)||CH.opt||'balanced'}
function logMode(){return (S.settings&&S.settings.log)||'photo'}
function cfg(){return {diet:CH.diet,avoid:CH.avoid,opt:opt(),kcal:kcal(),swaps:CH.swaps,hand:nonum()}}

/* ---------- saving ---------- */
var tok=ls('zenith_token'),saveT=null;
function saveChoices(){
  CH.at=Date.now();lset('zf_meal_choices',JSON.stringify(CH));
  clearTimeout(saveT);saveT=setTimeout(push,700);
}
function push(){
  if(!tok)return;
  fetch(API+'/meals/choices',{method:'POST',headers:{'Content-Type':'application/json','Authorization':'Bearer '+tok},body:JSON.stringify({choices:CH})}).catch(function(){});
}
function load(){
  if(!tok){S.loaded=true;render();return}
  fetch(API+'/meals/me',{headers:{'Authorization':'Bearer '+tok}}).then(function(r){return r.ok?r.json():null}).then(function(d){
    if(!d)return;
    S.settings=d.settings||null;S.loaded=true;
    lset('zf_meal_cache',JSON.stringify({settings:S.settings}));
    var sc=d.choices;
    if(sc&&(sc.at||0)>(CH.at||0)){CH=sc;CH.swaps=CH.swaps||{};CH.avoid=CH.avoid||[];lset('zf_meal_choices',JSON.stringify(CH))}
    else if(CH.at)push();
    startFromSettings();render();
  }).catch(function(){S.loaded=true;render()});
}

/* ---------- page ---------- */
var DAYS=null;
function avoidLine(){
  if(!CH.avoid.length)return 'Nothing taken out';
  return 'No '+CH.avoid.map(function(a){return name(AVOID,a).toLowerCase()}).join(', ');
}
function howName(){return name(DIETS,CH.diet)+((S.settings&&S.settings.lock)?'':' \u00b7 '+name(OPTS,opt()))}
function render(){
  var nn=nonum(),lg=logMode(),c=cfg();
  DAYS=EN.plan(c);
  var set=!!S.settings,hv=$('mhv');if(hv)hv.dataset.v=nn?'nocals':'cals';
  $('mgSub').textContent=nn
    ?'Real food, no counting. Pick a day, swap anything you don\u2019t fancy and keep your portions to the hand sizes. Job done.'
    :'Your calories, set by me. Pick a day, swap anything you don\u2019t fancy, then '+(lg==='track'?'pre log it the night before':'take a photo of it when you eat it')+'. Job done.';
  $('mgHero').innerHTML=
    '<div class="mg-hero-top"><small>'+(set?'Set by Mark':'Your guide')+'</small></div>'+
    (nn?'<div class="mg-big mg-big-w"><b>Real food.</b><span>hand sized portions,<br>no counting</span></div>'
       :'<div class="mg-big"><b>'+fmt(kcal())+'</b><span>calories<br>a day</span></div>')+
    (!set&&S.loaded?'<p class="mg-sorting">I\u2019m sorting your guide for you. Until it\u2019s set, here\u2019s the no numbers version.</p>':'')+
    '<div class="mg-howbox"><div><b>'+esc(howName())+'</b><span>'+esc(avoidLine())+'</span></div><button type="button" class="mg-chg" id="mgChg">Change how I eat</button></div>';
  $('mgChg').onclick=openChange;
  /* plain words if the option can't land properly with what they eat */
  var mix=[0,0,0],n=0;DAYS.forEach(function(d){if(d.mix){n++;for(var i=0;i<3;i++)mix[i]+=d.mix[i]}});
  var pc=EN.OPTS[opt()],off=null;
  if(n){for(var i=0;i<3;i++){var a=mix[i]/n;if(Math.abs(a-pc[i])>.06&&(!off||Math.abs(a-pc[i])>off.d))off={i:i,d:Math.abs(a-pc[i]),low:a<pc[i]}}}
  S.offText='';
  if(off&&!(S.settings&&S.settings.lock)){
    var w=['protein','carbs','fats'][off.i];
    S.offText='With how you eat, we can\u2019t quite get your '+w+' as '+(off.low?'high':'low')+' as '+name(OPTS,opt()).toLowerCase()+' wants. We\u2019ve got it as close as we can, and your '+(nn?'portions are':'calories are')+' still spot on.';
  }
  renderDays();shop();
  $('mgNote').innerHTML=nn
    ?'<b>Your hand is your guide.</b> Palm for protein, cupped hand for carbs like rice and pasta, fist for potatoes and veg, thumb for fats like cheese and peanut butter. '+(CH.avoid.length?' Got an allergy? Always check the label.':'')
    :'Meat and fish weights are raw unless it says cooked. Rice, pasta, oats, noodles and lentils are dry weights, oven chips are frozen. A scoop of protein powder is around 25g and 100 calories. Use cooking spray, and measure any oil. Numbers are close guides, your app will vary a little by brand.'+(CH.avoid.length?' Got an allergy? Always check the label.':'')+(CH.diet==='vegan'?' Check your bread, wraps and chocolate say vegan on the pack.':CH.diet==='vegetarian'?' Check your cheese and pesto say vegetarian.':'');
  document.title='Your meal guide | Zenith HQ';
}
/* Log it: only for people who track, so they can put a guide meal into Everfit without looking up every food */
function canLog(){return !nonum()&&logMode()==='track'}
function mealHTML(m,di,si){
  var nn=nonum(),slot=SLOTN[EN.SLOTS[si]];
  if(m.none)return '<div class="mg-m mg-none"><div class="mg-slot">'+slot+'</div><div class="mg-mb"><h4>Nothing left for your '+slot.toLowerCase()+'</h4><p>With what you\u2019ve taken out, none of the '+SLOTP[EN.SLOTS[si]]+' work for you. Use Create a Meal and I\u2019ll build one around what you do eat.</p><a class="mg-act mg-act-g" href="index.html?tool=meal">Create a Meal</a></div></div>';
  var R=RC[m.id];
  return '<div class="mg-m'+(m.state?' sw':'')+'" data-d="'+di+'" data-s="'+si+'">'+
    '<div class="mg-slot">'+slot+(m.fake?'<span class="mg-tag">Fakeaway</span>':'')+(m.state==='user'?'<span class="mg-swt">Your swap</span>':m.state==='auto'?'<span class="mg-swt">Swapped for you</span>':'')+'</div>'+
    '<div class="mg-mr"><h4>'+esc(m.title)+'</h4>'+(nn?'':'<b>'+m.k+'</b>')+'</div>'+
    '<div class="mg-mrow"><p>'+esc(EN.desc(m,nn))+'</p>'+(nn?'':'<em>'+m.p+'g protein</em>')+'</div>'+
    '<div class="mg-acts"><button type="button" class="mg-act" data-swap="'+di+'-'+si+'"><svg viewBox="0 0 24 24"><path d="M7 4 3 8l4 4M3 8h14M17 20l4-4-4-4M21 16H7"/></svg>Swap</button>'+
    (canLog()?'<button type="button" class="mg-act" data-log="'+di+'-'+si+'"><svg viewBox="0 0 24 24"><path d="M12 5v14M5 12h14"/></svg>Log it</button>':'')+
    (R?'<button type="button" class="mg-act mg-act-r" aria-expanded="false">How to make it <em>'+esc(R.t)+'</em><i></i></button>':'')+
    (m.state==='user'?'<button type="button" class="mg-act mg-act-b" data-back="'+di+'-'+si+'">Put it back</button>':'')+'</div>'+
    (R?'<div class="mg-rc" hidden><ol>'+R.s.map(function(x){return '<li>'+esc(x)+'</li>'}).join('')+'</ol>'+(R.tip?'<p class="mg-tip"><b>Tip</b>'+esc(R.tip)+'</p>':'')+'</div>':'')+
  '</div>';
}
function renderDays(){
  var nn=nonum();
  $('mgDays').innerHTML=DAYS.map(function(d,i){
    return '<section class="mg-day'+(i===S.day?' on':'')+'"><div class="mg-dh"><h3>Day '+(i+1)+'</h3>'+(nn?'':'<div class="mg-pills"><span class="g">'+fmt(d.k)+' cals</span><span>'+d.p+'g protein</span></div>')+'</div>'+
      d.meals.map(function(m,si){return mealHTML(m,i,si)}).join('')+'</section>';
  }).join('');
  [].forEach.call($('mgTabs').children,function(b,i){b.classList.toggle('on',i===S.day)});
}
$('mgTabs').addEventListener('click',function(e){var b=e.target.closest('button');if(!b)return;S.day=+b.getAttribute('data-i');renderDays()});
$('mgDays').addEventListener('click',function(e){
  var r=e.target.closest('.mg-act-r');
  if(r){var c=r.parentNode.nextElementSibling,o=r.getAttribute('aria-expanded')==='true';r.setAttribute('aria-expanded',o?'false':'true');c.hidden=o;return}
  var sw=e.target.closest('[data-swap]');if(sw){var p=sw.getAttribute('data-swap').split('-');openSwap(+p[0],+p[1]);return}
  var lo=e.target.closest('[data-log]');if(lo){var z=lo.getAttribute('data-log').split('-');openLog(+z[0],+z[1]);return}
  var bk=e.target.closest('[data-back]');if(bk){var q=bk.getAttribute('data-back').split('-');var key=q[0]+'-'+EN.SLOTS[+q[1]];if(CH.swaps[CH.diet])delete CH.swaps[CH.diet][key];saveChoices();render()}
});

/* ---------- sheets ---------- */
var lockY=0;
function lockScroll(on){
  var sh=document.getElementById('zr-shell');
  if(sh){sh.style.overflowY=on?'hidden':''}else{document.documentElement.style.overflow=on?'hidden':''}
}
function sheet(html,cls){
  var w=document.createElement('div');w.className='mg-ov '+(cls||'');w.innerHTML='<div class="mg-bg"></div><div class="mg-sh" role="dialog" aria-modal="true">'+html+'</div>';
  document.body.appendChild(w);lockScroll(true);
  requestAnimationFrame(function(){w.classList.add('on')});
  w.querySelector('.mg-bg').onclick=function(){close(w)};
  return w;
}
function close(w){w.classList.remove('on');lockScroll(false);setTimeout(function(){if(w.parentNode)w.parentNode.removeChild(w)},260)}
function optRow(o,cur,notag){
  var nn=nonum();
  return '<button type="button" class="mg-opt'+(cur?' cur':'')+'" data-id="'+o.id+'"><div><h4>'+esc(o.title)+(o.fake&&!notag?' <span class="mg-tag">Fakeaway</span>':'')+'</h4><p>'+esc(cur?'What you\u2019ve got now':shortDesc(o))+'</p></div>'+(nn?'':'<div class="mg-on"><b>'+o.k+'</b><span>'+o.p+'g protein</span></div>')+'</button>';
}
function shortDesc(o){
  var ws=o.ings.filter(function(g){var f=EN.F[g.fid];return (g.q>0||f.nq)&&f.k>0&&['salad','spinach','veg','sfveg','greenveg','herbs','tomatoes','peppers','vegsticks','oil'].indexOf(g.fid)<0}).map(function(g){var f=EN.F[g.fid];return (f.u&&g.q>1?f.pl:EN.fname(g.fid,nonum())).replace(/ \((dry|frozen weight)\)/,'').replace(/^(slice|slices) of /,'').replace(/^tbsp /,'').replace(/^tsp /,'')});
  var s=ws.slice(0,4).join(', ');return s.charAt(0).toUpperCase()+s.slice(1);
}
function openSwap(di,si){
  var c=cfg(),cur=DAYS[di].meals[si],slot=SLOTN[EN.SLOTS[si]];
  var list=EN.options(c,di,si),nn=nonum();
  var fake=EN.SLOTS[si]==='d'?list.filter(function(o){return o.fake}):[],rest=list.filter(function(o){return fake.indexOf(o)<0});
  var shown=rest.slice(0,Math.max(5-fake.length,3)),more=rest.slice(shown.length);
  var h='<div class="mg-grab"></div><h2>Swap your '+slot.toLowerCase()+'</h2><p class="mg-ss">Pick one and it drops straight in. The rest of your day moves to keep you '+(nn?'on track':'on '+fmt(kcal()))+'.</p>'+
    (cur&&!cur.none?optRow({id:cur.id,title:cur.title,k:cur.k,p:cur.p,fake:false,ings:cur.ings},true):'')+
    (fake.length?'<div class="mg-grp">Fakeaway night</div>'+fake.map(function(o){return optRow(o,false,true)}).join('')+'<div class="mg-grp">More dinners</div>':'')+
    shown.map(function(o){return optRow(o)}).join('')+
    (more.length?'<div class="mg-more" hidden>'+more.map(function(o){return optRow(o)}).join('')+'</div><button type="button" class="mg-ghostbtn" data-more>See all '+list.length+' '+SLOTP[EN.SLOTS[si]]+'</button>':'')+
    (!list.length?'<p class="mg-ss">Nothing else fits what you eat for this one. Try Create a Meal and I\u2019ll build one around what you do eat.</p>':'')+
    '<button type="button" class="mg-ghostbtn" data-keep>Keep what I\u2019ve got</button>';
  var w=sheet(h,'mg-swap');
  w.querySelector('.mg-sh').addEventListener('click',function(e){
    if(e.target.closest('[data-keep]'))return close(w);
    var m=e.target.closest('[data-more]');if(m){w.querySelector('.mg-more').hidden=false;m.remove();return}
    var b=e.target.closest('.mg-opt');if(!b||b.classList.contains('cur'))return;
    var id=b.getAttribute('data-id'),key=di+'-'+EN.SLOTS[si],def=D.DAYS[CH.diet][di][si];
    CH.swaps[CH.diet]=CH.swaps[CH.diet]||{};
    if(id===def)delete CH.swaps[CH.diet][key];else CH.swaps[CH.diet][key]=id;
    saveChoices();close(w);render();
  });
}
function copyText(txt,done){
  function fb(){var a=document.createElement('textarea');a.value=txt;a.style.position='fixed';a.style.opacity='0';document.body.appendChild(a);a.select();try{if(document.execCommand('copy'))done()}catch(e){}document.body.removeChild(a)}
  if(navigator.clipboard&&navigator.clipboard.writeText)navigator.clipboard.writeText(txt).then(done,fb);else fb();
}
function openLog(di,si){
  var m=DAYS[di].meals[si];if(!m||m.none)return;
  var N=[['Calories',m.k,''],['Protein',m.p,'g'],['Carbs',Math.round(m.c),'g'],['Fat',Math.round(m.f),'g']];
  var w=sheet('<div class="mg-grab"></div><h2>Log this meal</h2><p class="mg-ss">Tap anything to copy it. In Everfit tap <b>Add meal</b>, then <b>Manual Add</b>, and put these in.</p>'+
    '<div class="mg-log"><button type="button" class="nm" data-n="'+esc(m.title)+'"><small>Name</small><b>'+esc(m.title)+'</b><span>Tap to copy</span></button>'+N.map(function(n){return '<button type="button" data-n="'+n[1]+'"><small>'+n[0]+'</small><b>'+n[1]+'<i>'+n[2]+'</i></b><span>Tap to copy</span></button>'}).join('')+'</div>'+
    '<button type="button" class="mg-ghostbtn" data-keep>Done</button>','mg-swap');
  w.querySelector('.mg-sh').addEventListener('click',function(e){
    if(e.target.closest('[data-keep]'))return close(w);
    var b=e.target.closest('[data-n]');if(!b)return;
    copyText(b.getAttribute('data-n'),function(){var s=b.querySelector('span');s.textContent='Copied';b.classList.add('ok');setTimeout(function(){s.textContent='Tap to copy';b.classList.remove('ok')},1600)});
  });
}
function openChange(){
  var dr={diet:CH.diet,avoid:CH.avoid.slice(),opt:CH.opt||'balanced'},locked=!!(S.settings&&S.settings.lock),nn=nonum();
  var h='<div class="mg-chtop"><button type="button" class="mg-x" data-x aria-label="Close"><svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6 6 18"/></svg></button><div><small>'+(nn?'Your guide':'Your '+fmt(kcal())+' calories')+'</small><h2>Change how I eat</h2></div></div>'+
    '<div class="mg-card"><h3>What do you eat?</h3><p>Switch any time. Your guide changes straight away.</p><div class="mg-seg" data-g="diet">'+DIETS.map(function(d){return '<button type="button" data-v="'+d[0]+'">'+d[1]+'</button>'}).join('')+'</div></div>'+
    '<div class="mg-card"><h3>Foods I don\u2019t eat</h3><p>Tick anything and it comes out of your meals, your swaps and your shopping list.</p><div class="mg-chips" data-g="avoid">'+AVOID.map(function(a){return '<button type="button" data-v="'+a[0]+'">'+a[1]+'</button>'}).join('')+'</div><p class="mg-al">Got an allergy? Always check the label. Recipes change and brands differ.</p></div>'+
    (locked?'':'<div class="mg-card"><h3>How your '+(nn?'food is':'calories are')+' made up</h3><p>'+(nn?'Same portions on all 4. This just changes what\u2019s on the plate.':'Same calories on all 4. This just changes what\u2019s on the plate.')+'</p>'+OPTS.map(function(o){return '<button type="button" class="mg-op" data-v="'+o[0]+'"><b>'+o[1]+'</b><span>'+o[2]+'</span></button>'}).join('')+
      (S.offText?'<p class="mg-al">'+S.offText+'</p>':'')+'<p class="mg-fine">'+(nn?'Your portions are what drive fat loss. This just changes what\u2019s on your plate, so pick the one you\u2019ll stick to.':'Your calories are what drive fat loss. This just changes what they\u2019re made up of, so pick the one you\u2019ll stick to.')+'</p><p class="mg-tiny">Got diabetes, kidney problems or anything else you see a doctor for? Check with them before you change this.</p></div>')+
    '<button type="button" class="mg-glow" data-save><span>Save my changes</span><i><svg viewBox="0 0 24 24"><path d="M5 12h14M13 6l6 6-6 6"/></svg></i></button>';
  var w=sheet(h,'mg-full'),root=w.querySelector('.mg-sh');
  function paint(){
    [].forEach.call(root.querySelectorAll('[data-g="diet"] button'),function(b){b.classList.toggle('on',b.getAttribute('data-v')===dr.diet)});
    [].forEach.call(root.querySelectorAll('[data-g="avoid"] button'),function(b){b.setAttribute('aria-pressed',dr.avoid.indexOf(b.getAttribute('data-v'))>=0)});
    [].forEach.call(root.querySelectorAll('.mg-op'),function(b){b.classList.toggle('on',b.getAttribute('data-v')===dr.opt)});
  }
  paint();
  root.addEventListener('click',function(e){
    if(e.target.closest('[data-x]'))return close(w);
    var b=e.target.closest('[data-g="diet"] button');if(b){dr.diet=b.getAttribute('data-v');return paint()}
    var a=e.target.closest('[data-g="avoid"] button');if(a){var v=a.getAttribute('data-v'),i=dr.avoid.indexOf(v);if(i>=0)dr.avoid.splice(i,1);else dr.avoid.push(v);return paint()}
    var o=e.target.closest('.mg-op');if(o){dr.opt=o.getAttribute('data-v');return paint()}
    if(e.target.closest('[data-save]')){CH.diet=dr.diet;CH.avoid=dr.avoid;CH.opt=dr.opt;saveChoices();close(w);render()}
  });
}

/* ---------- shopping list ---------- */
var SG=[['p','Meat, fish and veggie protein'],['d','Dairy, eggs and chilled'],['f','Fruit and veg'],['c','Bread and cupboard']];
var SL={oil:['Olive oil','tsp'],soy:['Soy sauce','tbsp'],tamari:['Tamari','tbsp'],aminos:['Coconut aminos','tbsp'],bread:['Wholemeal bread','slices'],gfbread:['Gluten free bread','slices'],efbread:['Gluten and egg free bread','slices'],ham:['Sliced ham','slices'],turkslice:['Sliced turkey','slices'],berries:['Berries, fresh or frozen'],herbs:['Lemon and mixed herbs']};
function shopItems(){
  var map={},order=[];
  DAYS.forEach(function(d){d.meals.forEach(function(m){if(m.none)return;m.ings.forEach(function(g){
    var f=EN.F[g.fid];if(!f.nq&&!(g.q>0))return;
    if(!map[g.fid]){map[g.fid]={fid:g.fid,q:0};order.push(g.fid)}map[g.fid].q+=f.nq?0:g.q;
  })})});
  return SG.map(function(s){return {t:s[1],it:order.filter(function(id){return EN.F[id].s===s[0]}).map(function(id){return map[id]})}}).filter(function(g){return g.it.length});
}
function label(it){var f=EN.F[it.fid],L=SL[it.fid];if(L)return L[0];var n=f.u?(f.pl||f.n):EN.fname(it.fid,nonum());n=n.replace(/ \((dry|frozen weight)\)/,'');return n.charAt(0).toUpperCase()+n.slice(1)}
function amt(it){
  var f=EN.F[it.fid],L=SL[it.fid];if(f.nq||!it.q)return '';
  if(f.u)return L&&L[1]?it.q+' '+L[1]:'x'+it.q;
  if(nonum())return '';
  var q=Math.round(it.q/5)*5,u=f.ml?'ml':'g';return q>=1000?(Math.round(q/100)/10)+(f.ml?'l':'kg'):q+u;
}
var tick=jget('zf_shop_ticks2')||{};
function skey(){return CH.diet}
function shop(){
  var G=shopItems(),t=tick[skey()]||{},n=0;
  $('mgShopList').innerHTML=G.map(function(g){return '<div class="mg-sg"><h5>'+esc(g.t)+'</h5>'+g.it.map(function(it){n++;return '<button type="button" class="mg-si" data-k="'+esc(it.fid)+'" aria-pressed="'+(!!t[it.fid])+'"><i></i><span>'+esc(label(it))+'</span><em>'+esc(amt(it))+'</em></button>'}).join('')+'</div>'}).join('');
  $('mgShopSub').textContent=n+' things for your 3 days';
}
$('mgShopList').addEventListener('click',function(e){var b=e.target.closest('.mg-si');if(!b)return;var k=b.getAttribute('data-k'),s=skey(),on=b.getAttribute('aria-pressed')!=='true';tick[s]=tick[s]||{};if(on)tick[s][k]=1;else delete tick[s][k];b.setAttribute('aria-pressed',on);lset('zf_shop_ticks2',JSON.stringify(tick))});
$('mgShopClear').addEventListener('click',function(){delete tick[skey()];lset('zf_shop_ticks2',JSON.stringify(tick));shop()});
function shopText(){return 'My shopping list\n'+shopItems().map(function(g){return '\n'+g.t+'\n'+g.it.map(function(it){var a=amt(it);return '\u2022 '+label(it)+(a?' ('+a+')':'')}).join('\n')}).join('\n')}
$('mgShopCopy').addEventListener('click',function(){
  var txt=shopText(),b=this,done=function(){b.textContent='Copied';setTimeout(function(){b.textContent='Copy list'},1800)};
  function fb(){var a=document.createElement('textarea');a.value=txt;a.style.position='fixed';a.style.opacity='0';document.body.appendChild(a);a.select();try{document.execCommand('copy');done()}catch(e){}document.body.removeChild(a)}
  if(navigator.clipboard&&navigator.clipboard.writeText)navigator.clipboard.writeText(txt).then(done,fb);else fb();
});

/* ---------- Save my guide (PDF of exactly what's on screen) ---------- */
var pdfLib=null;
function loadPdf(cb){
  if(window.jspdf)return cb();
  if(pdfLib){pdfLib.push(cb);return}pdfLib=[cb];
  var s=document.createElement('script');s.src='jspdf.umd.min.js?v=1';s.onload=function(){var q=pdfLib;pdfLib=null;q.forEach(function(f){f()})};s.onerror=function(){pdfLib=null;msg('That didn\u2019t work. Check your signal and give it another go.')};document.head.appendChild(s);
}
function msg(t){$('mgSaveMsg').textContent=t}
function A(s){return String(s).replace(/[\u2018\u2019]/g,"'").replace(/[\u201C\u201D]/g,'"').replace(/\u2013|\u2014/g,',').replace(/[^\x00-\xFF]/g,'')}
function buildPdf(){
  var J=window.jspdf.jsPDF,doc=new J({unit:'mm',format:'a4'}),W=210,H=297,M=16,y=0,nn=nonum(),pg=1;
  var first=(ls('zenith_name')||'').trim().split(' ')[0];
  var GS=doc.GState?function(o){try{doc.setGState(new doc.GState({opacity:o}))}catch(e){}}:function(){};
  function bg(){
    doc.setFillColor(12,15,17);doc.rect(0,0,W,H,'F');
    doc.setFillColor(63,212,148);[[70,.05],[52,.06],[36,.07],[22,.08]].forEach(function(c){GS(c[1]);doc.circle(W+6,-10,c[0],'F')});GS(1);
  }
  function foot(){doc.setFont('helvetica','normal');doc.setFontSize(8);doc.setTextColor(120,128,125);doc.text('Zenith Fit  \u00b7  Structure beats motivation. Every single time.',M,H-9);doc.text(String(pg),W-M,H-9,{align:'right'})}
  function page(){foot();doc.addPage();pg++;bg();y=18}
  function need(h){if(y+h>H-16)page()}
  bg();
  doc.setTextColor(63,212,148);doc.setFont('helvetica','bold');doc.setFontSize(8.5);doc.text('ZENITH FIT  \u00b7  YOUR MEAL GUIDE',M,18);
  doc.setTextColor(255,255,255);doc.setFontSize(28);doc.text(nn?'Real food. No counting.':fmt(kcal())+' calories a day',M,33);
  doc.setFont('helvetica','normal');doc.setFontSize(10.5);doc.setTextColor(191,200,196);
  doc.text(A((first?'For '+first+'  \u00b7  ':'')+howName()+'  \u00b7  '+avoidLine()),M,42);
  if(nn){doc.setFontSize(9.5);doc.setTextColor(159,220,191);doc.text(doc.splitTextToSize('Your hand is your guide. Palm for protein, cupped hand for carbs, fist for potatoes and veg, thumb for fats.',W-2*M),M,49)}
  y=nn?62:54;
  DAYS.forEach(function(d,di){
    need(30);
    doc.setFillColor(21,25,28);doc.roundedRect(M,y,W-2*M,11,3,3,'F');
    doc.setTextColor(255,255,255);doc.setFont('helvetica','bold');doc.setFontSize(12);doc.text('Day '+(di+1),M+5,y+7.4);
    if(!nn){doc.setFontSize(9);doc.setTextColor(63,212,148);doc.text(fmt(d.k)+' cals  \u00b7  '+d.p+'g protein',W-M-5,y+7.2,{align:'right'})}
    y+=17;
    d.meals.forEach(function(m,si){
      var slot=SLOTN[EN.SLOTS[si]].toUpperCase();
      if(m.none){need(12);doc.setFont('helvetica','bold');doc.setFontSize(7.5);doc.setTextColor(63,212,148);doc.text(slot,M+2,y);doc.setFont('helvetica','normal');doc.setFontSize(9.5);doc.setTextColor(191,200,196);doc.text('Nothing left for this one with what you\'ve taken out. Use Create a Meal in HQ.',M+2,y+5);y+=12;return}
      var lines=doc.setFont('helvetica','normal').setFontSize(9.5).splitTextToSize(A(EN.desc(m,nn)),W-2*M-(nn?4:34));
      need(11+lines.length*4.3);
      doc.setFont('helvetica','bold');doc.setFontSize(7.5);doc.setTextColor(63,212,148);doc.text(slot+(m.fake?'  \u00b7  FAKEAWAY':''),M+2,y);
      doc.setFontSize(11.5);doc.setTextColor(255,255,255);doc.text(A(m.title),M+2,y+5.4);
      if(!nn){doc.text(String(m.k),W-M-2,y+5.4,{align:'right'});doc.setFont('helvetica','bold');doc.setFontSize(8.5);doc.setTextColor(63,212,148);doc.text(m.p+'g protein',W-M-2,y+10,{align:'right'})}
      doc.setFont('helvetica','normal');doc.setFontSize(9.5);doc.setTextColor(191,200,196);doc.text(lines,M+2,y+10);
      y+=10+lines.length*4.3+3;
      doc.setDrawColor(42,48,52);doc.line(M+2,y-2,W-M-2,y-2);y+=2.5;
    });
    y+=5;
  });
  page();
  doc.setTextColor(255,255,255);doc.setFont('helvetica','bold');doc.setFontSize(20);doc.text('Your shopping list',M,y);
  doc.setFont('helvetica','normal');doc.setFontSize(9.5);doc.setTextColor(159,168,164);doc.text('Everything for your 3 days, with your swaps.',M,y+6);y+=16;
  var col=0,yy=[y,y],cw=(W-2*M-10)/2;
  shopItems().forEach(function(g){
    var hgt=7+g.it.length*5.4;if(yy[col]+hgt>H-16&&yy[1-col]+hgt<=H-16)col=1-col;
    var x=M+col*(cw+10),yc=yy[col];
    doc.setFont('helvetica','bold');doc.setFontSize(8);doc.setTextColor(63,212,148);doc.text(g.t.toUpperCase(),x,yc);yc+=6;
    g.it.forEach(function(it){doc.setDrawColor(90,99,95);doc.roundedRect(x,yc-3,3.2,3.2,.8,.8,'S');doc.setFont('helvetica','normal');doc.setFontSize(9.5);doc.setTextColor(230,234,232);doc.text(A(label(it)),x+5.5,yc);var a=amt(it);if(a){doc.setTextColor(159,168,164);doc.text(a,x+cw,yc,{align:'right'})}yc+=5.4});
    yy[col]=yc+6;col=yy[0]<=yy[1]?0:1;
  });
  var seen={},recs=[];DAYS.forEach(function(d){d.meals.forEach(function(m){if(!m.none&&RC[m.id]&&!seen[m.id]){seen[m.id]=1;recs.push(m)}})});
  if(recs.length){
    page();
    doc.setTextColor(255,255,255);doc.setFont('helvetica','bold');doc.setFontSize(20);doc.text('How to make it',M,y);y+=11;
    recs.forEach(function(m){
      var R=RC[m.id],body=[];doc.setFont('helvetica','normal').setFontSize(9.5);
      R.s.forEach(function(st,i){body.push(doc.splitTextToSize(A((i+1)+'.  '+st),W-2*M-4))});
      var tip=R.tip?doc.splitTextToSize(A('Tip: '+R.tip),W-2*M-4):[];
      need(22);
      doc.setFont('helvetica','bold');doc.setFontSize(11.5);doc.setTextColor(255,255,255);doc.text(A(m.title),M,y);
      doc.setFontSize(8.5);doc.setTextColor(63,212,148);doc.text(A(R.t),W-M,y,{align:'right'});y+=6;
      doc.setFont('helvetica','normal');doc.setFontSize(9.5);
      body.forEach(function(l2){need(l2.length*4.4+1);doc.setTextColor(214,220,217);doc.text(l2,M+2,y);y+=l2.length*4.4+1});
      if(tip.length){need(tip.length*4.4+2);doc.setTextColor(63,212,148);doc.text(tip,M+2,y+1);y+=tip.length*4.4+1}
      y+=7;
    });
  }
  if(CH.avoid.length){need(10);doc.setFont('helvetica','normal');doc.setFontSize(9);doc.setTextColor(255,214,140);doc.text('Got an allergy? Always check the label. Recipes change and brands differ.',M,y+2)}
  foot();
  return doc;
}
function savePdf(){
  msg('');
  loadPdf(function(){
    var doc;try{doc=buildPdf()}catch(e){msg('That didn\u2019t work. Give it another go.');return}
    var blob=doc.output('blob'),fname='Zenith Fit meal guide.pdf';
    var file=null;try{file=new File([blob],fname,{type:'application/pdf'})}catch(e){}
    if(file&&navigator.canShare&&navigator.canShare({files:[file]})&&/iP(hone|ad|od)|Android/i.test(navigator.userAgent)){
      navigator.share({files:[file],title:'My Zenith Fit meal guide'}).catch(function(){});return;
    }
    var url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download=fname;document.body.appendChild(a);a.click();a.remove();
    setTimeout(function(){URL.revokeObjectURL(url)},60000);
    msg('Saved. Check your downloads.');
  });
}
$('mgSave').addEventListener('click',savePdf);
window.ZF_MEALPAGE={build:function(){return buildPdf()},state:function(){return {S:S,CH:CH,DAYS:DAYS}}};

render();load();
/* get the PDF maker ready in the background so Save works first tap on iPhone */
setTimeout(function(){loadPdf(function(){})},2500);
})();
