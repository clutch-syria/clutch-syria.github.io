const $=id=>document.getElementById(id),hud=$('hud').getContext('2d'),menuEl=$('menu');
const CARS=[
 {ar:'سيدان الشام',en:'Sham Sedan',price:0,color:0xc62f2f,power:1,top:1,type:'sedan'},
 {ar:'هاتشباك',en:'Hatchback',price:600,color:0x1f7ae0,power:1.12,top:1.02,type:'hatch'},
 {ar:'بيك أب',en:'Pickup',price:1500,color:0xe8e4da,power:1.22,top:1.05,type:'pickup'},
 {ar:'كوبيه رياضية',en:'Sport Coupe',price:3500,color:0xf2a516,power:1.42,top:1.2,type:'coupe'},
 {ar:'سوبر كار',en:'Supercar',price:8000,color:0x12b886,power:1.75,top:1.42,type:'super'}];
const COLORS=[0xc62f2f,0x1f7ae0,0xf2a516,0x12b886,0x7b3fe4,0xe8e4da,0x17191f,0xe0529c],RIMS=[0xd5d9e0,0xd9a93a,0x3b3f47,0xd63a3a];
let save={lang:'ar',money:300,car:0,owned:[0],mods:{},mission:0,stage:0,auto:false,sound:true};
try{Object.assign(save,JSON.parse(localStorage.getItem('clutch2')||'{}'))}catch(e){}
const store=()=>{try{localStorage.setItem('clutch2',JSON.stringify(save))}catch(e){}};
const T=(a,e)=>save.lang==='ar'?a:e;
const mods=i=>save.mods[i]||(save.mods[i]={engine:0,tyres:0,turbo:0,color:CARS[i].color,rim:RIMS[0],spoiler:false});
const stats=()=>{const c=CARS[save.car],m=mods(save.car);return{power:c.power*(1+m.engine*.07+m.turbo*.05),top:c.top*(1+m.turbo*.035),grip:8+m.tyres*1.3+c.power*1.5}};

// ---------- أشكال السيارات ----------
function carMesh(type,color,rim,spoiler){
 const M=new GL.Mesh();
 const S={sedan:[[[2.3,.45],[2.35,.85],[2.05,1.02],[.95,1.14],[-1.45,1.17],[-2.25,1.08],[-2.35,.5]],[[1,1.12],[.3,1.7],[-.8,1.73],[-1.55,1.15]],.4],
  hatch:[[[2,.45],[2.05,.85],[1.75,1.04],[.85,1.16],[-1.85,1.2],[-2,.55]],[[.9,1.14],[.15,1.8],[-1.45,1.82],[-1.9,1.18]],.4],
  pickup:[[[2.4,.6],[2.42,1.15],[2.1,1.32],[-2.4,1.3],[-2.45,.65]],[[1.2,1.3],[.75,2.15],[-.5,2.17],[-.65,1.3]],.5],
  coupe:[[[2.35,.38],[2.4,.66],[1.7,.9],[.8,1.02],[-1.7,1.1],[-2.3,1],[-2.35,.45]],[[.85,1],[-.05,1.5],[-.85,1.52],[-1.8,1.08]],.42],
  super:[[[2.45,.32],[2.45,.5],[1.4,.82],[.9,.9],[-1.2,1.04],[-2.3,1],[-2.35,.42]],[[1.15,.88],[.05,1.32],[-.65,1.33],[-1.55,1.02]],.42]}[type];
 const [body,cab,r]=S,w=type==='super'?2.25:2.1;
 M.prism(body,w,color,.9,y=>y>1?.93:1);
 M.prism(cab,w*.88,0x1a2b42,1.3,y=>y>1.25?.82:1);
 const roof=cab.slice(1,3);M.prism([[roof[0][0],roof[0][1]-.03],[roof[0][0]-.06,roof[0][1]+.06],[roof[1][0]+.06,roof[1][1]+.06],[roof[1][0],roof[1][1]-.03]],w*.72,color,.9);
 const front=body[0][0],back=body[body.length-1][0];
 for(const sx of [-1,1]){
  M.box(sx*w*.33,body[0][1]+.2,front+.03,.45,.14,.06,0xfff3c4,2);M.box(sx*w*.34,.78,back-.03,.5,.15,.06,0xff2a2a,2);
  M.box(sx*(w/2+.12),1.2,.75,.22,.16,.26,color,.9);
  for(const z of [front-.8,back+.8]){M.wheel(sx*(w/2-.08),r,z,r,.36,rim)}}
 M.box(0,.32,front-.05,w*.9,.22,.25,0x15171c);M.box(0,.34,back+.05,w*.9,.24,.25,0x15171c);M.box(0,.55,back-.04,.6,.18,.03,0xf5f5f5,2);
 for(const sx of [-.45,.45])M.box(sx,.34,back-.1,.18,.12,.12,0x9aa0a8,1);
 if(spoiler){for(const sx of [-.7,.7])M.box(sx,1.05,back+.3,.1,.32,.12,0x15171c);M.box(0,1.36,back+.25,w*.95,.08,.45,color,.9)}
 return M.build();
}
const shadow=(()=>{const M=new GL.Mesh();for(let i=0;i<20;i++){const a=i/20*6.283,b=(i+1)/20*6.283;M.tri([0,.07,0],[Math.cos(a)*1.55,.07,Math.sin(a)*2.9],[Math.cos(b)*1.55,.07,Math.sin(b)*2.9],0)}return M.build()})();

// ---------- العالم ----------
let seed=7;const rnd=()=>(seed=(seed*16807)%2147483647)/2147483647,pick=a=>a[rnd()*a.length|0];
const BLOCK=80,N=8,SIZE=BLOCK*N,walls=[];
function building(M,x,z,w,h,l){const col=pick([0xd9b98a,0xc99a72,0xe4d3b0,0xb5785a,0xcfc4b4,0x9fb0bd]);M.box(x,0,z,w,h,l,col);M.box(x,h,z,w+.6,.5,l+.6,0x7a6351);
 for(let y=2.2;y<h-1.6;y+=3.2){const lit=()=>rnd()<.3?[0xffd27a,2]:[0x2b4058,1];
  for(let dx=-w/2+1.8;dx<w/2-1;dx+=3)for(const s of [-1,1]){const [c,k]=lit();M.box(x+dx,y,z+s*l/2,1.4,1.7,.12,c,k)}
  for(let dz=-l/2+1.8;dz<l/2-1;dz+=3)for(const s of [-1,1]){const [c,k]=lit();M.box(x+s*w/2,y,z+dz,.12,1.7,1.4,c,k)}}}
function tree(M,x,z){M.box(x,0,z,.45,2,.45,0x6b4a2f);const c=pick([0x3f7d3a,0x55913f,0x2f6b45]);M.cone(x,1.6,z,2,3,c);M.cone(x,3,z,1.5,2.6,c)}
function lamp(M,x,z){M.box(x,0,z,.2,5,.2,0x3b3f47);M.box(x,5,z,.9,.25,.9,0xffe3a0,2)}
const city=(()=>{seed=11;const M=new GL.Mesh();
 M.flat(SIZE/2,-.05,SIZE/2,SIZE+700,SIZE+700,0xb99a6b);
 for(let i=0;i<=N;i++){const p=i*BLOCK;M.flat(p,0,SIZE/2,14,SIZE+14,0x363943);M.flat(SIZE/2,.01,p,SIZE+14,14,0x363943);
  for(let t=10;t<SIZE;t+=9){if(t%BLOCK<10||t%BLOCK>70)continue;M.flat(p,.03,t,.3,4,0xf2e6b8);M.flat(t,.03,p,4,.3,0xf2e6b8)}}
 for(let i=0;i<N;i++)for(let j=0;j<N;j++){const cx=(i+.5)*BLOCK,cz=(j+.5)*BLOCK,park=rnd()<.16,mid=i===4&&j===4;
  M.flat(cx,.02,cz,66,66,0xb8b0a4);
  for(const s of [-1,1])for(const t of [-18,18]){lamp(M,cx+t,cz+s*31);tree(M,cx+s*31,cz+t)}
  if(mid){ // القلعة
   M.cone(cx,0,cz,31,12,0x9c8a62,12);M.box(cx,6,cz,32,9,32,0xc9a877);for(const a of [-16,16])for(const b of [-16,16]){M.box(cx+a,6,cz+b,8,14,8,0xbd9a68);M.cone(cx+a,20,cz+b,6,4,0x8a5a3c)}
   for(let t=-12;t<=12;t+=6){M.box(cx+t,15,cz-16,2.5,2,1,0xc9a877);M.box(cx+t,15,cz+16,2.5,2,1,0xc9a877)}walls.push([cx-26,cz-26,cx+26,cz+26]);continue}
  if(park){M.flat(cx,.04,cz,54,54,0x6f9a4a);for(let k=0;k<18;k++)tree(M,cx+rnd()*46-23,cz+rnd()*46-23);continue}
  for(const sx of [-13,13])for(const sz of [-13,13]){const w=17+rnd()*6,l=17+rnd()*6;building(M,cx+sx,cz+sz,w,7+rnd()*rnd()*24,l);walls.push([cx+sx-w/2,cz+sz-l/2,cx+sx+w/2,cz+sz+l/2])}}
 for(let k=0;k<70;k++){const a=k/70*6.283,d=SIZE*.95+rnd()*120;M.cone(SIZE/2+Math.cos(a)*d,0,SIZE/2+Math.sin(a)*d,50+rnd()*50,25+rnd()*40,pick([0x8d6f62,0x7d6670,0xa07f66]),6)}
 return M.build()})();
const track=(()=>{seed=23;const M=new GL.Mesh();
 M.flat(0,-.05,600,800,1900,0xb99a6b);M.flat(0,0,550,18,1500,0x363943);
 for(let z=-100;z<1200;z+=9){M.flat(0,.02,z,.25,4,0xf2e6b8);for(const s of [-1,1]){M.box(s*9.4,0,z,.8,.35,4.5,(z/9&1)?0xd33b3b:0xeeeeee);M.flat(s*4.5,.02,z,.15,9,0xdddddd)}}
 for(let z=-80;z<1200;z+=22)for(const s of [-1,1]){lamp(M,s*11,z);if(rnd()<.6)building(M,s*(28+rnd()*8),z,12+rnd()*5,6+rnd()*14,14);else{tree(M,s*16,z);tree(M,s*22,z+7)}}
 for(let k=0;k<60;k++)M.cone((k%2?1:-1)*(150+rnd()*150),0,k*24-100,40+rnd()*40,20+rnd()*40,pick([0x8d6f62,0xa07f66]),6);
 return M.build()})();
const showroom=(()=>{const M=new GL.Mesh();M.flat(0,-.1,0,300,300,0x161b2c);
 for(let i=0;i<40;i++){const a=i/40*6.283,b=(i+1)/40*6.283,P=(t,r,y)=>[Math.cos(t)*r,y,Math.sin(t)*r];M.tri([0,0,0],P(b,4.2,0),P(a,4.2,0),0x39415c);M.quad(P(a,4.2,.02),P(b,4.2,.02),P(b,4.5,.02),P(a,4.5,.02),0xffb53a,2)}
 for(let i=0;i<14;i++){const a=i/14*6.283;M.box(Math.cos(a)*22,0,Math.sin(a)*22,1,9,1,0x2c3554);M.box(Math.cos(a)*21.2,1,Math.sin(a)*21.2,.3,7,.3,i%2?0x39c6ff:0xff5fa2,2)}
 return M.build()})();
function gate(col){const M=new GL.Mesh();for(const s of [-9,9])M.box(s,0,0,.5,6,.5,0xdddddd);for(let i=-9;i<9;i++)M.box(i+.5,5,0,1,1.2,.3,i&1?col:0x111111,2);return M.build()}
const finishGate=gate(0xffffff);
const beacon=(()=>{const M=new GL.Mesh();for(let i=0;i<14;i++){const a=i/14*6.283,b=(i+1)/14*6.283,P=(t,y)=>[Math.cos(t)*5,y,Math.sin(t)*5];M.quad(P(a,0),P(a,14),P(b,14),P(b,0),0xffc21a,2)}M.cone(0,17,0,2.5,-3,0xffc21a);return M.build()})();

// ---------- الحالة ----------
const inp={clutch:0,gas:0,brake:0,left:0,right:0};
let state='menu',mode=null,car,meshP,foes=[],time=0,count=0,msg='',msgT=0,goal=null,mission=null,paused=false,spin=0;
const say=(m,t=2)=>{msg=m;msgT=t};
const rebuild=()=>{const m=mods(save.car);meshP&&meshP.free();meshP=carMesh(CARS[save.car].type,m.color,m.rim,m.spoiler)};
const newCar=(x,z,h)=>({x,z,h,v:0,rpm:900,gear:0,on:true,c:0,steer:0,d:0,crash:0});
const TOP=[0,14,24,35,47,60],PULL=[0,7,5.4,4.2,3.3,2.6];

function physics(dt){
 const s=stats(),g=car.gear;let gas=inp.gas,clutch=inp.clutch;
 if(save.auto){clutch=0;
  if(g>=0){if(g===0&&gas>.05)car.gear=1;else if(g>0&&g<5&&car.v>TOP[g]*s.top*.86)car.gear++;else if(g>1&&car.v<TOP[g-1]*s.top*.55)car.gear--}
  car.on=true;const gg=Math.abs(car.gear);
  const target=900+Math.max(gas*1800,gg?car.v/(TOP[gg]*s.top)*7000:gas*5000);car.rpm+=(target-car.rpm)*Math.min(1,dt*8);
  if(gg)car.v+=gas*PULL[gg]*s.power*Math.max(0,1-Math.pow(car.v/(TOP[gg]*s.top),4))*dt;
 }else{
  car.c=clutch>car.c?clutch:Math.max(clutch,car.c-dt*1.7);
  if(!car.on){car.rpm=0;if(car.c>.8){car.on=true;car.rpm=900;say(T('دار الموتور','Engine on'),1)}}
  else{const gg=Math.abs(g),e=g?Math.max(0,Math.min(1,(.85-car.c)/.7)):0;
   car.rpm+=(900+gas*6300-car.rpm)*Math.min(1,dt*4*(1-e));
   if(e>0){const top=TOP[gg]*s.top,diff=car.rpm-car.v/top*7000;car.rpm+=(-diff*e*3+gas*1600*e)*dt;
    let a=Math.max(.35,1-Math.pow((car.rpm-4800)/5200,2))*(car.rpm<7000?gas:0)*PULL[gg]*s.power*e;
    if(diff<-300)a=Math.max(-6,diff/700)*e;
    if(a>s.grip){a=s.grip*.7;say(T('العجلات عم تزحط!','Wheel spin!'),.3)}
    car.v+=a*dt;if(car.rpm<500){car.on=false;say(T('طفى الموتور! ادعس دبرياج','Stalled! Press the clutch'))}}
   car.rpm=Math.min(car.rpm,7200)}
 }
 car.v=Math.max(0,car.v-dt*(inp.brake*11+.15+car.v*car.v*.0004));
}
function shift(n){
 if(state!=='play'||paused)return;const g=Math.max(-1,Math.min(5,car.gear+n));if(g===car.gear||(mode==='race'&&g<0))return;
 if(!save.auto&&car.c<.7){say(T('عم يقرقش! ادعس دبرياج أول','Grinding! Clutch first'));return}
 if((g<0||car.gear<0)&&car.v>1.5){say(T('وقّف السيارة أول','Stop first'));return}
 car.gear=g;
}
function drive(dt){
 const dir=car.gear<0?-1:1;
 car.steer+=((inp.left-inp.right)-car.steer)*Math.min(1,dt*7);
 car.h+=car.steer*dir*Math.min(car.v,14)/14*(1.9-Math.min(car.v,50)*.022)*dt;
 let x=car.x+Math.sin(car.h)*car.v*dir*dt,z=car.z+Math.cos(car.h)*car.v*dir*dt,hit=false;
 for(const [a,b,c,d] of walls)if(x>a-1.3&&x<c+1.3&&z>b-1.3&&z<d+1.3){hit=true;const o=[x-a+1.3,c+1.3-x,z-b+1.3,d+1.3-z],k=o.indexOf(Math.min(...o));if(k===0)x=a-1.3;else if(k===1)x=c+1.3;else if(k===2)z=b-1.3;else z=d+1.3}
 const cx=Math.max(-20,Math.min(SIZE+20,x)),cz=Math.max(-20,Math.min(SIZE+20,z));if(cx!==x||cz!==z)hit=true;
 car.crash=Math.max(0,car.crash-dt);
 if(hit){if(car.v>7&&!car.crash){car.crash=1.5;onCrash()}car.v*=Math.pow(.2,dt)}
 car.x=cx;car.z=cz;car.d+=car.v*dt;
}

// ---------- السباق ----------
function startRace(dist,opp,done){
 mode='race';state='play';car=newCar(-4.5,0,0);count=3.5;time=0;rebuild();
 const s=stats(),str=Math.sqrt(s.power);
 foes=Array.from({length:opp},(_,i)=>({x:[0,4.5,-.0][i%2]||0,z:0,v:0,top:36*s.top*(.88+i*.07+Math.random()*.05),acc:3.6*str*(.9+i*.07),mesh:carMesh(CARS[Math.max(0,save.car-1+i)%5].type,COLORS[(i*3+1)%8],RIMS[i],i>0),name:['AI-1','AI-2'][i]}));
 foes.forEach((f,i)=>f.x=[0,4.5][i]);
 race={dist,done};show(null);say(save.auto?T('ادعس بنزين عالأخضر','Gas on green'):T('دبرياج ▲ بنزين، وارفع الدبرياج عالأخضر','Clutch, ▲, gas, release on green'),3.4);
}
let race;
function raceStep(dt){
 physics(dt);car.z+=car.v*dt;
 if(count>0){count-=dt;if(save.auto){car.v=0;car.z=0}if(car.z>1.5){car.z=0;car.v=0;count=3.5;say(T('انطلاق غلط!','False start!'))}return}
 time+=dt;
 for(const f of foes){if(time>.3){f.v+=f.acc*(1-f.v/f.top)*dt;f.z+=f.v*dt}}
 const lead=Math.max(...foes.map(f=>f.z));
 if(car.z>=race.dist||lead>=race.dist){const win=car.z>=race.dist;const d=race.done;finishRace();d(win,time)}
}
const finishRace=()=>{state='menu';inp.gas=inp.clutch=inp.brake=0};

// ---------- العالم المفتوح والقصة ----------
function startWorld(){mode='open';state='play';car=newCar(0,40,0);goal=null;foes=[];mission=null;rebuild();show(null);say(T('العالم المفتوح: سوق على كيفك','Open world: drive freely'),3)}
const node=i=>[(i%(N+1))*BLOCK,(i/(N+1)|0)*BLOCK];
function makeStages(i){ // مسار ثابت لكل مهمة بطول 4 لـ 5.5 كم
 seed=1000+i*97;const want=4000+i*50,pts=[];let p=[0,0],d=0;
 while(d<want){const q=node(rnd()*81|0),l=Math.abs(q[0]-p[0])+Math.abs(q[1]-p[1]);if(l<240)continue;d+=l;pts.push({x:q[0],z:q[1],l});p=q}
 return pts;
}
function startMission(i){
 save.car=save.car;mode='story';state='play';rebuild();
 const pts=makeStages(i),st=save.mission===i?Math.min(save.stage,pts.length-1):0,from=st?pts[st-1]:{x:0,z:0};
 car=newCar(from.x,from.z,0);foes=[];mission={i,type:STORY[i][0],pts,k:st-1,crashes:0,left:0};show(null);nextPoint();
 say(T(STORY[i][1],STORY[i][3]),3);
}
function nextPoint(){
 const m=mission;m.k++;if(m.k>0&&m.i===save.mission){save.stage=Math.min(m.k,m.pts.length-1);store()}
 if(m.k>=m.pts.length){
  if(m.type==='race'){startRace(800,2,(win)=>win?missionDone():missionFail(T('خسرت السباق','You lost the race'),true));return}
  missionDone();return}
 goal=m.pts[m.k];m.left+=goal.l/7+12;
 if(m.type==='follow'&&!foes.length){const f={x:car.x,z:car.z+12,h:0,v:0,path:[],mesh:carMesh('coupe',0x17191f,RIMS[2],true)};foes=[f]}
 if(m.type==='follow'){const f=foes[0],last=f.path.length?f.path[f.path.length-1]:[Math.round(f.x/BLOCK)*BLOCK,Math.round(f.z/BLOCK)*BLOCK];if(!f.path.length)f.path.push(last);f.path.push([goal.x,last[1]],[goal.x,goal.z])}
}
function worldStep(dt){
 physics(dt);drive(dt);
 if(mode!=='story')return;
 const m=mission;
 if(m.type==='timed'){m.left-=dt;if(m.left<=0)return missionFail(T('خلص الوقت','Out of time'))}
 if(m.type==='follow'){const f=foes[0],gap=Math.hypot(f.x-car.x,f.z-car.z);
  if(f.path.length){const [tx,tz]=f.path[0],dx=tx-f.x,dz=tz-f.z,l=Math.hypot(dx,dz),sp=gap>60?0:12*Math.min(1,.4+l/30);
   if(l<1)f.path.shift();else{const s=Math.min(l,sp*dt);f.x+=dx/l*s;f.z+=dz/l*s;f.h=Math.atan2(dx,dz)}}
  if(gap>170)return missionFail(T('ضيّعته','You lost him'));
  if(f.path.length)return; }
 if(Math.hypot(car.x-goal.x,car.z-goal.z)<9){save.money+=15;say(T('وصلت ✓','Arrived ✓'),1.2);nextPoint()}
}
function onCrash(){say(T('خبطة!','Crash!'),1);if(mode==='story'&&mission.type==='fragile'&&++mission.crashes>=3)missionFail(T('انكسرت الحمولة','Cargo broken'))}
function missionDone(){const i=mission.i,first=i===save.mission,prize=first?250+i*30:60;save.money+=prize;if(first){save.mission++;save.stage=0}store();state='menu';
 result(i===29?T('مبروك! صرت سيد الدبرياج وكراج أبوك رجع 🏆','You are the Clutch Master and the garage is saved 🏆'):T('خلصت المهمة','Mission complete')+` +${prize}$`,()=>storyMenu())}
function missionFail(why){const i=mission.i;state='menu';store();result(why,()=>startMission(i),T('عيد من آخر نقطة','Retry from checkpoint'))}

// ---------- القوائم ----------
function show(build,full){menuEl.innerHTML='';menuEl.className=full?'full':'';menuEl.style.display=build?'flex':'none';$('controls').style.display=build?'none':'block';
 if(build){inp.gas=inp.brake=inp.clutch=inp.left=inp.right=0;build()}
 else{const free=mode!=='race';$('left').style.display=$('right').style.display=free?'':'none';$('clutch').style.display=save.auto?'none':'';$('down').style.display=free?'':(save.auto?'none':'');}}
const el=(tag,cls,txt,par=menuEl)=>{const e=document.createElement(tag);e.className=cls;e.textContent=txt;par.appendChild(e);return e};
const row=()=>el('div','row','');
const btn=(txt,fn,par,cls='',off)=>{const b=el('button','btn '+cls,txt,par);b.disabled=!!off;b.onclick=()=>{goFull();fn()};return b};
const title=t=>el('div','title',t);
const money=()=>el('div','card',`💰 ${save.money}$`);
function home(){state='menu';mode=null;paused=false;rebuild();show(()=>{
 title(T('سيد الدبرياج','Clutch Master'));money();
 let r=row();btn(T('▶ ابدأ','▶ Start'),modes,r,'gold');btn(T('🚗 السيارة','🚗 Cars'),carsMenu,r);btn(T('🔧 تعديل','🔧 Tune'),tuneMenu,r);
 r=row();btn(save.lang==='ar'?'English':'العربية',()=>{save.lang=save.lang==='ar'?'en':'ar';document.documentElement.lang=save.lang;store();home()},r);
 btn(save.auto?T('غيار: أوتوماتيك','Gearbox: Auto'):T('غيار: عادي','Gearbox: Manual'),()=>{save.auto=!save.auto;store();home()},r);
 btn(save.sound?'🔊':'🔇',()=>{save.sound=!save.sound;store();home()},r)})}
function modes(){show(()=>{title(T('اختار اللعب','Choose mode'));const r=row();
 btn(T('🏁 سباق','🏁 Race'),raceMenu,r,'gold');btn(T('🌍 عالم مفتوح','🌍 Open world'),startWorld,r);btn(T('📖 القصة','📖 Story'),storyMenu,r);btn(T('رجوع','Back'),home,row())})}
function raceMenu(){show(()=>{title(T('السباق','Race'));money();const r=row();
 for(const [n,d,o,p] of [[T('قصير 400م','400 m'),400,1,120],[T('متوسط 800م','800 m'),800,2,250],[T('طويل 1100م','1100 m'),1100,2,400]])
  btn(`${n} · ${p}$`,()=>startRace(d,o,(win,t)=>{const got=win?p:30;save.money+=got;store();result(`${win?T('ربحت! 🏆','You win! 🏆'):T('خسرت','You lost')} — ${t.toFixed(2)}s +${got}$`,raceMenu)}),r);
 btn(T('رجوع','Back'),modes,row())})}
function result(text,next,label){show(()=>{el('div','card',text);const r=row();btn(label||T('متابعة','Continue'),next,r,'gold');btn(T('الرئيسية','Home'),home,r)},true)}
function carsMenu(){show(()=>{const c=CARS[save.car];title(T(c.ar,c.en));money();
 const bar=v=>'■'.repeat(v)+'□'.repeat(5-v);el('div','card',T('القوة ','Power ')+bar(Math.min(5,Math.round((c.power-1)*5.3)+1)));
 let r=row();CARS.forEach((k,i)=>{const own=save.owned.includes(i);btn(T(k.ar,k.en)+(own?'':` ${k.price}$`),()=>{
   if(!own){if(save.money<k.price){const keep=save.car;save.car=i;rebuild();say('',0);show(()=>{title(T(k.ar,k.en));el('div','card',T('مصاريك ما بتكفي. السعر ','Not enough money. Price ')+k.price+'$');btn('OK',()=>{save.car=keep;rebuild();carsMenu()},row(),'gold')});return}save.money-=k.price;save.owned.push(i)}
   save.car=i;store();rebuild();carsMenu()},r,i===save.car?'gold':'')});
 btn(T('رجوع','Back'),home,row())})}
function tuneMenu(){show(()=>{const m=mods(save.car);money();let r=row();
 for(const [k,a,e] of [['engine','الموتور','Engine'],['tyres','الدواليب','Tyres'],['turbo','تيربو','Turbo']]){const cost=200*(m[k]+1),max=m[k]>=5;
  btn(`${T(a,e)} ${m[k]}/5${max?'':' · '+cost+'$'}`,()=>{save.money-=cost;m[k]++;store();tuneMenu()},r,'',max||save.money<cost)}
 r=row();for(const c of COLORS){const b=el('button','sw','',r);b.style.background='#'+c.toString(16).padStart(6,'0');b.onclick=()=>{m.color=c;store();rebuild()}}
 r=row();btn(T('لون الجنط','Rims'),()=>{m.rim=RIMS[(RIMS.indexOf(m.rim)+1)%4];store();rebuild()},r);btn(T('سبويلر','Spoiler'),()=>{m.spoiler=!m.spoiler;store();rebuild()},r);btn(T('رجوع','Back'),home,r,'gold')})}
function storyMenu(){mode=null;state='menu';show(()=>{const i=Math.min(save.mission,29);el('div','title',T('طريق الكراج','The Garage Road')).style.position='static';
 el('div','card',`${i+1}. ${T(STORY[i][1],STORY[i][3])} — ${T(STORY[i][2],STORY[i][4])}`);
 const kind={go:['توصيل','Delivery'],timed:['ضد الوقت','Timed'],fragile:['حمولة حساسة (3 خبطات بتخسر)','Fragile (3 crashes fail)'],follow:['ملاحقة','Follow'],race:['جولة وبعدها سباق','Drive then race']}[STORY[i][0]];el('div','card',T(...kind));
 const g=el('div','grid','');g.dir='ltr';STORY.forEach((_,k)=>btn(k<save.mission?'✓':k+1,()=>startMission(k),g,k===i?'gold':'',k>save.mission));
 const r=row();btn(T('▶ العب المهمة','▶ Play mission'),()=>startMission(i),r,'gold');btn(T('رجوع','Back'),modes,r)},true)}
function pauseMenu(){paused=true;show(()=>{title(T('استراحة','Paused'));const r=row();btn(T('كمّل','Resume'),()=>{paused=false;show(null)},r,'gold');btn(T('خروج','Quit'),home,r)},true)}

// ---------- الدعسات واللمس ----------
const metal=id=>`<linearGradient id="${id}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#f4f6f9"/><stop offset=".45" stop-color="#8d949f"/><stop offset=".7" stop-color="#d5d9e0"/><stop offset="1" stop-color="#555b66"/></linearGradient>`;
function hanging(id,w,label){let ridges='';for(let y=62;y<120;y+=11)ridges+=`<rect x="${50-w/2+8}" y="${y}" width="${w-16}" height="6" rx="3" fill="#07080a"/><rect x="${50-w/2+8}" y="${y}" width="${w-16}" height="2" rx="1" fill="#4a4f59"/>`;
 return `<svg viewBox="0 0 100 160" preserveAspectRatio="xMidYMax meet"><defs>${metal(id)}</defs><path d="M42 160 L40 100 L46 50 H60 L58 105 L62 160Z" fill="url(#${id})" stroke="#222"/><rect x="${50-w/2}" y="48" width="${w}" height="80" rx="14" fill="url(#${id})"/><rect x="${50-w/2+4}" y="52" width="${w-8}" height="72" rx="11" fill="#1c1e23"/>${ridges}<text x="50" y="150" text-anchor="middle" font-size="19" font-weight="900" fill="#fff" stroke="#000" stroke-width="4" paint-order="stroke">${label}</text></svg>`}
function floor(){let h='';for(let y=30;y<135;y+=20)for(let x=38;x<=62;x+=24)h+=`<circle cx="${x}" cy="${y}" r="7" fill="#22252b" stroke="#fff8" stroke-width="1.5"/>`;
 return `<svg viewBox="0 0 100 180" preserveAspectRatio="xMidYMax meet"><defs>${metal('g3')}</defs><path d="M28 12 Q50 2 72 12 L78 156 Q50 166 22 156Z" fill="url(#g3)" stroke="#20232a" stroke-width="5"/>${h}<rect x="18" y="158" width="64" height="16" rx="7" fill="#2b2f37"/></svg>`}
$('clutch').innerHTML=hanging('g1',66,'C');$('brake').innerHTML=hanging('g2',92,'B');$('gas').innerHTML=floor();

const stage=$('stage');let W=1,H=1,rot=false;
function resize(){const w=innerWidth,h=innerHeight;rot=h>w;W=rot?h:w;H=rot?w:h;stage.style.width=W+'px';stage.style.height=H+'px';stage.style.transform=rot?`translateX(${w}px) rotate(90deg)`:'none';
 const d=Math.min(2,devicePixelRatio||1);$('hud').width=W*d;$('hud').height=H*d;hud.setTransform(d,0,0,d,0,0);GL.size(W,H)}
addEventListener('resize',resize);
function goFull(){const d=document.documentElement;if(document.fullscreenElement||!d.requestFullscreen||!matchMedia('(pointer:coarse)').matches)return;
 d.requestFullscreen().then(()=>screen.orientation&&screen.orientation.lock&&screen.orientation.lock('landscape')).catch(()=>{})}
addEventListener('contextmenu',e=>e.preventDefault());
const localY=ev=>rot?innerWidth-ev.clientX:ev.clientY;
for(const id of ['clutch','brake','gas','left','right']){const e=$(id);let pid=null;
 const set=ev=>{const top=e.offsetTop,h=e.offsetHeight;const v=id==='left'||id==='right'?1:Math.max(.2,Math.min(1,(top+h-localY(ev))/(h*.6)));inp[id]=v;if(h&&id.length>3&&id!=='right'&&id!=='left')e.style.transform=`scaleY(${1-v*.14})`};
 e.onpointerdown=ev=>{pid=ev.pointerId;e.setPointerCapture(pid);set(ev)};e.onpointermove=ev=>{if(ev.pointerId===pid)set(ev)};
 e.onpointerup=e.onpointercancel=e.onlostpointercapture=()=>{pid=null;inp[id]=0;e.style.transform=''}}
$('up').onpointerdown=()=>shift(1);$('down').onpointerdown=()=>shift(-1);$('pause').onclick=pauseMenu;
const keys={ArrowUp:'gas',ArrowDown:'brake',ArrowLeft:'left',ArrowRight:'right',' ':'clutch'};
addEventListener('keydown',e=>{if(keys[e.key])inp[keys[e.key]]=1;if(e.key==='w')shift(1);if(e.key==='s')shift(-1)});
addEventListener('keyup',e=>{if(keys[e.key])inp[keys[e.key]]=0});

// ---------- الصوت ----------
let ac,oscs,vol;
addEventListener('pointerdown',()=>{try{if(!ac){ac=new AudioContext();vol=ac.createGain();vol.gain.value=0;const f=ac.createBiquadFilter();f.type='lowpass';f.frequency.value=600;f.connect(vol).connect(ac.destination);
 oscs=[1,.5].map(()=>{const o=ac.createOscillator();o.type='sawtooth';o.connect(f);o.start();return o})}ac.resume()}catch(e){}});
function sound(){if(!vol)return;const on=save.sound&&state==='play'&&!paused&&car.on;vol.gain.value=on?.05+inp.gas*.07:0;if(on){oscs[0].frequency.value=28+car.rpm/40;oscs[1].frequency.value=(28+car.rpm/40)*.503}}

// ---------- الرسم ----------
let camH=0;
function render(dt){
 const sky=hud;sky.clearRect(0,0,W,H);
 GL.begin();
 if(state==='menu'&&!mode||!car){spin+=dt*.45;GL.camera([Math.sin(spin)*9.5,4,Math.cos(spin)*9.5],[0,-.7,0],.75);
  GL.draw(showroom);GL.draw(shadow,null,.4);GL.draw(meshP);return}
 const inRace=mode==='race',cm=GL.model;
 let dh=car.h-camH;dh=Math.atan2(Math.sin(dh),Math.cos(dh));camH+=dh*Math.min(1,dt*5);
 const back=9+car.v*.05,sx=Math.sin(camH),cz=Math.cos(camH);
 if(inRace)GL.camera([car.x*.5-2,4.2,car.z-back-1],[car.x*.5-1,0,car.z+10],1+car.v*.003);
 else GL.camera([car.x-sx*back,4.6,car.z-cz*back],[car.x+sx*7,.1,car.z+cz*7],1+car.v*.003);
 GL.draw(inRace?track:city);
 if(inRace){GL.draw(finishGate,cm(0,0,race.dist,0));GL.draw(finishGate,cm(0,0,4,0))}
 for(const f of foes){GL.draw(shadow,cm(f.x,0,f.z,f.h||0),.4);GL.draw(f.mesh,cm(f.x,0,f.z,f.h||0))}
 GL.draw(shadow,cm(car.x,0,car.z,car.h),.4);GL.draw(meshP,cm(car.x,0,car.z,car.h));
 if(mode==='story'&&goal&&mission.type!=='follow')GL.draw(beacon,cm(goal.x,0,goal.z,0),.35);
}
function drawHud(){
 if(state!=='play'||paused)return;const c=hud;c.textAlign='center';c.direction=save.lang==='ar'?'rtl':'ltr';
 const cx=W/2,cy=H-38,r=Math.min(H*.13,W*.08);
 c.fillStyle='#0b1020b0';c.beginPath();c.arc(cx,cy,r+14,0,7);c.fill();
 const ang=v=>Math.PI*(.75+v/8000*1.5);c.lineWidth=7;
 for(const [a,b,k] of [[0,5500,'#8a93a8'],[5500,6500,'#2ee68a'],[6500,8000,'#ff4d4d']]){c.strokeStyle=k;c.beginPath();c.arc(cx,cy,r,ang(a),ang(b));c.stroke()}
 c.strokeStyle='#ffc24b';c.lineWidth=3;c.beginPath();c.moveTo(cx,cy);c.lineTo(cx+Math.cos(ang(car.rpm))*r*.95,cy+Math.sin(ang(car.rpm))*r*.95);c.stroke();
 c.fillStyle='#fff';c.font='900 26px system-ui';c.fillText(car.gear<0?'R':car.gear||'N',cx,cy-6);c.font='bold 14px system-ui';c.fillText(Math.round(car.v*3.6)+' km/h',cx,cy+r);
 const banner=(t,y,size=17,col='#fff')=>{c.font=`bold ${size}px system-ui`;const w=c.measureText(t).width+24;c.fillStyle='#0b1020b0';c.fillRect(cx-w/2,y-size-4,w,size+14);c.fillStyle=col;c.fillText(t,cx,y)};
 if(mode==='race'){banner(`${Math.max(0,race.dist-car.z|0)} m`,28);
  c.fillStyle='#fff5';c.fillRect(W*.25,44,W*.5,4);for(const [z,k] of [...foes.map(f=>[f.z,'#4aa8ff']),[car.z,'#ff4d4d']]){c.fillStyle=k;c.beginPath();c.arc(W*.25+W*.5*Math.min(1,z/race.dist),46,7,0,7);c.fill()}
  if(count>-.8)banner(count>0?''+Math.ceil(count):T('انطلق!','GO!'),H*.3,44,count>0?'#ffc24b':'#2ee68a')}
 else{ // خريطة
  const s=Math.min(110,H*.3),mx=W-s-10,my=10,p=(x,z)=>[mx+s-x/SIZE*s,my+s-z/SIZE*s];
  c.fillStyle='#0b1020b0';c.fillRect(mx-5,my-5,s+10,s+10);c.strokeStyle='#fff4';c.lineWidth=1;
  for(let i=0;i<=N;i++){const t=i/N*s;c.beginPath();c.moveTo(mx+t,my);c.lineTo(mx+t,my+s);c.moveTo(mx,my+t);c.lineTo(mx+s,my+t);c.stroke()}
  const dot=(x,z,k,rr)=>{c.fillStyle=k;c.beginPath();c.arc(...p(x,z),rr,0,7);c.fill()};
  dot(car.x,car.z,'#ff4d4d',4);for(const f of foes)dot(f.x,f.z,'#4aa8ff',4);
  if(mode==='story'){const m=mission,t=m.type==='follow'?foes[0]:goal;if(m.type!=='follow')dot(t.x,t.z,'#ffc21a',5);
   let info=`${m.k+1}/${m.pts.length} · ${Math.hypot(t.x-car.x,t.z-car.z)|0} m`;if(m.type==='timed')info+=` · ⏱ ${m.left|0}`;if(m.type==='fragile')info+=` · 📦 ${3-m.crashes}`;banner(info,28);
   const a=Math.atan2(t.x-car.x,t.z-car.z)-car.h;c.save();c.translate(cx,58);c.rotate(-a);c.fillStyle='#ffc21a';c.beginPath();c.moveTo(0,-17);c.lineTo(12,11);c.lineTo(0,4);c.lineTo(-12,11);c.fill();c.restore()}
 }
 if(msgT>0&&msg)banner(msg,H*.45,18,'#ffe37a');
}
let last=0;
function loop(now){
 const dt=Math.min(.05,(now-last)/1000||0);last=now;
 if(state==='play'&&!paused){msgT-=dt;mode==='race'?raceStep(dt):worldStep(dt)}
 GL.size(W,H);render(dt);drawHud();sound();requestAnimationFrame(loop);
}
document.documentElement.lang=save.lang;resize();home();requestAnimationFrame(loop);
if('serviceWorker' in navigator)navigator.serviceWorker.register('sw.js').catch(()=>{});
