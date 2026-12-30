/* Original Palla workspace icon registry; only replaces identifiable UI glyphs,
   never question diagrams, KaTeX, profile images, labels, or event-bearing buttons. */
(() => {
  'use strict';
  const icons = Object.freeze({
    dashboard:'<rect x="3.5" y="3.5" width="7" height="7" rx="1.3"/><rect x="13.5" y="3.5" width="7" height="7" rx="1.3"/><rect x="3.5" y="13.5" width="7" height="7" rx="1.3"/><rect x="13.5" y="13.5" width="7" height="7" rx="1.3"/>',
    home:'<path d="m13.5 2.5-8 11h6l-1 8 8-11h-6l1-8Z"/>',
    rooms:'<rect x="3" y="5" width="18" height="14" rx="3"/><path d="M7 9h4m-4 4h7m3-4v4m-2-2h4"/>',
    'saved-quizzes':'<path d="M6 3.5h12a1 1 0 0 1 1 1V21l-7-4.5L5 21V4.5a1 1 0 0 1 1-1Z"/><path d="m9 10 2 2 4-4"/>',
    qbank:'<rect x="5" y="3" width="14" height="18" rx="2"/><path d="M9 7h6m-6 4h6m-6 4h3"/>',
    flow:'<rect x="8.5" y="3" width="7" height="5.5" rx="1.2"/><rect x="3" y="16" width="7" height="5" rx="1.2"/><rect x="14" y="16" width="7" height="5" rx="1.2"/><path d="M12 8.5v3.5M6.5 16v-4h11v4"/>',
    formulas:'<path d="M19 4H5l7 8-7 8h14"/><path d="M16 4v3m0 10v3"/>',
    graphs:'<path d="M4 4v16h16M7 16l4-6 4 3 5-7"/><circle cx="11" cy="10" r="1.2" fill="currentColor" stroke="none"/><circle cx="15" cy="13" r="1.2" fill="currentColor" stroke="none"/>',
    profiles:'<circle cx="10" cy="8" r="3.4"/><path d="M3.5 20v-2a4 4 0 0 1 4-4h5a4 4 0 0 1 4 4v2m.5-14a3 3 0 0 1 0 6m2 2a4 4 0 0 1 2 3.5V20"/>',
    history:'<circle cx="12" cy="12" r="8.5"/><path d="M12 7v5l4 2M3 4v4h4"/>',
    admin:'<path d="m12 3 8 3.5V12c0 4-3 7-8 9-5-2-8-5-8-9V6.5L12 3Z"/><path d="m9 12 2 2 4-4"/>',
    menu:'<path d="M4 6h16M4 12h12M4 18h16"/>',
    panel:'<rect x="3" y="4.5" width="18" height="15" rx="2"/><path d="M9 4.5v15m-3-9 1.5 1.5L6 13.5"/>',
    back:'<path d="m10 5-7 7 7 7M4 12h16"/>',
    plus:'<path d="M12 5v14M5 12h14"/>',
    fullscreen:'<path d="M9 4H4v5m11-5h5v5M4 15v5h5m11-5v5h-5"/>',
    more:'<circle cx="5" cy="12" r="1.3" fill="currentColor" stroke="none"/><circle cx="12" cy="12" r="1.3" fill="currentColor" stroke="none"/><circle cx="19" cy="12" r="1.3" fill="currentColor" stroke="none"/>',
    filter:'<path d="M4 5h16M7 12h10m-7 7h4"/><circle cx="8" cy="5" r="2" fill="var(--rw-card)"/><circle cx="15" cy="12" r="2" fill="var(--rw-card)"/>',
    cols:'<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M10 4v16m4-16v16"/>',
    trophy:'<path d="M8 4h8v6a4 4 0 0 1-8 0V4Zm0 2H4v2a4 4 0 0 0 4 4m8-6h4v2a4 4 0 0 1-4 4m-4 2v5m-4 1h8"/>',
    accuracy:'<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><path d="m10 12 1.4 1.4 3.1-3.1"/>',
    time:'<circle cx="12" cy="12" r="8.5"/><path d="M12 7v5l3.5 2M9 3h6"/>',
    trash:'<path d="M4 7h16m-11 0V4h6v3m-9 0 1 13h10l1-13M10 10v6m4-6v6"/>',
    arrow:'<path d="M7 17 17 7M8 7h9v9"/>',
    refresh:'<path d="M20 8a8 8 0 1 0 0 8M20 4v4h-4"/>',
    search:'<circle cx="10.5" cy="10.5" r="6"/><path d="m15 15 5 5"/>',
    close:'<path d="m6 6 12 12M18 6 6 18"/>',
    check:'<path d="m5 12 4.5 4.5L19 7"/>',
  });
  function replace(svg,name) {
    if(!svg||!icons[name]||svg.dataset.rwIcon===name)return;
    svg.setAttribute('viewBox','0 0 24 24');
    svg.setAttribute('fill','none');svg.setAttribute('stroke','currentColor');
    svg.setAttribute('stroke-width','1.65');svg.setAttribute('stroke-linecap','round');svg.setAttribute('stroke-linejoin','round');
    svg.setAttribute('aria-hidden','true');svg.setAttribute('focusable','false');
    svg.classList.add('rw-icon');svg.dataset.rwIcon=name;
    svg.innerHTML=icons[name];
  }
  const byId = {
    'formula-return-btn':'back','formula-toggle-add-btn':'plus','formula-col-studio-btn':'cols',
    'formula-fullscreen-btn':'fullscreen','formula-more-tools-btn':'more',
    'fl-unified-filter-btn':'filter','gr-unified-filter-btn':'filter',
    'desktop-expand-sidebar-btn':'panel','desktop-collapse-sidebar-btn':'panel',
    'pbn-menu-btn':'menu','graph-more-btn':'more','mobile-menu-btn':'menu','battle-mobile-menu-btn':'menu','close-sidebar-btn':'close','lobby-back-btn':'back','formula-fs-exit-btn':'back'
  };
  function refresh() {
    document.querySelectorAll('#sidebar [data-nav] .nav-icon svg').forEach(s=>replace(s,s.closest('[data-nav]').dataset.nav));
    document.querySelectorAll('#palla-bottom-nav [data-pbn] .pbn-ico svg:not(.palla-battle-logo)').forEach(s=>replace(s,s.closest('[data-pbn]').dataset.pbn));
    document.querySelectorAll('.palla-inline-sb-btn svg').forEach(s=>replace(s,'panel'));
    document.querySelectorAll('.puvf-trigger-btn svg').forEach(s=>replace(s,'filter'));
    document.querySelectorAll('.palla-uh-fs-btn svg').forEach(s=>{if(!s.dataset.rwIcon)replace(s,'fullscreen');});
    for(const [id,name] of Object.entries(byId))replace(document.getElementById(id)?.querySelector('svg'),name);
    document.querySelectorAll('#view-qbank .pqb-brand-ico svg').forEach(s=>replace(s,'qbank'));
    document.querySelectorAll('#view-qbank .pqb-search-wrap svg').forEach(s=>replace(s,'search'));
    document.querySelectorAll('#fl-top-chrome h2').forEach(h=>replace(h.previousElementSibling?.querySelector('svg'),'flow'));
    document.querySelectorAll('#gr-cmd-left h2').forEach(h=>replace(h.previousElementSibling?.querySelector('svg'),'graphs'));
    document.querySelectorAll('#view-dashboard .pv-kpi .pv-kpi-icon svg').forEach((s,i)=>replace(s,['trophy','accuracy','time','formulas'][i]));
    document.querySelectorAll('#view-dashboard .db-card[data-go]').forEach(b=>replace(b.querySelector('svg'),b.dataset.go));
    document.querySelectorAll('#view-dashboard .pv-hero button[data-go="home"] svg').forEach(s=>replace(s,'home'));
    document.querySelectorAll('#view-dashboard .pv-kpi-arrow').forEach(s=>replace(s,'arrow'));
    document.querySelectorAll('#view-flow [data-fl-del] svg').forEach(s=>replace(s,'trash'));
  }
  let scheduled=false;
  const schedule=()=>{if(scheduled)return;scheduled=true;requestAnimationFrame(()=>{scheduled=false;refresh();});};
  // Observe insertion/replacement of controls only, not large educational datasets.
  function init(){
    refresh();
    document.addEventListener('click',schedule,{passive:true});
    for(const id of ['sidebar','palla-bottom-nav','formula-hero-header','fl-top-chrome','gr-top-chrome','palla-qb-top-chrome']){
      const node=document.getElementById(id);if(node)new MutationObserver(records=>{
        if(records.some(r=>Array.from(r.addedNodes).some(n=>n.nodeType===1&&!n.closest?.('svg'))))schedule();
      }).observe(node,{childList:true,subtree:true});
    }
  }
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init,{once:true});else init();
})();
