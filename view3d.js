// منظور الشخص الثالث (خلف السيارة) والأول (من داخل المقصورة)
const view=()=>save.view||'side',is3D=()=>view()!=='side';
const ZS=.7,LW=3.6;                       // مقياس المسافة وعرض المسرب بالمتر
const laneX=l=>(l-1.5)*LW;
const curveAt=d=>mode==='race'?0:Math.max(0,Math.sin(d/190))**3*.9-Math.max(0,Math.sin(d/260+2.4))**3*.9;

// ---------- لون كل سيارة من صورتها ----------
const COLORS={};
function carColor(i,hue){const key=i+':'+(hue||0);if(COLORS[key])return COLORS[key];
 if(!IMG[i].complete||!IMG[i].width)return[150,60,60];
 const c=document.createElement('canvas');c.width=48;c.height=24;const q=c.getContext('2d',{willReadFrequently:true});q.drawImage(sprite(i,hue),0,0,48,24);
 let col=[150,155,165];try{const d=q.getImageData(0,0,48,24).data,bins={};
  for(let p=0;p<d.length;p+=4){if(d[p+3]<200||p/4/48<10)continue;const r=d[p],gr=d[p+1],b=d[p+2],mx=Math.max(r,gr,b),mn=Math.min(r,gr,b);if(mx<55)continue;
   const k=(r>>6)+','+(gr>>6)+','+(b>>6),e=bins[k]||(bins[k]=[0,0,0,0,0]),wt=1+(mx-mn)/40;e[0]+=wt;e[1]+=r*wt;e[2]+=gr*wt;e[3]+=b*wt}
  const best=Object.values(bins).sort((a,b)=>b[0]-a[0])[0];if(best)col=[1,2,3].map(n=>best[n]/best[0]|0)}catch(e){}
 return COLORS[key]=col}
const shadeRGB=(c,f)=>`rgb(${c.map(v=>Math.round(f>0?v+(255-v)*f:v*(1+f))).join()})`;

// ---------- السيارة من الخلف (أو من الأمام في المرآة) ----------
const carDims=i=>{const C=CARS[i];return{w:C.h>55?2.5:C.h>44?2:1.82,h:clamp(C.h*.041,1.25,3.3),big:C.h>55}};
function rearCar(g,x,y,m,i,o={}){
 const C=CARS[i],D=carDims(i),w=D.w*m,h=D.h*m,col=carColor(i,o.hue),style=i%4;
 g.save();g.translate(x,y);
 const sh=g.createRadialGradient(0,0,0,0,0,w*.7);if(o.hop){sh.addColorStop(.01,'rgba(0,0,0,.7)')}sh.addColorStop(0,'rgba(0,0,0,.7)');sh.addColorStop(1,'rgba(0,0,0,0)');g.save();g.scale(1,.18);g.fillStyle=sh;g.fillRect(-w,-w,w*2,w*2);g.restore();
 g.translate(0,o.hop||0);wheels3D(g,w,h,o.spin||0);
 g.translate(0,o.bob||0);if(o.roll){g.translate(0,-h*.22);g.rotate(o.roll);g.translate(0,h*.22)}
 g.translate(0,-h*.075);
 const paint=(y0,y1)=>{const q=g.createLinearGradient(0,y0,0,y1);q.addColorStop(0,shadeRGB(col,.35));q.addColorStop(.35,shadeRGB(col,0));q.addColorStop(1,shadeRGB(col,-.45));return q};
 const glass=(y0,y1)=>{const q=g.createLinearGradient(0,y0,0,y1);q.addColorStop(0,'#8fb4d8');q.addColorStop(.5,'#2a3d5c');q.addColorStop(1,'#0e1626');return q};
 const poly=(fill,...p)=>{g.fillStyle=fill;g.beginPath();for(let k=0;k<p.length;k+=2)g.lineTo(p[k],p[k+1]);g.closePath();g.fill()};
 if(D.big){rr(g,-w/2,-h,w,h*.88,w*.06,paint(-h,-h*.12));
  rr(g,-w*.42,-h*.9,w*.84,h*.3,w*.03,glass(-h*.9,-h*.6));
  g.strokeStyle='#0006';g.lineWidth=Math.max(1,w*.008);g.beginPath();g.moveTo(0,-h*.56);g.lineTo(0,-h*.14);g.stroke();
  g.fillStyle='#0004';g.fillRect(-w/2,-h*.34,w,h*.03);rr(g,-w*.52,-h*.16,w*1.04,h*.07,w*.02,'#23252d')}
 else{const belt=-h*.57;
  poly(paint(-h,belt),-w*.42,belt,-w*.31,-h*.98,-w*.24,-h,w*.24,-h,w*.31,-h*.98,w*.42,belt);
  poly(glass(-h*.93,belt),-w*.37,belt-h*.02,-w*.27,-h*.91,w*.27,-h*.91,w*.37,belt-h*.02);
  poly('#ffffff30',-w*.24,-h*.9,-w*.06,-h*.9,-w*.2,belt-h*.03,-w*.34,belt-h*.03);
  for(const s of [-1,1])rr(g,s*w*.5-w*.045,belt-h*.07,w*.09,h*.08,w*.02,shadeRGB(col,-.2));
  rr(g,-w/2,belt,w,h*.43,w*.09,paint(belt,-h*.14));
  g.fillStyle='#ffffff55';g.fillRect(-w*.46,belt+h*.045,w*.92,Math.max(1,h*.012));
  rr(g,-w*.48,-h*.24,w*.96,h*.12,w*.04,'#1b1d24');
  if(C.top>1.05){rr(g,-w*.4,belt-h*.09,w*.8,h*.05,w*.02,'#14161c');for(const s of [-1,1]){g.fillStyle='#14161c';g.fillRect(s*w*.28-w*.015,belt-h*.06,w*.03,h*.08)}}}
 // المصابيح: أربعة أشكال، وفي المرآة تظهر المقدمة
 const ly=D.big?-h*.28:-h*.49,lit=o.front?'#fff6cf':o.brake?'#ff2b2b':'#b3141c';
 if(o.brake&&!o.front){g.save();g.shadowColor='#ff2020';g.shadowBlur=m*.5}
 for(const s of [-1,1]){const cx=s*w*.33;
  if(style===0)rr(g,cx-w*.12,ly,w*.24,h*.08,h*.02,lit);
  else if(style===1)rr(g,s*w*.44-w*.04,ly-h*.03,w*.08,h*.17,w*.02,lit);
  else if(style===2){rr(g,cx-w*.14,ly,w*.28,h*.05,h*.02,lit)}
  else{g.fillStyle=lit;for(const dx of [-.065,.065]){g.beginPath();g.arc(cx+w*dx,ly+h*.05,w*.05,0,7);g.fill()}}}
 if(style===2&&!o.front){g.fillStyle=o.brake?'#ff4040':'#7a0f16';g.fillRect(-w*.2,ly+h*.008,w*.4,h*.028)}
 if(o.brake&&!o.front)g.restore();
 if(fxOn()){g.save();g.globalCompositeOperation='lighter';const top=D.big?-h*.95:-h*.56,q=g.createLinearGradient(0,top,0,top+h*.3);q.addColorStop(0,SK.low+'00');q.addColorStop(.3,SK.low+'4a');q.addColorStop(1,SK.top+'00');rr(g,-w*.47,top,w*.94,h*.3,w*.07,q);
  const sx=clamp((SUN.x-x)/W,-.5,.5)*w*.7,sp=g.createRadialGradient(sx,top+h*.07,0,sx,top+h*.07,w*.2);sp.addColorStop(0,SUN.day?'#ffffff4a':'#cfd8ff30');sp.addColorStop(1,'#ffffff00');g.fillStyle=sp;g.fillRect(sx-w*.2,top-h*.1,w*.4,h*.34);g.restore()}
 rr(g,-w*.14,D.big?-h*.27:-h*.4,w*.28,h*.085,w*.01,'#eef0f2','#333',1);
 g.fillStyle='#b7bcc8';for(const s of (C.power>1.1?[-1,1]:[-1])){g.beginPath();g.ellipse(s*w*.3,-h*.15,w*.045,h*.028,0,0,7);g.fill();g.fillStyle='#111';g.beginPath();g.ellipse(s*w*.3,-h*.15,w*.028,h*.018,0,0,7);g.fill();g.fillStyle='#b7bcc8'}
 g.restore()}

// الدواليب الخلفية فقط، ولا يظهر منها إلا ما تحت الهيكل: مطاط عريض بحواف مستديرة ونقشة تتحرك مع السير
function wheels3D(g,w,h,spin){
 const tw=w*.21,th=h*.36,x0=w*.355;
 // ظل أسفل السيارة والمحور الخلفي
 g.fillStyle='#05060a';g.fillRect(-w*.33,-h*.2,w*.66,h*.1);
 g.fillStyle='#1b1e27';g.fillRect(-x0,-h*.11,x0*2,h*.028);g.beginPath();g.ellipse(0,-h*.096,w*.055,h*.038,0,0,7);g.fill();
 for(const s of [-1,1]){const x=s*x0,l=x-tw/2;
  const side=g.createLinearGradient(l,0,l+tw,0);side.addColorStop(0,'#030304');side.addColorStop(.18,'#1d1f26');side.addColorStop(.5,'#2e313b');side.addColorStop(.82,'#1d1f26');side.addColorStop(1,'#030304');
  rr(g,l,-th,tw,th,tw*.2,side);
  g.save();g.beginPath();g.rect(l+tw*.07,-th+2,tw*.86,th-4);g.clip();
  // قنوات طولية ثم فصوص النقشة المتحركة
  const sp=th/6,o=(((-spin*th*.16)%sp)+sp)%sp;g.strokeStyle='#040406';g.lineWidth=Math.max(1.2,th*.05);
  for(let k=-1;k<7;k++){const y=-th+k*sp+o;g.beginPath();g.moveTo(l,y-sp*.35);g.lineTo(x-tw*.14,y+sp*.2);g.moveTo(x+tw*.14,y+sp*.2);g.lineTo(l+tw,y-sp*.35);g.moveTo(x-tw*.1,y+sp*.45);g.lineTo(x+tw*.1,y+sp*.45);g.stroke()}
  g.lineWidth=Math.max(1.5,tw*.055);g.beginPath();for(const dx of [-.15,.15]){g.moveTo(x+tw*dx,-th);g.lineTo(x+tw*dx,0)}g.stroke();g.restore();
  // استدارة الإطار وملامسته للأرض
  const round=g.createLinearGradient(0,-th,0,0);round.addColorStop(0,'rgba(0,0,0,.85)');round.addColorStop(.55,'rgba(0,0,0,0)');round.addColorStop(.86,'rgba(160,170,195,.16)');round.addColorStop(1,'rgba(0,0,0,.6)');rr(g,l,-th,tw,th,tw*.2,round,'#000',1.2);
  g.fillStyle='#000c';g.beginPath();g.ellipse(x,0,tw*.62,Math.max(2,h*.018),0,0,7);g.fill()}}

// ---------- الإسقاط ----------
function camera3D(){const cock=view()==='cockpit';
 return{cock,cx:W/2,hy:cock?H*.385:H*.345,f:W*(cock?.56:.6),ch:cock?1.45:2.5,zp:cock?.2:6.4,
  x:laneX(car.ly)+(cock?-.38:0),yaw:cock?car.yaw:0}}
function bendTable(d){const t=[];let dx=0,off=0;for(let z=0;z<=230;z+=2){t.push(off);dx+=curveAt(d+z/ZS)*.0042;off+=dx}return z=>{const k=clamp(z/2,0,t.length-1.001),n=k|0;return t[n]+(t[n+1]-t[n])*(k-n)}}
const proj=(C,B,x,z,y=0)=>{z=Math.max(z,.6);const s=C.f/z;return[C.cx+(x+B(z)-C.x)*s,C.hy+(C.ch-y)*s,s]};

function road3D(C,B,R,rain){
 const d=car.d*ZS,ri=ROADS.indexOf(R),night=clamp(SK.dark/.46,0,1),hy=C.hy,far=220,near=1.2;
 const Z=[];for(let z=near;z<far;z*=1.09)Z.push(z);Z.push(far);
 const strip=(x0,x1,col,a=near,b=far)=>{g.fillStyle=col;g.beginPath();for(const z of Z)if(z>=a&&z<=b){const p=proj(C,B,x0,z);g.lineTo(p[0],p[1])}for(let n=Z.length-1;n>=0;n--){const z=Z[n];if(z>=a&&z<=b){const p=proj(C,B,x1,z);g.lineTo(p[0],p[1])}}g.closePath();g.fill()};
 const quad=(x0,x1,z0,z1,col)=>{if(z1<near)return;z0=Math.max(z0,near);const a=proj(C,B,x0,z0),b=proj(C,B,x1,z0),c=proj(C,B,x1,z1),e=proj(C,B,x0,z1);g.fillStyle=col;g.beginPath();g.moveTo(a[0],a[1]);g.lineTo(b[0],b[1]);g.lineTo(c[0],c[1]);g.lineTo(e[0],e[1]);g.fill()};
 const gr=g.createLinearGradient(0,hy,0,H);gr.addColorStop(0,hexMix(R.mid,SK.haze,.45));gr.addColorStop(.35,R.mid);gr.addColorStop(1,hexMix(R.mid,'#000000',.35));g.fillStyle=gr;g.fillRect(0,hy,W,H-hy);
 // خطوط الأرض تعطي إحساس السرعة
 for(let k=Math.floor(d/12);k*12-d<90;k++)if(k&1){const z0=k*12-d,z1=z0+12;if(z1>near)quad(-70,70,z0,z1,'rgba(0,0,0,.09)')}
 const E=LW*2;strip(-E-1.4,E+1.4,R.edge);
 const s=g.createLinearGradient(0,hy,0,H);s.addColorStop(0,hexMix(R.top,SK.haze,.4));s.addColorStop(.25,R.top);s.addColorStop(1,hexMix(R.top,'#000000',.22));strip(-E,E,s);
 if(!ri){for(let k=Math.floor(d/4);k*4-d<70;k++){const z0=k*4-d,c=k&1?'#d8403a':'#e8ecf2';quad(-E-.75,-E,z0,z0+4,c);quad(E,E+.75,z0,z0+4,c)}
  for(let k=Math.floor(d/9);k*9-d<130;k++){const z0=k*9-d;for(const l of [-1,0,1])quad(l*LW-.09,l*LW+.09,z0,z0+4,'#e9edf4d8')}
  strip(-E+.25,-E+.45,'#ffd23f');strip(E-.45,E-.25,'#e9edf4')}
 else for(const l of [0,1,2,3])for(const s2 of [-.8,.8])strip(laneX(l)+s2-.28,laneX(l)+s2+.28,'rgba(0,0,0,.17)',near,120);
 for(let n=0;n<70;n++){const z=((hash(n)*80-d)%80+80)%80+near,x=(hash(n+9)-.5)*E*1.9,p=proj(C,B,x,z);g.fillStyle=hash(n+3)<.5?'rgba(255,255,255,.09)':'rgba(0,0,0,.2)';g.fillRect(p[0],p[1],p[2]*.09,Math.max(1,p[2]*.018))}
 if(rain&&BG){g.save();g.beginPath();for(const z of Z){const p=proj(C,B,-E-1.4,z);g.lineTo(p[0],p[1])}for(let n=Z.length-1;n>=0;n--){const p=proj(C,B,E+1.4,Z[n]);g.lineTo(p[0],p[1])}g.closePath();g.clip();
  g.fillStyle='rgba(20,30,55,.28)';g.fillRect(0,hy,W,H-hy);ripple(BG,hy,hy,H,.55);g.restore();
  g.fillStyle='rgba(200,225,255,.11)';for(let n=0;n<16;n++){const z=((hash(n*5)*60-d)%60+60)%60+3,p=proj(C,B,(hash(n*7)-.5)*E*1.8,z);g.beginPath();g.ellipse(p[0],p[1],p[2]*(.5+hash(n)),p[2]*.05,0,0,7);g.fill()}}
 // مطبات
 if(mode!=='race')for(let n=Math.max(0,Math.floor(car.d*24/BUMP_SEG)-1);n<=Math.floor(car.d*24/BUMP_SEG)+1;n++){const z=(bumpPos(n)/24-car.d)*ZS+C.zp;if(z>near&&z<far)for(const l of [0,1,2,3]){quad(laneX(l)-1.3,laneX(l)+1.3,z,z+.8,'#15171d');quad(laneX(l)-.45,laneX(l)+.45,z,z+.8,'#d0a92a')}}
 return{quad,near,far}}

// أشياء جانب الطريق والسيارات مرتبة من الأبعد للأقرب
function objects3D(C,B,R,rain,post){
 const d=car.d*ZS,ri=ROADS.indexOf(R),night=clamp((SK.dark-.1)/.3,0,1),E=LW*2,list=[];
 for(let k=Math.floor(d/11);k*11-d<190;k++){const z=k*11-d;if(z<1.5)continue;
  for(const s of [-1,1]){const h=hash(k*3+s);list.push({z:z+h*4,draw:p=>{const v=(k&1023)%3,img=once(R.deco+v,()=>deco(R.deco,v)),hm=R.deco==='bush'?2.4:R.deco==='rock'?3.2:5.5,sc=p[2]*hm/80;swayDraw(g,img,p[0],p[1],80*sc,96*sc,k*1.7+s,R.deco)},x:s*(E+4+h*9)})}}
 if(!ri)for(let k=Math.floor(d/32);k*32-d<200;k++){const z=k*32-d;if(z<2)continue;for(const s of [-1,1])list.push({z,x:s*(E+1.6),draw:p=>{const m=p[2];g.fillStyle='#4a5266';g.fillRect(p[0]-m*.09,p[1]-m*6.2,m*.18,m*6.2);g.fillRect(s<0?p[0]:p[0]-m*1.3,p[1]-m*6.2,m*1.3,m*.14);
   const lx=p[0]-s*m*1.3;g.fillStyle=night?'#fff2c0':'#c2c8d6';g.fillRect(lx-m*.3,p[1]-m*6.12,m*.6,m*.18);if(night){g.save();g.globalCompositeOperation='lighter';const q=g.createRadialGradient(lx,p[1]-m*6,0,lx,p[1]-m*6,m*1.7);q.addColorStop(0,`rgba(255,226,150,${.6*night})`);q.addColorStop(1,'rgba(255,226,150,0)');g.fillStyle=q;g.fillRect(lx-m*2,p[1]-m*8,m*4,m*4);g.restore()}}})}
 const wet=(p,h,fn)=>{if(!rain)return;g.save();g.globalAlpha=.28;g.translate(0,2*p[1]);g.scale(1,-1);fn();g.restore()};
 for(const t of [...traffic,...foes]){const z=(t.d-car.d)*ZS+C.zp;if(z<(C.cock?2.2:1.8)||z>200)continue;list.push({z,x:laneX(t.lane),draw:p=>{const f=()=>rearCar(g,p[0],p[1],p[2],t.j,{spin:t.d*2.4});wet(p,0,f);f();
    if(night){g.save();g.globalCompositeOperation='lighter';g.fillStyle=`rgba(255,40,40,${.22*night})`;for(const s of [-.6,.6]){g.beginPath();g.arc(p[0]+s*p[2],p[1]-p[2]*.7,p[2]*.28,0,7);g.fill()}g.restore()}}})}
 if(mode!=='race')for(const i of items){const z=(i.d-car.d)*ZS+C.zp;if(z<2||z>150)continue;list.push({z,x:laneX(i.lane),draw:p=>{const y=p[1]-p[2]*(1+Math.sin(clock*5+i.d)*.12),r=p[2]*.55;g.fillStyle=i.gas?'#c9851a':i.n2o?'#2f86d8':'#1f9d5a';g.beginPath();g.arc(p[0],y,r,0,7);g.fill();g.strokeStyle='#fff';g.lineWidth=Math.max(1,r*.1);g.stroke();text(i.gas?'⛽':i.n2o?'N₂O':'$',p[0],y+r*.33,Math.max(6,r*(i.n2o&&!i.gas?.75:1.1)))}})}
 if(mode==='race'&&race.ghost&&count<=0){const G=race.ghost,n=time*5,a=G.pts[Math.min(G.pts.length-1,n|0)]||0,b=G.pts[Math.min(G.pts.length-1,(n|0)+1)]||a,z=(a+(b-a)*(n%1)-car.d)*ZS+C.zp;
  if(z>2&&z<180&&CARS[G.car])list.push({z,x:laneX(3),draw:p=>{g.save();g.globalAlpha=.4;rearCar(g,p[0],p[1],p[2],G.car);g.restore();text('👻',p[0],p[1]-p[2]*2.2,Math.max(9,p[2]*.6))}})}
 const gate=(dist,label,col)=>{const z=(dist-car.d)*ZS+C.zp;if(z>1.5&&z<200)list.push({z,x:0,draw:p=>{const m=p[2],w=E*m+m;g.fillStyle='#d8dbe2';g.fillRect(p[0]-w,p[1]-m*5.2,m*.3,m*5.2);g.fillRect(p[0]+w-m*.3,p[1]-m*5.2,m*.3,m*5.2);g.fillStyle=col;g.fillRect(p[0]-w,p[1]-m*5.2,w*2,m*1.1);text(label,p[0],p[1]-m*4.35,Math.max(7,m*.85),'#111')}})};
 if(mode==='race')gate(race.len,T('النهاية','FINISH'),'#f2f2f2');if(mode==='story')gate(mission.next,T('محطة','STOP'),'#ffc21a');
 if(!C.cock)list.push({z:C.zp,x:laneX(car.ly),me:1,draw:p=>{const m=mods(save.car),o={hue:m.hue,brake:pedal.brake>0,roll:car.roll,spin:car.tread,steer:car.steer,hop:(car.R.wy||0)*p[2]/48,bob:((car.F.y+car.R.y)*.5-(car.R.wy||0))*p[2]/48+(car.F.y-car.R.y)*p[2]/150+(car.on&&car.v<1?Math.sin(clock*55)*.6:0)},f=()=>{carSide(C,B,m.hue,car.roll);rearCar(g,p[0],p[1],p[2],save.car,o)};wet(p,0,f);f();smoke3D(p,p[2])}});
 const tg=mode==='open'?taxiTarget():null;if(tg!==null){const z=(tg-car.d)*ZS+C.zp;if(z>1.5&&z<200)list.push({z,x:E+1,draw:p=>passenger(p[0],p[1],p[2]*.95)})}
 list.sort((a,b)=>b.z-a.z);let done=false;for(const o of list){if(!done&&o.z<=C.zp+1){done=true;post()}o.draw(proj(C,B,o.x,o.z))}if(!done)post()}

// لمعان الشمس على الإسفلت
function sunStreak(C,rain){if(!fxOn()||SK.dark>.3)return;g.save();g.globalCompositeOperation='lighter';g.translate(clamp(SUN.x,W*.2,W*.8),C.hy+4);g.scale(1,3.2);const q=g.createRadialGradient(0,20,0,0,20,90);q.addColorStop(0,`rgba(255,215,150,${rain?.28:.15})`);q.addColorStop(1,'rgba(255,215,150,0)');g.fillStyle=q;g.fillRect(-90,0,180,110);g.restore()}

function carSide(C,B,hue,roll){const yaw=car.yaw;if(Math.abs(yaw)<.015)return;
 const D=carDims(save.car),x=laneX(car.ly),s=yaw>0?-1:1,len=D.big?6:4.2,col=carColor(save.car,hue),lean=roll*D.h*.7;
 const P=(dx,z,y)=>proj(C,B,x+dx+(y>.5?lean:0),z,y),rx=s*D.w*.46,fx=rx+Math.sin(yaw)*len,z1=C.zp+len*Math.cos(yaw);
 const face=(fill,...pts)=>{g.fillStyle=fill;g.beginPath();for(const q of pts)g.lineTo(q[0],q[1]);g.closePath();g.fill()};
 face(shadeRGB(col,-.3),P(rx,C.zp,.3),P(fx,z1,.3),P(fx,z1,D.h*.55),P(rx,C.zp,D.h*.57));
 face('#1c2a44',P(rx*.85,C.zp,D.h*.6),P(fx-rx*.2,z1-len*.3,D.h*.6),P(fx-rx*.35,z1-len*.45,D.h*.93),P(rx*.65,C.zp,D.h*.95))}
// دخان وعوادم خلف السيارة: يندفع مع اتجاه الحركة، للأمام عند الرجوع
function smoke3D(p,m){
 const back=car.gear<0?-1:1,R=roadNow(),dirt=R===ROADS[0]?null:R===ROADS[1]?'96,66,42':R===ROADS[3]?'214,172,100':'160,140,110',{w,h}=carDims(save.car);
 if((car.slide>.25||car.ws>0||car.burn||dirt&&car.v>6&&Math.random()<.4)&&!paused)for(const s of [-1,1])puff(p[0]+s*w*.45*m,p[1]-6,dirt||'222,226,234',s*(20+Math.random()*60)-car.vl*40,back>0?10+Math.random()*50:-40-Math.random()*60,car.ws>0?7:4,car.ws>0?1:.6);
 if(car.on&&Math.random()<.15+pedal.gas*.3)puff(p[0]-w*.3*m,p[1]-h*.15*m,car.dmg+bodyDmg()>.6?'40,40,45':'185,190,200',-10,back*14,3,.5);
 if(car.flame>0||car.boost>0){const x=p[0]-w*.3*m,y=p[1]-h*.15*m,r=m*(.1+Math.random()*.08);g.fillStyle=car.boost>0?'#4ac8ff':'#ff8a2a';g.beginPath();g.ellipse(x,y+r*.6,r,r*1.5,0,0,7);g.fill();g.fillStyle='#fff';g.beginPath();g.arc(x,y,r*.5,0,7);g.fill()}
 if(car.temp>112||car.dmg+bodyDmg()>.6)puff(p[0],p[1]-h*m*.8,car.broken?'50,50,55':'220,224,232',(Math.random()-.5)*40,-60,8,1.2)}

// ---------- المرايا ----------
function mirror(x,y,w,h,side,R){
 const col=carColor(save.car,mods(save.car).hue),hy=y+h*.36,f=w*(side?.75:.6),ch=1.3,camX=laneX(car.ly)+side*1.15,cx=x+w/2-side*w*.16,d=car.d*ZS;
 const pr=(wx,z)=>{const s=f/Math.max(z,.8);return[cx+(wx-camX)*s,hy+ch*s,s]};
 g.save();rr(g,x-5,y-5,w+10,h+10,14,'#0c0d11');rr(g,x,y,w,h,10);g.clip();
 const sky=g.createLinearGradient(0,y,0,hy);sky.addColorStop(0,SK.top);sky.addColorStop(1,SK.low);g.fillStyle=sky;g.fillRect(x,y,w,h);
 g.fillStyle=R.mid;g.fillRect(x,hy,w,h);
 const E=LW*2,strip=(a,b,c)=>{const p=pr(a,120),q=pr(b,120),r=pr(b,1),s=pr(a,1);g.fillStyle=c;g.beginPath();g.moveTo(p[0],p[1]);g.lineTo(q[0],q[1]);g.lineTo(r[0],r[1]);g.lineTo(s[0],s[1]);g.fill()};
 strip(-E,E,R.top);
 if(R===ROADS[0])for(let k=0;k<9;k++){const z=k*9+((d%9)+9)%9;for(const l of [-1,0,1]){const a=pr(l*LW-.1,z),b=pr(l*LW+.1,z),c=pr(l*LW+.1,z+4),e=pr(l*LW-.1,z+4);g.fillStyle='#e9edf4c0';g.beginPath();g.moveTo(a[0],a[1]);g.lineTo(b[0],b[1]);g.lineTo(c[0],c[1]);g.lineTo(e[0],e[1]);g.fill()}}
 for(const t of [...traffic,...foes].filter(t=>t.d<car.d).sort((a,b)=>a.d-b.d)){const z=(car.d-t.d)*ZS;if(z<1.5||z>100)continue;const p=pr(laneX(t.lane),z);rearCar(g,p[0],p[1],p[2],t.j,{front:true})}
 if(SK.dark>.2){g.fillStyle=`rgba(3,6,24,${SK.dark*.5})`;g.fillRect(x,y,w,h)}
 // جانب سيارتك يظهر في المرآة الجانبية
 if(side){const e=side<0?x+w:x,s=side<0?-1:1;g.fillStyle=shadeRGB(col,-.15);g.beginPath();g.moveTo(e,y+h*.35);g.quadraticCurveTo(e+s*w*.2,y+h*.55,e+s*w*.24,y+h);g.lineTo(e,y+h);g.fill();g.fillStyle='#ffffff40';g.fillRect(Math.min(e,e+s*w*.14),y+h*.55,w*.14,2)}
 g.fillStyle='#ffffff12';g.beginPath();g.moveTo(x,y);g.lineTo(x+w*.45,y);g.lineTo(x+w*.2,y+h);g.lineTo(x,y+h);g.fill();
 g.restore();rr(g,x,y,w,h,10,null,'#5a6172',2)}

// ---------- المقصورة: لكل سيارة داخليتها ----------
const TRIMS=[['#6b4a2c','#3f2a18','wood'],['#1c1e24','#0c0d11','carbon'],['#8d94a3','#4a505d','alloy'],['#7a2f2a','#431714','leather'],['#3a4a63','#1d2636','paint'],['#b59a6a','#6e5a38','beige']];
function cabinStyle(i){const C=CARS[i],h=n=>hash(i*13+n);
 const kind=C.gems?'super':C.h>55?'truck':C.top>=1.05?'sport':C.h>44?'suv':C.top<.8?'classic':'modern';
 const trim=TRIMS[kind==='classic'?(h(1)<.5?0:5):kind==='super'?1:kind==='truck'?(h(1)<.5?4:5):h(1)*5|0];
 return{kind,trim,accent:['#3ae0ff','#ffc24b','#ff4f4f','#63ff9e','#c38bff','#ffffff'][h(2)*6|0],spokes:kind==='truck'?2:kind==='classic'?(h(3)<.5?2:4):kind==='sport'||kind==='super'?3:h(3)<.5?3:4,
  flat:kind==='sport'&&h(4)<.6||kind==='super',rim:kind==='classic'?'#2b2118':kind==='sport'&&h(5)<.5?'#4a1414':'#16171d',buttons:kind==='classic'?0:kind==='truck'?10:4+(h(6)*5|0),round:h(7)<.5||kind==='classic',screen:kind!=='classic'&&kind!=='truck'}}
function cockpit(R,rain){
 const S=cabinStyle(save.car),col=carColor(save.car,mods(save.car).hue),truck=S.kind==='truck',top=truck?H*.66:H*.615,cx=W/2,shakeY=(car.F.y+car.R.y)*.3;
 // زجاج مبلل ومساحات
 if(rain){g.save();for(let i=0;i<90;i++){const x=hash(i*3)*W,y=50+hash(i*7)*(top-60),born=(clock*(.35+hash(i))+hash(i+5))%1;
    if(wipers){const a=wipeAng(),side=x<cx?cx*.55:cx*1.55,pa=Math.atan2(y-top,x-side);if(Math.abs(pa-(-Math.PI+a))<.55)continue}
    g.fillStyle=`rgba(200,225,255,${.5*(1-born*.6)})`;g.beginPath();g.ellipse(x,y+born*born*20,1.8+hash(i)*2.6,2.4+hash(i)*3.4,0,0,7);g.fill()}g.restore()}
 if(wipers){const a=wipeAng();for(const side of [cx*.55,cx*1.55]){const ex=side+Math.cos(-Math.PI+a)*230,ey=top+Math.sin(-Math.PI+a)*230;g.strokeStyle='#0b0c10';g.lineWidth=7;g.lineCap='round';g.beginPath();g.moveTo(side,top+6);g.lineTo(ex,ey);g.stroke();g.lineCap='butt'}}
 g.save();g.translate(0,shakeY);
 // غطاء المحرك بلون السيارة
 const hd=g.createLinearGradient(0,top-52,0,top);hd.addColorStop(0,shadeRGB(col,.3));hd.addColorStop(1,shadeRGB(col,-.35));
 if(!truck){g.fillStyle=hd;g.beginPath();g.moveTo(cx-W*.36,top+10);g.quadraticCurveTo(cx-W*.2,top-44,cx,top-48);g.quadraticCurveTo(cx+W*.2,top-44,cx+W*.36,top+10);g.fill();g.strokeStyle='#ffffff30';g.lineWidth=2;for(const s of [-1,1]){g.beginPath();g.moveTo(cx+s*W*.13,top);g.lineTo(cx+s*W*.07,top-42);g.stroke()}}
 // السقف والأعمدة
 const pil=g.createLinearGradient(0,0,W,0);pil.addColorStop(0,'#14161d');pil.addColorStop(.5,'#262a35');pil.addColorStop(1,'#14161d');g.fillStyle=pil;
 const lean=truck?.035:.085;g.beginPath();g.moveTo(-20,-20);g.lineTo(W*lean+70,-20);g.lineTo(W*.028,top+30);g.lineTo(-20,top+30);g.fill();
 g.beginPath();g.moveTo(W+20,-20);g.lineTo(W-W*lean-70,-20);g.lineTo(W*.972,top+30);g.lineTo(W+20,top+30);g.fill();g.fillRect(-20,-20,W+40,truck?78:64);
 // لوحة القيادة
 const dash=g.createLinearGradient(0,top-10,0,H);dash.addColorStop(0,'#2b2f3b');dash.addColorStop(.08,'#1a1d25');dash.addColorStop(1,'#08090d');g.fillStyle=dash;
 g.beginPath();g.moveTo(-20,top+22);g.quadraticCurveTo(W*.2,top,cx-190,top+6);g.quadraticCurveTo(cx,top-34,cx+190,top+6);g.quadraticCurveTo(W*.8,top,W+20,top+22);g.lineTo(W+20,H+30);g.lineTo(-20,H+30);g.fill();
 g.strokeStyle=S.accent+'99';g.lineWidth=2.5;g.stroke();
 // شريط الزينة حسب الخامة
 const tr=g.createLinearGradient(0,top+22,0,top+46);tr.addColorStop(0,S.trim[0]);tr.addColorStop(1,S.trim[1]);
 for(const [a,b] of [[24,cx-200],[cx+200,W-24]]){rr(g,a,top+24,b-a,22,8,tr);g.save();g.beginPath();g.rect(a,top+24,b-a,22);g.clip();g.lineWidth=1.2;
  if(S.trim[2]==='wood'){g.strokeStyle='#2414088c';for(let n=0;n<14;n++){g.beginPath();g.moveTo(a,top+24+hash(n)*22);g.bezierCurveTo(a+100,top+22+hash(n+2)*26,b-100,top+22+hash(n+4)*26,b,top+24+hash(n+1)*22);g.stroke()}}
  else if(S.trim[2]==='carbon'){g.fillStyle='#ffffff14';for(let x=a;x<b;x+=8)for(let y=0;y<22;y+=8)g.fillRect(x+(y/8&1)*4,top+24+y,4,4)}
  else if(S.trim[2]==='leather'||S.trim[2]==='beige'){g.strokeStyle='#ffffff70';g.setLineDash([5,5]);g.beginPath();g.moveTo(a,top+29);g.lineTo(b,top+29);g.stroke();g.setLineDash([])}
  else{g.fillStyle='#ffffff30';g.fillRect(a,top+27,b-a,2)}g.restore()}
 // فتحات التكييف
 for(const x of [cx-262,cx+262]){if(S.round){for(const dx of [-24,24]){g.fillStyle='#07080b';g.beginPath();g.arc(x+dx,top+68,19,0,7);g.fill();g.strokeStyle='#8a93a8';g.lineWidth=3;g.stroke();g.lineWidth=1.5;for(let n=-9;n<=9;n+=6){g.beginPath();g.moveTo(x+dx-15,top+68+n);g.lineTo(x+dx+15,top+68+n);g.stroke()}}}
  else{rr(g,x-48,top+52,96,32,7,'#07080b','#8a93a8',2);g.strokeStyle='#6a7286';g.lineWidth=2;for(let n=8;n<30;n+=7){g.beginPath();g.moveTo(x-42,top+52+n);g.lineTo(x+42,top+52+n);g.stroke()}g.fillStyle=S.accent;g.fillRect(x-4,top+62,8,12)}}
 // مفاتيح الشاحنة أو شاشة أو مذياع
 if(S.kind==='truck')for(let n=0;n<10;n++){const x=cx-366+(n%5)*20;rr(g,x,top+92+(n>4?26:0),15,20,3,'#23262f','#666e80',1);g.fillStyle=hash(n+save.car)<.4?S.accent:'#444';g.fillRect(x+4,top+96+(n>4?26:0),7,3)}
 rr(g,cx+178,top+92,100,46,6,S.screen?'#06121f':'#2a1d10','#8a93a8',2);text(S.screen?`${(car.d/1000).toFixed(2)} km`:'FM 98.5',cx+228,top+112,13,S.screen?S.accent:'#ffb54a');text(rain?'🌧':SK.dark>.25?'🌙':'☀️',cx+228,top+132,13);
 g.restore();
 const dt=paused?0:clamp(clock-animClock,0,.05);animClock=clock;
 const WR=truck?164:150,wy=H+8+shakeY*.5;
 hangingCharm(cx+96,128,dt);steeringWheel(S,cx,wy,WR);handsDraw=()=>driverHands(cx,wy,WR,dt)}
function steeringWheel(S,x,y,R){
 g.save();g.translate(x,y);g.rotate(dragSteer!==null?wheelAng:car.steer*maxAng());
 const ring=(r0,flat)=>{g.beginPath();if(flat){g.arc(0,0,r0,Math.PI*.78,Math.PI*2.22);g.closePath()}else g.arc(0,0,r0,0,7)};
 g.strokeStyle='#aab3c8';g.lineWidth=29;ring(R,S.flat);g.stroke();g.strokeStyle='#000a';g.lineWidth=26;ring(R,S.flat);g.stroke();g.strokeStyle=S.rim;g.lineWidth=24;ring(R,S.flat);g.stroke();
 g.strokeStyle='#ffffff26';g.lineWidth=5;ring(R+6,S.flat);g.stroke();
 if(S.kind==='sport'||S.kind==='super'){g.strokeStyle=S.accent;g.lineWidth=24;g.beginPath();g.arc(0,0,R,-Math.PI/2-.05,-Math.PI/2+.05);g.stroke()}
 const angs=S.spokes===2?[Math.PI,0]:S.spokes===3?[Math.PI,0,Math.PI/2]:[Math.PI*1.04,-Math.PI*.04,Math.PI*.7,Math.PI*.3];
 for(const a of angs){g.save();g.rotate(a);const q=g.createLinearGradient(0,-16,0,16);q.addColorStop(0,S.kind==='classic'?'#555':'#8a93a8');q.addColorStop(.5,'#2a2e39');q.addColorStop(1,'#14161d');g.fillStyle=q;g.beginPath();g.moveTo(30,-22);g.lineTo(R-10,-11);g.lineTo(R-10,11);g.lineTo(30,22);g.fill();g.restore()}
 // أزرار المقود
 for(let n=0;n<S.buttons;n++){const s=n&1?1:-1,k=n>>1,bx=s*(50+(k%3)*22),by=-34+(k/3|0)*17;g.fillStyle='#0b0c10';g.beginPath();g.arc(bx,by,8,0,7);g.fill();g.fillStyle=n<2?S.accent:'#aab';g.beginPath();g.arc(bx,by,3.2,0,7);g.fill()}
 const hub=g.createRadialGradient(-10,-12,4,0,0,44);hub.addColorStop(0,'#4a5162');hub.addColorStop(1,'#11131a');g.fillStyle=hub;g.beginPath();g.arc(0,0,42,0,7);g.fill();g.strokeStyle=S.accent;g.lineWidth=2.5;g.stroke();text('📯',0,-14,17);
 g.restore()}
function padWheel(){const{x,y,r}=touchWheel(),S=cabinStyle(save.car),on=dragSteer!==null;
 g.save();g.translate(x,y);g.fillStyle=on?'#0b0e1799':'#0b0e1766';g.beginPath();g.arc(0,0,r+4,0,7);g.fill();g.rotate(on?wheelAng:car.steer*maxAng());
 g.strokeStyle='#c3cbe0';g.lineWidth=17;g.beginPath();g.arc(0,0,r-9,0,7);g.stroke();g.strokeStyle=S.rim;g.lineWidth=13;g.stroke();
 g.strokeStyle='#9aa4bd';g.lineWidth=10;g.beginPath();for(const a of [0,Math.PI,Math.PI/2]){g.moveTo(0,0);g.lineTo(Math.cos(a)*(r-14),Math.sin(a)*(r-14))}g.stroke();
 g.strokeStyle=S.accent;g.lineWidth=13;g.beginPath();g.arc(0,0,r-9,-Math.PI/2-.1,-Math.PI/2+.1);g.stroke();
 g.fillStyle='#2a2f3d';g.beginPath();g.arc(0,0,19,0,7);g.fill();g.strokeStyle=S.accent;g.lineWidth=2;g.stroke();g.restore();
 text(heavy()?T('ثقيل','HEAVY'):T('خفيف','LIGHT'),x,y+5,11,'#cfe9ff')}
// ---------- يدا السائق على المقود، واليمنى تنزل لناقل الحركة عند التبديل ----------
let handsDraw=()=>{},shiftAnim=0,lastGear=0,animClock=0,charm=0,charmV=0;
function driverHands(cx,cy,R,dt){
 if(car.gear!==lastGear){lastGear=car.gear;if(!save.auto)shiftAnim=.55}
 shiftAnim=Math.max(0,shiftAnim-dt);
 const rot=clamp(dragSteer!==null?wheelAng:car.steer*maxAng(),-.45,.45),skin='#c98d63',dark='#8f5c3d';
 for(const s of [-1,1]){const a=-Math.PI/2+s*1.01+rot;let hx=cx+Math.cos(a)*R,hy=cy+Math.sin(a)*R,away=0;
  if(s>0&&shiftAnim>0){away=Math.sin((1-shiftAnim/.55)*Math.PI);hx+=(W*.605-hx)*away;hy+=(H-6-hy)*away}
  const sx=cx+s*285,sy=H+85,ex=sx+(hx-sx)*.52+s*26,ey=sy+(hy-sy)*.52+18;
  g.lineCap='round';
  // الكمّ ثم الساعد
  g.strokeStyle='#1d2a44';g.lineWidth=62;g.beginPath();g.moveTo(sx,sy);g.lineTo(ex,ey);g.stroke();
  g.strokeStyle='#2c3f66';g.lineWidth=38;g.beginPath();g.moveTo(sx-s*5,sy-5);g.lineTo(ex-s*3,ey-4);g.stroke();
  g.strokeStyle=dark;g.lineWidth=36;g.beginPath();g.moveTo(ex,ey);g.lineTo(hx,hy);g.stroke();
  g.strokeStyle=skin;g.lineWidth=28;g.beginPath();g.moveTo(ex,ey);g.lineTo(hx,hy);g.stroke();
  if(s<0){const wx=hx+(ex-hx)*.3,wy=hy+(ey-hy)*.3;g.save();g.translate(wx,wy);g.rotate(Math.atan2(ey-hy,ex-hx));rr(g,-7,-19,14,38,4,'#15171d');rr(g,-10,-10,20,20,7,'#0b1c2c','#c9ced8',2);g.restore()}
  // الكف والأصابع تلتف حول الإطار
  g.save();g.translate(hx,hy);g.rotate(away>.5?0:a+Math.PI/2);
  g.fillStyle=skin;g.strokeStyle=dark;g.lineWidth=2;g.beginPath();g.ellipse(0,3,25,19,0,0,7);g.fill();g.stroke();
  for(let n=0;n<4;n++){rr(g,-23+n*11.5,-19,10.5,27,5,skin,dark,1.5);g.fillStyle='#e9bb99';g.fillRect(-21+n*11.5,-16,6,5)}
  g.save();g.translate(-s*20,12);g.rotate(s*.75);rr(g,-7,-9,14,28,7,skin,dark,1.5);g.restore();g.restore()}
 g.lineCap='butt'}
function hangingCharm(x,y,dt){
 charmV+=((-car.roll*5-charm)*42-charmV*1.7)*dt;charm+=charmV*dt;
 g.save();g.translate(x,y);g.rotate(charm+(car.v>1?Math.sin(clock*7)*.015*Math.min(1,car.v/20):0));
 g.strokeStyle='#d8dbe2';g.lineWidth=1.5;g.beginPath();g.moveTo(0,0);g.lineTo(0,34);g.stroke();
 g.fillStyle='#1f9d5a';for(let n=0;n<3;n++){g.beginPath();g.moveTo(0,32+n*9);g.lineTo(-10-n*4,48+n*9);g.lineTo(10+n*4,48+n*9);g.fill()}
 g.fillStyle='#6b4a2c';g.fillRect(-3,66,6,8);g.restore()}
let wipers=false,hazard=false;
const wipeAng=()=>(1-Math.cos(clock*4.2))/2*2.2+.25;

// ---------- العالم ثلاثي الأبعاد ----------
function world3D(){
 const R=roadNow(),rain=mode==='open'&&rainNow(),C=camera3D(),B=bendTable(car.d);
 if(!paused)car.tread=(car.tread||0)+clamp(car.v,-9,9)/60*4.2;
 if(C.cock)C.hy+=(car.F.y+car.R.y)*1.5+(car.F.y-car.R.y)*1.1;
 SK=skyAt(phaseNow(clock+(save.played||0)));
 heading+=curveAt(car.d)*car.v*(paused?0:1/60);
 g.save();if(C.cock){C.cx-=C.f*C.yaw*.6;g.translate(W/2,C.hy);g.rotate(-car.roll*.8);g.scale(1.08,1.08);g.translate(-W/2,-C.hy)}
 scenery(g,W,H,C.hy,heading*9+car.d*.6+C.yaw*420,R);
 lightning(rain,C.hy);
 road3D(C,B,R,rain);
 sunStreak(C,rain);fog(C.hy-34,76,rain,9);
 if(SK.dark>0){g.fillStyle=`rgba(3,6,24,${SK.dark*.55})`;g.fillRect(0,0,W,H)}
 // أضواء سيارتك على الطريق
 if((car.on||car.high)&&SK.dark>.1){g.save();g.globalCompositeOperation='lighter';const far=car.high?60:28,a=proj(C,B,laneX(car.ly)-1.2,C.zp+1),b=proj(C,B,laneX(car.ly)+1.2,C.zp+1),c=proj(C,B,laneX(car.ly)+(car.high?6:4),C.zp+far),e=proj(C,B,laneX(car.ly)-(car.high?6:4),C.zp+far);
  const q=g.createLinearGradient(0,a[1],0,c[1]);q.addColorStop(0,`rgba(255,238,180,${SK.dark*.75})`);q.addColorStop(1,'rgba(255,238,180,0)');g.fillStyle=q;g.beginPath();g.moveTo(a[0],a[1]);g.lineTo(b[0],b[1]);g.lineTo(c[0],c[1]);g.lineTo(e[0],e[1]);g.fill();g.restore()}
 objects3D(C,B,R,rain,()=>{fog(C.hy-6,110,rain,16,.45);godRays();motionBlur(C.cx,C.hy,car.v)});
 g.restore();particles(rain,C.hy,R);
 drawParts();
 cinema(g,W,H*.75,paused?0:car.v,car.boost);
 if(C.cock){cockpit(R,rain);if(!(typeof picker==='function'&&picker()))mirror(W/2-125,66,250,62,0,R);const my=H*.615-92;mirror(W*.028+122,my,142,80,-1,R);mirror(W*.972-264,my,142,80,1,R)}
 if(hazard&&Math.floor(clock*2.4)%2){for(const s of [-1,1]){g.fillStyle='#63ff9e';const x=W/2+s*200,y=C.cock?H*.66:150;g.beginPath();g.moveTo(x+s*22,y);g.lineTo(x,y-14);g.lineTo(x,y+14);g.fill()}}
}
let heading=0;

// ---------- التوجيه: إمالة الهاتف أو سحب المقود أو زرّا اليمين واليسار ----------
let tilt=0,tiltSeen=false;
addEventListener('devicemotion',e=>{const a=e.accelerationIncludingGravity;if(!a||a.y===null)return;tiltSeen=true;
 const ang=screen.orientation?screen.orientation.angle:window.orientation||0;
 // الشاشة أفقية: المحور الطولي للهاتف يقيس ميلانه كالمقود
 let v=ang===270||ang===-90?-a.y:ang===90?a.y:rot?a.y:a.x*-1;
 if(save.tiltInv)v=-v;const n=clamp(v/3.6,-1,1);tilt+=((Math.abs(n)<.07?0:n)-tilt)*.25});
function askMotion(){const D=window.DeviceMotionEvent;if(D&&D.requestPermission)D.requestPermission().catch(()=>{})}
// ---------- الدركسون باللمس: يلتف بزاوية الإصبع حول مركزه ----------
let dragSteer=null,wheelAng=0,dragA=0,dragC=null;
const heavy=()=>!!save.heavy,maxAng=()=>heavy()?2.7:1.6;
const touchWheel=()=>({x:208,y:H-74,r:72}),useWheel=()=>save.wheelCtl!==false;
function grabWheel(x,y,cx,cy){dragC=[cx,cy];dragA=Math.atan2(y-cy,x-cx);wheelAng=car.steer*maxAng();dragSteer=car.steer}
function turnWheel(x,y){if(!dragC)return;const dx=x-dragC[0],dy=y-dragC[1],a=Math.atan2(dy,dx);let da=a-dragA;da-=Math.round(da/6.2832)*6.2832;dragA=a;
 if(Math.hypot(dx,dy)<14)return;wheelAng=clamp(wheelAng+da,-maxAng(),maxAng());dragSteer=wheelAng/maxAng()}
function dropWheel(){dragSteer=null;dragC=null}

// ---------- التوجيه والتزحيط وميلان الهيكل ----------
function steer(dt){
 if(!is3D()){car.steer=car.vl=car.roll=car.rv=car.yaw=car.slide=0;if(!Number.isInteger(car.lane))car.lane=clamp(Math.round(car.lane),0,3);return}
 const vals=Object.values(held),btnS=(vals.includes('right')?1:0)-(vals.includes('left')?1:0),kb=(keyS.ArrowDown?1:0)-(keyS.ArrowUp?1:0);
 const want=clamp(dragSteer!==null?dragSteer:btnS||kb?btnS||kb:save.tilt!==false?tilt:0,-1,1);
 // المقود الثقيل أبطأ في اللف والرجوع
 const rs=heavy()?(want?3.4:2.8):(want?8:10);car.steer+=(want-car.steer)*Math.min(1,dt*rs);
 const sp=clamp(car.v/9,0,1)*(car.gear<0?-1:1),rate=2.6-Math.min(1.1,car.v/60),target=car.steer*sp*rate;
 // التماسك: يقل على الطين والمطر والسرعة العالية، فتنزلق السيارة عند عكس المقود بسرعة
 const grip=roadNow().grip*(mode==='open'&&rainNow()?.6:1),ask=(target-car.vl)*9*grip/(1+Math.max(0,Math.abs(car.v)-15)/28),maxA=7.5*grip,acc=clamp(ask,-maxA,maxA);
 const sliding=Math.abs(car.v)>13&&Math.abs(ask)>maxA?clamp((Math.abs(ask)-maxA)/maxA,0,1):0;
 car.slide+=(sliding-car.slide)*Math.min(1,dt*(sliding>car.slide?14:2.5));
 car.vl+=acc*dt;
 const curve=curveAt(car.d)*Math.min(1,car.v/40)**2;
 car.lane=clamp(car.lane+(car.vl-curve*.45)*dt,-.45,3.45);if(car.lane<=-.45||car.lane>=3.45)car.vl*=.5;
 car.ly=car.lane;
 // الهيكل نابض: يميل عكس اللفة ثم يتأرجح ويستقر، وكلما كان المخمّد طريًّا مال أكثر
 const soft=.55+mods(save.car).soft*.22,speed=Math.min(1,Math.abs(car.v)/18);
 const lean=clamp(-(acc*.017+curve*.05)*soft*speed,-.15,.15);
 car.rv+=((lean-car.roll)*85-car.rv*7.5)*dt;car.roll+=car.rv*dt;
 // اتجاه مقدمة السيارة، ومع التزحيط يسبق الذيل
 const yaw=clamp((car.vl*.045+target*.025)*(car.gear<0?-1:1)+(target-car.vl)*.07*car.slide,-.3,.3);car.yaw+=(yaw-car.yaw)*Math.min(1,dt*9);
 if(car.slide>.2)car.v*=1-dt*.05*car.slide;
 driftScore(dt);
 if(car.v>8&&(car.lane<-.28||car.lane>3.28)){car.v*=1-dt*.35;shake=Math.max(shake,.12)}}
function driftScore(dt){
 car.driftWait=Math.max(0,(car.driftWait||0)-dt);
 if(mode!=='open'||car.lane<-.28||car.lane>3.28){car.drift=0;return}
 if(car.slide>.2&&!car.driftWait)car.drift=(car.drift||0)+dt*Math.abs(car.v)*car.slide*7;
 else if(car.slide<.08&&car.drift>0){const n=Math.min(150,Math.round(car.drift));car.drift=0;if(n>=8){save.money+=n;store();car.driftWait=4;say(T('تزحيط رائع! +$','Nice slide! +$')+n,1.8)}}}
const keyS={};
addEventListener('keydown',e=>keyS[e.key]=true);addEventListener('keyup',e=>keyS[e.key]=false);
function nextView(){const v=['side','chase','cockpit'];save.view=v[(v.indexOf(view())+1)%3];store();askMotion();if(car){car.lane=clamp(Math.round(car.ly),0,3);car.steer=car.vl=car.roll=car.rv=car.yaw=car.slide=0;dropWheel();parts=[]}
 say({side:T('المنظر الجانبي','Side view'),chase:T('خلف السيارة — أمِل الهاتف للتوجيه','Chase view — tilt to steer'),cockpit:T('من داخل السيارة — أمِل الهاتف أو لُفّ المقود الجانبي','Cockpit — tilt or turn the side wheel')}[view()],2.5)}
