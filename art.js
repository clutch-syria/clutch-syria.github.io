// رسم السيارات والطرق (تصاميم خاصة باللعبة)
const hx=c=>'#'+c.toString(16).padStart(6,'0');
const shade=(c,k)=>'rgb('+[16,8,0].map(s=>Math.max(0,Math.min(255,((c>>s)&255)*k))|0).join()+')';
const rr=(g,x,y,w,h,r,fill,stroke,lw=2)=>{g.beginPath();g.moveTo(x+r,y);g.arcTo(x+w,y,x+w,y+h,r);g.arcTo(x+w,y+h,x,y+h,r);g.arcTo(x,y+h,x,y,r);g.arcTo(x,y,x+w,y,r);g.closePath();if(fill){g.fillStyle=fill;g.fill()}if(stroke){g.strokeStyle=stroke;g.lineWidth=lw;g.stroke()}};
const hash=n=>{const s=Math.sin(n*127.1)*43758.5453;return s-Math.floor(s)};
// المركبات صور بكسل من حزمة MadMedicSoft
const CS=1.7,IMG=CARS.map(c=>{const i=new Image();i.src='cars/'+c.f+'.png';return i});
const painted={};
function sprite(i,hue){const im=IMG[i];if(!hue||!im.complete||!im.width)return im;const key=i+':'+hue;
 if(!painted[key]){const c=document.createElement('canvas');c.width=im.width;c.height=im.height;const q=c.getContext('2d');q.filter=`hue-rotate(${hue}deg)`;q.drawImage(im,0,0);painted[key]=c}return painted[key]}
// (x,y) منتصف السيارة على الأرض، k حجم البكسل
function drawCar(g,x,y,k,i,o={}){
 const C=CARS[i],w=C.w,h=C.h,x0=C.x[0],x1=C.x[C.x.length-1],dR=o.dyR||0,dF=o.dyF||0;
 if(!IMG[i].complete||!IMG[i].width)return;
 g.save();g.translate(x,y);
 g.fillStyle='#0008';g.beginPath();g.ellipse(0,((o.wR||0)+(o.wF||0))/2+1,w*k*.52,6,0,0,7);g.fill();
 if(o.lights){const bx=w*k/2-4,by=-14*k,b=g.createLinearGradient(bx,0,bx+250,0);b.addColorStop(0,'#fff3c477');b.addColorStop(1,'#fff3c400');g.fillStyle=b;g.beginPath();g.moveTo(bx,by-4);g.lineTo(bx+250,by-34);g.lineTo(bx+250,12);g.lineTo(bx,by+6);g.fill()}
 g.scale(k,k);g.translate(x0-w/2,dR/k);g.rotate(Math.atan2((dF-dR)/k,x1-x0));g.translate(-x0,-h);
 g.imageSmoothingEnabled=false;g.drawImage(sprite(i,o.hue),0,0);
 C.x.forEach((wx,n)=>{g.save();g.translate(wx,h-C.wr);g.rotate((n?o.spin:o.rear??o.spin)||0);g.strokeStyle=hx(o.rim??0xd5d9e0);g.lineWidth=1.1;
  if(o.blur){g.globalAlpha=.6;g.beginPath();g.arc(0,0,C.wr*.42,0,7);g.stroke()}
  else for(let s=0;s<5;s++){g.rotate(1.2566);g.beginPath();g.moveTo(0,1);g.lineTo(0,C.wr*.5);g.stroke()}
  g.restore()});
 if(o.brake){g.fillStyle='#ff303066';g.beginPath();g.arc(2,h-15,6,0,7);g.fill();g.fillStyle='#ff2a2a';g.fillRect(1,h-17,2,4)}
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
 g.globalAlpha=1;g.fillStyle=R.mid;g.fillRect(0,ry-22,W,44);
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
