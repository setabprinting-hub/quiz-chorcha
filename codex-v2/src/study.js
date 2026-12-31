const bn = n=>String(n).replace(/\d/g,d=>'০১২৩৪৫৬৭৮৯'[d]);
const names={all:'সব',questions:'প্রশ্ন',formulas:'সূত্র',graphs:'গ্রাফ',flowcharts:'ফ্লো চার্ট'};
const routes={questions:'qbank',formulas:'formulas',graphs:'graphs',flowcharts:'flow'};
const subject={physics:'পদার্থবিজ্ঞান',chemistry:'রসায়ন',math:'উচ্চতর গণিত'};
function text(v){
 if(v==null)return '';
 if(Array.isArray(v))return v.map(text).filter(Boolean).join(' · ');
 if(typeof v==='object')return text(v.fullText??v.text??v.label??v.title??v.value??v.description??v.meaning??v.step);
 return String(v);
}
const clean=s=>text(s).replace(/\$|\{|\}/g,'').replace(/\\[a-z]+/gi,' ').replace(/\s+/g,' ').trim();
const key=s=>text(s).normalize('NFC').toLowerCase().replace(/[০-৯]/g,n=>n.charCodeAt(0)-2534);
const el=(tag,parent,content,cls)=>{
 const n=document.createElement(tag);
 if(cls)n.className=cls;
 if(content!=null)n.textContent=text(content);
 if(parent)parent.append(n);
 return n;
};
function button(parent,label,fn,cls){
 const b=el('button',parent,label,cls);
 b.type='button';b.onclick=fn;return b;
}
function sources(){
 return {questions:window.PallaQBankAPI?.getAll()||[],formulas:window.PallaFormulaAPI?.readerItems()||[],
  graphs:window.PallaGraphsAPI?.getAll()||[],flowcharts:window.PallaFlowAPI?.getAll()||[]};
}
function exams(q){
 return (Array.isArray(q.exams)&&q.exams.length?q.exams:[q.examSource||q.reference]).filter(Boolean).map(x=>
  typeof x==='object'?{name:text(x.institution),year:text(x.year),label:text(x.label)||text([x.institution,x.year])}:
  {name:text(x).split(/\s/)[0],year:text(x).match(/[০-৯0-9]{2,4}(?:[-–][০-৯0-9]{2,4})?/)?.[0]||'',label:text(x)});
}
const searchCache=new WeakMap();
function index(lists){
 const out=[];
 for(const [group,list] of Object.entries(lists))for(const item of list){
  const cached=searchCache.get(item);
  if(cached){out.push(cached);continue}
  const title=clean(item.stem||item.question||item.title||item.topic||item.root);
  const sub=subject[item.subject]||text(item.subject);
  const chapter=text(item.chapter||item.topic);
  const refs=exams(item);
  const type=group==='questions'?(item.type==='written'?'লিখিত':'MCQ'):'';
  const tags=[names[group],type,sub,chapter,...refs.map(x=>x.label)].filter(Boolean);
  const row={item,group,title,sub,chapter,type,refs,search:key([title,item.topic,item.latex,...tags,...refs.map(x=>x.name)])};
  out.push(row);searchCache.set(item,row);
 }
 return out;
}
export function createStudy(icon,go){
 const panel=el('dialog',document.body);panel.id='v2-library';
 panel.setAttribute('aria-label','পড়ার ঘর');
 const head=el('header',panel,null,'v2-row');
 const back=button(head,null,()=>{panel.classList.remove('reading');chosen?.focus()});
 back.innerHTML=icon('back');back.ariaLabel='ফলাফলে ফিরো';
 const query=el('input',head);query.type='search';query.placeholder='নাম, অধ্যায়, পরীক্ষা বা সাল';query.ariaLabel='লাইব্রেরিতে খোঁজো';
 const close=button(head,null,()=>panel.close());close.innerHTML=icon('close');close.ariaLabel='বন্ধ করো';
 const tabs=el('div',panel,null,'v2-tabs');
 const layout=el('div',panel,null,'v2-layout');
 const nav=el('div',layout,null,'v2-nav');
 const filters=el('div',nav,null,'v2-filters');
 const status=el('div',nav,null,'v2-row');
 const count=el('b',status);count.setAttribute('aria-live','polite');
 const advanced=button(status,'সব টুল',()=>jump(routes[group]));
 const results=el('div',nav,null,'v2-results');
 const detail=el('article',layout,null,'v2-detail');detail.tabIndex=-1;
 let group='all',rows=[],hits=[],chosen,seq=0,at=0, timer;
 function jump(route){panel.close();go(route)}
 function rich(parent,value){
  if(!text(value))return;
  el('div',parent,null,'v2-prose').innerHTML=window.PallaQBEngine.renderRichMathText(text(value));
 }
 function media(parent,m){
  if(!m)return;
  const html=window.PallaQBEngine.renderQuestionMediaHtml(m);
  if(!html)return;
  const fig=el('figure',parent);fig.innerHTML=html;
  if(parent.tagName==='BUTTON')return;
  const zoom=button(fig,'বড় করে দেখো',()=>{
   const enlarged=el('dialog',panel,null,'v2-zoom');
   button(enlarged,'বন্ধ করো',()=>enlarged.close());
   el('div',enlarged).innerHTML=html;
   enlarged.onclose=()=>enlarged.remove();enlarged.showModal();
  });zoom.className='v2-small';
  fig.firstElementChild.onclick=()=>zoom.click();
 }
 function read(row,source){
  chosen?.removeAttribute('aria-current');chosen=source;chosen?.setAttribute('aria-current','true');
  const {item:q,type,sub,chapter,group:g,refs}=row;
  detail.replaceChildren();
  el('small',detail,[type||names[g],sub,chapter,...refs.map(r=>r.label)]);
  if(g==='questions'){
   rich(detail,q.stem||q.question);media(detail,q.questionMedia);
   const opts=Array.isArray(q.options)?q.options:[];
   const buttons=[];
   const reveal=(picked)=>{
    buttons.forEach((b,i)=>{
     b.disabled=true;
     b.dataset.mark=i===q.correctIndex?'right':i===picked?'wrong':'other';
     const reason=opts[i]?.rationale||q.optionExplanations?.[i];
     if(reason)rich(b,reason);
    });
    const proof=el('section',null,null,'v2-proof');
    play.before(proof);
    proof.setAttribute('aria-live','polite');
    el('h3',proof,picked==null?'সমাধান':picked===q.correctIndex?'সঠিক উত্তর':'সঠিক উত্তর · '+'কখগঘঙ'[q.correctIndex]);
    const steps=q.solutionSteps?.length?q.solutionSteps:q.writtenSteps;
    const written=picked==null&&Array.isArray(steps)?steps.map(text).filter(Boolean):[];
    for(const step of written)rich(proof,step);
    if(picked==null)rich(proof,q.finalAnswer||q.writtenAnswer);
    const explanation=text(q.explanation);
    const compact=s=>s.replace(/\s+/g,'');
    if(compact(explanation)!==compact(written.join('')))rich(proof,explanation);
    media(proof,q.explanationMedia);
    if(q.shortcut)rich(proof,q.shortcut);
    if(q.twist)rich(proof,q.twist);
    button(proof,'আবার চেষ্টা করো',()=>read(row,source));
   };
   if(q.type==='written'){
    const pad=el('textarea',detail);pad.placeholder='নিজের সমাধান লিখে মিলিয়ে দেখো';pad.ariaLabel='তোমার সমাধান';
    const check=button(detail,'সমাধান দেখো',()=>{check.remove();reveal(null)},'v2-primary');
   }else if(![4,5].includes(opts.length)||!Number.isInteger(q.correctIndex)||q.correctIndex<0||q.correctIndex>=opts.length){
    el('p',detail,'এই প্রশ্নের উত্তর যাচাই করা দরকার।');
   }else{
    const groupEl=el('div',detail,null,'v2-choices');
    opts.forEach((opt,i)=>{
     const b=button(groupEl,null,()=>reveal(i));buttons.push(b);
     el('b',b,'কখগঘঙ'[i]);rich(b,opt);media(b,opt?.media);
    });
   }
   const play=el('div',detail,null,'v2-play');
   const size=el('select',play);size.ariaLabel='সেটে প্রশ্নের সংখ্যা';
   const total=hits.reduce((n,r)=>n+(r.group==='questions'),0);
   for(const n of [10,20,50])if(n<total)size.add(new Option(bn(n)+'টি',n));
   size.add(new Option('সব · '+bn(total),total));
   const start=live=>{
    const pool=[q];
    for(const r of hits){
     if(pool.length>=Number(size.value))break;
     if(r.group==='questions'&&r.item!==q)pool.push(r.item);
    }
    if(!pool.length)return;
    panel.close();window.PallaQBankAPI.launchFilteredExam(live,pool);
   };
   button(play,'সেট অনুশীলন',()=>start(false));button(play,'লাইভ রুম',()=>start(true));
  }else{
   el('h2',detail).innerHTML=window.PallaQBEngine.renderRichMathText(text(q.title)||row.title);
   if(g==='formulas'){
    const {readerLines,readerText}=window.PallaFormulaAPI;
    for(const eq of readerLines(text(q.latex))){
     const line=el('div',detail,null,'v2-equation');
     if(!window.katex){line.textContent=eq;continue}
     window.katex.render(eq,line,{displayMode:true,trust:false,throwOnError:false,strict:'ignore'});
    }
    const picture=window.PallaFormulaAPI.readerImage(q);
    if(picture)media(detail,/^\s*<svg/i.test(picture)?{svg:picture}:{imageUrl:picture});
    const variables=q.vars?.length?q.vars:q.variables;
    for(const v of Array.isArray(variables)?variables:[]){
     if(!v)continue;
     const [symbol,meaning,unit]=Array.isArray(v)?v:[v.symbol,v.meaning||v.name||text(v),v.unit];
     const line=el('p',detail,null,'v2-variable');
     if(symbol)readerText(el('b',line),text(symbol),'symbol');
     // Some chemistry labels pair raw formulae with a Bengali note.
     const parts=text(meaning).match(/^([^$\u0980-\u09ff]+[_^][^$\u0980-\u09ff]*?)\s*(\([^)]*[\u0980-\u09ff].*\))$/);
     if(parts){
      readerText(el('span',line),parts[1],'symbol');
      el('span',line,parts[2]);
     }else if(meaning)readerText(el('span',line),text(meaning));
     if(unit&&!/^[—– -]+$/.test(text(unit)))readerText(el('span',line),text(unit),'unit');
    }
    rich(detail,q.tip||q.shortcut);
   }else if(g==='graphs'){
    const svg=q.rawSvg||q.svg;
    media(detail,svg?{svg}:{imageUrl:window.PallaGraphsAPI.getDataUrl(q)});
    rich(detail,q.note);
   }else{
    const tree=window.PallaFlowEngine?.renderFlowTreeHtml(q,{compact:true});
    if(tree)el('div',detail,null,'v2-tree').innerHTML=tree;
    else for(const branch of [q.branches,q.groups].find(Array.isArray)||[])rich(detail,[branch.r||branch.reagent||branch.title,branch.p||branch.product||branch.label,branch.n||branch.note]);
   }
   button(detail,'বিস্তারিত খোলো',()=>{
    panel.close();
    if(g==='graphs'&&window.PallaGraphsAPI.focusGraph(q.id))return;
    if(g==='flowcharts'&&window.PallaFlowAPI.focusFlow(q.id)!==false)return;
    if(g==='formulas'&&window.PallaFormulaBridge?.deepLinkToFormula){
     const chapterKey=[q.subject||'physics',q.paper||'1',q.topic||''].join('__');
     window.PallaFormulaBridge.deepLinkToFormula(q.id,chapterKey,{label:'পড়ার ঘর'});
    }else go(routes[g]);
   },'v2-primary');
  }
  detail.scrollTop=0;
 }
 function more(){
  const block=document.createDocumentFragment();
  for(const row of hits.slice(at,at+24)){
   const b=button(block,null,()=>{read(row,b);panel.classList.add('reading');detail.focus({preventScroll:true})});
   el('small',b,[row.type||names[row.group],row.sub,row.refs[0]?.label]);el('span',b,row.title||row.chapter||names[row.group]);
  }
  at+=24;
  if(at<hits.length){const next=button(block,'আরও দেখো',()=>{next.remove();more()})}
  results.append(block);
 }
 const select={};
 const criteria={sub:'বিষয়',chapter:'অধ্যায়',type:'ধরন',university:'পরীক্ষা',year:'সাল'};
 for(const [k,name] of Object.entries(criteria)){
  const sel=select[k]=el('select',filters);sel.ariaLabel=name;
  sel.onchange=()=>{if(k==='sub')select.chapter.value='';paint()};
 }
 function paint(){
  const term=key(query.value.trim());
  let pool=rows.filter(r=>(group==='all'||group===r.group)&&(!term||r.search.includes(term)));
  for(const [k,name] of Object.entries(criteria)){
   const sel=select[k],v=sel.value,values=new Map();
   const exam=k==='university'||k==='year';
   function get(r){
    if(!exam)return [r[k]];
    return k==='university'?r.refs.map(x=>x.name):r.refs.filter(x=>!select.university.value||x.name===select.university.value).map(x=>x.year);
   }
   for(const r of pool)for(const x of new Set(get(r)))if(x)values.set(x,(values.get(x)||0)+1);
   sel.replaceChildren(new Option(name,''));
   for(const [x,n] of values)sel.add(new Option(x+' · '+bn(n),x));
   sel.hidden=!values.size;
   if(values.has(v)){sel.value=v;pool=pool.filter(r=>get(r).includes(v))}
  }
  hits=pool;at=0;results.replaceChildren();results.scrollTop=0;
  count.textContent=bn(hits.length)+'টি ফলাফল';advanced.hidden=group==='all';
  panel.classList.remove('reading');
  if(hits.length){
   more();read(hits[0],results.firstElementChild);
  }else detail.textContent='মিল পাওয়া যায়নি। অন্য শব্দ দিয়ে খুঁজে দেখো।';
 }
 function setTab(k){
  group=k;
  for(const s of Object.values(select))s.value='';
  for(const b of tabs.children)b.setAttribute('aria-pressed',b.dataset.key===group);
  paint();
 }
 for(const [k,label] of Object.entries(names))button(tabs,label,()=>setTab(k)).dataset.key=k;
 query.oninput=()=>{clearTimeout(timer);timer=setTimeout(paint,110)};
 panel.onclose=()=>{seq++;clearTimeout(timer);detail.replaceChildren();results.replaceChildren();rows=hits=[];chosen=null};
 panel.addEventListener('keydown',e=>e.stopPropagation());
 function refresh(lists){
  for(const [k,list] of Object.entries(lists)){
   const badge=document.querySelector('[data-total="'+k+'"]');
   if(badge)badge.textContent=k==='questions'?bn(list.filter(q=>q.type!=='written').length)+' MCQ · '+bn(list.filter(q=>q.type==='written').length)+' লিখিত':bn(list.length)+'টি';
  }
 }
 function hydrate(k,attempt=0){
  const current=++seq;
  const lists=sources();
  refresh(lists);
  if(panel.open){rows=index(lists);if(!attempt)setTab(k);else paint()}
  if(!lists.questions.length&&!window.PallaQBankAPI?.isUserCleared?.()&&attempt<30)setTimeout(()=>{if(current===seq)hydrate(k,attempt+1)},500);
 }
 const badges=new MutationObserver(()=>{if(!panel.open)refresh(sources())});
 for(const id of ['qbank','graphs','formulas','flow']){const badge=document.getElementById('sidebar-'+id+'-count');if(badge)badges.observe(badge,{childList:true})}
 window.PallaStore?.ready.then(()=>{if(!panel.open)hydrate('all')});
 return {open(k){query.value='';panel.showModal();hydrate(k);if(innerWidth>=760)query.focus()}};
}
