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
      const page=await context.newPage();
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
      for(const light of [false,true]){
        await page.evaluate(value=>document.documentElement.classList.toggle('light-mode',value),light);
        for(const view of safeViews){
          await page.evaluate(v=>{const b=document.querySelector('[data-nav="'+v+'"]');if(b)b.click();else if(window.showView)window.showView(v);window.scrollTo(0,0);},view);
          await page.waitForTimeout(550);
          const state=await page.evaluate(v=>{const el=document.getElementById('view-'+v);return {visible:!!el&&getComputedStyle(el).display!=='none'&&el.getBoundingClientRect().height>0,overflow:Math.max(0,document.documentElement.scrollWidth-innerWidth),title:document.title};},view);
          report.checks.push({width,theme:light?'light':'dark',view,...state});
          if(!state.visible||state.overflow>2)report.errors.push({width,view,theme:light?'light':'dark',message:JSON.stringify(state)});
          if(['dashboard','qbank','formulas','flow','graphs'].includes(view)){
            const scan=await page.evaluate('('+geometry+')('+JSON.stringify(view)+')');
            report.checks.push({width,theme:light?'light':'dark',view,geometry:scan.bugs});
            for(const bug of scan.bugs)report.errors.push({width,theme:light?'light':'dark',view,...bug});
          }
          if(['dashboard','qbank','formulas','flow','graphs'].includes(view))await page.screenshot({path:path.join(dir,width+'-'+(light?'light':'dark')+'-'+view+'.png')});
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
      if(process.env.PALLA_OFFLINE_TEST==='1') {
        try {
          // Disable network BEFORE any fixture action, and destroy this isolated
          // browser context afterwards: no cloud profile or history changes.
          await context.setOffline(true);
          await page.evaluate(()=>document.querySelector('[data-nav="home"]')?.click());
          await page.locator('#load-demo-quiz-btn').click({timeout:10000});
          await page.locator('#launch-offline-quiz-btn').click({timeout:10000});
          await page.locator('#view-battle').waitFor({state:'visible',timeout:10000});
          await page.locator('#battle-options-container .battle-option-btn').first().waitFor({state:'visible',timeout:10000});
          assert(await page.locator('#battle-options-container .battle-option-btn').count()>=4,'Missing battle options');
          assert(await page.locator('#battle-explanation-wrap').isHidden(),'Pre-answer explanation leak');
          await page.screenshot({path:path.join(dir,width+'-offline-battle-before.png')});
          await page.locator('#battle-options-container .battle-option-btn').first().click({timeout:5000});
          await page.waitForFunction(()=>Array.from(document.querySelectorAll('.battle-option-btn')).some(b=>b.disabled||b.classList.contains('is-opt-revealed')),{},{timeout:10000});
          await page.screenshot({path:path.join(dir,width+'-offline-battle-answer.png')});
          report.checks.push({width,action:'Offline quiz start, anti-spoiler and answer',pass:true});
        } catch(e){report.errors.push({width,action:'Offline quiz start, anti-spoiler and answer',message:e.message});}
      }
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
