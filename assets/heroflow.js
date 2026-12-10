/* Hero flowing light: the hero's interactive layer, in the same language as
   the site sky below it (sky.js). Domain-warped contour lines are drawn as
   light on a transparent pixel canvas (one canvas pixel per block of CSS
   pixels, posterised through an ordered dither) and screened over the pixel
   city. Brighter patches drift along the lines so light seems to stream
   through them; the pointer bends and lights the lines near it, and choosing
   a discipline sends a ring of light out from the pill in its colours.
   Replaces the soft fluid ink. Lite renders smaller and slower, Static and
   reduced motion hold one still frame, Pause Motion freezes it, and the loop
   stops whenever the hero is off screen. */
(function(){
  'use strict';

  var hero=document.getElementById('hero');
  var canvas=document.getElementById('heroFlow');
  if(!hero||!canvas||!window.requestAnimationFrame)return;
  var gl=null;
  try{gl=canvas.getContext('webgl',{alpha:true,premultipliedAlpha:true,antialias:false,depth:false,stencil:false,powerPreference:'low-power'});}catch(error){gl=null;}
  if(!gl)return;

  var siteMotion=window.siteMotion||null;
  var reduceQuery=window.matchMedia('(prefers-reduced-motion: reduce)');

  var VERT='attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}';
  var FRAG=[
    'precision highp float;',
    'uniform vec2 uRes;uniform float uT;uniform vec2 uP;uniform float uPk;',
    'uniform vec3 uA;uniform vec3 uB;uniform vec3 uW;uniform vec3 uWc;',
    'float hash(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}',
    'float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);',
    ' return mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x),mix(hash(i+vec2(0.,1.)),hash(i+vec2(1.,1.)),f.x),f.y);}',
    'float b2(vec2 a){a=floor(a);return fract(a.x/2.+a.y*a.y*.75);}',
    'float b4(vec2 a){return b2(.5*a)*.25+b2(a);}',
    'float fbm(vec2 p){float v=0.,a=.5;for(int i=0;i<4;i++){v+=a*noise(p);p=p*2.03+vec2(17.1,9.2);a*=.5;}return v;}',
    'void main(){',
    ' vec2 uv=gl_FragCoord.xy/uRes;',
    ' vec2 p=(gl_FragCoord.xy-.5*uRes)/uRes.y;',
    ' vec2 m=p-uP;float near=exp(-dot(m,m)*6.)*uPk;',
    ' p+=m*near*-.26;',
    ' vec2 q=vec2(fbm(p*1.05+vec2(0.,uT*.05)),fbm(p*1.05+vec2(5.2,-uT*.042)));',
    ' float n=fbm(p*1.3+q*1.8+vec2(uT*.024,0.));',
    ' float line=smoothstep(.05,0.,abs(fract(n*10.)-.5)-.008);',
    ' float major=smoothstep(.05,0.,abs(fract(n*3.3)-.5)-.011);',
    /* light streaming along the lines: drifting bright patches */
    ' float stream=smoothstep(.42,.9,fbm(p*2.2+q*2.4+vec2(-uT*.16,uT*.05)));',
    ' float glow=.2+stream*.9+near*.7;',
    /* a ring of light from a discipline change */
    ' vec2 w=p-uW.xy;float ring=exp(-pow((length(w)-uW.z)*7.,2.))*smoothstep(1.25,.1,uW.z);',
    ' float tint=smoothstep(.25,.75,fbm(p*.8+q+vec2(3.1,uT*.03)));',
    ' vec3 c=mix(uA,uB,tint);',
    ' vec3 col=c*line*glow*.55+mix(c,vec3(1.,.96,.92),.3)*major*glow*.5;',
    ' col+=uWc*(line*.9+major*.8)*ring;',
        /* keep the sky busy and the city quiet */
    ' col*=mix(.45,1.,smoothstep(.12,.55,uv.y));',
    ' col=floor(col*20.+b4(gl_FragCoord.xy))/20.;',
    ' float a=clamp(max(col.r,max(col.g,col.b)),0.,1.);',
    ' gl_FragColor=vec4(col,a);',
    '}'
  ].join('\n');

  function compile(type,source){
    var shader=gl.createShader(type);
    gl.shaderSource(shader,source);gl.compileShader(shader);
    if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS))return null;
    return shader;
  }
  var vs=compile(gl.VERTEX_SHADER,VERT),fs=compile(gl.FRAGMENT_SHADER,FRAG);
  if(!vs||!fs)return;
  var program=gl.createProgram();
  gl.attachShader(program,vs);gl.attachShader(program,fs);gl.linkProgram(program);
  if(!gl.getProgramParameter(program,gl.LINK_STATUS))return;
  gl.useProgram(program);
  var buffer=gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER,buffer);
  gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);
  var loc=gl.getAttribLocation(program,'p');
  gl.enableVertexAttribArray(loc);gl.vertexAttribPointer(loc,2,gl.FLOAT,false,0,0);
  var U={};
  ['uRes','uT','uP','uPk','uA','uB','uW','uWc'].forEach(function(name){U[name]=gl.getUniformLocation(program,name);});
  gl.clearColor(0,0,0,0);

  var POOL=[0,.83,1],MINT=[.37,.92,.83],PURPLE=[.75,.52,.99],CORAL=[1,.42,.5],PINK=[1,.5,.72],CREAM=[1,.96,.92];
  var PALETTES={product:[MINT,POOL],ux:[POOL,CREAM],game:[PURPLE,PINK],vfx:[CORAL,PURPLE]};

  var mode='product', preview=null;
  var colors=[MINT.slice(),POOL.slice()];
  var wave={x:0,y:0,r:9,c:MINT.slice()};
  var time=Math.random()*40;
  var px=0,py=0,tx=0,ty=0,pk=0,pkTarget=0;
  var last=0,tick=0,frameId=0,dirty=true,lost=false,visible=true;

  function tier(){
    if(reduceQuery.matches)return 'static';
    try{return siteMotion&&siteMotion.getProfile?siteMotion.getProfile().tier:'full';}catch(e){return 'full';}
  }
  function animated(){
    if(tier()==='static')return false;
    try{return siteMotion&&siteMotion.isAllowed?siteMotion.isAllowed():true;}catch(e){return true;}
  }

  function resize(){
    var rect=hero.getBoundingClientRect();
    var block=rect.width<700?3:(tier()==='full'?4:5);
    var w=Math.max(2,Math.ceil(rect.width/block)),h=Math.max(2,Math.ceil(rect.height/block));
    if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h;gl.viewport(0,0,w,h);}
    dirty=true;
  }
  function toShader(clientX,clientY){
    var rect=hero.getBoundingClientRect();
    return {x:(clientX-rect.left-.5*rect.width)/rect.height,y:(.5*rect.height-(clientY-rect.top))/rect.height};
  }

  function draw(){
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.uniform2f(U.uRes,canvas.width,canvas.height);
    gl.uniform1f(U.uT,time);
    gl.uniform2f(U.uP,px,py);
    gl.uniform1f(U.uPk,pk);
    gl.uniform3fv(U.uA,colors[0]);gl.uniform3fv(U.uB,colors[1]);
    gl.uniform3f(U.uW,wave.x,wave.y,wave.r);gl.uniform3fv(U.uWc,wave.c);
    gl.drawArrays(gl.TRIANGLES,0,3);
  }

  function frame(now){
    frameId=0;
    if(lost||document.hidden||!visible)return;
    var dt=Math.min(.25,last?(now-last)/1000:0);
    last=now;
    var live=animated();
    if(!live&&!dirty)return;
    frameId=requestAnimationFrame(frame);
    tick++;
    var skip=tier()==='full'?2:3;
    if(live&&tick%skip&&!dirty)return;
    var step=live?dt*skip:0;
    time+=step;
    var ease=live?1-Math.exp(-step*3.4):1;
    px+=(tx-px)*ease;py+=(ty-py)*ease;pk+=(pkTarget-pk)*ease;
    if(wave.r<9)wave.r+=step*.9;
    var target=PALETTES[preview||mode];
    for(var i=0;i<2;i++)for(var j=0;j<3;j++)colors[i][j]+=(target[i][j]-colors[i][j])*(live?1-Math.exp(-step*2.2):1);
    draw();
    dirty=false;
  }
  function wake(){
    if(!frameId&&!lost&&visible){last=0;frameId=requestAnimationFrame(frame);}
  }

  /* ---------------- input ---------------- */

  window.addEventListener('pointermove',function(event){
    if(event.pointerType==='touch')return;
    var rect=hero.getBoundingClientRect();
    var inside=event.clientY>=rect.top&&event.clientY<=rect.bottom;
    var p=toShader(event.clientX,event.clientY);
    tx=p.x;ty=p.y;pkTarget=inside?1:0;
  },{passive:true});
  document.addEventListener('pointerleave',function(){pkTarget=0;});

  function sendWave(el){
    if(!animated())return;
    var r=el.getBoundingClientRect();
    var p=toShader(r.left+r.width*.5,r.top+r.height*.5);
    wave.x=p.x;wave.y=p.y;wave.r=0;
    wave.c=PALETTES[mode][0].slice();
    wake();
  }
  function pressedMode(){
    var pressed=hero.querySelector('.role-pill[aria-pressed="true"]');
    return pressed?pressed.dataset.flowMode:'product';
  }
  var group=hero.querySelector('.hero-roles');
  if(group){
    mode=PALETTES[pressedMode()]?pressedMode():'product';
    colors=[PALETTES[mode][0].slice(),PALETTES[mode][1].slice()];
    new MutationObserver(function(){
      var next=pressedMode();
      if(next===mode||!PALETTES[next])return;
      mode=next;
      var pill=group.querySelector('.role-pill[aria-pressed="true"]');
      if(pill)sendWave(pill);
      if(!animated()){dirty=true;wake();}
    }).observe(group,{attributes:true,subtree:true,attributeFilter:['aria-pressed']});
    Array.prototype.forEach.call(group.querySelectorAll('.role-pill'),function(pill){
      pill.addEventListener('pointerenter',function(){if(PALETTES[pill.dataset.flowMode])preview=pill.dataset.flowMode;});
      pill.addEventListener('pointerleave',function(){preview=null;});
    });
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
  canvas.addEventListener('webglcontextlost',function(event){event.preventDefault();lost=true;hero.classList.remove('has-flow');});
  if(siteMotion&&siteMotion.subscribe)siteMotion.subscribe(function(){resize();wake();});
  if(reduceQuery.addEventListener)reduceQuery.addEventListener('change',function(){resize();wake();});

  resize();
  hero.classList.add('has-flow');
  wake();
  window.siteHeroFlow={
    isActive:function(){return !lost;},
    isRunning:function(){return !!frameId;},
    debug:function(){return {lost:lost,visible:visible,running:!!frameId,w:canvas.width,h:canvas.height,mode:mode,tier:tier(),animated:animated(),time:+time.toFixed(2)};}
  };
})();
