// رسم السيارات والخلفيات (تصاميم خاصة باللعبة)
const hx=c=>'#'+c.toString(16).padStart(6,'0');
const shade=(c,k)=>'rgb('+[16,8,0].map(s=>Math.max(0,Math.min(255,((c>>s)&255)*k))|0).join()+')';
const rr=(g,x,y,w,h,r,fill,stroke,lw=2)=>{g.beginPath();g.moveTo(x+r,y);g.arcTo(x+w,y,x+w,y+h,r);g.arcTo(x+w,y+h,x,y+h,r);g.arcTo(x,y+h,x,y,r);g.arcTo(x,y,x+w,y,r);g.closePath();if(fill){g.fillStyle=fill;g.fill()}if(stroke){g.strokeStyle=stroke;g.lineWidth=lw;g.stroke()}};
// x من 0 (الخلف) إلى 220 (الأمام)، y=0 الأرض
const SHAPES={
 sedan:{body:'M6-24 L8-48 Q10-54 22-55 L52-57 Q72-80 92-82 L130-82 Q146-80 164-60 L204-52 Q216-48 217-36 L216-22 Z',glass:'M62-58 Q76-76 93-76 L106-76 L106-58 Z M113-76 L129-76 Q141-74 154-58 L113-58 Z',w:[50,172],r:19},
 hatch:{body:'M14-24 L16-56 Q22-84 44-86 L120-86 Q138-84 156-60 L194-52 Q208-47 208-34 L207-22 Z',glass:'M28-58 Q32-78 46-79 L86-79 L86-58 Z M93-79 L118-79 Q132-77 146-58 L93-58 Z',w:[50,168],r:19},
 pickup:{body:'M4-30 L5-64 L86-64 L90-92 Q92-98 102-98 L138-98 Q148-96 162-68 L208-62 Q218-58 218-46 L217-28 Z',glass:'M99-91 L119-91 L119-68 L97-68 Z M126-91 L136-91 Q144-88 154-68 L126-68 Z',w:[46,174],r:23},
 coupe:{body:'M4-22 L6-46 Q12-55 40-57 Q76-78 106-78 Q134-78 160-56 Q208-48 218-34 L217-20 Z',glass:'M62-55 Q84-71 106-71 L108-54 Z M115-71 Q133-70 148-54 L116-54 Z',w:[48,174],r:19},
 super:{body:'M3-20 L4-48 L30-52 Q56-54 84-68 Q108-74 130-66 L158-48 Q204-40 220-26 L218-18 Z',glass:'M90-63 Q108-69 126-62 L142-49 L98-50 Z',w:[46,176],r:19}};
function drawCar(g,x,y,len,type,color,rim,spoiler,spin=0,lights=false,brake=false){
 const S=SHAPES[type],k=len/220;g.save();g.translate(x,y);g.scale(k,k);g.translate(-110,0);
 g.fillStyle='#0007';g.beginPath();g.ellipse(110,0,115,7,0,0,7);g.fill();
 if(lights){const b=g.createLinearGradient(214,0,430,0);b.addColorStop(0,'#fff3c466');b.addColorStop(1,'#fff3c400');g.fillStyle=b;g.beginPath();g.moveTo(214,-42);g.lineTo(430,-72);g.lineTo(430,2);g.lineTo(214,-32);g.fill()}
 const grad=g.createLinearGradient(0,-90,0,-20);grad.addColorStop(0,shade(color,1.35));grad.addColorStop(.55,hx(color));grad.addColorStop(1,shade(color,.5));
 const p=new Path2D(S.body);g.fillStyle=grad;g.fill(p);g.strokeStyle='#0009';g.lineWidth=2;g.stroke(p);
 const gl=g.createLinearGradient(60,-90,150,-50);gl.addColorStop(0,'#6f93b8');gl.addColorStop(.5,'#16233a');gl.addColorStop(1,'#33506f');g.fillStyle=gl;g.fill(new Path2D(S.glass));
 g.strokeStyle='#ffffff55';g.lineWidth=1.5;g.beginPath();g.moveTo(14,-43);g.lineTo(206,-41);g.stroke();
 g.strokeStyle='#0006';g.beginPath();g.moveTo(108,-56);g.lineTo(110,-28);g.lineTo(150,-28);g.stroke();rr(g,116,-48,12,3,1,'#0008');
 rr(g,152,-62,11,7,3,shade(color,.7));rr(g,12,-26,200,8,3,'#15171d');
 rr(g,207,-42,10,7,3,'#fff6cf');rr(g,3,-47,8,10,2,brake?'#ff3030':'#a01818');if(brake){g.fillStyle='#ff303055';g.beginPath();g.arc(5,-42,16,0,7);g.fill()}
 if(spoiler){g.fillStyle=shade(color,.6);g.fillRect(14,-66,5,14);rr(g,2,-72,38,7,3,hx(color),'#000',1)}
 for(const wx of S.w){const r=S.r;g.fillStyle='#0b0c10';g.beginPath();g.arc(wx,-r,r+4,0,7);g.fill();
  g.fillStyle='#202228';g.beginPath();g.arc(wx,-r,r,0,7);g.fill();g.fillStyle=hx(rim);g.beginPath();g.arc(wx,-r,r*.66,0,7);g.fill();
  g.fillStyle='#1a1c22';for(let i=0;i<5;i++){const a=spin+i*1.2566;g.beginPath();g.moveTo(wx,-r);g.arc(wx,-r,r*.55,a,a+.62);g.fill()}
  g.fillStyle=hx(rim);g.beginPath();g.arc(wx,-r,r*.18,0,7);g.fill()}
 g.restore();
}
const hash=n=>{const s=Math.sin(n*127.1)*43758.5453;return s-Math.floor(s)};
const BIOMES=[
 {sky:['#0a1230','#3a4a78'],far:'#4a5578',mid:'#1d3a32',kind:'village'},
 {sky:['#070a1c','#2a2350'],far:'#1a1d38',mid:'#121428',kind:'city'},
 {sky:['#3a4f8f','#f2a070'],far:'#9a6a72',mid:'#b9895a',kind:'desert'},
 {sky:['#6fb4ee','#d8efff'],far:'#7f9cc0',mid:'#4f8f4a',kind:'green'}];
function layer(off,step,W,fn){const a=Math.floor(off/step)-1;for(let i=a;i<a+W/step+3;i++)fn(i*step-off,i)}
function scenery(g,W,H,dist,rain,time){
 const b=BIOMES[Math.floor(Math.max(0,dist)/1800)%4],px=dist*14,base=H*.78;
 const s=g.createLinearGradient(0,0,0,base);s.addColorStop(0,b.sky[0]);s.addColorStop(1,b.sky[1]);g.fillStyle=s;g.fillRect(0,0,W,H);
 if(b.kind!=='green'){g.fillStyle='#fff';for(let i=0;i<60;i++)g.fillRect(hash(i)*W,hash(i+99)*H*.35,1.5,1.5)}
 g.fillStyle='#fff6d8';g.beginPath();g.arc(W*.78,H*.16,16,0,7);g.fill();
 g.fillStyle=b.far;g.beginPath();g.moveTo(0,H);layer(px*.04,90,W,(x,i)=>g.lineTo(x,base-70-hash(i)*120));g.lineTo(W,H);g.fill();
 if(b.kind==='city')layer(px*.18,64,W,(x,i)=>{const h=50+hash(i+5)*130;g.fillStyle=i&1?'#15182e':'#1c1f3a';g.fillRect(x,base-h,56,h);
  for(let y=base-h+8;y<base-8;y+=13)for(let c=6;c<50;c+=12)if(hash(i*31+y+c)<.28){g.fillStyle='#ffd27a';g.fillRect(x+c,y,5,6)}
  if(hash(i+2)<.12){g.fillStyle=hash(i)<.5?'#ff4fa8':'#3ae0ff';g.fillRect(x+22,base-h+14,8,44)}});
 g.fillStyle=b.mid;g.fillRect(0,base-30,W,H);
 if(b.kind==='village'){layer(px*.25,38,W,(x,i)=>{const h=30+hash(i+7)*45;g.fillStyle='#10261f';g.beginPath();g.moveTo(x,base-22);g.lineTo(x+14,base-22-h);g.lineTo(x+28,base-22);g.fill()});
  layer(px*.35,170,W,(x,i)=>{g.fillStyle='#151a26';g.fillRect(x,base-42,64,32);g.beginPath();g.moveTo(x-8,base-42);g.lineTo(x+32,base-68);g.lineTo(x+72,base-42);g.fill();g.fillStyle='#ffd27a';for(let c=8;c<56;c+=16)if(hash(i+c)<.6)g.fillRect(x+c,base-32,7,9)})}
 if(b.kind==='desert')layer(px*.3,230,W,(x,i)=>{g.fillStyle='#3f6b3c';rr(g,x,base-70,10,55,5,'#3f6b3c');rr(g,x-14,base-55,8,22,4,'#3f6b3c');g.fillRect(x-10,base-37,14,7);rr(g,x+17,base-62,8,22,4,'#3f6b3c');g.fillRect(x+8,base-45,12,7)});
 if(b.kind==='green')layer(px*.3,85,W,(x,i)=>{g.fillStyle='#5a3d28';g.fillRect(x+17,base-35,6,22);g.fillStyle=i&1?'#2f7a3a':'#3f9148';g.beginPath();g.arc(x+20,base-48,16+hash(i)*10,0,7);g.fill()});
 layer(px*.7,44,W,x=>{g.fillStyle='#4a3a30';g.fillRect(x,base-18,5,20)});g.fillStyle='#5a483a';g.fillRect(0,base-14,W,3);
 layer(px*.55,900,W,(x,i)=>{const name=['حلب','الشام','حمص','اللاذقية','طرطوس','تدمر'][((i%6)+6)%6];g.fillStyle='#8a8f9a';g.fillRect(x+48,base-60,5,58);rr(g,x,base-86,100,34,5,'#14407a','#fff');g.fillStyle='#fff';g.font='bold 18px system-ui';g.textAlign='center';g.fillText(name,x+50,base-62)});
 if(rain){g.fillStyle='#0a102055';g.fillRect(0,0,W,H)}
}
function road(g,W,y,h,dist){
 g.fillStyle='#3a3f4d';g.fillRect(0,y,W,h);g.fillStyle='#c9ced8';g.fillRect(0,y+3,W,3);g.fillStyle='#d8b23c';g.fillRect(0,y+h-6,W,4);
 g.fillStyle='#e8ecf2';for(let l=1;l<4;l++)layer(dist*14*(.9+l*.07),90,W,x=>g.fillRect(x,y+h*l/4,45,3));
 g.fillStyle='#232733';g.fillRect(0,y+h,W,10);layer(dist*15,130,W,x=>{g.fillStyle='#d8b23c';g.fillRect(x,y+h+2,7,6)});
}
