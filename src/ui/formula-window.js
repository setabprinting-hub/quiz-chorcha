// Keep chapter anchors in order. A direct jump costs one chapter, regardless of distance.
function materialize(ctx, index) {
  const slot = ctx.slots[index];
  if (!slot || ctx !== activeCtx) return null;
  if (ctx.loaded.has(index)) return slot;
  const group = ctx.groups[index];
  const template = document.createElement('template');
  template.innerHTML = ctx.renderGroupHtml(group);
  const chapter = template.content.firstElementChild;
  if (!chapter) return null;
  activeObserver?.unobserve(slot);
  slot.replaceWith(chapter);
  ctx.slots[index] = chapter;
  ctx.loaded.add(index);
  ctx.onGroupMounted?.(chapter, group);
  const chip = document.getElementById('formula-topic-jump-track')?.children[index];
  chip?.classList.remove('deferred');
  return chapter;
}
function mountTopicByKey(key) {
  if (!activeCtx) return null;
  return materialize(activeCtx, activeCtx.byKey.get(key));
}
function resetChapters() {
  activeObserver?.disconnect();
  activeObserver = null;
  if (activeCtx?.frame) cancelAnimationFrame(activeCtx.frame);
  activeCtx = null;
}
window.PallaFormulaVirtual = {
  mount(opts) {
    resetChapters();
    const {gridEl,groups,mode} = opts;
    const ctx = activeCtx = {...opts,slots:[],loaded:new Set(),byKey:new Map(),frame:0};
    const queue = new Set();
    function drain(){
      ctx.frame = 0;
      if(ctx !== activeCtx || !queue.size) return;
      const i = queue.values().next().value;
      queue.delete(i);
      materialize(ctx,i);
      if(queue.size) ctx.frame=requestAnimationFrame(drain);
    }
    if (typeof IntersectionObserver === 'function') {
      activeObserver = new IntersectionObserver(entries=>{
        if(ctx !== activeCtx) return;
        for(const entry of entries){
          const index=Number(entry.target.dataset.slot);
          if(entry.isIntersecting) queue.add(index);
          else queue.delete(index);
        }
        if(!ctx.frame && queue.size) ctx.frame=requestAnimationFrame(drain);
      },{rootMargin:'720px 0px'});
    }
    const columns = mode==='card' && innerWidth>=768 ? 2 : 1;
    const fragment=document.createDocumentFragment();
    groups.forEach((group,index)=>{
      const slot=document.createElement('div');
      slot.dataset.slot=index;
      slot.style.height=64+Math.ceil(group.items.length/columns)*(mode==='card'?340:130)+'px';
      const open=document.createElement('button');
      open.type='button';
      open.textContent=group.topic || 'অধ্যায় দেখুন';
      open.onclick=()=>materialize(ctx,index);
      slot.append(open);
      fragment.append(slot);
      ctx.slots.push(slot);
      ctx.byKey.set(group.key,index);
      activeObserver?.observe(slot);
    });
    gridEl.replaceChildren(fragment);
    jumpBarState.activeKey=groups[0]?.key||'';
    materialize(ctx,0);
    refreshJumpChips();
    window.PallaBreadcrumb?.sync?.();
  },
  clear(){
    resetChapters();
    getJumpBarEl()?.classList.add('hidden');
  },
  mountTopicByKey,
  isCardView:()=>activeCtx?.mode==="card",
  isMounted:key=>!!activeCtx?.loaded.has(activeCtx.byKey.get(key)),
  getGroups:()=>activeCtx?.groups||[],
  getMountedCount:()=>activeCtx?.loaded.size||0,
  stats:()=>({total:activeCtx?.groups.length||0,mounted:activeCtx?.loaded.size||0})
};
window.addEventListener('beforeprint',()=>{
  const ctx=activeCtx;
  if(ctx && ctx.gridEl.getClientRects().length) ctx.groups.forEach((_,i)=>materialize(ctx,i));
});
