/* Signal Lab: three phases played as one signal. Scattered noisy traces
   (Frame) converge into a single clean wave (Prototype) and lock into a
   steady line with a travelling pulse (Ship). On large fine-pointer screens
   the section pins and scroll plays the phases; elsewhere the same scene
   works as an accessible tablist. Static, reduced motion and Pause Motion
   draw one still frame. Without this script the three panels simply stack. */
(function(){
  'use strict';

  var root=document.documentElement;
  var section=document.querySelector('[data-signal-scene]');
  if(!section||!window.requestAnimationFrame)return;
  var sticky=section.querySelector('.sig-sticky');
  var canvas=section.querySelector('.sig-wave');
  var track=section.querySelector('.sig-reel-track');
  var tabs=Array.prototype.slice.call(section.querySelectorAll('.sig-tab'));
  var panels=Array.prototype.slice.call(section.querySelectorAll('.sig-panel'));
  var numerals=Array.prototype.slice.call(section.querySelectorAll('.sig-numerals span'));
  var ctx=canvas?canvas.getContext('2d'):null;
  if(!sticky||!ctx||tabs.length<2||tabs.length!==panels.length)return;

  var siteMotion=window.siteMotion||null;
  var fineQuery=window.matchMedia('(hover: hover) and (pointer: fine)');
  var reduceQuery=window.matchMedia('(prefers-reduced-motion: reduce)');
  var sizeQuery=window.matchMedia('(min-width: 1024px) and (min-height: 680px)');

  var N=tabs.length;
  var HOLD=.55;
  var UNITS=(N-1)+.6;
  var SCREENS=.8;
  var ACCENTS=[[0,212,255],[192,132,252],[94,234,212]];
  var TRACES=7;

  var pinned=false;
  var target=0,p=0,active=-1;
  var visible=false,frameId=0,last=0,time=0,tick=0,dirty=true;
  var width=1,height=1,dpr=1;
  var pointerX=-1,pointerK=0,pointerTarget=0;

  function clamp(v,a,b){return v<a?a:(v>b?b:v);}
  function lerp(a,b,t){return a+(b-a)*t;}
  function smoother(k){return k*k*k*(k*(6*k-15)+10);}
  function rnd(n,salt){var v=Math.sin(n*127.1+salt*311.7)*43758.5453;return v-Math.floor(v);}

  function tier(){
    if(reduceQuery.matches)return 'static';
    return siteMotion&&siteMotion.getProfile?siteMotion.getProfile().tier:'full';
  }
  function moving(){
    if(tier()==='static')return false;
    return !(siteMotion&&siteMotion.isPaused&&siteMotion.isPaused());
  }
  function canPin(){
    return moving()&&tier()==='full'&&fineQuery.matches&&sizeQuery.matches;
  }

  function resize(){
    var rect=sticky.getBoundingClientRect();
    dpr=Math.min(window.devicePixelRatio||1,tier()==='full'?1.25:1);
    width=Math.max(1,Math.round(rect.width));
    height=Math.max(1,Math.round(rect.height));
    canvas.width=Math.round(width*dpr);canvas.height=Math.round(height*dpr);
    ctx.setTransform(dpr,0,0,dpr,0,0);
    dirty=true;
  }

  function setActive(index){
    if(index===active)return;
    active=index;
    tabs.forEach(function(tab,i){
      var on=i===index;
      tab.setAttribute('aria-selected',on?'true':'false');
      if(on)tab.removeAttribute('tabindex');else tab.setAttribute('tabindex','-1');
    });
  }

  function layout(){
    /* Panels: pinned mode crossfades all three; tab mode shows one. */
    panels.forEach(function(panel,i){
      var d=p-i;
      var show=clamp(1-Math.abs(d)/.42,0,1);
      if(pinned){
        panel.hidden=false;
        if(show<=.01)panel.setAttribute('inert','');else panel.removeAttribute('inert');
        panel.style.opacity=show.toFixed(3);
        panel.style.transform=show<1?'translate3d('+(d*-70).toFixed(1)+'px,0,0)':'';
      }else{
        panel.removeAttribute('inert');
        panel.hidden=i!==Math.round(target);
        panel.style.opacity='';panel.style.transform='';
      }
    });
    numerals.forEach(function(numeral,i){
      var d=p-i;
      numeral.style.opacity=clamp(1-Math.abs(d)/.6,0,1).toFixed(3);
      numeral.style.transform='translate3d(0,'+(d*-9).toFixed(2)+'vh,0)';
    });
    if(track)track.style.transform='translate3d(0,'+(-p).toFixed(4)+'em,0)';
    var i0=clamp(Math.floor(p),0,N-1),i1=Math.min(N-1,i0+1),f=p-i0;
    var a=ACCENTS[i0%ACCENTS.length],b=ACCENTS[i1%ACCENTS.length];
    section.style.setProperty('--sig-accent',Math.round(lerp(a[0],b[0],f))+','+Math.round(lerp(a[1],b[1],f))+','+Math.round(lerp(a[2],b[2],f)));
    section.style.setProperty('--sig-p',p.toFixed(4));
    setActive(clamp(Math.round(p),0,N-1));
  }

  function draw(){
    ctx.clearRect(0,0,width,height);
    var accent=section.style.getPropertyValue('--sig-accent')||'0,212,255';
    var reel=section.querySelector('.sig-reel');
    var sr=sticky.getBoundingClientRect();
    var rr=reel?reel.getBoundingClientRect():null;
    var cy=rr&&rr.height?rr.top-sr.top+rr.height*.5:height*.45;
    var amp=Math.min(height*.15,rr&&rr.height?rr.height*.7:120);
    var c01=smoother(clamp(p,0,1));
    var c12=smoother(clamp(p-1,0,1));

    /* instrument ticks */
    ctx.strokeStyle='rgba(255,245,235,.07)';ctx.lineWidth=1;
    ctx.beginPath();ctx.moveTo(0,cy+.5);ctx.lineTo(width,cy+.5);
    for(var gx=0;gx<width;gx+=64){ctx.moveTo(gx+.5,cy-5);ctx.lineTo(gx+.5,cy+5);}
    ctx.stroke();

    var fade=ctx.createLinearGradient(0,0,width,0);
    function stroke(alpha){
      fade=ctx.createLinearGradient(0,0,width,0);
      fade.addColorStop(0,'rgba('+accent+',0)');
      fade.addColorStop(.12,'rgba('+accent+','+alpha.toFixed(3)+')');
      fade.addColorStop(.88,'rgba('+accent+','+alpha.toFixed(3)+')');
      fade.addColorStop(1,'rgba('+accent+',0)');
      ctx.strokeStyle=fade;
    }
    var pulseX=((time*.16)%1.3-.15)*width;
    var stepX=Math.max(5,width/260);
    for(var k=TRACES-1;k>=0;k--){
      var main=k===0;
      var ghost=main?1:(1-c01)*(.5-.045*k);
      if(ghost<.01)continue;
      var offset=main?0:(rnd(k,1)-.5)*amp*2.1*(1-c01);
      ctx.lineWidth=main?2+c12*1.6:1.1;
      ctx.shadowColor='rgba('+accent+',.9)';
      ctx.shadowBlur=main?14+c12*10:0;
      stroke(main?.95:ghost);
      ctx.beginPath();
      for(var x=-10;x<=width+10;x+=stepX){
        var u=x/width;
        var near=pointerK>0&&pointerX>=0?Math.exp(-Math.pow((x-pointerX)/170,2))*pointerK:0;
        var noise=(Math.sin(u*(9+rnd(k,2)*8)+time*(1.1+rnd(k,3))+k)*.55
          +Math.sin(u*(27+rnd(k,4)*22)-time*(2.3+rnd(k,5)*1.5)+k*2.1)*.3
          +Math.sin(u*(71+rnd(k,6)*40)+time*(4.1+rnd(k,7)*2))*.15)*amp;
        var clean=Math.sin(u*13.8-time*1.7)*amp*.62;
        var blip=Math.exp(-Math.pow((x-pulseX)/26,2));
        var ship=-blip*amp*.9*Math.cos((x-pulseX)/9);
        var y=lerp(lerp(noise,clean,c01),ship,c12)*(1+near*.7);
        if(x===-10)ctx.moveTo(x,cy+offset+y);else ctx.lineTo(x,cy+offset+y);
      }
      ctx.stroke();
    }
    ctx.shadowBlur=0;
    /* release marker rides the locked line */
    if(c12>.02){
      ctx.fillStyle='rgba(255,245,235,'+(c12*.95).toFixed(3)+')';
      ctx.beginPath();ctx.arc(clamp(pulseX,0,width),cy,3.4,0,6.2832);ctx.fill();
    }
  }

  function scrollTarget(){
    var rect=section.getBoundingClientRect();
    var span=rect.height-window.innerHeight;
    if(span<=0)return 0;
    var u=clamp(-rect.top/span,0,1)*UNITS;
    var i=Math.min(N-1,Math.floor(u));
    var t=u-i;
    return i<N-1?i+smoother(clamp((t-HOLD)/(1-HOLD),0,1)):N-1;
  }

  function frame(now){
    frameId=0;
    var live=moving();
    if(!visible&&!dirty)return;
    if(live||dirty)frameId=requestAnimationFrame(frame);
    var dt=Math.min(.25,last?(now-last)/1000:0);
    last=now;
    if(pinned)target=scrollTarget();
    var before=p;
    p=live?p+(target-p)*(1-Math.exp(-dt*(pinned?12:5))):target;
    if(Math.abs(target-p)<.0005)p=target;
    pointerK+=(pointerTarget-pointerK)*(live?1-Math.exp(-dt*6):1);
    if(p!==before||dirty)layout();
    tick++;
    if(!live){if(dirty){draw();dirty=false;}return;}
    if(tier()!=='full'&&tick%2)return;
    time+=dt*(tier()==='full'?1:2);
    draw();
    dirty=false;
  }
  function wake(){
    if(!frameId){last=0;frameId=requestAnimationFrame(frame);}
  }

  function goTo(index,focus){
    index=clamp(index,0,N-1);
    if(pinned){
      var rect=section.getBoundingClientRect();
      var top=rect.top+window.scrollY+((index+.25)/UNITS)*(rect.height-window.innerHeight);
      if(window.siteEnhance&&window.siteEnhance.scrollTo)window.siteEnhance.scrollTo(top,true);
      else window.scrollTo({top:top,behavior:'smooth'});
    }else{
      target=index;
      dirty=true;
      layout();
    }
    if(focus)tabs[index].focus({preventScroll:true});
    wake();
  }

  tabs.forEach(function(tab,index){
    tab.addEventListener('click',function(){goTo(index,false);});
    tab.addEventListener('keydown',function(event){
      var next=null;
      if(event.key==='ArrowRight'||event.key==='ArrowDown')next=(index+1)%N;
      else if(event.key==='ArrowLeft'||event.key==='ArrowUp')next=(index+N-1)%N;
      else if(event.key==='Home')next=0;
      else if(event.key==='End')next=N-1;
      if(next===null)return;
      event.preventDefault();
      goTo(next,true);
    });
  });

  section.addEventListener('pointermove',function(event){
    if(event.pointerType==='touch')return;
    pointerX=event.clientX-sticky.getBoundingClientRect().left;
    pointerTarget=1;
  },{passive:true});
  section.addEventListener('pointerleave',function(){pointerTarget=0;});

  function sync(){
    var want=canPin();
    if(want!==pinned){
      pinned=want;
      root.classList.toggle('sig-pinned',pinned);
      section.style.setProperty('--sig-screens',(UNITS*SCREENS+1).toFixed(3));
      if(!pinned)target=clamp(Math.round(p),0,N-1);
      if(window.siteEnhance&&window.siteEnhance.refresh)window.siteEnhance.refresh();
    }
    resize();
    dirty=true;
    layout();
    wake();
  }

  root.classList.add('has-sig');
  if('IntersectionObserver' in window){
    new IntersectionObserver(function(entries){
      visible=entries[0].isIntersecting;
      if(visible)wake();
    },{rootMargin:'120px 0px'}).observe(section);
  }else visible=true;
  if('ResizeObserver' in window)new ResizeObserver(function(){resize();wake();}).observe(sticky);
  window.addEventListener('scroll',function(){if(pinned&&visible)wake();},{passive:true});
  window.addEventListener('resize',sync);
  [fineQuery,reduceQuery,sizeQuery].forEach(function(query){
    if(query.addEventListener)query.addEventListener('change',sync);
  });
  if(siteMotion&&siteMotion.subscribe)siteMotion.subscribe(sync);
  sync();
  window.siteSignal={isPinned:function(){return pinned;}};
})();
