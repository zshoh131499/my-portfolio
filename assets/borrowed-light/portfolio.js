// The Eclipse cover plays only in view. Load the full First Bloom film on demand.
(function(){
  'use strict';
  const project=document.getElementById('proj-borrowed-light');
  if(!project)return;
  const section=project.closest('#projects');
  const thumb=project.querySelector('.proj-thumb');
  const src='assets/borrowed-light/eclipse.mp4';
  const poster=thumb.querySelector('img').getAttribute('src');
  const card=document.createElement('video');
  card.muted=card.loop=card.playsInline=true;
  card.preload='none';
  card.dataset.bloomLoop='';
  card.poster=poster;
  card.setAttribute('aria-hidden','true');
  thumb.appendChild(card);
  let stageVideo,stageWindow,cinema;
  const seen=new Set();
  const motion=window.siteMotion;
  const reduced=window.matchMedia('(prefers-reduced-motion: reduce)');
  const update=()=>{
    const allowed=!document.hidden&&!cinema?.open&&!document.body.classList.contains('lightbox-open')&&
      !reduced.matches&&!navigator.connection?.saveData&&(!motion||motion.isAllowed());
    for(const v of [card,stageVideo]){
      if(!v)continue;
      const active=v===card?!document.documentElement.classList.contains('has-stage'):stageWindow.classList.contains('is-bloom');
      if(allowed&&active&&seen.has(v)){
        if(!v.hasAttribute('src'))v.src=src;
        if(v.paused)v.play().catch(()=>{});
      }else if(!v.paused)v.pause();
    }
  };
  const visibility=new IntersectionObserver(entries=>{
    for(const {target,intersectionRatio} of entries){
      if(intersectionRatio>=.2)seen.add(target);
      else seen.delete(target);
    }
    update();
  },{threshold:[0,.2]});
  visibility.observe(card);
  const switcher=new MutationObserver(update);
  function connect(){
    const next=section.querySelector('.stage-window video[data-bloom-loop]');
    if(next===stageVideo)return;
    switcher.disconnect();
    if(stageVideo){
      stageVideo.pause();
      visibility.unobserve(stageVideo);
      seen.delete(stageVideo);
    }
    stageVideo=next;
    if(next){
      stageWindow=next.closest('.stage-window');
      visibility.observe(next);
      switcher.observe(stageWindow,{attributes:true,attributeFilter:['class']});
    }
    update();
  }
  connect();
  new MutationObserver(connect).observe(section,{childList:true});
  new MutationObserver(update).observe(document.body,{attributes:true,attributeFilter:['class']});
  motion?.subscribe(update);
  reduced.addEventListener?.('change',update);
  document.addEventListener('visibilitychange',update);
  window.addEventListener('pageshow',update);
  function locate(){
    if(location.hash!=='#proj-borrowed-light')return;
    requestAnimationFrame(()=>{
      if(!window.siteStage?.show(project,true))project.scrollIntoView({block:innerWidth<=900?'start':'center',behavior:'instant'});
    });
  }
  window.addEventListener('load',locate);
  window.addEventListener('hashchange',locate);

  // Use the browser's video controls and native focus trap. Nothing is
  // downloaded on first paint, even on the static or low-data profile.
  function screen(){
    const box=document.createElement('dialog');
    box.className='bloom-cinema';
    box.setAttribute('aria-label','Borrowed Light · First Bloom, silent loop');
    box.setAttribute('data-lenis-prevent','');
    box.innerHTML='<video muted playsinline controls loop poster="assets/borrowed-light/poster.webp" aria-label="A handwritten line grows into a flowering tree. The flowers opened in my handwriting."></video>'+
      '<footer><a href="assets/borrowed-light/index.html?via=portfolio#wind">Draw your line ↗</a><button type="button" autofocus>Close ×</button></footer>';
    document.body.appendChild(box);
    const v=box.querySelector('video');
    box.querySelector('button').onclick=()=>box.close();
    box.onclick=e=>{if(e.target===box)box.close();};
    box.onkeydown=e=>e.stopPropagation();
    box.onclose=()=>{
      v.pause();
      document.body.classList.remove('lightbox-open');
      update();
    };
    v.src='assets/borrowed-light/loop.mp4';
    return box;
  }
  document.addEventListener('click',e=>{
    if(!e.target.closest('[data-bloom-screen]'))return;
    if(!cinema)cinema=screen();
    document.body.classList.add('lightbox-open');
    cinema.showModal();
    update();
    const video=cinema.querySelector('video');
    video.currentTime=0;
    video.play().catch(()=>{});
  });
})();
