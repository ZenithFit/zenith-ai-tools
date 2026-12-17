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
  // Let the tab icon finish its turn before the page changes
  document.addEventListener('click',function(e){
    var a=e.target.closest&&e.target.closest('.bottom a');
    if(!a||a.classList.contains('on')||e.metaKey||e.ctrlKey||window.matchMedia('(prefers-reduced-motion:reduce)').matches)return;
    e.preventDefault();var h=a.href;setTimeout(function(){location.href=h;},320);
  });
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
