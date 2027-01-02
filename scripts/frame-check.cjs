// Keep the strict diagnostic separate from the functional release checks.
// PALLA_TRACE=all runs four equal gestures per view with main-thread timing.
// PALLA_TRACE=1 retains the 30 second formula stress test.
const {once}=require('node:events');
const fs=require('node:fs');
module.exports=async function trace(page,cdp,file){
  await page.bringToFront();
  const matrix=process.env.PALLA_TRACE==='all';
  const categories=(matrix?'devtools.timeline,':'')+'benchmark,disabled-by-default-devtools.timeline.frame';
  const gestureSourceType=await page.evaluate(()=>navigator.maxTouchPoints?'touch':'mouse');
  await cdp.send('Tracing.start',{categories,transferMode:'ReturnAsStream'});
  const bounds=await page.evaluate(()=>({x:innerWidth/2,y:innerHeight*.73}));
  const start=Date.now();
  let count=0;
  do {
    await cdp.send('Input.synthesizeScrollGesture',{...bounds,yDistance:count%2?960:-960,speed:700,gestureSourceType,preventFling:true});
    count++;
  }while(matrix ? count<4 : Date.now()-start<30000);
  const done=once(cdp,'Tracing.tracingComplete');
  await cdp.send('Tracing.end');
  const [{stream}]=await done;
  const fd=fs.openSync(file,'w');
  try{
    for(;;){
      const {data,eof,base64Encoded}=await cdp.send('IO.read',{handle:stream});
      fs.writeFileSync(fd,data,{encoding:base64Encoded?'base64':'utf8'});
      if(eof)break;
    }
  }finally{fs.closeSync(fd);await cdp.send('IO.close',{handle:stream})}
  const events=JSON.parse(fs.readFileSync(file)).traceEvents;
  // Browser and renderer can report the same frame. Keep their results
  // separate and never sum partial pipeline updates with DroppedFrame.
  const draws=new Map();
  for(const e of events) if(e.name==='DrawFrame') draws.set(e.pid,(draws.get(e.pid)||0)+1);
  const pid=[...draws].sort((a,b)=>b[1]-a[1])[0]?.[0];
  const render=events.filter(e=>e.pid===pid);
  const states=list=>list.filter(e=>e.name==='PipelineReporter')
    .map(e=>(e.args?.frame_reporter||e.args?.chrome_frame_reporter)?.state).filter(Boolean);
  const frames=states(render);
  const drops=render.filter(e=>e.name==='DroppedFrame');
  const result={gestureSourceType,scrolls:count,draws:draws.get(pid),drops:drops.length,
    partial:drops.filter(e=>e.args.hasPartialUpdate).length,
    states:Object.fromEntries([...new Set(frames)].map(k=>[k,frames.filter(x=>x===k).length]))};
  if(matrix){
    result.peakMs={};
    for(const name of ['FunctionCall','UpdateLayoutTree','Layout','Paint']){
      const max=render.reduce((n,e)=>e.name===name?Math.max(n,e.dur||0):n,0);
      result.peakMs[name]=Math.round(max/100)/10;
    }
  }
  console.log(file,JSON.stringify(result));
  if(!result.draws||!frames.length)throw Error('Incomplete frame evidence');
  if(events.some(e=>e.name==='DroppedFrame')||states(events).some(s=>/DROP|PARTIAL/.test(s)))throw Error('Strict frame gate failed');
};
