// التأثيرات: ريح، تضاريس بضجيج وتآكل، انعكاسات، ضباب حجمي، أشعة الشمس، برق، ضبابية الحركة، جسيمات على معالج الرسوميات
let SUN={x:0,y:0,day:true};
const fxOn=()=>save.fx!==false;
const wind=s=>(Math.sin(clock*1.7+s)*.6+Math.sin(clock*.53+s*.3)*.4+Math.sin(clock*4.1+s*2)*.15)*(typeof rainNow==='function'&&state==='play'&&mode==='open'&&rainNow()?.12:.06);
// رسم شجرة تميل مع الريح وقاعدتها ثابتة
function swayDraw(g,img,bx,by,w,h,seed,type){if(type==='rock'){g.drawImage(img,bx-w/2,by-h*.958,w,h);return}
 g.save();g.translate(bx,by);g.transform(1,0,-wind(seed)*(type==='cactus'?.25:1),1,0,0);g.drawImage(img,-w/2,-h*.958,w,h);g.restore()}

// ---------- تضاريس: ضجيج متعدد الطبقات ثم تآكل حراري ----------
const TER={};
function terrain(seed,jag){const key=seed.toFixed(2)+':'+jag.toFixed(2);if(TER[key])return TER[key];
 const N=400,a=new Float32Array(N);
 const noise=(x,per,o)=>{const i=Math.floor(x),f=x-i,u=f*f*(3-2*f),v=k=>hash(((k%per)+per)%per+o*57.3+seed*13.7);return v(i)*(1-u)+v(i+1)*u};
 for(let i=0;i<N;i++){let amp=1,per=5,h=0;for(let o=0;o<6;o++){const n=noise(i/N*per,per,o),ridged=1-Math.abs(n*2-1);h+=amp*(ridged*Math.min(1,jag)+n*(1-Math.min(1,jag)));amp*=.34+.16*Math.min(1.4,jag);per*=2}a[i]=h}
 for(let it=0;it<14;it++)for(let i=0;i<N;i++){const j=(i+(it&1?1:N-1))%N,d=a[i]-a[j];if(d>.028){const m=(d-.028)*.35;a[i]-=m;a[j]+=m}}
 let lo=1e9,hi=-1e9;for(const v of a){lo=Math.min(lo,v);hi=Math.max(hi,v)}for(let i=0;i<N;i++)a[i]=(a[i]-lo)/(hi-lo||1)*1.8-.9;
 return TER[key]=a}

// ---------- خامة لامعة (PBR مبسّطة): انعكاس السماء على الدهان ولمعة الشمس ----------
const GLOSS={};
function glossy(i,hue){const src=sprite(i,hue);if(!fxOn()||!(src.complete===undefined||src.complete)||!src.width)return src;
 const key=i+':'+(hue||0),b=Math.round(SK.p*12)%12;let c=GLOSS[key];if(c&&c.b===b)return c.cv;
 const cv2=c?c.cv:document.createElement('canvas');cv2.width=src.width;cv2.height=src.height;const q=cv2.getContext('2d'),w=cv2.width,h=cv2.height;q.drawImage(src,0,0);
 q.globalCompositeOperation='source-atop';const gr=q.createLinearGradient(0,0,0,h);gr.addColorStop(0,SK.top+'55');gr.addColorStop(.3,'#ffffff30');gr.addColorStop(.47,SK.low+'70');gr.addColorStop(.53,'#00000000');gr.addColorStop(1,'#00000066');q.fillStyle=gr;q.fillRect(0,0,w,h);
 const s=q.createLinearGradient(w*.2,0,w*.55,h);s.addColorStop(.35,'#ffffff00');s.addColorStop(.5,'#ffffff42');s.addColorStop(.56,'#ffffff00');q.fillStyle=s;q.fillRect(0,0,w,h);
 GLOSS[key]={b,cv:cv2};return cv2}

// ---------- انعكاس مرآوي على الأرض المبللة مع تموّج ----------
function ripple(src,hy,top,bottom,alpha){if(!src)return;const s=src.width/W,step=4;g.save();g.globalAlpha=alpha;
 for(let y=top;y<bottom;y+=step){const sy=2*hy-y-step;if(sy<0)break;const k=(y-hy)/(H-hy),off=Math.sin(y*.21+clock*5.5)*(1.5+k*9)+Math.sin(y*.063-clock*2.7)*(1+k*5);
  g.drawImage(src,0,sy*s,src.width,step*s,off-12,y,W+24,step+1)}g.restore()}

// ---------- ضباب حجمي: طبقات من سحب ضجيج تنجرف ----------
function fogSprite(col){return once('fog'+col,()=>canvas(512,128,1,q=>{for(let i=0;i<90;i++){const x=hash(i)*512,y=34+hash(i+31)*60,r=18+hash(i+7)*34;for(const dx of [-512,0,512]){const gr=q.createRadialGradient(x+dx,y,1,x+dx,y,r);gr.addColorStop(0,col+'30');gr.addColorStop(1,col+'00');q.fillStyle=gr;q.fillRect(x+dx-r,y-r,r*2,r*2)}}}))}
const fogAmount=rain=>{const p=SK.p,dawn=Math.max(0,1-Math.min(Math.abs(p),Math.abs(p-1),Math.abs(p-.06))/.14);return Math.min(1,.14+dawn*.55+clamp(SK.dark,0,.46)*.45+(rain?.4:0))};
function fog(y,h,rain,speed,alpha=1){if(!fxOn())return;const img=fogSprite(SK.dark>.3?'#5a6da8':rain?'#aebccf':'#f2ddd0');g.save();g.globalAlpha=fogAmount(rain)*alpha;
 const off=(((clock*speed+car.d*speed*.12)%512)+512)%512;for(let x=-off;x<W;x+=512)g.drawImage(img,x,y,513,h);g.restore()}

// ---------- أشعة الشمس: تمويه شعاعي لأسطع ما في السماء ----------
let rayA,rayB,rayTick=0;
function godRays(){if(!fxOn()||!BG||SK.dark>.34)return;const w=240,h=Math.max(1,Math.round(w*BG.height/BG.width)),k=w/W,sx=SUN.x*k,sy=SUN.y*k;
 if(!rayA||rayA.height!==h){rayA=document.createElement('canvas');rayB=document.createElement('canvas');rayA.width=rayB.width=w;rayA.height=rayB.height=h;rayTick=0}
 if(rayTick++%3===0){const a=rayA.getContext('2d'),b=rayB.getContext('2d');a.globalCompositeOperation='source-over';a.drawImage(BG,0,0,w,h);
  a.globalCompositeOperation='multiply';a.drawImage(rayA,0,0);a.drawImage(rayA,0,0);
  const m=a.createRadialGradient(sx,sy,2,sx,sy,w*.3);m.addColorStop(0,'#fff');m.addColorStop(1,'#000');a.fillStyle=m;a.fillRect(0,0,w,h);
  b.globalCompositeOperation='source-over';b.fillStyle='#000';b.fillRect(0,0,w,h);b.globalCompositeOperation='lighter';
  for(let i=1;i<=12;i++){const z=1+i*i*.011+i*.03;b.globalAlpha=.2*(1-i/14);b.drawImage(rayA,sx-sx*z,sy-sy*z,w*z,h*z)}b.globalAlpha=1}
 g.save();g.globalCompositeOperation='lighter';g.globalAlpha=SUN.day?.75:.25;g.drawImage(rayB,0,0,W,BG.height*W/BG.width);g.restore()}

// ---------- برق مولّد إجرائيًا ----------
let bolt=null,flashL=0,nextBolt=3;
function makeBolt(x0,y0,x1,y1,rough,depth,out,width){let pts=[[x0,y0],[x1,y1]];
 for(let l=0,off=rough;l<depth;l++,off*=.55){const n=[pts[0]];for(let i=1;i<pts.length;i++){const a=pts[i-1],b=pts[i];n.push([(a[0]+b[0])/2+(Math.random()-.5)*off,(a[1]+b[1])/2+(Math.random()-.5)*off*.35],b)}pts=n}
 out.push({pts,width});if(width>1.4)for(let i=4;i<pts.length-4;i+=5)if(Math.random()<.22){const p=pts[i];makeBolt(p[0],p[1],p[0]+(Math.random()-.5)*220,p[1]+40+Math.random()*100,rough*.45,4,out,width*.4)}}
function lightning(rain,hy){if(!rain){bolt=null;flashL=0;return}
 if(!paused&&(clock>nextBolt||nextBolt-clock>20)){const x=W*(.12+Math.random()*.76),lines=[];makeBolt(x,30,x+(Math.random()-.5)*260,hy-6,120,6,lines,3.2);bolt={lines,t:clock};flashL=1;nextBolt=clock+5+Math.random()*9;
  setTimeout(()=>{burst(1.5,70,1.3);burst(.8,160,.7);setTimeout(()=>burst(1.8,55,.9),260)},250+Math.random()*700)}
 if(!bolt)return;const age=clock-bolt.t;if(age>.5){bolt=null;flashL=0;return}
 flashL=age<.08?1:age<.14?.2:age<.22?.7:Math.max(0,(.5-age)*1.5);
 g.save();g.globalCompositeOperation='lighter';g.fillStyle=`rgba(150,175,255,${flashL*.28})`;g.fillRect(0,0,W,H);g.globalAlpha=flashL;g.lineCap='round';
 for(const l of bolt.lines){g.beginPath();for(const p of l.pts)g.lineTo(p[0],p[1]);g.strokeStyle='rgba(120,150,255,.35)';g.lineWidth=l.width*4;g.stroke();g.strokeStyle='#fff';g.lineWidth=l.width*.8;g.stroke()}
 g.restore()}

// ---------- ضبابية الحركة عند السرعة (الوسط يبقى واضحًا) ----------
let blurC,blurN=0;
function motionBlur(vx,vy,v){const a=clamp((v-14)/34,0,1)+(car.boost>0?.4:0);if(!fxOn()||a<=0||paused)return;
 const bw=320,bh=Math.round(bw*cv.height/cv.width);if(!blurC||blurC.height!==bh){blurC=document.createElement('canvas');blurC.width=bw;blurC.height=bh;blurN=0}
 if(blurN++%2===0)blurC.getContext('2d').drawImage(cv,0,0,bw,bh);
 g.save();g.beginPath();g.rect(0,48,W,H-48);g.ellipse(vx,vy+60,W*.27,H*.34,0,0,7,true);g.clip('evenodd');
 for(const [z,al] of [[1.025,.34],[1.065,.18]]){const s=1+(z-1)*Math.min(1.3,a);g.globalAlpha=al*Math.min(1,a);g.drawImage(blurC,vx-vx*s,vy-vy*s,W*s,H*s)}g.restore()}

// ---------- جسيمات على معالج الرسوميات (WebGL): مطر وغبار وأوراق ----------
let GPU=null,gpuFail=false;
function gpuInit(){const c=document.createElement('canvas'),gl=c.getContext('webgl',{premultipliedAlpha:true});if(!gl){gpuFail=true;return}
 const sh=(t,src)=>{const s=gl.createShader(t);gl.shaderSource(s,src);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw gl.getShaderInfoLog(s);return s},p=gl.createProgram();
 try{gl.attachShader(p,sh(gl.VERTEX_SHADER,`attribute vec4 s;uniform float t,m,v,px,vp;varying float a;varying float k;
 void main(){float depth=.25+s.z*.75;vec2 q;
  if(m<.5){q=vec2(fract(s.x+t*.05*depth-v*.002),fract(s.y+t*(1.1+depth)));gl_PointSize=px*(9.+depth*26.);a=.25+depth*.45;}
  else if(m<1.5){float life=fract(s.z+t*(.04+v*.012));vec2 d=vec2(s.x-.5,s.y-.5);q=vec2(.5,vp)+d*(.15+life*life*1.9)+vec2(sin(t*.7+s.w*20.)*.01,cos(t*.9+s.w*11.)*.01);gl_PointSize=px*(1.5+life*4.);a=life*(1.-life)*2.2;}
  else{q=vec2(fract(s.x+t*(.06+depth*.08)+v*.004*(s.x-.5)),fract(s.y+t*(.05+s.w*.07))+sin(t*2.+s.w*30.)*.03);gl_PointSize=px*(5.+depth*7.);a=.9;}
  k=s.w+t*(1.+s.w*3.);gl_Position=vec4(q.x*2.-1.,1.-q.y*2.,0,1);}`));
 gl.attachShader(p,sh(gl.FRAGMENT_SHADER,`precision mediump float;uniform float m;uniform vec3 col;varying float a;varying float k;
 void main(){vec2 c=gl_PointCoord-.5;float al;vec3 rgb=col;
  if(m<.5){float x=c.x+c.y*.22;al=a*smoothstep(.07,0.,abs(x))*smoothstep(.5,.1,abs(c.y));}
  else if(m<1.5){al=a*smoothstep(.5,.05,length(c))*.7;}
  else{float an=k*3.;vec2 r=vec2(c.x*cos(an)-c.y*sin(an),c.x*sin(an)+c.y*cos(an));al=a*step(length(r*vec2(1.,2.4)),.45);rgb=mix(col,vec3(.75,.55,.18),fract(k*.13));}
  gl_FragColor=vec4(rgb*al,al);}`));}catch(e){gpuFail=true;return}
 gl.linkProgram(p);gl.useProgram(p);const n=2600,d=new Float32Array(n*4);for(let i=0;i<d.length;i++)d[i]=Math.random();
 const b=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.bufferData(gl.ARRAY_BUFFER,d,gl.STATIC_DRAW);const loc=gl.getAttribLocation(p,'s');gl.enableVertexAttribArray(loc);gl.vertexAttribPointer(loc,4,gl.FLOAT,false,0,0);
 gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);
 GPU={c,gl,u:Object.fromEntries(['t','m','v','px','vp','col'].map(n=>[n,gl.getUniformLocation(p,n)]))}}
function particles(rain,vanishY,R){if(!fxOn()||gpuFail)return;if(!GPU)gpuInit();if(!GPU)return;const{c,gl,u}=GPU,w=Math.round(W*.55),h=Math.round(H*.55);if(c.width!==w||c.height!==h){c.width=w;c.height=h;gl.viewport(0,0,w,h)}
 gl.clear(gl.COLOR_BUFFER_BIT);gl.uniform1f(u.t,clock%600);gl.uniform1f(u.v,car.v);gl.uniform1f(u.px,.55);gl.uniform1f(u.vp,vanishY/H);
 const draw=(m,n,col)=>{gl.uniform1f(u.m,m);gl.uniform3f(u.col,...col);gl.drawArrays(gl.POINTS,0,n)},ri=ROADS.indexOf(R);
 if(rain)draw(0,1500,[.72,.82,1]);else{draw(1,ri===3?900:260,ri===3?[.85,.66,.4]:ri===1?[.55,.42,.3]:SK.dark>.3?[.6,.75,1]:[1,.92,.7]);if(ri!==3&&SK.dark<.3)draw(2,34,[.32,.55,.2])}
 g.drawImage(c,0,0,W,H)}
