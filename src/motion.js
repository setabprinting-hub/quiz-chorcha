/* Shared motion primitives for the quiz and the interaction gallery. */
(() => {
  const root=document.documentElement, reduced=matchMedia('(prefers-reduced-motion:reduce)');
  const quiet=()=>reduced.matches||root.matches('.shanto-mode,.canvas-quietMotion');
  const ns='http://www.w3.org/2000/svg';
  const path=(parent,stroke,width)=>{
    const p=document.createElementNS(ns,'path');
    Object.entries({fill:'none',stroke,'stroke-width':width,'stroke-linecap':'round','stroke-linejoin':'round'}).forEach(([k,v])=>p.setAttribute(k,v));
    parent.append(p);return p;
  };
  const bar=document.getElementById('battle-timer-bar'), ring=document.getElementById('edge-circular-ring');
  if(bar){
    const svg=document.createElementNS(ns,'svg');
    svg.setAttribute('aria-hidden','true');bar.append(svg);
    const track=path(svg,'var(--m-track)',5), active=path(svg,'currentColor',6);
    const arc=ring&&path(ring.parentNode,'currentColor',5);
    let width=0,visible=false,circular=false,frame=0,phase=0,last=0;
    const observe=new IntersectionObserver(entries=>{
      for(const item of entries)if(item.target===bar)visible=item.isIntersecting;else circular=item.isIntersecting;
      schedule();
    });
    observe.observe(bar);if(ring)observe.observe(ring);
    new ResizeObserver(([entry])=>{width=entry.contentRect.width;schedule()}).observe(bar);
    function schedule(){if(!frame)frame=requestAnimationFrame(draw)}
    // Each period is identical. Construct four relative cubic segments once
    // per animation frame, then repeat without resampling every 9 pixels.
    function linearPath(length, period) {
      if (!length) return '';
      if (!period) return 'M3 8h'+length;
      const k=2*Math.PI/period, a=3*k+phase;
      const y=2.55*Math.sin(a), slope=2.55*Math.cos(a);
      const levels=[y,slope,-y,-slope], step=period/4;
      const cubic=(i,h,to,derivative)=>{
        const dy=to-levels[i];
        return 'c'+[h/3,levels[(i+1)%4]*k*h/3,2*h/3,dy-derivative*k*h/3,h,dy]
          .map(n=>n.toFixed(4)).join(' ');
      };
      const cycle=levels.map((_,i)=>cubic(i,step,levels[(i+1)%4],levels[(i+2)%4]));
      const n=Math.floor(length/step), tail=length-n*step;
      let d='M3 '+(8+y)+cycle.join('').repeat(Math.floor(n/4))+cycle.slice(0,n%4).join('');
      if(tail>0.0001)d+=cubic(n%4,tail,2.55*Math.sin(a+k*length),2.55*Math.cos(a+k*length));
      return d;
    }
    let lastTrack='';
    function draw(now){
      frame=0;
      if(!visible&&!circular)return;
      const fraction=Math.max(0,Math.min(1,Number(bar.dataset.remaining??1)));
      const type=root.dataset.wave||'music', wave=type!=='line';
      const moving=wave&&fraction>0&&!quiet()&&!root.hasAttribute('data-light-motion')&&root.classList.contains('canvas-movingWave')&&!bar.matches('[data-phase=paused],[data-phase=manual]');
      if(moving)phase=(phase+Math.min(now-last,50)*.0019)%(2*Math.PI);
      last=now;
      if(visible&&width>7){
        const length=(width-6)*fraction;
        active.setAttribute('d',linearPath(length,wave?(type==='wide'?72:38):0));
        const line=length+13<width-3?'M'+(length?length+13:3)+' 8 H'+(width-3):'';
        if(lastTrack!==line){track.setAttribute('d',line);lastTrack=line}
      }
      if(circular&&ring){
        ring.style.opacity=wave?'0':'';
        arc.style.stroke=ring.style.stroke||ring.getAttribute('stroke');
        let d='';
        if(wave&&fraction)for(let i=0;i<=Math.ceil(128*fraction);i++){
          const a=Math.min(fraction,i/128)*Math.PI*2,r=34+1.8*Math.sin(a*9+phase);
          d+=(i?'L':'M')+(40+r*Math.cos(a)).toFixed(2)+' '+(40+r*Math.sin(a)).toFixed(2);
        }
        arc.setAttribute('d',d);
      }
      if(moving)schedule();
    }
    new MutationObserver(schedule).observe(root,{attributes:true,attributeFilter:['class','data-wave','data-light-motion']});
    new MutationObserver(schedule).observe(bar,{attributes:true,attributeFilter:['data-remaining','data-phase']});
    reduced.addEventListener('change',schedule);
  }

  const studio=document.querySelector('#layout-studio-modal .overflow-y-auto');
  if(studio){
    const editor=studio.querySelector('.ex-editor'), view=document.getElementById('canvas-settings').parentElement;
    const controls=view.nextElementSibling, advanced=document.getElementById('studio-advanced-details');
    const sections=[editor,view,...controls.firstElementChild.children,advanced];
    const labels=['সাজান','প্রিভিউ','অপশন','বার','ব্যাখ্যা','লেখা','কার্ড','টাইমার','মাপ','কীবোর্ড','আরও'];
    const nav=document.createElement('nav');nav.className='m-sections';nav.setAttribute('aria-label','স্টুডিও বিভাগ');
    studio.prepend(nav);
    sections.forEach((s,i)=>{
      s.classList.add('m-panel');
      const b=document.createElement('button');b.textContent=labels[i];b.type='button';nav.append(b);
      b.onclick=()=>{
        if(s===advanced)advanced.open=true;
        const top=studio.scrollTop+s.getBoundingClientRect().top-studio.getBoundingClientRect().top-nav.offsetHeight-8;
        studio.scrollTo({top,behavior:quiet()?'instant':'smooth'});
        for(const item of nav.children)item.setAttribute('aria-pressed',String(item===b));
        nav.scrollLeft+=b.getBoundingClientRect().left-nav.getBoundingClientRect().left-(nav.clientWidth-b.offsetWidth)/2;
      };
    });
    nav.firstChild.setAttribute('aria-pressed','true');
    controls.firstElementChild.className='m-stack';
    const select=document.createElement('select');
    select.innerHTML='<option value="music">মিউজিক</option><option value="wide">দীর্ঘ ঢেউ</option><option value="line">সরল রেখা</option>';
    const label=document.createElement('label');label.append('টাইমার রেখা',select);
    sections[7].prepend(label);
    try{select.value=localStorage.getItem('qcWave')||'music'}catch{}
    root.dataset.wave=select.value;
    select.onchange=()=>{root.dataset.wave=select.value;try{localStorage.setItem('qcWave',select.value)}catch{}};
    document.querySelector('#canvas-reset')?.addEventListener('click',()=>{select.value='music';select.onchange()});
    for(const b of studio.querySelectorAll('.layout-seg-btn'))b.parentElement.classList.add('m-connected');
  }
  for(const g of document.querySelectorAll('.pv-seg-group,.m-standard')){
    const items=Array.from(g.children);
    const events=['pointerup','pointercancel','blur'];
    const reset=()=>{
      items.forEach(b=>b.style.removeProperty('--share'));
      for(const ev of events)window.removeEventListener(ev,reset);
    };
    for(const [i,b] of items.entries()){
      b.addEventListener('pointerdown',event=>{
        if(event.pointerType==='touch'||b.disabled||items.length<2||quiet())return;
        const near=[items[i-1],items[i+1]].filter(Boolean);
        b.style.setProperty('--share',1.15);
        near.forEach(n=>n.style.setProperty('--share',1-.15/near.length));
        for(const ev of events)window.addEventListener(ev,reset,{once:true});
      });
    }
  }
})();
document.getElementById('battle-links')?.addEventListener('click',function(){this.hidePopover()});
