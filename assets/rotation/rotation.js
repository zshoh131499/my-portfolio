/* On rotation · keep film media off the initial load path. */
(() => {
  'use strict';
  const box = document.querySelector('#crate');
  if (!box || !box.showModal) return;
  const $ = selector => box.querySelector(selector);
  const el = id => $('#or-' + id);
  const collection = el('browser'), cinema = el('cinema'), film = $('video');
  const art = el('object'), canvas = $('canvas'), rail = $('.or-scroll'), cta = el('cta');
  const entries = [
    ['AI Business Simulator','AI Simulator','Product design','rotation/simulator-sleeve.jpg','#ffb398','bizsim',
      'Should Spotify stay in India? Follow five AI agents from the first assignment to the evidence behind your decision. I designed the case experience and built the front end.'],
    ['Sammy','Sammy','Product engineering','images/sammurai-hero.webp','#c8adff','sammy',
      'What makes a face-to-face conversation with AI feel natural? At Sammurai, I designed the interactions and shipped the front end for Sammy.'],
    ['3D Worlds','3D Worlds','Art direction & 3D','images/3d-worlds-last-train.webp','#ffba97','worlds',
      'Flowers take over the last train. A flooded room returns in a dream. I built a series of quiet, uncanny spaces in Blender and Houdini.'],
    ['Dream Raiders 2','Dream Raiders','Real-time VFX','images/dream-raiders-2-hero.webp','#ff9aaa','dream',
      'A flash of damage, a pulse of healing. I built combat effects and interface cues in Unity to help players read the action at a glance.'],
    ['Freestyle Exile','Freestyle Exile','Game art','images/freestyle-exile-hero.webp','#b4c5ff','exile',
      'I led the 2D and 3D concept art for a game that won Excellence in Design at RPI GameFest 2023. I drew the characters, props and places they inhabit.'],
    ['Calligraphy × 3D','Calligraphy','Exhibition & VFX','images/calligraphy-3d-hero.webp','#ffe39f','calli',
      'I brought Chinese brushwork into 3D for an exhibition at Collar Works, building ink shaders and textures in Blender and Houdini.'],
    ['Borrowed Light','Borrowed Light','Interactive poem','borrowed-light/cover.webp','#ffaa8d','borrowed-light',
      'Part the flock to let the light in. Draw a line in the wind. In the last of six scenes, a tree blooms in your handwriting.']
  ].map(([title,label,genre,cover,tint,slug,copy])=>({title,label,genre,cover:'assets/'+cover,tint,slug,copy}));
  const isFilm = () => entries[selection].slug === 'bizsim';
  const number = n => String(n).padStart(2,'0');
  const preference = matchMedia('(prefers-reduced-motion: reduce)');
  const quiet = () => preference.matches || window.siteMotion?.isPaused() || window.siteMotion?.getProfile().tier === 'static';
  let selection=0, pressing, pressed=false, x=0,y=0,raf=0,playIndex=-1, format='', opener, focused, pendingSeek=null;
  const slotButtons = entries.map((entry,i)=>{
    const b = document.createElement('button');
    b.type='button';
    b.setAttribute('aria-label','Record '+(i+1)+', '+entry.title);
    b.innerHTML='<span><img draggable="false" alt=""></span><small></small>';
    b.style.setProperty('--dye',entry.tint);
    b.querySelector('small').textContent=entry.label;
    b.addEventListener('click',()=>choose(i));
    $('.or-list').append(b);
    return b;
  });
  function adjustRail(b, animate=false) {
    const offset=b.getBoundingClientRect().left-rail.getBoundingClientRect().left;
    if (offset<0 || offset+b.offsetWidth>rail.clientWidth) {
      rail.scrollTo({left:rail.scrollLeft+offset+b.offsetWidth/2-rail.clientWidth/2,behavior:animate&&!quiet()?'smooth':'instant'});
    }
  }
  function paint(){
    raf=0;
    if(!box.open || collection.hidden || document.hidden) return;
    pressing?.paint(entries[selection].tint,selection*1.05+x*.075,x,y);
    art.style.setProperty('--lean',x*9+'deg');
    art.style.setProperty('--pitch',-y*7+'deg');
    art.style.setProperty('--lx',(30+x*50)+'%');
    art.style.setProperty('--ly',(16+y*52)+'%');
  }
  function light(a,b){
    x=a;y=b;
    if(!raf)raf=requestAnimationFrame(paint);
  }
  function setupArt(){
    if(pressed) return;
    pressed=true;
    slotButtons.forEach((b,i)=>{b.querySelector('img').src=entries[i].cover;});
    try{pressing=window.pressVinyl?.(canvas);}catch(e){console.warn('Using the CSS record.',e);}
    canvas.parentElement.classList.toggle('has-gl',Boolean(pressing));
  }
  canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();canvas.parentElement.classList.remove('has-gl');});
  canvas.addEventListener('webglcontextrestored',()=>{pressed=false;setupArt();paint();});
  function choose(i,opening=false){
    const next=(i+entries.length)%entries.length;
    const changed=next!==selection;
    selection=next;
    const entry=entries[selection];
    box.style.setProperty('--tint', entry.tint);
    const idx=number(selection+1);
    el('counter').textContent=idx+' / '+number(entries.length);
    el('genre').textContent=entry.genre;
    el('no').textContent=idx;
    el('name').textContent=el('spine').textContent=entry.title;
    $('.or-title').classList.toggle('or-long',entry.title.length>11);
    el('copytext').textContent=entry.copy;
    el('project').hidden=!isFilm();
    el('image').src=entry.cover;
    const playable = isFilm();
    art.setAttribute('aria-label',(playable?'Play ':'View ')+entry.title);
    cta.querySelector('use').setAttribute('href',playable?'#or-go':'#or-arr');
    cta.querySelector('span').textContent=playable?'Play film':'View project';
    cta.querySelector('em').hidden=el('notes').hidden=!playable;
    slotButtons.forEach((b,k)=>b.setAttribute('aria-pressed',k===selection));
    adjustRail(slotButtons[selection],!opening);
    if(!quiet() && (changed || opening)){
      for (let target of [$('.or-case'),$('.or-disc'),$('.or-copy')]) {
        target.getAnimations().forEach(a=>a.cancel());
      }
      const pop={duration:520,easing:'cubic-bezier(.2,.76,.18,1)',fill:'backwards'};
      $('.or-case').animate([
        {opacity:0,transform:'translate(-8%,13%) rotate(-14deg) scale(.84)'},
        {opacity:1,transform:'translate(.5%,-1%) rotate(-6deg) scale(1.025)',offset:.65},
        {transform:'rotate(-5deg)'}
      ],pop);
      $('.or-disc').animate([{transform:'translateX(-65%) rotate(-46deg)',opacity:0},{opacity:1,offset:.24},
        {transform:'translateX(1.4%) rotate(1deg)',offset:.83},{transform:'none'}],{...pop,delay:155,duration:720});
      $('.or-copy').animate([{opacity:.1,transform:'translateY(16px)'},{opacity:1,transform:'none'}],{...pop,duration:420});
    }
    x=0;y=0;paint();
  }
  function openLibrary(button,auto=false,slug=button?.dataset.film) {
    if(box.open) return;
    opener=button;
    document.body.classList.add('rotation-open','lightbox-open');
    box.classList.toggle('or-quiet',!!quiet());
    collection.hidden=false;
    cinema.hidden=true;
    box.showModal();
    box.scrollTop=0;
    setupArt();
    choose(Math.max(0,entries.findIndex(entry=>entry.slug===slug)),true);
    if(!auto && !quiet()){
      slotButtons.forEach((btn,i)=>{
        btn.getAnimations().forEach(a=>a.cancel());
        btn.animate([{opacity:0,transform:'translateY(24px) scale(.88)'},{opacity:1,transform:'none'}],
          {delay:160+i*52,duration:460,fill:'backwards',easing:'cubic-bezier(.18,.86,.35,1.18)'});
      });
    }
    if(auto) showFilm(false);
  }
  // Pause on an unobscured composition. Keep the play affordance above the image.
  const playHere=document.createElement('button');
  playHere.type='button';
  playHere.id='or-resume';
  playHere.hidden=true;
  playHere.setAttribute('aria-label','Play from here');
  playHere.innerHTML='<svg width="14" height="14" viewBox="0 0 16 16" aria-hidden="true"><path fill="currentColor" d="M3 1.9a1 1 0 0 1 1.5-.87l10 6.1a1 1 0 0 1 0 1.74l-10 6.1a1 1 0 0 1-1.5-.87z"/></svg>Play<span> from here</span>';
  $('.or-versions').prepend(playHere);
  function setStill(still){
    const enabled=still;
    playHere.hidden=!enabled;
    film.controls=!enabled;
  }
  // Replay each handoff from the moment that sets it in motion.
  function replayCue(){
    const cut=cuts[playIndex];
    if(cut?.[2]==='Decision sent'||cut?.[2]==='All confirmed')return {time:29.5,action:'ending'};
    if(cut?.[2]==='Your decision')return {time:28,action:'decision'};
    if(cut?.[2]==='Head of Operations')return {time:25,action:'handoff'};
    if(cut?.[2]==='CEO review')return {time:cut[0],action:'CEO review'};
    return null;
  }
  function playFromHere(){
    if(playHere.hidden)return;
    const focusedHere=document.activeElement===playHere;
    const replay=replayCue();
    if(replay){
      const start=replay.time;
      if(film.readyState<1)pendingSeek=start;
      else film.currentTime=start;
    }
    setStill(false);
    if(focusedHere) film.focus({preventScroll:true});
    film.play().catch(()=>{ /* Normal video controls are available. */ });
  }
  playHere.addEventListener('click',playFromHere);
  film.addEventListener('click',ev=>{if(!playHere.hidden){ev.preventDefault();playFromHere();}});
  film.addEventListener('play',()=>setStill(false));
  function clearMedia(){
    setStill(false);
    film.pause();
    film.onloadedmetadata=null;
    pendingSeek=null;
    if(film.hasAttribute('src')){film.removeAttribute('src');film.load();}
    format='';
  }
  function closeLibrary(){
    if(!box.open)return;
    clearMedia();
    document.body.classList.remove('rotation-open','lightbox-open');
    box.close();
    if (['#bizsim','#rotation'].includes(location.hash)) {
      history.replaceState(history.state, '', location.pathname+location.search);
    }
    if(!opener) document.querySelector('.or-entry')?.focus({preventScroll:true});
    else if(opener?.getClientRects().length)opener.focus({preventScroll:true});
    else if(opener)document.querySelector('.stage-window')?.focus({preventScroll:true});
  }
  function go(){
    if(isFilm()) {showFilm(false);return;}
    viewProject();
  }
  function viewProject(){
    const node=document.getElementById('proj-'+entries[selection].slug);
    closeLibrary();
    requestAnimationFrame(()=>requestAnimationFrame(()=>{
      if(window.siteStage?.show(node)){
        const order=Array.from(document.querySelectorAll('.projects-layout .proj'));
        const btn=document.querySelectorAll('.stage-rail button')[order.indexOf(node)];
        btn?.focus({preventScroll:true});
        return;
      }
      const to=window.scrollY+node.getBoundingClientRect().top-88;
      if(!window.siteEnhance?.scrollTo(to,!quiet())) window.scrollTo({top:to,behavior:quiet()?'instant':'smooth'});
      node.querySelector('.proj-thumb')?.focus({preventScroll:true});
    }));
  }
  document.addEventListener('click',e=>{
    const button=e.target.closest('[data-rotation]');
    if(!button)return;
    e.preventDefault(); e.stopPropagation();
    openLibrary(button,button.dataset.rotation==='play');
  },true);
  el('exit').onclick=closeLibrary;
  el('prev').onclick=()=>choose(selection-1);
  el('next').onclick=()=>choose(selection+1);
  cta.onclick=go;
  el('project').onclick=viewProject;
  box.addEventListener('keydown',e=>{
    e.stopPropagation();
    if(collection.hidden||e.ctrlKey||e.altKey||e.metaKey)return;
    if(e.key==='ArrowLeft'||e.key==='ArrowRight'){
      e.preventDefault();
      const focus=slotButtons.includes(document.activeElement);
      choose(selection+(e.key==='ArrowRight'?1:-1));
      if(focus)slotButtons[selection].focus({preventScroll:true});
    }
  });
  let touch=null,wasSwipe=false;
  art.onpointerdown=e=>{
    if(!e.isPrimary || e.button!==0) return;
    touch=[e.clientX,e.clientY];wasSwipe=false;
    art.setPointerCapture(e.pointerId);
  };
  art.onpointermove=e=>{
    if(quiet()||e.pointerType==='touch')return;
    const b=art.getBoundingClientRect(),clamp=v=>Math.max(-1,Math.min(1,v));
    light(clamp(2*(e.clientX-b.left)/b.width-1),clamp(2*(e.clientY-b.top)/b.height-1));
  };
  art.onpointerleave=()=>light(0,0);
  art.onpointercancel=()=>{touch=null;light(0,0);};
  art.onpointerup=e=>{
    if(!touch||!e.isPrimary)return;
    const dx=e.clientX-touch[0], dy=e.clientY-touch[1];
    touch=null;
    if(Math.abs(dx)>32 && Math.abs(dx)>Math.abs(dy)*1.15) {
      wasSwipe=true;choose(selection+(dx<0?1:-1));
    }
  };
  art.onclick=e=>{if(!wasSwipe || e.detail===0)go();wasSwipe=false;};
  art.ondragstart=e=>e.preventDefault();
  // [cue boundary, still to inspect, shot name, technique]. Stills land after the cut.
  const cuts=[
  [
    0,
    3.1,
    "The India case",
    "Should Spotify keep investing in India? I used the case sheet from the simulator, including its objective and interview options."
  ],
  [
    4,
    9.28,
    "Meet the agents",
    "Five portraits come from the product. Look for each agent’s color again when the student reports back."
  ],
  [
    11,
    12.75,
    "CEO briefing",
    "Only 3% of listeners pay. The CEO asks you to find out why. Follow the highlights from the CFO to the Local Expert and the Customer Rep."
  ],
  [
    14,
    17.42,
    "CFO",
    "The CFO reveals the 15% target. Seven taps build the chart between today’s rate and the break-even point."
  ],
  [
    18,
    19.57,
    "Customer Rep",
    "Why switch from a free plan? The customer suggests podcasts might be worth paying for."
  ],
  [
    20,
    21.6,
    "Local Expert",
    "The local expert sees a gap in regional programming. That gives the podcast idea an audience."
  ],
  [
    22,
    22.86,
    "Your report",
    "Follow the CFO’s 15% target, the Local Expert’s call for regional shows and the Customer Rep’s idea for podcasts. Each word lands in your report before you send it to the CEO."
  ],
  [
    24,
    25.35,
    "CEO review",
    "The CEO checks “15%,” “regional,” and “podcasts” in time with the music. After the third green check, “Check delays” travels along the orange line to Operations."
  ],
  [
    26,
    27.32,
    "Head of Operations",
    "Operations finds that royalty disputes have delayed 12% of the Bollywood catalog. Follow “Royalties” and “12%” back to the CEO along the orange lines."
  ],
  [
    28,
    30.10,
    "Your decision",
    "The CEO sends you the report with all five findings checked. You choose “Stay.” Follow the blue light as it carries your decision back to the CEO."
  ],
  [
    31.35,
    33.78,
    "Decision sent",
    "The CEO sends “Stay” to all four agents. A green check appears as each one receives your decision."
  ],
  [
    34,
    35.25,
    "All confirmed",
    "Four green checks travel back to the CEO. They merge into one, then the colored lines fold into the logo."
  ]
];
  let buttons=[],caseNotes=[];
  function cueList(){
    // All notes occupy the same grid cell. The longest sets its height
    // even if a different note is currently visible or the screen rotates.
    caseNotes=cuts.map(cut=>{
      const note=document.createElement('span');
      note.textContent=cut[3];
      note.setAttribute('aria-hidden','true');
      return note;
    });
    el('method').replaceChildren(...caseNotes);
    el('cuts').replaceChildren();
    el('cuts').scrollLeft=0;
    buttons=cuts.map(([time,seek,label])=>{
    const b=document.createElement('button');
    b.type='button';
    b.innerHTML='<time>00:'+number(Math.floor(time))+'</time><span></span><i></i>';
    b.querySelector('span').textContent=label;
    b.onclick=()=>{
      film.pause();
      setStill(true);
      if(film.readyState<1)pendingSeek=seek;
      else film.currentTime=seek;
      displayCue(seek);
      if(innerWidth<=850 && $('.or-screen').getBoundingClientRect().top<0) $('.or-screen').scrollIntoView({block:'start',behavior:quiet()?'instant':'smooth'});
    };
    el('cuts').append(b);
    return b;
    });
  }
  function displayCue(t){
    let cue=0;
    while(cue+1<cuts.length && cuts[cue+1][0]<=t)cue++;
    if(cue===playIndex)return;
    playIndex=cue;
    const action=replayCue()?.action??'from here';
    playHere.querySelector('span').textContent=' '+action;
    playHere.setAttribute('aria-label','Play '+action);
    buttons.forEach((b,i)=>b.setAttribute('aria-current',i===cue?'true':'false'));
    caseNotes.forEach((note,i)=>note.setAttribute('aria-hidden',i===cue?'false':'true'));
    const strip=el('cuts'), active=buttons[cue];
    if(strip.scrollWidth>strip.clientWidth){
      const delta=active.getBoundingClientRect().left-strip.getBoundingClientRect().left;
      strip.scrollTo({left:strip.scrollLeft+delta-5,behavior:quiet()?'instant':'smooth'});
    }
  }
  function loadFilm(which,t,resume){
    if(which===format)return;
    format=which;
    const vertical=which==='phone';
    cinema.classList.toggle('or-vertical',vertical);
    el('phone').setAttribute('aria-pressed',vertical);
    el('wide').setAttribute('aria-pressed',!vertical);
    film.lang='en';
    const ratio=vertical?'9x16':'16x9';
    const path='assets/rotation/ai-business-simulator-'+ratio+'.mp4';
    el('error').hidden=true;
    el('error').querySelector('a').href=path;
    pendingSeek=t;
    film.onloadedmetadata=()=>{
      if(pendingSeek!=null) film.currentTime=Math.min(pendingSeek,film.duration-.02);
      pendingSeek=null;
    };
    const showResult=!playHere.hidden&&t>=31.35;
    const still=showResult?(t>=34?'received':'sent'):'title';
    film.poster='assets/rotation/'+ratio+'-'+still+'.jpg';
    film.src=path;
    film.preload='auto';
    film.load();
    displayCue(t);
    if(resume) film.play().catch(()=>{ /* Native controls remain available. */ });
  }
  function showFilm(notes) {
    focused=document.activeElement;
    const start=$('.or-case').getBoundingClientRect();
    collection.hidden=true;
    cinema.hidden=false;
    box.scrollTop=0;
    el('summary').open=false;
    playIndex=-1;
    cueList();
    setStill(notes);
    const initial=cuts.length-1;
    loadFilm(innerHeight>innerWidth?'phone':'wide',notes?cuts[initial][1]:0,!notes);
    if(!quiet() && start.width>0){
      const dest=film.getBoundingClientRect();
      const dx=start.x+start.width/2-dest.x-dest.width/2,dy=start.y+start.height/2-dest.y-dest.height/2;
      const ratio=Math.min(1,start.width/Math.max(dest.width,dest.height));
      film.animate([{transform:'translate('+dx+'px,'+dy+'px) rotate(-5deg) scale('+ratio+')',opacity:.32},{transform:'none',opacity:1}],
        {duration:400,easing:'cubic-bezier(.19,.82,.25,1)'});
      $('.or-sheet').animate([{opacity:0,transform:'translateY(14px)'},{opacity:1,transform:'none'}],
        {delay:80,duration:350,easing:'ease-out',fill:'backwards'});
    }
    (notes?buttons[initial]:el('back')).focus({preventScroll:true});
  }
  function back(){
    cinema.hidden=true;collection.hidden=false;box.scrollTop=0;
    clearMedia();
    (focused?.isConnected&&!focused.hidden?focused:cta).focus({preventScroll:true});
    paint();
  }
  for(const fmt of ['wide','phone'])el(fmt).onclick=()=>loadFilm(fmt,pendingSeek??film.currentTime,!film.paused);
  film.ontimeupdate=()=>{if(!cinema.hidden && pendingSeek==null)displayCue(film.currentTime);};
  film.onerror=()=>{if(film.hasAttribute('src')) el('error').hidden=false;};
  el('notes').onclick=()=>showFilm(true);
  el('back').onclick=back;
  box.addEventListener('cancel',e=>{
    e.preventDefault();
    if(cinema.hidden)closeLibrary();else back();
  });
  document.addEventListener('visibilitychange',()=>{if(document.hidden)film.pause();else paint();});
  preference.addEventListener('change',()=>{box.classList.toggle('or-quiet',!!quiet());if(quiet())light(0,0);});
  window.addEventListener('resize',()=>{if(box.open&&!collection.hidden)adjustRail(slotButtons[selection]);});
  function openRequested(){
    const slug=['#bizsim','#rotation'].includes(location.hash)?'bizsim':'';
    if(slug){
      if(box.open){
        if(!cinema.hidden)back();
        choose(entries.findIndex(r=>r.slug===slug));
        document.body.classList.add('lightbox-open');
      }else openLibrary(null,false,slug);
    }
  }
  window.addEventListener('hashchange',openRequested);
  openRequested();
})();
