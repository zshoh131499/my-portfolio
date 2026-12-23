/* The deep: one fixed pixel-art ocean behind every section below the hero, so
   "Dive in" keeps going for the whole page. Scroll is depth: sunset light and
   rays in Selected Work, jellyfish in About, a dark midnight zone where only
   moving things glow, a whale behind Signal Lab, then a sunken twin of the
   hero's city on the sea floor behind Contact.

   How it is drawn: creatures, buildings and kelp are painted as hard-edged
   sprites on a small 2D canvas, one canvas pixel per block of CSS pixels. A
   WebGL pass lights that canvas: water by depth, light shafts, glowing
   plankton, sonar rings, and an ordered dither over all of it.

   What it answers to: the contour lines that run through all of it bend round the
   pointer, light up beside it and take the colour of the open Expertise row. A
   few fish keep to the edges, shy away from the pointer, swim around the copy
   and are carried along when the work stage changes project. In the dark,
   whatever moves leaves a glowing trail. A click on empty water sends a sonar
   ping. Near the floor the pointer switches on the city's windows, and they stay
   on. The station and the last train (station.js) dock on this layer.

   The layer keeps the page's backdrop hooks (canvas.site-sky, html.has-sky).
   Lite runs smaller and slower, Static and Pause Motion hold a still frame,
   and without WebGL the page keeps its original gradients. */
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

  var zoneEls=['projects','about','expertise','process','experience','contact'].map(function(id){return document.getElementById(id);});
  if(zoneEls.some(function(el){return !el;}))return;

  /* ------------------------------------------------------------------ */
  /* Light pass                                                           */
  /* ------------------------------------------------------------------ */

  var PINGS=6;
  var PING_SPEED=.62;   /* ring speed, viewport heights per second */
  var PING_LIFE=3.4;

  var VERT='attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}';
  var FRAG=[
    'precision highp float;',
    'uniform vec2 uRes;uniform float uT;uniform float uS;uniform float uSurf;uniform float uAir;uniform float uNight;uniform float uRush;uniform vec2 uGust;',
    'uniform vec3 uTop;uniform vec3 uBot;uniform vec3 uRay;uniform vec3 uGlow;uniform vec3 uLine;',
    'uniform float uBio;uniform float uAmb;',
    'uniform vec2 uP;uniform float uPk;uniform vec4 uPing['+PINGS+'];',
    'uniform sampler2D uScene;uniform sampler2D uField;',
    'float hash(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}',
    'float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);',
    ' return mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x),mix(hash(i+vec2(0.,1.)),hash(i+vec2(1.,1.)),f.x),f.y);}',
    'float fbm(vec2 p){float v=0.,a=.5;for(int i=0;i<4;i++){v+=a*noise(p);p=p*2.03+vec2(17.1,9.2);a*=.5;}return v;}',
    'float b2(vec2 a){a=floor(a);return fract(a.x/2.+a.y*a.y*.75);}',
    'float b4(vec2 a){return b2(.5*a)*.25+b2(a);}',
    /* The site's contour lines: slow currents drawn like the heights on a map. They drift, bend
       round the pointer and light up beside it. */
    'vec3 contours(vec2 p,float near){',
    ' vec2 q=vec2(fbm(p*1.1+vec2(0.,uT*.045)),fbm(p*1.1+vec2(5.2,-uT*.038)));',
    ' float n=fbm(p*1.35+q*1.7+vec2(uT*.02,0.));',
    ' float lit=.11+smoothstep(.30,.80,fbm(p*.75+q+vec2(3.1,uT*.03)))*.12+near*.38;',
    ' float line=smoothstep(.07,0.,abs(fract(n*9.)-.5)-.012);',
    ' float major=smoothstep(.06,0.,abs(fract(n*3.)-.5)-.014);',
    ' return (uLine*line*.55+mix(uGlow,uLine,.5)*major*.4)*lit+uLine*near*.05;',
    '}',
    'float lumAt(vec2 uv){vec4 s=texture2D(uScene,uv);return step(.5,s.a)*(.22+max(s.r,max(s.g,s.b)));}',
    'void main(){',
    ' vec2 g=floor(gl_FragCoord.xy);',
    ' vec2 uv=(g+.5)/uRes;',
    ' vec2 tuv=vec2(uv.x,1.-uv.y);',
    ' vec2 d=vec2(g.x,uRes.y-1.-g.y);',              /* block position, y down */
    ' vec2 p=(g-.5*uRes)/uRes.y;',
    ' vec4 f=texture2D(uField,tuv);',                /* r: light left by movement, a: copy on top */
    ' float e=f.r,quiet=1.-f.a;',
    ' vec2 away=p-vec2(uP.x-.5*uRes.x,.5*uRes.y-uP.y)/uRes.y;',
    ' float bend=exp(-dot(away,away)*5.)*min(uPk,1.);',
    ' vec3 lines=contours(vec2(p.x,p.y-uS*.42)-away*bend*.22,bend)*mix(.32,1.,quiet);',
    ' vec3 col;',
    /* above the surface: the hero art's dusk sky, flat cloud banks and stars */
    ' if(uAir>.5){',
    '  vec2 c=vec2(p.x*1.15+uT*.006,p.y*4.6);',
    '  float bank=fbm(c+vec2(3.,fbm(c*.7)*1.6));',
    '  col=mix(vec3(.150,.062,.190),vec3(.032,.034,.128),smoothstep(-.52,.42,p.y+(bank-.5)*.22));',
    '  col=mix(col,vec3(.026,.060,.150),uNight*.75);',
    '  col+=mix(vec3(.105,.050,.150),vec3(.035,.060,.140),uNight)*smoothstep(.52,.60,bank)*.62;',
    '  col+=mix(vec3(.080,.034,.080),vec3(.020,.040,.090),uNight)*smoothstep(.62,.68,bank)*.6;',
    '  float st=step(.9979,hash(g))*mix(.25,1.,quiet);',
    '  col+=vec3(.85,.9,1.)*st*(.34+.5*step(.55,noise(g*.31+uT*.4)))*(1.-smoothstep(.55,.62,bank))*mix(.75,1.25,uNight);',
    '  col+=lines*(1.15+1.7*max(col.r,max(col.g,col.b)));',
    ' }else{',
    '  vec2 q=vec2(p.x,p.y-uS*.34);',
    '  float n=fbm(q*1.25+vec2(uT*.018,uT*.012));',
    '  col=mix(uBot,uTop,smoothstep(-.05,1.02,uv.y+(n-.5)*.42));',
    /* light shafts fan out from a sun above the frame, in a few flat steps */
    '  float a=(p.x+.34)/(1.62-p.y);',
    '  float r1=noise(vec2(a*8.5+uT*.045,2.3)),r2=noise(vec2(a*21.-uT*.07,7.9));',
    '  float shaft=smoothstep(.42,.95,r1)*(.5+.5*r2)+smoothstep(.72,1.,r2)*.35;',
    '  shaft*=smoothstep(-.62,.62,p.y+(n-.5)*.3);',
    '  shaft=floor(shaft*6.+b4(g)*.95)/6.;',
    '  col+=uRay*shaft*.8*mix(.4,1.,quiet);',
    /* the last of the light right under the surface */
    '  col+=uRay*.55*exp(-uSurf*1.5)*smoothstep(.05,.62,p.y)*(.4+.6*exp(-7.*(p.x+.10)*(p.x+.10)));',
    '  col+=lines*(1.15+1.7*max(col.r,max(col.g,col.b)));',
    /* drifting specks; fast scrolling stretches them into streaks */
    '  float side=step(abs(uRush),abs(uGust.y)),run=1.+floor(abs(uRush)*26.)*(1.-side),blow=1.+floor(abs(uGust.y)*22.)*side;',
    '  vec2 sp=vec2(floor((g.x+floor(uGust.x))/blow),floor((g.y+floor(uS*uRes.y*.42))/run));',
    '  float h=hash(sp+.5);',
    '  float hurry=min(1.,max(abs(uRush)*2.,abs(uGust.y)));',
    '  float speck=step(.9964-.004*hurry,h);',
    '  col+=mix(vec3(.62,.80,1.),uGlow,.35)*speck*(.15+.22*step(.4,noise(sp*.3+uT*.3))+hurry*.3)*mix(.08,1.,quiet);',
    /* plankton: every disturbance in the dark lights up */
    '  float h2=hash(sp+vec2(17.3,4.1));',
    '  float spark=step(1.-e*.36,h2)*(.55+.45*sin(uT*6.+h2*60.));',
    '  col+=uGlow*(e*e*.15+spark*e*.95)*uBio*mix(.35,1.,quiet);',
    ' }',
    ' float dp=length(d-uP)/uRes.y;',
    ' float near=exp(-dp*dp*34.)*uPk*(1.-uAir);',
    ' col+=uGlow*near*(.035+.055*uBio);',
    /* sprites: dark parts take the light of the water, bright parts shine on their own */
    ' vec4 s=texture2D(uScene,tuv);',
    ' float on=step(.5,s.a);',
    ' float lum=max(s.r,max(s.g,s.b));',
    ' vec3 body=s.rgb*(uAmb+near*1.5+e*uBio*.8);',
    ' body=mix(body,s.rgb,smoothstep(.55,.9,lum));',
    ' body=mix(body,col,f.a*.84);',
    ' col=mix(col,body,on);',
    /* sonar: a ring runs out and the outlines it has passed keep ringing for a moment */
    ' vec2 o=1./uRes;',
    ' float edge=abs(lumAt(tuv+vec2(o.x,0.))-lumAt(tuv-vec2(o.x,0.)))+abs(lumAt(tuv+vec2(0.,o.y))-lumAt(tuv-vec2(0.,o.y)));',
    ' edge=smoothstep(.05,.3,edge);',
    ' for(int i=0;i<'+PINGS+';i++){',
    '  vec4 k=uPing[i];float age=uT-k.z;',
    '  if(k.w<=0.||age<0.||age>'+PING_LIFE.toFixed(1)+')continue;',
    '  float r=age*'+PING_SPEED.toFixed(2)+'*uRes.y,dd=length(d-k.xy);',
    '  float ring=smoothstep(1.5,.2,abs(dd-r))*exp(-age*1.25)+smoothstep(1.2,.2,abs(dd-r+5.))*exp(-age*2.2)*.5;',
    '  float wake=step(dd,r)*exp(-(r-dd)/(uRes.y*.20))*exp(-age*.75);',
    '  col+=uGlow*(ring*.7*mix(.25,1.,quiet)+edge*wake*.95*mix(.3,1.,quiet)+wake*.045)*k.w;',
    ' }',
    ' float vig=smoothstep(1.3,.3,length((uv-.5)*vec2(1.15,1.)));',
    ' col*=.7+.3*vig;',
    /* flat steps of light with a dithered seam between them, finer in the dark */
    ' float L=max(col.r,max(col.g,col.b))+.0001,lv=pow(L,.7)*30.,part=clamp((fract(lv)-.5)*1.55+.5,0.,1.);',
    ' float q2=floor(lv)+step(mix(b4(g)+.03,.5,on),part);',
    ' gl_FragColor=vec4(col*pow(q2/30.,1.4286)/L,1.);',
    '}'
  ].join('\n');

  function compile(type,source){
    var shader=gl.createShader(type);
    gl.shaderSource(shader,source);gl.compileShader(shader);
    if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS)){window.__oceanError=gl.getShaderInfoLog(shader);return null;}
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
  ['uRes','uT','uS','uSurf','uAir','uNight','uRush','uGust','uTop','uBot','uRay','uGlow','uLine','uBio','uAmb','uP','uPk','uPing','uScene','uField'].forEach(function(name){U[name]=gl.getUniformLocation(program,name);});

  function makeTexture(unit,filter){
    var texture=gl.createTexture();
    gl.activeTexture(gl.TEXTURE0+unit);
    gl.bindTexture(gl.TEXTURE_2D,texture);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,filter);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,filter);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
    return texture;
  }
  makeTexture(0,gl.NEAREST);makeTexture(1,gl.LINEAR);
  gl.pixelStorei(gl.UNPACK_ALIGNMENT,1);
  gl.uniform1i(U.uScene,0);gl.uniform1i(U.uField,1);

  /* ------------------------------------------------------------------ */
  /* Depth: one key per section top, plus the end of the page             */
  /* ------------------------------------------------------------------ */

  var KEYS=[
    /* Selected Work: sunset through the surface */
    {top:[.215,.130,.360],bot:[.035,.066,.235],ray:[.40,.235,.36],glow:[1,.74,.80],line:[0,.83,1],bio:.10,amb:.62},
    /* About: twilight */
    {top:[.062,.110,.330],bot:[.020,.042,.165],ray:[.11,.20,.36],glow:[.62,.80,1],line:[1,.96,.92],bio:.42,amb:.62},
    /* Expertise: midnight */
    {top:[.028,.056,.200],bot:[.012,.022,.095],ray:[.035,.08,.18],glow:[.37,.92,.83],line:[.37,.92,.83],bio:.92,amb:.56},
    /* Signal Lab: the darkest water */
    {top:[.017,.034,.135],bot:[.010,.016,.075],ray:[.012,.03,.08],glow:[.15,.84,1],line:[0,.83,1],bio:1,amb:.60},
    /* Experience: the city's haze comes up from below */
    {top:[.014,.028,.118],bot:[.030,.026,.118],ray:[.006,.012,.04],glow:[.50,.78,1],line:[.75,.52,.99],bio:1,amb:.74},
    /* Contact */
    {top:[.018,.026,.112],bot:[.082,.036,.158],ray:[.0,.0,.0],glow:[.86,.68,1],line:[1,.42,.5],bio:1,amb:.92},
    {top:[.022,.024,.110],bot:[.150,.055,.180],ray:[.0,.0,.0],glow:[1,.72,.72],line:[1,.42,.5],bio:1,amb:1}
  ];
  var look={top:[0,0,0],bot:[0,0,0],ray:[0,0,0],glow:[0,0,0],line:[0,0,0],bio:0,amb:1};

  function clamp(v,a,b){return v<a?a:v>b?b:v;}
  function lerp(a,b,k){return a+(b-a)*k;}
  function smooth(k){k=clamp(k,0,1);return k*k*(3-2*k);}
  function rnd(i,salt){var v=Math.sin(i*127.1+salt*311.7)*43758.5453;return v-Math.floor(v);}
  function rand(a,b){return a+Math.random()*(b-a);}

  var hero=document.getElementById('hero');
  var W=2,H=2,block=4,vh=1;
  var marks=[],docH=1,heroEnd=1,diveEnd=0,scrollMax=1,street=66;
  var z=0;            /* 0 at Selected Work, 5 at Contact, 6 at the end of the page */
  var stale=true;     /* section positions need measuring again */

  function measure(){
    var y=window.scrollY;
    marks=zoneEls.map(function(el){return el.getBoundingClientRect().top+y;});
    docH=root.scrollHeight;
    scrollMax=Math.max(1,docH-vh);
    heroEnd=hero?hero.getBoundingClientRect().bottom+y:0;
    var stop=root.classList.contains('has-station')?document.getElementById('station'):null;
    /* the city's street runs behind the station's deck, or just above the footer without one */
    street=stop?docH-(stop.getBoundingClientRect().bottom+y)+20*block:66;
    diveEnd=root.classList.contains('has-hero-window')?(heroEnd-vh)*.66:heroEnd-vh;
    stale=false;
  }
  function depthAt(y){
    var m=y+vh*.55;
    if(m<=marks[0])return 0;
    for(var i=0;i<marks.length;i++){
      var next=i<marks.length-1?marks[i+1]:docH;
      if(m<next)return i+clamp((m-marks[i])/Math.max(1,next-marks[i]),0,1);
    }
    return marks.length;
  }
  function applyDepth(){
    var i=Math.min(KEYS.length-2,Math.floor(z)),k=clamp(z-i,0,1);
    var a=KEYS[i],b=KEYS[i+1];
    ['top','bot','ray','glow','line'].forEach(function(name){
      for(var c=0;c<3;c++)look[name][c]=lerp(a[name][c],b[name][c],k);
    });
    ['bio','amb'].forEach(function(name){look[name]=lerp(a[name],b[name],k);});
    if(night>0){
      /* after the last train the light overhead is the moon */
      var pale=(look.ray[0]+look.ray[1]+look.ray[2])/3;
      look.ray[0]=lerp(look.ray[0],pale*.62,night);look.ray[1]=lerp(look.ray[1],pale*.95,night);look.ray[2]=lerp(look.ray[2],pale*1.5,night);
      look.top[0]=lerp(look.top[0],look.top[1]*.55,night);
    }
  }
  /* Something at document position docY passes mid-screen when the page does, but moves slower (f < 1). */
  function parallaxY(docY,f){return (vh*.5+(docY-scrollY-vh*.5)*f)/block;}

  /* ------------------------------------------------------------------ */
  /* Sprites                                                              */
  /* ------------------------------------------------------------------ */

  var scene=document.createElement('canvas');
  var ctx=scene.getContext('2d');

  function sheet(w,h){
    var node=document.createElement('canvas');
    node.width=Math.max(1,w);node.height=Math.max(1,h);
    return node;
  }
  /* Creatures are painted dot by dot into a buffer that lands on its canvas once. */
  function painter(w,h){
    var node=sheet(w,h),g=node.getContext('2d'),W1=node.width,H1=node.height;
    var image=g.createImageData(W1,H1),data=image.data;
    return {
      dot:function(x,y,c){
        x=Math.round(x);y=Math.round(y);
        if(x<0||y<0||x>=W1||y>=H1)return;
        var i=(y*W1+x)*4;
        data[i]=c[0];data[i+1]=c[1];data[i+2]=c[2];data[i+3]=255;
      },
      done:function(){g.putImageData(image,0,0);return node;}
    };
  }
  function later(task){
    if('requestIdleCallback' in window)window.requestIdleCallback(task,{timeout:1200});
    else window.setTimeout(task,240);
  }
  function rgb(c){return 'rgb('+Math.round(c[0])+','+Math.round(c[1])+','+Math.round(c[2])+')';}
  function mixc(a,b,k){return [lerp(a[0],b[0],k),lerp(a[1],b[1],k),lerp(a[2],b[2],k)];}

  /* Pixel digits for the rooftop clock. */
  var DIGITS={'2':['111','001','111','100','111'],'3':['111','001','111','001','111'],'5':['111','100','111','001','111'],'9':['111','101','111','001','111']};

  /* ---------- fish ---------- */

  var FISH_MAPS=[
    ['t.bbb..','.tbbbeb','t.www..'],
    ['t...bbb..','tt.bbbbb.','.tbbbbbeb','tt.wwwww.','t...www..']
  ];
  /* Every pose of both fish sits in one sheet of 9 by 9 cells, repainted in place when the
     school changes colour (which it does all the way down). Two depths: near fish shine,
     the ones further back only take the light of the water. */
  var POSE=9,fishSheet=sheet(POSE*24,POSE*2),fishPen=fishSheet.getContext('2d'),fishInk=fishPen.createImageData(POSE*24,POSE*2),fishTone='';
  function poseColumn(frame,face,tilt,deep){return frame+(face>0?2:0)+(tilt+1)*4+(deep?12:0);}
  function paintFish(body,belly,eye){
    var tone=body.join()+belly.join();
    if(tone===fishTone)return;
    fishTone=tone;
    var data=fishInk.data,back=[mixc(body,[64,50,156],.72),mixc(belly,[84,70,184],.68)];
    data.fill(0);
    FISH_MAPS.forEach(function(map,size){
      var w=map[0].length,h=map.length;
      for(var deep=0;deep<2;deep++)for(var frame=0;frame<2;frame++)for(var dir=-1;dir<=1;dir+=2)for(var tilt=-1;tilt<=1;tilt++){
        var left=poseColumn(frame,dir,tilt,deep)*POSE,skin=deep?back[0]:body,under=deep?back[1]:belly,tail=mixc(skin,under,.35);
        for(var y=0;y<h;y++)for(var x=0;x<w;x++){
          var ch=map[y].charAt(x);
          if(ch==='.')continue;
          var row=y;
          if(ch==='t'&&frame===1)row=y===(h-1)/2?y:(y<(h-1)/2?y+1:y-1);
          var c=ch==='e'?eye:ch==='w'?under:ch==='t'?tail:skin;
          var at=((size*POSE+row+2+Math.round((x-w*.5)*tilt*.34))*POSE*24+left+(dir>0?x:w-1-x))*4;
          data[at]=c[0];data[at+1]=c[1];data[at+2]=c[2];data[at+3]=255;
        }
      }
    });
    fishPen.putImageData(fishInk,0,0);
  }

  /* ---------- jellyfish ---------- */

  var JELLY_FRAMES=14;
  var JELLY_KINDS=[
    {r:11,color:[208,150,255],rim:[255,214,250],len:30},
    {r:7,color:[120,190,255],rim:[214,244,255],len:19},
    {r:5,color:[255,140,170],rim:[255,222,224],len:13}
  ];
  function paintJelly(kind){
    var frames=[],deep=mixc(kind.color,[18,20,70],.62);
    for(var n=0;n<JELLY_FRAMES;n++){
      var phase=n/JELLY_FRAMES*Math.PI*2;
      var squeeze=Math.sin(phase);
      var rx=kind.r*(1+squeeze*.16),ry=kind.r*(.82-squeeze*.12);
      var w=Math.ceil(kind.r*2.9),h=Math.ceil(kind.r*1.2+kind.len+4),cx=Math.floor(w/2),top=2;
      var b=painter(w,h),x,y;
      /* tentacles first, so the bell overlaps them */
      var strands=kind.r>8?7:kind.r>6?5:4;
      for(var k=0;k<strands;k++){
        var u=k/(strands-1)*2-1,length=kind.len*(.62+.38*rnd(k,kind.r));
        for(y=0;y<length;y++){
          if(y>length*.55&&y%2)continue;
          b.dot(cx+u*rx*.8+Math.sin(phase-y*.27+k*.8)*(y/length)*kind.r*.24,top+ry+y,mixc(kind.color,deep,clamp(y/length*1.1,0,1)));
        }
      }
      /* the bell: a bright rim, a see-through middle in checkerboard, a lit core */
      for(y=0;y<=ry+1;y++)for(x=-Math.ceil(rx);x<=Math.ceil(rx);x++){
        var v=(ry-y)/ry,uu=x/rx,dist=uu*uu+v*v;
        if(dist>1)continue;
        var edge=dist>.74||y>=ry;
        if(y>=ry&&(Math.abs(x)%3===1))continue;
        if(!edge&&(x+y)%2&&dist<.62)continue;
        b.dot(cx+x,top+y,edge?kind.rim:mixc(kind.color,deep,clamp(dist*.9,0,1)));
      }
      for(k=0;k<Math.max(1,Math.round(rx*.2));k++)b.dot(cx-Math.round(rx*.36)+k,top+Math.round(ry*.42),kind.rim);
      frames.push(b.done());
    }
    return frames;
  }

  /* ---------- whale ---------- */

  var WHALE_FRAMES=20;
  var whale={len:150,w:0,h:0,frames:[]};
  function profile(points,u){
    for(var i=1;i<points.length;i++)if(u<=points[i][0]){
      var a=points[i-1],b=points[i];
      return lerp(a[1],b[1],smooth((u-a[0])/(b[0]-a[0])));
    }
    return points[points.length-1][1];
  }
  var WHALE_TOP=[[0,.022],[.1,.036],[.22,.066],[.29,.108],[.33,.100],[.45,.138],[.6,.156],[.76,.150],[.88,.116],[.96,.066],[1,.012]];
  var WHALE_BOT=[[0,.022],[.1,.040],[.22,.078],[.36,.134],[.52,.180],[.66,.206],[.8,.200],[.9,.158],[.97,.088],[1,.014]];
  function fillPoly(b,points,color){
    var minX=Infinity,maxX=-Infinity,minY=Infinity,maxY=-Infinity;
    points.forEach(function(q){minX=Math.min(minX,q[0]);maxX=Math.max(maxX,q[0]);minY=Math.min(minY,q[1]);maxY=Math.max(maxY,q[1]);});
    for(var y=Math.floor(minY);y<=maxY;y++)for(var x=Math.floor(minX);x<=maxX;x++){
      var inside=false;
      for(var i=0,j=points.length-1;i<points.length;j=i++){
        var p=points[i],q=points[j];
        if((p[1]>y+.5)!==(q[1]>y+.5)&&x+.5<(q[0]-p[0])*(y+.5-p[1])/(q[1]-p[1])+p[0])inside=!inside;
      }
      if(inside)b.dot(x,y,color);
    }
  }
  function paintWhale(length){
    var L=length,pad=Math.round(L*.17),half=Math.round(L*.3);
    var w=L+pad+6,h=half*2;
    var back=[46,62,138],flank=[27,34,92],belly=[84,92,170],groove=[44,48,112],rim=[112,150,236],star=[236,240,255];
    var frames=[];
    for(var n=0;n<WHALE_FRAMES;n++){
      var phase=n/WHALE_FRAMES*Math.PI*2;
      var b=painter(w,h);
      var spine=function(u){return half+Math.sin(phase-u*2.4)*L*.075*Math.pow(1-u,1.5)-Math.sin(u*Math.PI)*L*.012;};
      var tailY=spine(0),lift=Math.cos(phase)*L*.03;
      var px=function(u){return pad+u*L;};
      /* flukes, seen a little from above */
      fillPoly(b,[[px(.03),tailY-2],[px(-.05),tailY-L*.035-lift],[px(-.15),tailY-L*.092-lift],[px(-.135),tailY-L*.03-lift*.6],[px(-.085),tailY],[px(-.14),tailY+L*.028-lift*.6],[px(-.16),tailY+L*.078-lift],[px(-.05),tailY+L*.034-lift],[px(.03),tailY+2]],back);
      /* far fin, darker */
      var flap=Math.sin(phase+.6)*L*.03;
      fillPoly(b,[[px(.70),spine(.7)+L*.13],[px(.60),spine(.6)+L*.19+flap],[px(.53),spine(.53)+L*.24+flap*1.5],[px(.60),spine(.6)+L*.16+flap],[px(.64),spine(.64)+L*.12]],[20,25,70]);
      /* body, one column at a time */
      for(var x=0;x<=L;x++){
        var u=x/L,mid=spine(u);
        var up=profile(WHALE_TOP,u)*L,down=profile(WHALE_BOT,u)*L;
        var y0=Math.round(mid-up),y1=Math.round(mid+down);
        for(var y=y0;y<=y1;y++){
          var v=(y-mid)/(y<mid?up:down);        /* -1 back … 1 belly */
          var color;
          if(y===y0)color=rim;
          else if(v<-.3)color=back;
          else{
            var throat=.34+.3*(1-smooth((u-.5)/.42));
            if(u>.42&&v>throat){
              var stripe=Math.floor((v-throat)*down/2.1);
              color=stripe%2?groove:belly;
            }else color=(v<-.08&&(x+y)%2)?back:flank;
            if(y===y1&&u>.25)color=mixc(belly,rim,.35);
          }
          b.dot(pad+x,y,color);
        }
      }
      /* jaw line and eye */
      for(var m=0;m<L*.15;m++){
        var mu=1-m/L,my=spine(mu)+L*(.004+Math.pow(m/(L*.15),1.7)*.052);
        b.dot(px(mu),my,[12,16,52]);
      }
      var ex=Math.round(px(.835)),ey=Math.round(spine(.835)+L*.036);
      for(var q=0;q<9;q++)b.dot(ex-1+q%3,ey-1+Math.floor(q/3),[10,13,44]);
      b.dot(ex,ey-1,star);
      /* near fin */
      fillPoly(b,[[px(.735),spine(.73)+L*.105],[px(.66),spine(.66)+L*.215-flap],[px(.565),spine(.56)+L*.29-flap*1.7],[px(.545),spine(.55)+L*.27-flap*1.7],[px(.60),spine(.6)+L*.185-flap],[px(.655),spine(.65)+L*.095]],[58,74,156]);
      /* a constellation along the back: the only part that shines on its own */
      for(var k=0;k<34;k++){
        var su=.2+rnd(k,1)*.72,sv=-.86+rnd(k,2)*1.05;
        var amp=(sv<0?profile(WHALE_TOP,su):profile(WHALE_BOT,su))*L;
        b.dot(px(su),spine(su)+sv*amp*.9,k%5===0?star:k%3===0?[150,210,255]:[122,140,226]);
      }
      frames.push(b.done());
    }
    whale.len=L;whale.w=w;whale.h=h;whale.frames=frames;
  }

  /* ---------- the sunken city: the hero's skyline, one evening later ---------- */

  var city={near:null,far:null,h:0,fh:0,windows:[],lit:0,screen:null};
  var LAMP=[255,190,128];
  var INK={body:[23,27,72],edge:[84,66,190],dim:[40,46,108],blue:[52,104,214],beacon:[232,108,66],far:[24,29,82],farTop:[36,42,108]};

  function paintCity(){
    var h=158,node=sheet(W,h),g=node.getContext('2d');
    var windows=[];
    function box(x,y,w,hh,color){g.fillStyle=rgb(color);g.fillRect(Math.round(x),Math.round(y),Math.round(w),Math.round(hh));}
    function pane(x,y,w,hh){
      x=Math.round(x);y=Math.round(y);
      if(x+w<1||x>W-1)return;
      box(x,y,w,hh,INK.dim);
      windows.push({x:x,y:y,w:w,h:hh,on:false,at:0});
    }
    function beacon(x,y){box(x,y,2,2,INK.beacon);}
    var types={
      /* the stepped tower with the mast */
      tower:function(x,w,t){
        box(x,h-t,w,t,INK.body);
        box(x+3,h-t-4,w-6,4,INK.body);box(x+6,h-t-7,w-12,3,INK.body);
        box(x+w/2-1,h-t-26,1,19,INK.edge);beacon(x+w/2-1,h-t-28);
        box(x+5,h-t-3,w-10,1,INK.edge);
        box(x+1,h-t+1,w-2,1,INK.edge);
        [1,Math.round(w*.34),Math.round(w*.66),w-2].forEach(function(o){box(x+o,h-t+1,1,t-1,INK.edge);});
        for(var y=h-t+6;y<h-6;y+=8)for(var c=0;c<3;c++)if(rnd(y+c*3,x)>.3)pane(x+3+c*Math.round(w*.32),y+(c%2)*3,4,3);
      },
      /* the blue grid with a crown */
      grid:function(x,w,t){
        box(x,h-t,w,t,INK.body);box(x+3,h-t-8,w-6,8,INK.body);
        for(var s=5;s<w-5;s+=2)box(x+s,h-t-6,1,5,INK.blue);
        box(x+w/2-1,h-t-22,1,14,INK.edge);beacon(x+w/2-1,h-t-24);
        for(var y=h-t+3;y<h-4;y+=4)for(var c=3;c<w-4;c+=4)pane(x+c,y,3,2);
      },
      /* the roof sign that reads 15:40 up in the hero */
      clock:function(x,w,t){
        box(x,h-t,w,t,INK.body);
        box(x+1,h-t+1,w-2,1,INK.edge);
        box(x,h-t-6,w,1,INK.edge);
        for(var s=0;s<w-6;s+=6){for(var k=0;k<5;k++){box(x+s+k,h-t-6+k,1,1,INK.edge);box(x+s+5-k,h-t-6+k,1,1,INK.edge);}}
        var gap=Math.round((w-12)/4);
        '2359'.split('').forEach(function(ch,i){
          DIGITS[ch].forEach(function(row,ry){
            row.split('').forEach(function(bit,rx){
              if(bit!=='1')return;
              box(x+7+i*gap+(i>1?4:0)+rx*2,h-t-17+ry*2,2,2,i<2?[120,232,255]:[206,150,255]);
            });
          });
        });
        box(x+7+2*gap-3,h-t-14,2,2,[255,245,235]);box(x+7+2*gap-3,h-t-10,2,2,[255,245,235]);
        for(var y=h-t+7;y<h-4;y+=6)for(var c=4;c<w-6;c+=7)if(rnd(y,c+x)>.3)pane(x+c,y,4,3);
      },
      /* a slim tower that is mostly screen */
      board:function(x,w,t){
        box(x,h-t,w,t,INK.body);box(x,h-t,w,1,INK.edge);box(x,h-t,1,t,INK.edge);box(x+w-1,h-t,1,t,INK.edge);
        beacon(x,h-t-2);beacon(x+w-2,h-t-2);
        var sw=w-8,sh=Math.min(t-16,Math.round(sw*1.42));
        box(x+3,h-t+5,sw+2,sh+2,[176,184,236]);
        box(x+4,h-t+6,sw,sh,[30,30,84]);
        city.screen={x:Math.round(x+4),y:Math.round(h-t+6),w:Math.round(sw),h:Math.round(sh)};
        for(var y=h-t+sh+14;y<h-4;y+=5)for(var c=4;c<w-6;c+=5)if(rnd(y,c+x)>.25)pane(x+c,y,3,2);
      },
      ribs:function(x,w,t){
        box(x,h-t,w,t,INK.body);
        for(var s=2;s<w-1;s+=4)box(x+s,h-t+4,1,t-4,INK.edge);
        box(x,h-t,w,1,INK.edge);beacon(x,h-t-2);beacon(x+w-2,h-t-2);
      },
      dots:function(x,w,t){
        box(x,h-t,w,t,INK.body);beacon(x,h-t-2);beacon(x+w-2,h-t-2);
        for(var y=h-t+4;y<h-4;y+=4)for(var c=2;c<w-3;c+=5)if(rnd(y,c+x)>.38)pane(x+c,y,3,1);
      },
      slab:function(x,w,t){
        box(x,h-t,w,t,INK.body);box(x,h-t,w,1,INK.edge);box(x,h-t,1,t,INK.edge);
        beacon(x+w-2,h-t-2);
        for(var y=h-t+5;y<h-8;y+=9)for(var c=3;c<w-3;c+=6)if(rnd(y*2,c+x)>.32)pane(x+c,y,2,5);
      }
    };
    var plan=W<200?[
      ['slab',-.02,20,84],['tower',.12,23,122],['ribs',.30,12,72],['dots',.40,16,92],['clock',.53,56,40],['tower',.93,22,104]
    ]:[
      ['slab',-.01,22,64],['ribs',.045,16,46],['slab',.085,26,78],['tower',.145,26,112],['ribs',.225,14,52],
      ['grid',.285,26,84],['ribs',.36,26,58],['dots',.425,12,40],['board',.455,31,102],['ribs',.548,14,50],
      ['clock',.585,74,130],['dots',.795,20,60],['tower',.845,25,98],['ribs',.92,14,64],['slab',.955,24,82]
    ];
    /* a low wall fills the gaps so the skyline never opens onto bare floor */
    for(var i=0;i<W;i+=9)box(i,h-16-Math.round(rnd(i,4)*14),9,34,mixc(INK.body,[8,10,34],.35));
    /* Lite's coarser pixels would make everything a quarter taller */
    var tall=W<200?1:Math.min(1,4/block);
    plan.forEach(function(item){types[item[0]](Math.round(item[1]*W),item[2],Math.round(item[3]*tall));});
    /* weed on the rooftops */
    var alpha=g.getImageData(0,0,W,h).data;
    for(i=0;i<W;i+=3){
      if(rnd(i,9)<.55)continue;
      var roof=0;
      while(roof<h&&!alpha[(roof*W+i)*4+3])roof++;
      if(roof>30&&roof<h)for(var k=1;k<2+rnd(i,2)*4;k++)box(i+(k%2),roof-k,1,1,[28,84,96]);
    }
    /* what was lit stays lit through a resize */
    var share=city.windows.length?city.lit/city.windows.length:0;
    city.near=node;city.h=h;city.windows=windows;city.lit=0;
    windows.forEach(function(item){if(share>0&&Math.random()<share)switchOn(item);});

    var fh=128,far=sheet(W,fh),fg=far.getContext('2d'),fx=-6,n=0;
    while(fx<W){
      var fw=9+Math.round(rnd(n,1)*17),ft=44+Math.round(rnd(n,2)*rnd(n,3)*82);
      fg.fillStyle=rgb(INK.far);fg.fillRect(fx,fh-ft,fw,ft);
      fg.fillStyle=rgb(INK.farTop);fg.fillRect(fx,fh-ft,fw,1);
      if(rnd(n,5)>.6){fg.fillRect(fx+Math.round(fw/2),fh-ft-9,1,9);}
      for(var py=fh-ft+4;py<fh;py+=5)for(var pxx=2;pxx<fw-2;pxx+=4)if(rnd(py*fw,pxx+n)>.86){fg.fillStyle=rgb([92,88,170]);fg.fillRect(fx+pxx,py,1,2);}
      fx+=fw+Math.round(rnd(n,6)*5);n++;
    }
    city.far=far;city.fh=fh;
    showWork(workIndex);
  }
  function switchOn(item){
    if(item.on)return;
    item.on=true;city.lit++;
    var g=city.near.getContext('2d');
    g.fillStyle=rgb(LAMP);g.fillRect(item.x,item.y,item.w,item.h);
    if(item.h>2){g.fillStyle=rgb([255,222,176]);g.fillRect(item.x,item.y,item.w,1);}
  }

  /* The big screen on the clock building plays Toby's own 3D works. */
  var WORKS=['3d-last-train','3d-pool-of-dread','3d-normal-dream','3d-cybernetic-seascape'].map(function(name){return {src:'assets/images/art/'+name+'.webp',img:null};});
  var workIndex=0,workTimer=0;
  function showWork(index){
    var screen=city.screen,work=WORKS[index%WORKS.length];
    if(!screen||!city.near)return;
    if(!work.img){
      work.img=new Image();work.img.decoding='async';
      work.img.onload=function(){if(workIndex%WORKS.length===index%WORKS.length){showWork(index);dirty=true;wake();}};
      work.img.src=work.src;
      return;
    }
    if(!work.img.naturalWidth)return;
    var g=city.near.getContext('2d'),iw=work.img.naturalWidth,ih=work.img.naturalHeight;
    var fit=Math.max(screen.w/iw,screen.h/ih),cw=screen.w/fit,ch=screen.h/fit;
    g.imageSmoothingEnabled=true;g.imageSmoothingQuality='high';
    g.drawImage(work.img,(iw-cw)/2,(ih-ch)/2,cw,ch,screen.x,screen.y,screen.w,screen.h);
  }

  /* ------------------------------------------------------------------ */
  /* Light field: a coarse grid of glow (r) and where copy sits (a)       */
  /* ------------------------------------------------------------------ */

  var CELL=3,GW=1,GH=1,glow=null,spare=null,copy=null,fieldBytes=null;
  var COPY='.stag,.stitle:not(.about-title):not(.contact-title),.section-note,.stage-panel:not([inert]) .proj-info,.stage-rail,.projects-layout .proj-info,.about-text p,.about-portrait,.about-meta,.exp-row h3,.exp-card-icon,.exp-card.is-open .exp-detail-inner p,.hero-desc,.hero-roles,.exp-card.is-open .exp-tags,.product-kicker,.signal-intro,.sig-panel:not([inert]):not([hidden]) h3,.sig-panel:not([inert]):not([hidden]) .sig-panel-detail,.sig-tab,.xp-row,.xp-item.is-open .xp-detail-inner,.edu-info,.edu-side,.edu-courses,.contact-desc,.contact-row,.contact-meta,.c-link';
  var copyNodes=[],copyAt=-1,listedAt=-1;

  function resizeField(){
    GW=Math.ceil(W/CELL);GH=Math.ceil(H/CELL);
    glow=new Float32Array(GW*GH);spare=new Float32Array(GW*GH);copy=new Float32Array(GW*GH);
    fieldBytes=new Uint8Array(GW*GH*2);
  }
  function deposit(x,y,radius,amount){
    var gx=x/CELL,gy=y/CELL,r=radius/CELL;
    var x0=Math.max(0,Math.floor(gx-r)),x1=Math.min(GW-1,Math.ceil(gx+r));
    var y0=Math.max(0,Math.floor(gy-r)),y1=Math.min(GH-1,Math.ceil(gy+r));
    for(var j=y0;j<=y1;j++)for(var i=x0;i<=x1;i++){
      var dx=(i+.5-gx)/r,dy=(j+.5-gy)/r,q=1-dx*dx-dy*dy;
      if(q>0){var at=j*GW+i;glow[at]=Math.min(1,glow[at]+amount*q);}
    }
  }
  function stepField(dt,shift){
    /* the glow belongs to the water, so it slides with the scroll while it fades */
    var keep=Math.exp(-dt*1.15),s=shift/CELL,whole=Math.floor(s),part=s-whole;
    for(var j=0;j<GH;j++){
      var a=j+whole,b=a+1;
      for(var i=0;i<GW;i++){
        var va=a>=0&&a<GH?glow[a*GW+i]:0,vb=b>=0&&b<GH?glow[b*GW+i]:0;
        spare[j*GW+i]=(va+(vb-va)*part)*keep;
      }
    }
    for(j=0;j<GH;j++)for(i=0;i<GW;i++){
      var at=j*GW+i,c=spare[at];
      var l=i>0?spare[at-1]:c,r=i<GW-1?spare[at+1]:c,u=j>0?spare[at-GW]:c,d=j<GH-1?spare[at+GW]:c;
      glow[at]=c*.8+(l+r+u+d)*.05;
    }
  }
  var ink=document.createRange();
  function inkRect(el){
    ink.selectNodeContents(el);
    var r=ink.getBoundingClientRect();
    return r.width&&r.height?r:el.getBoundingClientRect();
  }
  function readCopy(){
    /* which blocks are readable changes with every chapter, phase and open row */
    if(!copyNodes.length||Math.abs(time-listedAt)>.35){listedAt=time;copyNodes=document.querySelectorAll(COPY);}
    copy.fill(0);
    if(riding)return;
    var cell=CELL*block,vw=window.innerWidth;
    for(var n=0;n<copyNodes.length;n++){
      var r=inkRect(copyNodes[n]);
      if(r.bottom<-20||r.top>vh+20||r.right<0||r.left>vw||!r.width||!r.height)continue;
      var x0=clamp(Math.floor(r.left/cell-.4),0,GW-1),x1=clamp(Math.floor(r.right/cell+.4),0,GW-1);
      var y0=clamp(Math.floor(r.top/cell-.4),0,GH),y1=clamp(Math.floor(r.bottom/cell+.4),-1,GH-1);
      for(var j=y0;j<=y1;j++)for(var i=x0;i<=x1;i++)copy[j*GW+i]=1;
    }
    /* soften it, so nothing cuts off in a box around the text */
    for(var pass=0;pass<2;pass++){
      spare.set(copy);
      for(var y=0;y<GH;y++)for(var x=0;x<GW;x++){
        var at=y*GW+x,c=spare[at];
        copy[at]=c*.36+((x>0?spare[at-1]:c)+(x<GW-1?spare[at+1]:c)+(y>0?spare[at-GW]:c)+(y<GH-1?spare[at+GW]:c))*.16;
      }
    }
  }
  function copyAtBlock(x,y){
    var i=Math.floor(x/CELL),j=Math.floor(y/CELL);
    return i<0||j<0||i>=GW||j>=GH?0:copy[j*GW+i];
  }
  /* ------------------------------------------------------------------ */
  /* The school                                                           */
  /* ------------------------------------------------------------------ */

  var school=[],swimOrder=[],drift=0,gust=0,gustX=0;
  /* [body, belly] per zone */
  var FISH=[[[255,190,172],[255,240,226]],[[156,196,255],[232,242,255]],[[84,214,206],[206,255,246]],[[70,200,246],[210,246,255]],[[112,170,255],[224,238,255]],[[196,160,255],[246,232,255]],[[255,166,160],[255,234,222]]];
  /* A handful, never a crowd: the page is there to be read. */
  function schoolSize(){return tier()==='full'?14:(W<200?6:8);}
  function stockSchool(){
    var count=schoolSize();
    while(school.length<count){
      var i=school.length,late=(i*.618+.1)%1;            /* evenly strung out, whatever the count */
      school.push({
        x:W*rand(.3,.8),y:H*rand(.2,.6),vx:0,vy:0,
        late:late,                         /* 0 swims in front, 1 brings up the rear */
        side:(i%2?-1:1)*(.15+.85*rnd(i,8))*Math.pow(Math.sin(Math.PI*clamp(late*.9+.06,0,1)),.6),
        size:i%4===1?1:0,deep:i%3===2?1:0,
        beat:Math.random()*6,face:1,panic:0
      });
    }
    school.length=count;
    swimOrder=school.slice().sort(function(p,q){return q.deep-p.deep;});
  }

  /* The school swims a slow loop. Every fish is a moment later on it than the one
     ahead and keeps to its own side, so the group draws out into a stream that
     folds over itself at each turn. A lane is that loop: centre, reach (shares of
     the screen), and whether it circles (0) or crosses in a figure of eight (1). */
  var LAG=3.6;
  var lane=null;
  function laneFor(){
    if(z<.06)return [.60,.32,.36,.15,1];
    if(z<1)return [.50,.48,.57,.40,0];       /* round the edges of the work stage */
    if(z<2)return [.67,.55,.07,.34,1];       /* the gap between the words and the portrait */
    if(z<4)return [.80,.64,.13,.22,1];
    if(z<5)return [.70,.80,.18,.09,1];       /* below the open job */
    return [.74,.12,.22,.06,1];              /* above the city's roofs */
  }
  function stepLane(dt){
    var want=laneFor();
    if(!lane){lane=want;return;}
    for(var i=0;i<5;i++)lane[i]+=(want[i]-lane[i])*Math.min(1,dt*.9);
  }
  function route(t,out){
    if(riding&&riding.lead){riding.lead(t,out,time);return;}
    if(z>=2.9&&z<4.1&&whale.shown){
      var o=t*.34;
      out.x=whale.x+whale.w*(.56+.5*Math.cos(o));out.y=whale.y+whale.h*(.46+.40*Math.sin(o));
      return;
    }
    var a=t*.17;
    out.x=W*(lane[0]+lane[2]*Math.sin(a));
    out.y=H*(lane[1]+lane[3]*lerp(Math.cos(a),Math.sin(a*2),lane[4]));
  }
  var spot={x:0,y:0},ahead={x:0,y:0};

  /* A still frame has no time to swim in, so everyone is already in place. */
  function placeSchool(){
    var wide=W<200?8:15;
    lane=laneFor();
    school.forEach(function(f,i){
      route(time-f.late*LAG,spot);route(time-f.late*LAG+.12,ahead);
      f.vx=(ahead.x-spot.x)/.12;f.vy=(ahead.y-spot.y)/.12;
      var l=Math.sqrt(f.vx*f.vx+f.vy*f.vy)+.01;
      f.x=spot.x-f.vy/l*f.side*wide+rnd(i,11)*6-3;f.y=spot.y+f.vx/l*f.side*wide+rnd(i,12)*5-2.5;
      f.face=f.vx<0?-1:1;
    });
  }

  function stepSchool(dt,shift){
    var n=school.length,i,j,wide=W<200?8:15;
    stepLane(dt);
    for(i=0;i<n;i++){
      var f=school[i],ax=0,ay=0;
      if(!riding)f.y-=shift*.62;
      f.panic=Math.max(0,f.panic-dt);
      /* a body's length from the neighbours, less above and below than ahead */
      for(j=0;j<n;j++){
        if(j===i)continue;
        var o=school[j],dx=(f.x-o.x)*.58,dy=f.y-o.y,q=dx*dx+dy*dy;
        if(q<27){var push=(27-q)/27/(Math.sqrt(q)+.5)*84;ax+=dx*push;ay+=dy*push;}
      }
      route(time-f.late*LAG,spot);route(time-f.late*LAG+.12,ahead);
      var tx=(ahead.x-spot.x)/.12,ty=(ahead.y-spot.y)/.12,tl=Math.sqrt(tx*tx+ty*ty)+.01;
      /* beside a train they keep clear of the cars, half on each side */
      var off=riding?(i%2?-1:1)*(W<200?20:23)+f.side*(W<200?7:14):f.side*wide;
      var gx=spot.x-ty/tl*off+Math.sin(time*.8+i*1.9)*2.8-f.x;
      var gy=spot.y+tx/tl*off+Math.cos(time*.65+i*2.3)*2.4-f.y;
      ax+=gx*2.4+(tx-f.vx)*2;ay+=gy*2.4+(ty-f.vy)*2;
      var top=riding?280:Math.max(tl*1.35,30)+Math.min(130,Math.sqrt(gx*gx+gy*gy)*.8);
      /* swim around the copy: feel for its edge close by, and for the way out from inside a wide block */
      var here=copyAtBlock(f.x,f.y),ease=copyAtBlock(f.x+f.vx*.35,f.y+f.vy*.35);
      if(here>.04||ease>.04){
        for(var reach=2;reach<13;reach+=5){
          ax-=(copyAtBlock(f.x+CELL*reach,f.y)-copyAtBlock(f.x-CELL*reach,f.y))*120;
          ay-=(copyAtBlock(f.x,f.y+CELL*reach)-copyAtBlock(f.x,f.y-CELL*reach))*170;
        }
        top=Math.max(top,58);
      }
      /* and out of the way of a pointer */
      if(pointer.live&&pointer.speed>20){
        var fx=f.x-pointer.x,fy=f.y-pointer.y,fd=Math.sqrt(fx*fx+fy*fy)+.01;
        if(fd<34){ax+=fx/fd*(34-fd)*46;ay+=fy/fd*(34-fd)*46;f.panic=.7;}
      }
      ax+=drift*9;
      if(f.panic>0)top=Math.max(top,100);
      f.vx+=ax*dt;f.vy+=ay*dt;
      var speed=Math.sqrt(f.vx*f.vx+f.vy*f.vy),limit=top+Math.abs(drift)*1.6;
      if(speed>limit){f.vx*=limit/speed;f.vy*=limit/speed;}
      f.x+=f.vx*dt;f.y+=f.vy*dt;
      f.beat+=dt*(3+speed*.13);
      if(Math.abs(f.vx)>3)f.face=f.vx>0?1:-1;
      /* left behind by a long scroll: rejoin from just off screen */
      if(f.y<-H*.45)f.y=-H*.12-Math.random()*24;else if(f.y>H*1.45)f.y=H*1.12+Math.random()*24;
      if(f.x<-W*.3)f.x=-W*.08;else if(f.x>W*1.3)f.x=W*1.08;
      if(speed>30&&look.bio>.3&&!f.deep)deposit(f.x,f.y,4,.10);
    }
  }
  var tone=[[255,196,178],[255,240,226]];
  function drawSchool(){
    var i0=clamp(Math.floor(z),0,FISH.length-2),k=z-i0,ease=animated()?.12:1;
    tone=[mixc(tone[0],mixc(FISH[i0][0],FISH[i0+1][0],k),ease),mixc(tone[1],mixc(FISH[i0][1],FISH[i0+1][1],k),ease)];
    /* quantise the tone so sprites are only repainted when it visibly changes */
    var q=function(c){return c.map(function(v){return Math.round(v/6)*6;});};
    paintFish(q(tone[0]),q(tone[1]),[14,18,56]);
    var hush=z>4.1&&z<4.95;
    for(var i=0;i<swimOrder.length;i++){
      var f=swimOrder[i];
      if(f.x<-12||f.x>W+12||f.y<-8||f.y>H+8)continue;
      var slope=f.vy/(Math.abs(f.vx)+8);
      var column=poseColumn(Math.floor(f.beat)%2,f.face,(slope>.45?1:slope<-.45?-1:0)*f.face,hush&&!riding?1:f.deep);
      var w=f.size?9:7;
      ctx.drawImage(fishSheet,column*POSE,f.size*POSE,w,w,Math.round(f.x-w/2),Math.round(f.y-w/2),w,w);
    }
  }

  /* ------------------------------------------------------------------ */
  /* Everyone else                                                        */
  /* ------------------------------------------------------------------ */

  var jellyFrames=[],jellies=[];
  function stockJellies(){
    jellyFrames=JELLY_KINDS.map(paintJelly);
    var count=tier()==='full'?11:6;
    jellies=[];
    for(var i=0;i<count;i++){
      var kind=i%5===0?0:i%2?1:2;
      jellies.push({kind:kind,x:.56+rnd(i,2)*.40,at:i/count+rnd(i,3)*.06,f:kind===0?.78:kind===1?.6:.46,phase:rnd(i,4)*JELLY_FRAMES,rise:0,push:0,lift:0,beat:1,look:0,aim:0,side:0});
    }
  }
  /* How much copy lies under a box, 0 to 1. */
  function coverAt(x,y,w,h){
    var sum=0;
    for(var a=0;a<4;a++)for(var b=0;b<5;b++)sum+=copyAtBlock(x+w*(a/3-.5),y+h*b/4);
    return sum/20;
  }
  function drawJellies(dt){
    var from=marks[1]-vh*.1,to=marks[3]-vh*.1;
    if(scrollY+vh<from-vh||scrollY>to+vh)return;
    for(var i=0;i<jellies.length;i++){
      var j=jellies[i],frames=jellyFrames[j.kind];
      j.beat+=((j.push>.2?2.2:1)-j.beat)*Math.min(1,dt*3);
      j.phase+=dt*7.5*j.beat*(1-j.kind*-.18);
      var stroke=Math.max(0,-Math.sin(j.phase/JELLY_FRAMES*Math.PI*2));
      j.rise+=dt*stroke*(6+j.beat*3);
      var span=(to-from);
      var y=parallaxY(from+((j.at*span-j.rise*block)%span+span)%span,j.f);
      var frame=frames[Math.floor(j.phase)%JELLY_FRAMES];
      if(y<-frame.height||y>H+8){j.push=0;j.look=0;continue;}
      /* drift over to the nearest column without copy in it; arrive there already if just coming on screen */
      var home=j.x*W+Math.sin(time*.2+i*1.7)*5,fresh=j.look===0;
      j.look-=dt;
      if(j.look<=0){
        j.look=.6+Math.random()*.4;
        var best=Infinity;
        for(var s=-6;s<=6;s++){
          var ox=home+s*W*.05;
          if(ox<frame.width*.4||ox>W-frame.width*.4)continue;
          var cost=coverAt(ox,y-6,frame.width+6,frame.height+12)*4+Math.abs(s)*.05;
          if(cost<best){best=cost;j.aim=s*W*.05;}
        }
        if(fresh)j.side=j.aim;
      }
      j.side+=(j.aim-j.side)*Math.min(1,dt*.8);
      var x=home+j.side+j.lift;
      if(pointer.live){
        var dx=x-pointer.x,dy=y+8-pointer.y,d=Math.sqrt(dx*dx+dy*dy);
        j.push=d<34?1-d/34:Math.max(0,j.push-dt);
        j.lift+=(d<34?dx/(d+1)*(34-d)*.9-j.lift:-j.lift)*Math.min(1,dt*1.6);
      }
      ctx.drawImage(frame,Math.round(x-frame.width/2),Math.round(y));
      if(dt)deposit(x,y+JELLY_KINDS[j.kind].r*.6,JELLY_KINDS[j.kind].r*1.9,dt*(.5+j.push*3.2));
    }
  }

  function drawWhale(dt){
    whale.shown=false;
    if(!whale.frames.length)return;
    var from=marks[3]-vh*.75,to=marks[4]+vh*.25;
    var k=(scrollY-from)/(to-from);
    if(k<-.05||k>1.05)return;
    whale.phase=(whale.phase||0)+dt*4.2;
    whale.x=lerp(-whale.w*1.05,W+whale.w*.1,k)+Math.sin(time*.23)*5;
    whale.y=H*.5-whale.h*.42+Math.sin(time*.31)*4+lerp(10,-14,k);
    whale.shown=whale.x>-whale.w&&whale.x<W;
    ctx.drawImage(whale.frames[Math.floor(whale.phase)%WHALE_FRAMES],Math.round(whale.x),Math.round(whale.y));
    if(whale.shown&&dt)deposit(whale.x+whale.w*.06,whale.y+whale.h*.5,9,dt*.9);
  }

  var cityY=0;
  function drawCity(dt){
    var left=scrollMax-scrollY;
    var ground=(vh-street)/block;
    cityY=Math.round(ground+left*.46/block);
    var farY=Math.round(ground-14+left*.30/block);
    if(farY-city.fh<H)ctx.drawImage(city.far,0,farY-city.fh);
    if(cityY-city.h>H)return;
    ctx.drawImage(city.near,0,cityY-city.h);
    if(cityY<H){ctx.fillStyle=rgb([19,20,60]);ctx.fillRect(0,cityY,W,H-cityY);}
    /* beacons blink out of step, so blank some of them */
    if(dt){
      workTimer+=dt;
      if(workTimer>6){workTimer=0;workIndex++;showWork(workIndex);}
      lightWindows(dt);
    }
  }
  var litQueue=[],byHand=0;
  function lightWindows(dt){
    var top=cityY-city.h,i,item;
    if(pointer.live&&pointer.y>top-10&&time-pointer.moved<.4){
      for(i=0;i<city.windows.length;i++){
        item=city.windows[i];
        if(item.on||item.at)continue;
        var dx=item.x-pointer.x,dy=item.y+top-pointer.y;
        if(dx*dx+dy*dy<190&&Math.random()<.3){item.at=time+Math.random()*.3;litQueue.push(item);}
      }
    }
    /* a few come on by themselves, up to a third of the town */
    if(top<H&&Math.random()<dt*1.6&&city.lit<city.windows.length*.33){
      item=city.windows[Math.floor(Math.random()*city.windows.length)];
      if(!item.on&&!item.at){item.at=time;litQueue.push(item);item.own=true;}
    }
    for(i=litQueue.length-1;i>=0;i--){
      if(time<litQueue[i].at)continue;
      item=litQueue.splice(i,1)[0];
      switchOn(item);
      deposit(item.x,item.y+top,6,.5);
      if(!item.own&&++byHand>5)settleHint('city');
    }
  }
  function pingWindows(x,y){
    /* the ring reaches each window in turn */
    var top=cityY-city.h;
    if(top>H)return;
    city.windows.forEach(function(item){
      if(item.on||item.at)return;
      var dx=item.x-x,dy=item.y+top-y,d=Math.sqrt(dx*dx+dy*dy)/H;
      if(d<.62&&Math.random()<.62){item.at=time+d/PING_SPEED+Math.random()*.12;litQueue.push(item);}
    });
  }

  function drawKelp(){
    var left=scrollMax-scrollY,base=(vh-street*.5+left*.8)/block;
    if(base-74>H)return;
    var count=W<200?3:5;
    for(var side=0;side<2;side++)for(var i=0;i<count;i++){
      var x0=side?W-2-i*5-rnd(i,3)*3:1+i*5+rnd(i,1)*3;
      var length=(82-i*(W<200?20:14))*(.76+.34*rnd(i,5+side));
      if(length<10)continue;
      var dark=i%2===0;
      for(var y=0;y<length;y++){
        var u=y/length;
        var x=Math.round(x0+Math.sin(time*.9+y*.085+i*1.3+side*2)*u*4.6);
        var yy=Math.round(base-y);
        if(yy<0||yy>=H)continue;
        ctx.fillStyle=dark?'rgb(14,46,66)':'rgb(22,72,84)';
        ctx.fillRect(x,yy,u<.7?2:1,1);
        if(y%6<3&&u>.12&&u<.94)ctx.fillRect(x+(y%12<6?2:-2-(y%3?0:1)),yy,2+(y%3?0:1),1);
      }
    }
  }

  /* ------------------------------------------------------------------ */
  /* Input                                                                */
  /* ------------------------------------------------------------------ */

  var pointer={x:0,y:0,sx:0,sy:0,live:false,moved:-9,speed:0,k:0,px:0,py:0};
  var pings=[],pingData=new Float32Array(PINGS*4);
  var riding=null,night=0,nightTarget=0;

  function ping(x,y,strength,quietly){
    if(!animated())return;
    pings.push([x,y,time,strength]);
    if(pings.length>PINGS)pings.shift();
    pingWindows(x,y);
    school.forEach(function(f){
      /* felt when the ring gets there */
      var dx=f.x-x,dy=f.y-y,d=Math.sqrt(dx*dx+dy*dy)+.01;
      if(d>H*.7||quietly)return;
      window.setTimeout(function(){f.vx+=dx/d*70;f.vy+=dy/d*70;f.panic=.8;},d/H/PING_SPEED*1000);
    });
    wake();
  }
  function packPings(){
    pingData.fill(0);
    pings=pings.filter(function(k){return time-k[2]<PING_LIFE;});
    for(var i=0;i<pings.length;i++)for(var c=0;c<4;c++)pingData[i*4+c]=pings[i][c];
  }

  var INTERACTIVE='a,button,input,textarea,select,summary,[role="button"],[role="tab"],.stage-window,.lightbox,.drop';
  window.addEventListener('pointermove',function(event){
    if(event.pointerType==='touch')return;
    pointer.sx=event.clientX;pointer.sy=event.clientY;
    pointer.live=true;pointer.moved=time;
    if(!animated())return;
    wake();
  },{passive:true});
  root.addEventListener('mouseleave',function(){pointer.live=false;});
  /* A drag that selects text is not a click on the water. */
  document.addEventListener('click',function(event){
    if(event.defaultPrevented||event.button!==0||z<=0||covered()||riding)return;
    if(event.target&&event.target.closest&&event.target.closest(INTERACTIVE+',.exp-row'))return;
    var selection=window.getSelection&&window.getSelection();
    if(selection&&!selection.isCollapsed)return;
    ping(event.clientX/block,event.clientY/block,1);
    settleHint('sonar');
    if(z>=3&&z<4&&whale.shown)window.setTimeout(function(){answer();},900);
  });
  /* The whale answers a ping with its own. */
  function answer(){
    if(!whale.shown||!animated())return;
    ping(whale.x+whale.w*.86,whale.y+whale.h*.46,.9,true);
    window.setTimeout(function(){if(whale.shown)ping(whale.x+whale.w*.86,whale.y+whale.h*.46,.6,true);},420);
  }

  /* In Expertise the contour lines take the colour of the open row. */
  var ROW_INKS={product:[.37,.92,.83],ux:[0,.83,1],game:[.75,.52,.99],vfx:[1,.42,.5]};
  var expertiseList=document.querySelector('.expertise-cards');
  var rowInk=ROW_INKS.product.slice(),rowMix=0;
  function openRow(){
    if(!expertiseList||riding||z<1.4||z>3.1)return '';
    var r=expertiseList.getBoundingClientRect();
    if(r.top>vh*.8||r.bottom<vh*.3)return '';
    var open=expertiseList.querySelector('.exp-card.is-open');
    return open?open.getAttribute('data-capability')||'':'';
  }
  function tintLines(dt){
    var ink=ROW_INKS[openRow()],k=dt?1-Math.exp(-dt*3.4):1,c;
    if(ink)for(c=0;c<3;c++)rowInk[c]+=(ink[c]-rowInk[c])*(rowMix<.02?1:k);
    rowMix+=((ink?1:0)-rowMix)*k;
    for(c=0;c<3;c++)look.line[c]=lerp(look.line[c],rowInk[c],rowMix);
  }

  /* Signal Lab: each new phase rings out from the word. */
  var signalScene=document.querySelector('[data-signal-scene]');
  if(signalScene&&'MutationObserver' in window){
    var phase=-1,tabs=Array.prototype.slice.call(signalScene.querySelectorAll('.sig-tab'));
    new MutationObserver(function(){
      var next=tabs.findIndex(function(tab){return tab.getAttribute('aria-selected')==='true';});
      if(next===phase||next<0)return;
      var first=phase<0;phase=next;
      if(first||z<2.9||z>4.05)return;
      var reel=signalScene.querySelector('.sig-reel');
      if(!reel)return;
      var r=reel.getBoundingClientRect();
      ping((r.left+Math.min(r.width,vh*.4))/block,(r.top+r.height*.5)/block,.85,true);
    }).observe(signalScene,{attributes:true,subtree:true,attributeFilter:['aria-selected']});
  }

  /* ---------- one-line hints, in the voice of the hero's caption ---------- */

  var hintEl=null,hintTimer=0,hinted={};
  function hint(key,text){
    if(hinted[key]||!animated())return;
    hinted[key]=true;
    if(!hintEl){
      hintEl=document.createElement('div');
      hintEl.className='ocean-hint';
      hintEl.setAttribute('aria-hidden','true');
      document.body.appendChild(hintEl);
      void hintEl.offsetWidth;
    }
    hintEl.textContent=text;
    hintEl.dataset.key=key;
    hintEl.classList.add('is-on');
    window.clearTimeout(hintTimer);
    hintTimer=window.setTimeout(function(){hintEl.classList.remove('is-on');},7000);
  }
  function settleHint(key){
    hinted[key]=true;
    if(hintEl&&hintEl.dataset.key===key)hintEl.classList.remove('is-on');
  }
  function offerHints(){
    if(riding)return;
    /* put away at the surface, and before it can cover the footer */
    if((z<=0||z>5.8)&&hintEl)hintEl.classList.remove('is-on');
    var touch=!window.matchMedia('(hover: hover)').matches;
    if(z>1.12&&z<4)hint('sonar',(touch?'Tap':'Click')+' the water');
    else if(z>4.55&&z<5.7)hint('city',touch?'Tap to light the city':'Light the city');
  }

  /* ------------------------------------------------------------------ */
  /* Loop                                                                 */
  /* ------------------------------------------------------------------ */

  var scrollY=window.scrollY,lastScroll=scrollY,rush=0;
  var time=Math.random()*40;
  var last=0,frameId=0,dirty=true,lost=false,owed=0;

  function tier(){
    if(reduceQuery.matches)return 'static';
    return siteMotion&&siteMotion.getProfile?siteMotion.getProfile().tier:'full';
  }
  function animated(){
    if(tier()==='static')return false;
    return !(siteMotion&&siteMotion.isPaused&&siteMotion.isPaused());
  }
  /* The hero's own scene hides this layer while its window is open to the full screen. */
  function covered(){
    if(!root.classList.contains('has-hero-window'))return heroEnd-scrollY>=vh*1.02;
    var p=scrollY/Math.max(1,heroEnd-vh);
    return p>.5&&p<.66;
  }
  function inAir(){
    if(!root.classList.contains('has-hero-window'))return false;
    return scrollY/Math.max(1,heroEnd-vh)<.58;
  }

  function resize(){
    block=window.innerWidth<700?3:(tier()==='full'?4:5);
    vh=window.innerHeight;
    root.style.setProperty('--deep-block',block+'px');
    var w=Math.max(2,Math.ceil(window.innerWidth/block)),h=Math.max(2,Math.ceil(vh/block));
    if(canvas.width!==w||canvas.height!==h){
      var wide=w!==W;
      W=w;H=h;
      canvas.width=scene.width=w;canvas.height=scene.height=h;
      ctx.imageSmoothingEnabled=false;
      gl.viewport(0,0,w,h);
      resizeField();
      if(wide){
        city.screen=null;
        paintCity();
        whale.frames=[];
        later(function(){paintWhale(clamp(Math.round(W*.44),84,176));dirty=true;wake();});
      }
    }
    stockSchool();
    if(!jellies.length||(jellies.length>6)!==(tier()==='full'))stockJellies();
    copyNodes=[];
    stale=true;dirty=true;
  }

  /* The station and its train (station.js) are drawn on this layer too, so the same light falls on them. */
  var guest=null,scenery={deposit:deposit};
  function view(dt,air){
    scenery.W=W;scenery.H=H;scenery.block=block;scenery.vh=vh;scenery.dt=dt;scenery.time=time;scenery.air=air;scenery.z=z;scenery.night=night;
    return scenery;
  }

  function draw(dt){
    /* sprites */
    ctx.clearRect(0,0,W,H);
    var air=inAir();
    if(!air)drawCity(dt);
    if(guest)guest('back',ctx,view(dt,air));
    if(!air){
      drawWhale(dt);
      drawJellies(dt);
    }
    if(guest)guest('front',ctx,view(dt,air));
    if(!air){
      drawSchool();
      drawKelp();
    }
    gl.activeTexture(gl.TEXTURE0);
    gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,scene);
    /* light field */
    for(var i=0;i<glow.length;i++){fieldBytes[i*2]=glow[i]*255;fieldBytes[i*2+1]=copy[i]*255;}
    gl.activeTexture(gl.TEXTURE1);
    gl.texImage2D(gl.TEXTURE_2D,0,gl.LUMINANCE_ALPHA,GW,GH,0,gl.LUMINANCE_ALPHA,gl.UNSIGNED_BYTE,fieldBytes);
    /* light */
    gl.uniform2f(U.uRes,W,H);
    gl.uniform1f(U.uT,time);
    gl.uniform1f(U.uS,scrollY/Math.max(1,vh));
    gl.uniform1f(U.uSurf,Math.max(0,scrollY-diveEnd)/Math.max(1,vh));
    gl.uniform2f(U.uGust,gustX,gust);
    gl.uniform1f(U.uAir,air?1:0);
    gl.uniform1f(U.uNight,night);
    gl.uniform1f(U.uRush,rush);
    gl.uniform3fv(U.uTop,look.top);gl.uniform3fv(U.uBot,look.bot);gl.uniform3fv(U.uRay,look.ray);gl.uniform3fv(U.uGlow,look.glow);gl.uniform3fv(U.uLine,look.line);
    gl.uniform1f(U.uBio,look.bio);gl.uniform1f(U.uAmb,look.amb);
    var lamp=riding&&riding.light;
    gl.uniform2f(U.uP,lamp?lamp.x:pointer.x,lamp?lamp.y:pointer.y);gl.uniform1f(U.uPk,lamp?1.5:pointer.k);
    packPings();
    gl.uniform4fv(U.uPing,pingData);
    gl.drawArrays(gl.TRIANGLES,0,3);
  }

  function step(dt){
    var shift=(scrollY-lastScroll)/block;
    lastScroll=scrollY;
    if(stale)measure();
    z=depthAt(scrollY);
    night+=(nightTarget-night)*(dt?1-Math.exp(-dt*3):1);
    applyDepth();
    tintLines(dt);
    /* pointer, in blocks */
    var px=pointer.sx/block,py=pointer.sy/block;
    if(dt){
      var mx=px-pointer.px,my=py-pointer.py,dist=Math.sqrt(mx*mx+my*my);
      pointer.speed+=(dist/dt-pointer.speed)*Math.min(1,dt*12);
      if(pointer.live&&dist>.4&&dist<W*.6){
        var hops=Math.min(12,Math.ceil(dist/4));
        for(var i=1;i<=hops;i++)deposit(pointer.px+mx*i/hops,pointer.py+my*i/hops,8.5,clamp(dist*.028,.05,.3));
      }
      pointer.k+=((pointer.live?1:0)-pointer.k)*Math.min(1,dt*4);
    }
    pointer.px=pointer.x=px;pointer.py=pointer.y=py;
    var rushTarget=dt?clamp(shift/dt/H/5,-1,1):0;
    if(Math.abs(rushTarget)<.06)rushTarget=0;
    rush+=(rushTarget-rush)*(dt?Math.min(1,dt*9):1);
    if(Math.abs(rush)<.012)rush=0;
    if(time-copyAt>.09||copyAt>time||!dt){copyAt=time;readCopy();}
    if(dt){
      stepField(dt,shift*.62);
      stepSchool(dt,shift);
      drift*=Math.exp(-dt*2.6);
      gust=clamp(drift/26,-1,1);
      if(Math.abs(gust)<.03)gust=0;
      gustX=(gustX-drift*dt*9)%8192;
      offerHints();
    }else if(!animated()){
      /* a still frame keeps no half-finished motion: no rings, no streaks, no trails */
      gust=drift=0;pings=[];glow.fill(0);
      placeSchool();
    }
  }

  function frame(now){
    frameId=0;
    if(lost||document.hidden)return;
    var live=animated();
    if(!live&&!dirty)return;
    frameId=requestAnimationFrame(frame);
    var dt=last?Math.min(.12,(now-last)/1000):0;
    /* Full draws about 30 frames a second, and every frame while the page scrolls; Lite about 20. */
    owed+=dt;last=now;
    var beat=tier()==='full'?(riding||now-scrolledAt<180?1/70:1/31):1/21;
    if(live&&owed<beat&&!dirty)return;
    if(!dirty&&(covered()||document.body.classList.contains('lightbox-open'))){owed=0;lastScroll=scrollY;return;}
    var span=live?Math.min(.1,owed):0;
    owed=0;
    time+=span;
    step(span);
    draw(span);
    dirty=false;
  }
  function wake(){
    if(!frameId&&!lost){last=0;frameId=requestAnimationFrame(frame);}
  }

  var scrolledAt=-1e4;
  window.addEventListener('scroll',function(){
    scrollY=window.scrollY;scrolledAt=performance.now();
    if(!animated())dirty=true;
    wake();
  },{passive:true});
  var resizeTimer=0;
  window.addEventListener('resize',function(){
    window.clearTimeout(resizeTimer);
    resizeTimer=window.setTimeout(function(){resize();wake();},100);
  });
  if('ResizeObserver' in window)new ResizeObserver(function(){stale=true;copyNodes=[];if(!animated())dirty=true;wake();}).observe(document.body);
  document.addEventListener('visibilitychange',function(){if(!document.hidden)wake();});
  canvas.addEventListener('webglcontextlost',function(event){event.preventDefault();lost=true;root.classList.remove('has-sky');});
  if(siteMotion&&siteMotion.subscribe)siteMotion.subscribe(function(){
    if((tier()==='full')!==(block===4)||!W)resize();
    dirty=true;wake();
  });
  if(reduceQuery.addEventListener)reduceQuery.addEventListener('change',function(){resize();wake();});

  document.body.insertBefore(canvas,document.body.firstChild);
  root.classList.add('has-sky');
  resize();
  wake();

  window.siteOcean={
    isActive:function(){return !lost;},
    ping:function(clientX,clientY,strength){ping(clientX/block,clientY/block,strength||1);},
    /* A sideways push on everything that swims; the work stage calls it while it changes project. */
    current:function(amount){drift=clamp(drift+amount,-40,40);wake();},
    /* The station: fn(layer,ctx,view) paints on the sprite canvas, behind and in front of the creatures. */
    dock:function(fn){guest=fn||null;stale=true;dirty=true;wake();},
    /* The last train on its way up: {lead(time,out)} is where it is, and the school follows. */
    ride:function(train){riding=train||null;copyAt=-1;wake();},
    deposit:function(x,y,radius,amount){deposit(x,y,radius,amount);},
    painter:painter,
    refresh:function(){dirty=true;wake();},
    setNight:function(on){nightTarget=on?1:0;if(!animated()){night=nightTarget;dirty=true;}wake();},
    isNight:function(){return nightTarget===1;},
    debug:function(){return {W:W,H:H,block:block,z:+z.toFixed(2),fish:school.length,over:school.filter(function(f){return copyAtBlock(f.x,f.y)>.5;}).length,lit:city.lit,windows:city.windows.length,tier:tier(),animated:animated(),running:!!frameId,time:+time.toFixed(1),covered:covered(),air:inAir(),marks:marks.map(Math.round)};}
  };
})();
