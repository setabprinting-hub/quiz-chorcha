// No permanent frame loop. Under load keep data, click handlers and focus intact.
// Demote decorative work once per session to avoid oscillating between modes.
(() => {
  const root=document.documentElement;
  const quiet=matchMedia('(prefers-reduced-motion: reduce)');
  let loaded=false;
  const update=()=>root.toggleAttribute('data-light-motion',loaded || quiet.matches ||
    root.matches('.shanto-mode,.canvas-quietMotion'));
  quiet.addEventListener('change',update);
  new MutationObserver(update).observe(root,{attributes:true,attributeFilter:['class']});
  update();
  if(!window.PerformanceObserver) return;
  const type=['long-animation-frame','longtask'].find(t=>PerformanceObserver.supportedEntryTypes.includes(t));
  if(!type) return;
  let strikes=0;
  const observer=new PerformanceObserver(list=>{
    if(document.hidden) return;
    strikes+=list.getEntries().length;
    if(strikes>=2){
      loaded=true;
      observer.disconnect();
      update();
    }
  });
  observer.observe({type,buffered:true});
})();
