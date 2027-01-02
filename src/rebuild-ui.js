/* Original Palla workspace icon registry; only replaces identifiable UI glyphs,
   never question diagrams, KaTeX, profile images, labels, or event-bearing buttons. */
(() => {
  'use strict';
  const icons = Object.freeze({
    copy:'<rect x="8" y="8" width="13" height="13" rx="4"/><path d="M4 15Q3 14 3 12V7Q3 3 7 3H12Q14 3 15 4"/>',
    'book':'<path d="M12 8Q7 4 2 5V18Q8 17 12 21Q16 17 22 18V5Q17 4 12 8V21M6 10L8 11M16 11L18 10"/>',
    print:'<path d="M6 8V4h12v4M6 17H3v-6q0-3 3-3h12q3 0 3 3v6h-3M6 14h12v7H6zM17 11h.1"/>',
    key:'<circle cx="7" cy="12" r="4.5"/><path d="M12 12H22M19 12v4M15 12v3"/>',
    notes:'<path d="M6 3H18Q21 3 21 6V15L15 21H6Q3 21 3 18V6Q3 3 6 3ZM15 21V15H21M8 8H16M8 12H12"/>',
    draft:'<path d="M13 3H6Q4 3 4 5V19Q4 21 6 21H18Q20 21 20 19V10L13 3V10H20M9 15H15M12 12V18"/>',
    'launcher':'<path d="M4 4H9V9H4ZM15 4H20V9H15ZM4 15H9V20H4ZM15 17.5H20M17.5 15V20"/>',
    pin:'<path d="M6 4H18L16 6V11L19 15H5L8 11V6ZM12 15V21"/>',
    'swords':'<path d="M12 21C6 17 4 14 4 6L12 3L20 6C20 14 18 17 12 21ZM9 11L12 14L16 9"/>',
    'dashboard':'<path d="M3 11L12 3 21 11V18Q21 21 18 21H14V14H10V21H6Q3 21 3 18Z"/>',
    'home':'<path d="M4 16V6Q4 3 7 3H17Q20 3 20 6V16Q20 19 17 19H13L8 22V19H7Q4 19 4 16ZM10 8L15 11L10 14Z"/>',
    'rooms':'<path d="M8 18H16Q19 18 19 15V9Q19 6 16 6H8Q5 6 5 9V15Q5 18 8 18ZM2 10V14M22 10V14M10 10L14 12L10 14Z"/>',
    'saved-quizzes':'<path d="M5 7V19Q5 21 7 21H19Q21 21 21 19V7Q21 5 19 5H7Q5 5 5 7ZM2 15V5Q2 2 5 2H15M10 5V14L13 12L16 14V5"/>',
    'qbank':'<path d="M5 18V6Q5 3 8 3H19V21H8C4 21 4 16 8 16H19M10 8Q12 5 14 8Q15 10 12 11M12 13H12.1"/>',
    'flow':'<path d="M4 4H11V10H4ZM13 14H20V20H13ZM11 7H16Q19 7 19 10V11M13 17H8Q5 17 5 14V13"/>',
    'formulas':'<path d="M3 9H7L10 19L14 4H22M15 12L21 18M21 12L15 18"/>',
    'graphs':'<path d="M3 4V17Q3 20 6 20H21M6 15C10 15 8 7 12 7S15 17 21 4"/>',
    'profiles':'<path d="M7 9a4 4 0 1 0 8 0a4 4 0 1 0-8 0M3 20Q4 15 11 15T19 20M18 5Q22 8 19 11"/>',
    'history':'<path d="M5 4H19M5 20H19M7 4Q7 10 12 12Q17 10 17 4M7 20Q7 14 12 12Q17 14 17 20M10 18H14"/>',
    'admin':'<path d="M5 10H19V19Q19 21 17 21H7Q5 21 5 19ZM8 10V7a4 4 0 0 1 8 0V10M12 14V17"/>',
    'menu':'<path d="M4 7H20M4 12H16M4 17H12"/>',
    'panel':'<path d="M3 6H21M3 12H13M3 18H13M17 10L20 13L17 16"/>',
    back:'<path d="m10 5-7 7 7 7M4 12h16"/>',
    'plus':'<path d="M4 12H20M12 4V20"/>',
    minus:'<path d="M5 12h14"/>',
    fullscreen:'<path d="M9 4H4v5m11-5h5v5M4 15v5h5m11-5v5h-5"/>',
    more:'<circle cx="5" cy="12" r="1.3" fill="currentColor" stroke="none"/><circle cx="12" cy="12" r="1.3" fill="currentColor" stroke="none"/><circle cx="19" cy="12" r="1.3" fill="currentColor" stroke="none"/>',
    'filter':'<path d="M4 5H20L14 12V18L10 21V12Z"/>',
    'cols':'<path d="M4 5H10V19H4ZM15 5H20V19H15Z"/>',
    'trophy':'<path d="M8 3L12 8L16 3M3 3L7 10M21 3L17 10M5 15a7 7 0 1 0 14 0a7 7 0 1 0-14 0M10 15L12 17L15 13"/>',
    'accuracy':'<path d="M21 13A9 9 0 1 1 12 3M8 11L12 15L21 5"/>',
    'time':'<path d="M4 18A10 10 0 1 1 20 18ZM11 14L17 8M6 12H7M12 7V8"/>',
    trash:'<path d="M4 7h16m-11 0V4h6v3m-9 0 1 13h10l1-13M10 10v6m4-6v6"/>',
    arrow:'<path d="M7 17 17 7M8 7h9v9"/>',
    refresh:'<path d="M20 8a8 8 0 1 0 0 8M20 4v4h-4"/>',
    search:'<circle cx="10.5" cy="10.5" r="6"/><path d="m15 15 5 5"/>',
    close:'<path d="m6 6 12 12M18 6 6 18"/>',
    check:'<path d="m5 12 4.5 4.5L19 7"/>',
    next:'<path d="M4 12h16m-7-7 7 7-7 7"/>',
    play:'<path d="m8 5 12 7-12 7V5Z"/>',
    pause:'<path d="M9 5H6v14h3zM18 5h-3v14h3z"/>',
    eye:'<path d="M2.5 12s3-6.5 9.5-6.5 9.5 6.5 9.5 6.5-3 6.5-9.5 6.5S2.5 12 2.5 12Z"/><circle cx="12" cy="12" r="2.5"/>',
    eyeOff:'<path d="m3 3 18 18M4 8c-1.2 1.4-1.5 4-1.5 4s3 6.5 9.5 6.5c1.6 0 3.2-.4 4.3-1M10 5.7l2-.2c6.5 0 9.5 6.5 9.5 6.5s-.5 1.1-1.8 2.7"/>',
    settings:'<circle cx="12" cy="12" r="3.2"/><path d="M10 2h4l.6 2.5 2 .9 2.2-1.3 2.8 3-1.3 2.1.7 1.6 2 .5v3l-2.4.6-.9 1.7 1 2-2.8 2.5-2-1.3-1.6.6-.6 2.1h-3.6l-.6-2.3-1.8-.8-2.1 1.2-2.7-2.8 1.2-2.1-.7-1.7L1 13.5v-3l2.4-.6.7-1.7L3 6.1l2.8-2.5L8 4.9l1.5-.6Z"/>',
    swap:'<path d="M4 8h16m-4-4 4 4-4 4M20 16H4m4-4-4 4 4 4"/>',
    chat:'<rect x="3" y="4" width="18" height="13" rx="3"/><path d="m7 17-2 4 5-4M8 9h8m-8 4h5"/>',
    send:'<path d="m3 4 18 8-18 8 3-8-3-8Zm3 8h15"/>',
    download:'<path d="M12 3v12m-5-5 5 5 5-5M4 17v4h16v-4"/>',
    upload:'<path d="M12 16V4m-5 5 5-5 5 5M4 17v4h16v-4"/>',
    sliders:'<path d="M4 6h16M4 12h16M4 18h16"/><circle cx="8" cy="6" r="2" fill="var(--sc-panel)"/><circle cx="15" cy="12" r="2" fill="var(--sc-panel)"/><circle cx="11" cy="18" r="2" fill="var(--sc-panel)"/>',
    megaphone:'<path d="M3 10v4h4l11 5V5L7 10H3Zm4 4 2 6h3l-2-5m10-6v6"/>',
    palette:'<path d="M12 3a9 9 0 0 0 0 18h1.5a2 2 0 0 0 1-3.7 1.5 1.5 0 0 1 .8-2.8H19a2 2 0 0 0 2-2A9 9 0 0 0 12 3Z"/><circle cx="7.5" cy="10" r="1"/><circle cx="11" cy="6.8" r="1"/><circle cx="16" cy="7.8" r="1"/>',
    sound:'<path d="M4 9h4l5-4v14l-5-4H4V9Zm12 0a4 4 0 0 1 0 6m2-8a7 7 0 0 1 0 10"/>',
    mute:'<path d="M4 9h4l5-4v14l-5-4H4V9Zm12 0 5 6m0-6-5 6"/>',
    cursor:'<path d="m5 3 15 10-8 1-4 7L5 3Z"/>',
    touch:'<circle cx="12" cy="12" r="7.5"/><circle cx="12" cy="12" r="3.5"/>',
    keyboard:'<rect x="2.5" y="5" width="19" height="14" rx="2"/><path d="M6 9h.1m3.5 0h.1m3.5 0h.1m3.5 0h.1M6 13h.1m3.5 0h.1m3.5 0h.1m3.5 0h.1M8 16h8"/>',
    vertical:'<path d="M8 3v18m-4-4 4 4 4-4m4 4V3m-4 4 4-4 4 4"/>',
    edit:'<path d="m15 5 4 4M4 20l4.5-1 11-11a2.8 2.8 0 0 0-4-4l-11 11L4 20Z"/>',
    mic:'<rect x="9" y="3" width="6" height="12" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/>',
    sparkle:'<path d="m12 2 2.4 7.6L22 12l-7.6 2.4L12 22l-2.4-7.6L2 12l7.6-2.4L12 2Z"/>',

  });
  function replace(svg,name) {
    if(!svg||!icons[name]||svg.dataset.rwIcon===name)return;
    svg.setAttribute('viewBox','0 0 24 24');
    svg.setAttribute('fill','none');svg.setAttribute('stroke','currentColor');
    svg.setAttribute('stroke-width','2.15');svg.setAttribute('stroke-linecap','round');svg.setAttribute('stroke-linejoin','round');
    svg.setAttribute('aria-hidden','true');svg.setAttribute('focusable','false');
    svg.classList.add('rw-icon');svg.dataset.rwIcon=name;
    svg.innerHTML=icons[name];
    for (const path of svg.children) path.setAttribute('pathLength','1');
  }
  window.PallaDrawIcon = replace;
  function addGlyph(b, name) {
    if (!b) return;
    let svg=b.querySelector('svg');
    if (!svg) {
      svg=document.createElementNS('http://www.w3.org/2000/svg','svg');
      b.prepend(svg);
    }
    replace(svg,name);
  }
  function studyHeaders(){
    replace(document.querySelector('#formula-cmd-left .study-brand svg'),'formulas');
    replace(document.querySelector('#formula-filter-card .relative svg'),'search');
    const practice=document.getElementById('fl-quiz-toggle');
    replace(practice?.querySelector('svg'),practice?.classList.contains('active')?'eyeOff':'eye');
    const more=document.getElementById('palla-qb-more-btn');
    if (more && !more.querySelector('svg')) {more.textContent='';addGlyph(more,'more')}
    addGlyph(document.querySelector('label[for="import-quizzes-json-input"]'),'upload');
    addGlyph(document.getElementById('go-create-new-quiz-btn'),'plus');
    addGlyph(document.getElementById('qbank-open-add-drawer-btn'),'plus');
    addGlyph(document.querySelector('#view-saved-quizzes .rw-page-header h2'),'saved-quizzes');
  }
  const byId = {
    'sidebar-custom-chat-btn':'chat','sidebar-commentary-btn':'megaphone','sidebar-game-toggles-btn':'sliders','palette-open-mobile-btn':'palette',
    'formula-hdr-print-btn':'print','qbank-key-modal-btn':'key','qbank-reset-marks-btn':'refresh',
    'formula-return-btn':'back','formula-toggle-add-btn':'plus','formula-col-studio-btn':'cols',
    'formula-fullscreen-btn':'fullscreen','formula-more-tools-btn':'more',
    'fl-unified-filter-btn':'filter','gr-unified-filter-btn':'filter',
    'desktop-expand-sidebar-btn':'panel','desktop-collapse-sidebar-btn':'panel',
    'pbn-menu-btn':'menu','graph-more-btn':'more','mobile-menu-btn':'menu','battle-mobile-menu-btn':'menu','close-sidebar-btn':'close','lobby-back-btn':'back','formula-fs-exit-btn':'back'
  };
  // The visual label is compact by default, but never removed from the
  // accessibility tree. Existing text content and listeners stay unchanged.
  const compactActions = {
    'battle-exit-btn':'close','battle-top-menu-btn':'menu','battle-stage-menu-btn':'menu',
    'battle-layout-studio-btn':'sliders','battle-layout-swap-btn':'swap','battle-top-live-time-btn':'time',
    'battle-gear-menu-btn':'settings','battle-stage-live-time-btn':'time','battle-prev-q-btn':'back',
    'battle-instant-next-btn':'next','battle-commentary-toggle-btn':'megaphone','battle-dock-layout-btn':'sliders',
    'battle-dock-sections-btn':'dashboard','battle-dock-collapse-btn':'panel','battle-live-chat-send':'send',
    'battle-live-chat-save-send':'saved-quizzes','pause-autonext-btn':'pause','skip-autonext-btn':'next',
    'pqb-more-filter-btn':'filter','pqb-reset-filter-btn':'refresh','pqb-toggle-exp-btn':'notes',
    'pqb-toggle-cols-btn':'cols','pqb-exam-settings-btn':'settings','pqb-launch-self-btn':'play',
    'pqb-launch-room-btn':'rooms','pqb-bulk-self-btn':'play','pqb-bulk-room-btn':'rooms',
    'pqb-clear-sel-chip':'close','pqb-bulk-draft-btn':'plus','pqb-bulk-del-btn':'trash',
    'graph-toggle-add-btn':'plus','graph-export-btn':'download','formula-export-btn':'download',
    'export-quizzes-json-btn':'download','save-quiz-set-btn':'saved-quizzes',
    'launch-offline-quiz-btn':'play','create-room-btn':'rooms','home-join-btn':'next',
    'copy-code-btn':'copy','copy-link-btn':'arrow','lr-regen-code':'refresh','lr-copy-code':'qbank','lr-copy-link':'arrow','lr-toggle-qbp':'filter','palla-sb-kbd-btn':'keyboard','palla-sb-autohide-btn':'vertical','palla-sb-focus-btn':'fullscreen'
  };
  function iconize(b, name) {
    if(!b||!icons[name])return;
    const label=(b.getAttribute('title')||b.getAttribute('aria-label')||b.textContent||'').trim();
    if(label){if(!b.hasAttribute('title'))b.title=label;if(!b.hasAttribute('aria-label'))b.setAttribute('aria-label',label);}
    b.classList.add('study-icon-action');
    let svg=b.querySelector('svg');
    if(!svg){svg=document.createElementNS('http://www.w3.org/2000/svg','svg');b.insertBefore(svg,b.firstChild);}
    replace(svg,name);
    // Do not hide a count that communicates active filters or selections.
    const hasCount=/[0-9০-৯]/.test(b.textContent||'');
    for(const n of Array.from(b.childNodes)) {
      if(n.nodeType===3 && n.textContent.trim()){
        const caption=document.createElement('span');caption.className='study-action-caption';
        caption.textContent=n.textContent;n.replaceWith(caption);
      }else if(n.nodeType===1&&n.tagName==='SPAN'&&!n.querySelector('svg')&&!n.id&&n.textContent.trim()){
        n.classList.add('study-action-caption');
      }
    }
    b.classList.toggle('study-show-count',hasCount);
  }
  function refreshLists(scope = document) {
    for(const [sel,icon,primary] of [
      ['#saved-quizzes-grid [data-offline-play-quiz]','play',true],
      ['#saved-quizzes-grid [data-qbank-quiz]','qbank',false],
      ['#saved-quizzes-grid [data-load-quiz]','edit',false],
      ['#saved-quizzes-grid [data-launch-quiz]','rooms',true],
      ['#saved-quizzes-grid [data-delete-quiz]','trash',false],
      ['#full-open-rooms-list [data-join-code],#home-open-rooms-list [data-join-code]','next',true],
      ['#full-open-rooms-list [data-delete-room],#home-open-rooms-list [data-delete-room]','trash',false]
    ])scope.querySelectorAll(sel).forEach(b=>{iconize(b,icon);if(primary)b.classList.add('study-show-label');});
  }
  function refreshCompact() {
    for(const [id,icon] of Object.entries(compactActions))iconize(document.getElementById(id),icon);
    for(const [key,icon] of [['out','minus'],['in','plus'],['reset','refresh']])iconize(document.querySelector('#battle-q-zoom-slot [data-qpz="'+key+'"]'),icon);
    document.querySelectorAll('#palla-liveroom-modal-bd .palla-peek-close[data-lr-close]').forEach(b=>iconize(b,'close'));
    refreshLists();
    for(const [key,icon] of Object.entries({showBattleTimer:'time',showBattlePlayers:'profiles',showProgressMeta:'graphs',reactionsEnabled:'home',showBattleChats:'chat',commentaryEnabled:'megaphone',hostPrevArrowEnabled:'swap'})){
      const b=document.querySelector('#layout-studio-modal [data-pref-key="'+key+'"]');if(b){iconize(b,icon);b.classList.add('study-show-label');}
    }
    document.querySelectorAll('#battle-options-container .ai-check-written-btn').forEach(b=>iconize(b,'sparkle'));
    document.querySelectorAll('#battle-options-container .manual-grade-written-btn').forEach(b=>iconize(b,b.dataset.grade==='1'?'check':'close'));
    const ans=document.getElementById('pqb-toggle-ans-btn');
    if(ans){
      const shown=ans.classList.contains('is-on');ans.setAttribute('aria-pressed',String(shown));
      ans.setAttribute('title',shown?'উত্তর লুকাও':'উত্তর দেখাও');
      ans.setAttribute('aria-label',ans.title);iconize(ans,shown?'eye':'eyeOff');
    }
    const exp=document.getElementById('pqb-toggle-exp-btn');
    if(exp){exp.setAttribute('aria-pressed',String(exp.classList.contains('is-on')));}
  }
  const controlSelector = 'button, a[href], [role="button"], .atlas summary';
  const iconAnimations = new WeakMap();
  function motionAllowed() {
    return !document.documentElement.matches('.shanto-mode,.canvas-quietMotion') &&
      !matchMedia('(prefers-reduced-motion: reduce)').matches;
  }
  function controlIcon(control) {
    if (!control || control.disabled || control.matches('[aria-disabled=true]')) return null;
    if (control.matches('.battle-option-btn')) return control.querySelector('.option-letter-badge');
    return control.querySelector(
      '.rw-icon, svg.v86-ico, :scope > svg, :scope > .nav-icon svg, :scope > .pbn-ico svg'
    );
  }
  function traceIcon(event) {
    if (window.__pallaIsScrolling) return;
    if (!motionAllowed()) return;
    if (event.type === 'pointerover' && (window.__pallaIsScrolling || event.pointerType !== 'mouse')) return;
    const control = event.target.closest?.(controlSelector);
    if (!control || (event.relatedTarget instanceof Node && control.contains(event.relatedTarget))) return;
    if (event.type === 'focusin' && !control.matches(':focus-visible')) return;
    const icon = controlIcon(control);
    if (!icon || icon.closest('.math-render')) return;
    spring(icon,false);
  }
  const heldIcons = new Map();
  function spring(icon, pressed) {
    if (!pressed && [...heldIcons.values()].includes(icon)) return;
    iconAnimations.get(icon)?.cancel();
    // A single return from compression. Don't restart from a larger
    // scale on pointerup or replay the hover pulse after a quick tap.
    const frames = pressed ? [.945,1.035,1] : [1,1.035,1];
    const anim = icon.animate(frames.map((scale,i)=>({
      scale:String(scale),offset:[0,.42,1][i],easing:'cubic-bezier(.25,.72,.36,1)'
    })), {duration:pressed?285:235,id:'palla-icon-spring'});
    iconAnimations.set(icon,anim);
  }
  // Read the small local group before any animation writes. Never walk an entire
  // question bank. A wrapper, separator or hidden control is not a neighbour.
  const impulses = new WeakMap();
  const enabled = el => el?.matches(controlSelector) &&
    !el.matches(':disabled,[aria-disabled=true],[hidden],.hidden');
  function neighbours(control) {
    if (!control.previousElementSibling && !control.nextElementSibling &&
        !control.closest('.desk-shelf,.pqd-inner,.ex-foot,.pqb-card-acts,.m-split,[role=toolbar],[role=group]')) return [];
    const origin=control.getBoundingClientRect();
    if (!origin.width || !origin.height) return [];
    const targets=new Map();
    function consider(other) {
      if (!enabled(other) || other===control) return;
      const r=other.getBoundingClientRect();
      if (!r.width || !r.height || r.right<=0 || r.bottom<=0 || r.left>=innerWidth || r.top>=innerHeight) return;
      const dx=r.left+r.width/2-origin.left-origin.width/2;
      const dy=r.top+r.height/2-origin.top-origin.height/2;
      const xGap=Math.abs(dx)-(origin.width+r.width)/2;
      const yGap=Math.abs(dy)-(origin.height+r.height)/2;
      if (Math.max(xGap,yGap)>56 || (xGap>0 && yGap>0)) return;
      const horizontal=xGap>yGap;
      const direction=Math.sign(horizontal?dx:dy);
      if (!direction) return;
      const axis=horizontal?'x':'y', key=axis+direction;
      const distance=Math.max(0,xGap,yGap)+Math.abs(horizontal?dy:dx);
      if (targets.has(key) && targets.get(key).distance<=distance) return;
      targets.set(key,{other,axis,direction,distance});
    }
    // Most groups are rows or small grids. Bound the search even on long rails.
    for (const side of ['previousElementSibling','nextElementSibling']) {
      let node=control;
      for(let i=0;i<4 && (node=node[side]);i++) consider(node);
    }
    const group=control.closest('.desk-shelf,.pqd-inner,.ex-foot,.pqb-card-acts,.m-split,[role=toolbar],[role=group]');
    if (group && group!==control.parentElement && group.childElementCount<=12) {
      for(const child of group.children) {
        if(child===control.parentElement) continue;
        if(child.matches(controlSelector)) consider(child);
        else if(child.childElementCount<=8) for(const item of child.children) consider(item);
      }
    }
    return targets.values();
  }
  // A directional compression, rebound and short settling tail. Independent
  // translate/scale channels preserve existing transforms and layout metrics.
  const pulse=[0,1,-.26,.045,0];
  const offsets=[0,.22,.51,.76,1];
  function pressGroup(control) {
    const light=document.documentElement.hasAttribute('data-light-motion');
    const nearby=neighbours(control);
    for(const {other,axis,direction} of nearby) {
      const part=other.querySelector(':scope > .option-main-row') || other;
      impulses.get(part)?.cancel();
      const frames=pulse.map((strength,i)=>{
        const n=strength*(light ? .72 : 1);
        const shift=direction*4*n+'px';
        const compression=1-.062*n, stretch=1+.026*n;
        return {
          translate:axis==='x'?shift+' 0':'0 '+shift,
          scale:axis==='x'?compression+' '+stretch:stretch+' '+compression,
          offset:offsets[i],easing:'cubic-bezier(.22,.72,.32,1)'
        };
      });
      impulses.set(part,part.animate(frames,{duration:light?305:395,id:'palla-neighbour'}));
    }
  }
  function pressIcon(event) {
    if (event.type==='pointerdown' && event.pointerType==='touch') return;
    if (!motionAllowed() || event.repeat || event.button>0) return;
    if (event.type === 'keydown' && !['Enter', ' '].includes(event.key)) return;
    const control=event.target.closest?.(controlSelector);
    if (!enabled(control) || event.target.closest('input,select,textarea,[contenteditable=true]')) return;
    // Measure before the first animation write, once per confirmed gesture.
    // A handoff from neighbour to pressed button must cancel its old scale.
    pressGroup(control);
    impulses.get(control.querySelector(':scope > .option-main-row') || control)?.cancel();
    const icon=controlIcon(control) || control;
    if (!icon || icon.closest('.math-render')) return;
    const id = event.pointerId ?? event.key;
    if (event.type==='click') {
      spring(icon,true);
      return;
    }
    heldIcons.set(id,icon);
    iconAnimations.get(icon)?.cancel();
    iconAnimations.set(icon,icon.animate([{scale:'1'},{scale:'.955'}],
      {duration:65,easing:'ease-out',fill:'forwards',id:'palla-icon-hold'}));
  }
  function releaseIcon(event) {
    const id = event.pointerId ?? event.key;
    const icon = heldIcons.get(id);
    if (!icon) return;
    heldIcons.delete(id);
    iconAnimations.get(icon)?.cancel();
    if (event.type !== 'pointercancel' && icon.isConnected && motionAllowed()) spring(icon,true);
  }

  let priorSidebar=null, forced=false;
  window.PallaQuizSidebar=syncStudySidebar;
  function syncStudySidebar(){
    const v=document.getElementById('view-battle'), api=window.PallaDesktopSidebar;
    if(!api||!v||!window.matchMedia?.('(min-width: 1024px)').matches)return;
    const active=!v.classList.contains('hidden');
    if(active&&priorSidebar===null){
      const mode=api.getMode();priorSidebar=mode;
      if(mode==='expanded')api.setMode('rail',{skipSave:true});
    }
    if(active) {
      const hide=document.documentElement.classList.contains('canvas-hideQuizSidebar');
      if(hide!==forced)api.setMode(hide?'hidden':'rail',{skipSave:true});
      forced=hide;
    }else if(priorSidebar!==null){
      if(forced || api.getMode()==='rail')api.setMode(priorSidebar,{skipSave:true});
      forced=false;
      priorSidebar=null;
    }
  }
  // Gear popover uses real button targets and keeps every action from the old
  // inline menu. No action changes until the corresponding menu tile is clicked.
  const gearItems=[
    ['battle-layout-studio-btn','sliders','লেআউট'],
    ['battle-layout-swap-btn','swap','সাইড বদল'],
    ['palette-open-battle-btn','palette','থিম'],
    ['game-toggles-battle-btn','settings','সেটিংস'],
    ['sound-toggle-btn','sound','সাউন্ড'],
    ['toggle-chat-dock','chat','চ্যাট প্যানেল'],
    ['battle-top-muteall-btn','mute','মিউট সব'],
    ['cursor-iphone','touch','টাচ কার্সর'],
    ['cursor-native','cursor','নরমাল কার্সর']
  ];
  let closeGear=null;
  function openStudyGear(btn){
    if(closeGear){closeGear();return;}
    const pop=document.createElement('div');pop.id='battle-gear-popover';pop.className='study-gear-panel';pop.setAttribute('role','dialog');pop.setAttribute('aria-label','কুইজ টুলস');
    const heading=document.createElement('div');heading.className='study-gear-heading';
    const titleEl=document.createElement('span');titleEl.className='study-gear-title';titleEl.textContent='কুইজ টুলস';
    heading.appendChild(titleEl);
    const metaWrap=document.createElement('div');metaWrap.className='study-gear-meta';
    const markText=(document.getElementById('battle-marking-pill')?.textContent||'').trim();
    if(markText){const mp=document.createElement('span');mp.className='study-gear-chip';mp.textContent=markText;metaWrap.appendChild(mp);}
    const modePill=document.getElementById('battle-mode-pill');
    const fullMode=(modePill?.querySelector('.hidden.sm\\:inline')?.textContent||modePill?.querySelector('.sm\\:hidden')?.textContent||modePill?.textContent||'').replace(/\s+/g,' ').trim();
    if(fullMode){const md=document.createElement('span');md.className='study-gear-chip is-mode';md.textContent=fullMode;metaWrap.appendChild(md);}
    if(metaWrap.children.length)heading.appendChild(metaWrap);
    pop.appendChild(heading);

    const grid=document.createElement('div');grid.className='study-gear-grid';pop.appendChild(grid);
    for(const [id,name,label] of gearItems){
      const b=document.createElement('button');b.type='button';b.dataset.bgp=id;b.className='study-gear-tile';b.title=label;b.setAttribute('aria-label',label);
      const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');b.appendChild(svg);replace(svg,name);
      const t=document.createElement('span');t.textContent=label;b.appendChild(t);grid.appendChild(b);
    }

    const zoom=document.getElementById('battle-q-zoom-slot');
    const home=zoom?.parentNode;
    if(zoom){
      const zoomSec=document.createElement('div');zoomSec.className='study-gear-section study-gear-zoom-sec';
      const zoomLbl=document.createElement('div');zoomLbl.className='study-gear-sec-label';zoomLbl.textContent='প্রশ্নের জুম';
      zoomSec.appendChild(zoomLbl);
      zoomSec.appendChild(zoom);
      pop.appendChild(zoomSec);
    }

    const cursorSec=document.createElement('div');cursorSec.className='study-gear-section study-gear-cursor-sec';
    const glass=document.createElement('button');
    glass.type='button';
    glass.className='study-gear-glass-btn';
    const gSvg=document.createElementNS('http://www.w3.org/2000/svg','svg');glass.appendChild(gSvg);replace(gSvg,'sparkle');
    const gLbl=document.createElement('span');gLbl.textContent='গ্লাস কার্সর';glass.appendChild(gLbl);
    const syncGlassState=()=>{
      const cur=window.PallaCursor?.getPrefs?.()||{};
      const isGlass=cur.preset==='framer-tag';
      glass.setAttribute('aria-pressed',isGlass?'true':'false');
      pop.querySelectorAll('[data-ct]').forEach(el=>el.setAttribute('aria-pressed',(el.dataset.ct===cur.tint)?'true':'false'));
    };
    glass.addEventListener('click',()=>{
      window.PallaCursor?.setPreset?.('framer-tag');
      setTimeout(syncGlassState,0);
    });
    cursorSec.appendChild(glass);

    const tints=document.createElement('div');tints.className='study-gear-tints';
    const tintLabel=document.createElement('span');tintLabel.className='study-gear-tint-label';tintLabel.textContent='কার্সর রঙ';tints.appendChild(tintLabel);
    const swatchRow=document.createElement('div');swatchRow.className='study-gear-swatches';
    for(const [name,col] of [['obsidian','#1e293b'],['teal','#10bfa5'],['violet','#7c3aed'],['sky','#0ea5e9']]){
      const b=document.createElement('button');b.type='button';b.dataset.ct=name;b.className='study-gear-swatch';b.title=name;b.setAttribute('aria-label','কার্সর রঙ '+name);b.style.setProperty('--swatch-col',col);b.style.backgroundColor=col;swatchRow.appendChild(b);
    }
    tints.appendChild(swatchRow);
    cursorSec.appendChild(tints);
    pop.appendChild(cursorSec);

    syncGlassState();
    document.body.appendChild(pop);btn.setAttribute('aria-expanded','true');
    const r=btn.getBoundingClientRect();pop.style.top=Math.max(8,Math.min(r.bottom+8,innerHeight-pop.offsetHeight-8))+'px';pop.style.right=Math.max(8,innerWidth-r.right)+'px';
    const close=()=>{if(home&&zoom)home.append(zoom);pop.remove();btn.setAttribute('aria-expanded','false');document.removeEventListener('pointerdown',outside,true);document.removeEventListener('keydown',escape,true);closeGear=null;};
    const outside=e=>{if(!pop.contains(e.target)&&!btn.contains(e.target))close();};
    const escape=e=>{if(e.key==='Escape'){e.preventDefault();e.stopPropagation();close();btn.focus();}};
    closeGear=close;document.addEventListener('pointerdown',outside,true);document.addEventListener('keydown',escape,true);
    pop.addEventListener('click',e=>{
      const tint=e.target.closest?.('[data-ct]');
      if(tint){window.PallaCursor?.setPreset?.('framer-tag');window.PallaCursor?.setTint?.(tint.dataset.ct);setTimeout(syncGlassState,0);return;}
      const b=e.target.closest?.('[data-bgp]');if(!b)return;
      const id=b.dataset.bgp;close();
      if(id==='toggle-chat-dock')window.PallaToggleBattleChatDock?.();
      else if(id==='cursor-iphone')window.PallaCursor?.setPreset?.('iphone-dark');
      else if(id==='cursor-native')window.PallaCursor?.setPreset?.('native');
      else document.getElementById(id)?.click();
    });
  }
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
    studyHeaders();
    refreshCompact();
    syncStudySidebar();
  }
  let scheduled=false;
  function flushControls(){
    // Keep a pending update when content arrives during kinetic scrolling.
    if (window.__pallaIsScrolling) {
      setTimeout(flushControls,120);
      return;
    }
    scheduled=false;
    refresh();
  }
  const schedule=()=>{
    if (scheduled) return;
    scheduled=true;
    requestAnimationFrame(flushControls);
  };
  // Observe insertion/replacement of controls only, not large educational datasets.
  function init(){
    document.querySelectorAll('svg[data-symbol]').forEach(svg=>replace(svg,svg.dataset.symbol));

    const badge = document.getElementById('answer-badge-style');
    if (badge) {
      const key = 'palla_answer_badge';
      const apply = () => { document.documentElement.dataset.answerBadge = badge.value; };
      try {
        const preference = localStorage.getItem(key);
        if (['soft','round','expressive'].includes(preference)) badge.value = preference;
      } catch {}
      apply();
      badge.addEventListener('change', () => {
        apply();
        try { localStorage.setItem(key, badge.value); } catch {}
      });
    }
    for (const select of document.querySelectorAll('#material-settings [data-icon-theme]')) {
      const theme = select.dataset.iconTheme;
      const key = 'palla_icon_weight_' + theme;
      const apply = () => document.documentElement.style.setProperty('--icon-' + theme, select.value);
      try {
        const value = localStorage.getItem(key);
        if ([...select.options].some(o => o.value === value)) select.value = value;
      } catch {}
      apply();
      select.addEventListener('change', () => {
        apply();
        try { localStorage.setItem(key, select.value); } catch {}
      });
    }
    refresh();
    document.addEventListener('pointerover',traceIcon,{passive:true});
    document.addEventListener('focusin',traceIcon);
    // Touch clicks arrive after the browser has resolved scrolling, pinch
    // and cancellation. No timer, synthetic click or interference with PTT.
    window.addEventListener('click',event=>{
      if (event.pointerType==='touch' || (!event.pointerType && event.detail && event.sourceCapabilities?.firesTouchEvents)) pressIcon(event);
    },{passive:true,capture:true});
    window.addEventListener('pointerdown',pressIcon,{passive:true,capture:true});
    window.addEventListener('keydown',pressIcon,{passive:true,capture:true});
    for (const type of ['pointerup','pointercancel','keyup']) {
      window.addEventListener(type,releaseIcon,{passive:true,capture:true});
    }
    window.addEventListener('blur',()=>{
      for (const icon of heldIcons.values()) iconAnimations.get(icon)?.cancel();
      heldIcons.clear();
    });
    document.getElementById('battle-gear-menu-btn')?.addEventListener('click',e=>openStudyGear(e.currentTarget));
    const battle=document.getElementById('view-battle');
    const syncDockH=()=>{
      if(!battle)return;
      const foot=battle.querySelector('.ex-foot');
      const h=foot&&foot.offsetHeight>0?Math.ceil(foot.offsetHeight):0;
      if(h>0)battle.style.setProperty('--battle-dock-h',h+'px');
    };
    if(battle&&typeof ResizeObserver==='function'){
      const ro=new ResizeObserver(syncDockH);
      const watchFoot=()=>{const f=battle.querySelector('.ex-foot');if(f){ro.disconnect();ro.observe(f);syncDockH();}};
      watchFoot();
      new MutationObserver(watchFoot).observe(battle,{childList:true,subtree:true});
    }
    window.addEventListener('resize',syncDockH,{passive:true});
    window.matchMedia('(min-width: 1024px)').addEventListener('change',schedule);
    if(battle)new MutationObserver(()=>{schedule();syncDockH();}).observe(battle,{attributes:true,attributeFilter:['class']});
    for(const id of ['sidebar','palla-bottom-nav','formula-hero-header','fl-top-chrome','gr-top-chrome','palla-qb-top-chrome','battle-top-hud','battle-stage-meta-right','battle-bottom-dock','battle-q-zoom-slot','battle-options-container','saved-quizzes-grid','full-open-rooms-list','home-open-rooms-list']){
      const node=document.getElementById(id);
      if (!node) continue;
      if (id==='saved-quizzes-grid' || id.endsWith('open-rooms-list')) {
        // A cloud update replaces cards, not headers. Decorating the new
        // buttons must not rescan all SVGs or recursively observe itself.
        new MutationObserver(()=>refreshLists(node)).observe(node,{childList:true});
        continue;
      }
      new MutationObserver(records=>{
        if(records.some(r=>Array.from(r.addedNodes).some(n=>n.nodeType===1&&!n.matches('.material-press,[data-ink-trace],.study-action-caption')&&!n.closest?.('svg'))))schedule();
      }).observe(node,{childList:true,subtree:true});
    }
  }
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init,{once:true});else init();
})();
