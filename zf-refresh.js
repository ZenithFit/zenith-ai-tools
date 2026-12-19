/* Zenith HQ refresh: tap an icon and it spins, like the Marchon badges */
(function(){
  if(/Android/i.test(navigator.userAgent))document.documentElement.classList.add('zr-android');
  var SEL='.ic,.pdf .pi,.ms-link-ic,.fx-me .av,.bottom a';
  function spin(el){el.classList.remove('zr-spin');void el.offsetWidth;el.classList.add('zr-spin');}
  document.addEventListener('animationend',function(e){if(e.animationName==='zrSpin')e.target.classList.remove('zr-spin');},true);
  document.addEventListener('pointerdown',function(e){
    var t=e.target.closest&&e.target.closest(SEL);if(!t)return;
    spin(t.matches('.bottom a')?(t.querySelector('svg')||t):t);
  },{passive:true});
  // Sliding pill: tap a tab and the highlight slides across to it, like Instagram
  var bar=document.querySelector('nav.bottom');
  if(bar){
    var tabs=[].slice.call(bar.querySelectorAll('a'));
    var pill=document.createElement('span');pill.className='zr-pill';bar.insertBefore(pill,bar.firstChild);
    bar.classList.add('zr-has-pill');
    var calm=window.matchMedia('(prefers-reduced-motion:reduce)').matches;
    function place(i,anim){var a=tabs[i];if(!a||!a.offsetWidth)return;pill.style.transition=anim&&!calm?'':'none';pill.style.width=a.offsetWidth+'px';pill.style.transform='translate3d('+a.offsetLeft+'px,0,0)';pill.style.opacity='1';}
    var cur=tabs.findIndex(function(a){return a.classList.contains('on');});
    var from=-1;try{from=parseInt(sessionStorage.getItem('zr_tab_from'),10);sessionStorage.removeItem('zr_tab_from');}catch(e){}
    function start(){
      if(cur<0){pill.style.opacity='0';return;}
      if(from>=0&&from!==cur&&tabs[from]){place(from,false);void pill.offsetWidth;requestAnimationFrame(function(){requestAnimationFrame(function(){place(cur,true);});});}
      else place(cur,false);
    }
    if(document.readyState==='complete')start();else window.addEventListener('load',start);
    if(document.fonts&&document.fonts.ready)document.fonts.ready.then(function(){place(cur,false);});
    window.addEventListener('resize',function(){place(cur,false);});
    document.addEventListener('click',function(e){
      var a=e.target.closest&&e.target.closest('.bottom a');
      if(!a||e.metaKey||e.ctrlKey)return;
      var i=tabs.indexOf(a);if(i===cur){e.preventDefault();return;}
      e.preventDefault();
      try{sessionStorage.setItem('zr_tab_from',String(cur));}catch(x){}
      tabs.forEach(function(t){t.classList.remove('on');});a.classList.add('on');
      place(i,true);cur=i;
      var h=a.href;setTimeout(function(){location.href=h;},calm?0:360);
    });
  }
})();

/* iPhone: keep the bottom tab bar pinned.
   iOS Safari and home screen web apps can let a fixed bar drift and scroll with the page.
   Fix: the page itself never scrolls. Everything except the bar (and pop ups) goes inside
   one full screen scroll box, so the bar has nothing to drift against. */
(function(){
  var ios=/iP(hone|ad|od)/.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
  var bar=document.querySelector('nav.bottom');
  if(!ios||!bar||document.getElementById('zr-shell'))return;
  var sh=document.createElement('div');sh.id='zr-shell';
  var kids=[].slice.call(document.body.childNodes);
  document.body.insertBefore(sh,document.body.firstChild);
  kids.forEach(function(n){
    if(n===bar)return;
    if(n.nodeType===1){var p=getComputedStyle(n).position;if(p==='fixed'||n.tagName==='SCRIPT')return;}
    sh.appendChild(n);
  });
  document.documentElement.classList.add('zr-shell-on');
  var ws=window.scrollTo;
  window.scrollTo=function(a,b){if(a&&typeof a==='object')sh.scrollTo(a);else sh.scrollTo(a||0,b||0);};
  window.scrollBy=function(a,b){if(a&&typeof a==='object')sh.scrollBy(a);else sh.scrollBy(a||0,b||0);};
})();
