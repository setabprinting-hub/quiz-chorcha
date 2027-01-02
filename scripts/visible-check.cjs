// NODE_PATH points to the locally installed Playwright. Pass a preview folder or "live".
const {chromium} = require('playwright');
const fs = require('node:fs'), path = require('node:path'), http = require('node:http');
const {Script, SourceTextModule} = require('node:vm');
const assert = require('node:assert/strict');
const live = process.argv[2] === 'live', root = path.resolve(live ? '.' : process.argv[2]);
const dir = fs.mkdtempSync('/tmp/palla-check-');
const types = {html:'text/html',js:'application/javascript',css:'text/css',json:'application/json',svg:'image/svg+xml',woff2:'font/woff2',webmanifest:'application/manifest+json'};
const server = http.createServer((req,res)=>{
  const file = path.resolve(root, '.' + new URL(req.url,'http://localhost').pathname);
  if (!file.startsWith(root + '/') || !fs.statSync(file,{throwIfNoEntry:false})?.isFile()) return res.writeHead(404).end();
  res.setHeader('Content-Type',types[file.split('.').pop()] || 'application/octet-stream');
  fs.createReadStream(file).pipe(res);
});
const errors=[];
let fullscreen=Promise.resolve();
function syntax(){
  const html = fs.readFileSync(path.join(root,'palla.html'),'utf8');
  for(const [,attrs,source] of html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi)){
    const ref=attrs.match(/src="\.\/([^"]+)"/)?.[1];
    const js=ref ? fs.readFileSync(path.join(root,ref),'utf8') : source;
    if(/json/.test(attrs)) JSON.parse(js);
    else if(/module/.test(attrs.replace(/src="[^"]*"/,''))) new SourceTextModule(js);
    else new Script(js);
  }
}
async function verifyOffline(page,ctx,version){
  await page.waitForFunction(()=>!!navigator.serviceWorker.controller,null,{polling:400,timeout:60000});
  const missing=await page.evaluate(async version=>{
    const sw=await (await fetch('sw.js')).text();
    const urls=JSON.parse(sw.split('const PRECACHE_ASSETS = ')[1].split(';')[0]);
    const cache=await caches.open(version);
    return (await Promise.all(urls.map(async url=>await cache.match(url)?null:url))).filter(Boolean);
  }, version);
  assert.deepEqual(missing,[]);
  const oldLink=new URL('codex-v2/index.html?cb=offline#dashboard',page.url()).href;
  const restored=await ctx.newPage();
  await page.close();
  restored.on('pageerror',e=>errors.push(['offline',e.message]));
  restored.on('console',e=>{if(e.type()==='error')errors.push(['offline',e.text().slice(0,100),e.location().url.split('?')[0]])});
  const cdp=await ctx.newCDPSession(restored);
  await cdp.send('Emulation.setCPUThrottlingRate',{rate:4});
  try{
    await ctx.setOffline(true);
    // Keep the renderer's connectivity signal in sync with the offline network stack.
    await cdp.send('Network.overrideNetworkState',{offline:true,latency:0,downloadThroughput:0,uploadThroughput:0});
    await restored.goto(oldLink,{waitUntil:'domcontentloaded'});
    await restored.waitForURL('**/palla.html?cb=offline#dashboard',{waitUntil:'domcontentloaded'});
    assert.equal(await restored.evaluate(()=>navigator.onLine),false);
    await restored.waitForFunction(()=>window.PallaFormulaAPI?.getAll().length>0,null,{polling:400,timeout:60000});
    console.log('offline',version,'legacy link, shell, formulas OK');
  }finally{
    await restored.close();
    await ctx.setOffline(false);
  }
}
async function run(browser,url,width){
  const m=width===360;
  const ctx=await browser.newContext({viewport:{width,height:800},isMobile:m,hasTouch:m,deviceScaleFactor:m?2:1});
  const page=await ctx.newPage(), cdp=await ctx.newCDPSession(page);
  const wait=(ms=2100)=>page.waitForTimeout(ms);
  page.on('pageerror',e=>errors.push([width,e.message]));
  page.on('console',e=>{if(e.type()==='error')errors.push([width,e.text().slice(0,100)])});
  await cdp.send('Network.enable');
  await cdp.send('Network.setCacheDisabled',{cacheDisabled:true});
  await cdp.send('Emulation.setCPUThrottlingRate',{rate:4});
  console.log('opening',width);await page.bringToFront();await page.goto(url,{waitUntil:'domcontentloaded'});
  await page.waitForFunction(()=>window.PallaFormulaAPI?.getAll().length>0,null,{polling:350,timeout:60000});
  const version=await page.evaluate(async()=> (await (await fetch('sw.js')).text()).match(/palla-pwa-v\d+/)?.[0]);
  console.log(width,version);
  assert.equal(version,fs.readFileSync(path.join(root,'sw.js'),'utf8').match(/palla-pwa-v\d+/)[0]);
  const nav=v=>page.evaluate(v=>document.querySelector('[data-nav="'+v+'"]').click(),v);
  for(const theme of ['dark','light']){
    const prefix=width+'-'+theme;
    async function check(name){
      await wait();
      const overflow=await page.evaluate(()=>document.documentElement.scrollWidth-innerWidth);
      console.log(prefix,name,overflow);
      await page.screenshot({path:path.join(dir,prefix+'-'+name+'.png')});
      if(overflow>0)errors.push([prefix,name,'overflow',overflow]);
    }
    await page.evaluate(t=>document.documentElement.classList.toggle('light-mode',t==='light'),theme);
    if(await page.isVisible('#profile-modal'))await page.click('#close-profile-modal');
    if (process.env.PALLA_TRACE==='all') {
      // Keep one foreground renderer at a time. Continue after a strict
      // miss to capture comparable evidence on every screen and viewport.
      await wait(1200);
      for (const view of ['formulas','dashboard','qbank','flow']) {
        await nav(view);
        await wait(850);
        if (view==='formulas') await page.click('[data-formula-view=card]');
        await page.evaluate(()=>scrollTo({top:0,behavior:'instant'}));
        await wait(1400);
        assert(await page.locator('#view-'+view).isVisible());
        assert(await page.evaluate(()=>document.scrollingElement.scrollHeight>innerHeight));
        try {
          await require('./frame-check.cjs')(page,cdp,path.join(dir,prefix+'-'+view+'.json'));
        } catch(error) {
          if(error.message!=='Strict frame gate failed') throw error;
          errors.push([prefix,view,error.message]);
        }
      }
      await ctx.close();
      return;
    }
    await check('dashboard');
    if (!process.env.PALLA_TRACE && theme==='dark') {
      const range=page.locator('[data-db-range="30"]');
      await range.focus();
      await page.keyboard.down('Enter');
      const motion=await page.locator('#db-range-tabs').evaluate(group =>
        group.getAnimations({subtree:true}).filter(a=>a.id==='palla-neighbour')
          .map(a=>a.effect.getKeyframes()[1].translate));
      await page.keyboard.up('Enter');
      console.log(prefix,'spring',motion);
      assert.equal(motion.length,2);
      assert(motion[0].startsWith('-') && !motion[1].startsWith('-'));
      await wait(550);
      await page.emulateMedia({reducedMotion:'reduce'});
      await page.locator('[data-db-range="7"]').click();
      assert.equal(await page.evaluate(()=>document.getAnimations().filter(a=>a.id==='palla-neighbour').length),0);
      await page.emulateMedia({reducedMotion:'no-preference'});
      if (!m) {
        const quick=page.locator('.desk-shelf button:has(time)');
        const time=quick.locator('time');
        assert.match(await time.innerText(),/[AP]M$/);
        await quick.click();
        await page.selectOption('.desk-popup [data-desk-pref="clock"]','24');
        assert.doesNotMatch(await time.innerText(),/[AP]M$/);
        await page.selectOption('.desk-popup [data-desk-pref="clock"]','off');
        assert(!await time.isVisible());
        await page.selectOption('.desk-popup [data-desk-pref="clock"]','12');
        await check('clock');
        await page.selectOption('.desk-popup [data-desk-pref="shelf"]','hidden');
        assert(!await quick.isVisible());
        await page.locator('#sidebar-game-toggles-btn').click({timeout:8000});
        await page.selectOption('#material-settings [data-desk-pref="shelf"]','full');
        await page.keyboard.press('Escape');
        await quick.waitFor({state:'visible',timeout:5000});
        await page.evaluate(()=>document.getElementById('sidebar-scroll-body')?.scrollTo(0,0));
        assert.match(await time.innerText(),/[AP]M$/);
      }
    }
    if (!process.env.PALLA_TRACE) {
      await nav('saved-quizzes');
      await check('saved');
      const tools=page.locator('#view-saved-quizzes .collection-tools');
      const row=await tools.evaluate(el=>[...el.children].map(b=>{
        const r=b.getBoundingClientRect();return [r.left,r.right,r.top,r.height];
      }));
      assert.equal(row.length,3);
      assert(row.every(([x,right,y,h])=>x>=0 && right<=width && Math.abs(y-row[0][2])<1 && h>=44),'saved actions misaligned');
      assert(await page.locator('#import-quizzes-json-input').evaluate(el=>el.offsetWidth<=1));
      if(theme==='dark' && m){
        // Scroll from an actual button. No transient press should start even
        // when the browser takes ownership of the touch and cancels it.
        const box=await page.locator('#go-create-new-quiz-btn').boundingBox();
        const touch=(type,d)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:type==='touchEnd'?[]:[{x:box.x+20,y:box.y+20-d}]});
        await touch('touchStart',0);
        await wait(32);
        assert(await page.evaluate(()=>!document.querySelector('.material-press,.pgc-touch-ripple') &&
          !document.getAnimations().some(a=>/^palla-(icon-hold|neighbour)$/.test(a.id))));
        for(const d of [8,24,48,80])await touch('touchMove',d);
        await touch('touchEnd');
        await wait(400);
        assert(await tools.isVisible());
      }
      if(theme==='dark' && !m){
        const arrow=page.locator('#palla-glass-cursor .pgc-pointer-svg');
        await page.mouse.move(450,300);
        await page.mouse.move(680,315,{steps:10});
        await page.waitForFunction(()=>document.querySelector('.pgc-pointer-svg')?.parentElement.style.transform.includes('rotate('),null,{timeout:2500});
        await wait(750);
        assert(!await arrow.evaluate(el=>el.parentElement.style.transform.includes('rotate(')));
        await page.mouse.move(354,95);
      }
      await nav('flow');
      await page.waitForSelector('.flow-head h3',{timeout:18000});
      await check('flow');
      if (theme==='dark') {
        const preserved=await page.evaluate(()=>{
          const list=document.querySelector('#fl-list');
          const first=list.querySelector('[data-flow-id]');
          const count=list.querySelectorAll('[data-flow-id]').length;
          list.querySelector('#fl-load-more-btn').click();
          const rows=[...list.querySelectorAll('[data-flow-id]')];
          return first===rows[0] && rows.length===count+12 && new Set(rows.map(el=>el.dataset.flowId)).size===rows.length;
        });
        assert(preserved,'Appending flowcharts must retain existing boards and unique IDs');
      }
      for (const top of [1400,1050]) {
        await page.evaluate(top=>window.scrollTo({top,behavior:'instant'}),top);
        await wait(700);
      }
      const fold=page.locator('#palla-quick-dock.is-shown .pqd-fold');
      await fold.waitFor({timeout:7500});
      await check('dock');
      const gap=await page.evaluate(()=>{
        const left=document.querySelector('.pqd-inner').getBoundingClientRect();
        const right=document.querySelector('.pqd-up').getBoundingClientRect();
        const hit=document.elementFromPoint((left.right+right.left)/2,right.top+20);
        return [right.left-left.right, !!hit?.closest('#palla-quick-dock')];
      });
      console.log(prefix,'open gap',gap);
      assert(gap[0]>=14 && !gap[1]);
      await fold.click();
      assert(!await page.locator('#pqd-actions').isVisible());
      await check('folded');
      await fold.click();
      assert(await page.locator('#pqd-actions').isVisible());
      await page.click('#palla-quick-dock .pqd-up');
      await page.waitForFunction(()=>scrollY<=1,null,{timeout:6000});
      await nav('dashboard');
      await wait(500);
    }
    if (!m && !process.env.PALLA_TRACE) {
      const mode=await page.evaluate(()=>window.PallaDesktopSidebar.getMode());
      await page.evaluate(()=>window.PallaDesktopSidebar.setMode('hidden'));
      await check('wide');
      assert(await page.evaluate(()=>{
        const hero=document.querySelector('.day-welcome').getBoundingClientRect();
        const goal=document.querySelector('.day-goal').getBoundingClientRect();
        return document.querySelector('.day-intro #sb-inl-dash') &&
          Math.abs(hero.top-goal.top)<1 && goal.left>=hero.right && goal.right<=innerWidth;
      }), 'Dashboard layout changed when the sidebar was hidden');
      await page.evaluate(m=>window.PallaDesktopSidebar.setMode(m),mode);
    }
    if (!process.env.PALLA_TRACE && theme==='dark') {
      await nav('qbank');
      const badge=page.locator('#qbank-questions-list .pqb-opt-key').first();
      await badge.waitFor({timeout:18000});
      await check('badges');
      const anchor=page.locator('#qbank-questions-list .pqb-opt').first();
      await anchor.evaluate((el,m)=>{
        const flow=window.PallaFlowAPI.getAll().find(f=>f.groups?.length>=2 && f.groups.some(g=>g.subs.length>1));
        window.PallaQuickPeek.open(el,'flow',flow.id,'',{pinned:m});
      },m);
      await page.waitForSelector('#palla-qp-card .ft-arrow-line');
      await check('flow-preview');
      const aligned=await page.locator('#palla-qp-card .ft-arrow-line').evaluateAll((lines,m)=>
        lines.length>0 && lines.every(el=>{
          const line=el.getBoundingClientRect();
          const out=el.parentElement.nextElementSibling.getBoundingClientRect();
          return m ? line.height>=16 && line.width===2 && line.bottom<=out.top+1 :
            line.width>0 && Math.abs(line.bottom+line.top-out.top-out.bottom)<3 && Math.abs(line.right-out.left)<4;
        }),m);
      assert(aligned,'Flow preview arrows must reach their product');
      await page.evaluate(()=>window.PallaQuickPeek.close());
      const chip=page.locator('#qbank-questions-list [data-qp-kind="flow"]').first();
      if (await chip.count()) {
        await chip.evaluate(el=>el.scrollIntoView({block:'center',behavior:'instant'}));
        await wait(550);
        if (m) await chip.tap(); else await chip.hover();
        await page.waitForSelector('#palla-qp-card .ft-arrow-line',{timeout:5000});
        await check('flow-chip');
        await page.evaluate(()=>window.PallaQuickPeek.close());
        await page.evaluate(()=>window.scrollTo({top:0,behavior:'instant'}));
      }
      if (!m) {
        await page.locator('#qbank-open-add-drawer-btn').evaluate(el=>el.click());
        const input=page.locator('#pqb-drawer-bd textarea:visible').first();
        await input.hover();
        await input.click();
        assert.equal(await input.evaluate(el=>getComputedStyle(el).cursor),'text');
        await check('paste');
        const close=page.locator('#pqb-drawer-bd [data-close]').first();
        await close.hover();
        await page.waitForSelector('#palla-glass-cursor.is-visible .pgc-pointer-svg');
        await close.click();
      }
      for(const [style,radius] of [['soft','11px'],['round','50%'],['expressive',null],['soft','11px']]){
        await page.evaluate(style=>{
          const s=document.querySelector('#answer-badge-style');
          s.value=style;s.dispatchEvent(new Event('change',{bubbles:true}));
        },style);
        await wait(500);
        const result=await badge.evaluate(el=>[getComputedStyle(el).borderTopLeftRadius,getComputedStyle(el).clipPath]);
        console.log(prefix,style,...result);
        if(radius)assert.deepEqual(result,[radius,'none']);
        else assert.notEqual(result[1],'none');
      }
      await nav('dashboard');
    }

    if (!live && process.env.PALLA_STUDY) {
      await nav('graphs');
      await page.waitForSelector('.plot-window :is(svg,img)',{timeout:20000});
      await check('graphs');
      const count=await page.locator('.plot-window').count();
      const waiting=await page.locator('.plot-window[aria-busy]').count();
      console.log(prefix,'deferred',waiting,'of',count);
      assert(waiting>0 && waiting<count);
      const last=page.locator('.plot').last();
      await last.scrollIntoViewIfNeeded();
      await last.locator('.plot-window :is(svg,img)').first().waitFor({timeout:10000});
      assert.equal(await last.locator('footer button').count(),3);
    }
    // A native fullscreen window takes the foreground on macOS.
    const previous=fullscreen;
    let release;
    fullscreen=new Promise(resolve=>{release=resolve});
    await previous;
    try{
      await page.bringToFront();
      await nav('formulas');await wait();
      await page.click('[data-formula-view=card]');await check('cards');
      if(process.env.PALLA_TRACE){
        await require('./frame-check.cjs')(page,cdp,path.join(dir,prefix+'.json'));
        return;
      }
      if (theme==='dark') {
        const target=page.locator('.atlas [data-atlas-vars] > summary').first();
        // Center the disclosure outside the fixed shelf and mobile bottom bar.
        await target.evaluate(el=>el.scrollIntoView({block:'center',behavior:'instant'}));
        await wait(650);
        if(!m){
          await target.hover();
          await page.locator('.atlas-preview:not([hidden]) p').first().waitFor({timeout:6000});
          await check('preview');
        }
        await target.click();
        await page.locator('.atlas [data-atlas-vars][open] p').first().waitFor({timeout:6000});
        await target.click();
        await page.evaluate(()=>window.scrollTo(0,0));
        await wait(600);
      }
      await page.click('[data-formula-view=table]');await check('sheet');
      if(!m)assert(await page.evaluate(()=>{
        const r=document.querySelector('#desktop-expand-sidebar-btn').getBoundingClientRect();
        return !r.width||['#formula-filter-card button:not(.hidden)','th[data-col-key=serial]'].every(s=>{
          const b=document.querySelector(s)?.getBoundingClientRect();
          return !b||r.right<=b.left||r.left>=b.right||r.bottom<=b.top||r.top>=b.bottom;
        });
      }),'menu collision');
      await page.click('#formula-fullscreen-btn');await check('full');
      const trail=await page.locator('.fbc-seg').evaluateAll(nodes=>nodes.map(n=>[n.innerText,n.getBoundingClientRect().left,n.getBoundingClientRect().right]));
      console.log(prefix,trail);
      if(trail.length<4||trail.some(([,l,r])=>l<0||r>width||l===r))errors.push([prefix,'trail']);
      await page.click('[data-fbc-seg=topic]');
      const item=page.locator('[data-fbc-pick-topic]').last(), id=await item.getAttribute('data-fbc-pick-topic');
      await item.click();await check('jump');
      const y=await page.evaluate(id=>document.querySelector('[data-formula-id="'+CSS.escape(id)+'"]')?.getBoundingClientRect().top,id);
      console.log(prefix,'landing',y);
      if(!(y>=0&&y<800))errors.push([prefix,'jump',y]);
      await page.bringToFront();
      console.log('exit',prefix,await page.locator('#formula-fs-exit-btn').evaluate(el=>{
        const r=el.getBoundingClientRect(),stack=el.closest('#formula-chrome-stack');
        return [r.x,r.y,document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)?.closest('button')?.id,
                stack?.className,stack?.dataset.jumpHeld,window.Scrollinger?.jumpHidden];
      }));
      await page.click('#formula-fs-exit-btn',{noWaitAfter:true,timeout:12000});
      await page.waitForFunction(()=>!document.documentElement.classList.contains('formula-fullscreen-mode'));
    }finally{release()}
    await nav('dashboard');await wait();
    if(m){
      const touch=(type,x)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:x?[{x,y:390}]:[]});
      await touch('touchStart',5);
      const positions=[];
      for(const x of [32,70,110,155,225,275]){
        await touch('touchMove',x);await wait(100);
        positions.push(await page.locator('#sidebar').evaluate(el=>el.getBoundingClientRect().left));
      }
      await touch('touchEnd');await check('swipe');
      console.log('drawer',positions);
      if(positions.at(-1)-positions[0]<195)errors.push([prefix,'swipe']);
      await page.click('#close-sidebar-btn');
    }
  }
  if(!live && process.env.PALLA_OFFLINE) await verifyOffline(page,ctx,version);
}
(async()=>{
  console.log(dir);syntax();
  if(!live) await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  const base=live?'https://setabprinting-hub.github.io/quiz-chorcha/':'http://127.0.0.1:'+server.address().port+'/';
  const browser=await chromium.launch({channel:'chrome',headless:false});
  try{
    const verify=w=>run(browser,base+'palla.html?cb='+Date.now(),w).catch(e=>{
      console.error(w,e.message.slice(0,480));errors.push([w,e.stack.slice(0,500)]);
    });
    if(process.env.PALLA_TRACE) for (const width of [360,1280]) await verify(width);
    else await Promise.all([360,1280].map(verify));
    assert.deepEqual(errors,[]);
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1}).finally(()=>server.close());
