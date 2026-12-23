// Rendered poses 0–64 look left to right. 32 is the original portrait.
(() => {
  const stage = document.querySelector('.portrait');
  const dial = stage.querySelector('.turn');
  const hint = document.querySelector('.interact');
  const canvas = stage.querySelector('canvas');
  const ctx = canvas.getContext('2d');
  const limited = !!navigator.connection?.saveData;
  const small = limited || innerWidth <= 740;
  const stacked = matchMedia('(max-width:850px) and (max-aspect-ratio:1.1)');
  const folder = small ? 'small' : 'turn';
  canvas.width = small ? 544 : 864;
  canvas.height = small ? 680 : 1080;
  const clamp = (v,min,max) => Math.max(min,Math.min(max,v));
  // Keep compressed frames in memory. Only decode a small neighbourhood of
  // the current pose and a few evenly spaced anchors for fast turns.
  const frames = new Map(), pending = new Map(), failed = new Set();
  const downloads = new Map();
  const portrait = stage.querySelector('img');
  const loader = document.querySelector('#preload');
  const meter = loader.querySelector('progress');
  const counter = loader.querySelector('output');
  let quiet = true, visible = true, drag = null, restore, handle=0, before=0;
  let target=32, angle=32, shown=32;
  let pitch=0, pitchGoal=0, lean=0, leanGoal=0;
  let progress=-1, scrollPose=32, cursor=null, lastScroll=-Infinity;
  function request() {
    if(!quiet && visible && !handle) handle=requestAnimationFrame(tick);
  }
  function download(i) {
    if(!downloads.has(i)){
      const path='assets/'+folder+'/'+String(i).padStart(2,'0')+'.webp';
      const job=fetch(path).then(response=>{
        if(!response.ok)throw Error(response.status);
        return response.blob();
      }).catch(()=>{failed.add(i);return null});
      downloads.set(i,job);
    }
    return downloads.get(i);
  }
  async function decode(i) {
    const blob=await download(i);
    if(!blob)return;
    const pic=new Image();
    const url=URL.createObjectURL(blob);
    try{
      pic.src=url;
      await pic.decode();
      frames.set(i,pic);
      if(frames.size>18){
        const [far]=[...frames.keys()].filter(k=>k%8!==0)
          .sort((a,b)=>Math.abs(b-target)-Math.abs(a-target));
        frames.delete(far);
      }
      request();
    }catch{failed.add(i)}
    finally{URL.revokeObjectURL(url)}
  }
  function load(i){
    if(frames.has(i)||failed.has(i))return;
    if(!pending.has(i))pending.set(i,decode(i).finally(()=>pending.delete(i)));
    return pending.get(i);
  }
  function warm(){
    if(quiet || !visible)return;
    const n=Math.round(target);
    for(const offset of (limited?[0]:[0,-1,1,-2,2,-3,3])){
      const i=n+offset;
      if(i>=0 && i<=64 && i!==32)load(i);
    }
  }
  async function prepare(){
    const motion=!!ctx && !document.documentElement.classList.contains('quiet');
    const poses=motion?[24,40,16,48,8,56,0,64,31,33]:[];
    const order=Array.from({length:65},(_,i)=>i)
      .filter(i=>i!==32 && !poses.includes(i)).sort((a,b)=>Math.abs(a-32)-Math.abs(b-32));
    const jobs=[()=>portrait.decode(),...poses.map(i=>()=>load(i))];
    if(motion && !limited)jobs.push(...order.map(i=>()=>download(i)));
    jobs.push(...Array.from(document.querySelectorAll('.cover img'),image=>()=>image.decode()));
    const mark=document.querySelector('.sculpture img');
    mark.loading='eager';
    jobs.push(()=>mark.decode(),()=>document.querySelector('.logo img').decode());
    let next=0, done=0;
    async function worker(){
      while(next<jobs.length){
        if(!loader.open)break;
        try{await jobs[next++]()}catch{/* Keep the page usable on asset errors. */}
        const value=Math.round(++done/jobs.length*100);
        meter.value=value;
        counter.value=value+'%';
      }
    }
    await Promise.all(Array.from({length:6},worker));
    // If the portrait failed, use its centre frame instead.
    if(!portrait.naturalWidth)portrait.src='assets/'+folder+'/32.webp';
    if(!loader.open)return;
    if(!motion){loader.close();return}
    requestAnimationFrame(()=>{
      loader.classList.add('finishing');
      setTimeout(()=>{if(loader.open)loader.close()},250);
    });
  }
  // app.js sets the stored motion preference before DOMContentLoaded.
  document.addEventListener('DOMContentLoaded',prepare,{once:true});
  function paint(){
    let i=32;
    for(const k of frames.keys())if(Math.abs(angle-k)<Math.abs(angle-i))i=k;
    if(i===shown)return;
    if(i===32)stage.classList.remove('rendering');
    else{
      ctx.clearRect(0,0,canvas.width,canvas.height);
      ctx.drawImage(frames.get(i),0,0);
      stage.classList.add('rendering');
    }
    shown=i;
    dial.setAttribute('aria-valuenow',String(i-32));
    dial.setAttribute('aria-valuetext',i===32?'Facing forward':Math.round(Math.abs(i-32)*17.5/32)+'° '+(i<32?'left':'right'));
  }
  function tick(now){
    handle=0;
    if(quiet || !visible)return;
    const dt=clamp(now-before,1,48);
    before=now;
    function ease(a,b,ms){
      const next=a+(b-a)*(1-Math.exp(-dt/ms));
      return Math.abs(next-b)<.025 ? b : next;
    }
    angle=ease(angle,target,drag?28:72);
    pitch=ease(pitch,pitchGoal,100);
    lean=ease(lean,leanGoal,112);
    stage.style.setProperty('--look-x',lean.toFixed(3)+'%');
    stage.style.setProperty('--look-y',pitch.toFixed(3)+'%');
    paint();
    if(angle!==target || pitch!==pitchGoal || lean!==leanGoal)request();
  }
  function go(i,dy=0){
    if(quiet)return;
    target=clamp(i,0,64);
    leanGoal=(target-32)*.047;
    pitchGoal=dy*1.85;
    warm();request();
  }
  function reset(){
    clearTimeout(restore);
    cursor=null;drag=null;go(scrollPose);
  }
  function follow(x,y){
    // Match pointer coordinates to the avatar as the composition shifts.
    const rect=stage.getBoundingClientRect();
    const dx=clamp((x-rect.left-rect.width*.5)/(innerWidth*.42),-1,1);
    const dy=clamp((y-rect.top-rect.height*.253)/(innerHeight*.45),-1,1);
    go(32+32*dx,dy);
  }
  window.addEventListener('pointermove',e=>{
    if(quiet || !visible || !e.isPrimary)return;
    if(drag){
      if(e.pointerId===drag.id)go(drag.start+(e.clientX-drag.x)*68/dial.offsetWidth);
      return;
    }
    if(e.pointerType==='touch' || e.buttons || document.querySelector('dialog[open]'))return;
    if(cursor && Math.hypot(e.clientX-cursor.x,e.clientY-cursor.y)<1.5)return;
    if(performance.now()-lastScroll<90 && Math.abs(e.movementX)+Math.abs(e.movementY)<2)return;
    clearTimeout(restore);
    cursor={x:e.clientX,y:e.clientY};
    follow(cursor.x,cursor.y);
  },{passive:true});
  document.documentElement.addEventListener('pointerleave',()=>{if(!drag)reset()});
  window.addEventListener('blur',reset);
  dial.addEventListener('pointerdown',e=>{
    if(quiet || e.button!==0 || !e.isPrimary)return;
    clearTimeout(restore);
    document.body.classList.add('turned');
    drag={id:e.pointerId,x:e.clientX,start:angle};
    dial.setPointerCapture(e.pointerId);
  });
  dial.addEventListener('lostpointercapture',e=>{
    if(drag?.id===e.pointerId){
      drag=null;cursor=null;restore=setTimeout(reset,750);
    }
  });
  dial.addEventListener('keydown',e=>{
    const keys={ArrowLeft:-4,ArrowDown:-4,ArrowRight:4,ArrowUp:4};
    if(e.key==='Escape'){reset();return}
    if(!Object.hasOwn(keys,e.key)&& !['Home','End','0'].includes(e.key))return;
    e.preventDefault();clearTimeout(restore);
    document.body.classList.add('turned');
    go(e.key==='Home'?0:e.key==='End'?64:e.key==='0'?32:target+keys[e.key]);
  });
  dial.addEventListener('blur',()=>{if(!drag)reset()});
  if('IntersectionObserver' in window)new IntersectionObserver(([entry])=>{
    visible=entry.isIntersecting;
    if(visible){warm();request()}
    else{reset()}
  },{rootMargin:'60px'}).observe(stage);
  window.avatar={set(t,off){
    const changed=quiet!==(off || !ctx);
    quiet=off || !ctx;
    hint.hidden=quiet;dial.hidden=quiet;
    if(quiet){
      clearTimeout(restore);
      cursor=drag=null;pitch=lean=pitchGoal=leanGoal=0;
      stage.style.removeProperty('--look-x');stage.style.removeProperty('--look-y');
      angle=target=32;paint();progress=t;return;
    }
    if(t===progress && !changed)return;
    const previous=progress;
    progress=t;
    // Use raw scroll travel here. The typography uses a separate eased curve.
    // A glance to the right, then a turn toward the incoming text.
    scrollPose=32+23*Math.sin(Math.PI*t*1.38)-8*t;
    if(stacked.matches)scrollPose=32+26*Math.sin(2*Math.PI*t);
    if(previous>=0 && t!==previous)lastScroll=performance.now();
    if(!drag){
      clearTimeout(restore);
      go(scrollPose, Math.sin(t*2*Math.PI)*.56);
    }
  }};
})();
