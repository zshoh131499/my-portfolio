/* AI Business Simulator chapter player for the portfolio case study. */
(() => {
  'use strict';
  const box = document.querySelector('#crate');
  if (!box || !box.showModal) return;
  const $ = selector => box.querySelector(selector);
  const el = id => $('#or-' + id);
  const cinema=el('cinema'), film=$('video');
  let playIndex=-1, format='', opener, pendingSeek=null;
  const number = n => String(n).padStart(2,'0');
  const preference = matchMedia('(prefers-reduced-motion: reduce)');
  const quiet = () => preference.matches || window.siteMotion?.isPaused() || window.siteMotion?.getProfile().tier === 'static';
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
  function closeChapters(){
    if(!box.open)return;
    clearMedia();
    document.body.classList.remove('rotation-open','lightbox-open');
    box.close();
    if (location.hash==='#bizsim') {
      history.replaceState(history.state, '', location.pathname+location.search);
    }
    if(!opener) document.querySelector('.or-entry')?.focus({preventScroll:true});
    else if(opener?.getClientRects().length)opener.focus({preventScroll:true});
    else if(opener)document.querySelector('.stage-window')?.focus({preventScroll:true});
  }
  document.addEventListener('click',e=>{
    const button=e.target.closest('[data-rotation="play"][data-film="bizsim"]');
    if(!button)return;
    e.preventDefault();e.stopPropagation();
    openChapters(button);
  },true);
  el('exit').onclick=closeChapters;
  box.addEventListener('keydown',e=>e.stopPropagation());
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
  function openChapters(button){
    if(box.open)return;
    // The pinned preview forwards activation to the original card.
    opener=button?.matches('.proj-thumb') ? document.querySelector('.stage-window.is-film')||button : button;
    document.body.classList.add('rotation-open','lightbox-open');
    box.classList.toggle('or-quiet',!!quiet());
    box.showModal();
    box.scrollTop=0;
    el('summary').open=false;
    playIndex=-1;
    cueList();
    setStill(false);
    loadFilm(innerHeight>innerWidth?'phone':'wide',0,true);
    el('exit').focus({preventScroll:true});
  }
  for(const fmt of ['wide','phone'])el(fmt).onclick=()=>loadFilm(fmt,pendingSeek??film.currentTime,!film.paused);
  film.ontimeupdate=()=>{if(box.open && pendingSeek==null)displayCue(film.currentTime);};
  film.onerror=()=>{if(film.hasAttribute('src')) el('error').hidden=false;};
  box.addEventListener('cancel',e=>{e.preventDefault();closeChapters()});
  document.addEventListener('visibilitychange',()=>{if(document.hidden)film.pause()});
  preference.addEventListener('change',()=>box.classList.toggle('or-quiet',!!quiet()));
  function openRequested(){
    if(location.hash==='#rotation')location.replace('./On-Rotation.html');
    else if(location.hash==='#bizsim')openChapters(null);
    else if(box.open&&!opener)closeChapters();
  }
  window.addEventListener('hashchange',openRequested);
  function locateCard(){
    if(location.hash!=='#proj-bizsim')return;
    const project=document.getElementById('proj-bizsim');
    requestAnimationFrame(()=>{
      if(project&&!window.siteStage?.show(project,true)){
        project.scrollIntoView({block:project.offsetHeight>innerHeight-80?'start':'center',behavior:'instant'});
      }
    });
  }
  window.addEventListener('load',locateCard);
  window.addEventListener('hashchange',locateCard);
  openRequested();
})();
