/* Zenith HQ meal engine (29 Dec 2026). No page code in here, so it can be tested on its own.
   Takes the meal bank, the client's calories, diet, foods they don't eat, option and swaps,
   and builds 3 days that each land within 25 calories of their number with sensible portions. */
(function(root){
var D=root.ZF_MEALS,F=D.F;
var OPTS={balanced:[.30,.40,.30],protein:[.40,.35,.25],carbs:[.25,.50,.25],fats:[.30,.30,.40]};
var LVL={standard:2,vegetarian:1,vegan:0},BANK={standard:'S',vegetarian:'V',vegan:'G'};
var SLOTS=['b','l','d','s','x'];
var MEAL={};D.M.forEach(function(m){MEAL[m[0]]={id:m[0],slot:m[1],title:m[2],banks:m[3],fake:m[4].indexOf('f')>=0,noauto:m[4].indexOf('n')>=0,ings:m[5]}});
function hasAny(t,av){for(var i=0;i<t.length;i++)if(av.indexOf(t[i])>=0)return true;return false}
function pick(fid,av,depth){
  var f=F[fid];if(!f)return null;
  if(!hasAny(f.t||[],av))return fid;
  if(depth>2||!f.alt)return null;
  var bad=(f.t||[]).filter(function(t){return av.indexOf(t)>=0});
  for(var i=0;i<bad.length;i++){var c=f.alt[bad[i]]||[];for(var j=0;j<c.length;j++){var r=pick(c[j],av,depth+1);if(r)return r}}
  return null;
}
function snap(q,st){return Math.round(q/st)*st}
/* One meal with the foods they don't eat swapped out. null if it can't be made. */
function resolve(id,av){
  var m=MEAL[id];if(!m)return null;av=av||[];
  var out=[],lvl=0;
  for(var i=0;i<m.ings.length;i++){
    var g=m.ings[i],fid=g[0],base=g[1],mode=g[2]||'x',noalt=mode.indexOf('!')>=0;mode=mode.replace('!','');
    var f=F[fid],use=fid;
    if(hasAny(f.t||[],av)){
      use=noalt?null:pick(fid,av,0);
      if(!use){if(mode==='o')continue;return null}
    }
    var nf=F[use],st=nf.u?1:(nf.st||5),mn,mx,q=base;
    if(use!==fid&&!nf.u&&!f.u&&nf.k>0)q=snap(base*f.k/nf.k,st);
    if(mode==='u'){mn=g[3]!=null?g[3]:1;mx=g[4]!=null?g[4]:q}
    else if(mode==='o'){mn=0;mx=g[4]!=null?g[4]:Math.max(q*3,st*4);if(use!==fid&&!nf.u&&!f.u&&nf.k>0)mx=snap(mx*f.k/nf.k,st)}
    else if(mode==='f'){
      if(g[3]!=null){mn=g[3];mx=g[4];if(use!==fid&&!nf.u&&!f.u&&nf.k>0){mn=snap(mn*f.k/nf.k,st);mx=snap(mx*f.k/nf.k,st)}}
      else if(nf.mn!=null){mn=nf.mn;mx=nf.mx}
      else{mn=Math.max(st,snap(q*.5,st));mx=snap(q*2.5,st)}
      if(nf.u){mn=Math.max(1,Math.round(mn));mx=Math.max(mn,Math.round(mx))}
    }else{mn=mx=q}
    lvl=Math.max(lvl,nf.l||0);
    out.push({fid:use,orig:fid,q:q,mode:mode,mn:mn,mx:Math.max(mn,mx),st:st});
  }
  return {id:id,slot:m.slot,title:m.title,fake:m.fake,lvl:lvl,ings:out};
}
function per(fid){var f=F[fid],d=f.u?1:100;return [f.k/d,f.p/d,f.c/d,f.f/d]}
function mealTot(m){var t=[0,0,0,0];m.ings.forEach(function(g){var r=per(g.fid);for(var i=0;i<4;i++)t[i]+=r[i]*g.q});return t}
/* Builds one day. ms = 5 resolved meals (or null). */
function solveDay(ms,T,opt){
  var pc=OPTS[opt]||OPTS.balanced,tg=[T,T*pc[0]/4,T*pc[1]/4,T*pc[2]/9];
  var live=ms.filter(Boolean);
  var miss=0;ms.forEach(function(m,i){if(!m)miss+=[.25,.29,.34,.07,.05][i]});
  if(miss){T=T*(1-miss);tg=[T,T*pc[0]/4,T*pc[1]/4,T*pc[2]/9]}
  live=live.map(function(m){return {id:m.id,slot:m.slot,title:m.title,fake:m.fake,lvl:m.lvl,ings:m.ings.map(function(g){return Object.assign({},g)})}});
  /* first guess: snack and bonus as they are, the 3 main meals share the rest */
  var fixedK=0,mainK=0;live.forEach(function(m){var k=mealTot(m)[0];if(m.slot==='s'||m.slot==='x')fixedK+=k;else mainK+=k});
  var share={b:.28,l:.32,d:.40},mainT=T-fixedK,sumSh=0;live.forEach(function(m){if(share[m.slot])sumSh+=share[m.slot]});
  live.forEach(function(m){
    var k=mealTot(m)[0];
    m.tgt=share[m.slot]?mainT*share[m.slot]/sumSh:k;
    var flexK=0;m.ings.forEach(function(g){if(g.mode==='f'&&!F[g.fid].u)flexK+=per(g.fid)[0]*g.q});
    if(share[m.slot]&&flexK>0){
      var r=Math.max(.3,(m.tgt-(k-flexK))/flexK);
      m.ings.forEach(function(g){if(g.mode==='f'&&!F[g.fid].u)g.q=Math.min(g.mx,Math.max(g.mn,snap(g.q*r,g.st)))});
    }
    m.ings.forEach(function(g){g.q0=g.q});
  });
  var V=[];live.forEach(function(m,mi){m.ings.forEach(function(g){if(g.mode!=='x'&&g.mx>g.mn){var fo=F[g.fid];V.push({m:mi,g:g,r:per(g.fid),om:fo.u?1:g.hand?g.st:(fo.om||g.st*2)})}})});
  var mt=live.map(mealTot),tot=[0,0,0,0];mt.forEach(function(t){for(var i=0;i<4;i++)tot[i]+=t[i]});
  var WK=.4;
  function E(tot,mt){
    var e=WK*Math.pow(tot[0]-tg[0],2)+Math.pow(4*(tot[1]-tg[1]),2)+Math.pow(4*(tot[2]-tg[2]),2)+Math.pow(9*(tot[3]-tg[3]),2);
    for(var i=0;i<live.length;i++)if(share[live[i].slot])e+=.5*Math.pow(mt[i][0]-live[i].tgt,2);
    for(var j=0;j<V.length;j++){var g=V[j].g,s=Math.max(g.q0,g.st*(F[g.fid].u?1:4));e+=600*Math.pow((g.q-g.q0)/s,2)}
    return e;
  }
  function tryMove(v,d){
    var g=v.g,nq=g.q+d*g.st;
    if(g.mode==='o'){var om=v.om;if(g.q===0&&d>0)nq=Math.max(om,d*g.st);else if(nq>0&&nq<om)nq=d<0?0:om}
    if(nq<g.mn-1e-9||nq>g.mx+1e-9)return null;
    var dq=nq-g.q,nt=tot.slice(),nm=mt[v.m].slice();for(var i=0;i<4;i++){nt[i]+=v.r[i]*dq;nm[i]+=v.r[i]*dq}
    var old=g.q;g.q=nq;var save=mt[v.m];mt[v.m]=nm;var e=E(nt,mt);mt[v.m]=save;g.q=old;
    return {e:e,nq:nq,nt:nt,nm:nm};
  }
  function apply(v,r){v.g.q=r.nq;tot=r.nt;mt[v.m]=r.nm}
  var cur=E(tot,mt);
  for(var it=0;it<400;it++){
    var best=null,bv=null;
    for(var j=0;j<V.length;j++)for(var d=-2;d<=2;d++){if(!d)continue;var r=tryMove(V[j],d);if(r&&r.e<cur-1e-6&&(!best||r.e<best.e)){best=r;bv=V[j]}}
    if(!best)break;apply(bv,best);cur=best.e;
  }
  WK=3;cur=E(tot,mt);
  for(var it2=0;it2<200;it2++){
    var bb=null,bvv=null;
    for(var j3=0;j3<V.length;j3++)for(var d3=-1;d3<=1;d3+=2){var r3=tryMove(V[j3],d3);if(r3&&r3.e<cur-1e-6&&(!bb||r3.e<bb.e)){bb=r3;bvv=V[j3]}}
    if(!bb)break;apply(bvv,bb);cur=bb.e;
  }
  /* make sure the calories land: nudge whatever costs least until it's within 12 */
  for(var k=0;k<60&&Math.abs(tot[0]-tg[0])>12;k++){
    var b2=null,v2=null,gap=Math.abs(tot[0]-tg[0]);
    for(var j2=0;j2<V.length;j2++)for(var d2=-1;d2<=1;d2+=2){var r2=tryMove(V[j2],d2);if(!r2)continue;var ng=Math.abs(r2.nt[0]-tg[0]);if(ng<gap&&(!b2||r2.e<b2.e)){b2=r2;v2=V[j2]}}
    if(!b2)break;apply(v2,b2);cur=b2.e;
  }
  var outM=ms.map(function(m){return m?null:{none:true}});var li=0;
  for(var s=0;s<ms.length;s++)if(ms[s]){var m=live[li],t=mt[li];li++;outM[s]={id:m.id,slot:m.slot,title:m.title,fake:m.fake,ings:m.ings,k:Math.round(t[0]),p:Math.round(t[1]),c:t[2],f:t[3]}}
  var K=0,P=0;outM.forEach(function(m){if(m&&!m.none){K+=m.k;P+=m.p}});
  var off=[];if(tot[0]>0){var a=[tot[1]*4/tot[0],tot[2]*4/tot[0],tot[3]*9/tot[0]];['protein','carbs','fats'].forEach(function(n,i){if(Math.abs(a[i]-pc[i])>.04)off.push({n:n,low:a[i]<pc[i]})})}
  return {meals:outM,k:K,p:P,target:Math.round(T),gap:!!miss,off:off,mix:tot[0]>0?[tot[1]*4/tot[0],tot[2]*4/tot[0],tot[3]*9/tot[0]]:null};
}
function okFor(id,diet,av){
  var r=resolve(id,av);if(!r||r.lvl>LVL[diet])return null;
  /* vegan: also swap anything that often hides egg or milk (gluten free bread, dark chocolate) */
  return diet==='vegan'?resolve(id,(av||[]).concat(['eggs','dairy'])):r;
}
/* No numbers clients: portions move in half hands, so the hands they see are what actually gets added up. */
function handy(r){
  if(r)r.ings.forEach(function(g){
    var f=F[g.fid];if(!f.h||f.u||f.nq||!(f.k>0)||(g.mode==='x'&&!(g.q>0)))return;
    var st=f.h[2]?f.h[1]:f.h[1]/2,q0=g.q;
    g.st=st;g.hand=1;
    g.q=q0>0?Math.max(st,snap(q0,st)):0;
    if(g.mode==='x'){g.mn=g.mx=g.q;return}
    g.mn=g.mn>0?Math.max(st,Math.ceil(g.mn/st-.35)*st):0;
    g.mx=Math.max(g.mn,st,Math.floor(g.mx/st+.35)*st);
    g.q=Math.min(g.mx,Math.max(g.mn,g.q));
  });
  return r;
}
function mk(id,c,diet,av){var r=okFor(id,diet,av);return c.hand?handy(r):r}
function tol(c){return c.hand?60:25}
function pools(diet,av,slot){
  var prim=[],ext=[];
  D.M.forEach(function(m){if(m[1]!==slot)return;var r=okFor(m[0],diet,av);if(!r)return;(m[3].indexOf(BANK[diet])>=0?prim:ext).push(m[0])});
  return {prim:prim,ext:ext};
}
function baseK(id){return mealTot(resolve(id,[]))[0]}
/* The 3 days, with their swaps and anything swapped out for them. */
function plan(c){
  var diet=c.diet in LVL?c.diet:'standard',av=c.avoid||[],sw=(c.swaps&&c.swaps[diet])||{},days=[];
  var used={};
  var picks=D.DAYS[diet].map(function(day,di){
    return day.map(function(def,si){
      var slot=SLOTS[si],key=di+'-'+slot,u=sw[key];
      if(u&&okFor(u,diet,av)&&MEAL[u].slot===slot)return {id:u,state:'user'};
      if(okFor(def,diet,av))return {id:def,state:''};
      return {id:null,state:'auto',def:def};
    });
  });
  picks.forEach(function(day){day.forEach(function(p,si){if(p.id)(used[SLOTS[si]]=used[SLOTS[si]]||{})[p.id]=1})});
  picks.forEach(function(day,di){day.forEach(function(p,si){
    if(p.id)return;var slot=SLOTS[si],P=pools(diet,av,slot),cand=P.prim.length?P.prim:P.ext;
    if(!cand.length){p.state='none';return}
    var bk=baseK(p.def),u2=used[slot]||{};
    var fresh=cand.filter(function(x){return !u2[x]});if(!fresh.length)fresh=cand;
    fresh.sort(function(a,b){return Math.abs(baseK(a)-bk)-Math.abs(baseK(b)-bk)});
    p.id=fresh[0];(used[slot]=used[slot]||{})[p.id]=1;
  })});
  picks.forEach(function(day){
    var ms=day.map(function(p){return p.id?mk(p.id,c,diet,av):null});
    var r=solveDay(ms,c.kcal,c.opt);
    /* if a day can't land within 25, change one meal they haven't picked themselves */
    if(!r.gap&&Math.abs(r.k-r.target)>tol(c)){
      var best=null;
      day.forEach(function(p,si){
        if(p.state==='user')return;
        pools(diet,av,SLOTS[si]).prim.forEach(function(id){
          if((used[SLOTS[si]]||{})[id])return;
          var t=ms.slice();t[si]=mk(id,c,diet,av);var q=solveDay(t,c.kcal,c.opt),g=Math.abs(q.k-q.target);
          if(!best||g<best.g)best={g:g,si:si,id:id,r:q};
        });
      });
      if(best&&best.g<Math.abs(r.k-r.target)){var bp=day[best.si];if(bp.state!=='auto'){bp.state='auto';bp.def=bp.id}bp.id=best.id;(used[SLOTS[best.si]]=used[SLOTS[best.si]]||{})[best.id]=1;r=best.r}
    }
    r.meals.forEach(function(m,i){m.state=day[i].state;m.slot=m.slot||SLOTS[i];if(day[i].def)m.def=day[i].def});
    days.push(r);
  });
  return days;
}
/* Swap options for one meal: every other meal that fits, each shown as it would sit in that day. */
function options(c,di,si){
  var diet=c.diet in LVL?c.diet:'standard',av=c.avoid||[],slot=SLOTS[si];
  var days=plan(c),day=days[di],curId=day.meals[si].id;
  var P=pools(diet,av,slot),list=P.prim.slice();if(list.length<6)list=list.concat(P.ext);
  var ms=day.meals.map(function(m){return m&&!m.none?mk(m.id,c,diet,av):null});
  var out=[];
  list.forEach(function(id){
    if(id===curId)return;var trial=ms.slice();trial[si]=mk(id,c,diet,av);
    var r=solveDay(trial,c.kcal,c.opt),m=r.meals[si],mx=r.mix,pc=OPTS[c.opt]||OPTS.balanced,fit=0;
    if(!r.gap&&Math.abs(r.k-r.target)>tol(c))return;
    if(mx)for(var i=0;i<3;i++)fit+=Math.abs(mx[i]-pc[i]);
    out.push({id:id,title:m.title,fake:m.fake,k:m.k,p:m.p,day:r.k,fit:fit+Math.abs(r.k-r.target)/1000,extra:P.prim.indexOf(id)<0,ings:m.ings});
  });
  out.sort(function(a,b){return (a.extra-b.extra)||(a.fit-b.fit)});
  return out;
}
/* Words for one ingredient. nonum = hand portions, no grams. */
var PL={glass:'glasses','small glass':'small glasses'};
function plural(h){return PL[h]||h+'s'}
function fmt(g,nonum){
  var f=F[g.fid];if(!f.nq&&!f.u&&!(g.q>0))return '';if(f.u&&!(g.q>0))return '';
  if(f.nq)return f.n;
  if(f.u)return g.q===1?'1 '+f.n:g.q+' '+(f.pl||f.n);
  if(!nonum)return Math.round(g.q)+(f.ml?'ml ':'g ')+f.n;
  var nm=f.hn||f.nn||f.n.replace(/ \((dry|frozen weight)\)/,'');
  if(!f.h)return nm;
  var a=g.q/f.h[1],h=f.h[0];
  if(f.h[2]){a=Math.max(1,Math.round(a));return a+' '+(a===1?h:plural(h))+' of '+nm}
  a=Math.max(.5,Math.round(a*2)/2);
  var w=a===.5?'half a '+h:a===1?'1 '+h:(Math.floor(a)+(a%1?' and a half ':' ')+plural(h));
  return w+' of '+nm;
}
function desc(m,nonum){return m.ings.map(function(g){return fmt(g,nonum)}).filter(Boolean).join(', ')}
function fname(fid,nonum){var f=F[fid];return (nonum&&f.nn)||f.n}
root.ZF_MEALENGINE={fname:fname,OPTS:OPTS,SLOTS:SLOTS,MEAL:MEAL,resolve:resolve,okFor:okFor,pools:pools,solveDay:solveDay,plan:plan,options:options,fmt:fmt,desc:desc,F:F};
})(typeof window!=='undefined'?window:globalThis);
