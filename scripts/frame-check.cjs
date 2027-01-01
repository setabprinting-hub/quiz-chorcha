// A failed short smoke trace can veto a release. A clean one never proves the full matrix.
const {once}=require('node:events');
const fs=require('node:fs');
module.exports=async function trace(page,cdp,file){
  await page.bringToFront();
  await cdp.send('Tracing.start',{categories:'benchmark,disabled-by-default-devtools.timeline.frame',transferMode:'ReturnAsStream'});
  const bounds=await page.evaluate(()=>({x:innerWidth/2,y:innerHeight*.73}));
  const start=Date.now();
  let count=0;
  do {
    await cdp.send('Input.synthesizeScrollGesture',{...bounds,yDistance:count%2?960:-960,speed:700,gestureSourceType:'mouse',preventFling:true});
    count++;
  }while(Date.now()-start<30000);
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
  const named=name=>events.filter(e=>e.name===name);
  const frames=named('PipelineReporter').map(e=>(e.args?.frame_reporter||e.args?.chrome_frame_reporter)?.state).filter(Boolean);
  const result={partial:named('DroppedFrame').filter(e=>e.args.hasPartialUpdate).length,states:[...new Set(frames)].map(k=>[k,frames.filter(x=>x===k).length]),drops:named('DroppedFrame').length,draws:named('DrawFrame').length,scrolls:count};
  console.log(file,result);
  if(!result.draws||!frames.length)throw Error('Incomplete frame evidence');
  if(result.drops||frames.some(s=>/DROP|PARTIAL/.test(s)))throw Error('Strict frame gate failed');
};
