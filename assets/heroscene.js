/* Hero window: the pixel city stands at the water's edge inside a window on
   the right of the hero, with stickers floating around it. The footage (or
   its poster on small screens) is drawn through WebGL into a rounded rect:
   above the waterline the scene, lightly sharpened; below it a pixel-art
   reflection that slides with a slow swell. Scrolling through the pinned
   hero opens the window to full screen, then dives under the water, which
   dissolves through an ordered dither into the night sky behind the page,
   and Selected Work rises in. The pointer ripples the water and tilts the
   scene and stickers a little, the headline lines pop their stickers, and
   choosing a discipline ripples the water and tints the reflected neon.
   Without html.has-hero-window (no WebGL or reduced motion) the same scene fills
   the hero edge to edge with no pin. Lite renders at 20 fps, Static holds a
   still frame, Pause Motion freezes it, and without WebGL the video stays. */
(function(){
  'use strict';

  var root=document.documentElement;
  var hero=document.getElementById('hero');
  var canvas=document.getElementById('heroScene');
  var video=hero?hero.querySelector('.hero-video'):null;
  if(!hero||!canvas||!video||!window.requestAnimationFrame){root.classList.remove('has-hero-window');return;}
  var gl=null;
  try{gl=canvas.getContext('webgl',{alpha:true,premultipliedAlpha:true,antialias:false,depth:false,stencil:false});}catch(error){gl=null;}
  if(!gl){root.classList.remove('has-hero-window');return;}

  var siteMotion=window.siteMotion||null;
  var reduceQuery=window.matchMedia('(prefers-reduced-motion: reduce)');
  var stage=hero.querySelector('.hero-stage');
  var frameEl=document.getElementById('heroWindow');
  var content=hero.querySelector('.hero-content');
  function windowMode(){return root.classList.contains('has-hero-window')&&!!stage&&!!frameEl;}
  var RIPPLES=10;

  var VERT='attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}';
  var FRAG=[
    'precision highp float;',
    'uniform sampler2D uTex;uniform vec2 uTexSize;uniform vec2 uRes;uniform float uT;',
    'uniform vec4 uRect;uniform float uRad;uniform float uDive;uniform float uOpen;uniform float uZoom;uniform vec2 uPar;',
    'uniform float uW;uniform float uShift;uniform float uBlock;',
    'uniform vec3 uTint;uniform vec3 uDeep;uniform vec4 uCopy;uniform float uCopyAmt;uniform float uNight;uniform vec4 uSign;',
    'uniform vec4 uRip['+RIPPLES+'];',
    'float hash(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}',
    'float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);',
    ' return mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x),mix(hash(i+vec2(0.,1.)),hash(i+vec2(1.,1.)),f.x),f.y);}',
    'float b2(vec2 a){a=floor(a);return fract(a.x/2.+a.y*a.y*.75);}',
    'float b4(vec2 a){return b2(.5*a)*.25+b2(a);}',
    /* soft backing behind the hero copy (stage space): 1 inside its box, fading around it */
    'float copyShade(vec2 s){vec2 c=(uCopy.xy+uCopy.zw)*.5;vec2 h=(uCopy.zw-uCopy.xy)*.5+vec2(.03,.035);',
    ' vec2 q=abs(s-c)-h;float d=length(max(q,0.))+min(max(q.x,q.y),0.);return (1.-smoothstep(-.03,.11,d))*step(.001,uCopy.z-uCopy.x)*uCopyAmt;}',
    /* window space (y down, 0..1) -> texture space with object-fit: cover */
    'vec2 texUV(vec2 s,vec2 rr){',
    ' s+=uPar;s.y+=uShift;',
    ' float ca=rr.x/rr.y,ta=uTexSize.x/uTexSize.y;vec2 t=s;',
    ' if(ca>ta)t.y=(s.y-.5)*(ta/ca)+.5;else t.x=(s.x-.5)*(ca/ta)+.5;',
    ' t=clamp(t,vec2(.001),vec2(.999));',
    ' return vec2(t.x,1.-t.y);',
    '}',
    /* After the last train: the same town by moonlight. The sky cools, the sun's disc becomes the
       moon, and whatever is lit (windows, signs, neon) stays lit. */
    'vec3 hour(vec3 c,vec2 t){',
    ' if(uNight<=0.)return c;',
    ' float l=dot(c,vec3(.30,.56,.14));',
    ' float lamp=smoothstep(.03,.12,c.g-c.b)*smoothstep(.32,.5,c.r);',
    ' float neon=smoothstep(.34,.48,c.b-c.r)*smoothstep(.30,.44,c.g);',
    ' vec2 q=vec2(t.x-.453,(1.-t.y-.592)*uTexSize.y/uTexSize.x);float d=length(q);',
    ' float disc=smoothstep(.2095,.2070,d)*smoothstep(.34,.46,l);',
    ' vec3 sky=mix(vec3(.022,.030,.095),vec3(.105,.150,.400),smoothstep(.10,.72,l))*(1.+.55*exp(-max(d-.207,0.)*9.));',
    ' vec3 moon=mix(vec3(.40,.50,.82),vec3(.86,.92,1.),smoothstep(.48,.90,l));',
    ' vec3 n=mix(sky,moon,disc);',
    ' n=mix(n,c*vec3(1.08,1.,.88),lamp);n=mix(n,c*1.12,neon*(1.-disc));',
    /* the roof clock (15:40 by day) keeps time: a lit board of 41 by 7 lamps over the painted digits */
    ' vec2 b=(vec2(t.x*1920.,(1.-t.y)*1050.)-vec2(906.,674.))/vec2(284.,48.);',
    ' if(b.x>0.&&b.x<1.&&b.y>0.&&b.y<1.){',
    '  vec2 g=floor(b*vec2(41.,7.));',
    '  n=vec3(.030,.034,.11)+vec3(.05,.045,.13)*step(6.,g.y);',
    '  for(int i=0;i<4;i++){',
    '   vec2 o=g-vec2(4.+float(i)*8.+(i>1?6.:0.),1.);',
    '   float bits=i==0?uSign.x:i==1?uSign.y:i==2?uSign.z:uSign.w;',
    '   if(o.x>=0.&&o.x<3.&&o.y>=0.&&o.y<5.&&mod(floor(bits/exp2(14.-o.x-o.y*3.)+.01),2.)>.5)n=i<2?vec3(.47,.91,1.):vec3(.81,.59,1.);',
    '  }',
    '  if(abs(g.x-20.5)<1.&&(g.y==2.||g.y==4.))n=vec3(1.,.96,.92);',
    ' }',
    ' return mix(c,n,uNight);',
    '}',
    'vec3 scene(vec2 s,vec2 rr){vec2 t=texUV(s,rr);return hour(texture2D(uTex,t).rgb,t);}',
    /* the footage is soft, so the part shown above water gets a light unsharp mask */
    'vec3 sceneSharp(vec2 s,vec2 rr){',
    ' vec2 t=texUV(s,rr);vec2 px=1./uTexSize;',
    ' vec3 c=texture2D(uTex,t).rgb;',
    ' vec3 n=texture2D(uTex,t+vec2(px.x,0.)).rgb+texture2D(uTex,t-vec2(px.x,0.)).rgb+texture2D(uTex,t+vec2(0.,px.y)).rgb+texture2D(uTex,t-vec2(0.,px.y)).rgb;',
    ' return hour(clamp(c+(c-n*.25)*.85,0.,1.),t);',
    '}',
    'void main(){',
    ' vec2 frag=vec2(gl_FragCoord.x,uRes.y-gl_FragCoord.y);',
    ' vec2 rr=uRect.zw-uRect.xy;',
    /* rounded window mask */
    ' vec2 q=abs(frag-(uRect.xy+uRect.zw)*.5)-rr*.5+uRad;',
    ' float sd=length(max(q,0.))+min(max(q.x,q.y),0.)-uRad;',
    ' float mask=clamp(.5-sd,0.,1.);',
    ' if(mask<=0.){gl_FragColor=vec4(0.);return;}',
    ' vec2 local=frag-uRect.xy;',
    ' vec2 cell=floor(local/uBlock);',
    ' float aAll=step(b4(cell)+.03,1.-smoothstep(.62,.96,uDive));',
    ' vec2 anchor=vec2(.5,.42);',
    ' vec2 s=(local/rr-anchor)/uZoom+anchor;',
    ' float W=uW-uDive*1.15;',
    ' float aspect=rr.x/rr.y;',
    ' vec2 sStage=frag/uRes;',
    ' float cs=copyShade(sStage);',
    ' if(s.y<W){',
    '  vec3 col=sceneSharp(s,rr);',
    /* more stars come out over the roofs */
    '  float star=step(.9975,hash(cell+7.))*step(s.y,.42)*step(col.g,.20)*uNight;',
    '  col+=star*vec3(.75,.85,1.)*(.45+.55*sin(uT*1.6+hash(cell)*40.));',
    '  col=mix(col,col*vec3(.3,.28,.46),.72*cs);',
    '  gl_FragColor=vec4(col*aAll*mask,aAll*mask);return;',
    ' }',
    /* below the waterline everything lives on the pixel grid */
    ' vec2 ws=((cell+.5)*uBlock/rr-anchor)/uZoom+anchor;',
    ' float dl=(1.-uW)*(1.+uDive*3.);',
    ' float depth=clamp((ws.y-W)/dl,0.,1.);',
    ' float row=cell.y;',
    ' float swell=sin(row*.83+uT*.6)*.6+sin(row*.31-uT*.38+ws.x*3.)*.4;',
    ' vec2 disp=vec2(swell*(.0008+depth*.0035),0.);',
    ' float crest=0.;',
    ' for(int i=0;i<'+RIPPLES+';i++){',
    '  vec4 r=uRip[i];',
    '  if(r.w<=0.)continue;',
    '  float age=uT-r.z;',
    '  if(age<0.||age>5.)continue;',
    '  vec2 d=vec2((ws.x-r.x)*aspect,(ws.y-r.y)*3.4);',
    '  float dist=length(d);',
    '  float band=dist-age*.12;',
    '  float wave=sin(band*80.)*exp(-band*band*520.)*exp(-age*.75)*r.w;',
    '  disp+=d/(dist+.0001)*wave*.012;',
    '  crest+=max(wave,0.);',
    ' }',
    /* mirrored and compressed so the sun shows in the water, smeared sideways */
    ' float ry=W+.012-(ws.y-W)*1.7+disp.y;',
    ' float spread=uBlock*(1.6+depth*9.)/rr.x/uZoom;',
    ' vec3 refl=vec3(0.);',
    ' for(int k=-3;k<=3;k++){refl+=scene(vec2(ws.x+disp.x+float(k)*spread,ry),rr);}',
    ' refl/=7.;',
    ' vec3 lights=max(refl-vec3(.34),0.)*1.9;',
    ' float dash=smoothstep(.3,.55,noise(vec2(ws.x*rr.x/uBlock/(5.+depth*12.)+row*7.31,row*.9+uT*.22)));',
    ' vec3 water=refl*mix(vec3(.6,.56,.74),vec3(.3,.3,.48),smoothstep(0.,.85,depth))+lights*mix(.6,1.,dash);',
    ' water=mix(water,uTint*length(lights)*.75,smoothstep(.05,.5,length(lights))*.45);',
    ' water+=uTint*crest*.5+vec3(1.,.9,.95)*crest*.18;',
    ' water=mix(water,uDeep,smoothstep(.12,1.,depth)*.62);',
    ' water=mix(water,water*.28+uDeep*.45,.82*cs);',
    /* the embankment: a dark ledge with a lit rim */
    ' float lr=floor((ws.y-W)*rr.y*uZoom/uBlock);',
    ' vec3 col=water;',
    ' if(lr<3.)col=vec3(.05,.045,.13)+vec3(.12,.08,.2)*step(lr,0.)+vec3(.0,.03,.05)*step(1.,lr);',
    ' if(lr<1.)col+=vec3(.35,.22,.42)*step(.5,noise(vec2(ws.x*rr.x/uBlock*.5,3.)));',
    /* under the surface: light shafts from above and pixel bubbles rising past */
    ' if(uDive>0.){',
    '  float shaft=pow(noise(vec2(ws.x*7.+ws.y*1.6+uT*.05,1.7)),4.)*(1.-depth);',
    '  col+=vec3(.22,.48,.78)*shaft*1.5*uDive;',
    '  vec2 c=cell+vec2(0.,uT*1.6+uDive*46.);',
    '  vec2 slot=floor(c/12.);vec2 lc=c-slot*12.;',
    '  float h=hash(slot+.31);',
    '  if(h<.38){',
    '   float r=1.+floor(hash(slot+3.1)*2.6);',
    '   vec2 ctr=floor(vec2(2.+hash(slot+7.3)*8.+sin(uT*1.7+h*40.)*1.2,2.+hash(slot+11.9)*8.));',
    '   float d=length(lc+.5-ctr-.5);',
    '   float ring=step(abs(d-r),.55);',
    '   float glint=step(length(lc-ctr+vec2(r*.5,r*.5)),.6)*step(1.5,r);',
    '   col=mix(col,vec3(.78,.92,1.),max(ring*.65,glint)*smoothstep(0.,.35,uDive)*(1.-depth*.4));',
    '  }',
    ' }',
    /* in the window the water runs to the frame; opened, it dissolves into the sky */
    ' float keep=1.-smoothstep(mix(2.,.64,uOpen),mix(2.4,1.,uOpen),depth);',
    ' float a=step(b4(cell)+.03,keep)*aAll;',
    ' gl_FragColor=vec4(col*a*mask,a*mask);',
    '}'
  ].join('\n');

  function compile(type,source){
    var shader=gl.createShader(type);
    gl.shaderSource(shader,source);gl.compileShader(shader);
    if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS)){window.__heroSceneError=gl.getShaderInfoLog(shader);return null;}
    return shader;
  }
  var vs=compile(gl.VERTEX_SHADER,VERT),fs=compile(gl.FRAGMENT_SHADER,FRAG);
  if(!vs||!fs){root.classList.remove('has-hero-window');return;}
  var program=gl.createProgram();
  gl.attachShader(program,vs);gl.attachShader(program,fs);gl.linkProgram(program);
  if(!gl.getProgramParameter(program,gl.LINK_STATUS)){root.classList.remove('has-hero-window');return;}
  gl.useProgram(program);
  var buffer=gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER,buffer);
  gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);
  var loc=gl.getAttribLocation(program,'p');
  gl.enableVertexAttribArray(loc);gl.vertexAttribPointer(loc,2,gl.FLOAT,false,0,0);
  var U={};
  ['uTex','uTexSize','uRes','uT','uRect','uRad','uDive','uOpen','uZoom','uPar','uW','uShift','uBlock','uTint','uDeep','uCopy','uCopyAmt','uNight','uSign','uRip'].forEach(function(name){U[name]=gl.getUniformLocation(program,name);});

  var texture=gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D,texture);
  gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,true);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
  gl.uniform1i(U.uTex,0);
  gl.clearColor(0,0,0,0);

  var TINTS={product:[.37,.92,.83],ux:[0,.83,1],game:[.85,.55,1],vfx:[1,.45,.55]};
  var DEEP=[.03,.045,.14];
  var WATERLINE=.74, SHIFT=.1;

  var texSize=[1,1], hasFrame=false, shown=false, lastVideoTime=-1;
  var tint=TINTS.product.slice(), tintTarget=TINTS.product;
  var ripples=[], time=0;
  var dpr=1, block=4, last=0, tick=0, frameId=0, visible=true, lost=false, dirty=true;
  var lastDrop=0, lastSpawn={x:-1,y:-1,t:0};
  var progress=0, lastProgress=-1;
  var par=[0,0], parTarget=[0,0];
  var night=0, nightTarget=0, nightSince=0;
  /* 3 by 5 digits as 15-bit numbers, top left first */
  var DIGITS=[31599,11415,29671,29647,23497,31183,31215,29257,31727,31695], sign=new Float32Array(4);
  function signDigits(){
    var minute=(8+Math.floor((performance.now()-nightSince)/60000))%1440;
    var text=('0'+Math.floor(minute/60)).slice(-2)+('0'+minute%60).slice(-2);
    for(var i=0;i<4;i++)sign[i]=DIGITS[+text.charAt(i)];
    return sign;
  }
  var introStart=0;
  var rect=[0,0,1,1], radius=0, dive=0, open=0, zoom=1;

  function tier(){
    if(reduceQuery.matches)return 'static';
    try{return siteMotion&&siteMotion.getProfile?siteMotion.getProfile().tier:'full';}catch(e){return 'full';}
  }
  function animated(){
    if(tier()==='static')return false;
    try{return siteMotion&&siteMotion.isAllowed?siteMotion.isAllowed():true;}catch(e){return true;}
  }
  function clamp(v,a,b){return Math.max(a,Math.min(b,v));}
  function lerp(a,b,t){return a+(b-a)*t;}
  function easeInOut(t){return t<.5?4*t*t*t:1-Math.pow(-2*t+2,3)/2;}
  function easeOutBack(t){var c1=1.4,c3=c1+1;return 1+c3*Math.pow(t-1,3)+c1*Math.pow(t-1,2);}
  function sizeEl(){return windowMode()?stage:hero;}

  /* ---------------- source ---------------- */

  function upload(source,w,h){
    gl.bindTexture(gl.TEXTURE_2D,texture);
    try{gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,source);}catch(error){return false;}
    texSize=[w,h];
    hasFrame=true;
    dirty=true;
    return true;
  }
  var poster=new Image();
  poster.decoding='async';
  poster.onload=function(){if(!videoReady())upload(poster,poster.naturalWidth,poster.naturalHeight);wake();};
  poster.src=video.getAttribute('poster');
  function videoReady(){return video.readyState>=2&&video.videoWidth>0;}
  function pullVideo(){
    if(!videoReady())return;
    if(video.currentTime===lastVideoTime&&hasFrame&&texSize[0]===video.videoWidth)return;
    lastVideoTime=video.currentTime;
    upload(video,video.videoWidth,video.videoHeight);
  }
  video.addEventListener('loadeddata',function(){pullVideo();wake();});
  video.addEventListener('playing',wake);
  video.addEventListener('seeked',function(){pullVideo();wake();});

  /* ---------------- layout ---------------- */

  var cssW=1, cssH=1;
  function resize(){
    var r=sizeEl().getBoundingClientRect();
    cssW=Math.max(2,r.width);cssH=Math.max(2,r.height);
    dpr=Math.min(window.devicePixelRatio||1,tier()==='full'?1.5:1);
    var w=Math.round(cssW*dpr),h=Math.round(cssH*dpr);
    block=(cssW<700?3:4)*dpr;
    if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h;gl.viewport(0,0,w,h);}
    dirty=true;
  }
  /* The window at rest, in CSS px of the stage. */
  function baseRect(){
    var w=cssW,h=cssH;
    if(w>=900){
      return [w*.5,Math.max(98,h*.14),w-Math.max(24,w*.045),h-Math.max(96,h*.14)];
    }
    /* small screens: the window sits above the copy and takes the room the copy leaves */
    var top=84, bottom=top+Math.min(h*.42,(w-32)*.95);
    if(content){
      var c=content.getBoundingClientRect().top-stage.getBoundingClientRect().top;
      if(c>0)bottom=Math.min(bottom,c-22);
    }
    return [16,top,w-16,Math.max(top+150,bottom)];
  }
  function readProgress(){
    if(!windowMode())return 0;
    var r=hero.getBoundingClientRect();
    var span=r.height-window.innerHeight;
    return span>0?clamp(-r.top/span,0,1):0;
  }
  function layout(now){
    if(!windowMode()){
      rect=[0,0,cssW,cssH];radius=0;dive=0;open=1;zoom=1;
      return;
    }
    var b=baseRect();
    var e=easeInOut(clamp(progress/.5,0,1));
    var intro=introStart?clamp((now-introStart)/950,0,1):0;
    if(!animated())intro=1;
    var s=lerp(.84,1,easeOutBack(intro));
    var cx=(b[0]+b[2])/2,cy=(b[1]+b[3])/2,hw=(b[2]-b[0])/2*s,hh=(b[3]-b[1])/2*s;
    var r0=[cx-hw,cy-hh,cx+hw,cy+hh];
    rect=[lerp(r0[0],0,e),lerp(r0[1],0,e),lerp(r0[2],cssW,e),lerp(r0[3],cssH,e)];
    radius=lerp(28,0,e);
    open=e;
    dive=easeInOut(clamp((progress-.4)/.52,0,1));
    zoom=1+dive*.22;
    frameEl.style.setProperty('--wx',rect[0].toFixed(1)+'px');
    frameEl.style.setProperty('--wy',rect[1].toFixed(1)+'px');
    frameEl.style.setProperty('--ww',(rect[2]-rect[0]).toFixed(1)+'px');
    frameEl.style.setProperty('--wh',(rect[3]-rect[1]).toFixed(1)+'px');
    frameEl.style.setProperty('--wr',radius.toFixed(1)+'px');
  }
  function applyProgressVars(){
    hero.style.setProperty('--p',progress.toFixed(4));
    hero.style.setProperty('--fly',clamp(progress/.3,0,1).toFixed(4));
  }

  /* ---------------- ripples ---------------- */

  /* Client point -> window space (0..1 of the window rect) and stage space. */
  function toWindow(clientX,clientY){
    var r=sizeEl().getBoundingClientRect();
    var x=clientX-r.left,y=clientY-r.top;
    return {x:(x-rect[0])/(rect[2]-rect[0]),y:(y-rect[1])/(rect[3]-rect[1]),sx:x/r.width,sy:y/r.height};
  }
  function addRipple(x,y,strength){
    ripples.push([x,Math.max(WATERLINE+.004,y),time,strength]);
    if(ripples.length>RIPPLES)ripples.shift();
    wake();
  }
  var ripData=new Float32Array(RIPPLES*4);
  function packRipples(){
    ripData.fill(0);
    ripples=ripples.filter(function(r){return time-r[2]<5;});
    for(var i=0;i<ripples.length;i++){ripData[i*4]=ripples[i][0];ripData[i*4+1]=ripples[i][1];ripData[i*4+2]=ripples[i][2];ripData[i*4+3]=ripples[i][3];}
  }

  /* ---------------- draw ---------------- */

  var copyParts=['.hero-roles','.hero-desc','.hero-cta'].map(function(sel){return hero.querySelector(sel);}).filter(Boolean);
  var copyData=new Float32Array(4);
  function copyBox(){
    var h=sizeEl().getBoundingClientRect();
    var x0=1,y0=1,x1=0,y1=0;
    copyParts.forEach(function(el){
      var r=el.getBoundingClientRect();
      if(!r.width||!r.height)return;
      x0=Math.min(x0,(r.left-h.left)/h.width);y0=Math.min(y0,(r.top-h.top)/h.height);
      x1=Math.max(x1,(r.right-h.left)/h.width);y1=Math.max(y1,(r.bottom-h.top)/h.height);
    });
    if(x1<=x0){copyData[0]=copyData[1]=copyData[2]=copyData[3]=0;return copyData;}
    copyData[0]=x0;copyData[1]=y0;copyData[2]=x1;copyData[3]=y1;
    return copyData;
  }

  function draw(){
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.uniform2f(U.uTexSize,texSize[0],texSize[1]);
    gl.uniform2f(U.uRes,canvas.width,canvas.height);
    gl.uniform1f(U.uT,time);
    gl.uniform4f(U.uRect,rect[0]*dpr,rect[1]*dpr,rect[2]*dpr,rect[3]*dpr);
    gl.uniform1f(U.uRad,radius*dpr);
    gl.uniform1f(U.uDive,dive);
    gl.uniform1f(U.uOpen,open);
    gl.uniform1f(U.uZoom,zoom);
    gl.uniform2f(U.uPar,par[0],par[1]);
    gl.uniform1f(U.uW,WATERLINE);
    gl.uniform1f(U.uShift,SHIFT);
    gl.uniform1f(U.uBlock,block);
    gl.uniform3fv(U.uTint,tint);
    gl.uniform3fv(U.uDeep,DEEP);
    gl.uniform4fv(U.uCopy,copyBox());
    gl.uniform1f(U.uCopyAmt,clamp(1-progress*3,0,1));
    gl.uniform1f(U.uNight,night);
    if(night>0)gl.uniform4fv(U.uSign,signDigits());
    packRipples();
    gl.uniform4fv(U.uRip,ripData);
    gl.drawArrays(gl.TRIANGLES,0,3);
  }

  var lastTransform='';
  function followVideoTransform(){
    /* Full-bleed mode only: the entrance zoom and parallax move the video. */
    if(windowMode()){if(lastTransform){lastTransform='';canvas.style.transform='';}return;}
    var t=video.style.transform||'';
    if(t!==lastTransform){lastTransform=t;canvas.style.transform=t;}
  }

  function frame(now){
    frameId=0;
    if(lost||document.hidden||!visible)return;
    var dt=Math.min(.1,last?(now-last)/1000:0);
    last=now;
    var live=animated();
    followVideoTransform();
    progress=readProgress();
    var scrolled=progress!==lastProgress;
    var introRunning=introStart&&now-introStart<1000;
    if(!live&&!dirty&&!scrolled&&!introRunning)return;
    frameId=requestAnimationFrame(frame);
    tick++;
    var skip=tier()==='full'?2:3;
    if(live&&tick%skip&&!dirty&&!scrolled&&!introRunning)return;
    var step=live?dt*(scrolled||introRunning?1:skip):0;
    time+=step;
    var k=live?1-Math.exp(-step*3):1;
    par[0]+=(parTarget[0]-par[0])*k;par[1]+=(parTarget[1]-par[1])*k;
    for(var j=0;j<3;j++)tint[j]+=(tintTarget[j]-tint[j])*(live?1-Math.exp(-step*2.4):1);
    night+=(nightTarget-night)*(live?1-Math.exp(-step*2.4):1);
    if(Math.abs(nightTarget-night)<.004)night=nightTarget;
    if(live&&progress<.3&&time-lastDrop>4+Math.random()*4){
      lastDrop=time;
      addRipple(.25+Math.random()*.6,WATERLINE+.03+Math.random()*.15,.3+Math.random()*.2);
    }
    pullVideo();
    if(hasFrame){
      if(!introStart)introStart=now;
      if(scrolled){applyProgressVars();lastProgress=progress;hero.classList.toggle('is-diving',windowMode()&&progress>.25);}
      layout(now);
      draw();
      /* swap the video for the canvas only once a frame is on it */
      if(!shown){shown=true;hero.classList.add('has-scene');}
    }
    dirty=false;
  }
  function wake(){
    if(!frameId&&!lost&&visible){last=0;frameId=requestAnimationFrame(frame);}
  }

  /* ---------------- input ---------------- */

  window.addEventListener('scroll',function(){if(windowMode())wake();},{passive:true});
  window.addEventListener('pointermove',function(event){
    if(event.pointerType==='touch')return;
    var p=toWindow(event.clientX,event.clientY);
    if(windowMode()&&p.sx>=0&&p.sx<=1&&p.sy>=0&&p.sy<=1&&animated()){
      var mx=(p.sx-.5)*2,my=(p.sy-.5)*2;
      parTarget=[mx*.012,my*.008];
      frameEl.style.setProperty('--mx',mx.toFixed(3));frameEl.style.setProperty('--my',my.toFixed(3));
      wake();
    }
    if(!animated())return;
    if(p.x<0||p.x>1||p.y<WATERLINE||p.y>1||progress>.3)return;
    var dx=(p.x-lastSpawn.x)*16/9,dy=p.y-lastSpawn.y;
    if(dx*dx+dy*dy<.0016&&time-lastSpawn.t<.5)return;
    lastSpawn={x:p.x,y:p.y,t:time};
    addRipple(p.x,p.y,.55);
  },{passive:true});
  hero.addEventListener('pointerdown',function(event){
    if(!animated())return;
    if(event.target&&event.target.closest&&event.target.closest('a,button,.drop'))return;
    var p=toWindow(event.clientX,event.clientY);
    if(p.x<0||p.x>1||p.y<0||p.y>1)return;
    addRipple(p.x,Math.max(p.y,WATERLINE+.02),1);
  },{passive:true});

  /* ---------------- stickers ---------------- */

  function rnd(a,b){return a+Math.random()*(b-a);}
  function cssNumber(el,name,fallback){
    var v=parseFloat(getComputedStyle(el).getPropertyValue(name));
    return isNaN(v)?fallback:v;
  }
  /* Every bounce is new: its jump, tilt, squash and speed are drawn on each pop. */
  function pop(el){
    if(!el||!animated())return;
    el.classList.remove('is-pop');
    el.style.setProperty('--pj',rnd(-16,-5).toFixed(1)+'px');
    el.style.setProperty('--ps',rnd(1.1,1.26).toFixed(3));
    el.style.setProperty('--pr',((Math.random()<.5?-1:1)*rnd(2,8)).toFixed(1)+'deg');
    el.style.setProperty('--pq',rnd(.92,.98).toFixed(3));
    el.style.setProperty('--pt',rnd(.5,.82).toFixed(2)+'s');
    void el.offsetWidth;
    el.classList.add('is-pop');
  }
  /* Idle float: the stylesheet gives each sticker its own rhythm; each visit nudges
     the period, height and easing and bends the path into an arc, so no two
     stickers (and no two visits) bob in step. */
  var EASES=['ease-in-out','cubic-bezier(.45,0,.55,1)','cubic-bezier(.3,0,.2,1)','cubic-bezier(.6,0,.4,1)','cubic-bezier(.37,0,.63,1)'];
  Array.prototype.forEach.call(hero.querySelectorAll('.hw-sticker'),function(el){
    el.addEventListener('animationend',function(event){if(event.animationName==='hw-heart')el.classList.remove('is-pop');});
    /* Pressing a sticker bounces it; the chat bubble bounces when its next line lands. */
    if(!el.classList.contains('hw-chat'))el.addEventListener('pointerdown',function(){pop(el);},{passive:true});
    if(el.classList.contains('hw-cursor'))return; /* wanders on its own path */
    el.style.setProperty('--ft',(cssNumber(el,'--ft',5.5)*rnd(.78,1.3)).toFixed(2)+'s');
    el.style.setProperty('--fdy',(cssNumber(el,'--fdy',-9)*rnd(.7,1.35)).toFixed(1)+'px');
    el.style.setProperty('--fdx',(cssNumber(el,'--fdx',0)+rnd(-3,3)).toFixed(1)+'px');
    el.style.setProperty('--fcx',((Math.random()<.5?-1:1)*rnd(2,7)).toFixed(1)+'px');
    el.style.setProperty('--fe',EASES[Math.floor(Math.random()*EASES.length)]);
  });

  function pressedMode(){
    var pressed=hero.querySelector('.role-pill.is-on');
    return pressed?pressed.dataset.flowMode:'product';
  }
  var group=hero.querySelector('.hero-roles');
  if(group){
    var mode=pressedMode();
    if(TINTS[mode]){tint=TINTS[mode].slice();tintTarget=TINTS[mode];}
    new MutationObserver(function(){
      var next=pressedMode();
      if(next===mode||!TINTS[next])return;
      mode=next;tintTarget=TINTS[next];
      if(animated())addRipple(.5,WATERLINE+.06,1.1);
      pop(hero.querySelector('.hw-badge'));
      dirty=true;wake();
    }).observe(group,{attributes:true,subtree:true,attributeFilter:['class']});
  }

  /* Each headline line pops one of the window stickers: cursor, build chip, now shipping. */
  var heading=hero.querySelector('h1');
  if(heading){
    var lastLine=null;
    heading.addEventListener('pointerover',function(event){
      var line=event.target.closest&&event.target.closest('.line');
      if(!line||line===lastLine)return;
      lastLine=line;
      var lines=Array.prototype.slice.call(heading.querySelectorAll('.line'));
      pop(hero.querySelector('.hw-sticker[data-verb="'+lines.indexOf(line)+'"]'));
    });
    heading.addEventListener('pointerleave',function(){lastLine=null;});
  }
  var chat=hero.querySelector('.hw-chat'),sayHour=null;
  if(chat){
    var DAY_LINES=["Hi, I'm Toby. Welcome to my side of town.","I make small worlds you'll want to stay in.","Tap anywhere. My work rains down.","Ready? Dive in to see the work ↓"];
    var NIGHT_LINES=["You made the last train. Welcome back up.","It's quieter up here at night.","Tap anywhere. My work still rains down.","First train's at 05:00, if you dive again ↓"];
    var MESSAGES=DAY_LINES;
    var msgIndex=0,typing=0;
    var msgEl=chat.querySelector('.hw-msg');
    chat.querySelector('.hw-body').addEventListener('click',function(){
      if(typing)return;
      msgIndex=(msgIndex+1)%MESSAGES.length;
      if(!animated()){msgEl.textContent=MESSAGES[msgIndex];return;}
      chat.classList.add('is-typing');
      typing=window.setTimeout(function(){
        typing=0;
        msgEl.textContent=MESSAGES[msgIndex];
        chat.classList.remove('is-typing');
        pop(chat);
      },650);
    });
    sayHour=function(on){
      MESSAGES=on?NIGHT_LINES:DAY_LINES;msgIndex=0;
      window.clearTimeout(typing);typing=0;
      chat.classList.remove('is-typing');
      msgEl.textContent=MESSAGES[0];
    };
  }

  /* Day or night, set by the last train (station.js). */
  var stub=hero.querySelector('.hw-stub');
  function setNight(on){
    nightTarget=on?1:0;
    if(on)nightSince=performance.now();
    if(!visible||!animated())night=nightTarget;
    if(sayHour)sayHour(on);
    if(stub){
      stub.querySelector('b').textContent=on?'FIRST':'LAST';
      stub.querySelector('i').textContent=on?'05:00':'23:59';
    }
    dirty=true;wake();
  }

  /* ---------------- lifecycle ---------------- */

  if('IntersectionObserver' in window){
    new IntersectionObserver(function(entries){
      visible=entries[0]?entries[0].isIntersecting:true;
      if(visible)wake();
    },{threshold:0,rootMargin:'40px 0px'}).observe(hero);
  }
  var resizeTimer=0;
  window.addEventListener('resize',function(){
    window.clearTimeout(resizeTimer);
    resizeTimer=window.setTimeout(function(){resize();wake();},120);
  });
  document.addEventListener('visibilitychange',function(){if(!document.hidden)wake();});
  canvas.addEventListener('webglcontextlost',function(event){
    event.preventDefault();lost=true;
    hero.classList.remove('has-scene');root.classList.remove('has-hero-window');
  });
  if(siteMotion&&siteMotion.subscribe)siteMotion.subscribe(function(){resize();wake();});
  function onReduceChange(){
    root.classList.toggle('has-hero-window',!reduceQuery.matches);
    lastProgress=-1;resize();wake();
  }
  if(reduceQuery.addEventListener)reduceQuery.addEventListener('change',onReduceChange);

  resize();
  progress=readProgress();applyProgressVars();
  wake();
  window.siteHeroScene={
    isActive:function(){return hasFrame&&!lost;},
    setNight:setNight,
    ripple:function(x,y,s){addRipple(typeof x==='number'?x:.6,typeof y==='number'?y:WATERLINE+.06,s||1);},
    capture:function(){progress=readProgress();layout(performance.now());draw();return canvas.toDataURL('image/png');},
    debug:function(){return {hasFrame:hasFrame,lost:lost,visible:visible,running:!!frameId,windowMode:windowMode(),progress:+progress.toFixed(3),rect:rect.map(function(v){return Math.round(v);}),dive:+dive.toFixed(3),w:canvas.width,h:canvas.height,tex:texSize,video:videoReady(),ripples:ripples.length,tier:tier(),animated:animated(),time:+time.toFixed(2)};}
  };
})();
