/* Hero drop: click anywhere in the hero and a handful of Toby's own works burst
   out of that point as die-cut stickers, then tumble and drift down like paper.
   Each sticker is a two-sided card in CSS 3D (art on the front, cream paper on
   the back) moved by a small physics loop: an outward impulse, gravity, air drag
   that grows as the card tips flat to the fall,
   and spin. Each card rocks around facing the viewer like a falling leaf, and
   the rocking tips it sideways so it sways as it drifts down. A light from the upper left shades the card and slides a highlight
   across it as it turns. Cards that fall through the hero window's waterline
   splash a ripple. On first load a few cards drift down on their own so the idea
   is discoverable. Cards that reach the water inside the window sink into it. Nothing runs under reduced motion, Pause Motion or the Static
   profile; the loop only runs while cards are alive. Clicking a card opens
   that work. */
(function(){
  'use strict';

  var hero=document.getElementById('hero');
  if(!hero||!window.requestAnimationFrame)return;
  var root=document.documentElement;
  var reduceQuery=window.matchMedia('(prefers-reduced-motion: reduce)');
  var ART='assets/images/art/';

  /* Works as stickers: image, die-cut shape and, for polaroids, a caption.
     Clicking a card opens the work: 3D pieces in the site's lightbox at their
     3D Worlds image (view), the rest on their ArtStation page (art). */
  var AS='https://www.artstation.com/artwork/';
  var WORKS=[
    {img:'3d-last-train',shape:'polaroid',cap:'Last Train',view:'last-train'},
    {img:'3d-pool-of-dread',shape:'roundsq',view:'pool-of-dread'},
    {img:'3d-normal-dream',shape:'polaroid',cap:'A Normal Dream',view:'normal-dream'},
    {img:'3d-normal-dream-heart',shape:'heart',view:'normal-dream'},
    {img:'3d-cybernetic-seascape',shape:'circle',view:'cybernetic-seascape'},
    {img:'3d-orbital-harmony',shape:'diamond',view:'collage'},
    {img:'3d-rifle-shatter',shape:'burst',view:'collage'},
    {img:'3d-lighting-test',shape:'roundsq',view:'collage'},
    {img:'cyber-pop-sphere',shape:'circle',art:'mAzaQ9'},
    {img:'serene-lotus-pond',shape:'circle'},
    {img:'the-tome-of-ethereal-whispers',shape:'hex',art:'bg0GAE'},
    {img:'temple-in-the-clouds',shape:'roundsq',art:'XJ1mO3'},
    {img:'firework',shape:'burst',art:'0l3y9Y'},
    {img:'ethereal-evaporation',shape:'circle',view:'ethereal-evaporation'},
    {img:'nft-coin',shape:'diamond',art:'dya5YJ'},
    {img:'hand-puppy-rigging-animation',shape:'heart',art:'a0EPWq'},
    {img:'the-sentinel-of-sunset',shape:'star',art:'98NARq'},
    {img:'reverie-on-the-last-train',shape:'polaroid',cap:'Reverie',view:'last-train'},
    {img:'storyboard-design',shape:'polaroid',cap:'Storyboard',art:'V2Egrb'}
  ];

  var G=1400;            /* gravity, px/s² */
  var MAX_CARDS=64;
  var PERSPECTIVE=1100;
  var D=Math.PI/180;
  var LIGHT=norm([-.45,-.55,.7]);
  var HALF=norm([LIGHT[0],LIGHT[1],LIGHT[2]+1]);

  var layer=null,cards=[],frameId=0,last=0,deck=[],deckIndex=0,rained=false;

  function norm(v){var l=Math.hypot(v[0],v[1],v[2])||1;return [v[0]/l,v[1]/l,v[2]/l];}
  function rand(a,b){return a+Math.random()*(b-a);}
  function sign(){return Math.random()<.5?-1:1;}
  function clamp(v,a,b){return v<a?a:v>b?b:v;}

  function profileTier(){try{return window.siteMotion?window.siteMotion.getProfile().tier:'full';}catch(error){return 'full';}}
  function allowed(){
    if(reduceQuery.matches)return false;
    var motion=window.siteMotion;
    try{if(motion&&(motion.isPaused()||!motion.isAllowed()))return false;}catch(error){}
    return profileTier()!=='static';
  }
  function windowMode(){return root.classList.contains('has-hero-window');}
  function host(){return (windowMode()&&hero.querySelector('.hero-stage'))||hero;}

  function ensureLayer(){
    var parent=host();
    if(layer&&layer.parentNode===parent)return layer;
    if(layer&&layer.parentNode)layer.parentNode.removeChild(layer);
    layer=document.createElement('div');
    layer.className='hero-drop';
    layer.setAttribute('aria-hidden','true');
    parent.appendChild(layer);
    return layer;
  }

  /* Deal works from a shuffled deck so one burst rarely repeats a piece. */
  function nextWork(){
    if(deckIndex>=deck.length){
      deck=WORKS.slice();
      for(var i=deck.length-1;i>0;i--){var j=Math.floor(Math.random()*(i+1));var t=deck[i];deck[i]=deck[j];deck[j]=t;}
      deckIndex=0;
    }
    return deck[deckIndex++];
  }

  function face(cls,work){
    var el=document.createElement('div');
    el.className='drop-face '+cls+' drop-'+work.shape;
    if(cls==='drop-front'){
      var img=document.createElement('img');
      img.src=ART+work.img+'.webp';
      img.alt='';
      img.decoding='async';
      img.draggable=false;
      el.appendChild(img);
      if(work.cap){var cap=document.createElement('span');cap.className='drop-cap';cap.textContent=work.cap;el.appendChild(cap);}
    }else if(work.shape==='polaroid'){
      var mark=document.createElement('span');mark.className='drop-cap';mark.textContent='Toby Tang ✦';el.appendChild(mark);
    }
    el.appendChild(document.createElement('i')).className='drop-sheen';
    return el;
  }

  function spawn(x,y,v,size){
    if(cards.length>=MAX_CARDS){var old=cards.shift();if(old.el.parentNode)old.el.parentNode.removeChild(old.el);}
    var work=nextWork();
    var w=size*(work.shape==='polaroid'?.86:1),h=work.shape==='polaroid'?size*1.04:size;
    var el=document.createElement('div');
    el.className='drop';
    if(work.view)el.dataset.view=work.view;else el.dataset.art=work.art?AS+work.art:'https://tobytang.artstation.com/';
    el.style.width=w.toFixed(0)+'px';
    el.style.height=h.toFixed(0)+'px';
    el.style.marginLeft=(-w/2).toFixed(0)+'px';
    el.style.marginTop=(-h/2).toFixed(0)+'px';
    el.appendChild(face('drop-front',work));
    el.appendChild(face('drop-back',work));
    ensureLayer().appendChild(el);
    var card={el:el,x:x,y:y,z:v.z0||0,vx:v.vx,vy:v.vy,vz:v.vz,
      rx:rand(-20,20),ry:rand(-20,20),rz:rand(-30,30),
      wx:sign()*rand(.3,1)*v.flip,wy:sign()*rand(.3,1)*v.flip,wz:sign()*rand(.3,1)*v.spin,
      kv:rand(2.4,3.5),rock:rand(22,40),fx:rand(3,5),fy:rand(2.3,4.2),px:rand(0,6.3),py:rand(0,6.3),
      age:0,pop:v.pop!==false,prevY:y,sink:0};
    cards.push(card);
    return card;
  }

  function burst(x,y){
    var lite=profileTier()==='lite';
    var small=window.innerWidth<700;
    var n=small?6:lite?7:10;
    var scale=clamp(window.innerWidth/1440,.62,1.15);
    for(var i=0;i<n;i++){
      /* fan the cards evenly around the upper half, then jitter, so none overlap at launch */
      var angle=(-152+124*(i+.5)/n+rand(-8,8))*D;
      var speed=rand(1400,2500)*(small?.65:1);
      spawn(x,y,{vx:Math.cos(angle)*speed,vy:Math.sin(angle)*speed,vz:rand(-560,360),flip:rand(160,480),spin:rand(120,420)},rand(78,124)*scale);
    }
    start();
  }

  /* First visit: a few works drift down over the window, no click needed. */
  function rain(){
    if(rained||!allowed())return;
    rained=true;
    var box=ensureLayer().getBoundingClientRect();
    var from=windowMode()?box.width*.52:box.width*.15,to=box.width*.96;
    var scale=clamp(window.innerWidth/1440,.62,1.15);
    var n=window.innerWidth<700?3:6;
    for(var i=0;i<n;i++){
      (function(k){
        window.setTimeout(function(){
          if(!allowed())return;
          spawn(from+(to-from)*(k+.5)/n+rand(-30,30),-90,{vx:rand(-40,40),vy:rand(40,120),vz:rand(-260,140),flip:rand(40,140),spin:rand(30,120),pop:false},rand(82,116)*scale);
          start();
        },k*260);
      })(i);
    }
  }

  function start(){
    if(frameId)return;
    last=performance.now();
    frameId=requestAnimationFrame(step);
  }

  function clear(){
    cards.forEach(function(card){if(card.el.parentNode)card.el.parentNode.removeChild(card.el);});
    cards=[];
    if(frameId){cancelAnimationFrame(frameId);frameId=0;}
  }

  function step(now){
    frameId=0;
    var dt=Math.min(.033,Math.max(.001,(now-last)/1000));
    last=now;
    if(!layer){return;}
    var box=layer.getBoundingClientRect();
    var W=box.width,H=box.height,ox=W/2,oy=H/2;
    var windowEl=windowMode()&&!hero.classList.contains('is-diving')?document.getElementById('heroWindow'):null;
    var wr=windowEl?windowEl.getBoundingClientRect():null;
    var scene=window.siteHeroScene;

    for(var i=cards.length-1;i>=0;i--){
      var c=cards[i];
      c.age+=dt;
      /* orientation: a damped spring holds the card near face-on (the nearest whole
         turn) while a slow rock swings it, so it flips at the burst then flutters */
      var settle=c.pop?Math.min(1,c.age/.7):1;
      var tx=Math.round(c.rx/360)*360+c.rock*settle*Math.sin(c.age*c.fx+c.px);
      var ty=Math.round(c.ry/360)*360+c.rock*.85*settle*Math.sin(c.age*c.fy+c.py);
      c.wx+=((tx-c.rx)*26-c.wx*5)*dt;
      c.wy+=((ty-c.ry)*26-c.wy*5)*dt;
      c.wz*=Math.exp(-.6*dt);
      c.rx+=c.wx*dt;c.ry+=c.wy*dt;c.rz+=c.wz*dt;

      var a=c.rx*D,b=c.ry*D;
      /* card normal after rotateX(a) rotateY(b); rotateZ leaves it alone */
      var nx=Math.sin(b),ny=-Math.sin(a)*Math.cos(b),nz=Math.cos(a)*Math.cos(b);
      /* paper: drag grows as it tips flat to the fall, and the tip makes it glide sideways.
         The throw cuts through the air first; the card only catches it as the launch fades. */
      var air=.42+.58*settle;
      var kv=c.kv*air*(1+.9*Math.abs(ny)*settle);
      var qd=.001*Math.hypot(c.vx,c.vy);   /* quadratic drag: fast throws brake hard */
      c.vy+=(G-c.vy*(kv+qd))*dt;
      c.vx+=(-nx*Math.max(0,c.vy)*1.3-c.vx*(2*air+qd))*dt;
      c.vz-=c.vz*1.2*dt;
      if(c.sink){c.sink+=dt;c.vy*=Math.exp(-7*dt);c.vx*=Math.exp(-5*dt);}
      c.x+=c.vx*dt;c.y+=c.vy*dt;c.z=clamp(c.z+c.vz*dt,-620,380);

      var k=c.pop?Math.min(1,c.age/.18):1;
      if(c.pop&&k<1){var t=k-1;k=1+2.2*t*t*t+1.2*t*t;}
      c.el.style.zIndex=String(100+Math.round(c.z/12));
      if(c.sink)c.el.style.opacity=Math.max(0,1-c.sink/.45).toFixed(2);
      c.el.style.transform='translate3d('+c.x.toFixed(1)+'px,'+c.y.toFixed(1)+'px,'+c.z.toFixed(1)+'px) rotateX('+c.rx.toFixed(1)+'deg) rotateY('+c.ry.toFixed(1)+'deg) rotateZ('+c.rz.toFixed(1)+'deg) scale('+k.toFixed(3)+')';

      /* light: shade turns away from the light, a highlight slides across */
      var s=nz>=0?1:-1,fx=nx*s,fy=ny*s,fz=nz*s;
      var diffuse=fx*LIGHT[0]+fy*LIGHT[1]+fz*LIGHT[2];
      var spec=Math.pow(Math.max(0,fx*HALF[0]+fy*HALF[1]+fz*HALF[2]),28)*.9;
      c.el.style.setProperty('--shade',(clamp(.7-diffuse,0,.7)*.52).toFixed(3));
      c.el.style.setProperty('--spec',spec.toFixed(3));
      c.el.style.setProperty('--gx',(50+fx*130).toFixed(0)+'%');
      c.el.style.setProperty('--gy',(50+fy*130).toFixed(0)+'%');

      /* projected centre, for the splash and for culling */
      var p=PERSPECTIVE/(PERSPECTIVE-c.z);
      var px=ox+(c.x-ox)*p,py=oy+(c.y-oy)*p;
      if(wr&&scene&&scene.ripple){
        var cx=box.left+px,cy=box.top+py,water=wr.top+wr.height*.74;
        var prev=box.top+c.prevY;
        /* cards behind the front plane drop into the water; nearer ones pass in front */
        if(!c.sink&&c.z<60&&prev<water&&cy>=water&&cx>wr.left+10&&cx<wr.right-10&&c.vy>0){
          c.sink=.001;
          scene.ripple((cx-wr.left)/wr.width,.77,clamp(c.vy/700,.4,.9));
        }
      }
      c.prevY=py;
      if(c.sink>.45||py>H+180||px<-320||px>W+320||c.age>11){
        if(c.el.parentNode)c.el.parentNode.removeChild(c.el);
        cards.splice(i,1);
      }
    }
    if(cards.length)frameId=requestAnimationFrame(step);
  }

  function openWork(card){
    var view=card.dataset.view;
    if(view&&window.siteLightbox&&window.siteLightbox.open('proj-worlds','assets/images/3d-worlds-'+view+'.webp'))return;
    window.open(card.dataset.art||'https://tobytang.artstation.com/','_blank','noopener');
  }

  var IGNORE='a,button,input,textarea,select,label,[role="button"],.hw-sticker,.hero-motion-toggle';
  hero.addEventListener('click',function(event){
    var card=event.target.closest&&event.target.closest('.drop');
    if(card){openWork(card);return;}
    if(!allowed()||hero.classList.contains('is-diving'))return;
    if(event.target.closest&&event.target.closest(IGNORE))return;
    var box=ensureLayer().getBoundingClientRect();
    burst(event.clientX-box.left,event.clientY-box.top);
  });

  /* Stop everything the moment motion is paused or reduced. */
  if(window.siteMotion&&window.siteMotion.subscribe)window.siteMotion.subscribe(function(){if(!allowed())clear();});
  reduceQuery.addEventListener&&reduceQuery.addEventListener('change',function(){if(!allowed())clear();});
  document.addEventListener('visibilitychange',function(){if(document.hidden)clear();});

  /* Let the first rain fall once the hero has settled, and only near the top. */
  function scheduleRain(){
    window.setTimeout(function(){
      if(window.scrollY<window.innerHeight*.3)rain();
    },2300);
  }
  if(document.readyState==='complete')scheduleRain();else window.addEventListener('load',scheduleRain,{once:true});

  window.siteHeroDrop={burst:function(x,y){var box=ensureLayer().getBoundingClientRect();burst(typeof x==='number'?x:box.width*.7,typeof y==='number'?y:box.height*.4);},rain:function(){rained=false;rain();},count:function(){return cards.length;},clear:clear};
})();
