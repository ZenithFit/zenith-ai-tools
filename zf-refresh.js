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
