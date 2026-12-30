// الرسم: سماء تتغير مع الوقت، جبال، أشجار، طريق، أضواء
const mix=(a,b,t)=>'rgb('+[1,3,5].map(i=>Math.round(parseInt(a.substr(i,2),16)*(1-t)+parseInt(b.substr(i,2),16)*t)).join()+')';
const hexMix=(a,b,t)=>'#'+[1,3,5].map(i=>Math.round(parseInt(a.substr(i,2),16)*(1-t)+parseInt(b.substr(i,2),16)*t).toString(16).padStart(2,'0')).join('');
function canvas(w,h,s,draw){const c=document.createElement('canvas');c.width=Math.ceil(w*s);c.height=Math.ceil(h*s);const q=c.getContext('2d');q.scale(s,s);draw(q);return c}

// ---------- دورة اليوم: أربع دقائق ونصف ----------
const DAY_LEN=270;
const SKY=[ // الوقت، أعلى السماء، وسطها، الأفق، العتمة، لون الضباب
 [0,'#3b4a8c','#c9779a','#ffc27d',.20,'#d99a8c'],
 [.14,'#2a6fd1','#6fb2ee','#d6efff',0,'#b9d6ee'],
 [.40,'#2464c4','#66a9e8','#cfe9ff',0,'#b4d0ea'],
 [.52,'#31357a','#d4607a','#ffa94d',.16,'#c97878'],
 [.62,'#0b1236','#2b2f6b','#8a5a8c',.36,'#46406e'],
 [.70,'#030716','#0a1438','#24356b',.46,'#1c2850'],
 [.92,'#030716','#0a1438','#24356b',.46,'#1c2850'],
 [1,'#3b4a8c','#c9779a','#ffc27d',.20,'#d99a8c']];
function skyAt(p){let i=0;while(i<SKY.length-2&&p>SKY[i+1][0])i++;const a=SKY[i],b=SKY[i+1],t=clamp((p-a[0])/(b[0]-a[0]),0,1);
 return{p,top:hexMix(a[1],b[1],t),mid:hexMix(a[2],b[2],t),low:hexMix(a[3],b[3],t),dark:a[4]+(b[4]-a[4])*t,haze:hexMix(a[5],b[5],t)}}
let SK={p:.55,dark:.2};
const phaseNow=clk=>(clk/DAY_LEN+.47)%1;

// ---------- قطع جاهزة ترسم مرة واحدة ----------
const CACHE={};const once=(k,f)=>CACHE[k]||(CACHE[k]=f());
const TILE=1600;
// خط جبال متكرر بلا فواصل
const ridgeY=(x,seed,jag)=>{const a=terrain(seed,jag),u=((x/TILE%1)+1)%1*a.length,n=u|0;return a[n]+(a[(n+1)%a.length]-a[n])*(u-n)};
function ridge(col,haze,seed,amp,jag,snow){const h=amp*2+60;return canvas(TILE,h,1.5,q=>{
 const y=x=>amp+10-ridgeY(x,seed,jag)*amp;
 const shape=()=>{q.beginPath();q.moveTo(0,h);for(let x=0;x<=TILE;x+=4)q.lineTo(x,y(x));q.lineTo(TILE,h);q.closePath()};
 const gr=q.createLinearGradient(0,0,0,h);gr.addColorStop(0,col);gr.addColorStop(1,haze);shape();q.fillStyle=gr;q.fill();
 q.save();shape();q.clip();
 // سفوح مضيئة وأخرى في الظل
 for(let x=0;x<TILE;x+=4){const d=y(x+8)-y(x-8);q.fillStyle=d>0?`rgba(255,240,220,${Math.min(.13,d*.012)})`:`rgba(5,10,30,${Math.min(.2,-d*.018)})`;q.beginPath();q.moveTo(x,y(x));q.lineTo(x+5,y(x+4));q.lineTo(x-18,y(x)+70);q.lineTo(x-24,y(x)+70);q.fill()}
 // أخاديد التعرية على السفوح
 q.lineWidth=1.4;for(let i=0;i<46;i++){let x=hash(i*7+seed)*TILE,yy=y(x)+2;const len=14+hash(i+seed)*44;q.strokeStyle=i%3?'rgba(5,10,30,.16)':'rgba(255,240,220,.1)';q.beginPath();q.moveTo(x,yy);for(let t=0;t<len;t+=6){x+=(hash(i*31+t)-.5)*9;yy+=6;q.lineTo(x,yy)}q.stroke()}
 if(snow){q.fillStyle='#eef4ffd0';for(let x=0;x<TILE;x+=3){const d=amp*.62-y(x);if(d>0){q.fillRect(x,y(x),3.4,d*.55+hash(x)*6)}}}
 const f=q.createLinearGradient(0,h*.35,0,h);f.addColorStop(0,'rgba(0,0,0,0)');f.addColorStop(1,haze);q.fillStyle=f;q.fillRect(0,0,TILE,h);q.restore()})}
function tiled(g,img,off,y,W,w=TILE){const h=img.height/1.5;let x=-(((off%w)+w)%w);for(;x<W;x+=w)g.drawImage(img,x,y,w+.6,h)}

function cloudSprite(n,col){return canvas(260,110,1,q=>{for(let i=0;i<26;i++){const x=40+hash(n*31+i)*180,y=62-Math.sin((x-40)/180*3.14)*26*hash(n+i*7)+hash(i*3+n)*10,r=16+hash(i+n*13)*26;
 const gr=q.createRadialGradient(x,y-r*.3,1,x,y,r);gr.addColorStop(0,col+'cc');gr.addColorStop(.55,col+'66');gr.addColorStop(1,col+'00');q.fillStyle=gr;q.beginPath();q.arc(x,y,r,0,7);q.fill()}})}

// أشجار وصخور بظلال (ارتفاعها 90 وقاعدتها في الأسفل)
function deco(type,v){return canvas(80,96,3,q=>{const B=92,m=40,ball=(x,y,r,c1,c2)=>{const gr=q.createRadialGradient(x-r*.35,y-r*.4,1,x,y,r);gr.addColorStop(0,c1);gr.addColorStop(1,c2);q.fillStyle=gr;q.beginPath();q.arc(x,y,r,0,7);q.fill()};
 if(type==='pine'){q.fillStyle='#3a2a1e';q.fillRect(m-3,B-14,6,14);for(let k=0;k<6;k++){const y=B-10-k*12,w=26-k*3.4+hash(v+k)*4;
   for(const [side,c] of [[-1,'#1f5c44'],[1,'#0e3328']]){q.fillStyle=c;q.beginPath();q.moveTo(m,y-22);q.lineTo(m+side*w,y+2);for(let s=3;s>=0;s--)q.lineTo(m+side*w*s/4,y+(s%2?-3:3));q.closePath();q.fill()}}}
 else if(type==='tree'){q.strokeStyle='#4a3222';q.lineWidth=7;q.lineCap='round';q.beginPath();q.moveTo(m,B);q.lineTo(m,B-36);q.stroke();q.lineWidth=3;q.beginPath();q.moveTo(m,B-28);q.lineTo(m-13,B-46);q.moveTo(m,B-32);q.lineTo(m+12,B-48);q.stroke();
  for(let i=0;i<13;i++){const a=hash(v*9+i)*6.28,d=hash(v+i*5)*19;ball(m+Math.cos(a)*d,B-58+Math.sin(a)*d*.7,10+hash(i+v)*6,'#7cc45e','#1e4d28')}
  for(let i=0;i<60;i++){q.fillStyle=hash(i*3+v)<.5?'#a8e07a66':'#0d301a66';q.fillRect(m-26+hash(i+v*3)*52,B-78+hash(i*7+v)*40,2.5,2)}}
 else if(type==='rock'){const s=1+v*.18;q.fillStyle='#57524d';q.beginPath();q.moveTo(m-30,B);q.lineTo(m-22,B-18*s);q.lineTo(m-6,B-34*s);q.lineTo(m+12,B-28*s);q.lineTo(m+30,B-8);q.lineTo(m+33,B);q.fill();
  q.fillStyle='#8d867d';q.beginPath();q.moveTo(m-22,B-18*s);q.lineTo(m-6,B-34*s);q.lineTo(m-2,B-14);q.lineTo(m-18,B-4);q.fill();q.fillStyle='#b5ada2';q.beginPath();q.moveTo(m-6,B-34*s);q.lineTo(m+12,B-28*s);q.lineTo(m-2,B-14);q.fill()}
 else if(type==='cactus'){const arm=(x,y,w,h)=>{const gr=q.createLinearGradient(x,0,x+w,0);gr.addColorStop(0,'#2c5a32');gr.addColorStop(.4,'#6fae5c');gr.addColorStop(1,'#24482a');rr(q,x,y,w,h,w/2,gr)};
  arm(m-6,B-70-v*6,13,70+v*6);arm(m-24,B-52,10,26);q.fillStyle='#3f7a42';q.fillRect(m-18,B-32,14,8);arm(m+15,B-62,10,28);q.fillRect(m+5,B-42,14,8);
  q.fillStyle='#e8f0c8';for(let i=0;i<26;i++)q.fillRect(m-4+hash(i+v)*9,B-66+i*2.5,1,1)}
 else{for(let i=0;i<9;i++)ball(m-22+i*5.5,B-9-hash(v*5+i)*13,8+hash(i+v)*6,'#a6a95a','#4a4a24');q.strokeStyle='#c9b46a';q.lineWidth=1;for(let i=0;i<22;i++){const x=m-28+hash(i*3+v)*56;q.beginPath();q.moveTo(x,B);q.quadraticCurveTo(x+2,B-10,x+(hash(i)-.5)*14,B-14-hash(i+v)*10);q.stroke()}}})}

// ملمس سطح الطريق
function surface(n){return once('surf'+n,()=>canvas(512,160,2,q=>{const hwy=n===0;
 for(let i=0;i<(hwy?5200:3600);i++){const x=hash(i*1.7+n)*512,y=hash(i*3.1+n)*160,l=hash(i+9)<.5,s=hwy?.7+hash(i+2)*1.2:1+hash(i+2)*(n===2?4.5:2.6);
  q.fillStyle=l?`rgba(255,255,255,${hwy?.07:.11})`:`rgba(0,0,0,${hwy?.18:.2})`;q.beginPath();q.ellipse(x,y,s,s*.55,0,0,7);q.fill()}
 if(hwy){q.strokeStyle='#00000055';q.lineWidth=.8;for(let i=0;i<9;i++){let x=hash(i*11)*490,y=hash(i*17)*150;q.beginPath();q.moveTo(x,y);for(let k=0;k<5;k++){x+=4+hash(i+k)*7;y+=(hash(i*k+3)-.5)*9;q.lineTo(x,y)}q.stroke()}}}))}

// ---------- المشهد ----------
// الخلفية البعيدة ترسم بدقة أخف ثم تكبر: أسرع بكثير على الهاتف
let BG=null;
function scenery(g,W,H,ry,px,R){
 const s=Math.min(1.5,g.getTransform().a||g.getTransform().b||1),bh=ry+20,w=Math.ceil(W*s),h=Math.ceil(bh*s);
 if(!BG||BG.width!==w||BG.height!==h){BG=document.createElement('canvas');BG.width=w;BG.height=h}
 const q=BG.getContext('2d');q.setTransform(s,0,0,s,0,0);paintScene(q,W,bh,ry,px,R);g.drawImage(BG,0,0,W,bh)}
function paintScene(g,W,H,ry,px,R){
 const S=SK,ri=ROADS.indexOf(R),night=clamp(S.dark/.46,0,1),top=40;
 const sky=g.createLinearGradient(0,top,0,ry);sky.addColorStop(0,S.top);sky.addColorStop(.55,S.mid);sky.addColorStop(1,S.low);g.fillStyle=sky;g.fillRect(0,0,W,H);
 if(night>.25){g.fillStyle='#fff';for(let i=0;i<110;i++){g.globalAlpha=(night-.25)*(.35+.65*Math.abs(Math.sin(clock*1.3+i*9)));const s=hash(i+77)<.08?2.4:1.3;g.fillRect(hash(i)*W,top+hash(i+40)*(ry-top)*.75,s,s)}g.globalAlpha=1;
  const t=(clock%11)/.9;if(t<1&&night>.7){const x=W*(.2+hash(Math.floor(clock/11))*.6)+t*190,y=top+20+t*60,q=g.createLinearGradient(x-60,y-19,x,y);q.addColorStop(0,'#fff0');q.addColorStop(1,'#fff');g.strokeStyle=q;g.lineWidth=2;g.beginPath();g.moveTo(x-60,y-19);g.lineTo(x,y);g.stroke()}}
 // الشمس نهارًا والقمر ليلًا
 {const p=S.p,day=p<.62||p>.95,u=day?((p+.05)%1)/.67:(p-.62)/.33,x=W*(.12+.76*u),y=ry-30-Math.sin(clamp(u,0,1)*3.14)*(ry-top-55);
  const halo=g.createRadialGradient(x,y,4,x,y,day?150:80);halo.addColorStop(0,day?'rgba(255,244,200,.85)':'rgba(200,215,255,.4)');halo.addColorStop(.2,day?'rgba(255,200,120,.3)':'rgba(160,185,255,.14)');halo.addColorStop(1,'rgba(255,200,120,0)');
  SUN={x,y,day};
  g.fillStyle=halo;g.fillRect(x-150,y-150,300,300);g.fillStyle=day?'#fff8dc':'#e8eeff';g.beginPath();g.arc(x,y,day?17:14,0,7);g.fill();
  if(!day){g.fillStyle='#b9c3e0aa';for(const [a,b,r] of [[-4,-3,3.5],[5,2,2.6],[-1,6,2]]){g.beginPath();g.arc(x+a,y+b,r,0,7);g.fill()}}}
 // الغيوم
 {const col=night>.6?'#5a6594':S.dark>.08?'#ffc0b0':'#ffffff';g.globalAlpha=night>.6?.4:.85;
  layer(px*.015+clock*4,330,W,(x,i)=>{const n=((i%4)+4)%4,c=once('cl'+n+col,()=>cloudSprite(n,col)),z=.6+hash(i*5)*.6;g.drawImage(c,x,top-12+hash(i*9)*44,260*z,110*z)});g.globalAlpha=1}
 // طيور في النهار
 if(night<.15){g.strokeStyle='#1c2233aa';g.lineWidth=1.6;for(let i=0;i<5;i++){const x=W-((clock*26+i*23+hash(i)*30)%(W+700))+250,y=top+34+i%3*11+Math.sin(clock+i)*4,f=Math.sin(clock*8+i)*4;g.beginPath();g.moveTo(x-6,y-f);g.quadraticCurveTo(x-2,y-2,x,y);g.quadraticCurveTo(x+2,y-2,x+6,y-f);g.stroke()}}
 // سلاسل الجبال مع ضباب المسافة (تعاد عند تغير لون الوقت)
 const key=Math.round(S.p*40)%40,K=skyAt(key/40),jag=ri===2?1.5:ri===3?.25:1;
 if(once.key!==ri+':'+key){once.key=ri+':'+key;CACHE.m0=CACHE.m1=CACHE.m2=null}
 const hz=K.haze,dk=K.dark*1.25,tone=(c,t)=>hexMix(hexMix(c,hz,t),'#060a1c',dk);
 const m0=CACHE.m0||(CACHE.m0=ridge(tone(R.far,.55),hexMix(hz,'#060a1c',dk*.6),1.3+ri,62,jag*1.2,ri===0||ri===2));
 const m1=CACHE.m1||(CACHE.m1=ridge(tone(R.far,.2),hexMix(hz,'#060a1c',dk*.7),4.1+ri,42,jag,false));
 const m2=CACHE.m2||(CACHE.m2=ridge(tone(R.mid,.08),tone(R.mid,.35),2.2+ri,24,jag*.7,false));
 tiled(g,m0,px*.025,ry-170,W);
 tiled(g,m1,px*.06+500,ry-112,W);
 skyline(g,W,ry,px,S);
 tiled(g,m2,px*.14+900,ry-66,W);
 const gr=g.createLinearGradient(0,ry-28,0,ry+20);gr.addColorStop(0,tone(R.mid,0));gr.addColorStop(1,tone(R.mid,.0));g.fillStyle=gr;g.fillRect(0,ry-24,W,40);
 layer(px*.4,R.deco==='cactus'?170:R.deco==='rock'?110:54,W,(x,i)=>{const v=((i%3)+3)%3,img=once(R.deco+v,()=>deco(R.deco,v)),z=.55+hash(i)*.45;x+=hash(i+9)*30;const b=ry-4-hash(i+3)*12;
  swayDraw(g,img,x,b,80*z,96*z,i*1.3,R.deco)});
 // ضباب خفيف عند الأفق
 const fog=g.createLinearGradient(0,ry-70,0,ry);fog.addColorStop(0,'rgba(255,255,255,0)');fog.addColorStop(1,night>.5?'rgba(60,80,150,.16)':'rgba(255,230,200,.16)');g.fillStyle=fog;g.fillRect(0,ry-70,W,70)}

function road(g,W,ry,rh,px,R,carX){
 const y=x=>ry-R.h(px+x-carX),ri=ROADS.indexOf(R);
 const trace=(off)=>{for(let x=-10;x<=W+12;x+=8)x<0?g.moveTo(x,y(x)+off):g.lineTo(x,y(x)+off)};
 g.beginPath();trace(0);for(let x=W+12;x>=-10;x-=8)g.lineTo(x,y(x)+rh);g.closePath();
 const s=g.createLinearGradient(0,ry-10,0,ry+rh);s.addColorStop(0,hexMix(R.top,'#000000',.25));s.addColorStop(.35,R.top);s.addColorStop(.75,hexMix(R.top,'#ffffff',.07));s.addColorStop(1,R.edge);g.fillStyle=s;g.fill();
 g.save();g.clip();g.globalAlpha=ri?.6:1;const tx=surface(ri);let x=-(((px%512)+512)%512);for(;x<W;x+=512)g.drawImage(tx,x,ry-12,512.6,rh+24);
 g.globalAlpha=1;
 if(ri){// آثار العجلات على الطرق الترابية
  for(const f of [.34,.74]){g.strokeStyle='rgba(0,0,0,.16)';g.lineWidth=13;g.beginPath();trace(rh*f);g.stroke();g.strokeStyle='rgba(255,235,200,.1)';g.lineWidth=2;g.beginPath();trace(rh*f+8);g.stroke()}
  if(ri===1){g.fillStyle='#8fb3c855';layer(px,310,W,(x,i)=>{g.beginPath();g.ellipse(x+hash(i)*200,ry+18+hash(i+4)*(rh-34),28+hash(i+2)*30,5+hash(i+8)*4,0,0,7);g.fill()})}}
 g.restore();
 if(!ri){
  // حاجز حديدي مع عواكس
  layer(px,86,W,x=>{g.fillStyle='#5b6372';g.fillRect(x,ry-21,5,22);g.fillStyle='#ffb53a';g.fillRect(x+1,ry-16,3,4)});
  const m=g.createLinearGradient(0,ry-21,0,ry-9);m.addColorStop(0,'#eef2f8');m.addColorStop(.5,'#8d96a8');m.addColorStop(1,'#c3cad6');g.fillStyle=m;g.fillRect(0,ry-21,W,9);g.fillStyle='#00000035';g.fillRect(0,ry-17,W,1.5);
  g.fillStyle='#e8ecf2';g.fillRect(0,ry+4,W,3);g.fillStyle='#e0b83a';g.fillRect(0,ry+rh-7,W,4);
  for(let l=1;l<4;l++){g.fillStyle='#e6eaf1d0';layer(px*(.9+l*.07),110,W,x=>{g.beginPath();g.moveTo(x+4,ry+rh*l/4);g.lineTo(x+54,ry+rh*l/4);g.lineTo(x+50,ry+rh*l/4+3.5);g.lineTo(x,ry+rh*l/4+3.5);g.fill()})}
  g.fillStyle='#ffd23f';layer(px,55,W,x=>g.fillRect(x,ry+rh-2,6,3))}
 else{g.strokeStyle=hexMix(R.edge,'#000000',.2);g.lineWidth=4;g.beginPath();trace(1);g.stroke()}
 // حافة الطريق السفلية
 const low=g.createLinearGradient(0,ry+rh,0,ry+rh+34);low.addColorStop(0,R.edge);low.addColorStop(1,'#10141c');g.fillStyle=low;g.beginPath();trace(rh);g.lineTo(W+12,ry+rh+40);g.lineTo(-10,ry+rh+40);g.fill();
 if(ri){g.fillStyle=hexMix(R.mid,'#000000',.35);layer(px*1.25,26,W,(x,i)=>{g.beginPath();g.moveTo(x-7,ry+rh+16);g.lineTo(x+hash(i)*8-4,ry+rh-2-hash(i+1)*9);g.lineTo(x+8,ry+rh+16);g.fill()})}}

// أعمدة إنارة على الطريق العام
function lamps(g,W,ry,px,R){if(R!==ROADS[0])return;const night=clamp((SK.dark-.1)/.3,0,1);
 layer(px,460,W,x=>{g.fillStyle='#3c4456';g.fillRect(x,ry-112,4,94);g.fillRect(x,ry-113,30,4);rr(g,x+24,ry-113,16,7,3,night?'#fff2c0':'#aab2c4');
  if(night){g.save();g.globalCompositeOperation='lighter';const c=g.createLinearGradient(0,ry-106,0,ry+40);c.addColorStop(0,`rgba(255,220,140,${.24*night})`);c.addColorStop(1,'rgba(255,220,140,0)');g.fillStyle=c;g.beginPath();g.moveTo(x+26,ry-106);g.lineTo(x+40,ry-106);g.lineTo(x+110,ry+40);g.lineTo(x-44,ry+40);g.fill();
   const h=g.createRadialGradient(x+32,ry-108,1,x+32,ry-108,30);h.addColorStop(0,`rgba(255,235,170,${.8*night})`);h.addColorStop(1,'rgba(255,235,170,0)');g.fillStyle=h;g.fillRect(x+2,ry-138,60,60);g.restore()}})}

// خطوط السرعة
function cinema(g,W,top,v,boost){
 const f=clamp((v-28)/30,0,1)+(boost>0?.7:0);
 if(f>0){g.strokeStyle=boost>0?'#9fe4ff':'#ffffff';g.lineWidth=1.4;for(let i=0;i<26;i++){const y=60+hash(i*3)*(top-80),x=W+200-((clock*(900+hash(i)*900))%(W+500)),len=40+hash(i+5)*110;g.globalAlpha=Math.min(1,f)*(.12+hash(i+2)*.22);g.beginPath();g.moveTo(x,y);g.lineTo(x+len,y);g.stroke()}g.globalAlpha=1}
}
