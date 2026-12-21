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
    total.textContent=category==='All'?n+' more projects':n+(n===1?' project':' projects');
  }
  filters.forEach(b=>b.onclick=()=>filter(b.dataset.filter));
  filter('All');
  function reveal(hash){
    const item=items.find(row=>'#'+row.id===hash);
    if(!item)return;
    if(item.hidden)filter('All');
    item.open=true;
    item.scrollIntoView({block:'start'});
  }
  all('a[href^="#"]').forEach(a=>a.addEventListener('click',()=>reveal(a.hash)));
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
