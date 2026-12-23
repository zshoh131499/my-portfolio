/* The last train. The page is one evening: 15:40 on the hero's roof clock,
   23:59 on the sea floor. At the bottom a train waits at a flooded station,
   after Toby's film "Last Train": silver-violet cars, coral light in the
   windows, flowers growing over everything. Taking it runs the whole page
   backwards to the hero, where night has fallen in the meantime. The first
   train, taken from that night, brings the sunset back.

   Station and train are painted on the ocean layer (ocean.js) with everything
   else down there, so the same light falls on them. The link itself is a plain
   link to the hero: without the ocean, in Static, under reduced motion or with
   motion paused it simply goes there. Wheel or touch hands the page back at any
   point of the ride; a click or a key skips to the arrival. */
(function(){
  'use strict';

  var root=document.documentElement;
  var station=document.getElementById('station');
  var link=station?station.querySelector('.station-ride'):null;
  if(!station||!link||!window.requestAnimationFrame)return;
  var ocean=window.siteOcean||null;
  var heroScene=window.siteHeroScene||null;
  var siteMotion=window.siteMotion||null;
  var reduceQuery=window.matchMedia('(prefers-reduced-motion: reduce)');

  function clamp(v,a,b){return v<a?a:v>b?b:v;}
  function lerp(a,b,k){return a+(b-a)*k;}
  function rnd(i,salt){var v=Math.sin(i*127.1+salt*311.7)*43758.5453;return v-Math.floor(v);}
  function mixc(a,b,k){return [lerp(a[0],b[0],k),lerp(a[1],b[1],k),lerp(a[2],b[2],k)];}
  function animated(){
    if(reduceQuery.matches)return false;
    return siteMotion&&siteMotion.isAllowed?siteMotion.isAllowed():true;
  }

  /* ------------------------------------------------------------------ */
  /* The evening's clock, riding the end of the progress line             */
  /* ------------------------------------------------------------------ */

  /* [from, to] in minutes: the evening down, or the small hours after the last train */
  var HOURS={day:[15*60+40,23*60+59],night:[24*60+8,29*60]};
  var isNight=false;
  var clock=document.createElement('div');
  clock.className='scroll-clock';
  clock.setAttribute('aria-hidden','true');
  clock.textContent='15:40';
  document.body.appendChild(clock);
  var clockAt=-1,clockShown=0,clockText='',clockFrame=0,clockLast=0,clockWidth=44;

  function pageProgress(){
    var span=root.scrollHeight-window.innerHeight;
    return span>0?clamp(window.scrollY/span,0,1):0;
  }
  function tickClock(now){
    clockFrame=0;
    var target=pageProgress(),dt=clockLast?Math.min(.1,(now-clockLast)/1000):.016;
    clockLast=now;
    clockShown=clockAt<0||!animated()?target:clockShown+(target-clockShown)*(1-Math.exp(-dt*8));
    clockAt=target;
    if(Math.abs(target-clockShown)<.0004)clockShown=target;
    var hours=isNight?HOURS.night:HOURS.day;
    var minute=Math.round(ride?lerp(ride.hours[0],ride.hours[1],ride.up):lerp(hours[0],hours[1],clockShown))%1440;
    var text=('0'+Math.floor(minute/60)).slice(-2)+':'+('0'+minute%60).slice(-2);
    if(text!==clockText){clockText=text;clock.textContent=text;}
    clock.style.transform='translate3d('+(clockShown*(window.innerWidth-clockWidth)).toFixed(1)+'px,0,0)';
    clock.classList.toggle('is-on',clockShown>.012);
    if(clockShown!==target||ride)clockFrame=window.requestAnimationFrame(tickClock);
    else clockLast=0;
  }
  function wakeClock(){if(!clockFrame)clockFrame=window.requestAnimationFrame(tickClock);}
  window.addEventListener('scroll',wakeClock,{passive:true});
  window.addEventListener('resize',function(){clockWidth=clock.offsetWidth||44;wakeClock();});
  clockWidth=clock.offsetWidth||44;
  wakeClock();

  /* ------------------------------------------------------------------ */
  /* Night and day                                                        */
  /* ------------------------------------------------------------------ */

  var label=link.querySelector('.station-ride-label');
  function setNight(on){
    isNight=on;
    root.classList.toggle('is-night',on);
    if(ocean&&ocean.setNight)ocean.setNight(on);
    if(heroScene&&heroScene.setNight)heroScene.setNight(on);
    if(label)label.textContent=on?'First train up':'Last train up';
    wakeClock();
  }

  /* ------------------------------------------------------------------ */
  /* Sprites                                                              */
  /* ------------------------------------------------------------------ */

  var CAR={w:92,h:46},PITCH=93,ROOF=13,SILL=38;
  var INK={
    rim:[184,174,232],roof:[108,98,168],seam:[60,52,116],side:[124,114,184],low:[96,88,156],sill:[50,44,102],
    coral:[255,108,120],cream:[255,236,222],frame:[46,40,96],
    glassTop:[255,196,154],glassMid:[255,146,120],glassLow:[214,82,96],glint:[255,230,204],
    leaf:[58,158,122],shade:[28,92,92],red:[255,70,90],white:[255,242,234],pink:[255,160,182],heart:[255,214,120],
    steel:[78,70,142],led:[255,196,120],dark:[20,18,50]
  };
  var GLYPHS={A:'010101111101101',C:'011100100100011',E:'111100110100111',F:'111100110100100',L:'100100100100111',N:'101111111101101',O:'111101101101111',R:'110101110101101',S:'011100010001110',T:'111010010010010',U:'101101101101111'};

  /* Pixel lettering; put(x,y) is called for every lit dot. */
  function letters(text,put){
    text.split('').forEach(function(ch,n){
      var map=GLYPHS[ch];
      if(!map)return;
      for(var i=0;i<15;i++)if(map.charAt(i)==='1')put(n*4+i%3,Math.floor(i/3));
    });
  }
  function flower(put,x,y,seed){
    var tone=rnd(seed,3)<.62?INK.red:rnd(seed,4)<.55?INK.white:INK.pink;
    put(x-1,y,tone);put(x+1,y,tone);put(x,y-1,tone);put(x,y+1,tone);
    put(x,y,rnd(seed,5)<.7?INK.heart:tone);
  }

  /* One car, painted facing right or left. kind: head, mid, tail. doors: 0 shut to 4 open. */
  var cars={},destination='SURFACE';
  function bound(word){if(word!==destination){destination=word;cars={};}}
  function car(kind,dir,doors){
    var key=kind+dir+doors;
    if(cars[key])return cars[key];
    var b=ocean.painter(CAR.w,CAR.h);
    function dot(x,y,c){x=Math.round(x);b.dot(dir>0?x:CAR.w-1-x,y,c);}
    function box(x,y,w,h,c){for(var j=0;j<h;j++)for(var i=0;i<w;i++)dot(x+i,y+j,c);}
    /* the nose leans back towards the roof */
    function reach(y){var k=clamp((y-ROOF)/(SILL-ROOF),0,1);return Math.round(80+11*Math.pow(k,.55));}
    var head=kind==='head',tail=kind==='tail',x,y,i,j;
    for(y=ROOF;y<=SILL;y++){
      var x0=tail?CAR.w-1-reach(y):1,x1=head?reach(y):CAR.w-2;
      for(x=x0;x<=x1;x++){
        var row=y-ROOF;
        dot(x,y,row===0?INK.rim:row<3?INK.roof:row===3?INK.seam:row<19?INK.side:row<21?INK.coral:row===21?INK.cream:row<25?INK.low:INK.sill);
      }
    }
    /* gangways */
    if(!head)box(CAR.w-1,ROOF+4,1,20,INK.sill);
    if(!tail)box(0,ROOF+4,1,20,INK.sill);

    function pane(px,py,w,h,who){
      box(px-1,py-1,w+2,h+2,INK.frame);
      for(j=0;j<h;j++)for(i=0;i<w;i++){
        var k=j/(h-1);
        dot(px+i,py+j,k<.5?mixc(INK.glassTop,INK.glassMid,k*2):mixc(INK.glassMid,INK.glassLow,k*2-1));
      }
      for(j=0;j<h-2;j++){dot(px+2+Math.floor((h-j)/2),py+j,INK.glint);if(w>9)dot(px+3+Math.floor((h-j)/2),py+j,INK.glint);}
      var ink=[112,40,74],cx=px+Math.floor(w*.62),by=py+h;
      if(who===1){box(cx-1,by-7,3,3,ink);box(cx-2,by-4,5,4,ink);}
      if(who===2){box(cx-2,by-7,5,2,[255,222,240]);box(cx-1,by-8,3,1,[255,222,240]);for(i=-2;i<=2;i+=2)box(cx+i,by-5,1,4,[236,150,200]);}
      if(who===3){box(cx-3,by-5,5,3,ink);dot(cx-4,by-6,ink);dot(cx-4,by-3,ink);dot(cx+1,by-5,INK.cream);}
      if(who===4){box(cx-1,by-4,4,4,ink);box(cx-3,by-7,3,3,ink);dot(cx-3,by-8,ink);dot(cx-1,by-8,ink);dot(cx-2,by-6,INK.heart);}
    }
    var WHO={head:[0,0,1,3],mid:[2,0,1,0],tail:[0,4,0,1]}[kind];
    var glassY=ROOF+7;
    if(!tail)pane(5,glassY,11,10,WHO[0]);
    if(head){
      /* destination */
      box(31,glassY-1,31,11,INK.dark);box(31,glassY-1,31,1,INK.frame);
      var wide=destination.length*4-1,left=31+Math.floor((31-wide)/2);
      letters(destination,function(lx,ly){dot(dir>0?left+lx:left+wide-1-lx,glassY+2+ly,INK.led);});
    }else{pane(33,glassY,12,10,WHO[1]);pane(49,glassY,12,10,WHO[2]);}
    if(!head)pane(77,glassY,11,10,WHO[3]);
    [19,64].forEach(function(dx){
      box(dx-1,ROOF+5,12,20,INK.frame);
      /* lit inside, then the two leaves over it */
      for(j=0;j<19;j++)box(dx,ROOF+6+j,10,1,mixc([255,214,170],[255,150,120],j/19));
      box(dx+5,ROOF+6,1,19,[214,128,112]);
      for(var side=0;side<2;side++){
        var lx=side?dx+5+doors:dx-doors;
        for(i=0;i<5;i++){
          var at=lx+i;
          if(at<dx||at>dx+9)continue;
          box(at,ROOF+6,1,19,(side?i===0:i===4)?INK.seam:[146,136,204]);
          if(i>0&&i<4)box(at,ROOF+8,1,8,INK.glassMid);
        }
      }
    });
    if(head||tail){
      /* cab: a raked windscreen with the deep blue outside in it, and the lamp */
      for(y=ROOF+5;y<ROOF+16;y++)for(i=1;i<11;i++){
        var from=y-ROOF-5,pxl=reach(y)-i,slant=i+from;
        dot(head?pxl:CAR.w-1-pxl,y,i===1||i===10||from===0||from===10?INK.frame:slant===9||slant===10||slant===12?[158,190,252]:from<5?[88,114,210]:[56,72,166]);
      }
      box(head?88:1,SILL-6,3,3,head?[255,250,226]:[255,62,84]);
      if(head)box(88,SILL-3,3,1,[255,190,130]);
    }
    /* below the floor */
    [9,17,72,80].forEach(function(cx){
      for(j=-4;j<=4;j++)for(i=-4;i<=4;i++){var q=i*i+j*j;if(q<15)dot(cx+i,SILL+4+j,q<3?INK.rim:q<9?INK.steel:[40,36,88]);}
    });
    box(28,SILL+1,34,4,[40,36,88]);box(32,SILL+2,10,2,INK.steel);
    /* roof gear */
    box(tail?46:22,ROOF-2,18,2,INK.seam);box(tail?47:23,ROOF-3,16,1,INK.steel);
    if(kind==='mid'){
      for(i=0;i<9;i++){dot(58+i,ROOF-2-i,INK.rim);dot(66-Math.floor(i/2),ROOF-10-Math.floor(i/3),INK.rim);}
      box(56,ROOF-13,14,1,INK.rim);
    }
    /* and the garden that took it over: denser away from the cab */
    var clumps=head?5:9,seed=kind==='head'?3:kind==='mid'?41:83;
    for(i=0;i<clumps;i++){
      var gx=4+Math.round(rnd(i,seed)*(head?62:CAR.w-10)),long=2+Math.round(rnd(i,seed+1)*(head?5:9));
      for(j=-2;j<long;j++){
        var sway=Math.round(Math.sin(j*.9+i)*1.2);
        dot(gx+sway,ROOF+j,j%2?INK.leaf:INK.shade);
        if(j<long-1)dot(gx+sway+(j%3?1:-1),ROOF+j,j%2?INK.shade:INK.leaf);
      }
      if(rnd(i,seed+2)>.3)flower(dot,gx,ROOF-2,i+seed);
      if(long>5&&rnd(i,seed+3)>.45)flower(dot,gx+1,ROOF+long-2,i*3+seed);
    }
    for(i=0;i<(head?4:8);i++){
      var fx=3+Math.round(rnd(i,seed+7)*(CAR.w-8)),up=2+Math.round(rnd(i,seed+8)*5);
      for(j=0;j<up;j++)dot(fx+(j%2),SILL-j,j%2?INK.leaf:INK.shade);
      if(rnd(i,seed+9)>.35)flower(dot,fx,SILL-up,i*5+seed);
    }
    cars[key]=b.done();
    return cars[key];
  }

  /* Toby, on the platform. */
  var TOBY=[
    '...hhhhh....','..hhhhhhh...','.hhhhhhhhh..','.hhHhhhHhh..','.hhsHssshh..','.hsssssssh..',
    '.hgegsgegh..','..sssssss...','..sssmmss...','...sssss....','....sss.....','..jjwwwjj...',
    '.jjjwwwjjj..','.jjjwwwjjj..','.jjjwwwjjj..','.jjjjwjjjj..','.jjjjjjjjj..','.sjjjjjjjs..',
    '..ppppppp...','..ppp.ppp...','..ppp.ppp...','..ppp.ppp...','..fff.fff...'
  ];
  var SKIN={h:[186,176,198],H:[132,122,152],s:[248,210,184],g:[30,26,62],e:[206,224,250],m:[206,116,110],j:[62,58,118],w:[246,244,250],p:[82,92,168],f:[240,236,248]};
  var toby={};
  function tobyFrame(pose){
    if(toby[pose])return toby[pose];
    var b=ocean.painter(15,24);
    TOBY.forEach(function(row,y){
      row.split('').forEach(function(ch,x){
        if(ch==='.')return;
        if(pose!=='rest'&&x>=9&&y>=13&&y<=17)return;      /* the raised arm leaves his side */
        if(pose==='blink'&&ch==='e')ch='s';
        b.dot(x,y+1,SKIN[ch]);
      });
    });
    if(pose==='up'||pose==='wave'){
      var lean=pose==='wave'?1:0;
      for(var i=0;i<5;i++){b.dot(9+Math.round(i*.5),13-i,SKIN.j);b.dot(10+Math.round(i*.5),13-i,SKIN.j);}
      b.dot(12+lean,8,SKIN.s);b.dot(13+lean,8,SKIN.s);b.dot(12+lean,7,SKIN.s);b.dot(13+lean,7,SKIN.s);b.dot(13+lean,6,SKIN.s);
    }
    toby[pose]=b.done();
    return toby[pose];
  }

  /* The platform: a strip as wide as the screen, painted once per width. */
  var HEIGHT=78,DECK=16;                    /* blocks; the deck's top row, counted from the bottom */
  var platform={w:0,back:null,front:null,lamps:[]};
  function paintPlatform(W){
    var back=document.createElement('canvas'),front=document.createElement('canvas');
    back.width=front.width=W;back.height=front.height=HEIGHT;
    var narrow=W<200;
    function brush(node){
      var g=node.getContext('2d');
      return function(x,h,w,t,c){g.fillStyle='rgb('+Math.round(c[0])+','+Math.round(c[1])+','+Math.round(c[2])+')';g.fillRect(Math.round(x),HEIGHT-Math.round(h),Math.round(w),Math.round(t));};
    }
    /* behind the train: masts and the wire */
    var b=brush(back),x,i;
    for(x=narrow?20:34;x<W;x+=narrow?70:104){
      b(x,66,2,52,[58,52,116]);b(x,66,2,1,INK.rim);
      b(x-10,60,22,1,[74,66,140]);b(x-10,60,1,5,[74,66,140]);
    }
    b(0,55,W,1,[92,84,162]);
    /* in front of it: the deck, its edge, the wall down to the footer */
    var f=brush(front);
    f(0,DECK,W,1,[150,140,210]);f(0,DECK-1,W,2,[102,92,168]);
    for(x=0;x<W;x+=4)f(x,DECK-3,3,1,[255,206,122]);
    f(0,DECK-4,W,1,[58,52,112]);f(0,DECK-5,W,DECK-5,[22,21,60]);
    for(x=9;x<W;x+=26){f(x,DECK-5,1,DECK-5,[31,30,80]);}
    f(0,DECK-9,W,1,[31,30,80]);
    /* lamps */
    platform.lamps=[];
    (narrow?[.44]:[.12,.66]).forEach(function(at){
      var lx=Math.round(W*at);
      f(lx,62,2,62-DECK,[70,62,132]);f(lx,62,1,62-DECK,[104,94,172]);
      f(lx-1,DECK+3,4,3,[70,62,132]);
      f(lx+1,64,9,1,[104,94,172]);f(lx+7,63,6,2,[104,94,172]);f(lx+8,61,4,2,[255,232,190]);
      platform.lamps.push({x:lx+10,h:59});
    });
    /* the station's name */
    var bw=43,bx=narrow?Math.round(W*.06):Math.round(W*.36-bw/2);
    f(bx+4,60,1,5,[104,94,172]);f(bx+bw-5,60,1,5,[104,94,172]);
    f(bx-1,76,bw+2,16,[104,94,172]);f(bx,75,bw,14,[255,242,228]);f(bx,66,bw,2,INK.coral);f(bx+bw/2-3,66,7,2,[255,206,122]);
    letters('SEA FLOOR',function(lx,ly){f(bx+4+lx,73-ly,1,1,[42,34,96]);});
    /* weeds and flowers along the edge, thinner where people stand */
    var g=front.getContext('2d');
    function put(px,py,c){g.fillStyle='rgb('+Math.round(c[0])+','+Math.round(c[1])+','+Math.round(c[2])+')';g.fillRect(Math.round(px),HEIGHT-1-Math.round(py),1,1);}
    for(i=0;i<W/3.4;i++){
      var gx=Math.floor(rnd(i,31)*W),mid=Math.abs(gx/W-.52);
      if(rnd(i,32)>.18+mid*1.5)continue;
      var tall=2+Math.round(rnd(i,33)*(2+mid*13));
      for(var k=0;k<tall;k++){put(gx+(k>2&&rnd(i,34)>.5?1:0),DECK-4+k,k%2?INK.leaf:INK.shade);if(k%3===1)put(gx+(rnd(i+k,35)>.5?1:-1),DECK-4+k,INK.leaf);}
      if(rnd(i,36)>.3)flower(function(fx,fy,c){put(fx,fy,c);},gx,DECK-4+tall,i);
    }
    platform.w=W;platform.back=back;platform.front=front;
  }

  /* ------------------------------------------------------------------ */
  /* At the station                                                       */
  /* ------------------------------------------------------------------ */

  /* away → arriving → waiting → leaving → away */
  var train={state:'away',t:0,x:0,doors:0};
  var ARRIVE=3,greet=0,calling=false,sinceBlink=0;
  function stopAt(W){return W<200?W-5:Math.round(W*.88);}
  function carsFor(W){return Math.max(2,Math.ceil(stopAt(W)/PITCH));}
  function kindOf(i,n){return i===0?'head':i===n-1?'tail':'mid';}

  function stepTrain(dt,W,seen){
    var stop=stopAt(W);
    train.t+=dt;
    if(!animated()){bound(isNight?'SUNSET':'SURFACE');train.state='waiting';train.t=9;train.x=stop;train.doors=4;return;}
    if(train.state==='away'){
      if(!seen||ride)return;
      train.state='arriving';train.t=0;
      bound(isNight?'SUNSET':'SURFACE');
    }
    if(train.state==='arriving'){
      var left=1-clamp(train.t/ARRIVE,0,1);
      train.x=stop-(stop+40)*left*left;train.doors=0;
      if(left===0){train.state='waiting';train.t=0;greet=2.6;}
    }else if(train.state==='waiting'){
      train.x=stop;
      train.doors=Math.round(clamp((train.t-.35)/.45,0,1)*4);
    }else if(train.state==='leaving'){
      train.doors=Math.round((1-clamp(train.t/.4,0,1))*4);
      var go=Math.max(0,train.t-.5);
      train.x=stop+go*go*190;
      if(train.x-carsFor(W)*PITCH>W+20){train.state='away';train.t=0;}
    }
  }

  function drawStation(ctx,v){
    var r=station.getBoundingClientRect();
    if(r.top>v.vh+40){if(train.state!=='leaving')train.state='away';return;}
    if(platform.w!==v.W)paintPlatform(v.W);
    var base=Math.round(r.bottom/v.block),top=base-HEIGHT,W=v.W;
    stepTrain(v.dt,W,r.top<v.vh*.86);
    ctx.drawImage(platform.back,0,top);
    var n=carsFor(W),floor=base-DECK-SILL,i;
    if(train.state!=='away'){
      for(i=n-1;i>=0;i--){
        var x=Math.round(train.x)-CAR.w-i*PITCH;
        if(x>W||x<-CAR.w)continue;
        ctx.drawImage(car(kindOf(i,n),1,train.doors),x,floor);
        if(v.dt)v.deposit(x+46,floor+24,30,v.dt*.35);
      }
      if(v.dt&&train.x<W+60)for(i=1;i<5;i++)v.deposit(train.x+i*13,floor+SILL-5+i,5+i*2.4,v.dt*1.5);
    }
    ctx.drawImage(platform.front,0,top);
    /* light that falls out of the doors onto the deck */
    if(train.state!=='away'){
      ctx.fillStyle=train.doors>2?'rgb(255,190,146)':'rgb(188,132,160)';
      for(i=0;i<n;i++)[19,64].forEach(function(dx){
        var px=Math.round(train.x)-CAR.w-i*PITCH+dx;
        if(px<W&&px>-12)ctx.fillRect(px+1-(train.doors>2?1:0),base-DECK+1,train.doors>2?10:8,2);
      });
    }
    platform.lamps.forEach(function(lamp){if(v.dt)v.deposit(lamp.x,base-lamp.h+3,11,v.dt*.9);});
    /* Toby */
    greet=Math.max(0,greet-v.dt);
    sinceBlink+=v.dt;
    if(sinceBlink>4.4)sinceBlink=0;
    var waving=greet>0||calling||train.state==='leaving';
    var pose=waving?(Math.floor(v.time*5)%2?'wave':'up'):sinceBlink>4.25?'blink':'rest';
    ctx.drawImage(tobyFrame(pose),W<200?stopAt(W)-CAR.w+62:Math.round(W*.56),base-DECK-23);
  }

  /* ------------------------------------------------------------------ */
  /* In flight                                                            */
  /* ------------------------------------------------------------------ */

  /* Smooth curve through rows of [t, a, b, c]; column k at time t. */
  function along(rows,t,k){
    var n=rows.length,i=0;
    while(i<n-2&&t>rows[i+1][0])i++;
    var p0=rows[Math.max(0,i-1)][k],p1=rows[i][k],p2=rows[i+1][k],p3=rows[Math.min(n-1,i+2)][k];
    var u=clamp((t-rows[i][0])/(rows[i+1][0]-rows[i][0]),0,1);
    return .5*(2*p1+(p2-p0)*u+(2*p0-5*p1+4*p2-p3)*u*u+(3*p1-p0-3*p2+p3)*u*u*u);
  }
  var STEP=1/60,LEAD=2.4;
  /* A flight: where the engine is on screen, which way it points, and the track
     it lays, so the cars behind follow through the same bends. */
  function flight(rows,speed,dir,count,free){
    var track=[],x=0,y=0,end=rows[rows.length-1][0];
    for(var t=-LEAD;t<=end+.2;t+=STEP){
      var a=along(rows,Math.max(0,t),3)*Math.PI/180;
      track.push([x,y]);
      x+=Math.cos(a)*speed*STEP;y+=Math.sin(a)*speed*STEP;
    }
    return {rows:rows,track:track,speed:speed,dir:dir,count:count,end:end,free:free,t:0};
  }
  function trackAt(f,t,out){
    var at=clamp((t+LEAD)/STEP,0,f.track.length-1.001),i=Math.floor(at),k=at-i;
    out.x=lerp(f.track[i][0],f.track[i+1][0],k);out.y=lerp(f.track[i][1],f.track[i+1][1],k);
    return out;
  }
  var A={x:0,y:0},B={x:0,y:0},C={x:0,y:0},nose={x:0,y:0},size={W:360,H:225};
  /* A point s blocks behind the engine's nose. */
  function pointBehind(f,s,out){
    trackAt(f,f.t,A);trackAt(f,f.t-s/f.speed,out);
    if(f.free){
      /* the camera stands still: the track itself is on screen */
      var o=trackAt(f,0,C);
      out.x+=f.rows[0][1]*size.W-o.x;out.y+=f.rows[0][2]*size.H-o.y;
    }else{
      out.x+=along(f.rows,f.t,1)*size.W-A.x;out.y+=along(f.rows,f.t,2)*size.H-A.y;
    }
    return out;
  }
  var petals=[];
  function drawFlight(ctx,v,f){
    for(var i=f.count-1;i>=0;i--){
      var front=pointBehind(f,i*PITCH,{x:0,y:0}),rear=pointBehind(f,i*PITCH+CAR.w,B);
      var cx=(front.x+rear.x)/2,cy=(front.y+rear.y)/2,angle=Math.atan2(front.y-rear.y,front.x-rear.x);
      if(cx<-CAR.w||cx>v.W+CAR.w||cy<-CAR.w||cy>v.H+CAR.w)continue;
      ctx.save();
      ctx.translate(Math.round(cx),Math.round(cy));
      ctx.rotate(f.dir<0?angle+Math.PI:angle);
      ctx.drawImage(car(kindOf(i,f.count),f.dir,0),-CAR.w/2,-26);
      ctx.restore();
      if(v.dt){
        v.deposit(cx,cy,24,v.dt*2.2);
        if(petals.length<70&&Math.random()<v.dt*7)petals.push({x:cx+(Math.random()-.5)*70,y:cy+(Math.random()-.5)*16,vx:(Math.random()-.5)*16-Math.cos(angle)*24,vy:4+Math.random()*10,t:Math.random()*6,life:3.4+Math.random()*2,c:Math.random()<.6?INK.red:Math.random()<.5?INK.white:INK.pink});
      }
    }
    pointBehind(f,0,nose);
    if(v.dt){
      var aim=along(f.rows,f.t,3)*Math.PI/180;
      for(i=1;i<6;i++)v.deposit(nose.x+Math.cos(aim)*i*15,nose.y+Math.sin(aim)*i*15,5+i*3,v.dt*4);
    }
  }
  function drawPetals(ctx,v){
    for(var i=petals.length-1;i>=0;i--){
      var p=petals[i];
      p.life-=v.dt;p.t+=v.dt;
      if(p.life<=0||p.y>v.H+4){petals.splice(i,1);continue;}
      p.vx*=Math.exp(-v.dt*1.2);
      p.x+=(p.vx+Math.sin(p.t*2.4)*9)*v.dt;p.y+=(p.vy+(ride?70:0))*v.dt;
      if(p.life<.8&&Math.floor(p.life*12)%2)continue;
      ctx.fillStyle='rgb('+p.c.join(',')+')';
      ctx.fillRect(Math.round(p.x),Math.round(p.y),Math.floor(p.t*3)%2?2:1,1);
    }
  }

  var climb=null,crossing=null,nextCrossing=0;
  /* Now and then the night train passes over the headline. */
  function startCrossing(){
    var narrow=size.W<200;
    crossing=flight(narrow?[
      [0,1.15,.50,196],[1,.6,.45,190],[2,.2,.42,202],[4.6,-1,.2,214]
    ]:[
      [0,.80,.31,196],[.7,.6,.2,193],[1.5,.4,.15,184],[2.6,.2,.12,186],[4.6,-.6,.1,198]
    ],narrow?120:190,-1,3,true);
    nextCrossing=0;
  }

  function onOcean(layer,ctx,v){
    size.W=v.W;size.H=v.H;
    if(!animated()){petals.length=0;crossing=null;if(isNight&&!nextCrossing)nextCrossing=20;}
    if(layer==='back'){if(!v.air)drawStation(ctx,v);return;}
    if(climb&&!v.air){climb.t=ride?ride.flight:climb.t+v.dt;drawFlight(ctx,v,climb);}
    if(v.air){
      if(crossing){
        crossing.t+=v.dt;
        drawFlight(ctx,v,crossing);
        if(crossing.t>crossing.end){crossing=null;nextCrossing=36+Math.random()*24;}
      }else if(isNight&&!ride&&nextCrossing){
        nextCrossing-=v.dt;
        if(nextCrossing<=0)startCrossing();
      }
    }
    if(petals.length)drawPetals(ctx,v);
  }

  /* ------------------------------------------------------------------ */
  /* The ride                                                             */
  /* ------------------------------------------------------------------ */

  var ride=null;
  var LEAVE=1.15,CLIMB=5.4;      /* seconds: at the platform, then up to the hero */
  function setScroll(y){
    var lenis=window.siteEnhance&&window.siteEnhance.lenis?window.siteEnhance.lenis():null;
    if(lenis)lenis.scrollTo(y,{immediate:true,force:true});
    else window.scrollTo({top:y,left:0,behavior:'instant'});
  }
  /* Rises through [time, position] stops without overshooting any of them. */
  function monotone(stops){
    var n=stops.length,slope=[],m=[],i;
    for(i=0;i<n-1;i++)slope.push((stops[i+1][1]-stops[i][1])/(stops[i+1][0]-stops[i][0]));
    m.push(0);
    for(i=1;i<n-1;i++)m.push(slope[i-1]*slope[i]<=0?0:2*slope[i-1]*slope[i]/(slope[i-1]+slope[i]));
    m.push(0);
    return function(t){
      if(t<=stops[0][0])return stops[0][1];
      if(t>=stops[n-1][0])return stops[n-1][1];
      var k=0;
      while(t>stops[k+1][0])k++;
      var h=stops[k+1][0]-stops[k][0],u=(t-stops[k][0])/h,u2=u*u,u3=u2*u;
      return (2*u3-3*u2+1)*stops[k][1]+(u3-2*u2+u)*h*m[k]+(3*u2-2*u3)*stops[k+1][1]+(u3-u2)*h*m[k+1];
    };
  }
  function topOf(id,fallback){
    var node=document.getElementById(id);
    return node?node.getBoundingClientRect().top+window.scrollY:fallback;
  }

  function canRide(){
    return Boolean(ocean&&ocean.isActive()&&animated()&&root.classList.contains('has-sky'));
  }
  function startRide(keyboard){
    var from=window.scrollY,vh=window.innerHeight,narrow=size.W<200;
    /* the way up lingers where there is something to pass: the city, the whale, the last light */
    var stops=[[0,from],[.24,topOf('experience',from*.85)-vh*.2],[.47,(topOf('process',from*.66)+topOf('experience',from*.85))/2-vh*.5],[.62,topOf('about',from*.5)],[.77,topOf('projects',vh)-vh*.2],[1,0]];
    stops=stops.filter(function(stop,i){return i===0||i===stops.length-1||stop[1]<from-vh*.2;});
    climb=flight(narrow?[
      [0,.10,1.30,-58],[.9,.70,.74,-44],[1.9,.92,.52,-24],[2.9,.80,.42,-50],[3.7,.94,.34,-34],[4.3,.9,.02,-64],[4.9,1,-.9,-76]
    ]:[
      [0,.02,1.32,-56],[.9,.50,.74,-40],[1.8,.72,.50,-17],[2.8,.62,.38,-44],[3.6,.76,.36,-26],[4.2,.74,.06,-62],[4.8,.82,-.9,-78]
    ],250,1,narrow?3:4,false);
    /* the clock keeps running forward on board: to 00:08, or from 05:00 round to 15:40 */
    ride={t:0,last:0,rate:1,flight:0,up:0,hours:isNight?[HOURS.night[1],HOURS.day[0]+1440]:[HOURS.day[1],HOURS.night[0]],path:monotone(stops),keyboard:keyboard,turned:false,frame:0};
    train.state='leaving';train.t=0;
    root.classList.add('is-riding');
    ocean.ride({lead:function(time,out,now){pointBehind(climb,(now-time)*52,out);},light:nose});
    ride.frame=window.requestAnimationFrame(stepRide);
  }
  function stepRide(now){
    if(!ride)return;
    ride.frame=window.requestAnimationFrame(stepRide);
    var dt=ride.last?Math.min(.05,(now-ride.last)/1000):0;
    ride.last=now;
    ride.t+=dt*ride.rate;
    var up=ride.up=clamp((ride.t-LEAVE)/CLIMB,0,1);
    ride.flight=Math.max(0,(ride.t-LEAVE-.25))*4.8/(CLIMB*.86);
    if(ride.t>LEAVE)setScroll(ride.path(up));
    if(!ride.turned&&up>.5){ride.turned=true;setNight(!isNight);}
    if(up>=1)endRide(true);
  }
  function endRide(arrived){
    if(!ride)return;
    window.cancelAnimationFrame(ride.frame);
    var done=ride;
    ride=null;climb=null;
    root.classList.remove('is-riding');
    if(ocean)ocean.ride(null);
    train.state='away';train.t=0;
    if(!arrived)return;
    setScroll(0);
    if(!done.turned)setNight(!isNight);
    if(isNight)window.setTimeout(startCrossing,350);
    if(done.keyboard)focusHero();
  }
  function focusHero(){
    var heading=document.querySelector('#hero h1');
    if(!heading)return;
    if(!heading.hasAttribute('tabindex'))heading.setAttribute('tabindex','-1');
    heading.focus({preventScroll:true});
  }

  station.addEventListener('click',function(event){
    if(!event.target.closest||!event.target.closest('.station-ride'))return;
    if(event.metaKey||event.ctrlKey||event.shiftKey||event.altKey||event.button)return;
    if(ride){event.preventDefault();event.stopPropagation();return;}
    if(!canRide()){
      /* site.js takes the link to the top; the hour changes on the way, if there is a sky to show it */
      if(heroScene&&heroScene.isActive())setNight(!isNight);
      return;
    }
    event.preventDefault();event.stopPropagation();
    history.pushState(null,'','#hero');
    startRide(event.detail===0);
  },true);
  function takeBack(){if(ride&&ride.t>.3)endRide(false);}
  window.addEventListener('wheel',takeBack,{passive:true});
  window.addEventListener('touchmove',takeBack,{passive:true});
  window.addEventListener('pointerdown',function(){if(ride&&ride.t>.6)ride.rate=3.2;},{passive:true});
  window.addEventListener('keydown',function(event){
    if(!ride||ride.t<.3||event.key==='Tab'||event.key==='Shift')return;
    if(event.key==='Escape'||event.key==='Enter'||event.key===' '){event.preventDefault();ride.rate=3.2;}
    else takeBack();
  });
  document.addEventListener('visibilitychange',function(){if(document.hidden&&ride)endRide(true);});
  if(siteMotion&&siteMotion.subscribe)siteMotion.subscribe(function(){if(ride&&!animated())endRide(true);});

  /* he waves when you reach for the train or the email */
  [link,document.querySelector('.contact-email')].forEach(function(node){
    if(!node)return;
    ['pointerenter','focus'].forEach(function(type){node.addEventListener(type,function(){calling=true;});});
    ['pointerleave','blur'].forEach(function(type){node.addEventListener(type,function(){calling=false;});});
  });

  if(ocean&&ocean.isActive()){
    root.classList.add('has-station');
    ocean.dock(onOcean);
  }
  window.siteStation={
    ride:function(){if(canRide())startRide(false);},
    setNight:setNight,
    debug:function(){return {train:train.state,x:Math.round(train.x),doors:train.doors,night:isNight,riding:ride?+ride.t.toFixed(2):null,crossing:crossing?+crossing.t.toFixed(2):null,petals:petals.length,clock:clockText};}
  };
})();
