/* Desktop study shelf. All launch targets are existing navigation controls. */
(() => {
  const wide=matchMedia('(min-width:1024px)'),root=document.documentElement;
  function el(tag,parent,cls,text){
    const n=document.createElement(tag);
    if(cls)n.className=cls;
    if(text!=null)n.textContent=text;
    parent.append(n);return n;
  }
  function action(parent,icon,name,fn,label=false){
    const b=el('button',parent,'desk-key');b.type='button';b.setAttribute('aria-label',name);
    if(icon){
      const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');
      b.append(svg);window.PallaDrawIcon(svg,icon);
    }
    if(label)el('span',b,'',name);
    b.onclick=fn;return b;
  }
  function read(k,fallback){try{return JSON.parse(localStorage.getItem('palla.desk.'+k))??fallback}catch{return fallback}}
  function write(k,v){try{localStorage.setItem('palla.desk.'+k,JSON.stringify(v));return true}catch{return false}}
  const apps=new Map();
  for(const n of document.querySelectorAll('#sidebar [data-nav]')){
    if(n.dataset.nav==='admin')continue;
    apps.set(n.dataset.nav,{n,label:n.querySelector('.truncate')?.textContent.trim()||n.innerText.trim()||n.dataset.nav});
  }
  let pins=read('pins',['dashboard','formulas','qbank','saved-quizzes']);
  if(!Array.isArray(pins))pins=[];
  pins=pins.filter(k=>apps.has(k)).slice(0,6);
  const desk=el('div',document.body,'palla-desktop'),shelf=el('nav',desk,'desk-shelf');
  shelf.setAttribute('aria-label','ডেস্কটপ শেলফ');
  const popup=el('section',desk,'desk-popup');popup.hidden=true;
  const reader=el('aside',desk,'desk-reader');reader.hidden=true;reader.setAttribute('aria-label','সূত্র পাঠক');
  let owner=null;
  function dismiss(){
    popup.hidden=true;owner?.setAttribute('aria-expanded','false');owner=null;
  }
  function open(b){
    const same=owner===b;dismiss();if(same)return false;
    popup.replaceChildren();popup.hidden=false;owner=b;b.setAttribute('aria-expanded','true');return true;
  }
  const launcher=action(shelf,'launcher','অ্যাপ লঞ্চার',()=>{
    if(!open(launcher))return;
    const query=el('input',popup,'desk-query');query.placeholder='অ্যাপ খুঁজুন';query.setAttribute('aria-label',query.placeholder);
    const grid=el('div',popup,'desk-apps');
    const message=el('small',popup,'desk-note');message.setAttribute('role','status');
    function populate(){
      grid.replaceChildren();
      for(const [key,{label}] of apps){
        if(!(key+' '+label).toLowerCase().includes(query.value.trim().toLowerCase()))continue;
        const item=el('div',grid,'desk-item');
        action(item,key,label,()=>go(key),true);
        const pinned=pins.includes(key);
        const pin=action(item,'pin',(pinned?'পিন সরান · ':'পিন করুন · ')+label,()=>{
          if(!pinned&&pins.length>=6){message.textContent='ছয়টি পিন আছে। আগে একটি সরান।';return}
          pins=pinned?pins.filter(x=>x!==key):[...pins,key];write('pins',pins);
          renderPins();populate();grid.querySelector('[data-pin="'+key+'"]')?.focus();
        });
        pin.dataset.pin=key;pin.setAttribute('aria-pressed',String(pinned));
      }
      message.textContent=grid.children.length?'শেলফে পিন · '+pins.length+' / 6':'কোনো বিভাগ মেলেনি';
    }
    query.oninput=populate;
    query.onkeydown=e=>{if(e.key==='Enter')grid.querySelector('button')?.click()};
    populate();query.focus();
  });
  const pinnedBar=el('div',shelf,'desk-pins');
  function go(k){dismiss();apps.get(k)?.n.click()}
  function renderPins(){
    const current = root.dataset.workspaceView || 'dashboard';
    if (pins.length !== pinnedBar.childElementCount || pins.some((k,i)=>pinnedBar.children[i].dataset.app!==k)) {
      pinnedBar.replaceChildren();
      for (const k of pins) action(pinnedBar,k,apps.get(k).label,()=>go(k)).dataset.app=k;
    }
    for (const b of pinnedBar.children) {
      if (b.dataset.app === current) b.setAttribute('aria-current','page');
      else b.removeAttribute('aria-current');
    }
  }
  const book=action(shelf,'book','বই পড়ুন',()=>reader.hidden?openReader():closeReader(),true);
  const quick=action(shelf,'sliders','দ্রুত সেটিংস',()=>{
    if(!open(quick))return;
    el('strong',popup,'','দ্রুত সেটিংস');
    const options=el('div',popup,'desk-apps desk-shortcuts');
    for(const [name,icon,id] of [['আলো ও অন্ধকার','palette','palla-dm-toggle'],['গেম কন্ট্রোল','settings','sidebar-game-toggles-btn'],['কীবোর্ড','keyboard','battle-shortcuts-btn']]){
      action(options,icon,name,()=>{dismiss();document.getElementById(id)?.click()},true);
    }
    addShelfSettings(el('div',popup,'desk-apps'));
    el('small',popup,'desk-note','শেলফ লুকালে সাইডবারের গেম কন্ট্রোল থেকে আবার দেখাতে পারবেন।');
    options.firstChild.focus();
  });
  // Keep the controls reachable from Game Controls even with the shelf hidden.
  const settings = document.getElementById('material-settings');
  const shelfChoices = {
    shelf:['নিচের শেলফ', [['full','সম্পূর্ণ'],['mini','ছোট'],['hidden','লুকানো']]],
    clock:['ঘড়ির সময়', [['12','১২ ঘণ্টা'],['24','২৪ ঘণ্টা'],['off','ঘড়ি লুকান']]]
  };
  const prefs = {shelf:read('shelf',read('mini',false)?'mini':'full'),clock:read('clock','12')};
  const time = el('time',quick);
  let clockId;
  function clock() {
    clearTimeout(clockId);
    time.hidden = prefs.clock === 'off';
    if (time.hidden || desk.hidden || shelf.hidden || document.hidden || prefs.shelf==='mini') return;
    const now = new Date(), hour = now.getHours(), twelve = prefs.clock==='12';
    const pad = n => String(n).padStart(2,'0').replace(/[0-9]/g,d=>'০১২৩৪৫৬৭৮৯'[d]);
    time.textContent = pad(twelve ? (hour%12 || 12) : hour) + ':' + pad(now.getMinutes())
      + (twelve ? (hour<12?' AM':' PM') : '');
    time.dateTime = String(hour).padStart(2,'0')+':'+String(now.getMinutes()).padStart(2,'0');
    clockId = setTimeout(clock,60000 - Date.now()%60000);
  }
  function applyShelf(){
    desk.classList.toggle('desk-mini',prefs.shelf==='mini');
    shelf.hidden = prefs.shelf==='hidden';
    root.toggleAttribute('data-shelf-hidden',shelf.hidden);
    clock();
  }
  function addShelfSettings(parent){
    for(const [key,[name,items]] of Object.entries(shelfChoices)){
      const row=el('label',parent,'desk-pref',name);
      const select=el('select',row);
      select.dataset.deskPref=key;
      for(const [value,label] of items) select.add(new Option(label,value));
      select.value=prefs[key];
      select.onchange=()=>{
        prefs[key]=select.value;
        write(key,select.value);
        for(const other of document.querySelectorAll('[data-desk-pref="'+key+'"]')) other.value=select.value;
        applyShelf();
        if(shelf.hidden && popup.contains(select)){
          dismiss();
          document.getElementById('sidebar-game-toggles-btn')?.focus({preventScroll:true});
        }
      };
    }
  }
  if(settings) addShelfSettings(settings);
  applyShelf();
  document.addEventListener('visibilitychange',clock);
  document.addEventListener('pointerdown',e=>{if(!popup.hidden&&!popup.contains(e.target)&&!owner?.contains(e.target))dismiss()},{passive:true});
  document.addEventListener('keydown',e=>{
    if(e.key==='Escape'&&(!popup.hidden||(!reader.hidden&&desk.contains(e.target)))){
      e.stopPropagation();e.preventDefault();
      if(owner){const b=owner;dismiss();b.focus()}else closeReader();
    }
  },true);
  const top=el('div',reader,'desk-tools');
  const toc=action(top,'menu','সূচি',()=>{index.hidden=!index.hidden;toc.setAttribute('aria-expanded',String(!index.hidden));if(!index.hidden)search.focus()});
  el('strong',top,'','সূত্র পাঠক');
  const mark=action(top,'saved-quizzes','বুকমার্ক',()=>{
    if(!current)return;
    const key='mark.'+profile+'.'+current.id;
    if(!write(key,!read(key,false)))return warn();
    updateMark();if(!index.hidden)filter();
  });
  const split=action(top,'cols','পাশাপাশি পড়ুন',()=>{
    setSplit(!desk.classList.contains('desk-split'));
    write('split',desk.classList.contains('desk-split'));
  });
  action(top,'close','পাঠক বন্ধ',closeReader);
  const layout=el('div',reader,'desk-layout'),index=el('div',layout,'desk-index');
  const search=el('input',index,'desk-query');search.placeholder='শিরোনাম বা অধ্যায়';search.setAttribute('aria-label',search.placeholder);
  const subject=el('select',index);subject.setAttribute('aria-label','বিষয়');
  let onlyMarked=false;
  const marks=action(index,'saved-quizzes','শুধু বুকমার্ক',()=>{onlyMarked=!onlyMarked;marks.setAttribute('aria-pressed',String(onlyMarked));filter()},true);
  const list=el('div',index,'desk-list');
  const page=el('article',layout,'desk-paper');page.tabIndex=0;
  const toolbar=el('div',reader,'desk-tools');
  const prev=action(toolbar,'back','আগের সূত্র',()=>turn(-1));
  const counter=el('span',toolbar,'desk-counter');counter.setAttribute('aria-live','polite');
  const next=action(toolbar,'next','পরের সূত্র',()=>turn(1));
  let size=Number(read('font',20))||20;
  function font(d){size=Math.min(32,Math.max(16,size+d));page.style.fontSize=size+'px';write('font',size)}
  action(toolbar,null,'A−',()=>font(-2),true);action(toolbar,null,'A+',()=>font(2),true);
  action(toolbar,'palette','কাগজের রং',()=>{
    const v=({auto:'cream',cream:'night',night:'auto'})[page.dataset.paper]||'auto';
    page.dataset.paper=v;write('paper',v);
  });
  page.dataset.paper=read('paper','auto');
  let items=[],current,profile,results=[];
  function setSplit(v){
    desk.classList.toggle('desk-split',v);root.classList.toggle('desk-reading-side',v);
    split.setAttribute('aria-pressed',String(v));index.hidden=v;toc.setAttribute('aria-expanded',String(!v));
  }
  function closeReader(){
    if(reader.hidden)return;
    reader.hidden=true;setSplit(false);book.setAttribute('aria-pressed','false');
    current=null;page.replaceChildren();book.focus({preventScroll:true});
  }
  function warn(){counter.textContent='সেভ হয়নি'}
  function updateMark(){mark.setAttribute('aria-pressed',String(!!read('mark.'+profile+'.'+current.id,false)))}
  function filter(){
    const q=search.value.trim().toLowerCase();
    results=items.filter(f=>(!subject.value||f.subject===subject.value)&&(!onlyMarked||read('mark.'+profile+'.'+f.id,false))&&
      (f.title+' '+f.topic+' '+f.latex).toLowerCase().includes(q));
    list.replaceChildren();
    if(!results.length)el('p',list,'','কোনো সূত্র মেলেনি');
    let shown=0;
    function more(){
      for(const f of results.slice(shown,shown+50)){
        const b=el('button',list,'desk-entry',f.title||'সূত্র');b.dataset.entry=f.id;
        if(f===current)b.setAttribute('aria-current','page');
        b.onclick=()=>{display(f);if(desk.classList.contains('desk-split'))toc.click();page.focus()};
      }
      shown+=50;
      if(shown<results.length){const b=el('button',list,'desk-entry','আরও দেখুন');b.onclick=()=>{b.remove();more()}}
    }
    more();list.scrollTop=0;
  }
  subject.onchange=search.oninput=filter;
  function turn(n){const i=items.indexOf(current)+n;if(items[i])display(items[i])}
  page.onkeydown=e=>{if(e.target===page&&['ArrowRight','ArrowLeft'].includes(e.key)){e.preventDefault();turn(e.key==='ArrowRight'?1:-1)}};
  function display(f){
    current=f;write('position.'+profile,f.id);updateMark();
    const i=items.indexOf(f);
    counter.textContent=(i+1)+' / '+items.length;prev.disabled=i===0;next.disabled=i===items.length-1;
    list.querySelector('[aria-current]')?.removeAttribute('aria-current');
    list.querySelector('[data-entry="'+CSS.escape(String(f.id))+'"]')?.setAttribute('aria-current','page');
    page.replaceChildren();page.scrollTop=0;
    const rich=window.PallaFormulaAPI.readerText;
    el('small',page,'',f.topic);rich(el('h2',page),f.title||'সূত্র');
    const math=(target,s,block=false)=>{
      if(!window.katex){target.textContent=s;return}
      try{window.katex.render(String(s),target,{throwOnError:true,trust:false,displayMode:block,output:'htmlAndMathml'})}
      catch{target.textContent=s}
    };
    for(const eq of window.PallaFormulaAPI.readerLines(f.latex))math(el('div',page,'desk-equation'),eq,true);
    const url=window.PallaFormulaAPI.readerImage(f);
    if(url){const img=el('img',page);img.alt=f.title;img.onerror=()=>img.hidden=true;img.src=url}
    for(const row of f.vars||[]){
      if(!Array.isArray(row))continue;
      const line=el('p',page,'desk-var');
      rich(el('b',line),String(row[0]||''),'symbol');
      const detail=el('span',line);
      rich(detail,String(row[1]||''));
      if(row[2]&&!/^[—– -]*$/.test(row[2]))rich(el('span',detail,'desk-unit'),String(row[2]),'unit');
    }
    if(f.tip)rich(el('p',page,'desk-tip'),f.tip);
    const label=el('label',page,'desk-notes','নিজের নোট · এই ডিভাইসে');
    const note=el('textarea',label);note.rows=3;note.placeholder='এখানে লিখুন…';
    const noteKey='note.'+profile+'.'+f.id;note.value=read(noteKey,'');
    page.scrollTop=0;
    note.oninput=()=>{if(!write(noteKey,note.value))warn()};
  }
  async function openReader(){
    dismiss();reader.hidden=false;book.setAttribute('aria-pressed','true');setSplit(!!read('split',false));font(0);
    page.textContent='সূত্র খুলছি…';toc.focus();
    await window.PallaStore?.ready;
    if(reader.hidden)return;
    const api=window.PallaFormulaAPI;
    items=api?.readerItems()?.filter(f=>f.id&&f.latex)||[];
    if(!items.length){page.textContent='সূত্র পাওয়া যায়নি। সূত্র ভান্ডার খুলে আবার চেষ্টা করুন।';return}
    profile=api.readerProfile();search.value='';onlyMarked=false;marks.setAttribute('aria-pressed','false');
    subject.replaceChildren(new Option('সব বিষয়',''));
    for(const key of new Set(items.map(f=>f.subject).filter(Boolean)))subject.add(new Option(({physics:'পদার্থবিজ্ঞান',chemistry:'রসায়ন',math:'গণিত'})[key]||key,key));
    const id=read('position.'+profile,null);
    display(items.find(f=>f.id===id)||items[0]);filter();
  }
  function sync(){
    desk.hidden=!wide.matches||['battle','lobby','victory'].includes(root.dataset.workspaceView);
    dismiss();if(desk.hidden||(!reader.hidden&&!desk.classList.contains('desk-split')))closeReader();
    if(!desk.hidden)renderPins();
    clock();
  }
  // Don't leave one player's notes visible after switching profiles.
  const avatar=document.getElementById('sidebar-username');
  if(avatar)new MutationObserver(()=>{
    if(!reader.hidden&&profile!==window.PallaFormulaAPI?.readerProfile())closeReader();
  }).observe(avatar,{childList:true,characterData:true,subtree:true});
  wide.addEventListener('change',sync);
  new MutationObserver(sync).observe(root,{attributes:true,attributeFilter:['data-workspace-view']});
  sync();
})();
