const $=id=>document.getElementById(id),cv=$('c'),g=cv.getContext('2d'),menuEl=$('menu'),stage=$('stage');
// sound: أسطوانات، شكل الموجة، فلتر، تيربو
const CARS=[
 {ar:'نسمة',en:'Nasma',price:0,color:0x1f7ae0,power:1,type:'sedan',top:1,s:{cyl:4,wave:'sawtooth',cut:550,sub:.5,turbo:0}},
 {ar:'دبور',en:'Dabbour',price:600,color:0xf2c316,power:1.12,type:'hatch',top:1.03,s:{cyl:3,wave:'square',cut:750,sub:.5,turbo:0}},
 {ar:'جبل',en:'Jabal',price:1500,color:0xe8e4da,power:1.25,type:'pickup',top:1.02,s:{cyl:4,wave:'square',cut:260,sub:.25,turbo:.6}},
 {ar:'صقر',en:'Saqr',price:3500,color:0xd62f2f,power:1.45,type:'coupe',top:1.18,s:{cyl:6,wave:'sawtooth',cut:1100,sub:.5,turbo:1}},
 {ar:'برق',en:'Barq',price:8000,color:0x12b886,power:1.8,type:'super',top:1.35,s:{cyl:8,wave:'sawtooth',cut:1500,sub:.25,turbo:.3}}]
.concat([['فرس','Faras','classic',200,0x8a6a3a,.95,.96,4,'square',420,.5,0],['زر','Zirr','mini',400,0xe0529c,.98,.95,3,'sawtooth',800,.5,0],
 ['الحمّال','Hammal','van',900,0xd8d8d0,1.08,.92,4,'square',320,.25,.5],['غزال','Ghazal','cross',2200,0x9b2f55,1.28,1.08,4,'sawtooth',650,.5,.5],
 ['ذيب','Theeb','offroad',2800,0x4f6b3c,1.34,1,6,'square',300,.25,0],['سهم','Sahm','roadster',4200,0xf26a1b,1.4,1.2,4,'sawtooth',1300,.5,.8],
 ['نمر','Nimer','suv',5000,0x22242c,1.48,1.1,8,'square',380,.25,0],['وقار','Waqar','luxury',6000,0x1a2b4a,1.55,1.22,6,'sawtooth',500,.5,.6],
 ['رعد','Raad','muscle',7000,0x7b3fe4,1.68,1.24,8,'sawtooth',700,.25,0],['ديوان','Diwan','limo',9000,0x101114,1.5,1.15,12,'sawtooth',420,.5,0]]
 .map(([ar,en,type,price,color,power,top,cyl,wave,cut,sub,turbo])=>({ar,en,type,price,color,power,top,s:{cyl,wave,cut,sub,turbo}}))).sort((a,b)=>0);
const COLORS=[0xd62f2f,0x1f7ae0,0xf2c316,0x12b886,0x7b3fe4,0xe8e4da,0x22242c,0xe0529c],RIMS=[0xd5d9e0,0xd9a93a,0x565b66,0xd63a3a];
let save={lang:'ar',money:300,car:0,owned:[0],mods:{},mission:0,stage:0,auto:false,sound:true,traffic:1,weather:0,road:0};
try{Object.assign(save,JSON.parse(localStorage.getItem('clutch2')||'{}'))}catch(e){}
const store=()=>{try{localStorage.setItem('clutch2',JSON.stringify(save))}catch(e){}};
const T=(a,e)=>save.lang==='ar'?a:e;
const mods=i=>save.mods[i]||(save.mods[i]={engine:0,tyres:0,turbo:0,color:CARS[i].color,rim:RIMS[0],spoiler:false});
const stats=()=>{const c=CARS[save.car],m=mods(save.car);return{power:c.power*(1+m.engine*.07+m.turbo*.05),top:c.top*(1+m.turbo*.03),grip:8.5+m.tyres*1.3+c.power*1.5}};
const TOP=[0,15,26,37,49,60,70],PULL=[0,7.2,5.6,4.4,3.5,2.8,2.3];
const clamp=(v,a,b)=>v<a?a:v>b?b:v;

let W=1200,H=540,K=1,rot=false,state='menu',mode=null,mission=null,race=null,car,traffic=[],foes=[],msg='',msgT=0,paused=false,time=0,count=0,clock=0;
const say=(m,t=2)=>{msg=m;msgT=t};
const pedal={clutch:0,gas:0,brake:0};let held={};
const newCar=on=>({v:0,d:0,rpm:on?900:0,gear:0,on,c:0,lane:3,ly:3,temp:30,dmg:0,n2o:1,boost:0,hit:0,spin:0,knob:{col:1,row:0},tb:0,ws:0,burn:false,broken:false,flame:0,knock:0,lastGas:0,rear:0,R:{y:0,v:0},F:{y:0,v:0},lastG:0});

// ---------- الفيزياء ----------
const roadNow=()=>ROADS[mode==='open'?save.road:mode==='story'&&mission&&!['race','timed'].includes(mission.type)?mission.i%5:0];
const turboSize=()=>CARS[save.car].s.turbo+mods(save.car).turbo*.2;
function breakEngine(why){shake=.8;buzz([200,80,300]);car.broken=true;car.on=false;car.dmg=1;thud();grind();say(why+T(' — اضغط «إصلاح»',' — press REPAIR'),5)}
function knock(k){car.dmg+=k;shake=.4;buzz(120);car.knock=.4;burst(.12,220,1.3);if(car.dmg>=1)breakEngine(T('تعطّل المحرك!','Engine blown!'));}
function suspension(dt,acc){const R=roadNow(),px=car.d*24;
 for(const [w,dx,load] of [[car.R,-52,acc*.9],[car.F,52,-acc*.9]]){const gy=-R.h(px+dx);
  const a=(gy-w.y)*170-w.v*13+load*55;w.v+=a*dt;w.y+=w.v*dt;
  const t=w.y-gy;if(Math.abs(t)>11){w.y=gy+Math.sign(t)*11;if(Math.abs(w.v)>130&&car.v>18&&car.knock<=0){car.knock=.5;car.dmg=Math.min(.99,car.dmg+.03);burst(.15,120,.9)}w.v*=-.25}w.g=gy}}
let shake=0,pops=[],near=new Set();
const buzz=ms=>{try{navigator.vibrate&&navigator.vibrate(ms)}catch(e){}};
const pop=(t,col='#ffe37a')=>pops.push({t,col,life:1.4});
function physics(dt){
 const v0=car.v;drivetrain(dt);const acc=clamp((car.v-v0)/dt,-12,12);
 suspension(Math.min(dt,.033),acc+(car.burn?6:0));
 const sz=turboSize(),want=sz&&car.on?pedal.gas*clamp((car.rpm-2200)/2600,0,1):0;
 if(car.tb>.55&&want<.1&&pedal.gas<.1){burst(.28,2600,.35);car.tb=0}
 car.tb+=(want-car.tb)*Math.min(1,dt*(want>car.tb?1.8:5));
 if(car.lastGas>.7&&pedal.gas<.1&&car.rpm>5200){car.flame=.25;burst(.1,500,.9)}car.lastGas=pedal.gas;
 if(car.on&&car.rpm>7200&&pedal.gas>.8){car.rpm=6850+Math.random()*250;if(Math.random()<dt*9){car.flame=.12;burst(.07,400,.8)}}
 car.ws-=dt;car.flame-=dt;car.knock-=dt;
 const spinning=car.burn||car.ws>0;car.rear+=dt*(spinning?40:car.v*(car.gear<0?-1:1)*3);
}
function drivetrain(dt){
 const s=stats(),R=roadNow();s.grip*=R.grip;s.power*=1+.16*car.tb*Math.min(1,turboSize());
 let gas=pedal.gas,cl=pedal.clutch;const gr=car.gear,gg=Math.abs(gr);
 car.n2o=Math.min(1,car.n2o+dt*.025);
 car.burn=car.on&&car.gear>0&&pedal.brake>.5&&gas>.55&&car.v<2.5&&cl<.3;
 if(car.burn){car.v=0;car.c=0;car.rpm+=(4200+gas*3000-car.rpm)*Math.min(1,dt*5);car.temp+=dt*5;car.ws=.15;return}
let nitro=1;if(car.boost>0){car.boost-=dt;nitro=1.7}
 if(save.auto){car.c=0;
  if(car.on){if(gr===0&&gas>.05)setGear(1);else if(gr>0&&gr<6&&car.v>TOP[gr]*s.top*.88)setGear(gr+1);else if(gr>1&&car.v<TOP[gr-1]*s.top*.6)setGear(gr-1);
   const n=Math.abs(car.gear),t=900+Math.max(gas*1500,n?car.v/(TOP[n]*s.top)*7200:gas*6000);car.rpm+=(t-car.rpm)*Math.min(1,dt*8);
   if(n)car.v+=gas*PULL[n]*s.power*nitro*Math.max(0,1-Math.pow(car.v/(TOP[n]*s.top*(nitro>1?1.15:1)),5))*dt}
 }else{
  car.c=cl>car.c?cl:Math.max(cl,car.c-dt*1.8);
  if(car.on){const e=gr?clamp((.85-car.c)/.65,0,1):0;
   car.rpm+=(900+gas*6500-car.rpm)*Math.min(1,dt*4*(1-e));
   if(e>0){const top=TOP[gg]*s.top,diff=car.rpm-car.v/top*7200;car.rpm+=(-diff*e*3+gas*1600*e)*dt;
    let a=Math.max(.35,1-Math.pow((car.rpm-4800)/5200,2))*(car.rpm<7300?gas:0)*PULL[gg]*s.power*nitro*e;
    if(diff<-300)a=Math.max(-7,diff/700)*e;
    if(a>s.grip){a=s.grip*.72;car.ws=.3;say(T('الإطارات تنزلق!','WHEELSPIN!'),.3)}
    car.v+=a*dt;if(e>.8&&gas>.75&&gg>=3&&car.rpm<1900&&car.knock<=0){knock(.035);say(T('المحرك يطرق! انتقل إلى غيار أدنى','Engine knocking! Downshift'),1)}if(car.rpm<480){car.on=false;say(T('انطفأ المحرك! اضغط «تشغيل»','Stalled! Press start'))}}}
 }
 if(!car.on)car.rpm=Math.max(0,car.rpm-dt*5000);else car.rpm=Math.min(car.rpm,7500);
 car.v=Math.max(0,car.v-dt*(pedal.brake*(rainNow()?8:12)*R.grip+.12+R.drag*(car.v>1?1:0)+car.v*car.v*(.0003+R.drag*.0006)));
 // الحرارة والضرر
 car.temp+=dt*(car.on?(car.rpm>7050?9:(car.temp<85?4:-5)):-3);car.temp=clamp(car.temp,30,140);if(car.temp<100&&!car.broken)car.dmg=Math.max(0,car.dmg-dt*.02);
 if(car.temp>118){car.dmg+=dt*.07;say(T('حرارة المحرك ترتفع! خفّف السرعة','Engine overheating! Ease off'),.3);if(car.dmg>=1&&!car.broken)breakEngine(T('احترق المحرك!','Engine cooked!'))}
 const dir=gr<0?-1:1;car.d+=car.v*dir*dt;car.spin+=car.v*dir*dt*3;car.ly+=(car.lane-car.ly)*Math.min(1,dt*7);
}
function setGear(n){car.gear=n;car.knob=n===0?{col:1,row:0}:n<0?{col:3,row:1}:{col:(n-1)>>1,row:n&1?-1:1}}
const gearAt=(col,row)=>row===0?0:col===3?(row>0?-1:0):col*2+(row<0?1:2);
function trySelect(n){
 if(n===car.gear)return true;
 if(n!==0){if(!save.auto&&car.c<.6&&pedal.clutch<.6){say(T('صرير في التروس! اضغط القابض','Grinding! Press the clutch'),1.2);grind();return false}
  if((n<0&&car.v>2)||(car.gear<0&&car.v>2)){say(T('أوقف السيارة أولًا','Stop first'));return false}}
 const good=!save.auto&&n>1&&n===car.lastG+1&&car.rpm>5200&&car.rpm<6900;if(n)car.lastG=n;
 car.gear=n;click();buzz(25);if(good){car.n2o=Math.min(1,car.n2o+.15);pop(T('نقلة ممتازة!','Perfect shift!'),'#2ee68a')}
 if(n&&!save.auto&&car.on){const w=car.v/(TOP[Math.abs(n)]*stats().top)*7200;if(w>10200)breakEngine(T('خفّضت الغيار بسرعة عالية فتعطّل المحرك!','Money shift! Engine blown'));else if(w>7600){knock(.3);if(!car.broken)say(T('طرق المحرك! السرعة عالية على هذا الغيار','Knock! Too fast for this gear'),2.5)}}
 return true;
}
const lane=d=>{if(state==='play'&&!paused)car.lane=clamp(car.lane+d,0,3)};
function ignition(){if(car.on){car.on=false;return}
 if(car.broken){const cost=Math.min(150,save.money);save.money-=cost;store();car.broken=false;car.dmg=0;car.temp=40;car.v=0;setGear(0);say(T('تم إصلاح المحرك','Engine repaired')+` -${cost}$`);return}
 if(!save.auto&&car.gear&&pedal.clutch<.6){say(T('اضغط القابض أو انقل إلى N','Clutch in or select N'));return}car.on=true;car.rpm=900;crank()}

// ---------- أنماط اللعب ----------
const rainNow=()=>save.weather===2||(save.weather===0&&Math.floor(clock/70)%3===2);
function begin(m){pops=[];near=new Set();shake=0;marks=[];parts=[];mode=m;state='play';paused=false;clock=0;time=0;held={};traffic=[];foes=[];mission=null;race=null;car=newCar(m==='race');show(null)}
function startRace(len,n,done){
 begin('race');count=3.5;race={len,done};car.lane=car.ly=3;
 const s=stats();car.on=true;foes=Array.from({length:n},(_,i)=>{const j=clamp(save.car+i,0,CARS.length-1);return{d:0,v:0,lane:2-i,j,top:41*s.top*(.9+i*.07+Math.random()*.05),acc:3.9*Math.sqrt(s.power)*(.9+i*.08),color:COLORS[(i*3+4)%8]}});
 say(save.auto?T('اضغط الوقود عند الضوء الأخضر','Gas on green'):T('اضغط القابض، ضع الغيار 1، ثم ارفع القابض عند الأخضر','Clutch, 1st, gas, release on green'),4);
}
function startOpen(){begin('open');say(T('اضغط «تشغيل»، ثم اضغط القابض وضع الغيار 1','Press START, then clutch and 1st'),5)}
function startMission(i){
 begin('story');const type=STORY[i][0],len=8000+i*90,stops=4,st=save.mission===i?Math.min(save.stage,stops-1):0;
 mission={i,type,len,stops,k:st,crashes:0,left:0,next:len*(st+1)/stops};car.d=len*st/stops;mission.left=(mission.next-car.d)/17+40;
 if(type==='follow')foes=[{d:car.d+30,v:0,lane:2,j:3,color:0x22242c,top:27}];
 say(T(STORY[i][1],STORY[i][3])+T(' — اضغط «تشغيل»',' — press START'),5);
}
const finish=()=>{state='menu';held={};pedal.gas=pedal.clutch=pedal.brake=0};
function raceTick(dt){
 if(count>0){count-=dt;physics(dt);if(save.auto){car.v=0;car.d=0}if(car.d>1.5){car.d=0;car.v=0;count=3.5;say(T('انطلاق غلط!','False start!'))}return}
 time+=dt;physics(dt);
 for(const f of foes)if(time>.3){f.v+=f.acc*(1-f.v/f.top)*dt;f.d+=f.v*dt}
 if(car.d>=race.len||foes.some(f=>f.d>=race.len)){const win=car.d>=race.len,done=race.done;finish();done(win,time)}
}
function driveTick(dt){
 physics(dt);
 const dens=(mode==='open'?[1,2,4][save.traffic]:(mission.type==='fragile'?2:1))*(roadNow()===ROADS[0]?1:.35);
 traffic=traffic.filter(t=>t.d>car.d-90&&t.d<car.d+260);
 if(traffic.length<dens*2&&car.v>3&&Math.random()<dt*dens*.7){const l=Math.random()*4|0,d=car.d+130+Math.random()*100;
  if(!traffic.some(t=>t.lane===l&&Math.abs(t.d-d)<30))traffic.push({d,lane:l,v:9+l*2+Math.random()*4,j:Math.random()*CARS.length|0,color:COLORS[Math.random()*8|0]})}
 car.hit=Math.max(0,car.hit-dt);
 for(const t of traffic)if(!near.has(t)&&!car.hit&&car.v>22&&Math.abs(t.lane-Math.round(car.ly))===1&&Math.abs(t.d-car.d)<4){near.add(t);save.money+=5;store();pop(T('تجاوز جريء +5$','Close pass +5$'))}
 for(const t of traffic){t.d+=t.v*dt;const gap=t.d-car.d;
  if(t.lane===Math.round(car.ly)&&Math.abs(gap)<6.5&&!car.hit){car.hit=2;shake=.7;buzz(250);car.v*=.35;car.dmg=Math.min(.9,car.dmg+.15);thud();say(T('صدمة!','CRASH!'),1.2);t.d=car.d+(gap>0?9:-9);
   if(mode==='story'&&mission.type==='fragile'&&++mission.crashes>=3)return fail(T('انكسرت الحمولة','Cargo broken'))}}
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
function show(build,full){menuEl.innerHTML='';menuEl.className=full?'full':'';menuEl.style.display=build?'flex':'none';if(build){held={};pedal.gas=pedal.clutch=pedal.brake=0;build()}}
const el=(tag,cls,txt,par=menuEl)=>{const e=document.createElement(tag);e.className=cls;e.textContent=txt;par.appendChild(e);return e};
const row=()=>el('div','row','');
const btn=(txt,fn,par,cls='',off)=>{const b=el('button','btn '+cls,txt,par);b.disabled=!!off;b.onclick=()=>{goFull();audio();fn()};return b};
const title=t=>el('div','title',t),money=()=>el('div','card',`💰 ${save.money}$`);
function home(){finish();mode=null;paused=false;show(()=>{title(T('سيد الدبرياج','CLUTCH SYRIA'));money();
 let r=row();btn(T('▶ ابدأ','▶ Start'),modes,r,'gold');btn(T('🚗 السيارة','🚗 Cars'),carsMenu,r);btn(T('🔧 تعديل','🔧 Tune'),tuneMenu,r);
 r=row();btn(save.lang==='ar'?'English':'العربية',()=>{save.lang=save.lang==='ar'?'en':'ar';store();home()},r);
 btn(save.auto?T('غيار: أوتوماتيك','Gearbox: Auto'):T('غيار: يدوي','Gearbox: Manual'),()=>{save.auto=!save.auto;store();home()},r);
 btn(save.hd===1?'1080p':'2K',()=>{save.hd=save.hd===1?2:1;store();resize();home()},r);
 btn(save.sound?'🔊':'🔇',()=>{save.sound=!save.sound;store();home()},r)})}
function modes(){show(()=>{title(T('اختار اللعب','Choose mode'));const r=row();
 btn(T('🏁 سباق','🏁 Race'),raceMenu,r,'gold');btn(T('🛣️ طريق مفتوح','🛣️ Free drive'),openMenu,r);btn(T('📖 القصة','📖 Story'),storyMenu,r);btn(T('رجوع','Back'),home,row())})}
function openMenu(){show(()=>{title(T('طريق مفتوح','Free drive'));let r=row();ROADS.forEach((k,i)=>btn(T(k.ar,k.en),()=>{save.road=i;store();openMenu()},r,save.road===i?'gold':''));r=row();
 [['ازدحام خفيف','Low traffic'],['عادية','Normal'],['كثيفة','Dense']].forEach((t,i)=>btn(T(...t),()=>{save.traffic=i;store();openMenu()},r,save.traffic===i?'gold':''));
 r=row();[['طقس متغير','Auto weather'],['صحو','Dry'],['مطر','Rain']].forEach((t,i)=>btn(T(...t),()=>{save.weather=i;store();openMenu()},r,save.weather===i?'gold':''));
 r=row();btn(T('▶ انطلق','▶ Go'),startOpen,r,'gold');btn(T('رجوع','Back'),modes,r)})}
function raceMenu(){show(()=>{title(T('السباق','Race'));money();const r=row();
 for(const [n,d,o,p] of [[T('400 متر','400 m'),400,1,120],[T('800 متر','800 m'),800,2,250],[T('1600 متر','1600 m'),1600,3,450]])
  btn(`${n} · ${p}$`,()=>startRace(d,o,(win,t)=>{const got=win?p:30;save.money+=got;store();result(`${win?T('ربحت! 🏆','You win! 🏆'):T('خسرت','You lost')} — ${t.toFixed(2)}s +${got}$`,raceMenu)}),r);
 btn(T('رجوع','Back'),modes,row())})}
function result(text,next,label){show(()=>{el('div','card',text);const r=row();btn(label||T('متابعة','Continue'),next,r,'gold');btn(T('الرئيسية','Home'),home,r)},true)}
function carsMenu(note){mode='garage';show(()=>{const c=CARS[save.car];title(T(c.ar,c.en));money();
 el('div','card',typeof note==='string'?note:`${T('القوة','Power')} ${Math.round(c.power*100)} · ${c.s.cyl} ${T('أسطوانات','cyl')}`);
 const r=row();r.className='row scroll';CARS.forEach((k,i)=>{const own=save.owned.includes(i);btn(T(k.ar,k.en)+(own?'':` ${k.price}$`),()=>{
   if(!own){if(save.money<k.price)return carsMenu(T('رصيدك غير كافٍ','Not enough money'));save.money-=k.price;save.owned.push(i)}
   save.car=i;store();rev();carsMenu()},r,i===save.car?'gold':'')});
 btn(T('رجوع','Back'),home,row())})}
function tuneMenu(){mode='garage';show(()=>{const m=mods(save.car);money();let r=row();
 for(const [k,a,e] of [['engine','المحرك','Engine'],['tyres','الإطارات','Tyres'],['turbo','تيربو','Turbo']]){const cost=200*(m[k]+1),max=m[k]>=5;
  btn(`${T(a,e)} ${m[k]}/5${max?'':' · '+cost+'$'}`,()=>{save.money-=cost;m[k]++;store();tuneMenu()},r,'',max||save.money<cost)}
 r=row();for(const c of COLORS){const b=el('button','sw','',r);b.style.background=hx(c);b.onclick=()=>{m.color=c;store()}}
 r=row();btn(T('لون العجلات','Rims'),()=>{m.rim=RIMS[(RIMS.indexOf(m.rim)+1)%4];store()},r);btn(T('سبويلر','Spoiler'),()=>{m.spoiler=!m.spoiler;store()},r);btn(T('رجوع','Back'),home,r,'gold')})}
function storyMenu(){finish();mode=null;show(()=>{const i=Math.min(save.mission,29);el('div','title',T('طريق الكراج','The Garage Road')).style.position='static';
 el('div','card',`${i+1}. ${T(STORY[i][1],STORY[i][3])} — ${T(STORY[i][2],STORY[i][4])}`);
 el('div','card',T(...{go:['رحلة بين المحطات (خفّف إلى أقل من 60 عند كل محطة)','Road trip (slow below 60 at stops)'],timed:['ضد الوقت','Timed'],fragile:['حمولة حساسة (ثلاث صدمات تُخسرك)','Fragile (3 crashes fail)'],follow:['ملاحقة','Follow'],race:['رحلة وبعدها سباق','Trip then race']}[STORY[i][0]]));
 const gd=el('div','grid','');gd.dir='ltr';STORY.forEach((_,k)=>btn(k<save.mission?'✓':k+1,()=>startMission(k),gd,k===i?'gold':'',k>save.mission));
 const r=row();btn(T('▶ العب المهمة','▶ Play mission'),()=>startMission(i),r,'gold');btn(T('رجوع','Back'),modes,r)},true)}
function pauseMenu(){paused=true;show(()=>{title(T('استراحة','Paused'));const r=row();btn(T('متابعة','Resume'),()=>{paused=false;show(null)},r,'gold');btn(T('خروج','Quit'),home,r)},true)}

// ---------- التخطيط واللمس ----------
function layout(){const b=H-12,top=H-222,cx=W/2;
 return{top,
  lUp:[12,top+8,92,100],lDn:[12,top+114,92,100],rUp:[W-104,top+8,92,100],rDn:[W-104,top+114,92,100],
  clutch:[116,top+12,128,188],brake:[W-552,top+12,112,188],shift:[W-430,top+6,200,208],gas:[W-222,top+12,106,188],
  ign:[14,56,104,66],horn:[14,H-278,100,44],flash:[124,H-278,100,44],nitro:[256,b-44,150,36],pause:[W-58,8,46,36]}}
const inside=(r,x,y)=>x>=r[0]&&x<=r[0]+r[2]&&y>=r[1]&&y<=r[1]+r[3];
function toGame(ev){const x=rot?ev.clientY:ev.clientX,y=rot?innerWidth-ev.clientX:ev.clientY;return[x/K,y/K]}
const gates=r=>({xs:[0,1,2,3].map(i=>r[0]+22+i*(r[2]-44)/3),ys:[r[1]+34,r[1]+r[3]/2,r[1]+r[3]-34]});
function pedalVal(r,y){return clamp((y-r[1])/(r[3]*.75),.15,1)}
function moveKnob(h,x,y){const {xs,ys}=gates(layout().shift),k=car.knob;
 if(k.row===0){let col=0;xs.forEach((v,i)=>{if(Math.abs(v-x)<Math.abs(xs[col]-x))col=i});k.col=col}
 const dy=y-ys[1],row=dy<-32?-1:dy>32?1:0;
 if(row!==k.row){const n=gearAt(k.col,row);if(row!==0&&k.col===3&&row<0)return;
  if(row===0){k.row=0;trySelect(0)}else if(k.row===0&&trySelect(n))k.row=row}}
cv.addEventListener('pointerdown',ev=>{ev.preventDefault();goFull();audio();if(state!=='play'||paused)return;
 const [x,y]=toGame(ev),L=layout();cv.setPointerCapture(ev.pointerId);const hit=n=>inside(L[n],x,y);
 for(const p of ['clutch','brake','gas'])if(hit(p)){held[ev.pointerId]=p;pedal[p]=pedalVal(L[p],y);return}
 if(hit('shift')){held[ev.pointerId]='shift';moveKnob(null,x,y);return}
 if(hit('lUp')||hit('rUp'))lane(-1);else if(hit('lDn')||hit('rDn'))lane(1);
 else if(hit('ign'))ignition();else if(hit('pause'))pauseMenu();
 else if(hit('horn')){held[ev.pointerId]='horn'}else if(hit('flash')){held[ev.pointerId]='flash'}
 else if(hit('nitro')&&car.n2o>=1&&car.on){car.n2o=0;car.boost=3}});
cv.addEventListener('pointermove',ev=>{const h=held[ev.pointerId];if(!h||state!=='play')return;const [x,y]=toGame(ev);
 if(h==='shift')moveKnob(h,x,y);else if(h in pedal)pedal[h]=pedalVal(layout()[h],y)});
const up=ev=>{const h=held[ev.pointerId];delete held[ev.pointerId];if(h in pedal)pedal[h]=0};
cv.addEventListener('pointerup',up);cv.addEventListener('pointercancel',up);
addEventListener('contextmenu',e=>e.preventDefault());
const keys={ArrowRight:'gas',ArrowLeft:'brake',' ':'clutch'};
addEventListener('keydown',e=>{if(!car)return;if(keys[e.key])pedal[keys[e.key]]=1;if(e.key==='ArrowUp')lane(-1);if(e.key==='ArrowDown')lane(1)});
addEventListener('keyup',e=>{if(keys[e.key])pedal[keys[e.key]]=0});
function resize(){const w=innerWidth,h=innerHeight;rot=h>w;const sw=rot?h:w,sh=rot?w:h;
 K=Math.min(sh/540,sw/1100);W=sw/K;H=sh/K;stage.style.width=sw+'px';stage.style.height=sh+'px';stage.style.transform=rot?`translateX(${w}px) rotate(90deg)`:'none';
 const d=Math.min(4,Math.max(devicePixelRatio||1,(save.hd===1?1920:2560)/sw));cv.width=sw*d;cv.height=sh*d;g.setTransform(d*K,0,0,d*K,0,0)}
addEventListener('resize',resize);
function goFull(){const d=document.documentElement;if(document.fullscreenElement||!d.requestFullscreen||!matchMedia('(pointer:coarse)').matches)return;
 d.requestFullscreen().then(()=>screen.orientation&&screen.orientation.lock&&screen.orientation.lock('landscape')).catch(()=>{})}

// ---------- الصوت ----------
let ac,out,o1,o2,lp,ev_,whistle,wg,hornG,noise,ng;
function audio(){try{if(ac){ac.resume();return}ac=new AudioContext();out=ac.createGain();out.connect(ac.destination);
 ev_=ac.createGain();ev_.gain.value=0;lp=ac.createBiquadFilter();lp.type='lowpass';lp.connect(ev_).connect(out);
 const mk=(t,dst)=>{const o=ac.createOscillator();o.type=t;o.connect(dst);o.start();return o};o1=mk('sawtooth',lp);o2=mk('square',lp);
 wg=ac.createGain();wg.gain.value=0;wg.connect(out);whistle=mk('sine',wg);
 hornG=ac.createGain();hornG.gain.value=0;hornG.connect(out);mk('square',hornG).frequency.value=392;mk('square',hornG).frequency.value=494;
 const buf=ac.createBuffer(1,ac.sampleRate,ac.sampleRate),a=buf.getChannelData(0);for(let i=0;i<a.length;i++)a[i]=Math.random()*2-1;
 noise=buf;ng=ac.createGain();ng.gain.value=0;const s=ac.createBufferSource();s.buffer=buf;s.loop=true;s.connect(ng).connect(out);s.start()}catch(e){}}
function burst(dur,freq,vol){if(!ac||!save.sound)return;const s=ac.createBufferSource(),f=ac.createBiquadFilter(),gn=ac.createGain();s.buffer=noise;f.type='bandpass';f.frequency.value=freq;gn.gain.setValueAtTime(vol,ac.currentTime);gn.gain.exponentialRampToValueAtTime(.001,ac.currentTime+dur);s.connect(f).connect(gn).connect(out);s.start();s.stop(ac.currentTime+dur)}
const grind=()=>burst(.35,1800,.5),click=()=>burst(.06,900,.6),thud=()=>burst(.5,160,1.2),crank=()=>burst(.6,300,.7);
let revT=0;const rev=()=>{revT=1.2};
function sound(dt){if(!ac)return;const c=CARS[save.car].s,playing=state==='play'&&!paused;revT=Math.max(0,revT-dt);
 const on=save.sound&&(playing&&car.on||mode==='garage'&&revT>0),rpm=playing?car.rpm:900+Math.sin(Math.min(1,(1.2-revT))*3.14)*5000,f=rpm/60*c.cyl/2;
 o1.type=c.wave;o1.frequency.value=f;o2.frequency.value=f*c.sub*1.01;lp.frequency.value=c.cut+(playing?pedal.gas:1)*c.cut;
 ev_.gain.value=on?.07+(playing?pedal.gas*.08:.06):0;
 whistle.frequency.value=900+rpm*.45;wg.gain.value=on&&playing?c.turbo*pedal.gas*clamp((rpm-3000)/4000,0,1)*.03:0;
 hornG.gain.value=save.sound&&playing&&Object.values(held).includes('horn')?.1:0;
 ng.gain.value=save.sound&&playing?(rainNow()?.05:0)+car.v*.0006:0;}

// ---------- الرسم ----------
const text=(t,x,y,size=14,col='#fff',al='center')=>{g.font=`bold ${size}px system-ui`;g.textAlign=al;g.fillStyle=col;g.fillText(t,x,y)};
const box=(r,fill='#141a2ad9',stroke='#38425a')=>rr(g,r[0],r[1],r[2],r[3],12,fill,stroke);
function dial(x,y,r,v,label,value){g.fillStyle='#0b0f1a';g.beginPath();g.arc(x,y,r,0,7);g.fill();g.strokeStyle='#38425a';g.lineWidth=2;g.stroke();
 const a=t=>Math.PI*(.75+t*1.5);g.lineWidth=r*.12;g.strokeStyle='#e8483f';g.beginPath();g.arc(x,y,r*.82,a(.82),a(1));g.stroke();
 g.lineWidth=2;g.strokeStyle='#8a93a8';for(let i=0;i<=7;i++){const t=a(i/7);g.beginPath();g.moveTo(x+Math.cos(t)*r*.72,y+Math.sin(t)*r*.72);g.lineTo(x+Math.cos(t)*r*.9,y+Math.sin(t)*r*.9);g.stroke();if(r>40)text(i,x+Math.cos(t)*r*.57,y+Math.sin(t)*r*.57+4,10,'#aab')}
 g.strokeStyle='#ffc24b';g.lineWidth=3;g.beginPath();g.moveTo(x,y);g.lineTo(x+Math.cos(a(clamp(v,0,1)))*r*.8,y+Math.sin(a(clamp(v,0,1)))*r*.8);g.stroke();
 text(value,x,y+r*.55,r>40?15:10);text(label,x,y+r+12,10,'#8a93a8')}
function pedalDraw(r,v,col,name){box(r,'#0d111d');const h=46,y=r[1]+10+v*(r[3]-h-20);g.fillStyle='#222a3c';g.fillRect(r[0]+r[2]/2-7,r[1]+8,14,y-r[1]);
 rr(g,r[0]+10,y,r[2]-20,h,9,col,'#0008');for(let i=0;i<4;i++){rr(g,r[0]+18,y+7+i*9.5,r[2]-36,4,2,'#0006')}
 text(name,r[0]+r[2]/2,r[1]+r[3]+12,13)}
function dashboard(){const L=layout(),cx=W/2;g.fillStyle='#0b0e17';g.fillRect(0,L.top,W,H-L.top);g.fillStyle='#2a3247';g.fillRect(0,L.top,W,2);
 for(const [r,t] of [[L.lUp,'▲'],[L.rUp,'▲'],[L.lDn,'▼'],[L.rDn,'▼']]){box(r,'#3d86a8','#8fd3ee');text(t,r[0]+46,r[1]+60,28)}
 if(!save.auto)pedalDraw(L.clutch,car.c,'#4aa8d8',T('القابض','CLUTCH'));
 pedalDraw(L.brake,pedal.brake,'#e2564b',T('المكابح','BRAKE'));pedalDraw(L.gas,pedal.gas,'#4fc47a',T('وقود','GAS'));
 // محرك مقطوع
 const c=CARS[save.car].s,ex=256,ey=L.top+10,ew=150;box([ex,ey,ew,138],'#141a2a');text(`${c.cyl} CYL`,ex+ew/2,ey+14,10,'#8a93a8');
 const step=(ew-14)/c.cyl,phase=car.spin*.2+clock*(car.rpm/400);
 for(let i=0;i<c.cyl;i++){const x=ex+7+i*step,p=(Math.sin((car.on?phase:1)+i*6.283*(i%2?.5:.25))+1)/2,y=ey+32+p*34,hot=car.on&&p<.15;
  g.fillStyle=hot?'#ff8a2a':'#0a0d16';g.fillRect(x+1,ey+22,step-3,y-ey-22);g.strokeStyle='#8a93a8';g.lineWidth=3;g.beginPath();g.moveTo(x+step/2,y+8);g.lineTo(x+step/2+Math.cos(phase+i*2)*4,ey+122);g.stroke();
  rr(g,x+1,y,step-3,15,3,car.temp>115?'#e2564b':'#d7a48c')}
 box(L.nitro,car.boost>0?'#ff8a2a':car.n2o>=1?'#2f86d8':'#1b2c48','#8fd3ee');if(car.n2o<1&&car.boost<=0){g.fillStyle='#2f86d866';g.fillRect(L.nitro[0]+4,L.nitro[1]+4,142*car.n2o,28)}text('N₂O',L.nitro[0]+75,L.nitro[1]+24,15);
 const dx=(416+W-562)/2,span=W-562-416,R=Math.min(62,span/2-4);
 dial(dx,L.top+R+10,R,car.rpm/8000,'RPM ×1000',Math.round(car.rpm));
 const sm=Math.min(24,span/7);dial(dx-sm*2.5,H-42,sm,(car.temp-30)/110,T('الماء','WATER'),Math.round(car.temp)+'°');const tz=turboSize(),bar=car.tb*(.6+tz*.6);dial(dx,H-42,sm,bar/1.8,tz?'TURBO bar':T('دون تيربو','NO TURBO'),tz?bar.toFixed(2):'—');dial(dx+sm*2.5,H-42,sm,car.dmg,T('ضرر','DMG'),Math.round(car.dmg*100)+'%');
 // غيار H
 const s=L.shift,{xs,ys}=gates(s);box(s,'#111726');g.strokeStyle='#2c354d';g.lineWidth=10;g.lineCap='round';g.beginPath();g.moveTo(xs[0],ys[1]);g.lineTo(xs[3],ys[1]);
 for(let i=0;i<4;i++){g.moveTo(xs[i],i<3?ys[0]:ys[1]);g.lineTo(xs[i],ys[2])}g.stroke();g.lineCap='butt';
 ['1','3','5'].forEach((t,i)=>text(t,xs[i],s[1]+17,15,'#aab'));['2','4','6','R'].forEach((t,i)=>text(t,xs[i],s[1]+s[3]-6,15,'#aab'));
 const kx=xs[car.knob.col],ky=ys[car.knob.row+1],kg=g.createRadialGradient(kx-7,ky-8,2,kx,ky,24);kg.addColorStop(0,'#fff');kg.addColorStop(1,'#59606e');
 g.fillStyle=kg;g.beginPath();g.arc(kx,ky,23,0,7);g.fill();text(car.gear<0?'R':car.gear||'N',kx,ky+6,17,'#111')}
function speedo(x,y,r){const max=Math.ceil(TOP[6]*stats().top*3.6/40)*40,v=car.v*3.6,a=t=>Math.PI*(.75+t*1.5);
 const k=g.createRadialGradient(x,y,4,x,y,r);k.addColorStop(0,'#1c2438');k.addColorStop(1,'#070a12');g.fillStyle=k;g.beginPath();g.arc(x,y,r,0,7);g.fill();g.strokeStyle='#8a93a8';g.lineWidth=3;g.stroke();
 g.strokeStyle='#3ae0ff';g.lineWidth=4;g.beginPath();g.arc(x,y,r-5,a(0),a(clamp(v/max,0,1)));g.stroke();
 for(let i=0;i<=max;i+=20){const t=a(i/max),big=i%40===0;g.strokeStyle='#cfd5e0';g.lineWidth=big?2:1;g.beginPath();g.moveTo(x+Math.cos(t)*(r-(big?18:14)),y+Math.sin(t)*(r-(big?18:14)));g.lineTo(x+Math.cos(t)*(r-9),y+Math.sin(t)*(r-9));g.stroke();if(big)text(i,x+Math.cos(t)*(r-28),y+Math.sin(t)*(r-28)+4,10,'#aab3c5')}
 g.strokeStyle='#ff5238';g.lineWidth=3;g.beginPath();g.moveTo(x,y);const t=a(clamp(v/max,0,1));g.lineTo(x+Math.cos(t)*(r-14),y+Math.sin(t)*(r-14));g.stroke();g.fillStyle='#ddd';g.beginPath();g.arc(x,y,5,0,7);g.fill();
 text(Math.round(v),x,y+r*.5,22);text('km/h',x,y+r*.72,10,'#8a93a8');text(car.gear<0?'R':car.gear||'N',x,y-r*.22,20,'#ffc24b')}
let marks=[],parts=[];
function puff(x,y,col,vx,vy,size,life=.8){if(parts.length<120)parts.push({x,y,col,vx,vy,size,life,max:life})}
function world(){
 const R=roadNow(),rain=mode==='open'&&rainNow(),L=layout(),ry=L.top-132,rh=122,m=mods(save.car),px=car.d*24;
 const me=W*.3,lane_=l=>rh*(l+1)/4-4,flash=Object.values(held).includes('flash'),T_=SPEC[CARS[save.car].type],len=200,k=len/220;
 scenery(g,W,L.top,ry,px,R);road(g,W,ry,rh,px,R,me);
 const my=ry+lane_(car.ly);
 // أثر الدواليب عند التشفيط
 const rx=me+(T_.wr-110)*k;
 if((car.ws>0)&&!paused){marks.push({d:car.d,y:lane_(car.ly),x:rx-me});if(marks.length>260)marks.shift()}
 for(const t of marks){const x=me+t.x+(t.d-car.d)*24;if(x>-20){g.fillStyle='#000a';g.fillRect(x,ry+t.y-R.h(px+x-me)-3,9,4)}}
 const all=[...traffic,...foes].map(t=>({...t,x:me+(t.d-car.d)*24,l:t.lane}));all.push({me:1,x:me,l:car.ly});all.sort((a,b)=>a.l-b.l);
 for(const t of all){if(t.x<-250||t.x>W+250)continue;const base=ry+lane_(t.l);
  if(t.me){const idle=car.on?Math.sin(clock*55)*(car.v<1?.35+car.rpm/9000:.2):0,twist=car.on&&!car.gear?pedal.gas*3:0;
   if(!(car.hit>0&&Math.floor(car.hit*10)%2))drawCar(g,me,base,len,CARS[save.car].type,m.color,m.rim,m.spoiler,{spin:car.spin,rear:car.rear,wR:car.R.g||0,wF:car.F.g||0,dyR:car.R.y+idle+twist,dyF:car.F.y+idle-twist,lights:car.on||flash,brake:pedal.brake>0,blur:car.v>22});
   if(flash){const q=g.createRadialGradient(me+97,base-38,2,me+97,base-38,44);q.addColorStop(0,'#fff');q.addColorStop(1,'#fff0');g.fillStyle=q;g.fillRect(me+50,base-85,100,95)}
   const ex=me-102,ey=base-20+car.R.y;
   if(car.on&&Math.random()<.25+pedal.gas*.4)puff(ex,ey,car.dmg>.6?'40,40,45':'190,195,205',-40-car.v*20,-10,3,.6);
   if(car.flame>0||car.boost>0){const c=car.boost>0?'#4ac8ff':'#ff8a2a';g.fillStyle=c;g.beginPath();g.moveTo(ex,ey-5);g.lineTo(ex-30-Math.random()*26,ey);g.lineTo(ex,ey+5);g.fill();g.fillStyle='#fff';g.beginPath();g.moveTo(ex,ey-2);g.lineTo(ex-14,ey);g.lineTo(ex,ey+2);g.fill()}
   const dirt=R===ROADS[0]?null:R===ROADS[1]?'96,66,42':R===ROADS[3]?'214,172,100':'160,140,110';
   if(car.ws>0)for(let i=0;i<3;i++)puff(rx-8,base-6,dirt||'225,228,235',-60-Math.random()*120-car.v*8,-20-Math.random()*50,6,1.1);
   else if(dirt&&car.v>5&&Math.random()<car.v/40)puff(rx-12,base-4,dirt,-50-car.v*14,-20-Math.random()*40,4,.7);
   if(car.temp>112||car.dmg>.6)puff(me+70,base-48,car.broken?'50,50,55':'220,224,232',-20-car.v*10,-50,5,1.3)}
  else drawCar(g,t.x,base-R.h(px+t.x-me),190,CARS[t.j].type,t.color,RIMS[0],false,{spin:t.d*3,lights:true,blur:t.v>18,wR:0,wF:0})}
 const dt=paused?0:1/60;parts=parts.filter(p=>(p.life-=dt)>0);for(const p of parts){p.x+=p.vx*dt;p.y+=p.vy*dt;g.fillStyle=`rgba(${p.col},${.45*p.life/p.max})`;g.beginPath();g.arc(p.x,p.y,p.size+(p.max-p.life)*16,0,7);g.fill()}
 if(mode==='race'){const fx=me+(race.len-car.d)*24;if(fx<W+40)for(let i=0;i<12;i++){g.fillStyle=i%2?'#fff':'#111';g.fillRect(fx+(i%2)*10,ry+i*rh/12,10,rh/12)}}
 if(mode==='story'){const fx=me+(mission.next-car.d)*24;if(fx<W+80){g.fillStyle='#ddd';g.fillRect(fx,ry-90,6,95);rr(g,fx+6,ry-90,70,36,4,'#ffc21a');text(T('محطة','STOP'),fx+41,ry-66,16,'#111')}}
 if(rain){g.fillStyle='#0a102044';g.fillRect(0,0,W,L.top);g.strokeStyle='#bcd6ff66';g.lineWidth=1.5;g.beginPath();for(let i=0;i<150;i++){const x=(hash(i)*W*1.3-clock*car.v*9)%W,y=(hash(i+7)*ry+clock*700*(.7+hash(i+3)))%(L.top);g.moveTo((x+W)%W,y);g.lineTo((x+W)%W-6,y+16)}g.stroke()}
}
function hud(){const L=layout();g.fillStyle='#0b0e17e6';g.fillRect(0,0,W,48);
 let info='';if(mode==='race')info=`${T('باقي','Left')} ${Math.max(0,race.len-car.d)|0} m · ${time.toFixed(1)}s`;else if(mode==='open')info=`${Math.max(0,car.d)/1000<10?(car.d/1000).toFixed(2):car.d/1000|0} km`;
 else{const m=mission;info=`${T('مهمة','Mission')} ${m.i+1} · ${T('محطة','Stop')} ${m.k+1}/${m.stops} · ${Math.max(0,m.next-car.d)|0} m`;if(m.type==='timed')info+=` · ⏱ ${m.left|0}`;if(m.type==='fragile')info+=` · 📦 ${3-m.crashes}`;if(m.type==='follow')info+=` · 🚘 ${Math.max(0,foes[0].d-car.d)|0} m`}
 g.direction=mode==='open'?'ltr':g.direction;text(info,W/2,30,17);box(L.pause);text('❚❚',L.pause[0]+23,33,15);
 box(L.ign,'#141a2ad9',car.on?'#3ad0b8':'#e8483f');text(car.broken?T('إصلاح','REPAIR'):car.on?T('إطفاء','STOP'):T('تشغيل','START'),66,95,17,car.on?'#3ad0b8':'#ff6a5f');
 speedo(W-82,128,70);
 box(L.horn);text(T('📯 المنبّه','📯 HORN'),64,L.horn[1]+28);box(L.flash);text(T('🔦 ضوء عالٍ','🔦 FLASH'),174,L.flash[1]+28,13);
 if(mode==='race'){g.fillStyle='#fff5';g.fillRect(W*.25,58,W*.5,4);for(const [d,c] of [...foes.map(f=>[f.d,'#4aa8ff']),[car.d,'#ff4d4d']]){g.fillStyle=c;g.beginPath();g.arc(W*.25+W*.5*clamp(d/race.len,0,1),60,7,0,7);g.fill()}
  if(count>-.8)text(count>0?Math.ceil(count):T('انطلق!','GO!'),W/2,130,54,count>0?'#ffc24b':'#2ee68a')}
 if(msgT>0){g.font='bold 18px system-ui';const w=g.measureText(msg).width+30;rr(g,W/2-w/2,145,w,34,10,'#0b0e17d9','#ffc24b');text(msg,W/2,168,18,'#ffe37a')}}
function menuScene(){
 const R=ROADS[0],ry=H*.55;scenery(g,W,H,ry,clock*30,R);road(g,W,ry,H*.34,clock*30,R,0);const m=mods(save.car),t=CARS[save.car].type;
 if(mode==='garage')drawCar(g,W/2,H*.58,Math.min(480,W*.44),t,m.color,m.rim,m.spoiler,{spin:0,lights:true});
 else{for(let i=0;i<4;i++){const c=CARS[(save.car+i+1)%CARS.length];drawCar(g,W*(.14+i*.24),H*.5,200,c.type,c.color,RIMS[i%4],false)}drawCar(g,W/2,H*.7,300,t,m.color,m.rim,m.spoiler,{lights:true})}
}
let last=0;
function loop(now){const dt=Math.min(.05,(now-last)/1000||0);last=now;clock+=dt;
 if(state==='play'&&!paused){msgT-=dt;mode==='race'?raceTick(dt):driveTick(dt)}
 g.direction=save.lang==='ar'?'rtl':'ltr';g.clearRect(0,0,W,H);
 if(state==='play'){g.save();if(shake>0&&!paused){shake-=dt;g.translate((Math.random()-.5)*shake*14,(Math.random()-.5)*shake*14)}world();dashboard();hud();g.restore();
  if(car.on&&car.rpm>6300&&car.gear>0&&car.gear<6&&!save.auto)text(T('انقل الغيار ▲','SHIFT ▲'),W/2,H-240,22,Math.floor(clock*6)%2?'#ff5238':'#ffc24b');
  pops=pops.filter(p=>(p.life-=dt)>0);pops.forEach((p,i)=>{g.globalAlpha=Math.min(1,p.life);text(p.t,W*.3,H*.3-(1.4-p.life)*40-i*24,22,p.col);g.globalAlpha=1})}else menuScene();
 sound(dt);requestAnimationFrame(loop)}
resize();home();requestAnimationFrame(loop);
if('serviceWorker' in navigator)navigator.serviceWorker.register('sw.js').catch(()=>{});
