/* Work stage: on large fine-pointer screens the Selected Work grid becomes one
   pinned, scroll-driven scene. A single glass window holds the project image
   and morphs between per-project poses while copy, satellite images, the
   chapter rail and the counter follow the same continuous chapter position.
   The original grid stays in the DOM as the fallback for touch, small screens,
   reduced motion, Pause Motion and the Lite / Static profiles. */
(function(){
  'use strict';

  var root=document.documentElement;
  var section=document.getElementById('projects');
  var grid=section?section.querySelector('.projects-layout'):null;
  if(!section||!grid||!window.requestAnimationFrame)return;
  var projects=Array.prototype.slice.call(grid.querySelectorAll('.proj'));
  if(projects.length<2)return;

  var siteMotion=window.siteMotion||null;
  var fineQuery=window.matchMedia('(hover: hover) and (pointer: fine)');
  var reduceQuery=window.matchMedia('(prefers-reduced-motion: reduce)');
  var sizeQuery=window.matchMedia('(min-width: 1024px) and (min-height: 620px)');

  /* Window pose per chapter, in viewport fractions: centre x, width, aspect,
     resting tilt, then the copy column (left edge and width). */
  var POSES=[
    {cx:.33,w:.50,ar:1.6,ry:12,rx:3,cl:.64,cw:.30},
    {cx:.69,w:.50,ar:1.6,ry:-13,rx:3,cl:.06,cw:.33},
    {cx:.30,w:.27,ar:.8,ry:15,rx:2,cl:.52,cw:.36},
    {cx:.68,w:.52,ar:1.78,ry:-10,rx:4,cl:.06,cw:.33},
    {cx:.36,w:.56,ar:2.2,ry:9,rx:3,cl:.68,cw:.26},
    {cx:.688,w:.51,ar:1.6,ry:-9,rx:2,cl:.06,cw:.325},
    {cx:.33,w:.5,ar:16/9,ry:5,rx:1,cl:.62,cw:.32}
  ];
  /* Satellite anchors relative to the window box, kept on the side away from the copy. */
  var SAT_RIGHT=[{x:.98,y:.44,d:1},{x:.74,y:1.01,d:.55},{x:.66,y:-.03,d:.3}];
  var SAT_LEFT=[{x:.02,y:.46,d:1},{x:.26,y:1.01,d:.55},{x:.34,y:-.03,d:.3}];
  var ACCENTS={'label-ai':[94,234,212],'label-vfx':[255,107,127],'label-game':[192,132,252],'label-ux':[0,212,255],'label-sammy':[196,181,253],'label-3d':[255,179,138]};
  var HOLD=.62;      /* share of a chapter that rests before the morph starts */
  var SCREENS=.9;    /* scroll length of one chapter, in viewport heights */

  var N=projects.length;
  var UNITS=(N-1)+.7;
  var built=null;
  var jump=null;     /* goTo of the live stage, for links to a single project */

  // Share one silent preview between the responsive card and the pinned stage.
  // An inactive slide is transparent but can still intersect the viewport.
  var preview=grid.querySelector('video[data-preview-src]');
  var previewInView=false;
  function syncPreview(){
    if(!preview)return;
    var active=!root.classList.contains('has-stage')||preview.parentNode.classList.contains('is-film');
    if(!active||!previewInView||document.hidden||reduceQuery.matches||
       (siteMotion&&!siteMotion.isAllowed())||document.body.classList.contains('lightbox-open')){
      if(!preview.paused)preview.pause();
      return;
    }
    if(!preview.hasAttribute('src'))preview.src=preview.dataset.previewSrc;
    if(preview.paused)preview.play().catch(function(){ /* Leave the poster and full player available. */ });
  }
  if(preview&&'IntersectionObserver' in window){
    preview.muted=true;
    new IntersectionObserver(function(entries){
      previewInView=entries[entries.length-1].intersectionRatio>=.25;
      syncPreview();
    },{threshold:[0,.25]}).observe(preview);
    if(siteMotion)siteMotion.subscribe(syncPreview);
    window.addEventListener('pageshow',syncPreview);
  }

  function clamp(v,a,b){return v<a?a:v>b?b:v;}
  function lerp(a,b,k){return a+(b-a)*k;}
  function smoother(k){return k*k*k*(k*(6*k-15)+10);}
  function el(tag,cls,html){var node=document.createElement(tag);if(cls)node.className=cls;if(html)node.innerHTML=html;return node;}
  function pad(n){return n<10?'0'+n:String(n);}
  function rnd(i,salt){var v=Math.sin(i*127.1+salt*311.7)*43758.5453;return v-Math.floor(v);}

  function allowed(){
    if(reduceQuery.matches||!fineQuery.matches||!sizeQuery.matches)return false;
    if(!siteMotion)return true;
    try{return siteMotion.getProfile().tier==='full'&&!siteMotion.isPaused();}catch(error){return true;}
  }

  function build(){
    var stage=el('div','stage');
    stage.setAttribute('role','group');
    stage.setAttribute('aria-label','Selected work showcase');
    stage.style.setProperty('--stage-screens',(UNITS*SCREENS+1).toFixed(3));
    var sticky=el('div','stage-sticky');
    stage.appendChild(sticky);

    var sky=el('div','stage-sky');
    var ambient=el('div','stage-ambient');
    var fx=el('canvas','stage-fx');
    var ghosts=el('div','stage-ghosts');
    sky.appendChild(ambient);
    sky.appendChild(fx);
    sky.appendChild(ghosts);
    var ctx=fx.getContext('2d');
    sky.setAttribute('aria-hidden','true');
    sticky.appendChild(sky);

    var win=el('button','stage-window');
    win.type='button';
    var labels=el('span','stage-labels');
    var strip=el('span','stage-strip');
    var chapters=projects.map(function(project,index){
      var thumb=project.querySelector('.proj-thumb');
      var hero=thumb?thumb.querySelector('img'):null;
      var info=project.querySelector('.proj-info');
      var label=project.querySelector('.proj-label');
      var title=project.querySelector('h3');
      var pose=POSES[index%POSES.length];
      var accent=[0,212,255];
      if(label)Object.keys(ACCENTS).forEach(function(key){if(label.classList.contains(key))accent=ACCENTS[key];});

      var bloom=project.id==='proj-borrowed-light';
      var film=preview&&thumb===preview.parentNode;
      var slide=film?preview:el(bloom?'video':'img','stage-slide');
      if(film)slide.classList.add('stage-slide');
      if(bloom){
        slide.muted=true;
        slide.loop=true;
        slide.playsInline=true;
        slide.preload='none';
        slide.poster=hero.getAttribute('src');
        slide.dataset.bloomLoop='';
        slide.setAttribute('aria-hidden','true');
      }else if(hero){
        slide.src=hero.dataset.lightboxSrc||hero.getAttribute('src');
        slide.alt=hero.dataset.lightboxAlt||hero.alt;
      }
      slide.decoding='async';
      slide.draggable=false;
      win.appendChild(slide);
      var glow=el('img','stage-glow');
      glow.src=bloom||film?slide.poster:slide.src;
      glow.alt='';
      glow.style.setProperty('--ax',(pose.cx*100).toFixed(0)+'%');
      ambient.appendChild(glow);
      var ghost=el('span','stage-ghost',pad(index+1));
      ghosts.appendChild(ghost);

      var chip=el('span','stage-chip stage-label');
      chip.textContent=label?label.textContent:'';
      labels.appendChild(chip);
      strip.appendChild(el('i','',pad(index+1)));

      var panel=el('article','stage-panel');
      if(info){
        var copy=info.cloneNode(true);
        if(!copy.querySelector('.featured-case-kicker')){
          var kicker=el('div','stage-kicker');
          kicker.appendChild(el('span','',label?label.textContent:'Project'));
          kicker.appendChild(el('span','',pad(index+1)+' / '+pad(N)));
          copy.insertBefore(kicker,copy.firstChild);
        }
        panel.appendChild(copy);
      }
      sticky.appendChild(panel);

      var anchors=pose.cx>.5?SAT_RIGHT:SAT_LEFT;
      var gallery=Array.prototype.slice.call(project.querySelectorAll('.gallery-thumb'));
      /* data-stage-sats caps the satellites: a collage card already shows several works in its window. */
      var satLimit=project.hasAttribute('data-stage-sats')?Number(project.getAttribute('data-stage-sats'))||0:anchors.length;
      // Keep the full gallery below the film so the labels remain readable.
      var sats=(film?gallery:gallery.slice(0,Math.min(anchors.length,satLimit))).map(function(source,k){
        var image=source.querySelector('img');
        var sat=el('button',film?'stage-sat film-still':'stage-sat','<span></span>');
        sat.type='button';
        sat.setAttribute('aria-label',source.getAttribute('aria-label')||'Open image');
        var copyImage=el('img');
        copyImage.src=image.getAttribute('src');
        copyImage.alt='';
        copyImage.loading='lazy';
        copyImage.decoding='async';
        sat.firstChild.appendChild(copyImage);
        sat.firstChild.style.setProperty('--d',(-k*2.3-index).toFixed(1)+'s');
        sat.addEventListener('click',function(){proxy(source,sat);});
        sticky.appendChild(sat);
        var ratio=(Number(image.getAttribute('width'))||4)/(Number(image.getAttribute('height'))||3);
        return {node:sat,anchor:film?{d:0}:anchors[k],ratio:ratio,x:0,y:0,w:0,h:0,on:null};
      });

      return {
        project:project,thumb:thumb,slide:slide,film:film,chip:chip,panel:panel,sats:sats,pose:pose,accent:accent,glow:glow,ghost:ghost,
        fromRight:index>0&&pose.cx<POSES[(index-1)%POSES.length].cx,side:pose.cl<.5?-1:1,
        name:project.getAttribute('data-stage-label')||(title?title.textContent:'Project '+(index+1)),
        title:title?title.textContent:'project',
        parts:panel.firstChild?Array.prototype.slice.call(panel.firstChild.children):[],
        box:null,shown:null
      };
    });

    var chips=el('span','stage-chips');
    chips.appendChild(labels);
    var count=el('span','stage-chip stage-count');
    var digits=el('span','stage-digits');
    digits.appendChild(strip);
    count.appendChild(digits);
    count.appendChild(el('span','',' / '+pad(N)));
    count.setAttribute('aria-hidden','true');
    chips.appendChild(count);
    win.appendChild(el('span','stage-glare'));
    var glint=el('span','stage-glint');
    win.appendChild(glint);
    win.appendChild(chips);
    win.appendChild(el('span','stage-hint','Drag <span aria-hidden="true">↔</span> · View <span aria-hidden="true">↗</span>'));
    sticky.insertBefore(win,sky.nextSibling);

    var rail=el('div','stage-rail');
    rail.setAttribute('role','navigation');
    rail.setAttribute('aria-label','Projects');
    var indicator=el('span','stage-rail-ind');
    indicator.setAttribute('aria-hidden','true');
    rail.appendChild(indicator);
    var pills=chapters.map(function(chapter,index){
      var pill=el('button');
      pill.type='button';
      pill.textContent=chapter.name;
      pill.addEventListener('click',function(){goTo(index);});
      rail.appendChild(pill);
      return pill;
    });
    sticky.appendChild(rail);

    section.appendChild(stage);
    root.classList.add('has-stage');

    var vw=1,vh=1,dpr=1;
    var lean=0,prevTop=null,fxTick=0;
    var drag={on:false,id:0,start:0,dx:0,moved:false,eat:false};
    var dragX=0;
    var pillRects=[];
    var xs=0,ks=0,px=0,py=0,tx=0,ty=0;
    var last={x:-1,k:-1,px:9,py:9,lean:9,drag:9};
    var current=-1;
    var raf=0,lastTime=0,visible=true,pointerDown=false,snapTimer=0,pendingFocus=null;

    function proxy(source,origin){
      pendingFocus=origin;
      source.click();
    }
    win.addEventListener('click',function(event){
      if(drag.eat){drag.eat=false;event.preventDefault();return;}
      var chapter=chapters[clamp(Math.round(xs),0,N-1)];
      if(chapter.film){chapter.thumb.click();return;}
      if(chapter.thumb)proxy(chapter.thumb,win);
    });

    function layout(){
      vw=window.innerWidth;vh=window.innerHeight;
      var maxH=vh*.6;
      var satW=clamp(vw*.1,110,170);
      chapters.forEach(function(chapter){
        var pose=chapter.pose;
        var w=Math.min(pose.w*vw,maxH*pose.ar);
        var h=w/pose.ar;
        chapter.box={w:w,h:h,x:pose.cx*vw-w/2,y:vh*.5-h/2-(chapter.film?Math.min(42,vh*.05):0)};
        chapter.panel.style.left=(pose.cl*vw).toFixed(1)+'px';
        chapter.panel.style.width=(pose.cw*vw).toFixed(1)+'px';
        chapter.panelH=chapter.panel.offsetHeight||vh*.5;
        chapter.sats.forEach(function(sat,index){
          if(chapter.film){
            sat.w=Math.min(w*.149,vh*.12,122);
            sat.h=Math.max(44,sat.w*.56);
            sat.x=pose.cx*vw+(index-(chapter.sats.length-1)/2)*(sat.w+10)-sat.w/2;
            sat.y=chapter.box.y+h+Math.max(19,h*.065);
          }else{
            sat.w=sat.ratio<1?satW*.72:satW;
            sat.h=Math.min(sat.w/sat.ratio,satW*1.35);
            sat.x=chapter.box.x+sat.anchor.x*w-sat.w/2;
            sat.y=chapter.box.y+sat.anchor.y*h-sat.h/2;
          }
          sat.node.style.width=sat.w.toFixed(1)+'px';
          sat.node.style.height=sat.h.toFixed(1)+'px';
        });
      });
      chapters.forEach(function(chapter){
        var box=chapter.box;
        chapter.ghostX=chapter.pose.cx*vw+(chapter.pose.cx>.5?-1:1)*box.w*.2;
        chapter.ghostY=box.y;
      });
      dpr=Math.min(window.devicePixelRatio||1,1.25);
      fx.width=Math.round(vw*dpr);
      fx.height=Math.round(vh*dpr);
      pillRects=pills.map(function(pill){return {x:pill.offsetLeft,w:pill.offsetWidth};});
      last.x=-1;
    }

    function targetAt(rect){
      var length=rect.height-vh;
      var u=clamp(-rect.top/length,0,1)*UNITS;
      var i=Math.min(N-1,Math.floor(u));
      var t=u-i;
      return {u:u,i:i,t:t,x:i<N-1?i+smoother(clamp((t-HOLD)/(1-HOLD),0,1)):N-1};
    }

    function render(){
      var i0=clamp(Math.floor(xs),0,N-2);
      var i1=i0+1;
      var f=clamp(xs-i0,0,1);
      var a=chapters[i0],b=chapters[i1];
      var arc=Math.sin(f*Math.PI);
      var w=lerp(a.box.w,b.box.w,f),h=lerp(a.box.h,b.box.h,f);
      var x=lerp(a.box.x,b.box.x,f)+dragX*.55,y=lerp(a.box.y,b.box.y,f)+(1-ks)*vh*.16;
      var travel=b.box.x<a.box.x?-1:1;
      var ry=lerp(a.pose.ry,b.pose.ry,f)+px*5+clamp(dragX*.045,-16,16);
      var rx=lerp(a.pose.rx,b.pose.rx,f)-py*4+(1-ks)*20+lean;
      var rz=Math.sin(f*Math.PI*2)*travel*2.4;
      var z=-arc*260;
      var scale=.9+.1*ks;
      win.style.width=w.toFixed(1)+'px';
      win.style.height=h.toFixed(1)+'px';
      win.style.opacity=ks.toFixed(3);
      win.style.transform='translate3d('+x.toFixed(1)+'px,'+y.toFixed(1)+'px,'+z.toFixed(1)+'px) rotateY('+ry.toFixed(2)+'deg) rotateX('+rx.toFixed(2)+'deg) rotateZ('+rz.toFixed(2)+'deg) scale('+scale.toFixed(4)+')';
      win.style.setProperty('--gx',(50+px*34).toFixed(1)+'%');
      win.style.setProperty('--gy',(28+py*26).toFixed(1)+'%');
      var wipe=clamp((f-.25)/.5,0,1);
      glint.style.opacity=(Math.sin(wipe*Math.PI)*.95).toFixed(3);
      glint.style.left=((b.fromRight?1-wipe:wipe)*100).toFixed(2)+'%';

      var accent=[0,1,2].map(function(c){return Math.round(lerp(a.accent[c],b.accent[c],f));}).join(',');
      sticky.style.setProperty('--stage-accent',accent);
      sticky.style.setProperty('--stage-k',ks.toFixed(3));
      strip.style.transform='translateY('+(-xs*1.4).toFixed(3)+'em)';
      indicator.style.transform='translateX('+lerp(pillRects[i0].x,pillRects[i1].x,f).toFixed(1)+'px)';
      indicator.style.width=lerp(pillRects[i0].w,pillRects[i1].w,f).toFixed(1)+'px';

      chapters.forEach(function(chapter,index){
        var d=xs-index;
        var reveal=index===0?1:clamp((d+1-.25)/.5,0,1);
        var cut=((1-reveal)*100).toFixed(2)+'%';
        chapter.slide.style.opacity=reveal>0?'1':'0';
        chapter.slide.style.clipPath=reveal>=1||reveal<=0?'none':(chapter.fromRight?'inset(0 0 0 '+cut+')':'inset(0 '+cut+' 0 0)');
        chapter.slide.style.transform='translateX('+((1-reveal)*(chapter.fromRight?5:-5)+clamp(d,0,1)*(chapters[Math.min(N-1,index+1)].fromRight?-4:4)).toFixed(2)+'%) scale('+((chapter.slide.tagName==='VIDEO'?1:1.1)+.04*clamp(Math.abs(d),0,1)).toFixed(4)+')';
        var near=clamp(1-Math.abs(d)/.7,0,1)*ks;
        chapter.glow.style.opacity=(near*.6).toFixed(3);
        chapter.ghost.style.opacity=near.toFixed(3);
        chapter.ghost.style.transform='translate3d('+(chapter.ghostX-px*34).toFixed(1)+'px,'+(chapter.ghostY-d*vh*.85-py*22).toFixed(1)+'px,0) translate(-50%,-50%)';
        chapter.chip.style.opacity=clamp(1-Math.abs(d)*3,0,1).toFixed(3);

        var show=clamp(1-Math.abs(d)/.42,0,1)*ks;
        var on=show>.02;
        if(on!==chapter.shown){
          chapter.shown=on;
          chapter.panel.inert=!on;
        }
        if(on){
          var dir=d>0?-1:1;
          chapter.panel.style.transform='translate3d('+(Math.abs(d)*chapter.side*90).toFixed(1)+'px,calc(-50% + '+(-d*50).toFixed(1)+'px),0)';
          var n=chapter.parts.length;
          chapter.parts.forEach(function(part,k){
            var o=clamp(show*(1+(n-1)*.16)-k*.16,0,1);
            part.style.opacity=o.toFixed(3);
            part.style.transform=o<1?'translate3d(0,'+((1-o)*16*dir).toFixed(1)+'px,0)':'';
          });
        }

        chapter.sats.forEach(function(sat){
          /* Satellites fold into the window as a chapter leaves and burst back out of it on arrival. */
          var fold=smoother(clamp(Math.abs(d)/.5,0,1));
          var o=clamp((1-fold)*1.25,0,1)*ks;
          var depth=sat.anchor.d;
          var sx=lerp(sat.x-px*depth*20,x+w/2-sat.w/2,fold);
          var sy=lerp(sat.y-py*depth*14+(1-ks)*vh*.2,y+h/2-sat.h/2,fold);
          sat.node.style.opacity=o.toFixed(3);
          sat.node.style.transform='translate3d('+sx.toFixed(1)+'px,'+sy.toFixed(1)+'px,'+((20+depth*70)*(1-fold)+z).toFixed(0)+'px) rotate('+(-d*46*(depth-.35)).toFixed(2)+'deg) scale('+lerp(1,.22,fold).toFixed(3)+')';
          var live=o>.6;
          if(live!==sat.on){sat.on=live;sat.node.inert=!live;sat.node.style.visibility=o>.01||live?'':'hidden';}
          else if(!live)sat.node.style.visibility=o>.01?'':'hidden';
        });
      });
      rail.style.opacity=ks.toFixed(3);

      var active=clamp(Math.round(xs),0,N-1);
      if(active!==current){
        /* changing project pushes the water, and whatever swims in it, along with the morph */
        if(current>=0&&window.siteOcean&&window.siteOcean.current)window.siteOcean.current(active>current?-26:26);
        current=active;
        pills.forEach(function(pill,index){
          if(index===active)pill.setAttribute('aria-current','true');
          else pill.removeAttribute('aria-current');
        });
        var isBloom=chapters[active].project.id==='proj-borrowed-light';
        var isFilm=chapters[active].film;
        win.classList.toggle('is-bloom',isBloom);
        win.classList.toggle('is-film',!!isFilm);
        if(isFilm)win.setAttribute('aria-haspopup','dialog');
        else win.removeAttribute('aria-haspopup');
        win.setAttribute('aria-label',isFilm?chapters[active].thumb.getAttribute('aria-label'):
          isBloom?'Enter Borrowed Light':'Open '+chapters[active].title+' image preview');
        syncPreview();
      }
    }

    function fxNodes(t,alpha,rgb){
      var pts=[];
      var n,m;
      for(n=0;n<24;n++){
        var drift=.4+rnd(n,3);
        pts.push((rnd(n,1)+Math.sin(t*.12+n)*.03)*vw-px*18*drift,(.08+rnd(n,2)*.84+Math.cos(t*.1+n*1.7)*.03)*vh-py*12*drift);
      }
      ctx.lineWidth=1;
      for(n=0;n<24;n++){
        for(m=n+1;m<24;m++){
          var dx=pts[n*2]-pts[m*2],dy=pts[n*2+1]-pts[m*2+1];
          var dist=Math.sqrt(dx*dx+dy*dy);
          if(dist>240)continue;
          ctx.strokeStyle='rgba('+rgb+','+(alpha*.36*(1-dist/240)).toFixed(3)+')';
          ctx.beginPath();ctx.moveTo(pts[n*2],pts[n*2+1]);ctx.lineTo(pts[m*2],pts[m*2+1]);ctx.stroke();
          if((n+m)%7===0){
            var pulse=(t*.25+rnd(n,9))%1;
            ctx.fillStyle='rgba(255,245,235,'+(alpha*.7*(1-dist/240)*Math.sin(pulse*Math.PI)).toFixed(3)+')';
            ctx.fillRect(lerp(pts[n*2],pts[m*2],pulse)-1.5,lerp(pts[n*2+1],pts[m*2+1],pulse)-1.5,3,3);
          }
        }
      }
      for(n=0;n<24;n++){
        ctx.fillStyle='rgba('+rgb+','+(alpha*(.55+.35*rnd(n,5))).toFixed(3)+')';
        ctx.beginPath();ctx.arc(pts[n*2],pts[n*2+1],1.6+rnd(n,4)*2,0,6.2832);ctx.fill();
      }
    }
    function fxSparks(t,alpha,rgb){
      for(var n=0;n<60;n++){
        var rise=1-((rnd(n,2)+t*(.025+rnd(n,4)*.06))%1);
        var x=(rnd(n,1)+Math.sin(t*.6+n)*.014)*vw-px*26*rnd(n,3);
        var y=rise*vh*1.1-vh*.05-py*10*rnd(n,3);
        var r=1.3+rnd(n,5)*2.6;
        var glow=alpha*Math.sin(rise*Math.PI)*(.45+.5*Math.abs(Math.sin(t*2+n)));
        ctx.fillStyle='rgba('+(n%4===0?'255,214,150':rgb)+','+glow.toFixed(3)+')';
        ctx.beginPath();ctx.arc(x,y,r,0,6.2832);ctx.fill();
        ctx.fillStyle='rgba('+rgb+','+(glow*.35).toFixed(3)+')';
        ctx.fillRect(x-.5,y,1,r*7);
      }
    }
    function fxGrid(t,alpha,rgb){
      var horizon=vh*.58,vanish=vw*(.5-px*.06),depth=vh-horizon,k;
      var fade=ctx.createLinearGradient(0,horizon,0,vh);
      fade.addColorStop(0,'rgba('+rgb+',0)');
      fade.addColorStop(1,'rgba('+rgb+','+(alpha*.34).toFixed(3)+')');
      ctx.lineWidth=1;
      ctx.strokeStyle=fade;
      ctx.beginPath();
      for(k=-14;k<=14;k++){ctx.moveTo(vanish+k*vw*.012,horizon);ctx.lineTo(vanish+k*vw*.17,vh);}
      ctx.stroke();
      for(k=0;k<12;k++){
        var zed=(k+(t*.4)%1)/12;
        var y=horizon+depth*zed*zed;
        ctx.strokeStyle='rgba('+rgb+','+(alpha*.36*zed).toFixed(3)+')';
        ctx.beginPath();ctx.moveTo(0,y);ctx.lineTo(vw,y);ctx.stroke();
      }
      for(k=0;k<26;k++){
        var size=2+Math.floor(rnd(k,3)*3);
        ctx.fillStyle='rgba('+(k%3?'255,245,235':rgb)+','+(alpha*(.18+.3*Math.abs(Math.sin(t*.8+k)))).toFixed(3)+')';
        ctx.fillRect(Math.round(rnd(k,1)*vw-px*14*rnd(k,4)),Math.round(rnd(k,2)*horizon*.9-py*8),size,size);
      }
    }
    function fxInk(t,alpha,rgb){
      var n,m;
      for(n=0;n<6;n++){
        var cx=(.1+rnd(n,1)*.8)*vw+Math.sin(t*.07+n*2)*vw*.05-px*16;
        var cy=(.15+rnd(n,2)*.7)*vh+Math.cos(t*.06+n)*vh*.05-py*10;
        var radius=vh*(.2+rnd(n,3)*.24);
        var wash=ctx.createRadialGradient(cx,cy,0,cx,cy,radius);
        wash.addColorStop(0,'rgba('+(n%2?'120,196,180':'255,245,235')+','+(alpha*.2).toFixed(3)+')');
        wash.addColorStop(1,'rgba(12,20,69,0)');
        ctx.fillStyle=wash;
        ctx.beginPath();ctx.arc(cx,cy,radius,0,6.2832);ctx.fill();
      }
      ctx.lineWidth=1;
      for(n=0;n<5;n++){
        var rx=(.08+rnd(n,6)*.84)*vw-px*22,ry=(.55+rnd(n,7)*.4)*vh-py*12;
        for(m=0;m<3;m++){
          var phase=(t*.09+m/3+rnd(n,8))%1;
          ctx.strokeStyle='rgba('+(m%2?rgb:'190,230,220')+','+(alpha*.3*(1-phase)).toFixed(3)+')';
          ctx.beginPath();ctx.ellipse(rx,ry,phase*vh*.24,phase*vh*.075,0,0,6.2832);ctx.stroke();
        }
      }
    }
    /* Listening lines: thin voice-like waves crossing the sky. */
    function fxWaves(t,alpha,rgb){
      ctx.lineCap='round';
      for(var n=0;n<5;n++){
        var base=vh*(.26+n*.12)-py*(8+n*4);
        var amp=vh*(.018+.012*n);
        ctx.strokeStyle='rgba('+rgb+','+(alpha*(.5-n*.06)).toFixed(3)+')';
        ctx.lineWidth=n===2?1.6:1;
        ctx.beginPath();
        for(var x=-20;x<=vw+20;x+=18){
          var u=x/vw;
          var env=Math.exp(-Math.pow((u-.5-px*.06)/.34,2));
          var y=base+Math.sin(u*9+t*(.8+n*.17)+n*1.7)*amp*env+Math.sin(u*23-t*1.3+n)*amp*.35*env;
          if(x===-20)ctx.moveTo(x-px*14,y);else ctx.lineTo(x-px*14,y);
        }
        ctx.stroke();
      }
      for(var k=0;k<5;k++){
        var travel=(t*.07+rnd(k,7))%1;
        var u2=travel;
        var env2=Math.exp(-Math.pow((u2-.5-px*.06)/.34,2));
        var py2=vh*(.26+k*.12)-py*(8+k*4)+Math.sin(u2*9+t*(.8+k*.17)+k*1.7)*vh*(.018+.012*k)*env2+Math.sin(u2*23-t*1.3+k)*vh*(.018+.012*k)*.35*env2;
        ctx.fillStyle='rgba(255,245,235,'+(alpha*.8*Math.sin(travel*Math.PI)).toFixed(3)+')';
        ctx.beginPath();ctx.arc(u2*vw-px*14,py2,2.4,0,6.2832);ctx.fill();
      }
    }
    var MOTIFS=[fxNodes,fxSparks,fxGrid,fxInk];
    var MOTIF_BY_NAME={waves:fxWaves,nodes:fxNodes,sparks:fxSparks,grid:fxGrid,ink:fxInk};

    /* Each project keeps its own backdrop scene; neighbours slide through each other during a morph. */
    function drawFx(now){
      if(!ctx)return;
      ctx.setTransform(dpr,0,0,dpr,0,0);
      ctx.clearRect(0,0,vw,vh);
      var t=now/1000;
      chapters.forEach(function(chapter,index){
        var d=xs-index;
        var weight=clamp(1-Math.abs(d)/.62,0,1)*ks;
        if(weight<.01)return;
        ctx.save();
        ctx.translate(-d*vw*.24,0);
        (MOTIF_BY_NAME[chapter.project.getAttribute('data-stage-motif')]||MOTIFS[index%MOTIFS.length])(t,weight,chapter.accent.join(','));
        ctx.restore();
      });
      /* the motifs thin out under the copy, softly, so no line runs through a sentence */
      ctx.globalCompositeOperation='destination-out';
      chapters.forEach(function(chapter,index){
        var weight=clamp(1-Math.abs(xs-index)/.62,0,1)*ks;
        if(weight<.01)return;
        var w=chapter.pose.cw*vw,h=chapter.panelH,x=chapter.pose.cl*vw,y=(vh-h)/2;
        ctx.fillStyle='rgba(0,0,0,'+(.3*weight).toFixed(3)+')';
        for(var ring=1;ring<6;ring++)ctx.fillRect(x-ring*14,y-ring*14,w+ring*28,h+ring*28);
      });
      ctx.globalCompositeOperation='source-over';
    }

    function frame(now){
      raf=window.requestAnimationFrame(frame);
      var dt=Math.min(.25,(now-(lastTime||now))/1000);
      lastTime=now;
      var rect=stage.getBoundingClientRect();
      var target=targetAt(rect).x;
      var kTarget=smoother(clamp(1-rect.top/(vh*.8),0,1));
      var speed=prevTop===null||!dt?0:(prevTop-rect.top)/dt;
      prevTop=rect.top;
      var ease=1-Math.exp(-dt*13);
      var soft=1-Math.exp(-dt*7);
      xs+=(target-xs)*ease;
      ks+=(kTarget-ks)*ease;
      px+=(tx-px)*soft;
      py+=(ty-py)*soft;
      lean+=(clamp(speed/vh*4.5,-9,9)-lean)*soft;
      dragX+=((drag.on?drag.dx:0)-dragX)*(drag.on?1-Math.exp(-dt*30):soft);
      if(Math.abs(dragX)<.05&&!drag.on)dragX=0;
      if(Math.abs(lean)<.01)lean=0;
      fxTick++;
      if(fxTick%2===0&&!document.body.classList.contains('lightbox-open'))drawFx(now);
      if(Math.abs(target-xs)<.0005)xs=target;
      if(Math.abs(kTarget-ks)<.0005)ks=kTarget;
      if(Math.abs(xs-last.x)<.0004&&Math.abs(ks-last.k)<.0004&&Math.abs(px-last.px)<.0015&&Math.abs(py-last.py)<.0015&&Math.abs(lean-last.lean)<.02&&Math.abs(dragX-last.drag)<.1)return;
      last.x=xs;last.k=ks;last.px=px;last.py=py;last.lean=lean;last.drag=dragX;
      render();
    }

    function run(on){
      if(on&&!raf){lastTime=0;raf=window.requestAnimationFrame(frame);}
      if(!on&&raf){window.cancelAnimationFrame(raf);raf=0;}
    }

    function scrollToUnit(u,instant){
      var rect=stage.getBoundingClientRect();
      var top=rect.top+window.scrollY+(u/UNITS)*(rect.height-vh);
      if(instant){
        var lenis=window.siteEnhance&&window.siteEnhance.lenis&&window.siteEnhance.lenis();
        if(lenis)lenis.scrollTo(top,{immediate:true});
        else window.scrollTo({top:top,behavior:'instant'});
        return;
      }
      var handled=Boolean(window.siteEnhance&&typeof window.siteEnhance.scrollTo==='function'&&window.siteEnhance.scrollTo(top,true));
      if(!handled)window.scrollTo({top:top,behavior:'smooth'});
    }
    function goTo(index,instant){
      index=clamp(index,0,N-1);
      scrollToUnit(index+(index<N-1?.3:.35),instant);
    }
    function pinned(){
      var rect=stage.getBoundingClientRect();
      return rect.top<=1&&rect.bottom>=vh-1;
    }

    /* Drag the window sideways to hand over to the neighbouring project. */
    function onWinDown(event){
      if(event.pointerType!=='mouse'||event.button!==0)return;
      drag.on=true;drag.id=event.pointerId;drag.start=event.clientX;drag.dx=0;drag.moved=false;
      try{win.setPointerCapture(event.pointerId);}catch(error){}
    }
    function onWinMove(event){
      if(!drag.on||event.pointerId!==drag.id)return;
      drag.dx=clamp(event.clientX-drag.start,-vw*.3,vw*.3);
      if(Math.abs(drag.dx)>8&&!drag.moved){drag.moved=true;win.classList.add('is-dragging');}
    }
    function onWinUp(event){
      if(!drag.on||event.pointerId!==drag.id)return;
      drag.on=false;
      win.classList.remove('is-dragging');
      if(drag.moved){
        drag.eat=true;
        window.setTimeout(function(){drag.eat=false;},60);
        if(Math.abs(drag.dx)>80)goTo(current+(drag.dx<0?1:-1));
      }
    }
    function onKey(event){
      if(event.key!=='ArrowRight'&&event.key!=='ArrowLeft')return;
      if(event.altKey||event.ctrlKey||event.metaKey||document.body.classList.contains('lightbox-open')||!pinned())return;
      var target=event.target;
      if(target&&target.closest&&target.closest('input, textarea, select, [contenteditable="true"]'))return;
      event.preventDefault();
      goTo(current+(event.key==='ArrowRight'?1:-1));
    }
    win.addEventListener('pointerdown',onWinDown);
    win.addEventListener('pointermove',onWinMove);
    win.addEventListener('pointerup',onWinUp);
    win.addEventListener('pointercancel',onWinUp);

    /* Never rest mid-morph: once scrolling stops inside a transition, settle to the nearer pose. */
    function settle(){
      if(pointerDown||!visible||document.body.classList.contains('lightbox-open'))return;
      var rect=stage.getBoundingClientRect();
      if(rect.top>0||rect.bottom<vh)return;
      var at=targetAt(rect);
      if(at.i>=N-1||at.t<HOLD+.02||at.t>.985)return;
      scrollToUnit((at.t-HOLD)/(1-HOLD)<.5?at.i+HOLD-.01:at.i+1.01);
    }
    function onScroll(){
      window.clearTimeout(snapTimer);
      snapTimer=window.setTimeout(settle,220);
    }
    function onMove(event){
      if(event.pointerType&&event.pointerType!=='mouse')return;
      tx=clamp(event.clientX/vw*2-1,-1,1);
      ty=clamp(event.clientY/vh*2-1,-1,1);
    }
    function onDown(){pointerDown=true;}
    function onUp(){pointerDown=false;onScroll();}
    function onResize(){layout();}

    var observer='IntersectionObserver' in window?new IntersectionObserver(function(entries){
      visible=entries[0].isIntersecting;
      run(visible);
    },{rootMargin:'120px 0px'}):null;
    if(observer)observer.observe(stage);

    var lightbox=document.getElementById('lightbox');
    var lightboxWatch=lightbox?new MutationObserver(function(){
      if(lightbox.hidden&&pendingFocus){
        var node=pendingFocus;
        pendingFocus=null;
        window.setTimeout(function(){if(document.activeElement===document.body||!document.activeElement)node.focus({preventScroll:true});},0);
      }
    }):null;
    if(lightboxWatch)lightboxWatch.observe(lightbox,{attributes:true,attributeFilter:['hidden']});

    window.addEventListener('scroll',onScroll,{passive:true});
    window.addEventListener('pointermove',onMove,{passive:true});
    window.addEventListener('pointerdown',onDown,{passive:true});
    window.addEventListener('pointerup',onUp,{passive:true});
    window.addEventListener('resize',onResize);
    document.addEventListener('keydown',onKey);

    layout();
    var first=stage.getBoundingClientRect();
    xs=targetAt(first).x;
    ks=smoother(clamp(1-first.top/(vh*.8),0,1));
    render();
    run(true);
    jump=goTo;

    return function teardown(){
      jump=null;
      run(false);
      window.clearTimeout(snapTimer);
      if(observer)observer.disconnect();
      if(lightboxWatch)lightboxWatch.disconnect();
      window.removeEventListener('scroll',onScroll);
      window.removeEventListener('pointermove',onMove);
      window.removeEventListener('pointerdown',onDown);
      window.removeEventListener('pointerup',onUp);
      window.removeEventListener('resize',onResize);
      document.removeEventListener('keydown',onKey);
      chapters.forEach(function(chapter){
        if(!chapter.film)return;
        preview.pause();
        preview.classList.remove('stage-slide');
        preview.removeAttribute('style');
        chapter.thumb.prepend(preview);
      });
      root.classList.remove('has-stage');
      stage.remove();
      syncPreview();
    };
  }

  function refreshOthers(){
    if(window.siteEnhance&&typeof window.siteEnhance.refresh==='function'){
      try{window.siteEnhance.refresh();}catch(error){}
    }
  }

  function sync(){
    var want=allowed();
    if(want&&!built){built=build();refreshOthers();}
    else if(!want&&built){built();built=null;refreshOthers();}
  }

  sync();
  if(siteMotion&&typeof siteMotion.subscribe==='function')siteMotion.subscribe(sync);
  [fineQuery,reduceQuery,sizeQuery].forEach(function(query){
    if(query.addEventListener)query.addEventListener('change',sync);
  });
  window.addEventListener('load',refreshOthers);
  window.siteStage={
    isActive:function(){return Boolean(built);},
    /* Scroll the pinned stage to one project's chapter. False when the grid is showing. */
    show:function(project,instant){
      var index=projects.indexOf(project);
      if(!jump||index<0)return false;
      jump(index,instant);
      return true;
    }
  };
})();
