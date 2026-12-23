(()=>{
  const all=sel=>[...document.querySelectorAll(sel)];
  const items=all('.item'), filters=all('[data-filter]');
  const total=document.querySelector('#total');
  function filter(category){
    filters.forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.filter===category)));
    let n=0;
    for(const item of items){
      item.hidden=category!=='All' && item.dataset.group!==category;
      if(!item.hidden)n++;
    }
    items.forEach(item=>item.classList.remove('wide'));
    if(n%2)items.filter(row=>!row.hidden).at(-1).classList.add('wide');
    total.textContent=category==='All'?n+' more projects':n+(n===1?' project':' projects');
  }
  filters.forEach(b=>b.onclick=()=>filter(b.dataset.filter));
  filter('All');
  const modal=document.querySelector('#case');
  const detail=modal.querySelector('.case-detail');
  const card=document.querySelector('.tap-card');
  const instruction=document.querySelector('#card-instruction');
  card.addEventListener('click',()=>{
    const unlocked=card.getAttribute('aria-pressed')!=='true';
    card.setAttribute('aria-pressed',String(unlocked));
    card.setAttribute('aria-label',unlocked?'Try the Halt card. Tap to lock':'Try the Halt card. Tap to unlock');
    instruction.textContent=unlocked?'Tap to lock again':'Tap the card to unlock';
  });
  let current;
  function show(item){
    const list=items.filter(row=>!row.hidden);
    current=item;
    const title=document.createElement('h2');
    title.id='case-title';
    title.textContent=item.querySelector('strong').textContent;
    const clone=sel=>item.querySelector(sel).cloneNode(true);
    const links=clone('.expanded .contact-links, .expanded > a');
    if(links.matches('a')){
      links.className='button-link';
      links.textContent='View on GitHub ↗';
    }
    detail.replaceChildren(clone('.cover'),clone('small'),title,clone('.expanded p'),links);
    modal.querySelector('.case-count').textContent='Project '+(list.indexOf(item)+1)+' / '+list.length;
    modal.querySelector('.case-nav').hidden=list.length===1;
    if(!modal.open)modal.showModal();
    modal.scrollTop=0;
  }
  function move(step){
    const list=items.filter(row=>!row.hidden);
    show(list[(list.indexOf(current)+step+list.length)%list.length]);
  }
  all('[data-step]').forEach(btn=>btn.onclick=()=>move(Number(btn.dataset.step)));
  modal.onkeydown=e=>{
    if(e.key==='ArrowRight')move(1);
    if(e.key==='ArrowLeft')move(-1);
  };
  modal.addEventListener('click',e=>{
    if(e.target!==modal)return;
    const box=modal.getBoundingClientRect();
    if(e.clientX<box.left||e.clientX>box.right||e.clientY<box.top||e.clientY>box.bottom)modal.close();
  });
  if(modal.showModal)for(const item of items){
    const summary=item.querySelector('summary');
    summary.setAttribute('aria-haspopup','dialog');
    summary.addEventListener('click',e=>{e.preventDefault();show(item)});
  }
  function reveal(hash){
    const item=items.find(row=>'#'+row.id===hash);
    if(!item)return;
    if(item.hidden)filter('All');
    const open=()=>{
      if(location.hash!==hash)return;
      item.scrollIntoView({block:'center',behavior:'instant'});
      if(modal.showModal)show(item);
      else item.open=true;
    };
    const preload=document.querySelector('#preload');
    if(preload.open)preload.addEventListener('close',open,{once:true});
    else open();
  }
  all('a[href^="#"]').forEach(a=>a.addEventListener('click',()=>{
    if(a.hash===location.hash)reveal(a.hash);
  }));
  addEventListener('hashchange',()=>reveal(location.hash));
  reveal(location.hash);
  const pieces=all('.chapter,.sculpture');
  function compose(){
    const quiet=document.documentElement.classList.contains('quiet');
    for(const piece of pieces){
      const r=piece.getBoundingClientRect();
      if(!quiet && (r.bottom<0||r.top>innerHeight))continue;
      const p=quiet?0:Math.max(-1,Math.min(1,(innerHeight-r.top*2-r.height)/(innerHeight+r.height)));
      piece.style.setProperty('--spin',p*67+'deg');
    }
  }
  addEventListener('scroll',compose,{passive:true});addEventListener('resize',compose);
  new MutationObserver(compose).observe(document.documentElement,{attributes:true,attributeFilter:['class']});compose();
})();
