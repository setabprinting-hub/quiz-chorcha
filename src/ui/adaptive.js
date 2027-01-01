// Adapt only decoration. User preferences and all input handlers stay active.
(() => {
  const root = document.documentElement;
  const quiet = matchMedia('(prefers-reduced-motion: reduce)');
  let loaded = false, lastDelay = -Infinity, recovery;
  function update() {
    root.toggleAttribute('data-light-motion', loaded || quiet.matches ||
      root.matches('.shanto-mode,.canvas-quietMotion'));
  }
  function restore() {
    if (document.hidden || window.__pallaIsScrolling || window.__pallaIsInteracting?.()) {
      recovery = setTimeout(restore, 1400);
      return;
    }
    loaded = false;
    update();
  }
  quiet.addEventListener('change', update);
  new MutationObserver(update).observe(root, {attributes:true,attributeFilter:['class']});
  update();
  if (!window.PerformanceObserver) return;
  const type = ['long-animation-frame','longtask'].find(t=>PerformanceObserver.supportedEntryTypes.includes(t));
  if (!type) return;
  const observer = new PerformanceObserver(list=>{
    if (document.hidden) return;
    for (const entry of list.getEntries()) {
      if (loaded || entry.startTime - lastDelay < 1800) {
        if (!loaded) {
          loaded = true;
          update();
        }
        clearTimeout(recovery);
        recovery = setTimeout(restore, 5000);
      }
      lastDelay = entry.startTime;
    }
  });
  observer.observe({type,buffered:true});
})();
