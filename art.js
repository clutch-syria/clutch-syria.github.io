// رسم السيارات والطرق (تصاميم خاصة باللعبة)
const hx=c=>'#'+c.toString(16).padStart(6,'0');
const shade=(c,k)=>'rgb('+[16,8,0].map(s=>Math.max(0,Math.min(255,((c>>s)&255)*k))|0).join()+')';
const rr=(g,x,y,w,h,r,fill,stroke,lw=2)=>{g.beginPath();g.moveTo(x+r,y);g.arcTo(x+w,y,x+w,y+h,r);g.arcTo(x+w,y+h,x,y+h,r);g.arcTo(x,y+h,x,y,r);g.arcTo(x,y,x+w,y,r);g.closePath();if(fill){g.fillStyle=fill;g.fill()}if(stroke){g.strokeStyle=stroke;g.lineWidth=lw;g.stroke()}};
const hash=n=>{const s=Math.sin(n*127.1)*43758.5453;return s-Math.floor(s)};
// المركبات صور بكسل من حزمة MadMedicSoft
const CS=1.9,IMG=CARS.map(c=>{const i=new Image();i.src='cars/'+c.f+'.png';return i});
const SPEC={
 sedan:{wr:48,wf:172,r:19,sill:-20,deck:-52,t:58,a:84,b:128,roof:-84,cowl:164,belt:-56,nose:-44,soft:10,sp:5},
 hatch:{wr:50,wf:170,r:19,sill:-20,deck:-54,t:18,a:40,b:118,roof:-87,cowl:158,belt:-56,nose:-42,soft:12,sp:6},
 pickup:{wr:46,wf:174,r:23,sill:-28,deck:-62,t:88,a:96,b:138,roof:-100,cowl:164,belt:-66,nose:-56,soft:6,sp:6,bed:1},
 coupe:{wr:48,wf:174,r:20,sill:-17,deck:-50,t:30,a:80,b:118,roof:-77,cowl:160,belt:-51,nose:-34,soft:20,sp:5},
 super:{wr:48,wf:176,r:20,sill:-15,deck:-55,t:40,a:100,b:126,roof:-68,cowl:166,belt:-48,nose:-24,soft:8,sp:5},
 classic:{wr:50,wf:170,r:19,sill:-21,deck:-53,t:62,a:74,b:130,roof:-87,cowl:148,belt:-55,nose:-52,soft:3,sp:0},
 cross:{wr:50,wf:170,r:22,sill:-25,deck:-62,t:14,a:34,b:122,roof:-97,cowl:160,belt:-64,nose:-50,soft:14,sp:5},
 luxury:{wr:46,wf:176,r:21,sill:-18,deck:-55,t:46,a:80,b:128,roof:-84,cowl:160,belt:-57,nose:-45,soft:18,sp:10},
 muscle:{wr:46,wf:172,r:22,sill:-19,deck:-57,t:44,a:72,b:110,roof:-78,cowl:136,belt:-55,nose:-48,soft:4,sp:5},
 offroad:{wr:46,wf:174,r:25,sill:-32,deck:-70,t:10,a:16,b:136,roof:-113,cowl:154,belt:-74,nose:-64,soft:3,sp:6,rack:1},
 van:{wr:46,wf:178,r:19,sill:-21,deck:-68,t:5,a:12,b:164,roof:-116,cowl:200,belt:-68,nose:-46,soft:12,sp:6},
 mini:{wr:60,wf:162,r:18,sill:-20,deck:-52,t:40,a:58,b:120,roof:-90,cowl:150,belt:-56,nose:-40,soft:20,sp:4},
 roadster:{wr:48,wf:172,r:20,sill:-17,deck:-50,t:66,a:96,b:104,roof:-66,cowl:140,belt:-48,nose:-36,soft:16,sp:10,open:1},
 suv:{wr:46,wf:176,r:24,sill:-27,deck:-68,t:8,a:20,b:128,roof:-108,cowl:162,belt:-70,nose:-58,soft:10,sp:7,rack:1},
 limo:{wr:38,wf:186,r:19,sill:-18,deck:-52,t:36,a:56,b:158,roof:-82,cowl:180,belt:-55,nose:-44,soft:12,sp:10}};
function bodyPath(S){const p=new Path2D(),arch=S.r+5,s=S.soft;
 p.moveTo(6,S.sill);p.lineTo(3,S.deck+14);p.quadraticCurveTo(4,S.deck,16,S.deck-1);
 if(S.bed){p.lineTo(S.t,S.deck);p.lineTo(S.a-4,S.roof+8)}else{p.lineTo(S.t,S.belt-1);p.quadraticCurveTo(S.a-s,S.roof+s*.4,S.a,S.roof)}
 p.quadraticCurveTo((S.a+S.b)/2,S.roof-4,S.b,S.roof);p.quadraticCurveTo(S.b+s,S.roof+2,S.cowl,S.belt);
 p.quadraticCurveTo(208,S.nose-7,215,S.nose+2);p.quadraticCurveTo(220,S.nose+12,216,S.sill);
 for(const wx of [S.wf,S.wr]){p.lineTo(wx+arch,S.sill);p.arc(wx,-S.r,arch,Math.asin(Math.max(-1,Math.min(1,(S.sill+S.r)/arch))),Math.PI-Math.asin(Math.max(-1,Math.min(1,(S.sill+S.r)/arch))),true)}
 p.closePath();return p}
function bodyDraw(g,S,type,color,spoiler){const o={};
 const p=bodyPath(S),gr=g.createLinearGradient(0,S.roof,0,S.sill);
 gr.addColorStop(0,shade(color,1.5));gr.addColorStop(.38,hx(color));gr.addColorStop(.52,shade(color,1.18));gr.addColorStop(.6,shade(color,.85));gr.addColorStop(1,shade(color,.38));
 g.fillStyle=gr;g.fill(p);g.strokeStyle='#000a';g.lineWidth=1.6;g.stroke(p);
 // الزجاج
 const top=S.roof+6,bl=S.belt-3,wl=S.bed?S.a+4:S.t+(S.a-S.t)*.3+4,wr=S.cowl-6,mid=(S.a+S.b)/2+4;
 if(!S.open){const gg=g.createLinearGradient(wl,top,wr,bl);gg.addColorStop(0,'#1b2a42');gg.addColorStop(.45,'#7fa6cc');gg.addColorStop(.55,'#2a4366');gg.addColorStop(1,'#122036');
  g.fillStyle=gg;g.beginPath();g.moveTo(wl,bl);g.quadraticCurveTo(S.a-6,top+2,S.a+2,top);g.lineTo(S.b-2,top);g.quadraticCurveTo(S.b+8,top+2,wr,bl);g.closePath();g.fill();g.strokeStyle='#0c0d10';g.lineWidth=2.5;g.stroke();
  g.fillStyle='#0c0d10';g.fillRect(mid-3,top,6,bl-top);if(type==='limo'||type==='van'||type==='suv')g.fillRect(mid-38,top,5,bl-top)}
 else{g.strokeStyle='#c9ced8';g.lineWidth=3;g.beginPath();g.moveTo(S.cowl-4,S.belt);g.lineTo(S.b,S.roof);g.stroke();rr(g,S.t+10,S.belt-18,18,20,8,'#2a2026')}
 // خطوط الأبواب والتفاصيل
 g.strokeStyle='#0007';g.lineWidth=1.2;g.beginPath();g.moveTo(mid,bl+3);g.lineTo(mid,S.sill-4);g.moveTo(wr-2,bl+4);g.quadraticCurveTo(wr+6,S.sill-20,wr-6,S.sill-4);g.moveTo(wl+6,bl+4);g.lineTo(wl+16,S.sill-4);g.lineTo(wr-6,S.sill-4);g.stroke();
 for(const hx_ of [mid-20,wr-22])rr(g,hx_,S.belt+7,11,3.5,1.5,'#e6e9ee','#0008',.8);
 g.strokeStyle='#ffffff66';g.lineWidth=1.4;g.beginPath();g.moveTo(14,S.belt+4);g.quadraticCurveTo(110,S.belt-1,208,S.nose+3);g.stroke();
 rr(g,wr-6,S.belt-9,13,9,4,shade(color,.75),'#000',1);
 rr(g,S.wr+S.r+8,S.sill-5,S.wf-S.wr-2*S.r-16,6,2,'#15171d');
 rr(g,206,S.nose+3,11,7,3,o.lights?'#fffbe0':'#cfd6df','#333',1);rr(g,212,S.sill-12,7,9,2,'#15171d');rr(g,209,S.nose+13,5,4,1,'#ffa62b');
 rr(g,3,S.deck+6,8,11,2,o.brake?'#ff2a2a':'#8f1515','#300',1);if(o.brake){g.fillStyle='#ff303044';g.beginPath();g.arc(5,S.deck+11,18,0,7);g.fill()}
 rr(g,0,S.sill-11,9,9,2,'#1a1c22');rr(g,-4,S.sill-5,13,5,2,'#aab0b9');
 if(type==='muscle'){g.fillStyle='#fff9';g.fillRect(150,S.belt+1,56,3);rr(g,150,S.belt-7,24,7,3,'#15171d')}
 if(type==='limo'){g.fillStyle='#d9a93a';g.fillRect(12,S.belt+12,190,2)}
 if(S.rack){g.fillStyle='#22252b';g.fillRect(S.a+6,S.roof-8,S.b-S.a-12,3);for(let i=S.a+10;i<S.b;i+=22)g.fillRect(i,S.roof-7,3,6)}
 if(type==='offroad')wheel(g,-5,S.belt+14,15,rim,0,6);
 if(spoiler){g.fillStyle='#15171d';g.fillRect(14,S.deck-13,4,13);rr(g,1,S.deck-18,36,6,3,shade(color,.8),'#000',1)}
 }
// ثلاث سيارات سوبر تُشترى بالكوينز
[['برق','Barq','super',0xd81f2a,true,1.45,2.0,500,8],['شهاب','Shihab','coupe',0xf2a516,true,1.55,2.2,800,8],['صاعقة','Saeqa','roadster',0x1463ff,false,1.66,2.45,1200,12]].forEach(([ar,en,type,color,sp,top,power,gems,cyl])=>{
 const S=SPEC[type],f=116/220,w=116,h=Math.ceil(-S.roof*f)+4,c=document.createElement('canvas');c.width=w*8;c.height=h*8;
 const q=c.getContext('2d');q.translate(0,h*8);q.scale(8*f,8*f);bodyDraw(q,S,type,color,sp);c.complete=true;
 IMG[CARS.length]=c;CARS.push({f:'super_'+en,ar,en,w,h,x:[S.wr*f,S.wf*f],wr:S.r*f,top,power,price:0,gems,s:{cyl,wave:'sawtooth',cut:1500,sub:.25,turbo:.9}})});
const painted={};
function sprite(i,hue){const im=IMG[i];if(!hue||!im.complete||!im.width)return im;const key=i+':'+hue;
 if(!painted[key]){const c=document.createElement('canvas');c.width=im.width;c.height=im.height;const q=c.getContext('2d');q.filter=`hue-rotate(${hue}deg)`;q.drawImage(im,0,0);painted[key]=c}return painted[key]}
function wheel(g,x,y,r,rim,spin,sp,blur){
 g.save();g.translate(x,y);
 g.fillStyle='#0c0d10';g.beginPath();g.arc(0,0,r,0,7);g.fill();
 g.save();g.rotate(spin);g.strokeStyle='#2b2d33';g.lineWidth=2;for(let i=0;i<24;i++){g.rotate(.2618);g.beginPath();g.moveTo(r*.89,0);g.lineTo(r,0);g.stroke()}g.restore();
 g.strokeStyle='#34363d';g.lineWidth=1;g.beginPath();g.arc(0,0,r*.8,0,7);g.stroke();
 const k=g.createRadialGradient(-r*.2,-r*.2,1,0,0,r*.68);k.addColorStop(0,'#cfd3da');k.addColorStop(1,'#4a4f58');g.fillStyle=k;g.beginPath();g.arc(0,0,r*.66,0,7);g.fill();
 g.fillStyle='#17181d';g.beginPath();g.arc(0,0,r*.57,0,7);g.fill();g.fillStyle='#777d86';g.beginPath();g.arc(0,0,r*.45,0,7);g.fill();g.fillStyle='#d8362f';g.beginPath();g.arc(0,0,r*.5,-1,.1);g.arc(0,0,r*.34,.1,-1,true);g.fill();
 g.rotate(spin);g.strokeStyle=hx(rim);g.fillStyle=hx(rim);
 if(blur){g.globalAlpha=.55;g.beginPath();g.arc(0,0,r*.58,0,7);g.fill();g.globalAlpha=1}
 if(!sp){g.beginPath();g.arc(0,0,r*.42,0,7);g.fill();g.fillStyle='#333';for(let i=0;i<8;i++){g.rotate(.785);g.beginPath();g.arc(r*.3,0,r*.045,0,7);g.fill()}}
 else{g.lineWidth=sp>6?r*.07:r*.14;g.lineCap='round';for(let i=0;i<sp;i++){g.rotate(6.283/sp);g.beginPath();g.moveTo(r*.1,0);g.lineTo(r*.56,0);g.stroke()}}
 g.lineWidth=r*.09;g.beginPath();g.arc(0,0,r*.61,0,7);g.stroke();g.fillStyle='#e8ebf0';g.beginPath();g.arc(0,0,r*.15,0,7);g.fill();g.restore()}
// (x,y) منتصف السيارة على الأرض، k حجم البكسل
// wR,wF موضع الدولاب على الطريق · dyR,dyF حركة الهيكل على النوابض
function drawCar(g,x,y,k,i,o={}){
 const C=CARS[i],w=C.w,h=C.h,x0=C.x[0],x1=C.x[C.x.length-1],wR=o.wR||0,wF=o.wF||0,dR=o.dyR||0,dF=o.dyF||0,r=C.wr;
 if(!IMG[i].complete||!IMG[i].width)return;
 g.save();g.translate(x,y);
 const blob=(cx,cy,rx,ry,al)=>{g.save();g.translate(cx,cy);g.scale(rx,ry);const q=g.createRadialGradient(0,0,0,0,0,1);q.addColorStop(0,`rgba(0,0,0,${al})`);q.addColorStop(.6,`rgba(0,0,0,${al*.6})`);q.addColorStop(1,'rgba(0,0,0,0)');g.fillStyle=q;g.beginPath();g.arc(0,0,1,0,7);g.fill();g.restore()};
 blob(0,(wR+wF)/2+2,w*k*.6,11,.62);for(const wx of C.x)blob((wx-w/2)*k,wR+(wF-wR)*(wx-x0)/(x1-x0||1),r*k*1.25,4.5,.85);
 if(o.lights&&!o.noBeam){const bx=w*k/2-4,by=-14*k+dF,b=g.createLinearGradient(bx,0,bx+250,0);b.addColorStop(0,'#fff3c477');b.addColorStop(1,'#fff3c400');g.fillStyle=b;g.beginPath();g.moveTo(bx,by-4);g.lineTo(bx+250,by-34);g.lineTo(bx+250,12);g.lineTo(bx,by+6);g.fill()}
 const gy=wx=>wR+(wF-wR)*(wx-x0)/(x1-x0||1),bd=wx=>dR+(dF-dR)*(wx-x0)/(x1-x0||1);
 for(const wx of C.x){const px=(wx-w/2)*k;g.fillStyle='#0a0b0f';g.beginPath();g.arc(px,-r*k+bd(wx),(r+1.3)*k,Math.PI,Math.PI*2);g.fill()}
 C.x.forEach((wx,n)=>wheel(g,(wx-w/2)*k,-r*k+gy(wx),r*k,o.rim??0xd5d9e0,(n===C.x.length-1?o.spin:o.rear??o.spin)||0,C.x.length>2||r>9?6:5,o.blur));
 g.translate((x0-w/2)*k,dR);g.rotate(Math.atan2(dF-dR,(x1-x0)*k));g.translate(-x0*k,-h*k);
 g.imageSmoothingEnabled=true;g.imageSmoothingQuality='high';g.drawImage(sprite(i,o.hue),0,0,w*k,h*k);
 if(o.brake){g.fillStyle='#ff303066';g.beginPath();g.arc(2*k,(h-15)*k,7*k,0,7);g.fill();g.fillStyle='#ff2a2a';rr(g,1*k,(h-17)*k,2*k,4*k,k,'#ff2a2a')}
 g.restore()}

// ---------- الطرق: إسفلت، طين، صخر، رمل، بر ----------
const ROADS=[
 {ar:'طريق عام',en:'Highway',grip:1,drag:0,h:x=>0,top:'#3b404d',edge:'#2a2e38',sky:['#0b1434','#5a6ea8'],far:'#47548a',mid:'#1f3b39',deco:'pine'},
 {ar:'طريق طين',en:'Mud track',grip:.55,drag:1.3,h:x=>Math.sin(x/95)*6+Math.sin(x/37)*3,top:'#6a4a32',edge:'#452f1f',sky:['#5c6f86','#c4cfd6'],far:'#6f8290',mid:'#3d6a3a',deco:'tree'},
 {ar:'طريق صخري',en:'Rocky track',grip:.78,drag:.9,h:x=>Math.sin(x/29)*3.5+Math.sin(x/13)*1.8+Math.sin(x/140)*7,top:'#7b7770',edge:'#56524c',sky:['#4a78b8','#d7e6f2'],far:'#8d8a92',mid:'#77715f',deco:'rock'},
 {ar:'كثبان رمل',en:'Sand dunes',grip:.65,drag:1.6,h:x=>Math.sin(x/170)*17+Math.sin(x/71)*4,top:'#d3a861',edge:'#b0864a',sky:['#3f5a9c','#ffc27a'],far:'#c98a62',mid:'#d9a15c',deco:'cactus'},
 {ar:'البر',en:'Wilderness',grip:.75,drag:.7,h:x=>Math.sin(x/120)*9+Math.sin(x/43)*3+Math.sin(x/19),top:'#a88a5c',edge:'#806941',sky:['#2e3f7a','#ee9d72'],far:'#8b6a78',mid:'#97804f',deco:'bush'}];
function layer(off,step,W,fn){const a=Math.floor(off/step)-1;for(let i=a;i<a+W/step+3;i++)fn(i*step-off,i)}
function scenery(g,W,H,ry,px,R){
 let s=g.createLinearGradient(0,0,0,ry);s.addColorStop(0,R.sky[0]);s.addColorStop(1,R.sky[1]);g.fillStyle=s;g.fillRect(0,0,W,H);
 let q=g.createRadialGradient(W*.72,ry*.3,6,W*.72,ry*.3,70);q.addColorStop(0,'#fff8e0');q.addColorStop(.25,'#ffe6b088');q.addColorStop(1,'#ffe6b000');g.fillStyle=q;g.fillRect(W*.72-70,ry*.3-70,140,140);
 g.fillStyle='#ffffff2a';layer(px*.02,260,W,(x,i)=>{for(let k=0;k<5;k++){g.beginPath();g.ellipse(x+k*22,30+hash(i)*60+Math.sin(k*2)*5,32,11+hash(i+k)*6,0,0,7);g.fill()}});
 for(const [sp,h0,col,al] of [[.05,95,R.far,1],[.11,55,R.mid,1]]){g.globalAlpha=al;const m=g.createLinearGradient(0,ry-h0-70,0,ry);m.addColorStop(0,col);m.addColorStop(1,'#26304a');g.fillStyle=m;
  g.beginPath();g.moveTo(-10,ry+40);const off=px*sp;for(let x=-10;x<=W+20;x+=14){const u=(x+off)/(sp<.1?150:90);g.lineTo(x,ry-h0-Math.sin(u)*26-Math.sin(u*2.3+1)*14-Math.sin(u*5.1)*5)}g.lineTo(W+20,ry+40);g.fill()}
 g.globalAlpha=1;skyline(g,W,ry,px);g.fillStyle=R.mid;g.fillRect(0,ry-22,W,44);
 layer(px*.4,R.deco==='cactus'?190:58,W,(x,i)=>{const b=ry-6-hash(i+3)*14,z=.7+hash(i)*.6;x+=hash(i+9)*30;
  if(R.deco==='pine'){g.fillStyle='#0f2a24';for(let k=0;k<3;k++){g.beginPath();g.moveTo(x-16*z+k*3,b-k*14*z);g.lineTo(x,b-(k*14+28)*z);g.lineTo(x+16*z-k*3,b-k*14*z);g.fill()}}
  else if(R.deco==='tree'){g.fillStyle='#4a3020';g.fillRect(x-3,b-22*z,6,22*z);for(const [dx,dy,r,c] of [[-9,-28,13,'#2c5c30'],[9,-30,14,'#356c38'],[0,-40,15,'#43803f']]){g.fillStyle=c;g.beginPath();g.arc(x+dx*z,b+dy*z,r*z,0,7);g.fill()}}
  else if(R.deco==='cactus'){g.fillStyle='#3f6b3c';rr(g,x,b-48*z,9,48*z,4,'#3f6b3c');rr(g,x-13,b-34*z,7,18,3,'#3f6b3c');g.fillRect(x-9,b-20*z,11,6);rr(g,x+15,b-40*z,7,18,3,'#3f6b3c');g.fillRect(x+7,b-26*z,10,6)}
  else if(R.deco==='rock'){g.fillStyle=i&1?'#5f5a55':'#6f6a63';g.beginPath();g.moveTo(x-24*z,b+4);g.lineTo(x-10,b-20*z);g.lineTo(x+8,b-26*z);g.lineTo(x+26*z,b+4);g.fill()}
  else{g.fillStyle=i&1?'#5d6b35':'#6f6a3a';for(let k=0;k<4;k++){g.beginPath();g.arc(x+k*8-12,b-hash(i+k)*8,7*z,0,7);g.fill()}}})}
function road(g,W,ry,rh,px,R,carX){
 const y=x=>ry-R.h(px+x-carX);
 g.beginPath();g.moveTo(-10,y(-10));for(let x=0;x<=W+12;x+=8)g.lineTo(x,y(x));for(let x=W+12;x>=-10;x-=8)g.lineTo(x,y(x)+rh);g.closePath();
 const s=g.createLinearGradient(0,ry-10,0,ry+rh);s.addColorStop(0,R.edge);s.addColorStop(.25,R.top);s.addColorStop(1,R.edge);g.fillStyle=s;g.fill();
 g.fillStyle=R.edge;g.beginPath();g.moveTo(-10,y(-10)+rh);for(let x=0;x<=W+12;x+=8)g.lineTo(x,y(x)+rh);g.lineTo(W+12,ry+rh+40);g.lineTo(-10,ry+rh+40);g.fill();
 if(R===ROADS[0]){g.fillStyle='#e8ecf2';g.fillRect(0,ry+4,W,3);g.fillStyle='#e0b83a';g.fillRect(0,ry+rh-6,W,4);
  g.fillStyle='#dfe4ec';for(let l=1;l<4;l++)layer(px*(.88+l*.08),96,W,x=>g.fillRect(x,ry+rh*l/4,46,3));
  layer(px,120,W,x=>{g.fillStyle='#9aa1ad';g.fillRect(x,ry-16,4,16);g.fillStyle='#ffb53a';g.fillRect(x,ry-15,4,4)});g.fillStyle='#b9c0ca';g.fillRect(0,ry-12,W,4)}
 layer(px,11,W,(x,i)=>{for(let k=0;k<2;k++){const h=hash(i*3+k);g.fillStyle=h<.5?'#0000002e':'#ffffff1c';const sz=R===ROADS[0]?2:R===ROADS[2]?3+h*5:2+h*3;g.fillRect(x+h*9,y(x)+8+hash(i+k*51)*(rh-14),sz,sz*.6)}});
 if(R!==ROADS[0]){g.strokeStyle='#00000030';g.lineWidth=9;for(const f of [.55,.82]){g.beginPath();for(let x=0;x<=W+12;x+=16)g.lineTo(x,y(x)+rh*f);g.stroke()}}
 g.fillStyle='#151922';g.fillRect(0,ry+rh+24,W,60)}
// مطبّات قصيرة مفاجئة: واحد كل 1200 متر تقريبًا في مكان عشوائي (ليست في السباق)
const BUMP_SEG=28800,BUMP_W=34,BUMP_H=9;let bumpSeed=1;
const bumpPos=n=>n*BUMP_SEG+BUMP_SEG*(.2+.6*hash(n*7+bumpSeed));
const bumpAt=x=>{if(mode==='race')return 0;const n=Math.floor(x/BUMP_SEG);if(n<0)return 0;const u=x-bumpPos(n);return u>=0&&u<BUMP_W?Math.sin(u/BUMP_W*Math.PI)*BUMP_H:0};
ROADS.forEach(R=>{const base=R.h;R.h=x=>base(x)+bumpAt(x)+Math.sin(x/23)*.7});
function drawBumps(g,W,ry,rh,px,R,carX){
 if(mode==='race')return;const y=x=>ry-R.h(px+x-carX),left=px-carX;
 for(let n=Math.max(0,Math.floor(left/BUMP_SEG)-1);n<=Math.floor((left+W)/BUMP_SEG);n++){const x=bumpPos(n)-left;if(x<-60||x>W+20)continue;
  // حدبة صغيرة في كل مسرب
  for(const f of [.14,.4,.66,.92]){const by=y(x+BUMP_W/2)+rh*f+BUMP_H;
   g.fillStyle='#15171d';g.beginPath();g.ellipse(x+BUMP_W/2,by,BUMP_W/2+3,BUMP_H,0,Math.PI,Math.PI*2);g.fill();
   g.fillStyle='#d0a92a';g.fillRect(x+BUMP_W/2-4,by-BUMP_H,8,BUMP_H)}}}

// ضوء يسقط على الطريق: مخروط في الهواء وبقعة على الإسفلت
function beam(g,x,y,len,high,roadTop){
 g.save();g.globalCompositeOperation='lighter';
 const al=high?1:.6,c=g.createLinearGradient(x,0,x+len,0);c.addColorStop(0,`rgba(255,240,190,${.3*al})`);c.addColorStop(1,'rgba(255,240,190,0)');
 g.fillStyle=c;g.beginPath();g.moveTo(x,y-30);g.lineTo(x+len,y-(high?120:45));g.lineTo(x+len,y+12);g.lineTo(x,y-20);g.fill();
 g.beginPath();g.rect(x-10,roadTop,len+80,y-roadTop+60);g.clip();
 g.translate(x+len*.52,y+2);g.scale(len*.52,high?52:24);const q=g.createRadialGradient(-.45,0,0,0,0,1);
 q.addColorStop(0,`rgba(255,244,200,${.75*al})`);q.addColorStop(.55,`rgba(255,232,170,${.36*al})`);q.addColorStop(1,'rgba(255,232,170,0)');
 g.fillStyle=q;g.beginPath();g.arc(0,0,1,0,7);g.fill();g.restore()}

// أبراج ومساجد وأبنية سكنية: ترسم مرة واحدة ثم تنسخ
const TOWN={};
function landmark(kind){
 if(TOWN[kind])return TOWN[kind];
 const c=document.createElement('canvas'),S=2.5,W0=160,H0=200;c.width=W0*S;c.height=H0*S;const g=c.getContext('2d');g.scale(S,S);
 const B=H0,m=80,body='#2c3763',dark='#222b50',lit='#ffd77a';
 const poly=(col,...p)=>{g.fillStyle=col;g.beginPath();for(let i=0;i<p.length;i+=2)g.lineTo(p[i],p[i+1]);g.closePath();g.fill()};
 const box=(x,y,w,h,col=body)=>{g.fillStyle=col;g.fillRect(x,y,w,h)};
 const windows=(x,y,w,h,sx=7,sy=9,sd=1)=>{for(let j=y+4;j<y+h-4;j+=sy)for(let i=x+3;i<x+w-3;i+=sx){g.fillStyle=hash(i*3+j*7+sd)<.38?lit:'#43508a';g.fillRect(i,j,3,4)}};
 const dome=(x,y,r,col)=>{g.fillStyle=col;g.beginPath();g.moveTo(x-r,y);g.bezierCurveTo(x-r*1.2,y-r*.9,x-r*.2,y-r*1.1,x,y-r*1.45);g.bezierCurveTo(x+r*.2,y-r*1.1,x+r*1.2,y-r*.9,x+r,y);g.fill();box(x-.8,y-r*1.45-9,1.6,9,'#e8c25a')};
 if(kind.startsWith('res')){const v=+kind[3];let x=6;for(let i=0;i<3;i++){const w=[44,38,50][(i+v)%3],h=[105,156,88,134,98][(i*2+v)%5];box(x,B-h,w,h,i&1?dark:body);box(x-2,B-h-3,w+4,4,'#4a568c');windows(x,B-h,w,h,9,11,i+v*9);box(x+8,B-h-10,9,7,dark);x+=w+5}}
 else if(kind==='burj'){[[38,48],[31,80],[24,110],[18,135],[12,158],[7,176]].forEach(([w,h],i)=>{poly(i&1?'#3d4b80':'#34426f',m-w/2,B,m-w/2,B-h,m-w/6,B-h-7,m+w/2-4,B-h+5,m+w/2-4,B)});box(m-1.5,B-197,3,24,'#9fb0e6');windows(m-10,B-130,20,130,6,7,3);g.fillStyle='#ff5050';g.fillRect(m-1.5,B-199,3,3)}
 else if(kind==='eiffel'){g.fillStyle='#4a4670';g.beginPath();g.moveTo(m-46,B);g.quadraticCurveTo(m-12,B-60,m-3,B-172);g.lineTo(m+3,B-172);g.quadraticCurveTo(m+12,B-60,m+46,B);g.lineTo(m+24,B);g.quadraticCurveTo(m,B-52,m-24,B);g.fill();
  box(m-27,B-52,54,7,'#5c578a');box(m-13,B-100,26,5,'#5c578a');box(m-1,B-188,2,18,'#9a95c8');g.strokeStyle='#ffd77a66';g.lineWidth=1;for(let y=60;y<165;y+=11){const w=Math.max(2,16-y*.09);g.beginPath();g.moveTo(m-w,B-y);g.lineTo(m+w,B-y-9);g.moveTo(m+w,B-y);g.lineTo(m-w,B-y-9);g.stroke()}}
 else if(kind==='mosque'){g.translate(0,B);g.scale(1,1.3);g.translate(0,-B);box(30,B-46,100,46,'#3a5a6e');for(let x=38;x<122;x+=14){g.fillStyle=lit;g.beginPath();g.arc(x+4,B-22,4,Math.PI,0);g.lineTo(x+8,B-8);g.lineTo(x,B-8);g.fill()}
  box(54,B-60,52,14,'#43677c');dome(m,B-60,28,'#2f9e86');dome(43,B-46,11,'#278772');dome(117,B-46,11,'#278772');
  for(const x of [16,144]){box(x-5,B-126,10,126,'#46687d');box(x-8,B-102,16,5,'#6b8fa3');box(x-7,B-128,14,4,'#6b8fa3');dome(x,B-128,6,'#2f9e86');box(x-1.5,B-118,3,8,lit)}}
 else if(kind==='kingdom'){g.fillStyle='#39477a';g.beginPath();g.moveTo(m-24,B);g.lineTo(m-18,B-176);g.lineTo(m-12,B-176);g.bezierCurveTo(m-12,B-120,m+12,B-120,m+12,B-176);g.lineTo(m+18,B-176);g.lineTo(m+24,B);g.fill();box(m-15,B-176,30,4,'#aab8ee');windows(m-19,B-126,38,126,8,9,5)}
 else if(kind==='clock'){box(m-17,B-132,34,132,'#6a5642');windows(m-17,B-90,34,90,10,14,6);box(m-21,B-138,42,34,'#80684c');g.fillStyle='#fff3c4';g.beginPath();g.arc(m,B-121,12,0,7);g.fill();g.strokeStyle='#222';g.lineWidth=2;g.beginPath();g.moveTo(m,B-130);g.lineTo(m,B-121);g.lineTo(m+7,B-118);g.stroke();poly('#48604f',m-19,B-138,m,B-182,m+19,B-138);box(m-1,B-192,2,12,'#e8c25a')}
 else if(kind==='twins'){for(const x of [50,110]){[[30,110],[24,138],[16,156],[9,168]].forEach(([w,h],i)=>box(x-w/2,B-h,w,h,i&1?'#46558c':'#3a487a'));box(x-1.5,B-194,3,28,'#b8c4f0');windows(x-15,B-110,30,110,7,8,x)}box(62,B-92,36,7,'#8592c4')}
 else if(kind==='sail'){g.fillStyle='#d5dcf0';g.beginPath();g.moveTo(52,B-12);g.lineTo(58,B-172);g.quadraticCurveTo(128,B-110,116,B-12);g.fill();box(50,B-186,5,186,'#8592c4');box(58,B-142,34,5,'#5a67a0');for(let y=26;y<150;y+=13)box(60,B-y,52-y*.22,2,'#8d99c8');box(34,B-12,108,12,dark)}
 else if(kind==='pisa'){g.translate(m,B);g.rotate(.09);for(let i=0;i<7;i++){box(-17,-20-i*19,34,19,'#b9b3a2');box(-20,-22-i*19,40,3,'#d8d2c0');for(let x=-13;x<14;x+=8){g.fillStyle='#4d4a5e';g.beginPath();g.arc(x+2,-13-i*19,2.6,Math.PI,0);g.fill();g.fillRect(x-.6,-13-i*19,5.2,9)}}box(-11,-148,22,14,'#cbc5b4')}
 else if(kind==='pyramids'){for(const [x,w,h] of [[46,42,62],[104,54,92],[146,26,40]]){poly('#b5854e',x-w,B,x,B-h,x,B);poly('#8f673c',x,B-h,x+w,B,x,B)}}
 return TOWN[kind]=c}
const SKYLINE=['res0','burj','res1','mosque','res2','eiffel','res0','kingdom','res1','clock','res2','twins','mosque','res0','sail','res1','pisa','res2','pyramids'];
function skyline(g,W,ry,px){const h=Math.max(60,ry-56);layer(px*.09+40,150,W,(x,i)=>{g.drawImage(landmark(SKYLINE[((i%SKYLINE.length)+SKYLINE.length)%SKYLINE.length]),x-5,ry-18-h,160,h)})}
