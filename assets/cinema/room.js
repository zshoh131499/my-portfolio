(() => {
 'use strict';
 const $=s=>document.querySelector(s), id=s=>document.getElementById(s);
 const items=Array.from(document.querySelectorAll('.record'));
 const film=id('film'),screen=id('screen'),seek=id('seek'),motion=id('motion');
 const paths=[
   ['assets/cinema/V4-Wide.mp4','assets/cinema/V4-Phone.mp4'],
   ['assets/cinema/Borrowed-Light.mp4','assets/cinema/Borrowed-Light-Phone.mp4'],
   ['assets/rotation/ai-business-simulator-16x9.mp4','assets/rotation/ai-business-simulator-9x16.mp4']
 ];
 const durations=[20,68,38];
 const preference=matchMedia('(prefers-reduced-motion: reduce)');
 let stopped=preference.matches;
 let active=-1,all=false,portrait=false,selected=-1,returnTo=null,serial=0;
 let hideTimer,loadingTimer,keyTarget=false,caption='off',ownsFull=false;
 const vis=window.starfield||{pause(){},light(){},burst(){}};
 const name=i=>items[i].querySelector('strong').textContent;
 const tone=i=>items[i].style.getPropertyValue('--tone');
 const trackNumber=i=>String(i+1).padStart(2,'0');
 const icon=(el,key,label)=>{
  el.querySelector('use').setAttribute('href','#'+key);
  el.title=label;el.setAttribute('aria-label',label);
 };
 const label=t=>String(Math.floor(t/60)).padStart(2,'0')+':'+String(Math.floor(t%60)).padStart(2,'0');
 const syncMotion=()=>{
   icon(motion,stopped?'play':'pause',stopped?'Animate particles':'Pause particles');
   document.documentElement.classList.toggle('still',stopped);
   vis.pause(stopped,screen.open||document.hidden);
 };
 motion.onclick=()=>{stopped=!stopped;syncMotion();};
 preference.addEventListener?.('change',()=>{stopped=preference.matches;syncMotion()});
 document.addEventListener('visibilitychange',syncMotion);
 syncMotion();

 let pointerX=0,pointerY=0,vinylFrame=0,previous=0,rotation=0;
 // A single GL context creates all three pressings. Only the lifted one turns.
 const press=document.createElement('canvas');
 press.width=press.height=560;
 let shader;
 try{shader=window.pressVinyl?.(press)}catch{ /* CSS vinyl remains available. */ }
 function paint(i,angle=0,x=0,y=0){
   if(!shader)return;
   shader.paint(tone(i),angle,x,y);
   const c=items[i].querySelector('canvas'),ctx=c.getContext('2d');
   ctx.clearRect(0,0,c.width,c.height);ctx.drawImage(press,0,0,c.width,c.height);
 }
 function spin(t){
   vinylFrame=0;
   if(selected<0||stopped||screen.open||document.hidden)return;
   if(t-previous>=40){
     rotation+=Math.min(80,t-previous)*.00195;
     paint(selected,rotation,pointerX,pointerY);previous=t;
   }
   vinylFrame=requestAnimationFrame(spin);
 }
 function focusRecord(i){
   if(selected===i)return;
   if(selected>=0){
     const old=items[selected];old.classList.remove('lit');
     for(const key of ['--rx','--ry','--mx','--my'])old.style.removeProperty(key);
     paint(selected,rotation);
   }
   selected=i;pointerX=pointerY=0;
   if(i>=0){
    items[i].classList.add('lit');
    const r=items[i].querySelector('.jacket').getBoundingClientRect();
    vis.light(r,tone(i));
    if(!vinylFrame&&!stopped&&shader)vinylFrame=requestAnimationFrame(spin);
   }else vis.light(null);
 }
 for(const [i,el] of items.entries()){
   paint(i);
   el.onpointerenter=e=>{if(e.pointerType!=='touch'&&!screen.open)focusRecord(i)};
   el.onpointermove=e=>{
     if(stopped||e.pointerType==='touch'||screen.open)return;
     focusRecord(i);
     const box=el.getBoundingClientRect();
     pointerX=2*(e.clientX-box.left)/box.width-1;pointerY=2*(e.clientY-box.top)/box.height-1;
     el.style.setProperty('--mx',(50+pointerX*48)+'%');el.style.setProperty('--my',(50+pointerY*48)+'%');
     el.style.setProperty('--rx',(-pointerY*8)+'deg');el.style.setProperty('--ry',(pointerX*11)+'deg');
   };
   el.onpointerleave=()=>{if(selected===i&&!(keyTarget&&document.activeElement===el))focusRecord(-1)};
   el.onfocus=()=>{if(keyTarget&&!screen.open)focusRecord(i)};
   el.onblur=()=>{if(selected===i)focusRecord(-1)};
   el.onclick=()=>open(i,el,false);
 }
 id('playAll').onclick=()=>open(0,id('playAll'),true);
 function open(i,source,queue,route=true){
   if(screen.open)return;
   all=queue;returnTo=source;
   const box=source.querySelector('.jacket')?.getBoundingClientRect()||source.getBoundingClientRect();
   const x=box.left+box.width*.5,y=box.top+box.height*.5;
   focusRecord(-1);
   if(route)history.pushState({cinema:true},'','#'+items[i].dataset.id);
   screen.showModal();syncMotion();id('leave').focus({preventScroll:true});
   play(i);
   if(!stopped&&screen.animate){
     vis.iris?.(screen,x,y,tone(i),box.width);
     const ox=x+'px '+y+'px';
     const r=Math.max(box.width*.32,25);
     screen.animate([{clipPath:'circle('+r+'px at '+ox+')',opacity:.3},{clipPath:'circle(150vmax at '+ox+')',opacity:1}],{duration:580,easing:'cubic-bezier(.42,.02,.16,1)'});
   }
 }
 function show(){
   screen.classList.remove('dark');
   clearTimeout(hideTimer);
   if(!film.paused&&!film.ended&&screen.open&&!keyTarget){
    hideTimer=setTimeout(()=>{if(!film.paused&&!film.ended&&!screen.matches(':has(input:active)'))screen.classList.add('dark')},1900);
   }
 }
 function message(s){
   id('notice').textContent=s;id('notice').hidden=!s;
 }
 // Inline our two tiny WebVTT transcripts so the downloaded edition works offline.
 const cues={"en": [[1.19, 4.97, "Last night, I borrowed a little daylight"], [5.13, 7.29, "from a flock of birds."], [12.02, 15.24, "I drew one loop in the air,"], [15.79, 19.28, "and the wind learned my handwriting."], [21.37, 24.04, "It was night everywhere"], [24.11, 29.02, "except at the tip of one blade of grass."], [30.0, 31.98, "I touched it once."], [39.25, 42.76, "The sound fell all night,"], [43.07, 46.1, "grain by grain."], [47.98, 50.21, "I promised the birds"], [50.26, 53.09, "their daylight back by morning."], [59.22, 62.54, "I hope they like flowers."]], "zh": [[1.19, 4.97, "昨夜，我借了一小会儿白天。"], [5.13, 7.29, "向一群鸟借的。"], [12.02, 15.24, "我在半空画了个圈，"], [15.79, 19.28, "风便有了我的笔迹。"], [21.37, 24.04, "天都黑了。"], [24.11, 29.02, "只有一根草的尖上，还是白天。"], [30.0, 31.98, "我轻轻碰了它一下。"], [39.25, 42.76, "那一声，落了整整一夜。"], [43.07, 46.1, "一粒，又一粒。"], [47.98, 50.21, "我答应过那群鸟，"], [50.26, 53.09, "天一亮，就把白天还给它们。"], [59.22, 62.54, "不知道它们喜不喜欢花。"]]};
 const verse=id('verse');
 function line(t){
   const words=active===1&&caption!=='off'?cues[caption].find(([a,b])=>a<=t&&b>t)?.[2]:'';
   if(verse.textContent!==(words||''))verse.textContent=words||'';
   verse.hidden=!words;verse.lang=caption==='zh'?'zh-Hans':'en';
 }
 function captions(){
   line(film.currentTime);
   id('sub').textContent=caption==='off'?'CC':caption.toUpperCase();
   id('sub').title=caption==='off'?'Show English captions':caption==='en'?'Show Chinese captions':'Hide captions';
   id('sub').setAttribute('aria-label',id('sub').title);
 }
 function move(t){
   if(!Number.isFinite(t))t=0;
   const span=film.duration||durations[active]||1;
   line(t);seek.max=span;
   seek.value=t;seek.style.setProperty('--pct',Math.min(100,100*t/span)+'%');
   seek.setAttribute('aria-valuetext',label(t)+' of '+label(span));
   $('#clock time').textContent=label(t);$('#clock span').textContent=label(span);
 }
 function attempt(n=serial){
   const flight=film.play();
   if(flight)flight.catch(e=>{
     if(n!==serial||e.name==='AbortError')return;
     clearTimeout(loadingTimer);
     if(e.name==='NotAllowedError'){message('');id('resume').hidden=false;show()}
     else message('Couldn’t open this film. Try another record.');
   });
 }
 function play(i,keep=null){
   const n=++serial;
   active=(i+items.length)%items.length;
   film.pause();film.replaceChildren();
   clearTimeout(loadingTimer);message('');
   id('resume').hidden=true;
   const poem=active===1;
   portrait=keep?keep.portrait:matchMedia('(orientation:portrait)').matches;
   const src=paths[active][portrait?1:0];
   id('number').textContent=trackNumber(active)+' / 03';
   $('#now strong').textContent=name(active);
   film.setAttribute('aria-label',name(active));
   id('format').textContent=portrait?(poem?'16:10':'16:9'):'9:16';
   id('format').title=id('format').ariaLabel=portrait?'Switch to landscape':'Switch to portrait';
   id('sub').hidden=!poem;
   screen.dataset.film=items[active].dataset.id;
   screen.dataset.frame=portrait?'portrait':'wide';
   if(history.state?.cinema&&location.hash!=='#'+screen.dataset.film)
     history.replaceState({cinema:true},'','#'+screen.dataset.film);
   verse.hidden=true;
   film.onloadedmetadata=()=>{
     if(n!==serial)return;
     if(keep)film.currentTime=Math.min(keep.time,film.duration);
     move(keep?.time||0);captions();
   };
   film.src=src;film.load();move(keep?.time||0);
   if(!keep?.paused){
     loadingTimer=setTimeout(()=>{if(n===serial&&film.readyState<2)message('Loading film…')},650);
     attempt(n);
   }else{id('resume').hidden=false;state()}
   show();
 }
 function state(){
   if(!screen.open)return;
   const finished=film.ended;
   const key=finished?'spin':film.paused?'play':'pause';
   const title=finished?'Replay':film.paused?'Play':'Pause';
   icon(id('toggle'),key,title);
   icon(id('resume'),finished?'spin':'play',finished?'Replay':'Resume playback');
   id('resume').hidden=!film.paused;
   if(!film.paused)message('');
   show();
 }
 function leave(back=true){
   if(!screen.open)return;
   ++serial;clearTimeout(loadingTimer);clearTimeout(hideTimer);
   if(ownsFull&&document.fullscreenElement)document.exitFullscreen().catch(()=>{});
   ownsFull=false;
   screen.close();
   film.pause();film.onloadedmetadata=null;film.replaceChildren();film.removeAttribute('src');film.load();
   message('');syncMotion();returnTo?.focus({preventScroll:true});
   if(keyTarget&&items.includes(returnTo))focusRecord(items.indexOf(returnTo));
   if(!stopped&&returnTo){const box=returnTo.getBoundingClientRect();vis.burst(box.left+box.width/2,box.top+box.height*.42,tone(active))}
   if(back&&history.state?.cinema)history.back();
   else if(back&&links.has(location.hash.slice(1)))history.replaceState(null,'',location.pathname+location.search);
 }
 screen.oncancel=e=>{e.preventDefault();leave()};
 id('leave').onclick=()=>leave();
 id('prev').onclick=()=>play(active-1);
 id('nextFilm').onclick=()=>play(active+1);
 id('format').onclick=()=>play(active,{time:film.currentTime,paused:film.paused,portrait:!portrait});
 id('sub').onclick=()=>{caption=caption==='off'?'en':caption==='en'?'zh':'off';captions()};
 function toggle(){
   if(film.paused||film.ended){if(film.ended)film.currentTime=0;attempt()}
   else film.pause();
 }
 id('toggle').onclick=toggle;id('resume').onclick=toggle;
 film.onclick=()=>{if(screen.classList.contains('dark')&&matchMedia('(pointer:coarse)').matches)show();else toggle()};
 film.onplay=state;film.onpause=state;
 film.onplaying=()=>{clearTimeout(loadingTimer);message('');state()};
 film.ontimeupdate=()=>{if(!seek.matches(':active'))move(film.currentTime)};
 film.onended=()=>{
   if(all&&active<items.length-1)play(active+1);
   else{all=false;state();show()}
 };
 film.onerror=()=>{if(screen.open&&film.hasAttribute('src')){clearTimeout(loadingTimer);message('Couldn’t open this film. Choose another record.')}};
 seek.oninput=()=>{if(film.readyState)film.currentTime=+seek.value;move(+seek.value);show()};
 id('sound').onclick=()=>{film.muted=!film.muted};
 film.onvolumechange=()=>icon(id('sound'),film.muted?'quiet':'loud',film.muted?'Unmute':'Mute');
 const full=id('full');full.hidden=!document.fullscreenEnabled&&!film.webkitEnterFullscreen;
 full.onclick=async()=>{
   try{if(document.fullscreenElement)await document.exitFullscreen();
   else if(document.fullscreenEnabled){await document.documentElement.requestFullscreen();ownsFull=true}
   else film.webkitEnterFullscreen()}catch{if(film.webkitEnterFullscreen)film.webkitEnterFullscreen()}
 };
 document.onfullscreenchange=()=>icon(full,document.fullscreenElement?'collapse':'expand',document.fullscreenElement?'Exit fullscreen':'Fullscreen');
 screen.onpointermove=()=>{keyTarget=false;show()};
 screen.onfocusin=show;
 window.addEventListener('pointerdown',()=>{keyTarget=false},true);
 window.addEventListener('keydown',e=>{
   if(e.altKey||e.ctrlKey||e.metaKey)return;
   keyTarget=e.key==='Tab'||!screen.open;
   const axis=e.key==='ArrowRight'?1:e.key==='ArrowLeft'?-1:0;
   if(!screen.open){
     if(axis){const at=items.indexOf(document.activeElement);items[(at<0?(axis>0?0:2):(at+axis+3)%3)].focus();e.preventDefault()}
     return;
   }
   show();
   if(e.key==='Escape'){e.preventDefault();leave();return}
   if(e.target===seek&&axis)return;
   if(axis){e.preventDefault();play(active+axis)}
   if(e.key===' '&&!(e.target.tagName==='BUTTON'&&e.target.matches(':focus-visible')&&e.target!==id('leave'))){e.preventDefault();toggle()}
   if(e.key==='k')toggle();
   if(e.key==='m')id('sound').click();
   if(e.key==='f')full.click();
   if(e.key==='c'&&active===1)id('sub').click();
 });
 const links=new Map(items.map((b,i)=>[b.dataset.id,i]));
 function requested(){
   const i=links.get(location.hash.slice(1));
   if(i!==undefined){if(screen.open){if(i!==active)play(i)}else open(i,items[i],false,false)}else if(screen.open)leave(false);
 }
 window.addEventListener('hashchange',requested);
 window.addEventListener('popstate',requested);
 window.addEventListener('pagehide',()=>{if(screen.open)leave(false)});
 requested();
})();
