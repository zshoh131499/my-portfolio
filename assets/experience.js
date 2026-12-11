/* Experience: a role index with a time ruler.
   Desktop: rows on the left, the open role's detail on the right; hover, focus,
   click, arrow keys or a ruler segment switches role.
   Narrow screens: the same rows become a one-open accordion.
   Without this script every role is simply listed in full. */
(function(){
  'use strict';
  var root=document.querySelector('[data-xp]');
  if(!root)return;
  var list=root.querySelector('.xp-list');
  var ruler=root.querySelector('.xp-ruler');
  var items=[].slice.call(root.querySelectorAll('.xp-item'));
  if(!list||!items.length)return;
  var wideQuery=window.matchMedia('(min-width:1024px)');
  var current=-1,refreshTimer=0,segs=[];

  function months(value){
    if(!value||value==='present'){var d=new Date();return d.getFullYear()*12+d.getMonth()+1;}
    var parts=value.split('-');
    return (+parts[0])*12+(+parts[1]-1);
  }
  function refreshSoon(){
    clearTimeout(refreshTimer);
    refreshTimer=setTimeout(function(){
      if(window.siteEnhance&&window.siteEnhance.refresh)window.siteEnhance.refresh();
    },420);
  }
  function fit(){
    if(!wideQuery.matches){list.style.minHeight='';return;}
    var tallest=0;
    items.forEach(function(item){
      var detail=item.querySelector('.xp-detail');
      if(detail)tallest=Math.max(tallest,detail.offsetHeight);
    });
    list.style.minHeight=tallest?tallest+'px':'';
  }
  function select(index){
    if(index===current||index<0||index>=items.length)return;
    current=index;
    items.forEach(function(item,i){
      var on=i===index;
      item.classList.toggle('is-open',on);
      var row=item.querySelector('.xp-row');
      if(row)row.setAttribute('aria-expanded',on?'true':'false');
      if(segs[i])segs[i].classList.toggle('is-on',on);
    });
    root.style.setProperty('--xa',getComputedStyle(items[index]).getPropertyValue('--xa'));
    if(!wideQuery.matches)refreshSoon();
  }

  /* Ruler: one bar per role, placed by its real start and end month. */
  if(ruler){
    var starts=items.map(function(item){return months(item.getAttribute('data-start'));});
    var ends=items.map(function(item){return months(item.getAttribute('data-end'));});
    var min=Math.min.apply(null,starts),max=Math.max.apply(null,ends);
    var span=Math.max(1,max-min);
    for(var year=Math.ceil(min/12);year*12<max-3;year++){
      var tick=document.createElement('span');
      tick.className='xp-tick';
      tick.style.left=((year*12-min)/span*100).toFixed(2)+'%';
      tick.innerHTML='<i>'+year+'</i>';
      ruler.appendChild(tick);
    }
    /* Roles that overlap in time (a part-time role beside a full-time one) move up a lane so no bar hides another. */
    var lanes=[],laneOf=items.map(function(item,i){
      var lane=0;
      while(lanes[lane]&&lanes[lane].some(function(s){return starts[i]<s[1]&&s[0]<ends[i];}))lane++;
      (lanes[lane]=lanes[lane]||[]).push([starts[i],ends[i]]);
      return lane;
    });
    items.forEach(function(item,i){
      var seg=document.createElement('button');
      seg.style.setProperty('--lane',laneOf[i]);
      seg.type='button';seg.className='xp-seg';seg.tabIndex=-1;
      seg.setAttribute('aria-hidden','true');
      seg.style.left=((starts[i]-min)/span*100).toFixed(2)+'%';
      seg.style.width=Math.max(1.2,(ends[i]-starts[i])/span*100).toFixed(2)+'%';
      seg.style.setProperty('--xa',getComputedStyle(item).getPropertyValue('--xa'));
      seg.addEventListener('click',function(){select(i);});
      seg.addEventListener('pointerenter',function(event){if(event.pointerType==='mouse')select(i);});
      ruler.appendChild(seg);
      segs.push(seg);
    });
    var now=document.createElement('span');
    now.className='xp-now';now.innerHTML='<i>Now</i>';
    ruler.appendChild(now);
  }

  items.forEach(function(item,i){
    var row=item.querySelector('.xp-row');
    if(!row)return;
    row.addEventListener('click',function(){select(i);});
    row.addEventListener('focus',function(){if(wideQuery.matches)select(i);});
    row.addEventListener('pointerenter',function(event){
      if(event.pointerType==='mouse'&&wideQuery.matches)select(i);
    });
    row.addEventListener('keydown',function(event){
      var next=event.key==='ArrowDown'?i+1:event.key==='ArrowUp'?i-1:event.key==='Home'?0:event.key==='End'?items.length-1:-1;
      if(next<0||next>=items.length||next===i)return;
      event.preventDefault();
      var target=items[next].querySelector('.xp-row');
      select(next);
      if(target)target.focus();
    });
  });

  document.documentElement.classList.add('has-xp');
  select(0);
  fit();
  window.addEventListener('resize',fit);
  if(wideQuery.addEventListener)wideQuery.addEventListener('change',function(){fit();refreshSoon();});
  if(document.fonts&&document.fonts.ready)document.fonts.ready.then(fit);
  window.addEventListener('load',function(){fit();refreshSoon();});
})();
