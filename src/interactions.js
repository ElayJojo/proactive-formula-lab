const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const instant = () => reduced.matches || document.documentElement.classList.contains('keys');

// The dock stays centred as extra tools appear. Preserve the location of
// each existing button across the layout change, including the compact mode.
export function animateDock(dock, change) {
  if (instant() || !dock.animate) return change();
  const buttons = Array.from(dock.querySelectorAll('button'));
  const before = buttons.map(button => button.getBoundingClientRect());
  change();
  const after = buttons.map(button => button.getBoundingClientRect());
  buttons.forEach((button, i) => {
    if (!after[i].width) return;
    const dx = before[i].left - after[i].left;
    if (before[i].width && Math.abs(dx)<1) return;
    const start = before[i].width ? {translate:dx+'px 0'} : {opacity:0,translate:'5px 0'};
    button.animate([start,{opacity:1,translate:'0px 0'}],{
      duration:220,easing:'cubic-bezier(.2,.8,.24,1)'
    });
  });
}

// Keep every matching ingredient searchable and reachable even on devices
// where the system does not show scrollbars until the first gesture.
export function attachListPaging(list, more, reset) {
  let frame=0, next, bottom;
  function refresh() {
    frame=0;
    if (!list.clientHeight) return;
    const bounds=list.getBoundingClientRect();
    const rows=[...list.querySelectorAll('.row')];
    const rects=rows.map(row=>row.getBoundingClientRect());
    const first=rects.findIndex(r=>r.bottom>bounds.top+1);
    const end=rects.findIndex(r=>r.bottom>bounds.bottom+1);
    next=end===-1?rows.length:Math.max(end,first+1);
    bottom=list.scrollTop+list.clientHeight>=list.scrollHeight-2;
    const paged=rows.length>1&&list.scrollHeight>list.clientHeight+2;
    list.classList.toggle('above',paged&&list.scrollTop>2);
    list.classList.toggle('below',paged&&!bottom);
    more.hidden=!paged||!reset.hidden;
    if (more.hidden) return;
    const range=next===first+1 ? next : (first+1)+'–'+next;
    const caption=bottom?'В начало':range+' из '+rows.length;
    more.setAttribute('aria-label',bottom?'В начало каталога':'Следующие компоненты. Показаны '+caption);
    if(more.textContent!==caption)more.innerHTML=caption+'<svg aria-hidden="true"><use href="#down"/></svg>';
    more.classList.toggle('to-top',bottom);
  }
  function schedule() {
    if(!frame) frame=requestAnimationFrame(refresh);
  }
  list.addEventListener('scroll',schedule,{passive:true});
  new ResizeObserver(schedule).observe(list);
  more.onclick=()=>{
    const row=list.children[bottom?0:next];
    if(!row)return;
    const delta=row.getBoundingClientRect().top-list.getBoundingClientRect().top;
    list.scrollBy({top:delta,behavior:instant()?'instant':'smooth'});
    if (document.documentElement.classList.contains('keys')) row.querySelector('button').focus({preventScroll:true});
  };
  return schedule;
}
