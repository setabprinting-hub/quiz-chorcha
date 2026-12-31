/* Repository-owned UI regression harness. Usage: node scripts/verify-rebuild.cjs
 * Set PALLA_PLAYWRIGHT_PATH to installed Playwright if not resolvable from repo.
 * PALLA_SHOTS: screenshot directory; PALLA_WIDTHS: comma-separated widths.
 * Fresh browser contexts; no production writes or authenticated actions. */
const { createServer } = require('node:http');
const { readFile, mkdir, writeFile } = require('node:fs/promises');
const path = require('node:path');
const assert = require('node:assert/strict');
const root = path.resolve(__dirname, '..');
const { chromium } = require(process.env.PALLA_PLAYWRIGHT_PATH || 'playwright');
const dir = process.env.PALLA_SHOTS || path.join(root, 'audit_artifacts', 'rebuild');
const types = {'.html':'text/html; charset=utf-8','.js':'text/javascript','.css':'text/css','.json':'application/json','.svg':'image/svg+xml','.png':'image/png','.woff2':'font/woff2','.webmanifest':'application/manifest+json'};
const views = ['dashboard','home','rooms','saved-quizzes','qbank','flow','formulas','graphs','profiles','history','admin','battle','lobby','victory'];
const safeViews = ['dashboard','home','rooms','saved-quizzes','qbank','flow','formulas','graphs','profiles','history'];
const server = createServer(async (req,res) => {
  try {
    const name = decodeURIComponent(new URL(req.url,'http://localhost').pathname);
    const full = path.resolve(root, '.' + (name === '/' ? '/palla.html' : name));
    if (!full.startsWith(root + path.sep)) { res.writeHead(403); return res.end(); }
    const body = await readFile(full);
    res.writeHead(200, {'Content-Type':types[path.extname(full)] || 'application/octet-stream','Cache-Control':'no-store'}); res.end(body);
  } catch { res.writeHead(404); res.end(); }
});
(async()=>{
  await mkdir(dir,{recursive:true});
  const oldAudit=await readFile(path.join(root,'scripts','ui_audit_loop.py'),'utf8');
  const geometry=oldAudit.split('AUDIT_JS = r"""')[1].split('"""')[0].trim();
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  const base = 'http://127.0.0.1:' + server.address().port;
  let browser;
  const report = { checks: [], errors: [] };
  try {
    browser = await chromium.launch({channel:'chrome', headless:false});
    const widths = (process.env.PALLA_WIDTHS || '1280,360').split(',').map(Number);
    for (const width of widths) {
      const mobile=width<768, height=800;
      const context=await browser.newContext({viewport:{width,height},isMobile:mobile,hasTouch:mobile,deviceScaleFactor:mobile?2:1,serviceWorkers:'block'});
      if(process.env.PALLA_STUDY_TEST==='1') await context.addInitScript(()=>{
        // Simulate the retired layout in an isolated browser only.
        localStorage.setItem('qc3x_game_prefs',JSON.stringify({pcLayoutPreset:'dock-right',optionGridMode:'list',topHudMode:'side',soundEnabled:false,_layoutV3:true,_fsV2:true,_optLockV1:true,_optLockV2:true,_headerFixV1:true,_uiPolishV3:true,_uiPolishV4:true}));
        localStorage.setItem('palla_live_layout_v2',JSON.stringify({version:2,presetId:'classic',optionsMode:'stack'}));
      });
      const page=await context.newPage();
      await page.addLocatorHandler(page.locator('#profile-modal'),async()=>page.click('#close-profile-modal'));
      page.on('pageerror',e=>report.errors.push({width,message:e.message}));
      if(mobile){const cdp=await context.newCDPSession(page); await cdp.send('Emulation.setCPUThrottlingRate',{rate:4});}
      await page.goto(base+'/palla.html',{waitUntil:'domcontentloaded'});
      await page.waitForFunction(()=>typeof window.showView==='function' || typeof window.switchView==='function' || !!window.PallaQBankAPI,{},{timeout:30000}).catch(()=>{});
      await page.waitForFunction(()=>window.PallaQBankAPI?.getAll()?.length>=1420 && window.PallaFormulaAPI?.getAll()?.length>=1024, {}, {timeout:30000}).catch(()=>{});
      const inventory=await page.evaluate(()=>Array.from(document.querySelectorAll('[id^="view-"]')).map(e=>e.id.slice(5)));
      for(const v of views) assert(inventory.includes(v),'Missing view '+v);
      const counts=await page.evaluate(()=>({formulaManifest:window.__PALLA_MANIFEST__?.totalFormulas,qbank:window.__PALLA_DEFAULT_QBANK_META__,qbEngine:!!window.PallaQBEngine}));
      assert(counts.qbEngine,'Question bank engine missing');
      assert.equal(counts.formulaManifest,1024,'Canonical formula count');
      assert.equal(counts.qbank.total,1420,'Canonical QBank count');
      report.checks.push({width,inventory,counts});
      if(process.env.PALLA_DESK_TEST==='1'){
        const shelf=page.locator('.desk-shelf');
        if(width>=1024){
          await shelf.getByRole('button',{name:'অ্যাপ লঞ্চার'}).click();
          await page.locator('[data-pin=graphs]').click();
          await page.keyboard.press('Escape');
          assert(await shelf.locator('[data-app=graphs]').isVisible());
          const book=shelf.getByRole('button',{name:'বই পড়ুন'});
          await book.click();
          const reader=page.locator('.desk-reader');
          await reader.locator('.katex').first().waitFor();
          await reader.getByRole('button',{name:'পরের সূত্র'}).click();
          await reader.getByRole('button',{name:'বুকমার্ক',exact:true}).click();
          await reader.locator('textarea').fill('QA note');
          await reader.getByRole('button',{name:'শুধু বুকমার্ক'}).click();
          assert.equal(await reader.locator('.desk-entry').count(),1);
          await reader.getByRole('button',{name:'পাশাপাশি পড়ুন'}).click();
          assert(await page.evaluate(()=>document.querySelector('#app-main').getBoundingClientRect().right<=document.querySelector('.desk-reader').getBoundingClientRect().left));
          await reader.getByRole('button',{name:'পাঠক বন্ধ'}).click();
          await book.click();
          assert.equal(await reader.locator('textarea').inputValue(),'QA note');
          await reader.getByRole('button',{name:'পাঠক বন্ধ'}).click();
          report.checks.push({width,action:'Shelf, pins, reader, notes, bookmarks and split view',pass:true});
        }else{
          assert(await shelf.isHidden());
          const delta=await page.evaluate(()=>{
            const bounds=s=>document.querySelector(s).getBoundingClientRect();
            const a=bounds('#mobile-avatar-preview'),b=bounds('#mobile-profile-btn'),c=bounds('.pbn-center .pbn-ico'),d=bounds('#palla-bottom-nav');
            return [Math.abs(a.top+a.bottom-b.top-b.bottom)/2,a.left-b.left,c.top-d.top];
          });
          assert(delta[0]<=1&&delta[1]>=6&&delta[2]>=0,JSON.stringify(delta));
          report.checks.push({width,action:'Avatar spacing and battle icon containment',delta});
        }
      }
      for(const light of [false,true]){
        await page.evaluate(value=>document.documentElement.classList.toggle('light-mode',value),light);
        for(const view of (process.env.PALLA_FAST==='1'?[]:safeViews)){
          await page.evaluate(v=>{const b=document.querySelector('[data-nav="'+v+'"]');if(b)b.click();else if(window.showView)window.showView(v);window.scrollTo(0,0);},view);
          await page.waitForTimeout(550);
          const state=await page.evaluate(v=>{const el=document.getElementById('view-'+v);return {visible:!!el&&getComputedStyle(el).display!=='none'&&el.getBoundingClientRect().height>0,overflow:Math.max(0,document.documentElement.scrollWidth-innerWidth),title:document.title};},view);
          report.checks.push({width,theme:light?'light':'dark',view,...state});
          if(!state.visible||state.overflow>2)report.errors.push({width,view,theme:light?'light':'dark',message:JSON.stringify(state)});
          if(width<768){
            const headerIssues=await page.evaluate(()=>{
              const h=document.getElementById('mobile-top-header');if(!h)return[];
              const hr=h.getBoundingClientRect();if(hr.top< -2||hr.bottom<=0)return[];
              const items=Array.from(h.querySelectorAll('button,.palla-logo-badge')).filter(e=>{const r=e.getBoundingClientRect(),cs=getComputedStyle(e);return r.width>5&&r.height>5&&cs.display!=='none'&&cs.visibility!=='hidden';});
              const bugs=[];
              for(let i=0;i<items.length;i++){
                const a=items[i],r=a.getBoundingClientRect();if(r.left< -1||r.right>innerWidth+1)bugs.push({kind:'HEADER_CLIP',element:a.id||a.className});
                for(let j=i+1;j<items.length;j++){const b=items[j];if(a.contains(b)||b.contains(a))continue;const q=b.getBoundingClientRect(),ox=Math.min(r.right,q.right)-Math.max(r.left,q.left),oy=Math.min(r.bottom,q.bottom)-Math.max(r.top,q.top);if(ox>2&&oy>2)bugs.push({kind:'HEADER_OVERLAP',a:a.id||a.className,b:b.id||b.className,ox:Math.round(ox)});}
              }return bugs;
            });
            for(const bug of headerIssues)report.errors.push({width,view,theme:light?'light':'dark',...bug});
          }
          if(['dashboard','qbank','formulas','flow','graphs'].includes(view)){
            const scan=await page.evaluate('('+geometry+')('+JSON.stringify(view)+')');
            report.checks.push({width,theme:light?'light':'dark',view,geometry:scan.bugs});
            for(const bug of scan.bugs)report.errors.push({width,theme:light?'light':'dark',view,...bug});
          }
          if(['dashboard','qbank','formulas','flow','graphs'].includes(view))await page.screenshot({path:path.join(dir,width+'-'+(light?'light':'dark')+'-'+view+'.png')});
        }
      }
      if (process.env.PALLA_BLACK_TEST === '1') {
        try {
          await page.evaluate(() => {
            document.documentElement.classList.remove('light-mode');
            document.querySelector('[data-nav="dashboard"]').click();
            window.scrollTo(0,0);
          });
          const hero = page.locator('#view-dashboard .pv-hero');
          await hero.waitFor({state:'visible'});
          const surfaces = await hero.evaluate(el => [
            getComputedStyle(el).backgroundColor, getComputedStyle(el).backgroundImage,
            getComputedStyle(document.querySelector('.ambient-bg')).backgroundColor
          ]);
          assert.deepEqual(surfaces, ['rgb(16, 16, 18)', 'none', 'rgb(0, 0, 0)']);
          for (const range of ['30','all','7']) {
            const tab = page.locator('[data-db-range="'+range+'"]');
            await tab.click();
            assert(await tab.evaluate(el=>el.classList.contains('active')));
          }
          if (!mobile) {
            await page.evaluate(() => {
              window.dispatchEvent(new Event('blur'));
              window.PallaCursor.setPreset('framer-tag');
            });
            const cursor = () => page.evaluate(() => {
              const arrow = document.querySelector('.pgc-pointer-svg');
              const root = arrow.closest('#palla-glass-cursor');
              const bounds = arrow.getBoundingClientRect();
              return {active: document.documentElement.classList.contains('palla-glass-cursor-active'),
                opacity:getComputedStyle(root).opacity,x:bounds.x,y:bounds.y,width:bounds.width};
            });
            assert.equal((await cursor()).active,false,'Native pointer stays visible before movement');
            await page.mouse.move(480,110);
            await page.waitForTimeout(200);
            const shown = await cursor();
            assert(shown.active && shown.opacity==='1' && shown.width>=18 && Math.abs(shown.x-477)<2,
              'Glass arrow must already be visible at the pointer '+JSON.stringify(shown));
            const nav = page.locator('#sidebar [data-nav="formulas"]');
            await nav.scrollIntoViewIfNeeded();
            const icon = nav.locator('.rw-icon').first();
            const before = await icon.boundingBox();
            await nav.hover();
            const during = await icon.boundingBox();
            for(const [axis,size] of [['x','width'],['y','height']]){
              const center=box=>box[axis]+box[size]/2;
              assert(Math.abs(center(during)-center(before))<0.5,'Hover moved the center of the icon');
            }
            assert(await icon.evaluate(el=>el.getAnimations({subtree:true}).some(a=>a.effect.getKeyframes().some(f=>f.strokeDashoffset!==undefined))),
              'Hover did not draw the icon stroke');
            await page.mouse.move(480,110);
            await page.screenshot({path:path.join(dir,width+'-glass-pointer.png')});
            await page.evaluate(() => window.dispatchEvent(new Event('blur')));
            assert.equal((await cursor()).active,false,'Fallback after losing window focus');
            await page.mouse.move(481,111);
            assert.equal((await cursor()).active,true,'Replacement returns on mouse movement');
            await nav.click();
            await page.locator('#view-formulas').waitFor({state:'visible'});
          }
          report.checks.push({width,action:'Black canvas, dashboard tabs, stationary stroke and pointer recovery',pass:true});
        } catch (error) {
          report.errors.push({width,action:'Dark mode, dashboard tabs and pointer',message:error.message});
        }
      }
      if(process.env.PALLA_ACTIONS==='1') {
        const navigate=async v=>{await page.evaluate(v=>document.querySelector('[data-nav="'+v+'"]')?.click(),v);await page.waitForTimeout(900);};
        const checkAction=async(name,fn)=>{try{await fn();report.checks.push({width,action:name,pass:true});}catch(e){report.errors.push({width,action:name,message:e.message});}};
        await checkAction('Question bank search and reset',async()=>{
          await navigate('qbank');
          const search=page.locator('#pqb-ui-search'); await search.waitFor({state:'visible',timeout:10000});
          await page.waitForFunction(()=>document.querySelectorAll('article[data-pqb-card]').length>0,{},{timeout:10000});
          await search.fill('palla-no-such-question-00991');
          await page.waitForFunction(()=>document.querySelectorAll('article[data-pqb-card]').length===0,{},{timeout:10000});
          await search.fill('');
          await page.waitForFunction(()=>document.querySelectorAll('article[data-pqb-card]').length>0,{},{timeout:10000});
        });
        await checkAction('Formula fullscreen and topic jump',async()=>{
          await navigate('formulas');
          await page.locator('#formula-fullscreen-btn').click({timeout:10000});
          await page.waitForFunction(()=>document.documentElement.classList.contains('formula-fullscreen-mode'),{},{timeout:5000});
          const key=await page.evaluate(()=>{const groups=window.PallaFormulaVirtual?.getGroups?.()||[];const item=groups[Math.min(1,groups.length-1)];if(item)window.PallaJumpToTopic?.(item.key);return item?.key||null;});
          assert(key,'No navigable formula topic groups');
          await page.waitForTimeout(1400);
          const exists=await page.evaluate(k=>!!document.querySelector('.formula-topic-block[data-topic-key="'+CSS.escape(k)+'"]'),key);
          assert(exists,'Topic jump did not mount target');
          await page.locator('#formula-fs-exit-btn').click({timeout:10000});
          await page.waitForFunction(()=>!document.documentElement.classList.contains('formula-fullscreen-mode'),{},{timeout:5000});
        });
        if(mobile)await checkAction('Mobile drawer opens and closes',async()=>{
          await navigate('dashboard');
          await page.locator('#mobile-menu-btn').click({timeout:10000});
          await page.waitForFunction(()=>!document.getElementById('sidebar-overlay').classList.contains('hidden'),{},{timeout:5000});
          await page.locator('#close-sidebar-btn').click({timeout:10000});
          await page.waitForFunction(()=>document.getElementById('sidebar-overlay').classList.contains('hidden'),{},{timeout:5000});
        });
      }
      if(process.env.PALLA_ROOM_CREATOR_TEST==='1') {
        try {
          await context.setOffline(true);
          await page.evaluate(()=>document.querySelector('[data-nav="qbank"]')?.click());
          await page.waitForFunction(()=>document.querySelectorAll('article[data-pqb-card]').length>0,{},{timeout:10000});
          const room=page.locator('#pqb-launch-room-btn');
          await room.click({timeout:10000});
          const modal=page.locator('#palla-liveroom-modal-bd');await modal.waitFor({state:'visible',timeout:10000});
          for(const id of ['lr-qcount-inp','lr-timer-inp','lr-totalmin-inp','lr-pos-inp','lr-neg-inp','lr-shuf-q','lr-shuf-opt','lr-start-btn'])assert.equal(await modal.locator('#'+id).count(),1,'Missing room feature '+id);
          await modal.locator('[data-lr-set="mode"][data-lr-val="solo_bots"]').click();
          await page.screenshot({path:path.join(dir,width+'-room-creator.png')});
          await modal.locator('.palla-peek-close[data-lr-close]').click();
          await modal.waitFor({state:'detached',timeout:5000});
          report.checks.push({width,action:'Room creator opens from mobile/desktop QBank; all controls retained; no room created',pass:true});
        }catch(e){report.errors.push({width,action:'Room creator',message:e.message});}
      }
      if(process.env.PALLA_QUIZ_THEME)await page.evaluate(v=>document.documentElement.classList.toggle('light-mode',v==='light'),process.env.PALLA_QUIZ_THEME);
      if(process.env.PALLA_OFFLINE_TEST==='1') {
        try {
          // Disable network BEFORE any fixture action, and destroy this isolated
          // browser context afterwards: no cloud profile or history changes.
          await context.setOffline(true);
          await page.evaluate(()=>document.querySelector('[data-nav="home"]')?.click());
          await page.locator('#load-demo-quiz-btn').click({timeout:10000});
          if (process.env.PALLA_BLACK_TEST === '1'||process.env.PALLA_MATERIAL_TEST==='1') await page.locator('#setting-time').selectOption('300');
          await page.locator('#launch-offline-quiz-btn').click({timeout:10000});
          await page.locator('#view-battle').waitFor({state:'visible',timeout:10000});
          await page.locator('#battle-options-container .battle-option-btn').first().waitFor({state:'visible',timeout:10000});
          assert(await page.locator('#battle-options-container .battle-option-btn').count()>=4,'Missing battle options');
          assert(await page.locator('#battle-explanation-wrap').isHidden(),'Pre-answer explanation leak');
          if(process.env.PALLA_STUDY_TEST==='1'){
            assert.equal(await page.locator('#battle-options-container').getAttribute('data-study-layout'),'grid','Retired layout migrated to Study Canvas');
            if(!mobile)assert.equal(await page.locator('html').getAttribute('data-dsb-mode'),'rail','Quiz uses icon rail');
            const gear=page.locator('#battle-gear-menu-btn');
            // Inspect in the same browser task: a throttled/mobile browser
            // may finish a 340ms animation before a delayed round-trip sample.
            const motion=await gear.evaluate(b=>{
              b.dispatchEvent(new PointerEvent('pointerdown',{bubbles:true,pointerType:'mouse'}));
              const e=b.querySelector('svg');return {name:getComputedStyle(e).animationName,scale:getComputedStyle(e).scale,animations:e.getAnimations().map(a=>({state:a.playState,keyframes:a.effect?.getKeyframes?.().length})),button:b.className,svg:e.getAttribute('class'),shanto:document.documentElement.classList.contains('shanto-mode'),reduced:matchMedia('(prefers-reduced-motion: reduce)').matches};
            });
            assert(motion.animations.some(a=>a.state==='running'&&a.keyframes>=4)||motion.name.includes('study-spring-icon'),'Icon spring animation not applied: '+JSON.stringify(motion));
            await page.waitForTimeout(430);
            await page.emulateMedia({reducedMotion:'reduce'});
            assert(!(await gear.evaluate(b=>{b.dispatchEvent(new PointerEvent('pointerdown',{bubbles:true,pointerType:'mouse'}));const e=b.querySelector('svg');return getComputedStyle(e).animationName.includes('study-spring-icon')||e.getAnimations().some(a=>a.playState==='running'&&a.effect?.getKeyframes?.().length>=4);})),'Reduced motion ignored');
            await page.emulateMedia({reducedMotion:'no-preference'});
            if (process.env.PALLA_BLACK_TEST === '1') {
              const settings = () => page.evaluate(()=>JSON.parse(localStorage.getItem('qc3x_game_prefs')));
              const selectTool = async id => {
                await gear.click();
                await page.locator('#battle-gear-popover [data-bgp="'+id+'"]').click();
              };
              for (const [id,modal] of [['palette-open-battle-btn','palette-modal'],['game-toggles-battle-btn','game-toggles-modal']]) {
                await selectTool(id);
                await page.locator('#'+modal).waitFor({state:'visible'});
                await page.locator('#close-'+modal).click();
              }
              for (const [id,key] of [['sound-toggle-btn','soundEnabled'],['battle-top-muteall-btn','muteAllVoices']]) {
                const old = Boolean((await settings())[key]);
                await selectTool(id);
                assert.notEqual(Boolean((await settings())[key]), old, id);
                await selectTool(id);
              }
              const old = await settings();
              await selectTool('battle-layout-swap-btn');
              const swapped = await settings();
              assert(old.autoNextPosition!==swapped.autoNextPosition || old.battleLayoutSwap!==swapped.battleLayoutSwap,'Swap did not update layout');
              await selectTool('toggle-chat-dock');
              await page.locator('#battle-bottom-dock').waitFor({state:'visible',timeout:5000});
              await selectTool('toggle-chat-dock');
              await page.locator('#battle-bottom-dock').waitFor({state:'hidden',timeout:5000});
              for (const [id,preset] of [['cursor-iphone','iphone-dark'],['cursor-native','native']]) {
                await selectTool(id);
                assert.equal(await page.evaluate(()=>window.PallaCursor.getMode()),preset);
              }
              await gear.click();
              await page.getByRole('button',{name:'গ্লাস কার্সর',exact:true}).click();
              assert.equal(await page.evaluate(()=>window.PallaCursor.getMode()),'framer-tag');
              for (const tint of ['obsidian','teal','violet','sky']) {
                await page.locator('#battle-gear-popover [data-ct="'+tint+'"]').click();
                assert.equal(await page.evaluate(()=>window.PallaCursor.getPrefs().tint),tint);
              }
              await page.keyboard.press('Escape');
              assert(await page.locator('#battle-gear-popover').count()===0);
              report.checks.push({width,action:'Quiz gear actions, cursor modes and four tint swatches',pass:true});
            }
            await gear.click();
            await page.screenshot({path:path.join(dir,width+'-study-gear.png')});
            assert.equal(await page.locator('#battle-gear-popover [data-bgp]').count(),9,'Gear action parity');
            await page.locator('#battle-gear-popover [data-bgp="battle-layout-studio-btn"]').click();
            const modal=page.locator('#layout-studio-modal');await modal.waitFor({state:'visible',timeout:5000});
            await page.screenshot({path:path.join(dir,width+'-study-preset.png')});
            assert.equal(await modal.locator('[data-layout-preset]').count(),3,'Expected three layouts');
            assert.equal(await modal.locator('[data-layout-preset]').first().getAttribute('data-layout-preset'),'study-canvas','New curated template only');
            for (const id of ['focus-split','reading']) {
              await modal.locator('[data-layout-preset="'+id+'"]').click();
              await page.waitForFunction(id=>document.documentElement.classList.contains('canvas-split')===(id==='focus-split')&&document.getElementById('battle-options-container').dataset.studyLayout==='list',id,{timeout:6000});
            }
            for (const key of ['miniDial','hideQuizSidebar','largePrint','strongContrast']) {
              const box=modal.locator('[data-canvas="'+key+'"]');
              await box.click();
              assert(await page.evaluate(key=>JSON.parse(localStorage.getItem('qc3x_game_prefs'))[key],key),'Preference not saved: '+key);
            }
            await modal.locator('#canvas-reset').click();
            await modal.locator('[data-layout-opt="optionGridMode"][data-layout-val="list"]').click();
            await page.waitForFunction(()=>document.getElementById('battle-options-container').dataset.studyLayout==='list',{},{timeout:5000});
            await modal.locator('[data-layout-preset="study-canvas"]').click();
            await page.waitForFunction(()=>document.getElementById('battle-options-container').dataset.studyLayout==='grid',{},{timeout:5000});
            await modal.locator('#close-layout-studio-modal').click();
            report.checks.push({width,action:'Three canvas layouts, migration, custom layout, full gear actions, spring and reduced motion',pass:true});
          }

          await page.screenshot({path:path.join(dir,width+'-offline-battle-before.png')});
          if(process.env.PALLA_MATERIAL_TEST==='1'){
            const opts=page.locator('#battle-options-container');
            const wave=()=>page.evaluate(()=>{
              const bar=document.getElementById('battle-timer-bar');
              const path=bar.querySelector('svg path:last-child');
              return [path.getAttribute('stroke-linecap'),path.getAttribute('d')?.split(' C')[0],getComputedStyle(bar).clipPath];
            });
            const start=await wave();
            await page.waitForTimeout(450);
            const end=await wave();
            assert.equal(start[0],'round',JSON.stringify(start));
            assert.notEqual(start[1],end[1]);
            assert.equal(start[2],'none');
            await page.emulateMedia({reducedMotion:'reduce'});
            await page.waitForTimeout(200);
            const paused=await wave();
            await page.waitForTimeout(350);
            assert.equal((await wave())[1],paused[1]);
            await page.emulateMedia({reducedMotion:'no-preference'});
            assert.equal(await page.locator('#battle-question-card').evaluate(e=>getComputedStyle(e).borderTopColor),'rgba(0, 0, 0, 0)');
            assert(await page.locator('.ex-fab').evaluate(b=>{
              b.dispatchEvent(new PointerEvent('pointerdown',{bubbles:true,button:0}));
              return !!document.querySelector('.material-press span');
            }));
            await page.locator('.ex-tools button').last().click();
            const auto=page.locator('[data-canvas=autoExplain]');
            assert(await auto.isChecked());
            await auto.uncheck();
            await page.locator('#close-layout-studio-modal').click();
            await opts.locator('[data-opt-idx="0"]').click();
            await page.locator('#battle-explanation-wrap[data-has-exp="1"]').waitFor();
            assert(await page.locator('#battle-explanation-body').isHidden());
            await page.keyboard.press('a');
            await page.locator('#battle-explanation-body').waitFor({state:'visible'});
            await page.locator('.ex-tools button').last().click();
            await auto.check();
            await page.locator('#close-layout-studio-modal').click();
            assert(await page.evaluate(()=>JSON.parse(localStorage.getItem('qc3x_game_prefs')).autoExplain));
            report.checks.push({width,action:'Borderless question, wave, reduced motion, ripple and automatic/manual explanation',pass:true});
          } else {
            await page.locator('#battle-options-container .battle-option-btn').first().click({timeout:5000});
            await page.waitForFunction(()=>Array.from(document.querySelectorAll('.battle-option-btn')).some(b=>b.disabled||b.classList.contains('is-opt-revealed')),{},{timeout:10000});
          }
          await page.screenshot({path:path.join(dir,width+'-offline-battle-answer.png')});
          report.checks.push({width,action:'Offline quiz start, anti-spoiler and answer',pass:true});
        } catch(e){report.errors.push({width,action:'Offline quiz start, anti-spoiler and answer',message:e.message});}
      }
      if(process.env.PALLA_EXTENDED_QUIZ_TEST==='1'){
        try {
          await context.setOffline(true);
          // Synthetic fixtures only: test actual app engine, no real records.
          await page.evaluate(()=>{
            const fixture={id:'study-test-written',type:'written',stem:'২ + ২ কত?',marks:1,finalAnswer:'4',solutionSteps:['2+2=4'],status:'published'};
            window.PallaQBankAPI.launchFilteredExam(false,[fixture]);
          });
          await page.locator('#written-answer-input').waitFor({state:'visible',timeout:10000});
          assert.equal(await page.locator('#battle-options-container').getAttribute('data-study-layout'),'written','Written layout separate');
          assert(await page.locator('#battle-explanation-wrap').isHidden(),'Written answer spoiler');
          await page.locator('#written-work-input').fill('2+2=4');
          await page.locator('#written-answer-input').fill('4');
          await page.locator('#submit-written-btn').click();
          await page.waitForFunction(()=>document.getElementById('battle-options-container').dataset.optRevealed==='1',{},{timeout:10000});
          await page.screenshot({path:path.join(dir,width+'-written-result.png')});
          await page.evaluate(()=>{
            const fixture={id:'study-test-five',type:'mcq',stem:'নিচের কোনটি জোড় সংখ্যা?',options:['১','৩','৫','৭','৮'],correctIndex:4,status:'published',explanation:{fullText:'৮ একটি জোড় সংখ্যা।'}};
            window.PallaQBankAPI.launchFilteredExam(false,[fixture]);
          });
          await page.locator('#battle-options-container [data-opt-idx="4"]').waitFor({state:'visible',timeout:10000});
          assert.equal(await page.locator('#battle-options-container .battle-option-btn').count(),5,'Optional fifth choice lost');
          assert(await page.locator('#battle-explanation-wrap').isHidden(),'Five-option pre-answer spoiler');
          const grid=await page.locator('#battle-options-container').evaluate(e=>getComputedStyle(e).gridTemplateColumns);
          assert(grid.split(' ').length>=2,'Short responses should use grid');
          await page.screenshot({path:path.join(dir,width+'-five-option.png')});
          // offsetTop misses movement when the whole grid shifts under a shorter question.
          const measure=()=>page.locator('#battle-options-container .battle-option-btn').evaluateAll(nodes=>nodes.map(n=>{
            const r=n.getBoundingClientRect();
            return [r.top+scrollY,r.left+scrollX,r.width,r.height].map(Math.round);
          }));
          const dimensions=()=>page.evaluate(()=>['html','body','#app-main','#view-battle','#battle-workspace','#battle-stage','.canvas-board'].map(s=>{const e=document.querySelector(s);return [s,e.offsetWidth,e.clientWidth,getComputedStyle(e).overflowY]}));
          const geometryBefore=await dimensions();
          const before=await measure();
          await page.locator('#battle-options-container [data-opt-idx="4"]').click();
          await page.waitForFunction(()=>document.getElementById('battle-options-container').dataset.optRevealed==='1',{},{timeout:10000});
          report.checks.push({width,geometryBefore,geometryAfter:await dimensions()});
          assert.deepEqual(await measure(),before,'Answer geometry changed on reveal');
          await page.evaluate(()=>{
            const text='একটি বস্তু সমবেগে চলতে থাকলে তার গতিশক্তির পরিবর্তন কত হবে? ';
            window.PallaQBankAPI.launchFilteredExam(false,[{id:'long-five',type:'mcq',stem:text.repeat(5),options:['ক','খ','গ','ঘ','ঙ'].map(k=>k+' '+text.repeat(3)),correctIndex:3,status:'published'}]);
          });
          await page.waitForFunction(()=>document.querySelector('#battle-options-container[data-study-long="1"] [data-opt-idx="4"]'));
          assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'Long question overflow');
          await page.screenshot({path:path.join(dir,width+'-long-five.png')});
          report.checks.push({width,action:'Written response and 5-option MCQ preserve distinct layouts and submit',pass:true});
        }catch(e){report.errors.push({width,action:'Written and five-option quiz',message:e.message});}
      }
      // Persist each viewport as soon as it completes so failures are inspectable mid-run.
      if(process.env.PALLA_EXPRESSIVE_TEST==='1'){
        try{
          await context.setOffline(true);
          page.setDefaultTimeout(10000);
          await page.evaluate(()=>{
            const svg='<svg xmlns="http://www.w3.org/2000/svg" width="960" height="460" viewBox="0 0 960 460"><path stroke="currentColor" stroke-width="5" d="M20 230H940M480 20V440"/><path fill="none" stroke="#9670ff" stroke-width="8" d="M30 90H480L900 290M30 90L900 370"/><circle cx="770" cy="230" r="12" fill="#328369"/></svg>';
            window.PallaQBankAPI.launchFilteredExam(false,[{id:'ray-test',type:'mcq',stem:'আলোকরশ্মির চিত্রটি দেখো। লেন্সটির ফোকাস দূরত্ব কত?',reference:'BUET 2022; DU 2023',exams:[{institution:'BUET',year:'2022'},{institution:'DU',year:'2023'}],questionMedia:{svg,alt:'রশ্মিচিত্র'},options:['৫ cm','১০ cm','১৫ cm','২০ cm','২৫ cm'],correctIndex:4,status:'published'}]);
          });
          const snap=name=>page.screenshot({path:path.join(dir,width+'-'+name+'.png')});
          const loc=s=>page.locator(s);
          await loc('#battle-question-image-wrap svg').first().waitFor({state:'visible'});
          await page.waitForTimeout(650);
          await snap('ray');
          assert(await loc('#battle-q-zoom-slot').isHidden());
          const refs=await loc('#battle-q-ref-note').innerText();
          assert(refs.includes('BUET')&&refs.includes('DU'),'Multiple sources: '+refs);
          assert(await page.evaluate(()=>innerWidth>=document.documentElement.scrollWidth));
          const fifth=await loc('[data-opt-idx="4"]').boundingBox();
          const dock=await loc('.ex-foot').boundingBox();
          report.checks.push({width,fifth,dock});
          assert(fifth.y+fifth.height<=dock.y,'Fifth answer extends behind toolbar');
          await loc('.ex-fab').click();
          await loc('.ex-menu button').first().click();
          for(const key of ['in','out','reset'])await loc('#battle-gear-popover [data-qpz="'+key+'"]').click();
          await page.keyboard.press('Escape');
          const bar=loc('.ex-tools button');
          await bar.nth(0).click();
          assert(await loc('.ex-chat input').isVisible());
          await bar.nth(0).click();
          await bar.nth(3).click();
          await loc('.ex-hint button').click();
          assert((await loc('.ex-hint p').innerText()).startsWith('2'));
          await bar.nth(3).click();
          await bar.last().click();
          await loc('.ex-editor').waitFor({state:'visible'});
          await snap('lab');
          for(const id of ['learn','battle','lab','review','focus','auto']){
            await loc('[data-ex-preset="'+id+'"]').click();
            assert.equal(await loc('.canvas-board').getAttribute('data-preset'),id);
          }
          await loc('[data-part=q]').dragTo(loc('[data-part=a]'));
          await loc('.ex-adjust select').nth(2).selectOption('6');
          assert.equal(await loc('#battle-question-card').evaluate(e=>e.style.getPropertyValue('--span')),'6');
          await loc('[data-ex-preset=auto]').click();
          await loc('#close-layout-studio-modal').click();
          await page.evaluate(()=>scrollTo(0,0));
          await page.waitForTimeout(420);
          await snap('restored');
          await page.keyboard.press('5');
          await page.waitForFunction(()=>document.querySelector('#battle-options-container[data-opt-revealed="1"] [data-opt-idx="4"][aria-pressed=true]'));
          await snap('fifth-key');
          report.checks.push({width,action:'Diagram, sources, FAB, zoom, chat, hints, presets, layout edit',pass:true});
        }catch(e){report.errors.push({width,action:'Expressive',message:e.message});await page.screenshot({path:path.join(dir,width+'-error.png')});}
      }
      await writeFile(path.join(dir,'report.json'),JSON.stringify(report,null,2));
      await context.close();
    }
  } finally {
    await browser?.close();
    await writeFile(path.join(dir,'report.json'), JSON.stringify(report,null,2));
    server.close();
  }
  console.log(JSON.stringify({checks:report.checks.length,errors:report.errors,dir},null,2));
  if(report.errors.length)process.exitCode=1;
})().catch(e=>{console.error(e);server.close();process.exitCode=1});
