// A static photographic exposure under a small time-dependent layer.
// The same parametric streams guide dust, highlights and passing meteors.
(() => {
 'use strict';
 const sky=document.getElementById('sky'),ctx=sky.getContext('2d',{alpha:true});
 const field=document.createElement('canvas'),paper=field.getContext('2d');
 field.id='deep';field.setAttribute('aria-hidden','true');sky.before(field);
 const TAU=Math.PI*2, sin=Math.sin,cos=Math.cos;
 let w,h,dpr,small,s=1,seed=137,t=0,prior=0,last=0,raf=0,sleeping=false,still=false,resizeFrame=0;
 let streams=[],motes=[],nova=[],stars=[],wakes=[],lit=null,light=0,px=-900,py=-900;
 let glow,dx=0,dy=0,pressure=0,thin=1,checks=0,cost=0;
 const rand=()=>((seed=(1664525*seed+1013904223)>>>0)/4294967296);
 const spread=()=>rand()+rand()+rand()+rand()-2;
 const clamp=(v,a,b)=>Math.min(b,Math.max(a,v));
 const colors=['#81c9ff','#639dff','#d2ddff','#f1edff','#ffcb92','#fff5de','#c8a3ff','#a1ffeb'];
 function sprite(hex,spiked=false){
   const off=document.createElement('canvas');off.width=off.height=96;
   const c=off.getContext('2d'),g=c.createRadialGradient(48,48,0,48,48,48);
   for(const [p,a] of [[0,'ff'],[.044,'fe'],[.105,'81'],[.23,'38'],[.51,'12'],[1,'00']])g.addColorStop(p,hex+a);
   c.fillStyle=g;c.fillRect(0,0,96,96);
   if(spiked){
     c.fillStyle='#fffce7e3';c.beginPath();c.moveTo(48,6);
     for(let i=0;i<4;i++){c.quadraticCurveTo(49,47,82,48);c.translate(48,48);c.rotate(Math.PI/2);c.translate(-48,-48)}
     c.fill();
   }
   return off;
 }
 const halos=colors.map(c=>sprite(c)),flares=colors.map(c=>sprite(c,true));
 function glowAt(c,im,x,y,r,alpha){
   c.globalAlpha=clamp(alpha,0,1);c.drawImage(im,x-r,y-r,2*r,2*r);
 }
 function haze(x,y,rx,ry,angle,color,opacity){
   paper.save();paper.translate(x*w,y*h);paper.rotate(angle);paper.scale(rx*w,ry*h);
   const g=paper.createRadialGradient(0,0,0,0,0,1);
   for(const [pos,a] of [[0,'f5'],[.27,'bd'],[.59,'54'],[1,'00']])g.addColorStop(pos,color+a);
   paper.globalAlpha=opacity;paper.fillStyle=g;paper.fillRect(-1,-1,2,2);paper.restore();
 }
 // Arc length lookup tables keep orbital velocity independent of the canvas.
 function rail(points,palette,width,density,direction){
   const path=[],dist=[0];let len=0;
   for(let k=0;k<points.length-1;k+=3){
     const [a,b,c,d]=points.slice(k,k+4);
     for(let j=k?1:0;j<=220;j++){
       const q=j/220,v=1-q;
       const f=i=>a[i]*v*v*v+b[i]*3*q*v*v+c[i]*3*q*q*v+d[i]*q*q*q;
       const x=f(0)*w,y=f(1)*h;
       if(path.length){const p=path[path.length-1];len+=Math.hypot(x-p.x,y-p.y);dist.push(len)}
       path.push({x,y});
     }
   }
   const count=Math.ceil(len/1.25),line=[];
   for(let i=0,j=1;i<=count;i++){
     const d=i*len/count;
     while(dist[j]<d&&j<dist.length-1)j++;
     const p=path[j-1],q=path[j],mix=(d-dist[j-1])/(dist[j]-dist[j-1]);
     const a=Math.atan2(q.y-p.y,q.x-p.x);
     const u=i/count;
     line.push({x:p.x+(q.x-p.x)*mix,y:p.y+(q.y-p.y)*mix,nx:-sin(a),ny:cos(a),
       depth:width*s*(.62+.31*sin(u*17)+.17*cos(u*12)),puff:.6+.4*sin(u*28+1)*sin(u*7.6)});
   }
   streams.push({line,count,len,palette,density,direction});
 }
 function night(){
   seed=137;stars=[];motes=[];streams=[];nova=[];wakes=[];
   paper.setTransform(dpr,0,0,dpr,0,0);
   paper.clearRect(0,0,w,h);
   paper.globalCompositeOperation='lighter';
   haze(.13,.37,.51,.28,-.26,'#1857ac',.37);
   haze(.68,.34,.58,.28,-.42,'#563794',.34);
   haze(.59,.51,.34,.56,.85,'#502e54',.28);
   haze(.43,.88,.57,.185,-.13,'#073464',.31);
   haze(.53,.2,.42,.27,-.03,'#1b3480',.22);
   if(!small){
     rail([[-.07,.605],[.056,.228],[.189,.17],[.305,.374],[.481,.7],[.763,.446],[.88,.244],[.965,.102],[1.03,.193],[1.076,.37]],[0,1,2,3],53,.98,1);
     rail([[-.12,.055],[.11,.19],[.045,.76],[.46,.695],[.77,.65],[.929,.64],[1.09,.28]],[2,6,3,5],27,.46,1);
     rail([[-.05,.75],[.225,.83],[.343,.245],[.617,.365],[.8,.434],[.86,.695],[1.08,.633]],[4,5,4,6],23,.55,-1);
     rail([[-.06,1.07],[.096,.83],[.177,1.02],[.454,.965],[.686,.921],[.947,.763],[1.11,.906]],[1,2,0,3],35,.32,-1);
   }else{
     rail([[-.07,.104],[.428,.411],[.76,.192],[1.09,.31]],[2,0,3,6],29,.8,-1);
     rail([[.7,-.08],[1.34,.125],[.776,.421],[.344,.558],[-.186,.731],[.14,.885],[.87,1.09]],[4,2,5,6],22,.49,1);
     rail([[-.14,.408],[.25,.746],[.747,.91],[1.15,.716]],[1,2,0,3],34,.63,1);
   }
   for(const r of streams){
     const {line,count,len,density,palette}=r;
     const n=Math.floor(len*12.5*density*s);
     // Thin neighbouring filaments follow the same current but diverge at the bends.
     for(let k=0;k<18;k++){
       paper.beginPath();
       const offset=spread()*.86,swirl=rand()*TAU;
       for(let j=0;j<=count;j+=4){
         const a=line[j],u=j/count,v=(offset+.24*sin(swirl+u*16)+.1*sin(swirl*3-u*22))*a.depth;
         paper.lineTo(a.x+v*a.nx,a.y+v*a.ny);
       }
       paper.strokeStyle=palette[k%palette.length]===4?'#f5bb90':colors[palette[k%palette.length]];
       paper.globalAlpha=density*(k===1?.45:.033+.07*rand());
       paper.lineWidth=(k===1?.7:.28+rand()*.45)*s;paper.stroke();
     }
     for(let j=0;j<n;j++){
       const u=rand(),a=line[Math.floor(u*count)];
       const g=spread(),broad=rand()<.18;
       const v=a.depth*(g*(broad?2:.19+rand()**3*1.1)+.13*sin(u*31));
       const x=a.x+v*a.nx,y=a.y+v*a.ny;
       const color=palette[Math.floor(rand()*palette.length)];
       const z=rand()**5,k=(.38+z*1.16)*s;
       const beam=clamp(density*(.24+rand()*.85)*a.puff,0,1);
       if(j%7===0)glowAt(paper,halos[color],x,y,(13+rand()*74)*s,.025*beam);
       paper.fillStyle=colors[color];paper.globalAlpha=beam*(broad?.64:1);
       paper.fillRect(x,y,k,k);
     }
     const liveCount=Math.round(len*.5*density);
     for(let j=0;j<liveCount;j++){
       const z=rand(),c=palette[Math.floor(rand()*palette.length)];
       motes.push({r,u:rand(),drift:r.direction*(8+z*z*30)*s/len,offset:spread()*.66,
         k:(.32+z*z*1.48)*s,c,phi:rand()*TAU,f:.6+rand()*.85,hot:rand()>.934});
     }
   }
   const amount=clamp(w*h/164,1850,12800);
   for(let i=0;i<amount;i++){
     const x=rand()*w,y=rand()*h,z=rand()**9,c=[0,2,2,3,4,5,6][Math.floor(rand()*7)];
     const k=(.34+z*1.26)*s;
     if(i%23===0){stars.push({x,y,c,k:k*1.25,phi:rand()*TAU,rate:.35+1.22*rand()});continue}
     paper.globalAlpha=(.14+rand()*.57)*(.5+.5*z);paper.fillStyle=colors[c];
     paper.fillRect(x,y,k,k);
     if(z>.88&&rand()>.52)glowAt(paper,halos[c],x,y,k*5,.25);
   }
   const pins=small?[[.123,.3,11,4],[.86,.258,12,0],[.376,.644,10,6],[.816,.803,12,4],[.91,.12,7,0],[.15,.913,9,0]]:[[.11,.265,21,0],[.268,.296,12,4],[.82,.315,22,4],[.912,.215,14,6],[.757,.12,9,0],[.048,.59,13,4],[.942,.68,14,0],[.33,.855,13,2],[.66,.942,11,4],[.293,.087,9,5],[.665,.296,11,6],[.15,.9,12,0]];
   for(const [x,y,r,c] of pins)nova.push({x:x*w,y:y*h,r:r*s,c,phase:rand()*TAU});
   // A quiet patch behind the type lets the brightest particles sit around its edges.
   paper.globalCompositeOperation='source-over';
   if(!small){haze(.5,.192,.285,.21,0,'#080e28',.45);haze(.5,.832,.69,.115,0,'#05081d',.75)}
   else haze(.666,.55,.46,.375,0,'#04091e',.64);
   paper.globalAlpha=1;
 }
 function frame(){
   ctx.clearRect(0,0,w,h);
   ctx.globalCompositeOperation='lighter';
   for(let i=0;i<motes.length;i+=thin){
     const m=motes[i],a=m.r.line[Math.floor((m.u+t*m.drift+128)%1*m.r.count)];
     const q=t*m.f+m.phi,ds=a.depth*(m.offset+.24*sin(q));
     let x=a.x+ds*a.nx,y=a.y+ds*a.ny;
     const rx=x-px,ry=y-py,u=rx*rx+ry*ry;
     if(pressure>.01&&u<23500){const f=(1-u/23500)**2*pressure;x+=(ry*.54-rx*.42)*f;y+=(-rx*.52-ry*.42)*f}
     const k=m.k,alpha=.49+.41*sin(q*1.74);
     if(m.hot)glowAt(ctx,halos[m.c],x,y,k*7,alpha*.69);
     ctx.globalAlpha=alpha;ctx.fillStyle=colors[m.c];ctx.fillRect(x,y,k,k);
   }
   for(const p of stars){
     const k=p.k,a=.46+.39*sin(p.phi+t*p.rate);
     ctx.globalAlpha=a;ctx.fillStyle=colors[p.c];ctx.fillRect(p.x+dx,p.y+dy,k,k);
     if(k>1.35)glowAt(ctx,halos[p.c],p.x+dx,p.y+dy,k*6,a*.64);
   }
   for(const p of nova){
     const q=.8+.2*cos(t*1.55+p.phase);
     glowAt(ctx,halos[p.c],p.x+dx,p.y+dy,p.r*2.6,q*.52);
     glowAt(ctx,flares[p.c],p.x+dx,p.y+dy,p.r*q,q);
   }
   for(let j=0;j<3;j++){
     const u=(t*.123+j*.334+.044)%1;
     if(u>.264)continue;
     const r=streams[(j+1)%streams.length],x=u/.264,fade=Math.sin(x*Math.PI)*.9;
     for(let k=0;k<55;k++){
       const a=r.line[Math.floor((.1+j*.16+x*.31-k*.0009)*r.count)];
       glowAt(ctx,halos[r.palette[0]],a.x,a.y,k?4.6:27*s,fade*(1-k/55)**2*(k?.47:.9));
     }
   }
   if(lit&&light>.001){
     const {x,y,r,color}=lit;
     const z=clamp(r/160,.65,1.55);
     // A second, slightly eccentric groove runs just outside the exposed rim.
     for(let j=0;j<460;j+=thin){
       const u=(j*.618033989+t*(.22+.02*(j%5)))%1;
       const phi=-1.4+u*2.79;
       const wav=sin(j*73.7+2*t);
       const band=r*(.777+.04*wav+.139*sin(j*2.92)**9+.03*sin(phi*7.3+t*2));
       const a=x+r*.477+band*cos(phi),b=y+band*sin(phi);
       const alpha=light*(.7+.3*sin(j*7.1+2*t))*sin(Math.PI*u);
       const k=(1.33+.76*sin(j*5.12))*z;
       if(j%3===0)glowAt(ctx,glow,a,b,9*k,alpha*.89);
       ctx.globalAlpha=alpha;ctx.fillStyle=color;ctx.fillRect(a,b,k,k);
     }
     for(let j=0;j<34;j++){
       const u=(j*.618+t*(.22+.015*(j%5)))%1,offset=cos(j*35.6+u*1.53);
       const a=x+r*(.29+.77*offset),b=y-r*(.63+u*.68-.06*sin(j*1.6));
       glowAt(ctx,glow,a,b,z*(10+j%8),light*sin(Math.PI*u)*.95);
     }
   }
   for(let j=wakes.length-1;j>=0;j--){
     const p=wakes[j],life=(t-p.start)/p.duration;
     if(life>=1){wakes.splice(j,1);continue}
     const length=(1-(1-life)**3)*p.v,angle=p.phi+life*p.spin;
     const x=p.x+length*cos(angle),y=p.y+length*sin(angle)+life*life*18;
     glowAt(ctx,halos[p.c],x,y,p.r*s,(1-life)**1.65);
   }
   ctx.globalAlpha=1;
 }
 function run(now){
   raf=0;if(still||sleeping)return;
   const elapsed=now-prior;
   if(elapsed<29){raf=requestAnimationFrame(run);return}
   const dt=Math.min(65,elapsed)*.001;
   prior=now;t+=dt;
   pressure*=Math.exp(-dt*1.31);
   dx+=((px>=0?px/w-.5:0)*13-dx)*dt*2;dy+=((py>=0?py/h-.5:0)*10-dy)*dt*2;
   light+=((lit?.on?1:0)-light)*dt*5;
   const start=performance.now();frame();
   cost+=performance.now()-start;
   if(++checks===48){thin=cost/48>8?Math.min(3,thin+1):thin;checks=0;cost=0}
   raf=requestAnimationFrame(run);
 }
 function resize(){
   resizeFrame=0;
   const box=sky.getBoundingClientRect();
   w=box.width;h=box.height;
   dpr=Math.min(2,window.devicePixelRatio||1,Math.sqrt(3600000/Math.max(1,w*h)));
   s=clamp(Math.sqrt(w*h/1250000),.83,1.5);
   small=w<550||w<781&&h>w;thin=small?2:1;
   field.width=sky.width=Math.round(w*dpr);field.height=sky.height=Math.round(h*dpr);
   ctx.setTransform(dpr,0,0,dpr,0,0);
   night();frame();
 }
 function pause(quiet,hidden){
   still=quiet;sleeping=hidden;
   if(raf)cancelAnimationFrame(raf);raf=0;
   if(still||sleeping){wakes=[];pressure=0;light=0;if(!sleeping)frame();return}
   prior=performance.now();raf=requestAnimationFrame(run);
 }
 function emit(x,y,n,push){
   if(still||sleeping)return;
   for(let j=0;j<n;j++){
     wakes.push({x,y,start:t,duration:push?.57+rand()*.84:.36+rand()*.45,phi:rand()*TAU,spin:spread()*.7,
       v:(push?48+rand()*204:5+rand()*29)*s,c:[0,2,4,5][j%4],r:2+rand()*(push?15:10)});
   }
   if(wakes.length>430)wakes.splice(0,wakes.length-430);
 }
 document.addEventListener('pointermove',e=>{
   if(still||sleeping)return;
   const dist=Math.hypot(px-e.clientX,py-e.clientY);
   px=e.clientX;py=e.clientY;pressure=Math.min(1,pressure+dist*.028);
   if(dist>1&&t!==last){emit(px,py,Math.min(7,1+Math.ceil(dist*.12)),false);last=t}
 },{passive:true});
 document.addEventListener('pointerleave',()=>{px=py=-900});
 window.addEventListener('resize',()=>{if(!resizeFrame)resizeFrame=requestAnimationFrame(resize)});
 resize();
 // The runout groove breaks into a fleeting corona on the opening iris.
 // This small transient layer is separate from the paused lobby.
 function iris(parent,x,y,color,size){
   const canvas=document.createElement('canvas');
   canvas.className='ignition';canvas.setAttribute('aria-hidden','true');
   canvas.width=w;canvas.height=h;parent.append(canvas);
   const c=canvas.getContext('2d'),spriteA=sprite(color),start=performance.now();
   const rows=Array.from({length:small?125:320},(_,j)=>[rand()*TAU,.3+rand()*.7,2+rand()**3*12,spread()*.49,j%4?spriteA:halos[5]]);
   function expose(time){
     const f=clamp((time-start)/560,0,1);
     if(f>=1||!parent.open||document.hidden){canvas.remove();return}
     c.clearRect(0,0,w,h);c.globalCompositeOperation='lighter';
     const d=Math.max(32,size*.22)+(.57*(w+h))*(1-(1-f)**2);
     glowAt(c,spriteA,x,y,d*1.2,.52*(1-f)**2);
     for(const [a,v,z,offset,im] of rows){
       const phi=a+offset*(f-.6),ds=d*v;
       glowAt(c,im,x+cos(phi)*ds,y+sin(phi)*ds,z*(1-f*.6),.85*(1-f)**2);
     }
     requestAnimationFrame(expose);
   }
   expose(start);
 }
 window.starfield={pause,iris,light(box,color){
   if(!box){if(lit)lit.on=false;return}
   lit={x:box.left+box.width*.5,y:box.top+box.height*.5,r:box.width*.643,color,on:true};
   glow=sprite(color);light=.12;
 },burst(x,y){emit(x,y,180,true)}};
})();
