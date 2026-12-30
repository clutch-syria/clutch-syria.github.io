const $=id=>document.getElementById(id),cv=$('c'),g=cv.getContext('2d'),menuEl=$('menu'),stage=$('stage');
const HUES=[0,45,90,140,190,240,300],RIMS=[0xd5d9e0,0xd9a93a,0x565b66,0xd63a3a];
let save={lang:'ar',money:300,car:0,owned:[0],mods:{},mission:0,stage:0,auto:false,sound:true,traffic:1,weather:0,road:0,pack:2,gems:0,dev:false};
try{Object.assign(save,JSON.parse(localStorage.getItem('clutch2')||'{}'))}catch(e){}
if(save.pack!==3){save.pack=3;save.car=0;save.owned=[0];save.mods={}}
if(!CARS[save.car])save.car=0;
const store=()=>{if(save.dev)save.money=save.gems=999999999;try{localStorage.setItem('clutch2',JSON.stringify(save))}catch(e){}};
const T=(a,e)=>save.lang==='ar'?a:e;
const mods=i=>save.mods[i]||(save.mods[i]={engine:0,tyres:0,turbo:0,hue:0,rim:RIMS[0],soft:3,ride:0,wear:0});
const lv=k=>mods(save.car)[k]||0,fuel=()=>{const m=mods(save.car);return m.fuel===undefined?1:m.fuel};
const stats=()=>{const c=CARS[save.car],m=mods(save.car);return{wear:m.wear||0,power:c.power*(1+m.engine*.07+m.turbo*.05+(m.exhaust||0)*.02),top:c.top*(1+m.turbo*.03),grip:(8.5+m.tyres*1.3+c.power*1.5)*(1-.3*(m.wear||0))}};
const TOP=[0,15,26,37,49,60,70],PULL=[0,7.2,5.6,4.4,3.5,2.8,2.3];
const clamp=(v,a,b)=>v<a?a:v>b?b:v;

let W=1200,H=540,K=1,rot=false,state='menu',mode=null,mission=null,race=null,car,traffic=[],foes=[],msg='',msgT=0,paused=false,time=0,count=0,clock=0;
const say=(m,t=2)=>{msg=m;msgT=t};
const pedal={clutch:0,gas:0,brake:0};let held={};
const newCar=on=>({v:0,d:0,rpm:on?900:0,gear:0,on,c:0,lane:3,ly:3,temp:30,dmg:0,n2o:1,boost:0,hit:0,spin:0,knob:{col:1,row:0},tb:0,ws:0,burn:false,broken:false,flame:0,knock:0,lastGas:0,rear:0,R:{y:0,v:0},F:{y:0,v:0},lastG:0,ang:0,slip:0,tt:30,bt:30,steer:0,vl:0,roll:0,rv:0,yaw:0,slide:0});
const bodyDmg=()=>mods(save.car).body||0;
// ضربة المطب: المخمّدات لا تلحق فتنتقل إلى الهيكل، وتتضرر السيارة 5–10%
function bumpDamage(){if(car.broken)return;const kmh=car.v*3.6;if(kmh<=20){pop(T('عبرت المطب بهدوء','Smooth crossing'),'#2ee68a');return}
 const m=mods(save.car),k=kmh<40?.02+.03*(kmh-20)/20:.05+.05*clamp((kmh-40)/80,0,1);m.body=Math.min(1,bodyDmg()+k);save.bumps=(save.bumps||0)+1;store();shake=Math.max(shake,.35+k*3);buzz(120+k*1500);thud();pop(T('مطب! ضرر +','Bump! Damage +')+Math.round(k*100)+'%','#ff6a5a');
 if(m.body>=1){car.broken=true;car.on=false;say(T('تعطّلت السيارة! اضغط «إصلاح»','Car wrecked! Press REPAIR'),5)}}

// ---------- الفيزياء ----------
const roadNow=()=>ROADS[mode==='open'?save.road:mode==='story'&&mission&&!['race','timed'].includes(mission.type)?mission.i%5:0];
const turboSize=()=>CARS[save.car].s.turbo+mods(save.car).turbo*.2;
function breakEngine(why){shake=.8;buzz([200,80,300]);car.broken=true;car.on=false;car.dmg=1;thud();grind();say(why+T(' — اضغط «إصلاح»',' — press REPAIR'),5)}
function knock(k){car.dmg+=k;shake=.4;buzz(120);car.knock=.4;burst(.12,220,1.3);if(car.dmg>=1)breakEngine(T('تعطّل المحرك!','Engine blown!'));}
const STIFF=[260,170,95,35,8];
const SM=i=>{const m=mods(i);if(m.soft===undefined){m.soft=3;m.ride=0;m.wear=0}return m};
// ارتفاع الهيكل المضاف: التعلية ترفعه، والتلف يهبطه
const sag=()=>{const m=SM(save.car);return -m.ride+m.wear*8};
function hitBump(){const m=SM(save.car),kmh=car.v*3.6;if(kmh>8)burst(.18,110,Math.min(1.2,.15+kmh/100));
 if(kmh<=30)return;
 // يضعف السسبنشن درجة واحدة كل 12 مطبًا سريعًا (ضربتان لكل مطب: محور خلفي وأمامي)
 // القاسي يتلف أسرع والطري أبطأ
 m.hits=(m.hits||0)+[2,1.5,1,.8,.65][m.soft-1];const worn=m.hits>=24;if(worn){m.hits=0;m.wear=Math.min(1,m.wear+.2)}store();
 if(m.wear>=1)say(T('السسبنشن تالف! أصلحه من صفحة التعديل','Suspension broken! Repair it in Tune'),4);
 else if(worn)say(T('ضعف السسبنشن من كثرة المطبات','The suspension got weaker'),3)}
const GRAV=2400;
function suspension(dt,acc,back){const R=roadNow(),px=car.d*24-back,C=CARS[save.car],m=SM(save.car),k=STIFF[m.soft-1],down=22+m.ride*.8-m.wear*8,
 zeta=[.65,.5,.42,.36,.32][m.soft-1]*(1-.8*m.wear),base=2*Math.sqrt(k);
 const ends=[[car.R,C.x[0],acc],[car.F,C.x[C.x.length-1],-acc]],F=[];
 for(const [w,wx,load] of ends){const at=px+(wx-C.w/2)*CS,gy=-R.h(at);
  if(w.g===undefined){w.g=w.wy=w.y=gy;w.wv=0;w.v=0}
  const on=bumpAt(at)>2;if(on&&!w.on&&car.v>1){hitBump();w.v-=Math.min(230,clamp((car.v-4)*12,0,230));if(w===car.F)bumpDamage()}w.on=on;
  const gv=clamp((gy-w.g)/dt,-600,600);w.g=gy;
  // الدولاب له وزنه: يصعد مع المطب فورًا، ويطير قليلًا بعده ثم يهبط
  w.wv+=GRAV*dt;w.wy+=w.wv*dt;if(w.wy>=gy){if(w.wv-gv>260)burst(.08,100,.5);w.wy=gy;w.wv=Math.max(gv,-220)}   // قفزة الدولاب محدودة حتى مع السرعة العالية
 
  const x=w.wy-w.y,xv=w.wv-w.v,c=base*zeta*(xv<0?[1,.85,.55,.22,.08][m.soft-1]:[1.35,1.35,1,.5,.15][m.soft-1]);   // تخميد الانضغاط أخف من تخميد الارتداد
  let f=k*x+c*xv+load*k*.34-w.v*[0,0,2,5,6][m.soft-1]*(1-.8*m.wear);
  const travel=w.y-w.wy;if(travel>down*.75)f-=(travel-down*.75)*k*3;   // مصدّ المطاط
  F.push(f)}
 // عزم القصور: ضربة المحور الأمامي تحرّك الخلفي قليلًا
 car.R.v+=(F[0]*.88+F[1]*.12)*dt;car.F.v+=(F[1]*.88+F[0]*.12)*dt;
 for(const [w] of ends){w.y+=w.v*dt;const t=w.y-w.wy;
  if(t>down){w.y=w.wy+down;if(car.v>12&&car.knock<=0){car.knock=.4;shake=.3;burst(.12,90,1)}w.v=Math.min(w.v,w.wv)}
  else if(t<-22){w.y=w.wy-22;w.v=Math.max(w.v,w.wv)}}}
let items=[],nextItem=60,nextKm=1000,shake=0,pops=[],near=new Set();
const buzz=ms=>{if(save.vib===false)return;try{navigator.vibrate&&navigator.vibrate(ms)}catch(e){}};
const pop=(t,col='#ffe37a')=>pops.push({t,col,life:1.4});
function physics(dt){
 steer(dt);const v0=car.v;drivetrain(dt);const acc=clamp((car.v-v0)/dt,-12,12);
 if(car.on)car.ang=(car.ang+dt*6.283*(1.1+car.rpm/1500))%(Math.PI*4);
 const h=Math.min(dt,.033)/6,v=car.v*(car.gear<0?-1:1)*24;
 // الأرض تتحرك تدريجيًا بين الخطوات الصغيرة حتى لا يطير الدولاب
 for(let n=0;n<6;n++)suspension(h,acc+(car.burn?7:0),v*h*(5-n));
 const sz=turboSize(),want=sz&&car.on?pedal.gas*clamp((car.rpm-2200)/2600,0,1):0;
 const off=!save.auto&&pedal.clutch>.6;
 if(car.tb>.3&&(pedal.gas<.1||off)){blowoff(car.tb*Math.min(1.2,.55+sz*.4));car.tb=0}
 car.tb+=((off?0:want)-car.tb)*Math.min(1,dt*(want>car.tb?1.8:5));
 if(car.lastGas>.7&&pedal.gas<.1&&car.rpm>5200){car.flame=.25;burst(.1,500,.9)}car.lastGas=pedal.gas;
 if(car.on&&car.rpm>7200&&pedal.gas>.8){car.rpm=6850+Math.random()*250;if(Math.random()<dt*9){car.flame=.12;burst(.07,400,.8)}}
 car.ws-=dt;car.flame-=dt;car.knock-=dt;
 // حرارة الإطارات والمكابح
 car.tt+=dt*(car.burn||car.ws>0?28:(30+car.v*.8-car.tt)*.08);car.tt=clamp(car.tt,30,170);
 car.bt=clamp(car.bt+dt*(pedal.brake*car.v*3.4*(1-lv('brakes')*.2)-(car.bt-30)*(.05+car.v*.002)),30,800);
 if(car.tt>115)say(T('الإطارات ساخنة! التماسك يضعف','Tyres overheating! Losing grip'),.3);else if(car.bt>470)say(T('المكابح ساخنة! قدرتها تضعف','Brakes fading!'),.3);
 // الوقود (لا يُستهلك في السباق)
 if(car.on&&mode!=='race'){const m=mods(save.car),was=fuel();m.fuel=Math.max(0,was-dt*(.00022+car.rpm/7500*pedal.gas*.0014));
  if(was>.15&&m.fuel<=.15)say(T('الوقود يوشك على النفاد','Low fuel'),3);
  if(m.fuel<=0){car.on=false;store();say(T('نفد الوقود! أوقف السيارة واضغط «تعبئة»','Out of fuel! Stop and press REFUEL'),5)}}
 const spinning=car.burn||car.ws>0;car.rear+=dt*(spinning?40:car.v*(car.gear<0?-1:1)*3);
}
function drivetrain(dt){
 const s=stats(),R=roadNow();s.grip*=R.grip;s.power*=(1+.16*car.tb*Math.min(1,turboSize())*(1+lv('cooler')*.15))*(1-.35*bodyDmg());if(car.tt>110)s.grip*=Math.max(.75,1-(car.tt-110)/200);
 let gas=pedal.gas,cl=pedal.clutch;const gr=car.gear,gg=Math.abs(gr);
 car.n2o=Math.min(1,car.n2o+dt*.025);
 car.burn=car.on&&car.gear>0&&pedal.brake>.5&&gas>.55&&car.v<2.5&&cl<.3;
 if(car.burn){car.v=0;car.c=0;car.rpm+=(4200+gas*3000-car.rpm)*Math.min(1,dt*5);car.temp+=dt*5;car.ws=.15;return}
let nitro=1;if(car.boost>0){car.boost-=dt;nitro=1.7}
 if(save.auto){car.c=0;
  if(car.on){if(gr===0&&gas>.05)setGear(1);else if(gr>0&&gr<6&&car.v>TOP[gr]*s.top*.88){if(car.tb>.3){blowoff(car.tb);car.tb*=.2}setGear(gr+1)}else if(gr>1&&car.v<TOP[gr-1]*s.top*.6)setGear(gr-1);
   const n=Math.abs(car.gear),t=900+Math.max(gas*1500,n?car.v/(TOP[n]*s.top)*7200:gas*6000);car.rpm+=(t-car.rpm)*Math.min(1,dt*8);
   if(n)car.v+=gas*PULL[n]*s.power*nitro*Math.max(0,1-Math.pow(car.v/(TOP[n]*s.top*(nitro>1?1.15:1)),5))*dt}
 }else{
  car.c=cl>car.c?cl:Math.max(cl,car.c-dt*.85);
  if(car.on){const e=gr?clamp((.85-car.c)/.65,0,1):0;
   car.rpm+=(900+gas*6500-car.rpm)*Math.min(1,dt*4*(1-e));
   const vi=gg===1||gr<0?900/7200*TOP[1]*s.top:0;
   if(e>0&&gas<.1&&vi&&car.v<vi*1.15){
    // المحرك على سرعة الخمول يسحب السيارة بهدوء، ورفع القابض فجأة يطفئه
    const slip=e*Math.max(0,1-car.v/vi);car.v+=e*2.8*Math.max(0,1-car.v/vi)*dt+(car.v<vi?e*(.12+(car.v>1?R.drag:0))*dt:0);
    car.rpm+=(900-520*slip-car.rpm)*Math.min(1,dt*10);car.slip=slip>.5?car.slip+(slip-.5)*dt*50*(1-lv('clutch')*.22):Math.max(0,car.slip-dt*3);
    if(slip>.3)shake=Math.max(shake,.06);
    if(car.slip>=1){car.slip=0;car.on=false;shake=.35;buzz(150);say(T('انطفأ المحرك! ارفع قدمك عن القابض ببطء','Stalled! Release the clutch slowly'),3)}}
   else if(e>0){const top=TOP[gg]*s.top,diff=car.rpm-car.v/top*7200;car.rpm+=(-diff*e*3+gas*1600*e)*dt;
    let a=Math.max(.35,1-Math.pow((car.rpm-4800)/5200,2))*(car.rpm<7300?gas:0)*PULL[gg]*s.power*nitro*e;
    if(diff<-300)a=Math.max(-7,diff/700)*e;
    if(a>s.grip){a=s.grip*.72;car.ws=.3;say(T('الإطارات تنزلق!','WHEELSPIN!'),.3)}
    car.v+=a*dt;if(e>.8&&gas>.75&&gg>=3&&car.rpm<1900&&car.knock<=0){knock(.035);say(T('المحرك يطرق! انتقل إلى غيار أدنى','Engine knocking! Downshift'),1)}if(car.rpm<480){car.on=false;say(T('انطفأ المحرك! اضغط «تشغيل»','Stalled! Press start'))}}}
 }
 if(!car.on)car.rpm=Math.max(0,car.rpm-dt*5000);else car.rpm=Math.min(car.rpm,7500);
 const fade=car.bt>450?Math.max(.55,1-(car.bt-450)/600):1;
 car.v=Math.max(0,car.v-dt*(pedal.brake*(rainNow()?8:12)*R.grip*(1+lv('brakes')*.1)*fade+.12+R.drag*(car.v>1?1:0)+car.v*car.v*(.0003+R.drag*.0006)));
 // الحرارة والضرر
 car.temp+=dt*(car.on?(car.rpm>7050?9*(1-lv('radiator')*.18):(car.temp<85?4:-5*(1+lv('radiator')*.25))):-3);car.temp=clamp(car.temp,30,140);if(car.temp<100&&!car.broken)car.dmg=Math.max(0,car.dmg-dt*.02);
 if(car.temp>118){car.dmg+=dt*.07;say(T('حرارة المحرك ترتفع! خفّف السرعة','Engine overheating! Ease off'),.3);if(car.dmg>=1&&!car.broken)breakEngine(T('احترق المحرك!','Engine cooked!'))}
 const dir=gr<0?-1:1;car.d+=car.v*dir*dt;car.spin+=car.v*dir*dt*3;car.ly+=(car.lane-car.ly)*Math.min(1,dt*7);
}
function setGear(n){car.gear=n;car.knob=n===0?{col:1,row:0}:n<0?{col:3,row:1}:{col:(n-1)>>1,row:n&1?-1:1}}
const gearAt=(col,row)=>row===0?0:col===3?(row>0?-1:0):col*2+(row<0?1:2);
function trySelect(n){
 if(n===car.gear)return true;
 if(n!==0){if(!save.auto&&car.c<.6&&pedal.clutch<.6){say(T('صرير في التروس! اضغط القابض','Grinding! Press the clutch'),1.2);grind();return false}
  if((n<0&&car.v>2)||(car.gear<0&&car.v>2)){say(T('أوقف السيارة أولًا','Stop first'));return false}}
 const good=!save.auto&&n>1&&n===car.lastG+1&&car.rpm>5200-lv('clutch')*200&&car.rpm<6900;if(n)car.lastG=n;
 car.gear=n;click();buzz(25);if(good){car.n2o=Math.min(1,car.n2o+.15);pop(T('نقلة ممتازة!','Perfect shift!'),'#2ee68a')}
 if(good){save.shifts=(save.shifts||0)+1}
 if(n&&!save.auto&&car.on){const w=car.v/(TOP[Math.abs(n)]*stats().top)*7200;if(w>10200)breakEngine(T('خفّضت الغيار بسرعة عالية فتعطّل المحرك!','Money shift! Engine blown'));else if(w>7600){knock(.3);if(!car.broken)say(T('طرق المحرك! السرعة عالية على هذا الغيار','Knock! Too fast for this gear'),2.5)}}
 return true;
}
function refuel(){const m=mods(save.car),cost=Math.min(Math.ceil((1-fuel())*100),save.money);save.money-=cost;m.fuel=1;store();click();say(T('امتلأ الخزان','Tank full')+` -${cost}$`)}
const canRefuel=()=>mode!=='race'&&car.v<1&&!car.on&&fuel()<.95;
const lane=d=>{if(state==='play'&&!paused)car.lane=clamp(car.lane+d,0,3)};
function ignition(){if(car.on){car.on=false;return}
 if(car.broken){const cost=Math.min(150,save.money);save.money-=cost;store();car.broken=false;car.dmg=0;mods(save.car).body=0;store();car.temp=40;car.v=0;setGear(0);say(T('تم إصلاح المحرك','Engine repaired')+` -${cost}$`);return}
 if(fuel()<=0&&mode!=='race'){say(T('خزان الوقود فارغ، اضغط «تعبئة»','Tank empty, press REFUEL'));return}
 if(!save.auto&&car.gear&&pedal.clutch<.6){say(T('اضغط القابض أو انقل إلى N','Clutch in or select N'));return}car.on=true;car.rpm=900;crank()}

// ---------- أنماط اللعب ----------
const rainNow=()=>save.weather===2||(save.weather===0&&Math.floor(clock/70)%3===2);
function begin(m){items=[];nextItem=60;nextKm=1000;pops=[];near=new Set();shake=0;marks=[];parts=[];mode=m;state='play';paused=false;taxi=null;phoneOn=false;clock=0;time=0;held={};traffic=[];foes=[];mission=null;race=null;car=newCar(m==='race');bumpSeed=Math.random()*1000|0;if(m!=='race'&&bodyDmg()>=1)car.broken=true;show(null)}
function startRace(len,n,done){
 restart=()=>startRace(len,n,done);
 begin('race');count=3.5;race={len,done,rec:[],ghost:(save.ghost||{})[len]};car.lane=car.ly=3;
 const s=stats();car.on=true;foes=Array.from({length:n},(_,i)=>{const small=CARS.map((c,n)=>n).filter(n=>CARS[n].w<=140),at=Math.max(0,small.findIndex(n=>n>=save.car)),j=small[clamp(at+i-(at>small.length-4?2:0),0,small.length-1)];return{d:0,v:0,lane:2-i,j,top:43*s.top*(.9+i*.07+Math.random()*.05),acc:3.9*Math.sqrt(s.power)*(.9+i*.08)}});
 say(save.auto?T('اضغط الوقود عند الضوء الأخضر','Gas on green'):T('اضغط القابض، ضع الغيار 1، ثم ارفع القابض عند الأخضر','Clutch, 1st, gas, release on green'),4);
}
let restart=null;
function startOpen(){restart=startOpen;begin('open');say(T('اضغط «تشغيل»، ثم اضغط القابض وضع الغيار 1','Press START, then clutch and 1st'),5)}
function startMission(i){
 restart=()=>startMission(i);begin('story');const type=STORY[i][0],len=8000+i*90,stops=4,st=save.mission===i?Math.min(save.stage,stops-1):0;
 mission={i,type,len,stops,k:st,crashes:0,left:0,next:len*(st+1)/stops};car.d=len*st/stops;mission.left=(mission.next-car.d)/17+40;
 if(type==='follow')foes=[{d:car.d+30,v:0,lane:2,j:CARS.findIndex(c=>c.f==='car_10'),top:27}];
 say(T(STORY[i][1],STORY[i][3])+T(' — اضغط «تشغيل»',' — press START'),5);
}
const trafficPick=()=>{let j,n=0;do{j=Math.random()*CARS.length|0}while(CARS[j].w>150&&++n<4);return j};
const finish=()=>{if(state==='play')store();state='menu';held={};pedal.gas=pedal.clutch=pedal.brake=0};
function raceTick(dt){
 if(count>0){count-=dt;physics(dt);if(save.auto){car.v=0;car.d=0}if(car.d>1.5){car.d=0;car.v=0;count=3.5;say(T('انطلاق غلط!','False start!'))}return}
 time+=dt;physics(dt);
 while(race.rec.length<time*5)race.rec.push(Math.round(car.d*10)/10);
 for(const f of foes)if(time>.3){f.v+=f.acc*(1-f.v/f.top)*dt;f.d+=f.v*dt}
 if(car.d>=race.len||foes.some(f=>f.d>=race.len)){const win=car.d>=race.len,done=race.done;
  if(win&&(!race.ghost||time<race.ghost.t)){(save.ghost||(save.ghost={}))[race.len]={t:time,car:save.car,pts:race.rec};store()}
  finish();done(win,time)}
}
function driveTick(dt){
 physics(dt);
 const dens=(mode==='open'?[1,2,4,0][save.traffic]:(mission.type==='fragile'?2:1))*(roadNow()===ROADS[0]?1:.35);
 traffic=traffic.filter(t=>t.d>car.d-90&&t.d<car.d+260);
 if(traffic.length<dens*2&&car.v>3&&Math.random()<dt*dens*.7){const l=Math.random()*4|0,d=car.d+130+Math.random()*100;
  if(!traffic.some(t=>t.lane===l&&Math.abs(t.d-d)<30))traffic.push({d,lane:l,v:9+l*2+Math.random()*4,j:trafficPick()})}
 car.hit=Math.max(0,car.hit-dt);
 for(const t of traffic)if(!near.has(t)&&!car.hit&&car.v>22&&Math.abs(t.lane-Math.round(car.ly))===1&&Math.abs(t.d-car.d)<4){near.add(t);save.money+=5;store();pop(T('تجاوز جريء +5$','Close pass +5$'))}
 for(const t of traffic){t.d+=t.v*dt;const gap=t.d-car.d;
  if(t.lane===Math.round(car.ly)&&Math.abs(gap)<(CARS[save.car].w+CARS[t.j].w)*.95/24-.5&&!car.hit){car.hit=2;shake=.7;buzz(250);car.v*=.35;car.dmg=Math.min(.9,car.dmg+.15);thud();say(T('صدمة!','CRASH!'),1.2);t.d=car.d+(gap>0?1:-1)*((CARS[save.car].w+CARS[t.j].w)*.95/24+2);
   if(mode==='story'&&mission.type==='fragile'&&++mission.crashes>=3)return fail(T('انكسرت الحمولة','Cargo broken'))}}
 // أشياء تُجمع من الطريق
 if(car.d+200>nextItem){items.push({d:nextItem,lane:Math.random()*4|0,n2o:Math.random()<.25,gas:Math.random()<.14});nextItem+=55+Math.random()*70}
 items=items.filter(i=>{if(i.d<car.d-40)return false;if(Math.abs(i.d-car.d)<4&&i.lane===Math.round(car.ly)){if(i.gas){const m=mods(save.car);m.fuel=Math.min(1,fuel()+.25);pop(T('وقود +25%','Fuel +25%'),'#ffc24b')}else if(i.n2o){car.n2o=1;pop(T('نيترو ممتلئ!','Nitro full!'),'#4ac8ff')}else{save.money+=50;store();pop('+50 💵','#2ee68a')}click();buzz(20);return false}return true});
 taxiTick(dt);
 if(car.d>=nextKm){save.money+=100;store();pop(T('مكافأة المسافة +100 💵','Distance bonus +100 💵'));nextKm+=1000}
 const kmh=Math.round(car.v*3.6);if(kmh>=100&&kmh>=(save.record||0)+10){save.record=kmh;store();pop(T('رقم قياسي: ','New record: ')+kmh+T(' كم/س',' km/h'),'#ff8ad8')}
 if(mode!=='story')return;const m=mission;
 if(m.type==='timed'){m.left-=dt;if(m.left<=0)return fail(T('انتهى الوقت','Out of time'))}
 if(m.type==='follow'){const f=foes[0],gap=f.d-car.d,sp=gap>90?0:gap<25?31:24+Math.sin(clock/7)*4;f.v+=(sp-f.v)*Math.min(1,dt*.8);f.d+=f.v*dt;
  if(gap>260)return fail(T('فقدتَ أثره','You lost him'))}
 if(car.d>=m.next){
  if(car.v*3.6>60){m.next+=200;say(T('مررت بسرعة! خفّف إلى أقل من 60','Too fast! Slow below 60'),3);return}
  save.money+=25;m.k++;
  if(m.k>=m.stops){if(m.type==='race'){const i=m.i;startRace(900,2,w=>w?done(i):result(T('خسرت السباق','You lost the race'),()=>startMission(i),T('أعد','Retry')));return}return done(m.i)}
  if(m.i===save.mission){save.stage=m.k;store()}
  m.next=m.len*(m.k+1)/m.stops;m.left+=m.len/m.stops/17+15;say(T('وصلت المحطة ✓','Stop reached ✓'))}
}
function done(i){const first=i===save.mission,prize=first?250+i*30:60;save.money+=prize;if(first){save.mission++;save.stage=0}store();finish();
 result((i===29?T('مبروك! صرت سيد الدبرياج 🏆','You are the Clutch Master 🏆'):T('اكتملت المهمة','Mission complete'))+` +${prize}$`,storyMenu)}
function fail(why){const i=mission.i;finish();store();result(why,()=>startMission(i),T('أعد من آخر محطة','Retry from last stop'))}

// ---------- القوائم ----------
function show(build,full){menuEl.innerHTML='';menuEl.dir=save.lang==='ar'?'rtl':'ltr';menuEl.className=full?'full':'';menuEl.style.display=build?'flex':'none';if(build){held={};pedal.gas=pedal.clutch=pedal.brake=0;build()}}
const el=(tag,cls,txt,par=menuEl)=>{const e=document.createElement(tag);e.className=cls;e.textContent=txt;par.appendChild(e);return e};
const row=()=>el('div','row','');
const btn=(txt,fn,par,cls='',off)=>{const b=el('button','btn '+cls,txt,par);b.disabled=!!off;b.onclick=()=>{goFull();audio();fn()};return b};
const title=t=>el('div','title',t),money=()=>el('div','card',`💵 ${cash()}`);
const today=()=>new Date().toDateString();
const cash=()=>save.dev?'∞':save.money,coins=()=>save.dev?'∞':save.gems;
const rank=()=>{const n=save.mission;return n>=30?T('سيد الدبرياج','Clutch Master'):n>=15?T('محترف','Pro'):n>=5?T('سائق','Driver'):T('مبتدئ','Rookie')};
function tile(par,cls,icon,label,fn,badge){const b=el('button','tile '+cls,'',par);el('span','ic',icon,b);el('span','lb',label,b);if(badge)el('span','badge',badge,b);b.onclick=()=>{goFull();audio();click();fn()};return b}
function home(){finish();mode=null;paused=false;show(()=>{
 menuEl.className='home';menuEl.dir='ltr';
 const logo=el('div','logo','');el('div','big','CLUTCH SYRIA',logo);el('div','sub',T('سيد الدبرياج — محاكي القابض والغيار','Manual clutch & gear simulation'),logo);
 const top=el('div','top','');
 el('div','pill','💵 '+cash(),top);el('div','pill','🪙 '+coins(),top);
 const card=el('div','pill',`🏎️ ${rank()} · ${T('المهمة','Mission')} ${Math.min(save.mission+1,30)}/30`,top);
 if(save.gift!==today())tile(top,'gift','🎁','',()=>{save.gift=today();save.money+=150;store();result(T('هديتك اليومية: 150 قطعة','Daily gift: 150 coins'),home)},'!');
 tile(top,'gear','⚙️','',settings);
 const col=el('div','col','');
 tile(col,'teal','🏆',T('المسيرة','CAREER'),storyMenu,save.mission<30?String(30-save.mission):'');
 tile(col,'blue','🛣️',T('قيادة حرة','FREE DRIVE'),openMenu);
 tile(col,'pink','🏁',T('سباق','RACE'),raceMenu);
 tile(col,'orange','🛒',T('المتجر','SHOP'),shopMenu,T('قريباً','SOON'));
 const bar=el('div','bar','');
 tile(bar,'gold','🚗',T('الكراج','GARAGE'),carsMenu);
 tile(bar,'violet','🔧',T('التعديل','TUNE'),tuneMenu);
 tile(bar,'gift','🏅',T('الإنجازات','GOALS'),goalsMenu,claimable()?String(claimable()):'');
})}
// الإنجازات: [الاسم، بالإنجليزية، القيمة الحالية، الهدف، المكافأة]
const GOALS=[
 ['أول خمسة كيلومترات','First 5 km',()=>(save.km||0)/1000,5,300],
 ['رحّالة: 50 كيلومترًا','Traveller: 50 km',()=>(save.km||0)/1000,50,2000],
 ['سرعة 150 كم/س','Reach 150 km/h',()=>save.record||0,150,500],
 ['سرعة 250 كم/س','Reach 250 km/h',()=>save.record||0,250,1500],
 ['20 نقلة ممتازة (يدوي)','20 perfect shifts (manual)',()=>save.shifts||0,20,800],
 ['اربح 3 سباقات','Win 3 races',()=>save.wins||0,3,1000],
 ['اربح 15 سباقًا','Win 15 races',()=>save.wins||0,15,4000],
 ['اعبر 10 مطبات','Hit 10 bumps',()=>save.bumps||0,10,600],
 ['امتلك 5 مركبات','Own 5 vehicles',()=>save.owned.length,5,2500],
 ['أنهِ 10 مهمات','Finish 10 missions',()=>save.mission,10,3000]];
const DAILY=[['قُد 5 كيلومترات','Drive 5 km',()=>save.km||0,5000],['اربح سباقًا واحدًا','Win one race',()=>save.wins||0,1],['قُد 10 كيلومترات','Drive 10 km',()=>save.km||0,10000],['10 نقلات ممتازة','10 perfect shifts',()=>save.shifts||0,10]];
function daily(){if(!save.daily||save.daily.day!==today()){let k=Math.floor(Date.now()/864e5)%4;if(k===3&&save.auto)k=0;save.daily={day:today(),k,base:DAILY[k][2](),got:false};store()}
 const d=save.daily,q=DAILY[d.k];return{d,q,v:Math.min(q[3],q[2]()-d.base)}}
const claimable=()=>GOALS.filter((q,i)=>!(save.got||[]).includes(i)&&q[2]()>=q[3]).length+(x=>!x.d.got&&x.v>=x.q[3]?1:0)(daily());
function goalsMenu(){mode='garage';const old=menuEl.scrollTop;show(()=>{menuEl.className='garage';
 const head=el('div','head','');btn(T('رجوع','Back'),home,head);el('div','card',T('الإنجازات','Achievements'),head);el('div','pill','💵 '+cash(),head);
 {const {d,q,v}=daily(),r=el('div','opt goal today','');const t=el('div','t','',r);el('span','',(d.got?'✅ ':'📅 ')+T('مهمة اليوم: ','Daily mission: ')+T(q[0],q[1]),t);el('b','',`${Math.round(v/q[3]*100)}%`,t);
  const bar=el('div','meter','',r);el('i','',' ',bar).style.width=v/q[3]*100+'%';
  if(!d.got&&v>=q[3])btn(T('استلم 1000 💵','Claim 1000 💵'),()=>{save.money+=1000;d.got=true;store();goalsMenu()},r,'gold');else el('div','info',d.got?T('تم الاستلام، عُد غدًا','Claimed, come back tomorrow'):T('المكافأة: 1000 💵','Reward: 1000 💵'),r)}
 GOALS.forEach(([ar,en,val,goal,prize],i)=>{const got=(save.got||[]).includes(i),v=Math.min(goal,val()),r=el('div','opt goal','');const t=el('div','t','',r);el('span','',(got?'✅ ':'🏅 ')+T(ar,en),t);el('b','',`${Math.floor(v*10)/10} / ${goal}`,t);
  const bar=el('div','meter','',r);el('i','',' ',bar).style.width=v/goal*100+'%';
  if(!got&&v>=goal)btn(T('استلم ','Claim ')+prize+' 💵',()=>{save.money+=prize;(save.got||(save.got=[])).push(i);store();rev();goalsMenu()},r,'gold');else el('div','info',got?T('تم الاستلام','Claimed'):T('المكافأة: ','Reward: ')+prize+' 💵',r)})},true);
 menuEl.className='garage';menuEl.scrollTop=old}
function shopMenu(){mode='garage';show(()=>{menuEl.className='garage';
 const head=el('div','head','');btn(T('رجوع','Back'),home,head);el('div','card',T('المتجر','Shop'),head);el('div','pill','💵 '+cash()+'  🪙 '+coins(),head);
 el('div','card',T('سيارات السوبر — تُشترى بالكوينز','Supercars — bought with coins'));
 const grid=el('div','cars three','');
 CARS.forEach((C,i)=>{if(!C.gems)return;const own=save.owned.includes(i),b=el('button','car'+(i===save.car?' on':''),'',grid);thumb(b,i);el('div','nm',T(C.ar,C.en),b);
  el('div','info',`${Math.round(70*C.top*3.6)} ${T('كم/س','km/h')}`,b);el('div','price',i===save.car?T('✓ المختارة','✓ Selected'):own?T('اختيار','Select'):C.gems+' 🪙',b);
  b.onclick=()=>{audio();if(!own){if(save.gems<C.gems)return result(T('الكوينز لا تكفي','Not enough coins'),shopMenu);save.gems-=C.gems;save.owned.push(i)}save.car=i;store();rev();shopMenu()}});
 el('div','card',T('حزم الكوينز — الشراء بالمال الحقيقي قريبًا','Coin packs — real-money purchase coming soon'));
 const packs=el('div','cars three','');
 for(const n of [500,1200,3000]){const b=el('button','car locked','',packs);el('div','nm','🪙 '+n,b);el('div','price',T('قريبًا','Soon'),b);b.disabled=true}
},true);menuEl.className='garage'}
const DEV_HASH='ddb34d103c8651f713ab7243b37d8488e19579c4ebdcbe291267b2138d6df845';
async function devCode(text){try{const d=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(text.trim().toUpperCase()));return [...new Uint8Array(d)].map(x=>x.toString(16).padStart(2,'0')).join('')===DEV_HASH}catch(e){return false}}
function settings(){show(()=>{title(T('الإعدادات','Settings'));const r=row();
 btn(save.lang==='ar'?'English':'العربية',()=>{save.lang=save.lang==='ar'?'en':'ar';store();settings()},r);
 btn(save.auto?T('ناقل الحركة: آلي','Gearbox: Auto'):T('ناقل الحركة: يدوي','Gearbox: Manual'),()=>{save.auto=!save.auto;store();settings()},r);
 btn(T('الدقة: ','Quality: ')+QN[quality()],()=>{save.q=(quality()+1)%3;store();resize();settings()},r);
 btn(save.sound?T('الصوت: يعمل','Sound: on'):T('الصوت: متوقف','Sound: off'),()=>{save.sound=!save.sound;store();settings()},r);
 const r2=row(),sw=(key,def,ar,en,a,b)=>{const on=save[key]===undefined?def:save[key];btn(T(ar,en)+': '+(on?T(...a):T(...b)),()=>{save[key]=!on;store();settings()},r2)};
 sw('fx',true,'التأثيرات العالية','High effects',['تعمل','on'],['متوقفة','off']);
 sw('vib',true,'الاهتزاز','Vibration',['يعمل','on'],['متوقف','off']);sw('shk',true,'ارتجاج الشاشة','Screen shake',['يعمل','on'],['متوقف','off']);
 sw('brakeStay',false,'المكابح','Brake',['تبقى مضغوطة','stays on'],['بالضغط المستمر','hold']);sw('hints',true,'تلميح القابض','Clutch hints',['يعمل','on'],['متوقف','off']);
 const r3=row();btn(T('الكاميرا: ','Camera: ')+({side:T('جانبية','Side'),chase:T('خلف السيارة','Chase'),cockpit:T('من الداخل','Cockpit')}[view()]),()=>{nextView();settings()},r3);
 sw('wheelCtl',true,'أداة التوجيه','Steering control',['دركسون','wheel'],['أزرار','buttons']);sw('heavy',false,'ثقل المقود','Steering weight',['ثقيل','heavy'],['خفيف','light']);
 sw('tilt',true,'التوجيه بإمالة الهاتف','Tilt steering',['يعمل','on'],['متوقف','off']);sw('tiltInv',false,'اتجاه الإمالة','Tilt direction',['معكوس','inverted'],['عادي','normal']);
 const dr=row(),inp=el('input','code','',dr);inp.placeholder=T('كود المطور','Developer code');inp.autocomplete='off';inp.dir='ltr';
 btn(T('تفعيل','Apply'),async()=>{if(await devCode(inp.value)){save.dev=true;store();result(T('تم تفعيل وضع المطور: مال وكوينز بلا حدود','Developer mode: unlimited money and coins'),home)}else{inp.value='';inp.placeholder=T('كود خاطئ','Wrong code')}},dr);
 btn(T('رجوع','Back'),home,row(),'gold')},true)}
function modes(){show(()=>{title(T('اختار اللعب','Choose mode'));const r=row();
 btn(T('🏁 سباق','🏁 Race'),raceMenu,r,'gold');btn(T('🛣️ طريق مفتوح','🛣️ Free drive'),openMenu,r);btn(T('📖 القصة','📖 Story'),storyMenu,r);btn(T('رجوع','Back'),home,row())})}
function openMenu(){show(()=>{title(T('طريق مفتوح','Free drive'));let r=row();ROADS.forEach((k,i)=>btn(T(k.ar,k.en),()=>{save.road=i;store();openMenu()},r,save.road===i?'gold':''));r=row();
 [['ازدحام خفيف','Low traffic'],['عادية','Normal'],['كثيفة','Dense'],['بدون سيارات','No traffic']].forEach((t,i)=>btn(T(...t),()=>{save.traffic=i;store();openMenu()},r,save.traffic===i?'gold':''));
 r=row();[['طقس متغير','Auto weather'],['صحو','Dry'],['مطر','Rain']].forEach((t,i)=>btn(T(...t),()=>{save.weather=i;store();openMenu()},r,save.weather===i?'gold':''));
 r=row();btn(T('▶ انطلق','▶ Go'),startOpen,r,'gold');btn(T('رجوع','Back'),modes,r)})}
function raceMenu(){show(()=>{title(T('السباق','Race'));money();const r=row();
 for(const [n,d,o,p] of [[T('400 متر','400 m'),400,1,1500],[T('800 متر','800 m'),800,2,2200],[T('1600 متر','1600 m'),1600,3,3500]])
  btn(`${n} · ${p}$`,()=>startRace(d,o,(win,t)=>{const got=win?p:1000;save.money+=got;if(win)save.wins=(save.wins||0)+1;store();result(`${win?T('ربحت! 🏆','You win! 🏆'):T('خسرت','You lost')} — ${t.toFixed(2)}s +${got}$`,raceMenu)}),r);
 btn(T('رجوع','Back'),modes,row())})}
function result(text,next,label){show(()=>{el('div','card',text);const r=row();btn(label||T('متابعة','Continue'),next,r,'gold');btn(T('الرئيسية','Home'),home,r)},true)}
function thumb(par,i){const c=document.createElement('canvas');c.width=320;c.height=150;par.appendChild(c);
 const draw=()=>{const q=c.getContext('2d'),C=CARS[i],m=mods(i);q.clearRect(0,0,320,150);drawCar(q,160,140,Math.min(300/C.w,128/C.h,3.2),i,{hue:m.hue,rim:m.rim})};
 IMG[i].complete&&IMG[i].width?draw():IMG[i].addEventListener('load',draw,{once:true})}
function carsMenu(note){finish();mode='garage';const old=menuEl.scrollTop;show(()=>{
 const head=el('div','head','');btn(T('رجوع','Back'),home,head);el('div','card',typeof note==='string'?note:T('الكراج','Garage'),head);el('div','pill','💵 '+cash()+'  🪙 '+coins(),head);
 const grid=el('div','cars','');
 CARS.forEach((C,i)=>{const own=save.owned.includes(i),b=el('button','car'+(i===save.car?' on':'')+(own?'':' locked'),'',grid);
  thumb(b,i);el('div','nm',T(C.ar,C.en),b);
  el('div','info',`${Math.round(70*C.top*3.6)} ${T('كم/س','km/h')} · ${T('القوة','Power')} ${Math.round(C.power*100)}`,b);
  el('div','price',i===save.car?T('✓ المختارة','✓ Selected'):own?T('اختيار','Select'):C.gems?'🔒 '+C.gems+' 🪙':'🔒 '+C.price+' 💵',b);
  b.onclick=()=>{audio();if(!own){const cur=C.gems?'gems':'money',cost=C.gems||C.price;if(save[cur]<cost)return carsMenu((C.gems?T('الكوينز لا تكفي لشراء ','Not enough coins for '):T('المال لا يكفي لشراء ','Not enough money for '))+T(C.ar,C.en));save[cur]-=cost;save.owned.push(i)}
   save.car=i;store();rev();carsMenu(own?undefined:T('مبروك! اشتريت ','You bought ')+T(C.ar,C.en))}
  if(own&&i!==save.car&&(C.price||C.gems)){const back=Math.floor((C.gems||C.price)/2),x=el('span','sell',T('بيع ','Sell ')+back+(C.gems?' 🪙':' 💵'),b);
   x.onclick=ev=>{ev.stopPropagation();audio();if(!x.dataset.sure){x.dataset.sure=1;x.textContent=T('اضغط ثانيةً للتأكيد','Tap again to confirm');return}
    save[C.gems?'gems':'money']+=back;save.owned=save.owned.filter(n=>n!==i);delete save.mods[i];store();click();carsMenu(T('تم البيع','Sold'))}}});
 el('div','card',T('رسوم المركبات: MadMedicSoft','Vehicle art: MadMedicSoft'))},true);
 menuEl.className='garage';menuEl.scrollTop=old}
let tab='perf',bounce=0;
function powerTest(){const s=stats();let v=0,n=1,t=0,t100=0;for(;t<90;t+=.02){if(n<6&&v>TOP[n]*s.top*.9)n++;const a=Math.min(s.grip*.72,PULL[n]*s.power*Math.max(0,1-Math.pow(v/(TOP[n]*s.top),5)))-(.12+v*v*.0003);v+=a*.02;if(!t100&&v>=27.78)t100=t}
 return{top:v,t100,stop:27.78*27.78/(2*12*(1+lv('brakes')*.1))}}
function tuneMenu(){finish();mode='garage';show(()=>{const m=SM(save.car),C=CARS[save.car];menuEl.className='tune';
 const p=el('div','panel','');const head=el('div','head','',p);btn(T('رجوع','Back'),home,head);el('div','card',T(C.ar,C.en),head);el('div','pill','💵 '+cash()+'  🪙 '+coins(),head);
 const tabs=el('div','row','',p);for(const [id,a,e] of [['perf','🔧 الأداء','🔧 Performance'],['susp','🛞 السسبنشن','🛞 Suspension'],['look','🎨 المظهر','🎨 Look']])btn(T(a,e),()=>{tab=id;tuneMenu()},tabs,tab===id?'gold':'');
 const line=(name,value,fill,buttons)=>{const r=el('div','opt','',p),t=el('div','t','',r);el('span','',name,t);el('b','',value,t);const bar=el('div','meter','',r);el('i','',' ',bar).style.width=fill*100+'%';const bs=el('div','row','',r);for(const [txt,fn,off] of buttons)btn(txt,fn,bs,'',off)};
 const set=fn=>()=>{fn();store();bounce=1.4;tuneMenu()};
 if(tab==='perf'){const bd=m.body||0,bc=Math.ceil(bd*600);line(T('حالة السيارة','Car condition'),Math.round((1-bd)*100)+'%',1-bd,[[bd?T('إصلاح ','Repair ')+Math.min(bc,save.money)+' 💵':T('سليمة','Healthy'),set(()=>{save.money-=Math.min(bc,save.money);m.body=0}),!bd]])}
 if(tab==='perf')for(const [k,a,e] of [['engine','المحرك','Engine'],['tyres','الإطارات','Tyres'],['turbo','التيربو','Turbo'],['clutch','القابض','Clutch'],['radiator','المشع (تبريد)','Radiator'],['exhaust','العادم','Exhaust'],['brakes','المكابح','Brakes'],['cooler','المبرد البيني','Intercooler']]){const l=m[k]||0,top=['engine','tyres','turbo'].includes(k)?5:3,cost=200*(l+1),max=l>=top;
  line(T(a,e),l+'/'+top,l/top,[[max?T('اكتمل','Maxed'):T('تطوير ','Upgrade ')+cost+' 💵',set(()=>{save.money-=cost;m[k]=l+1}),max||save.money<cost]])}
 if(tab==='perf'){const P=powerTest();line(T('فحص القوة','Power test'),`${Math.round(P.top*3.6)} ${T('كم/س','km/h')}`,clamp(P.top/110,0,1),[]);
  el('div','card',`0–100: ${P.t100?P.t100.toFixed(1)+' s':'—'} · ${T('مسافة الكبح من 100','Braking 100–0')}: ${Math.round(P.stop)} m`,p)}
 else if(tab==='susp'){
  line(T('طراوة السسبنشن','Softness'),T(...[['قاسٍ جدًا','Very stiff'],['قاسٍ','Stiff'],['متوسط','Medium'],['طري','Soft'],['طري جدًا','Very soft']][m.soft-1]),m.soft/5,[[T('أقسى −','Stiffer −'),set(()=>m.soft--),m.soft<=1],[T('أطرى +','Softer +'),set(()=>m.soft++),m.soft>=5]]);
  line(T('ارتفاع السيارة','Ride height'),(m.ride>0?'+':'')+m.ride,(m.ride+8)/16,[[T('توطية ▼','Lower ▼'),set(()=>m.ride-=2),m.ride<=-8],[T('تعلية ▲','Raise ▲'),set(()=>m.ride+=2),m.ride>=8]]);
  const cost=Math.ceil(m.wear*300);line(T('حالة السسبنشن','Condition'),Math.round((1-m.wear)*100)+'%',1-m.wear,[[m.wear?T('إصلاح ','Repair ')+Math.min(cost,save.money)+' 💵':T('سليم','Healthy'),set(()=>{save.money-=Math.min(cost,save.money);m.wear=0;m.hits=0}),!m.wear]])}
 else{line(T('لون الهيكل','Paint'),HUES.indexOf(m.hue)+1+'/'+HUES.length,(HUES.indexOf(m.hue)+1)/HUES.length,[[T('تغيير اللون','Change paint'),set(()=>m.hue=HUES[(HUES.indexOf(m.hue)+1)%HUES.length])]]);
  line(T('لون العجلات','Rims'),RIMS.indexOf(m.rim)+1+'/4',(RIMS.indexOf(m.rim)+1)/4,[[T('تغيير العجلات','Change rims'),set(()=>m.rim=RIMS[(RIMS.indexOf(m.rim)+1)%4])]])}
},true);menuEl.className='tune'}
function storyMenu(){finish();mode=null;show(()=>{const i=Math.min(save.mission,29);el('div','title',T('طريق الكراج','The Garage Road')).style.position='static';
 el('div','card',`${i+1}. ${T(STORY[i][1],STORY[i][3])} — ${T(STORY[i][2],STORY[i][4])}`);
 el('div','card',T(...{go:['رحلة بين المحطات (خفّف إلى أقل من 60 عند كل محطة)','Road trip (slow below 60 at stops)'],timed:['ضد الوقت','Timed'],fragile:['حمولة حساسة (ثلاث صدمات تُخسرك)','Fragile (3 crashes fail)'],follow:['ملاحقة','Follow'],race:['رحلة وبعدها سباق','Trip then race']}[STORY[i][0]]));
 const gd=el('div','grid','');gd.dir='ltr';STORY.forEach((_,k)=>btn(k<save.mission?'✓':k+1,()=>startMission(k),gd,k===i?'gold':'',k>save.mission));
 const r=row();btn(T('▶ العب المهمة','▶ Play mission'),()=>startMission(i),r,'gold');btn(T('رجوع','Back'),modes,r)},true)}
function pauseMenu(){paused=true;show(()=>{title(T('استراحة','Paused'));const r=row();btn(T('متابعة','Resume'),()=>{paused=false;show(null)},r,'gold');btn(T('خروج','Quit'),home,r)},true)}

// ---------- التخطيط واللمس ----------
function layout(){const b=H-12,top=H-222,cx=W/2;
 if(is3D()){const y=H-188,wc=useWheel()?36:0;return{top:H,d3:true,
  clutch:[12,y,108,166],lUp:wc?[-999,0,0,0]:[132,H-106,72,84],lDn:wc?[-999,0,0,0]:[212,H-106,72,84],ctlB:[W-304,8,60,36],rUp:[-999,0,0,0],rDn:[-999,0,0,0],
  brake:[W-224,y,100,166],gas:[W-114,y,102,166],shift:[W-440,H-182,204,172],
  ign:[14,56,104,66],horn:[126,56,96,48],flash:[126,108,96,44],nitro:[132,H-152-wc,152,36],wiper:[132,H-196-wc,74,36],haz:[210,H-196-wc,74,36],
  fuel:[cx-60,232,120,40],retry:[W-112,8,46,36],view:[W-168,8,48,36],tiltB:[W-236,8,60,36],phone:[14,174,104,90],pause:[W-58,8,46,36]}}
 return{top,phone:[262,top+14,138,126],view:[W-168,8,48,36],tiltB:[-999,0,0,0],ctlB:[-999,0,0,0],wiper:[-999,0,0,0],haz:[-999,0,0,0],
  lUp:[12,top+8,92,100],lDn:[12,top+114,92,100],rUp:[W-104,top+8,92,100],rDn:[W-104,top+114,92,100],
  clutch:[116,top+12,128,188],brake:[W-552,top+12,112,188],shift:[W-430,top+6,200,208],gas:[W-222,top+12,106,188],
  ign:[14,56,104,66],fuel:[14,174,104,40],retry:[W-112,8,46,36],horn:[14,H-278,100,44],flash:[124,H-278,100,44],nitro:[256,b-44,150,36],pause:[W-58,8,46,36]}}
const inside=(r,x,y)=>x>=r[0]&&x<=r[0]+r[2]&&y>=r[1]&&y<=r[1]+r[3];
function toGame(ev){const x=rot?ev.clientY:ev.clientX,y=rot?innerWidth-ev.clientX:ev.clientY;return[x/K,y/K]}
const gates=r=>({xs:[0,1,2,3].map(i=>r[0]+22+i*(r[2]-44)/3),ys:[r[1]+34,r[1]+r[3]/2,r[1]+r[3]-34]});
const pedalFrom={};
function pedalVal(r,y,y0){return clamp(1-Math.max(0,y0-y-8)/(r[3]*.6),0,1)}
function moveKnob(h,x,y){if(!car)return;const {xs,ys}=gates(layout().shift),k=car.knob;
 if(k.row===0){let col=0;xs.forEach((v,i)=>{if(Math.abs(v-x)<Math.abs(xs[col]-x))col=i});k.col=col}
 const dy=y-ys[1],row=dy<-32?-1:dy>32?1:0;
 if(row!==k.row){const n=gearAt(k.col,row);if(row!==0&&k.col===3&&row<0)return;
  if(row===0){k.row=0;trySelect(0)}else if(k.row===0&&trySelect(n))k.row=row}}
cv.addEventListener('pointerdown',ev=>{ev.preventDefault();goFull();audio();if(state!=='play'||paused)return;
 const [x,y]=toGame(ev),L=layout();cv.setPointerCapture(ev.pointerId);const hit=n=>inside(L[n],x,y);
 if(hit('view')){click();nextView();return}
 if(hit('phone')){click();openPhone();return}
 if(L.d3){if(hit('ctlB')){save.wheelCtl=!useWheel();store();dropWheel();click();return}
  if(useWheel()){const t=touchWheel(),d=Math.hypot(x-t.x,y-t.y);
   if(d<22){save.heavy=!save.heavy;store();click();return}
   if(d<t.r+8){held[ev.pointerId]='wheel';grabWheel(x,y,t.x,t.y);return}}
  if(hit('tiltB')){save.tilt=save.tilt===false;store();askMotion();click();return}
  if(hit('lUp')){held[ev.pointerId]='left';return}if(hit('lDn')){held[ev.pointerId]='right';return}
  if(view()==='cockpit'){if(hit('wiper')){wipers=!wipers;click();return}if(hit('haz')){hazard=!hazard;click();return}
   const wx=W/2,wy=H+8,dd=Math.hypot(x-wx,y-wy);if(dd<50){held[ev.pointerId]='horn';return}}
  else if(hit('haz')){hazard=!hazard;click();return}}
 for(const p of ['clutch','brake','gas'])if(hit(p)){held[ev.pointerId]=p;pedalFrom[ev.pointerId]=y;pedal[p]=1;if(p==='gas')pedal.brake=0;return}
 if(hit('shift')){held[ev.pointerId]='shift';moveKnob(null,x,y);return}
 if(hit('lUp')||hit('rUp'))lane(-1);else if(hit('lDn')||hit('rDn'))lane(1);
 else if(hit('ign'))ignition();else if(hit('pause'))pauseMenu();else if(hit('retry')){click();restart&&restart()}
 else if(canRefuel()&&hit('fuel'))refuel();
 else if(picker()&&pickerBtns().some(b=>inside(b[0],x,y))){const b=pickerBtns().find(b=>inside(b[0],x,y));save[b[3]]=b[4];if(b[3]==='traffic')traffic=[];store();click()}
 else if(hit('horn')){held[ev.pointerId]='horn'}else if(hit('flash')){car.high=!car.high;click()}
 else if(hit('nitro')&&car.n2o>=1&&car.on){car.n2o=0;car.boost=3}});
cv.addEventListener('pointermove',ev=>{const h=held[ev.pointerId];if(!h||state!=='play')return;const [x,y]=toGame(ev);
 if(h==='wheel')turnWheel(x,y);else if(h==='shift')moveKnob(h,x,y);else if(h in pedal)pedal[h]=pedalVal(layout()[h],y,pedalFrom[ev.pointerId])});
const up=ev=>{const h=held[ev.pointerId];delete held[ev.pointerId];if(h==='wheel')dropWheel();if(h in pedal&&!(h==='brake'&&save.brakeStay&&pedal.brake>.3))pedal[h]=0};
cv.addEventListener('pointerup',up);cv.addEventListener('pointercancel',up);
addEventListener('contextmenu',e=>e.preventDefault());
const keys={ArrowRight:'gas',ArrowLeft:'brake',' ':'clutch'};
addEventListener('keydown',e=>{if(!car)return;if(keys[e.key])pedal[keys[e.key]]=1;if(e.key==='ArrowUp')lane(-1);if(e.key==='ArrowDown')lane(1)});
addEventListener('keyup',e=>{if(keys[e.key])pedal[keys[e.key]]=0});
const QN=['1080p','2K','4K'];
const quality=()=>save.q===undefined?2:save.q;
// إذا كان الهاتف لا يتحمل الدقة العالية تنزل درجة تلقائيًا
let slow=0,frames=0;
function watchSpeed(ms){if(state!=='play'||paused||quality()===0&&save.fx===false)return;frames++;if(ms>30)slow++;if(frames>=150){if(slow>90){if(quality()>0)save.q=quality()-1;else{save.fx=false;say(T('أوقفنا التأثيرات العالية لتبقى اللعبة سلسة','High effects turned off to keep it smooth'),4)}store();resize()}frames=slow=0}}
function resize(){const w=innerWidth,h=innerHeight;rot=h>w;const sw=rot?h:w,sh=rot?w:h;
 K=Math.min(sh/540,sw/1100);W=sw/K;H=sh/K;stage.style.width=sw+'px';stage.style.height=sh+'px';stage.style.transform=rot?`translateX(${w}px) rotate(90deg)`:'none';
 menuEl.style.fontSize=Math.min(sh/24,sw/50)+'px';
 const d=Math.min(6,Math.max(devicePixelRatio||1,[1920,2560,3840][quality()]/sw));cv.width=sw*d;cv.height=sh*d;g.setTransform(d*K,0,0,d*K,0,0)}
addEventListener('resize',resize);
function goFull(){askMotion();const d=document.documentElement;if(document.fullscreenElement||!d.requestFullscreen||!matchMedia('(pointer:coarse)').matches)return;
 d.requestFullscreen().then(()=>screen.orientation&&screen.orientation.lock&&screen.orientation.lock('landscape')).catch(()=>{})}

// ---------- الصوت ----------
let ac,out,hornG,noise,ng;
function audio(){try{if(ac){ac.resume();return}ac=new AudioContext();out=ac.createGain();out.connect(ac.destination);
 const mk=(t,dst)=>{const o=ac.createOscillator();o.type=t;o.connect(dst);o.start();return o};
 hornG=ac.createGain();hornG.gain.value=0;hornG.connect(out);mk('square',hornG).frequency.value=392;mk('square',hornG).frequency.value=494;
 const buf=ac.createBuffer(1,ac.sampleRate,ac.sampleRate),a=buf.getChannelData(0);for(let i=0;i<a.length;i++)a[i]=Math.random()*2-1;
 noise=buf;
 // صفير التيربو: نغمتان مع هواء مضغوط
 spG=ac.createGain();spG.gain.value=0;spG.connect(out);spO=mk('sine',spG);const h=ac.createGain();h.gain.value=.22;h.connect(spG);spO2=mk('triangle',h);
 spF=ac.createBiquadFilter();spF.type='bandpass';spF.Q.value=9;spN=ac.createGain();spN.gain.value=0;const air=ac.createBufferSource();air.buffer=buf;air.loop=true;air.connect(spF).connect(spN).connect(out);air.start();
 engineInit(ac,out,buf);
 ng=ac.createGain();ng.gain.value=0;const s=ac.createBufferSource();s.buffer=buf;s.loop=true;s.connect(ng).connect(out);s.start()}catch(e){}}
function burst(dur,freq,vol){if(!ac||!save.sound)return;const s=ac.createBufferSource(),f=ac.createBiquadFilter(),gn=ac.createGain();s.buffer=noise;f.type='bandpass';f.frequency.value=freq;gn.gain.setValueAtTime(vol,ac.currentTime);gn.gain.exponentialRampToValueAtTime(.001,ac.currentTime+dur);s.connect(f).connect(gn).connect(out);s.start();s.stop(ac.currentTime+dur)}
const grind=()=>burst(.35,1800,.5),click=()=>burst(.06,900,.6),thud=()=>burst(.5,160,1.2),crank=()=>burst(.6,300,.7);
// التنفيس: هسيس هواء مع رفرفة «تشو-تو-تو» تتباطأ
function blowoff(k){if(!ac||!save.sound)return;const t=ac.currentTime,d=.65,src=ac.createBufferSource(),bp=ac.createBiquadFilter(),am=ac.createGain(),env=ac.createGain(),lfo=ac.createOscillator(),depth=ac.createGain();
 src.buffer=noise;src.loop=true;bp.type='bandpass';bp.Q.value=1.6;bp.frequency.setValueAtTime(4600,t);bp.frequency.exponentialRampToValueAtTime(1300,t+d);
 am.gain.value=.55;lfo.type='sine';lfo.frequency.setValueAtTime(34,t);lfo.frequency.linearRampToValueAtTime(13,t+d);depth.gain.setValueAtTime(.08,t);depth.gain.linearRampToValueAtTime(.55,t+d*.45);lfo.connect(depth).connect(am.gain);
 env.gain.setValueAtTime(.001,t);env.gain.exponentialRampToValueAtTime(Math.max(.05,k*.75),t+.025);env.gain.exponentialRampToValueAtTime(.001,t+d);
 src.connect(bp).connect(am).connect(env).connect(out);src.start(t);src.stop(t+d);lfo.start(t);lfo.stop(t+d)}
let spO,spO2,spG,spF,spN;
let revT=0;const rev=()=>{revT=1.2};
function sound(dt){if(!ac)return;const playing=state==='play'&&!paused;revT=Math.max(0,revT-dt);
 const on=save.sound&&(playing&&car.on||mode==='garage'&&revT>0),rpm=playing?car.rpm:900+Math.sin(Math.min(1,(1.2-revT))*3.14)*5000;
 const sq=save.sound&&playing?(car.burn||car.ws>0?1:car.v>24&&pedal.brake>.8?.45:is3D()&&car.slide>.15?.25+car.slide*.5:0):0;
 engineUpdate(save.car,rpm,playing?pedal.gas:1,on,sq);
 {const tz=turboSize(),b=playing&&on&&tz?car.tb:0,t=ac.currentTime,tf=1500+b*4700+rpm*.18,v=Math.pow(b,1.5)*Math.min(1.3,.5+tz*.4);
  spO.frequency.setTargetAtTime(tf,t,.06);spO2.frequency.setTargetAtTime(tf*1.502,t,.06);spF.frequency.setTargetAtTime(tf*.8,t,.06);spG.gain.setTargetAtTime(v*.05,t,.05);spN.gain.setTargetAtTime(v*.5,t,.05)}
 hornG.gain.value=save.sound&&playing&&Object.values(held).includes('horn')?.1:0;
 ng.gain.value=save.sound&&playing?(rainNow()?.05:0)+car.v*.0006:0;}

// ---------- الرسم ----------
const text=(t,x,y,size=14,col='#fff',al='center')=>{g.font=`bold ${size}px system-ui`;g.textAlign=al;g.fillStyle=col;g.fillText(t,x,y)};
const box=(r,fill='#141a2ad9',stroke='#38425a')=>{rr(g,r[0],r[1],r[2],r[3],12,fill);const q=g.createLinearGradient(0,r[1],0,r[1]+r[3]);q.addColorStop(0,'rgba(255,255,255,.17)');q.addColorStop(.45,'rgba(255,255,255,.02)');q.addColorStop(.55,'rgba(0,0,0,.04)');q.addColorStop(1,'rgba(0,0,0,.3)');rr(g,r[0],r[1],r[2],r[3],12,q,stroke)};
function bezel(x,y,r){const m=g.createLinearGradient(x-r,y-r,x+r,y+r);m.addColorStop(0,'#eef2fa');m.addColorStop(.35,'#5b6478');m.addColorStop(.65,'#c3cbdc');m.addColorStop(1,'#2a3145');g.fillStyle=m;g.beginPath();g.arc(x,y,r+3,0,7);g.fill();
 const k=g.createRadialGradient(x,y-r*.4,r*.1,x,y,r);k.addColorStop(0,'#222c46');k.addColorStop(1,'#05070e');g.fillStyle=k;g.beginPath();g.arc(x,y,r,0,7);g.fill()}
function dial(x,y,r,v,label,value){bezel(x,y,r);
 const a=t=>Math.PI*(.75+t*1.5);g.lineWidth=r*.12;g.strokeStyle='#e8483f';g.beginPath();g.arc(x,y,r*.82,a(.82),a(1));g.stroke();
 g.lineWidth=2;g.strokeStyle='#8a93a8';for(let i=0;i<=7;i++){const t=a(i/7);g.beginPath();g.moveTo(x+Math.cos(t)*r*.72,y+Math.sin(t)*r*.72);g.lineTo(x+Math.cos(t)*r*.9,y+Math.sin(t)*r*.9);g.stroke();if(r>40)text(i,x+Math.cos(t)*r*.57,y+Math.sin(t)*r*.57+4,10,'#aab')}
 g.strokeStyle='#ffc24b';g.lineWidth=3;g.beginPath();g.moveTo(x,y);g.lineTo(x+Math.cos(a(clamp(v,0,1)))*r*.8,y+Math.sin(a(clamp(v,0,1)))*r*.8);g.stroke();
 text(value,x,y+r*.55,r>40?15:10);text(label,x,y+r+12,10,'#8a93a8')}
// دعسات بشكل الحقيقية: الوقود طويلة معلّقة من الأسفل، والمكابح والقابض بذراع ونعل مطاطي
function pedalDraw(r,v,col,name){const[x,y,w,h]=r,cx=x+w/2,gas=col==='#4fc47a',brake=col==='#e2564b',floor=y+h-4;
 const bg=g.createLinearGradient(0,y,0,y+h);bg.addColorStop(0,'#05070c55');bg.addColorStop(1,'#05070ce6');rr(g,x,y,w,h,12,bg,v>.02?col:'#ffffff22',v>.02?2.5:1);
 const metal=(x0,x1)=>{const q=g.createLinearGradient(x0,0,x1,0);q.addColorStop(0,'#5d6473');q.addColorStop(.3,'#e8ebf1');q.addColorStop(.55,'#a7aebc');q.addColorStop(1,'#4a505e');return q};
 const poly=(fill,p,line)=>{g.beginPath();g.moveTo(p[0],p[1]);for(let k=2;k<p.length;k+=2)g.lineTo(p[k],p[k+1]);g.closePath();g.fillStyle=fill;g.fill();if(line){g.strokeStyle=line;g.lineWidth=1.5;g.stroke()}};
 const bolt=(bx,by)=>{g.fillStyle='#d5d9e2';g.beginPath();g.arc(bx,by,3.2,0,7);g.fill();g.fillStyle='#333a48';g.beginPath();g.arc(bx,by,1.3,0,7);g.fill()};
 if(gas){const top=y+14+v*h*.16,bot=floor-22,wt=w*(.44-v*.07),wb=w*.5;
  g.fillStyle='#0009';g.beginPath();g.ellipse(cx+5,bot+8,wb*.6,9,0,0,7);g.fill();
  poly(metal(cx-wb/2,cx+wb/2),[cx-wt/2,top,cx+wt/2,top,cx+wb/2,bot,cx-wb/2,bot],'#1b1f29');
  const n=7;for(let k=0;k<n;k++){const t=(k+.7)/(n+.4),yy=top+(bot-top)*t,ww=(wt+(wb-wt)*t)*.66;rr(g,cx-ww/2,yy-3,ww,6,3,'#171a22');g.fillStyle='#ffffff30';g.fillRect(cx-ww/2+3,yy+3,ww-6,1.2)}
  bolt(cx,top+7);rr(g,cx-wb*.62,bot-1,wb*1.24,11,4,'#2b303c','#767e90',1)}
 else{const pw=w*(brake?.78:.62),ph=brake?34:40,py=y+16+v*(h*.42),ax=cx+(brake?0:6);
  // الذراع المعدني من أرضية السيارة إلى النعل
  g.lineCap='round';g.strokeStyle='#0009';g.lineWidth=16;g.beginPath();g.moveTo(ax+8,floor-14);g.quadraticCurveTo(ax+22,py+ph+26,cx+6,py+ph/2+6);g.stroke();
  g.strokeStyle=metal(ax-9,ax+17);g.lineWidth=12;g.beginPath();g.moveTo(ax,floor-18);g.quadraticCurveTo(ax+16,py+ph+22,cx,py+ph/2);g.stroke();g.lineCap='butt';
  rr(g,ax-16,floor-22,32,12,4,'#2b303c','#767e90',1);bolt(ax-9,floor-16);bolt(ax+9,floor-16);
  rr(g,cx-pw/2+4,py+7,pw,ph*(1-v*.14),9,'#000b');rr(g,cx-pw/2,py,pw,ph*(1-v*.14),9,metal(cx-pw/2,cx+pw/2),'#1b1f29',1.5);
  const ih=ph*(1-v*.14)-9;rr(g,cx-pw/2+4,py+4,pw-8,ih,6,'#181b23');
  for(let k=0;k<3;k++){const yy=py+4+ih*(k+.5)/3;g.fillStyle='#3b4150';g.fillRect(cx-pw/2+9,yy-2,pw-18,3.5);g.fillStyle='#ffffff25';g.fillRect(cx-pw/2+9,yy+1.5,pw-18,1)}}
 rr(g,cx-20,floor-7,40,4,2,col);
 text(`${name} ${Math.round(v*100)}%`,cx,y+h+12,13)}
// ترتيب الإشعال الحقيقي: موضع كل أسطوانة في الدورة
const FIRE={3:[0,2,1],4:[0,3,1,2],6:[0,4,2,5,1,3],8:[0,7,3,2,5,4,6,1]};
function engineDraw(g,x0,ey,wid,n){
 const step=wid/n,cw=step-2,cy=ey+108,R=13,len=36,order=FIRE[n]||[...Array(n).keys()],P=Math.PI*4;
 rr(g,x0-1,ey+24,wid+2,66,4,'#3a4256');g.fillStyle='#8a93a8';g.fillRect(x0,cy-2,wid,4);
 for(let i=0;i<n;i++){const x=x0+i*step+1,mid=x+cw/2,c=((car.ang-order[i]*P/n)%P+P)%P,st=Math.floor(c/Math.PI),t=c/Math.PI-st;
  const sn=Math.sin(c),pin=cy-(R*Math.cos(c)+Math.sqrt(len*len-R*R*sn*sn)),top=pin-8,swing=Math.min(R,cw*.5+1),px=mid+sn*swing,py=cy-Math.cos(c)*R;
  g.fillStyle='#090c14';g.fillRect(x+1,ey+40,cw-2,52);
  // الأشواط الأربعة: احتراق، عادم، سحب، ضغط
  if(car.on){g.fillStyle=st===0?`rgba(255,${120+120*(1-t)|0},30,${1-t*.6})`:st===1?'rgba(140,140,150,.5)':st===2?'rgba(80,170,255,.55)':`rgba(150,110,230,${.35+t*.5})`;g.fillRect(x+1,ey+40,cw-2,Math.max(0,top-ey-40))}
  // الصمامات: السحب يسار والعادم يمين
  for(const [vx,open,col] of [[x+cw*.27,car.on&&st===2?Math.sin(t*Math.PI):0,'#6bb6ff'],[x+cw*.73,car.on&&st===1?Math.sin(t*Math.PI):0,'#c9ccd6']]){const d=open*6;g.strokeStyle=col;g.lineWidth=1.5;g.beginPath();g.moveTo(vx,ey+27);g.lineTo(vx,ey+40+d);g.moveTo(vx-cw*.17,ey+40+d);g.lineTo(vx+cw*.17,ey+40+d);g.stroke()}
  g.fillStyle='#e8e8ee';g.fillRect(mid-1,ey+28,2,13);
  if(car.on&&st===0&&t<.25){g.fillStyle='#fff6b0';g.beginPath();g.arc(mid,ey+43,Math.min(7,cw*.4),0,7);g.fill()}
  // المكبس وحلقاته وذراع التوصيل
  g.strokeStyle='#aeb6c8';g.lineWidth=Math.max(2,Math.min(5,cw*.2));g.lineCap='round';g.beginPath();g.moveTo(mid,pin);g.lineTo(px,py);g.stroke();
  rr(g,x+1,top,cw-2,16,2,car.temp>115?'#e2564b':'#c9ced9');g.fillStyle='#4a5062';g.fillRect(x+1,top+3,cw-2,1.5);g.fillRect(x+1,top+6,cw-2,1.5);
  g.fillStyle='#4a5062';g.beginPath();g.arc(mid,pin,2,0,7);g.fill();
  // عمود الكرنك وثقل الموازنة
  g.strokeStyle='#6f7890';g.lineWidth=Math.max(3,cw*.28);g.beginPath();g.moveTo(mid,cy);g.lineTo(px,py);g.stroke();
  const wr=Math.min(8,cw*.42),a0=Math.atan2(cy-py,mid-px);g.fillStyle='#59627a';g.beginPath();g.moveTo(mid,cy);g.arc(mid,cy,wr+4,a0-.9,a0+.9);g.fill();
  g.fillStyle='#d8dce6';g.beginPath();g.arc(px,py,Math.min(3.5,cw*.2),0,7);g.fill();g.beginPath();g.arc(mid,cy,2.5,0,7);g.fill();g.lineCap='butt'}}
function dashboard(){const L=layout(),cx=W/2;if(L.d3)return dashboard3D(L);{const q=g.createLinearGradient(0,L.top,0,H);q.addColorStop(0,'#232b40');q.addColorStop(.12,'#121726');q.addColorStop(1,'#05070d');g.fillStyle=q;g.fillRect(0,L.top,W,H-L.top);
 const l=g.createLinearGradient(0,0,W,0);l.addColorStop(0,'#3ae0ff00');l.addColorStop(.5,'#3ae0ff');l.addColorStop(1,'#3ae0ff00');g.fillStyle=l;g.fillRect(0,L.top,W,2)}
 for(const [r,t] of [[L.lUp,'▲'],[L.rUp,'▲'],[L.lDn,'▼'],[L.rDn,'▼']]){box(r,'#3d86a8','#8fd3ee');text(t,r[0]+46,r[1]+60,28)}
 if(!save.auto)clutchDraw(L.clutch);
 pedalDraw(L.brake,pedal.brake,'#e2564b',T('المكابح','BRAKE'));pedalDraw(L.gas,pedal.gas,'#4fc47a',T('وقود','GAS'));
 phoneButton(L.phone);
 box(L.nitro,car.boost>0?'#ff8a2a':car.n2o>=1?'#2f86d8':'#1b2c48','#8fd3ee');if(car.n2o<1&&car.boost<=0){g.fillStyle='#2f86d866';g.fillRect(L.nitro[0]+4,L.nitro[1]+4,142*car.n2o,28)}text('N₂O',L.nitro[0]+75,L.nitro[1]+24,15);
 const dx=(416+W-562)/2,span=W-562-416,R=Math.min(62,span/2-4);
 dial(dx,L.top+R+10,R,car.rpm/8000,'RPM ×1000',Math.round(car.rpm));
 shiftLight(dx,L.top+R+10,R);
 const sm=Math.min(24,span/7);dial(dx-sm*2.5,H-42,sm,(car.temp-30)/110,T('الماء','WATER'),Math.round(car.temp)+'°');const tz=turboSize(),bar=car.tb*(.6+tz*.6);dial(dx,H-42,sm,bar/1.8,tz?'TURBO bar':T('دون تيربو','NO TURBO'),tz?bar.toFixed(2):'—');const dm=Math.min(1,car.dmg+bodyDmg());dial(dx+sm*2.5,H-42,sm,dm,T('ضرر','DMG'),Math.round(dm*100)+'%');
 shiftDraw(L)}
function shiftDraw(L){
 // غيار H
 const s=L.shift,{xs,ys}=gates(s);box(s,'#1a2033','#8a93a866');g.strokeStyle='#04060b';g.lineWidth=13;g.lineCap='round';g.beginPath();g.moveTo(xs[0],ys[1]);g.lineTo(xs[3],ys[1]);
 for(let i=0;i<4;i++){g.moveTo(xs[i],i<3?ys[0]:ys[1]);g.lineTo(xs[i],ys[2])}g.stroke();g.strokeStyle='#333d58';g.lineWidth=4;g.stroke();g.lineCap='butt';
 ['1','3','5'].forEach((t,i)=>text(t,xs[i],s[1]+17,15,'#aab'));['2','4','6','R'].forEach((t,i)=>text(t,xs[i],s[1]+s[3]-6,15,'#aab'));
 const kx=xs[car.knob.col],ky=ys[car.knob.row+1],kg=g.createRadialGradient(kx-7,ky-8,2,kx,ky,24);kg.addColorStop(0,'#fff');kg.addColorStop(1,'#59606e');
 g.fillStyle='#0008';g.beginPath();g.arc(kx+3,ky+6,26,0,7);g.fill();bezel(kx,ky,21);g.fillStyle=kg;g.beginPath();g.arc(kx,ky,20,0,7);g.fill();text(car.gear<0?'R':car.gear||'N',kx,ky+6,17,'#111')}
function shiftLight(x,y,R){if(save.auto||!car.on||car.gear<=0||car.gear>=6)return;
 const rp=car.rpm,st=rp>7050?['#ff3b30',T('المحدّد!','LIMITER')]:rp>6700?['#ff7a30',T('متأخر!','LATE!')]:rp>5300?['#2ee68a',T('انقل الآن','SHIFT NOW')]:null;
 if(st){g.save();g.strokeStyle=st[0];g.shadowColor=st[0];g.shadowBlur=16;g.lineWidth=5;g.beginPath();g.arc(x,y,R+4,0,7);g.stroke();g.restore();rr(g,x-40,y-R*.42-14,80,20,6,st[0]);text(st[1],x,y-R*.42+1,12,'#08110c')}}
function clutchDraw(r){pedalDraw(r,car.c,'#4aa8d8',T('القابض','CLUTCH'));
 if(save.hints!==false){const Y=v=>r[1]+10+v*(r[3]-66)+23,bite=car.c>.2&&car.c<.85;g.fillStyle=bite?'#2ee68a':'#2ee68a55';g.fillRect(r[0]+3,Y(.2),6,Y(.85)-Y(.2));g.fillRect(r[0]+r[2]-9,Y(.2),6,Y(.85)-Y(.2));
  if(bite&&car.gear){rr(g,r[0]+6,r[1]+r[3]-32,r[2]-12,24,7,'#0d3d26e6','#2ee68a');text(T('نقطة التعشيق','BITE POINT'),r[0]+r[2]/2,r[1]+r[3]-15,11,'#7dffb8')}}}
// أزرار وعدادات المنظر ثلاثي الأبعاد فوق المشهد
function dashboard3D(L){const cock=view()==='cockpit',cx=W/2;
 const tx=cock?cx-56:W-222,ty=cock?H-92:122,r=cock?44:54;dial(tx,ty,r,car.rpm/8000,'',Math.round(car.rpm));shiftLight(tx,ty,r);
 speedo(cock?cx+56:W-88,cock?H-92:122,cock?46:62);
 if(cock)handsDraw();
 if(!save.auto)clutchDraw(L.clutch);
 pedalDraw(L.brake,pedal.brake,'#e2564b',T('المكابح','BRAKE'));pedalDraw(L.gas,pedal.gas,'#4fc47a',T('وقود','GAS'));shiftDraw(L);
 if(useWheel())padWheel();
 const vals=Object.values(held);for(const [r,t,k] of [[L.lUp,'◀','left'],[L.lDn,'▶','right']]){box(r,vals.includes(k)?'#62b4d8':'#3d86a8cc','#8fd3ee');text(t,r[0]+36,r[1]+52,26)}
 box(L.nitro,car.boost>0?'#ff8a2a':car.n2o>=1?'#2f86d8':'#1b2c48','#8fd3ee');if(car.n2o<1&&car.boost<=0){g.fillStyle='#2f86d866';g.fillRect(L.nitro[0]+4,L.nitro[1]+4,(L.nitro[2]-8)*car.n2o,28)}text('N₂O',L.nitro[0]+L.nitro[2]/2,L.nitro[1]+24,15);
 if(cock){box(L.wiper,wipers?'#c9851a':'#141a2ae6');text(T('مسّاحات','Wipers'),L.wiper[0]+37,L.wiper[1]+23,12)}
 box(L.haz,hazard?'#b3261e':'#141a2ae6');text('⚠️',L.haz[0]+37,L.haz[1]+25,17);
 phoneButton(L.phone);
 const bar=car.tb*(.6+turboSize()*.6),dm=Math.min(1,car.dmg+bodyDmg());rr(g,cock?cx-104:W-284,cock?H*.615+14:190,208,20,7,'#05070ecc');
 text(`${Math.round(car.temp)}°  ·  TURBO ${turboSize()?bar.toFixed(2):'—'}  ·  ${T('ضرر','DMG')} ${Math.round(dm*100)}%`,cock?cx:W-180,cock?H*.615+28:204,11,'#cfe9ff')}
function speedo(x,y,r){const max=Math.ceil(TOP[6]*stats().top*3.6/40)*40,v=car.v*3.6,a=t=>Math.PI*(.75+t*1.5);
 bezel(x,y,r);
 g.strokeStyle='#3ae0ff';g.lineWidth=4;g.beginPath();g.arc(x,y,r-5,a(0),a(clamp(v/max,0,1)));g.stroke();
 const lab=max>320?80:40;for(let i=0;i<=max;i+=20){const t=a(i/max),big=i%lab===0;g.strokeStyle='#cfd5e0';g.lineWidth=big?2:1;g.beginPath();g.moveTo(x+Math.cos(t)*(r-(big?18:14)),y+Math.sin(t)*(r-(big?18:14)));g.lineTo(x+Math.cos(t)*(r-9),y+Math.sin(t)*(r-9));g.stroke();if(big)text(i,x+Math.cos(t)*(r-28),y+Math.sin(t)*(r-28)+4,10,'#aab3c5')}
 g.strokeStyle='#ff5238';g.lineWidth=3;g.beginPath();g.moveTo(x,y);const t=a(clamp(v/max,0,1));g.lineTo(x+Math.cos(t)*(r-14),y+Math.sin(t)*(r-14));g.stroke();g.fillStyle='#ddd';g.beginPath();g.arc(x,y,5,0,7);g.fill();
 text(Math.round(v),x,y+r*.5,22);text('km/h',x,y+r*.72,10,'#8a93a8');text(car.gear<0?'R':car.gear||'N',x,y-r*.22,20,'#ffc24b')}
let marks=[],parts=[];
function puff(x,y,col,vx,vy,size,life=.8){if(parts.length<120)parts.push({x,y,col,vx,vy,size,life,max:life})}
function drawParts(){const dt=paused?0:1/60;parts=parts.filter(p=>(p.life-=dt)>0);for(const p of parts){p.x+=p.vx*dt;p.y+=p.vy*dt;g.fillStyle=`rgba(${p.col},${.45*p.life/p.max})`;g.beginPath();g.arc(p.x,p.y,p.size+(p.max-p.life)*16,0,7);g.fill()}}
function drawPickups(R,px,me,ry,lane_){if(mode==='race')return;
 for(const i of items){const x=me+(i.d-car.d)*24;if(x<-40||x>W+40)continue;const y=ry+lane_(i.lane)-R.h(px+x-me)-24+Math.sin(clock*5+i.d)*4;
  g.save();g.shadowColor=i.gas?'#ffc24b':i.n2o?'#4ac8ff':'#2ee68a';g.shadowBlur=18;g.fillStyle=i.gas?'#c9851a':i.n2o?'#2f86d8':'#1f9d5a';g.beginPath();g.arc(x,y,17,0,7);g.fill();g.restore();text(i.gas?'⛽':i.n2o?'N₂O':'$',x,y+6,i.n2o&&!i.gas?12:19)}}
function world(){
 const R=roadNow(),rain=mode==='open'&&rainNow(),L=layout(),ry=L.top-132,rh=122,m=mods(save.car),px=car.d*24;
 const me=W*.3,lane_=l=>rh*(l+1)/4-4,flash=!!car.high,C=CARS[save.car],k=CS,half=C.w*k/2;
 SK=skyAt(phaseNow(clock+(save.played||0)));
 scenery(g,W,L.top,ry,px,R);
 if(fxOn()&&BG&&car.v>16){const d=Math.min(12,(car.v-16)*.3);g.globalAlpha=.3;g.drawImage(BG,-d,0,W,ry+20);g.drawImage(BG,d,0,W,ry+20);g.globalAlpha=1}
 lightning(rain,ry);godRays();fog(ry-62,70,rain,9);
 road(g,W,ry,rh,px,R,me);
 if(rain&&BG){g.save();g.beginPath();g.rect(0,ry+2,W,rh);g.clip();g.fillStyle='rgba(30,45,75,.35)';g.fillRect(0,ry,W,rh);ripple(BG,ry+2,ry+2,ry+rh,.6);g.restore();
  g.fillStyle='rgba(215,232,255,.13)';layer(px,170,W,(x,i)=>{g.beginPath();g.ellipse(x+hash(i)*90,ry+14+hash(i+4)*(rh-26),34+hash(i+2)*60,2.5+hash(i+8)*3,0,0,7);g.fill()})}
 drawBumps(g,W,ry,rh,px,R,me);
 const my=ry+lane_(car.ly);
 // أثر الدواليب عند التشفيط
 const rx=me-half+C.x[0]*k;
 if((car.ws>0)&&!paused){marks.push({d:car.d,y:lane_(car.ly),x:rx-me});if(marks.length>260)marks.shift()}
 for(const t of marks){const x=me+t.x+(t.d-car.d)*24;if(x>-20){g.fillStyle='#000a';g.fillRect(x,ry+t.y-R.h(px+x-me)-3,9,4)}}
 const all=[...traffic,...foes].map(t=>({...t,x:me+(t.d-car.d)*24,l:t.lane}));all.push({me:1,x:me,l:car.ly});all.sort((a,b)=>a.l-b.l);
 // عتمة حسب الوقت، ثم أعمدة الإنارة وأضواء السيارات
 g.fillStyle=`rgba(3,6,24,${SK.dark*.8})`;g.fillRect(0,0,W,L.top);lamps(g,W,ry,px,R);const lum=.3+.7*clamp(SK.dark/.4,0,1);
 for(const t of all){if(t.x<-600||t.x>W+200)continue;const base=ry+lane_(t.l),front=t.me?half:CARS[t.j].w*k/2;
  g.save();g.globalAlpha=lum;if(!t.me||car.on||flash)beam(g,t.x+front-6,base-(t.me?0:R.h(px+t.x-me)),t.me&&flash?680:t.me?330:200,t.me&&flash,ry-14);g.restore()}
 if(car.on&&pedal.brake>0){g.save();g.globalCompositeOperation='lighter';const bx=me-half,by=ry+lane_(car.ly),q=g.createRadialGradient(bx,by-8,2,bx,by-8,90);q.addColorStop(0,'rgba(255,30,30,.5)');q.addColorStop(1,'rgba(255,30,30,0)');g.fillStyle=q;g.fillRect(bx-90,by-98,180,180);g.restore()}
 drawPickups(R,px,me,ry,lane_);
 if(mode==='open'&&taxiTarget()!==null){const x=me+(taxiTarget()-car.d)*24;if(x>-80&&x<W+80)passenger(x,ry-R.h(px+x-me)+2,62)}
 if(mode==='race'&&race.ghost&&count<=0){const G=race.ghost,n=time*5,a=G.pts[Math.min(G.pts.length-1,n|0)]||0,b=G.pts[Math.min(G.pts.length-1,(n|0)+1)]||a,d=a+(b-a)*(n%1),x=me+(d-car.d)*24;
  if(x>-300&&x<W+300&&CARS[G.car]){g.save();g.globalAlpha=.38;drawCar(g,x,ry+lane_(3),k,G.car,{spin:d*3,noBeam:true});g.restore();text(`👻 ${G.t.toFixed(2)}s`,x,ry+lane_(3)-CARS[G.car].h*k-8,13,'#cfe9ff')}}
 for(const t of all){if(t.x<-400||t.x>W+400)continue;const base=ry+lane_(t.l);
  if(rain){const j=t.me?save.car:t.j,y=base-(t.me?0:R.h(px+t.x-me))+2;g.save();g.globalAlpha=.36;g.translate(0,2*y);g.scale(1,-1);drawCar(g,t.x,y,k,j,{spin:t.me?car.spin:t.d*3,noBeam:true,hue:t.me?m.hue:0,rim:t.me?m.rim:undefined});g.restore()}
  if(t.me){const idle=car.on?Math.sin(clock*55)*(car.v<1?.35+car.rpm/9000:.2):0,twist=car.on&&!car.gear?pedal.gas*3:0;
   if(!(car.hit>0&&Math.floor(car.hit*10)%2))drawCar(g,me,base,k,save.car,{spin:car.spin,rear:car.rear,wR:car.R.wy||0,wF:car.F.wy||0,dyR:car.R.y+idle+twist+sag(),dyF:car.F.y+idle-twist+sag(),lights:car.on||flash,noBeam:true,brake:pedal.brake>0,hue:m.hue,rim:m.rim,blur:car.v>22});
   const ex=me-half+2,ey=base-14+car.R.y;
   if(car.on&&Math.random()<.25+pedal.gas*.4)puff(ex,ey,car.dmg+bodyDmg()>.6?'40,40,45':'190,195,205',-40-car.v*20*(car.gear<0?-1:1),-10,3,.6);
   if(car.flame>0||car.boost>0){const c=car.boost>0?'#4ac8ff':'#ff8a2a';g.fillStyle=c;g.beginPath();g.moveTo(ex,ey-5);g.lineTo(ex-30-Math.random()*26,ey);g.lineTo(ex,ey+5);g.fill();g.fillStyle='#fff';g.beginPath();g.moveTo(ex,ey-2);g.lineTo(ex-14,ey);g.lineTo(ex,ey+2);g.fill()}
   const dirt=R===ROADS[0]?null:R===ROADS[1]?'96,66,42':R===ROADS[3]?'214,172,100':'160,140,110';
   if(car.ws>0)for(let i=0;i<3;i++)puff(rx-8,base-6,dirt||'225,228,235',(car.gear<0?1:-1)*(60+Math.random()*120+car.v*8),-20-Math.random()*50,6,1.1);
   else if(dirt&&car.v>5&&Math.random()<car.v/40)puff(rx-12,base-4,dirt,(car.gear<0?1:-1)*(50+car.v*14),-20-Math.random()*40,4,.7);
   if(car.temp>112||car.dmg+bodyDmg()>.6)puff(me+half-25,base-C.h*k*.65,car.broken?'50,50,55':'220,224,232',-20-car.v*10*(car.gear<0?-1:1),-50,5,1.3)}
  else drawCar(g,t.x,base-R.h(px+t.x-me),k,t.j,{spin:t.d*3,lights:true,noBeam:true,blur:t.v>18})}
 drawParts();
 fog(ry+30,rh,rain,26,.3);particles(rain,ry-30,R);
 cinema(g,W,L.top,paused?0:car.v,car.boost);
 if(mode==='race'){const fx=me+(race.len-car.d)*24;if(fx<W+40)for(let i=0;i<12;i++){g.fillStyle=i%2?'#fff':'#111';g.fillRect(fx+(i%2)*10,ry+i*rh/12,10,rh/12)}}
 if(mode==='story'){const fx=me+(mission.next-car.d)*24;if(fx<W+80){g.fillStyle='#ddd';g.fillRect(fx,ry-90,6,95);rr(g,fx+6,ry-90,70,36,4,'#ffc21a');text(T('محطة','STOP'),fx+41,ry-66,16,'#111')}}
 if(rain){g.fillStyle='#0a102044';g.fillRect(0,0,W,L.top)}
}
const picker=()=>mode==='open'&&!car.on&&car.v<1;
function pickerBtns(){const x=W/2-222;return[...[[T('خفيف','Low'),0],[T('عادي','Normal'),1],[T('كثيف','Dense'),2],[T('بلا سيارات','None'),3]].map(([t,i])=>[[x+i*112,52,108,32],t,save.traffic===i,'traffic',i]),
 ...[[T('طقس متغير','Auto'),0],[T('صحو','Dry'),1],[T('مطر','Rain'),2]].map(([t,i])=>[[x+56+i*112,90,108,32],t,save.weather===i,'weather',i])]}
function hud(){const L=layout();{const q=g.createLinearGradient(0,0,0,48);q.addColorStop(0,'#05070ee6');q.addColorStop(1,'#05070e66');g.fillStyle=q;g.fillRect(0,0,W,48)}
 let info='';if(mode==='race')info=`${T('باقي','Left')} ${Math.max(0,race.len-car.d)|0} m · ${time.toFixed(1)}s`;else if(mode==='open')info=`${Math.max(0,car.d)/1000<10?(car.d/1000).toFixed(2):car.d/1000|0} km`;
 else{const m=mission;info=`${T('مهمة','Mission')} ${m.i+1} · ${T('محطة','Stop')} ${m.k+1}/${m.stops} · ${Math.max(0,m.next-car.d)|0} m`;if(m.type==='timed')info+=` · ⏱ ${m.left|0}`;if(m.type==='fragile')info+=` · 📦 ${3-m.crashes}`;if(m.type==='follow')info+=` · 🚘 ${Math.max(0,foes[0].d-car.d)|0} m`}
 g.direction=mode==='open'?'ltr':g.direction;text(info,W/2,30,17);box(L.pause);text('❚❚',L.pause[0]+23,33,15);
 box(L.ign,'#141a2ad9',car.on?'#3ad0b8':'#e8483f');text(car.broken?T('إصلاح','REPAIR'):car.on?T('إطفاء','STOP'):T('تشغيل','START'),66,95,17,car.on?'#3ad0b8':'#ff6a5f');
 if(!L.d3)speedo(W-82,128,70);
 {const h=1-SM(save.car).wear;box([14,128,104,40]);text(T('السسبنشن ','Susp. ')+Math.round(h*100)+'%',66,145,12);g.fillStyle='#38425a';g.fillRect(24,153,84,7);g.fillStyle=h>.6?'#2ee68a':h>.3?'#ffc24b':'#ff5238';g.fillRect(24,153,84*h,7)}
 {const f=fuel(),x=W-152;g.save();if(L.d3&&view()==='chase')g.translate(0,12);else if(L.d3)g.translate(0,-132);box([x,206,140,54]);text(`⛽ ${Math.round(f*100)}% · ${(f*20).toFixed(1)} km`,x+70,223,12,f<.15?'#ff6a5a':'#fff');
  for(const [n,v,y] of [[T('إطارات','Tyres'),(car.tt-30)/110,232],[T('مكابح','Brakes'),(car.bt-30)/500,246]]){text(n,x+114,y+8,10,'#aab3c5');g.fillStyle='#38425a';g.fillRect(x+10,y+1,80,7);g.fillStyle=v>.75?'#ff5238':v>.45?'#ffc24b':'#3ae0ff';g.fillRect(x+10,y+1,80*clamp(v,0,1),7)}g.restore()}
 if(canRefuel()){box(L.fuel,'#8a5a12','#ffc24b');text(T('⛽ تعبئة','⛽ REFUEL'),66,L.fuel[1]+26,14)}
 box(L.retry);text('↻',L.retry[0]+23,33,22);
 if(!L.d3){rr(g,W-108,L.top-30,100,24,8,'#0b0e17cc');text(`${T('المسرب','Lane')} ${car.lane+1}/4`,W-58,L.top-13,13,'#cfe9ff')}
 box(L.view);text('🎥',L.view[0]+24,33,17);if(L.d3){box(L.tiltB,save.tilt!==false?'#1f7a5a':'#141a2ad9');text('📱↔',L.tiltB[0]+30,32,14);box(L.ctlB,useWheel()?'#1f7a5a':'#141a2ad9');text(useWheel()?'🛞':'◀▶',L.ctlB[0]+30,32,useWheel()?18:14)}
 if(picker())for(const [r,t,on] of pickerBtns()){box(r,on?'#c9851a':'#141a2ae6',on?'#ffe09a':'#38425a');text(t,r[0]+r[2]/2,r[1]+22,13)}
 box(L.horn);text(T('📯 المنبّه','📯 HORN'),L.horn[0]+L.horn[2]/2,L.horn[1]+L.horn[3]/2+6,L.d3?13:16);box(L.flash,car.high?'#2f86d8':'#141a2ad9',car.high?'#bfe6ff':'#38425a');text(T('🔦 ضوء عالٍ','🔦 FLASH'),L.flash[0]+L.flash[2]/2,L.flash[1]+L.flash[3]/2+5,L.d3?12:13);
 if(mode==='race'){g.fillStyle='#fff5';g.fillRect(W*.25,58,W*.5,4);for(const [d,c] of [...foes.map(f=>[f.d,'#4aa8ff']),[car.d,'#ff4d4d']]){g.fillStyle=c;g.beginPath();g.arc(W*.25+W*.5*clamp(d/race.len,0,1),60,7,0,7);g.fill()}
  if(count>-.8)text(count>0?Math.ceil(count):T('انطلق!','GO!'),W/2,130,54,count>0?'#ffc24b':'#2ee68a')}
 taxiHud();
 if(msgT>0){g.save();if(L.d3&&view()==='cockpit')g.translate(0,0);g.font='bold 18px system-ui';const w=g.measureText(msg).width+30;rr(g,W/2-w/2,145,w,34,10,'#0b0e17d9','#ffc24b');text(msg,W/2,168,18,'#ffe37a');g.restore()}}
function cityNight(){
 SK=skyAt(.66);const ry=H*.6;scenery(g,W,H,ry,clock*14,ROADS[0]);
 g.fillStyle=`rgba(3,6,24,.25)`;g.fillRect(0,0,W,ry);
 const fl=g.createLinearGradient(0,ry,0,H);fl.addColorStop(0,'#2b3146');fl.addColorStop(.3,'#1b2030');fl.addColorStop(1,'#0a0d16');g.fillStyle=fl;g.fillRect(0,ry,W,H-ry);
 g.fillStyle='#8d96a8';g.fillRect(0,ry,W,3);g.fillStyle='#e6eaf166';for(let x=30;x<W;x+=120)g.fillRect(x,H*.73,54,3);
 for(const x of [.47,.9]){const c=g.createRadialGradient(W*x,H*.8,5,W*x,H*.8,200);c.addColorStop(0,'rgba(255,220,150,.13)');c.addColorStop(1,'rgba(255,220,150,0)');g.fillStyle=c;g.fillRect(W*x-200,ry,400,H-ry)}
}
function menuScene(){
 cityNight();const m=mods(save.car),C=CARS[save.car],fit=(i,w,h)=>Math.min(w/CARS[i].w,h/CARS[i].h);
 const park=(i,x,y,w,h,glow,o)=>{const q=g.createRadialGradient(x,y,4,x,y,w*.6);q.addColorStop(0,glow);q.addColorStop(1,'#0000');g.save();g.translate(x,y);g.scale(1,.18);g.translate(-x,-y);g.fillStyle=q;g.fillRect(x-w*.6,y-w*.6,w*1.2,w*1.2);g.restore();drawCar(g,x,y,fit(i,w,h),i,o)};
 if(mode==='garage'){const t=SM(save.car);bounce=Math.max(0,bounce-.016);const amp=bounce*(6-t.soft)*2,dy=Math.sin(bounce*16)*amp,wm=-Math.abs(Math.sin(bounce*16))*bounce*9,k=Math.min(W*.4/C.w,H*.4/C.h),f=k/CS;
  park(save.car,W*.25,H*.74,W*.4,H*.4,'#3ae0ff66',{hue:m.hue,rim:m.rim,dyR:(sag()+dy)*f,dyF:(sag()+dy*.8)*f,wR:wm*f,wF:wm*.7*f});return}
 const pick=n=>(save.car+n*9+5)%CARS.length;
 [[.45,'#ff4fa855'],[.66,'#3ae0ff55'],[.87,'#ffc24b55']].forEach(([x,c],n)=>park(pick(n),W*x,H*.64,W*.17,H*.15,c,{}));
 park(save.car,W*.68,H*.9,W*.38,H*.26,'#2ee68a66',{lights:true,hue:m.hue,rim:m.rim,dyR:Math.sin(clock*22)*.7,dyF:Math.sin(clock*22)*.7});
}
let last=0,saveT=0;
function loop(now){watchSpeed(now-last);const dt=Math.min(.05,(now-last)/1000||0);last=now;clock+=dt;
 if(state==='play'&&!paused){msgT-=dt;save.played=(save.played||0)+dt;save.km=(save.km||0)+car.v*dt;if((saveT+=dt)>15){saveT=0;store()}mode==='race'?raceTick(dt):driveTick(dt)}
 g.direction=save.lang==='ar'?'rtl':'ltr';g.clearRect(0,0,W,H);
 if(state==='play'){g.save();if(shake>0&&!paused){shake-=dt;if(save.shk!==false)g.translate((Math.random()-.5)*shake*14,(Math.random()-.5)*shake*14)}is3D()?world3D():world();dashboard();hud();g.restore();
  pops=pops.filter(p=>(p.life-=dt)>0);pops.forEach((p,i)=>{g.globalAlpha=Math.min(1,p.life);text(p.t,W*.3,H*.3-(1.4-p.life)*40-i*24,22,p.col);g.globalAlpha=1})}else menuScene();
 sound(dt);radioTick();requestAnimationFrame(loop)}
resize();home();requestAnimationFrame(loop);
// داخل تطبيق أندرويد الملفات مضمّنة، فلا حاجة لعامل الخدمة
const inApp=location.hostname==='appassets.androidplatform.net';
window.appBack=()=>{if(state==='play'&&phoneOn){closePhone();return true}if(state==='play'){if(!paused)pauseMenu();else home();return true}if(mode!==null||!menuEl.classList.contains('home')){home();return true}return false};
window.appPause=()=>{if(state==='play'&&!paused)pauseMenu();store();if(ac)ac.suspend()};
if(!inApp&&'serviceWorker' in navigator)navigator.serviceWorker.register('sw.js').catch(()=>{});
