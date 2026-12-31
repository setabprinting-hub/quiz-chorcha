import {createStudy} from './study.js';
const marks={
 down:'M6 9l6 6 6-6',
 search:'M17 17l5 5 M19 10.5a8.5 8.5 0 1 1-17 0 8.5 8.5 0 1 1 17 0',
 palette:'M13 22a10 10 0 1 1 9-10q0 4-5 4h-3q-2 0-1 2l1 2q.6 2-1 2ZM6 11h.1M9 7h.1M14 6h.1M18 10h.1',
 bolt:'M14 2 4 14h7l-1 8 10-13h-7Z',next:'M4 12h16m-7-7 7 7-7 7',up:'M5 19 18 6M6 6h12v12',
 battle:'M3 3l4 1 13 14-2 2L4 7zm12 17 5-5M3 20l6-6M3 15l5 5m6-11 5-5 2-1-1 4-4 4',
 bank:'M5 5q7-6 14 0v14q-7 6-14 0Zm0 1q7 6 14 0M5 12q7 6 14 0',
 graph:'M3 3v18h18M6 15l5-6 4 3 6-8',flow:'M9 2h6v6H9zM2 16h6v6H2zm14 0h6v6h-6zM12 8v4M5 16v-4h14v4',
 formula:'M19 6V3H5l8 9-8 9h14v-3',bookmark:'M5 5q0-3 3-3h8q3 0 3 3v17l-7-5-7 5Z',
 close:'M6 6l12 12M18 6 6 18',back:'M20 12H4m7-7-7 7 7 7',book:'M12 6Q7 3 2 5v15q5-2 10 1 5-3 10-1V5q-5-2-10 1v15',
 grid:'M3 3h7v7H3zm11 0h7v7h-7zM3 14h7v7H3zm11 0h7v7h-7z',
 moon:'M20 16A9 9 0 0 1 8 4a9 9 0 1 0 12 12Z',sun:'M17 12a5 5 0 1 1-10 0 5 5 0 0 1 10 0M12 1v2m0 18v2M1 12h2m18 0h2M4 4l1 1m14 14 1 1M4 20l1-1M19 5l1-1'
};
function icon(k){
 return '<svg aria-hidden="true" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.15" stroke-linecap="round" stroke-linejoin="round"><path d="'+marks[k]+'"/></svg>';
}
const root=document.documentElement;
const go=view=>document.querySelector('#sidebar [data-nav="'+view+'"]')?.click();
const $=s=>document.querySelector(s);
const action=(id,name)=>'<button aria-label="'+name+'" title="'+name+'" data-action="'+id+'">'+icon(id)+'</button>';
document.querySelectorAll('[data-symbol]').forEach(i=>i.innerHTML=icon(i.dataset.symbol));
const bar=document.createElement('nav');
bar.id='v2-bar';
bar.setAttribute('aria-label','পড়ার সরঞ্জাম');
bar.innerHTML='<button data-action="start">'+icon('grid')+' <b>পড়ার ঘর</b></button><button class="v2-search" data-library="all">'+icon('search')+'সবখানে খোঁজো <kbd>⌘ K</kbd></button>'+action('moon','আলো বদলাও')+action('palette','থিম ও রং');
const switches=document.createElement('div');
switches.className='v2-switches';
const contexts=[
 {views:['qbank','formulas','graphs','flow'],labels:['প্রশ্ন','সূত্র','গ্রাফ','ফ্লো']},
 {views:['home','rooms','saved-quizzes'],labels:['ব্যাটেল','রুম','সেভ করা']},
 {views:['profiles','history'],labels:['প্রোফাইল','ইতিহাস']}
];
bar.firstElementChild.after(switches);
$('#app-main').prepend(bar);
let previous;
function showTools(view){
 if(previous===view)return;
 previous=view;
 const set=contexts.find(x=>x.views.includes(view));
 switches.replaceChildren();
 if(!set)return;
 set.views.forEach((v,i)=>{
  const b=document.createElement('button');
  b.type='button';b.textContent=set.labels[i];
  b.setAttribute('aria-pressed',String(view===v));
  b.onclick=()=>{if(view!==v)go(v)};
  switches.append(b);
 });
}
const library=createStudy(icon,go);
function sync(){
 const light=root.classList.contains('light-mode');
 const mode=bar.querySelector('[data-action=moon]');
 if(mode.dataset.light!==String(light)){mode.dataset.light=light;mode.innerHTML=icon(light?'moon':'sun')}
 const view=root.dataset.workspaceView;
 showTools(view);
 bar.hidden=!view||['dashboard','battle','victory','lobby'].includes(view);
}
new MutationObserver(sync).observe(root,{attributes:true,attributeFilter:['class','data-workspace-view']});
sync();
document.addEventListener('click',e=>{
 const b=e.target.closest('[data-library],[data-action]');
 if(!b)return;
 if(b.dataset.library)library.open(b.dataset.library);
 if(b.dataset.action==='start')go('dashboard');
 if(b.dataset.action==='palette')$('#palette-open-mobile-btn')?.click();
 if(b.dataset.action==='moon')$('[data-preset-theme="'+(root.classList.contains('light-mode')?'dark':'light')+'"]')?.click();
});
document.addEventListener('keydown',e=>{
 if(!(e.metaKey||e.ctrlKey)||e.key.toLowerCase()!=='k'||root.dataset.workspaceView==='battle')return;
 if(document.querySelector('dialog[open],.fixed[id$="-modal"]:not(.hidden)'))return;
 e.preventDefault();library.open('all');
},true);
