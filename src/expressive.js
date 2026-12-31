// Quiz Chorcha 3x. Keep the engine's live DOM nodes and listeners, including PTT.
(() => {
  'use strict';
  const by = id => document.getElementById(id);
  const view = by('view-battle'), board = view?.querySelector('.canvas-board');
  if (!board) return;
  const root = document.documentElement, studio = by('layout-studio-modal');
  const names = {q:'প্রশ্ন', figure:'চিত্র', a:'অপশন', timer:'সময়', score:'স্কোর', hint:'ইঙ্গিত', chat:'চ্যাট'};
  const presets = {
    auto:['অটো',12,12,12], learn:['শেখা',12,6,6], battle:['ব্যাটেল',4,8,4],
    lab:['ল্যাব',6,12,6], focus:['ফোকাস',5,7,5], review:['রিভিউ',12,12,12]
  };
  const narrow = matchMedia('(max-width: 759px)');
  const storage = 'palla.expressive.1';
  const defaults = () => ({preset:'auto',dock:'bottom',radius:26,tone:'rose',order:Object.keys(names),sizes:{},chat:false,hint:false});
  let live=false;
  let config = defaults(), selected='q', hasFigure=false, long=false, step=0, hints=[];
  try {
    const saved=JSON.parse(localStorage.getItem(storage));
    if (saved && Object.hasOwn(presets,saved.preset) && Object.keys(names).every(k=>saved.order.includes(k))) Object.assign(config,saved);
  } catch {}
  function el(tag,cls,parent) {
    const node=document.createElement(tag);
    node.className=cls;
    parent.append(node);
    return node;
  }
  function button(parent,icon,label,action) {
    const b=el('button','ex-key',parent);
    b.type='button'; b.title=label; b.setAttribute('aria-label',label);
    b.append(document.createElementNS('http://www.w3.org/2000/svg','svg'));
    window.PallaDrawIcon(b.firstChild,icon);
    if(action)b.addEventListener('click',action);
    return b;
  }
  const foot=el('div','ex-foot',view);
  const tools=el('div','ex-tools',foot);
  const menu=el('div','ex-menu',foot);
  menu.hidden=true;
  const panels={
    q:by('battle-question-card'),a:by('battle-options-shell'),figure:by('battle-question-image-wrap'),
    timer:el('div','ex-clock',board),score:by('live-scoreboard-strip'),
    hint:el('div','ex-hint',board),chat:el('div','ex-chat',board)
  };
  const bar=by('battle-timer-bar-wrap'),num=by('battle-timer-num');
  const barHome=bar.parentNode, numHome=num.parentNode;
  const chatForm=by('battle-live-chat-input').parentNode.parentNode,chatHome=chatForm.parentNode;
  const editor=el('section','ex-editor',studio.querySelector('.overflow-y-auto'));
  editor.parentNode.prepend(editor);

  function move(node,parent,before=null){
    if(node.parentNode!==parent)parent.insertBefore(node,before);
  }
  function span(k) {
    const p=config.preset, [,q,a,f]=presets[p];
    const split=p==='auto' && (hasFigure || long || root.classList.contains('canvas-split'));
    const w={q:split?5:q,a:split?7:a,figure:split?5:f,score:8,timer:4,hint:6,chat:6};
    return config.sizes[k]?.w || w[k];
  }
  function arrange(){
    const {preset,dock,radius,tone}=config;
    if (root.dataset.exTone !== tone) {
      window.pallaBeginThemeSwap?.();
      root.dataset.exTone=tone;
    }
    root.style.setProperty('--ex-r',radius+'px');
    board.dataset.preset=preset;
    const split=!narrow.matches && !Object.keys(config.sizes).length &&
      (preset==='auto' && span('q')<12 || preset==='focus'||preset==='battle');
    board.classList.toggle('ex-split',split);
    board.classList.toggle('ex-media',hasFigure);
    foot.dataset.dock=dock;
    const clockInGrid=!!config.sizes.timer || preset==='lab';
    move(bar,clockInGrid?panels.timer:barHome,clockInGrid?null:numHome);
    move(num,clockInGrid?panels.timer:numHome,clockInGrid?null:by('battle-timer-spacer'));
    panels.timer.hidden=!clockInGrid;
    move(panels.score,dock==='grid'?board:foot,dock==='grid'?null:tools);
    move(chatForm,config.chat?panels.chat:chatHome);
    panels.chat.hidden=!config.chat;
    panels.hint.hidden=live||!config.hint;
    config.order.forEach((key,i)=>{
      const panel=panels[key], size=config.sizes[key];
      panel.dataset.tile=key;
      panel.style.order=i;
      panel.style.setProperty('--span',span(key));
      panel.style.setProperty('--tile-height',size?.h?size.h+'px':'auto');
      panel.classList.toggle('ex-sized',!!size?.h);
      if(key==='figure')move(panel,board);
    });

    chat.setAttribute('aria-pressed',String(config.chat));
    hint.setAttribute('aria-pressed',String(!live&&config.hint));
  }
  function save(){
    try {localStorage.setItem(storage,JSON.stringify(config));} catch {}
    arrange();preview();
  }
  function togglePanel(key){
    config[key]=!config[key];save();
    if(config[key]){
      panels[key].scrollIntoView({block:'nearest'});
      if(key==='chat')by('battle-live-chat-input').focus({preventScroll:true});
    }
  }
  const chat=button(tools,'chat','চ্যাট',()=>togglePanel('chat'));
  button(tools,'mic','চেপে কথা বলুন · Space').classList.add('ptt-hold-btn');
  const fab=button(tools,'plus','কুইজ টুলস',()=>openMenu(menu.hidden));
  fab.classList.add('ex-fab');
  const hint=button(tools,'sparkle','ধাপে ধাপে ইঙ্গিত',()=>live?window.PallaToggleBattleChatDock?.():togglePanel('hint'));
  button(tools,'sliders','লেআউট স্টুডিও',()=>by('battle-layout-studio-btn').click());
  function openMenu(show){
    menu.hidden=!show;
    window.PallaDrawIcon(fab.firstChild,show?'close':'plus');
    fab.setAttribute('aria-expanded',String(show));
    if(show)menu.firstChild.focus();
  }
  for(const [icon,label,id] of [['settings','সেটিংস ও জুম','battle-gear-menu-btn'],['palette','থিম','palette-open-battle-btn'],['keyboard','শর্টকাট','battle-shortcuts-btn'],['panel','চ্যাট ও রিঅ্যাকশন','toggle-chat-dock']]){
    const b=button(menu,icon,label,()=>{
      openMenu(false);
      if(id==='toggle-chat-dock')window.PallaToggleBattleChatDock();
      else by(id).click();
    });
    b.append(label);
  }
  document.addEventListener('pointerdown',e=>{if(!menu.hidden&&!foot.contains(e.target))openMenu(false);},{passive:true});
  document.addEventListener('keydown',e=>{
    if(!menu.hidden&&e.key==='Escape'){e.preventDefault();e.stopPropagation();openMenu(false);fab.focus();}
  },true);
  new MutationObserver(()=>{
    if(view.classList.contains('hidden'))openMenu(false);
  }).observe(view,{attributes:true,attributeFilter:['class']});
  const hintText=el('p','',panels.hint);
  const more=button(panels.hint,'next','পরের ইঙ্গিত',()=>{step++;showHint();});
  function showHint(){
    hintText.textContent=(step+1)+' / '+hints.length+'  ·  '+hints[step];
    more.disabled=step>=hints.length-1;
  }
  window.PallaExpressive={question(length,media,provided,isLive){
    live=isLive;
    hint.title=live?'চ্যাট ও রিঅ্যাকশন':'ধাপে ধাপে ইঙ্গিত';
    hint.setAttribute('aria-label',hint.title);
    window.PallaDrawIcon(hint.firstChild,live?'panel':'sparkle');
    fields.hint.parentElement.hidden=tiles.hint.hidden=live;
    if(live&&selected==='hint')selected='q';
    fields.tile.querySelector('[value=hint]').disabled=live;
    if(!root.matches('.shanto-mode,.canvas-quietMotion')&&!matchMedia('(prefers-reduced-motion: reduce)').matches)
      board.animate([{opacity:.4,translate:'0 7px'},{opacity:1,translate:'0 0'}],{duration:250,easing:'cubic-bezier(.34,.8,.34,1)'});

    long=length>145;hasFigure=media;step=0;
    hints=[provided].flat().filter(s=>typeof s==='string'&&s.trim());
    if(!hints.length)hints=[media?'চিত্রের চিহ্ন ও দিকগুলো মিলিয়ে নাও।':'কী নির্ণয় করতে হবে, আগে চিহ্নিত করো।','প্রদত্ত তথ্যগুলো লিখে একক মিলিয়ে নাও।','উত্তরটি আনুমানিক মান বা মাত্রা দিয়ে যাচাই করো।'];
    showHint();arrange();preview();
  }};
  editor.innerHTML='<strong>কুইজ চর্চা 3x · লেআউট ল্যাব</strong><div class="ex-presets"></div><p>সাজাতে টেনে সরান। কোণা টেনে মাপ বদলান।</p><div class="ex-map"></div><div class="ex-adjust"></div>';
  const group=editor.querySelector('.ex-presets'),map=editor.querySelector('.ex-map'),adjust=editor.querySelector('.ex-adjust');
  for(const [key,[title]] of Object.entries(presets)){
    const b=el('button','',group);b.type='button';b.dataset.exPreset=key;
    const thumb=el('span','ex-thumb',b);
    const patterns={auto:[12,6,6,12],learn:[12,6,6,6,6],lab:[6,6,12,4,8],battle:[4,8,4,4,4,12],focus:[5,7,5,7,5,7],review:[12,12,12]};
    for(const n of patterns[key])el('i','',thumb).style.gridColumn='span '+n;
    b.append(title);
    b.onclick=()=>{
      config={...defaults(),tone:config.tone,radius:config.radius,preset:key,hint:['learn','review'].includes(key),chat:key==='lab'};
      if(key==='lab')config.order=['q','figure','a','timer','chat','score','hint'];
      studio.querySelector('[data-layout-opt="optionGridMode"][data-layout-val="'+(key==='review'?'list':'grid')+'"]').click();
      save();
      notify(title+' লেআউট সেভ হয়েছে');
    };
  }
  const status=el('output','ex-status',editor);
  status.setAttribute('role','status');
  let dismiss;
  function notify(text) {
    status.textContent=text;
    clearTimeout(dismiss);
    dismiss=setTimeout(()=>status.textContent='',1800);
  }
  const fields={}, sharedFields={};
  function select(key,label,values,change){
    const row=el('label','',adjust);row.append(label);
    const s=fields[key]=el('select','',row);
    for(const [v,l] of Object.entries(values))s.add(new Option(l,v));
    s.onchange=()=>{
      change(s.value);save();
      if(key!=='tile')notify(label+' সেভ হয়েছে');
    };
    if (key==='tone'||key==='radius') {
      const copy=row.cloneNode(true);
      by('material-settings').append(copy);
      const control=sharedFields[key]=copy.querySelector('select');
      control.onchange=()=>{change(control.value);save();};
    }
  }
  function resize(w,h){
    config.sizes[selected]={w,h};
    if(selected==='score')config.dock='grid';
    if(['chat','hint'].includes(selected))config[selected]=true;
  }
  select('tile','বক্স',names,v=>selected=v);
  select('order','অবস্থান',Object.fromEntries(config.order.map((_,i)=>[i,i+1])),v=>{
    config.order.splice(config.order.indexOf(selected),1);config.order.splice(+v,0,selected);
    resize(span(selected),config.sizes[selected]?.h);
  });
  select('width','কলাম',Object.fromEntries(Array.from({length:10},(_,i)=>[i+3,(i+3)+' / 12'])),v=>resize(+v,config.sizes[selected]?.h));
  select('height','উচ্চতা',{0:'অটো',96:'96 px',160:'160 px',240:'240 px',320:'320 px',480:'480 px'},v=>resize(span(selected),+v));
  select('dock','লাইভ স্কোর',{bottom:'নিচে',left:'বাম কোণে',right:'ডান কোণে',grid:'গ্রিডে'},v=>config.dock=v);
  select('radius','কোণা',{12:'কম',20:'মাঝারি',26:'গোল',32:'বেশি গোল'},v=>config.radius=+v);
  select('tone','রং',{rose:'মেরুন',mint:'পুদিনা',violet:'বেগুনি'},v=>config.tone=v);
  select('chat','চ্যাট',{off:'বন্ধ',on:'খোলা'},v=>config.chat=v==='on');
  select('hint','ইঙ্গিত',{off:'বন্ধ',on:'খোলা'},v=>config.hint=v==='on');
  select('theme','থিম',{dark:'অন্ধকার',light:'আলো'},v=>document.querySelector('[data-preset-theme="'+v+'"]').click());
  const tiles={};
  for(const [key,label] of Object.entries(names)){
    const tile=tiles[key]=el('button','',map);tile.type='button';tile.dataset.part=key;tile.append(label);
    el('i','',tile);
    tile.onclick=()=>{selected=key;preview();};
    tile.onpointerdown=e=>{
      if(e.button!==0)return;
      const x=e.clientX,y=e.clientY,unit=map.clientWidth/12,grip=e.target!==tile;
      const initial=span(key),height=config.sizes[key]?.h||160;
      tile.classList.add("m-drag");tile.setPointerCapture(e.pointerId);selected=key;
      let target=null;
      tile.onpointermove=ev=>{
        if(grip){
          const w=Math.min(12,Math.max(3,initial+Math.round((ev.clientX-x)/unit)));
          const h=[96,160,240,320,480].reduce((a,b)=>Math.abs(b-height-(ev.clientY-y)*4)<Math.abs(a-height-(ev.clientY-y)*4)?b:a);
          resize(w,h);preview();
        }else{
          tile.style.transform='translate('+(ev.clientX-x)+'px,'+(ev.clientY-y)+'px)';
          tile.style.zIndex=2;
          target=document.elementsFromPoint(ev.clientX,ev.clientY).find(n=>n.dataset.part&&n!==tile)?.dataset.part;
        }
      };
      tile.onlostpointercapture=()=>{
        tile.classList.remove("m-drag");
        const before=Object.values(tiles).map(n=>n.getBoundingClientRect());
        tile.onpointermove=null;tile.style.transform='';tile.style.zIndex='';
        if(target){
          const order=config.order,i=order.indexOf(key),j=order.indexOf(target);
          [order[i],order[j]]=[order[j],order[i]];
          resize(span(key),config.sizes[key]?.h);
        }
        save();
        if(target&&!root.matches('.shanto-mode,.canvas-quietMotion')&&!matchMedia('(prefers-reduced-motion:reduce)').matches)
          Object.values(tiles).forEach((n,i)=>{
            const r=n.getBoundingClientRect();
            n.animate([{translate:(before[i].x-r.x)+'px '+(before[i].y-r.y)+'px'},{translate:'0 0'}],{duration:500,easing:'cubic-bezier(.38,1.21,.22,1)'});
          });
      };
    };
  }
  function preview(){
    for(const b of group.children)b.setAttribute('aria-pressed',String(b.dataset.exPreset===config.preset));
    config.order.forEach((key,i)=>{
      const b=tiles[key];b.style.order=i;b.style.gridColumn='span '+span(key);
      b.style.minHeight=Math.max(48,(config.sizes[key]?.h||0)/5)+'px';
      b.setAttribute('aria-pressed',String(key===selected));
    });
    const values={...config,tile:selected,order:config.order.indexOf(selected),width:span(selected),height:config.sizes[selected]?.h||0,theme:root.classList.contains('light-mode')?'light':'dark',chat:config.chat?'on':'off',hint:config.hint?'on':'off'};
    for(const [k,s] of Object.entries(fields))s.value=values[k];
    for(const [k,s] of Object.entries(sharedFields))s.value=values[k];
  }
  studio.addEventListener('click',e=>{
    if(e.target.closest('#canvas-reset,[data-layout-preset]')){
      config=defaults();save();
    }
  });
  new MutationObserver(()=>{if(!studio.classList.contains('hidden'))preview();}).observe(studio,{attributes:true,attributeFilter:['class']});
  let previousSplit=root.classList.contains('canvas-split');
  new MutationObserver(()=>{
    const next=root.classList.contains('canvas-split');
    if(previousSplit!==next){previousSplit=next;arrange();preview();}
  }).observe(root,{attributes:true,attributeFilter:['class']});
  narrow.addEventListener('change',arrange);
  arrange();preview();
})();
