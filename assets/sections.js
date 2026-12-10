/* About and Expertise behaviour.
   About: the manifesto lights up word by word with scroll, the headline
   lines drift apart slightly, the portrait parallaxes and the seal turns —
   all scroll-driven, so nothing loops while the page is still.
   Expertise: the four disciplines are oversized type rows; one is open at a
   time (hover, focus or tap). Without this script every row stays open. */
(function(){
  'use strict';

  var root=document.documentElement;
  var siteMotion=window.siteMotion||null;
  var reduceQuery=window.matchMedia('(prefers-reduced-motion: reduce)');
  var fineQuery=window.matchMedia('(hover: hover) and (pointer: fine)');

  function clamp(value,min,max){return value<min?min:(value>max?max:value);}
  function moving(){
    if(reduceQuery.matches)return false;
    if(siteMotion&&siteMotion.getProfile&&siteMotion.getProfile().tier==='static')return false;
    return !(siteMotion&&siteMotion.isPaused&&siteMotion.isPaused());
  }

  /* ---------- Expertise rows ---------- */
  (function expertiseRows(){
    var list=document.querySelector('.expertise-cards');
    if(!list)return;
    var cards=Array.prototype.slice.call(list.querySelectorAll('.exp-card'));
    if(!cards.length)return;
    var refreshTimer=0;
    function open(card){
      if(card.classList.contains('is-open'))return;
      cards.forEach(function(item){
        var on=item===card;
        item.classList.toggle('is-open',on);
        var trigger=item.querySelector('.exp-motion-trigger');
        if(trigger)trigger.setAttribute('aria-expanded',on?'true':'false');
      });
      window.clearTimeout(refreshTimer);
      refreshTimer=window.setTimeout(function(){
        if(window.siteEnhance&&window.siteEnhance.refresh)window.siteEnhance.refresh();
      },620);
    }
    root.classList.add('has-exp-list');
    cards.forEach(function(card){
      var row=card.querySelector('.exp-row');
      card.addEventListener('pointerenter',function(event){if(event.pointerType==='mouse'&&fineQuery.matches)open(card);});
      card.addEventListener('focusin',function(){open(card);});
      if(row)row.addEventListener('click',function(){open(card);});
    });
    cards[0].classList.remove('is-open');
    open(cards[0]);
  })();

  /* ---------- About ---------- */
  (function about(){
    var section=document.getElementById('about');
    var text=section?section.querySelector('[data-scrub-text]'):null;
    if(!section||!text||!window.requestAnimationFrame)return;
    var head=section.querySelector('.about-head');
    var lines=Array.prototype.slice.call(section.querySelectorAll('.about-title>span'));
    var visual=section.querySelector('.about-visual');
    var words=[];

    function wrap(node){
      Array.prototype.slice.call(node.childNodes).forEach(function(child){
        if(child.nodeType===3){
          var parts=child.nodeValue.split(/(\s+)/);
          var frag=document.createDocumentFragment();
          parts.forEach(function(part){
            if(!part)return;
            if(/^\s+$/.test(part)){frag.appendChild(document.createTextNode(part));return;}
            var span=document.createElement('span');
            span.className='w';span.textContent=part;
            words.push({el:span,o:-1,lit:false});
            frag.appendChild(span);
          });
          node.replaceChild(frag,child);
        }else if(child.nodeType===1)wrap(child);
      });
    }
    Array.prototype.slice.call(text.querySelectorAll('p')).forEach(wrap);

    var queued=false,near=true;
    function update(){
      queued=false;
      var vh=window.innerHeight;
      var on=moving();
      text.classList.toggle('is-plain',!on);
      var rect=text.getBoundingClientRect();
      var g=on?clamp((vh*.82-rect.top)/(rect.height+vh*.22),0,1):1;
      var head_=g*(words.length+8);
      for(var i=0;i<words.length;i++){
        var word=words[i];
        var o=on?.16+.84*clamp((head_-i)/8,0,1):1;
        o=Math.round(o*50)/50;
        if(o!==word.o){word.o=o;word.el.style.setProperty('--o',o);}
        var lit=o>.7;
        if(lit!==word.lit){word.lit=lit;word.el.classList.toggle('is-lit',lit);}
      }
      if(!head)return;
      var hr=head.getBoundingClientRect();
      var c=on?clamp((hr.top+hr.height*.5-vh*.5)/vh,-1.2,1.2):0;
      var wide=window.innerWidth>900;
      if(lines[0])lines[0].style.transform=on?'translate3d('+(c*-3.2).toFixed(2)+'vw,0,0)':'';
      if(lines[1])lines[1].style.transform=on?'translate3d('+(c*4.4).toFixed(2)+'vw,0,0)':'';
      if(lines[2])lines[2].style.transform=on?'translate3d('+(c*-2).toFixed(2)+'vw,0,0)':'';
      if(visual){
        var vr=visual.getBoundingClientRect();
        var v=on?clamp((vr.top+vr.height*.5-vh*.5)/vh,-1,1):0;
        visual.style.setProperty('--about-par',(v*-22).toFixed(1)+'px');
        visual.style.setProperty('--about-spin',on?(window.scrollY*.12).toFixed(1)+'deg':'0deg');
        visual.style.transform=on&&wide?'translate3d(0,'+(v*46).toFixed(1)+'px,0)':'';
      }
    }
    function queue(){
      if(queued||!near)return;
      queued=true;requestAnimationFrame(update);
    }
    if('IntersectionObserver' in window){
      new IntersectionObserver(function(entries){
        near=entries[0].isIntersecting;
        if(near)queue();
      },{rootMargin:'200px 0px'}).observe(section);
    }
    window.addEventListener('scroll',queue,{passive:true});
    window.addEventListener('resize',queue);
    if(siteMotion&&siteMotion.subscribe)siteMotion.subscribe(function(){near=true;queue();});
    if(reduceQuery.addEventListener)reduceQuery.addEventListener('change',queue);
    update();
  })();
})();

/* Contact: a soft glow that trails the pointer across the closing section. */
(function(){
  'use strict';
  var section=document.querySelector('[data-contact]');
  if(!section)return;
  var queued=false,x=0,y=0;
  section.addEventListener('pointermove',function(event){
    if(event.pointerType!=='mouse')return;
    if(window.siteMotion&&window.siteMotion.isPaused&&window.siteMotion.isPaused())return;
    var rect=section.getBoundingClientRect();
    x=event.clientX-rect.left;y=event.clientY-rect.top;
    if(queued)return;
    queued=true;
    requestAnimationFrame(function(){
      queued=false;
      section.style.setProperty('--mx',x.toFixed(0)+'px');
      section.style.setProperty('--my',y.toFixed(0)+'px');
    });
  },{passive:true});
})();
