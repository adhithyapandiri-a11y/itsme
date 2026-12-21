// The 17-pose sheet covers fast changes while individual renders decode.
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
  const pending = new Set(), frames = new Map(), failed = new Set();
  const sheet = new Image();
  let sheetReady = false, started = false;
  let quiet = true, visible = true, drag = null, restore, handle=0, before=0;
  let target=32, angle=32, shown=32, quality=2;
  let pitch=0, pitchGoal=0, lean=0, leanGoal=0;
  let progress=-1, scrollPose=32, cursor=null, lastScroll=-Infinity;
  function request() {
    if(!quiet && visible && !handle) handle=requestAnimationFrame(tick);
  }
  function load(i) {
    pending.add(i);
    const pic = new Image();
    pic.decoding = 'async';
    pic.onload = async () => {
      try {
        if(pic.decode) await pic.decode();
        if(!quiet && visible) {
          frames.set(i,pic);
          if(frames.size>(small?24:16)){
            const far=[...frames.keys()].sort((a,b)=>Math.abs(b-target)-Math.abs(a-target));
            frames.delete(far[0]);
          }
          request();
        }
      } catch {failed.add(i)}
      finally {pending.delete(i);warm()}
    };
    pic.onerror=()=>{pending.delete(i);failed.add(i);warm()};
    pic.src='assets/'+folder+'/'+String(i).padStart(2,'0')+'.webp';
  }
  function warm(){
    if(quiet || !visible)return;
    if(!started && !limited){
      started=true;
      sheet.onload=()=>{sheetReady=true;request()};
      sheet.src='assets/poses.webp';
    }
    const n=Math.round(target);
    const reach=limited ? 0 : n===32 ? 1 : 3;
    const order=[n];
    for(let j=1;j<=reach;j++)order.push(n+j,n-j);
    for(const i of order) {
      if(pending.size>=3)break;
      if(i>=0 && i<=64 && i!==32 && !pending.has(i) && !frames.has(i) && !failed.has(i))load(i);
    }
  }
  function paint(){
    let i=sheetReady ? Math.round(angle/4)*4 : 32;
    for(const k of frames.keys())if(Math.abs(angle-k)<Math.abs(angle-i))i=k;
    const full=i===32 || frames.has(i);
    if(i===shown && (quality===2 || !full))return;
    if(i===32)stage.classList.remove('rendering');
    else{
      ctx.clearRect(0,0,canvas.width,canvas.height);
      if(full)ctx.drawImage(frames.get(i),0,0);
      else{
        const cell=i/4;
        ctx.drawImage(sheet,cell%5*448,Math.floor(cell/5)*560,448,560,0,0,canvas.width,canvas.height);
      }
      stage.classList.add('rendering');
    }
    shown=i;quality=full ? 2 : 1;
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
    else{frames.clear();reset()}
  },{rootMargin:'60px'}).observe(stage);
  window.avatar={set(t,off){
    const changed=quiet!==(off || !ctx);
    quiet=off || !ctx;
    hint.hidden=quiet;dial.hidden=quiet;
    if(quiet){
      clearTimeout(restore);
      cursor=drag=null;pitch=lean=pitchGoal=leanGoal=0;
      stage.style.removeProperty('--look-x');stage.style.removeProperty('--look-y');
      angle=target=32;paint();frames.clear();progress=t;return;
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
