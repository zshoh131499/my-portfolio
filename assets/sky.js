/* Site sky: one fixed WebGL layer behind every section below the hero. It
   is drawn as pixel art to continue the hero's pixel-art city: a small canvas
   scaled up with hard edges, colours posterised through an ordered dither.
   It draws slow, domain-warped colour clouds crossed by flowing contour lines,
   takes its palette from whichever section is in view and bends toward the
   pointer. Sections turn translucent (html.has-sky) so the layer reads as one
   continuous backdrop. Lite renders smaller and slower, Static and Pause
   Motion hold a single still frame, and without WebGL the page keeps its
   original gradients. */
(function(){
  'use strict';

  var root=document.documentElement;
  if(!window.requestAnimationFrame||!document.body)return;
  var siteMotion=window.siteMotion||null;
  var reduceQuery=window.matchMedia('(prefers-reduced-motion: reduce)');

  var canvas=document.createElement('canvas');
  canvas.className='site-sky';
  canvas.setAttribute('aria-hidden','true');
  var gl=null;
  try{gl=canvas.getContext('webgl',{alpha:false,antialias:false,depth:false,stencil:false,powerPreference:'low-power'});}catch(error){gl=null;}
  if(!gl)return;

  var VERT='attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}';
  var FRAG=[
    'precision highp float;',
    'uniform vec2 uRes;uniform float uT;uniform float uS;uniform vec2 uP;uniform float uPk;',
    'uniform vec3 uA;uniform vec3 uB;uniform vec3 uC;',
    'float hash(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}',
    'float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);',
    ' return mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x),mix(hash(i+vec2(0.,1.)),hash(i+vec2(1.,1.)),f.x),f.y);}',
    'float b2(vec2 a){a=floor(a);return fract(a.x/2.+a.y*a.y*.75);}',
    'float b4(vec2 a){return b2(.5*a)*.25+b2(a);}',
    'float fbm(vec2 p){float v=0.,a=.5;for(int i=0;i<4;i++){v+=a*noise(p);p=p*2.03+vec2(17.1,9.2);a*=.5;}return v;}',
    'void main(){',
    ' vec2 uv=gl_FragCoord.xy/uRes;',
    ' vec2 p=(gl_FragCoord.xy-.5*uRes)/uRes.y;',
    ' vec2 m=p-uP;float near=exp(-dot(m,m)*5.)*uPk;',
    ' p.y-=uS*.42;',
    ' p+=m*near*-.22;',
    ' vec2 q=vec2(fbm(p*1.1+vec2(0.,uT*.045)),fbm(p*1.1+vec2(5.2,-uT*.038)));',
    ' float n=fbm(p*1.35+q*1.7+vec2(uT*.02,0.));',
    ' float c1=smoothstep(.30,.80,fbm(p*.75+q+vec2(3.1,uT*.03)));',
    ' float c2=smoothstep(.36,.84,fbm(p*.9-q*.8+vec2(-7.4,-uT*.025)));',
    ' vec3 col=vec3(.022,.042,.135);',
    ' col=mix(col,uA*.34,c1*.62);',
    ' col=mix(col,uB*.32,c2*.52);',
    ' float f=fract(n*9.);float line=smoothstep(.07,0.,abs(f-.5)-.012);',
    ' float major=smoothstep(.06,0.,abs(fract(n*3.)-.5)-.014);',
    ' float lit=.11+c1*.12+near*.38;',
    ' col+=uC*line*lit*.55;',
    ' col+=mix(uA,uC,.5)*major*lit*.4;',
    ' col+=uC*near*.07;',
    ' float star=step(.9965,hash(floor(gl_FragCoord.xy)));',
    ' col+=vec3(.75,.9,1.)*star*.34*step(.35,noise(gl_FragCoord.xy*.3+uT*.35));',
    ' float vig=smoothstep(1.25,.25,length((uv-.5)*vec2(1.15,1.)));',
    ' col*=.62+.38*vig;',
    ' col=floor(col*22.+b4(gl_FragCoord.xy))/22.;',
    ' gl_FragColor=vec4(col,1.);',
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
  ['uRes','uT','uS','uP','uPk','uA','uB','uC'].forEach(function(name){U[name]=gl.getUniformLocation(program,name);});

  var PINK=[1,.5,.72],POOL=[0,.83,1],MINT=[.37,.92,.83],PURPLE=[.75,.52,.99],CORAL=[1,.42,.5],CREAM=[1,.96,.92];
  /* cloud A, cloud B, contour-line colour */
  var PALETTES={
    projects:[PINK,PURPLE,POOL],
    about:[PURPLE,POOL,CREAM],
    expertise:[MINT,CORAL,MINT],
    process:[POOL,PURPLE,POOL],
    experience:[POOL,MINT,PURPLE],
    contact:[CORAL,PURPLE,CORAL]
  };
  var zones=Object.keys(PALETTES).map(function(id){return {el:document.getElementById(id),pal:PALETTES[id]};}).filter(function(zone){return zone.el;});
  if(!zones.length)return;
  var hero=document.getElementById('hero');

  document.body.insertBefore(canvas,document.body.firstChild);
  root.classList.add('has-sky');

  var colors=[PURPLE.slice(),POOL.slice(),CREAM.slice()];
  var target=zones[0].pal;
  var time=Math.random()*40;
  var scroll=0,scrollTarget=0;
  var px=0,py=0,tx=0,ty=0,pk=0,pkTarget=0;
  var last=0,tick=0,frameId=0,dirty=true,lost=false;

  function tier(){
    if(reduceQuery.matches)return 'static';
    return siteMotion&&siteMotion.getProfile?siteMotion.getProfile().tier:'full';
  }
  function animated(){
    if(tier()==='static')return false;
    return !(siteMotion&&siteMotion.isPaused&&siteMotion.isPaused());
  }
  function covered(){
    /* The hero fades out over its lower half, so the sky shows through it. */
    return hero&&hero.getBoundingClientRect().bottom>=window.innerHeight*1.6;
  }

  function resize(){
    /* One canvas pixel covers a block of CSS pixels, close to the hero art's grain. */
    var block=window.innerWidth<700?3:(tier()==='full'?4:5);
    var w=Math.max(2,Math.ceil(window.innerWidth/block));
    var h=Math.max(2,Math.ceil(window.innerHeight/block));
    if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h;gl.viewport(0,0,w,h);}
    dirty=true;
  }

  function pickZone(){
    var mid=window.innerHeight*.5,best=null,bestDist=Infinity;
    zones.forEach(function(zone){
      var rect=zone.el.getBoundingClientRect();
      if(!rect.height)return;
      var dist=rect.top>mid?rect.top-mid:(rect.bottom<mid?mid-rect.bottom:0);
      /* nested zones (expertise inside about) win ties by coming later */
      if(dist<=bestDist){bestDist=dist;best=zone;}
    });
    if(best)target=best.pal;
  }

  function draw(){
    gl.uniform2f(U.uRes,canvas.width,canvas.height);
    gl.uniform1f(U.uT,time);
    gl.uniform1f(U.uS,scroll);
    gl.uniform2f(U.uP,px,py);
    gl.uniform1f(U.uPk,pk);
    gl.uniform3fv(U.uA,colors[0]);gl.uniform3fv(U.uB,colors[1]);gl.uniform3fv(U.uC,colors[2]);
    gl.drawArrays(gl.TRIANGLES,0,3);
  }

  function frame(now){
    frameId=0;
    if(lost||document.hidden)return;
    var dt=Math.min(.25,last?(now-last)/1000:0);
    last=now;
    var live=animated();
    if(!live&&!dirty)return;
    frameId=requestAnimationFrame(frame);
    if(covered()&&!dirty)return;
    tick++;
    var skip=tier()==='full'?3:4;
    if(live&&tick%skip&&!dirty)return;
    var step=live?dt*skip:0;
    if(document.body.classList.contains('lightbox-open')&&!dirty)return;
    time+=step;
    var ease=live?1-Math.exp(-step*3.2):1;
    scroll+=(scrollTarget-scroll)*(live?1-Math.exp(-step*9):1);
    px+=(tx-px)*ease;py+=(ty-py)*ease;pk+=(pkTarget-pk)*ease;
    for(var i=0;i<3;i++)for(var j=0;j<3;j++)colors[i][j]+=(target[i][j]-colors[i][j])*(live?1-Math.exp(-step*1.6):1);
    draw();
    dirty=false;
  }
  function wake(){
    if(!frameId&&!lost){last=0;frameId=requestAnimationFrame(frame);}
  }

  function onScroll(){
    scrollTarget=window.scrollY/Math.max(1,window.innerHeight);
    pickZone();
    if(!animated())dirty=true;
    wake();
  }
  window.addEventListener('scroll',onScroll,{passive:true});
  window.addEventListener('resize',function(){resize();wake();});
  window.addEventListener('pointermove',function(event){
    if(event.pointerType==='touch')return;
    tx=(event.clientX-.5*window.innerWidth)/window.innerHeight;
    ty=(.5*window.innerHeight-event.clientY)/window.innerHeight;
    pkTarget=1;
  },{passive:true});
  document.addEventListener('pointerleave',function(){pkTarget=0;});
  document.addEventListener('visibilitychange',function(){if(!document.hidden)wake();});
  canvas.addEventListener('webglcontextlost',function(event){event.preventDefault();lost=true;root.classList.remove('has-sky');});
  if(siteMotion&&siteMotion.subscribe)siteMotion.subscribe(function(){resize();wake();});
  if(reduceQuery.addEventListener)reduceQuery.addEventListener('change',function(){resize();wake();});

  resize();
  onScroll();
  scroll=scrollTarget;
  for(var i=0;i<3;i++)colors[i]=target[i].slice();
  wake();
  window.siteSky={isActive:function(){return !lost;}};
})();
