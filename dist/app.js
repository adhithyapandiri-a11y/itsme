(()=>{
const $=s=>document.querySelector(s), all=s=>[...document.querySelectorAll(s)];
const story=$('.story'),intro=$('.intro'),pref=matchMedia('(prefers-reduced-motion: reduce)');
let quiet=pref.matches;
try{const stored=localStorage.getItem("motion");if(stored)quiet=stored==="off"}catch{}
const clamp=x=>Math.max(0,Math.min(1,x));
function scene(){
 const r=story.getBoundingClientRect(),travel=r.height-$('.stage').offsetHeight;
 let t=clamp(-r.top/Math.max(1,travel*.95));
 const p=quiet?+(t>.5):t*t*(3-2*t);
 story.style.setProperty("--push",quiet?0:Math.sin(Math.PI*p));story.style.setProperty('--p',p);story.style.setProperty('--exit',clamp(1-p*2.7));story.style.setProperty('--enter',clamp((p-.4)/.55));
 story.classList.toggle('show-intro',p>.4);intro.inert=p<.47;
 document.body.classList.toggle('scrolled',r.top < -125);
 $('.opening').setAttribute('aria-hidden',String(p>.4));
 window.avatar?.set(t,quiet);
}
function setMotion(){
 document.documentElement.classList.toggle('quiet',quiet);
 for(const el of all(".motion")){el.setAttribute("aria-pressed",String(!quiet));el.textContent=el.classList.contains("enable-motion")?"Enable motion":quiet?"Motion off":"Motion on"}
 scene()
}
for(const el of all('.motion'))el.onclick=()=>{quiet=!quiet;try{localStorage.setItem('motion',quiet?'off':'on')}catch{}setMotion()};
pref.onchange=()=>{quiet=pref.matches;setMotion()};
addEventListener('scroll',scene,{passive:true});addEventListener('resize',scene);addEventListener('pageshow',scene);setMotion();
const menu=$('#menu-dialog'),toggle=$('.menu');
function openMenu(){menu.showModal();toggle.setAttribute('aria-expanded','true')}
toggle.onclick=openMenu;menu.onclose=()=>toggle.setAttribute('aria-expanded','false');
all('#menu-dialog a').forEach(a=>a.onclick=()=>menu.close());
all('.close').forEach(b=>b.onclick=()=>b.closest('dialog').close());
[menu].forEach(d=>d.onclick=e=>{if(e.target!==d)return;let r=d.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)d.close()});
addEventListener('keydown',e=>{if((e.metaKey||e.ctrlKey)&&e.key.toLowerCase()==='k'){e.preventDefault();menu.open?menu.close():openMenu()}});
})();
