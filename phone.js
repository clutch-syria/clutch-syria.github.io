// هاتف السائق وتطبيقاته، وعمل التكسي
let phoneOn=false,taxi=null;
const taxiStats=()=>save.taxi||(save.taxi={trips:0,stars:0,earned:0,reviews:[]});
const NAMES=[['أحمد','Ahmad'],['سارة','Sara'],['محمود','Mahmoud'],['ليلى','Layla'],['يوسف','Youssef'],['رنا','Rana'],['خالد','Khaled'],['هدى','Huda']];
const MOODS={calm:['يحب القيادة الهادئة','likes a smooth ride'],rush:['مستعجل','in a hurry'],sick:['يشعر بالدوار','feels carsick']};
const rating=c=>c>=90?5:c>=75?4:c>=55?3:c>=35?2:1;
function taxiStart(){taxi={step:'wait',t:2+Math.random()*4}}
function taxiOffer(){const n=NAMES[Math.random()*NAMES.length|0],mood=['calm','calm','rush','sick'][Math.random()*4|0],dist=Math.round((400+Math.random()*1100)/50)*50;
 taxi={step:'offer',n,mood,dist,fare:Math.round(30+dist*.14),comfort:100,t:30};say(T('📱 طلب تكسي جديد — افتح الهاتف','📱 New ride request — open the phone'),4);dingSound();buzz(120)}
function taxiAccept(){taxi.step='pickup';taxi.at=car.d+Math.max(90,car.v*7);say(T('اتّجه إلى الراكب وقف عنده','Drive to the passenger and stop'),3)}
function dingSound(){if(!ac||!save.sound)return;[880,1320].forEach((f,i)=>{const o=ac.createOscillator(),gn=ac.createGain(),t=ac.currentTime+i*.14;o.frequency.value=f;gn.gain.setValueAtTime(.18,t);gn.gain.exponentialRampToValueAtTime(.001,t+.4);o.connect(gn).connect(out);o.start(t);o.stop(t+.42)})}
function taxiHurt(k,why){const x=taxi;x.comfort=Math.max(0,x.comfort-k*(x.mood==='sick'?1.4:1));if(why&&(!x.said||clock-x.said>5)){x.said=clock;pop('🧍 '+why,'#ffb27a')}}
function taxiTick(dt){
 if(mode!=='open'||!taxi||dt<=0)return;const x=taxi;
 if(x.step==='wait'){if((x.t-=dt)<=0)taxiOffer();return}
 if(x.step==='offer'){if((x.t-=dt)<=0)taxiStart();return}
 if(x.step==='pickup'){if(car.d>x.at+60){x.at=car.d+160;say(T('فاتك الراكب، سينتظرك أمامك','You passed the passenger, try ahead'),3)}
  if(Math.abs(car.d-x.at)<30&&Math.abs(car.v)<1){x.step='ride';x.to=car.d+x.dist;x.time=0;x.pv=car.v;x.ply=car.ly;x.hit=car.hit;x.on=false;click();say(T('صعد الراكب ','Picked up ')+T(...x.n)+' — '+T(...MOODS[x.mood]),3)}return}
 x.time+=dt;
 // الراحة تنقص مع التسارع والفرملة العنيفة والمطبات والتزحيط والصدمات والسرعة
 const acc=(car.v-x.pv)/dt;x.pv=car.v;if(Math.abs(acc)>4.2&&car.v>2)taxiHurt(dt*Math.min(9,(Math.abs(acc)-4.2)*2.4),acc<0?T('الفرملة قوية!','Braking hard!'):T('على مهلك بالدعسة!','Easy on the gas!'));
 const on=!!(car.R.on||car.F.on);if(on&&!x.on&&car.v>6)taxiHurt(Math.min(16,(car.v*3.6-20)*.25),T('آخ من المطب!','Ouch, that bump!'));x.on=on;
 const side=Math.abs(car.ly-x.ply)/dt;x.ply=car.ly;if(car.slide>.15)taxiHurt(dt*car.slide*22,T('السيارة تزحط!','We are sliding!'));else if(side>1.7&&car.v>18)taxiHurt(dt*5,T('لا تتمايل','Stop swerving'));
 if(car.hit>x.hit+.5)taxiHurt(30,T('صدمتنا!','You crashed!'));x.hit=car.hit;
 if(car.v*3.6>(x.mood==='rush'?165:120))taxiHurt(dt*2.5,T('السرعة عالية','Too fast'));
 if(car.d>x.to+120){x.to=car.d+200;taxiHurt(10,T('تجاوزت العنوان','You missed the address'))}
 if(Math.abs(car.d-x.to)<30&&Math.abs(car.v)<1)taxiFinish()}
function taxiFinish(){const x=taxi,S=taxiStats();let c=x.comfort;const quick=x.time<x.dist/19+14;
 if(x.mood==='rush')c=Math.min(100,c+(quick?8:-20));
 const stars=rating(c),pay=Math.round(x.fare*(.4+c/100*.8)),tip=stars===5?Math.round(x.fare*.3):stars===4?Math.round(x.fare*.1):0;
 save.money+=pay+tip;S.trips++;S.stars+=stars;S.earned+=pay+tip;
 S.reviews.unshift({n:x.n,stars,m:Math.round(x.dist),pay:pay+tip});S.reviews.length=Math.min(8,S.reviews.length);store();
 pop(`${'★'.repeat(stars)}  +${pay+tip}$`,'#ffe37a');say(T(`الأجرة ${pay}$${tip?` وإكرامية ${tip}$`:''} · الراحة ${Math.round(c)}%`,`Fare ${pay}$${tip?` + tip ${tip}$`:''} · comfort ${Math.round(c)}%`),5);dingSound();taxiStart()}
const taxiTarget=()=>!taxi?null:taxi.step==='pickup'?taxi.at:taxi.step==='ride'?taxi.to:null;
// الراكب الواقف أو لافتة الوصول
function passenger(x,y,m){const x0=taxi.step==='pickup';g.save();g.translate(x,y);g.scale(m/60,m/60);
 g.fillStyle='#ffd23f55';g.beginPath();g.ellipse(0,0,70,13,0,0,7);g.fill();
 if(x0){const w=Math.sin(clock*7)*8;g.strokeStyle='#222a3d';g.lineWidth=11;g.lineCap='round';g.beginPath();g.moveTo(-8,-2);g.lineTo(-3,-42);g.lineTo(8,-2);g.stroke();
  g.strokeStyle='#d9534f';g.lineWidth=20;g.beginPath();g.moveTo(-2,-48);g.lineTo(-2,-76);g.stroke();g.lineWidth=7;g.beginPath();g.moveTo(3,-74);g.lineTo(22,-86);g.lineTo(26+w,-108);g.moveTo(-8,-72);g.lineTo(-17,-48);g.stroke();
  g.fillStyle='#d9a078';g.beginPath();g.arc(-2,-94,11,0,7);g.fill();g.fillStyle='#2a1c14';g.beginPath();g.arc(-2,-98,11,3.14,6.28);g.fill()}
 else{g.fillStyle='#cfd5e0';g.fillRect(-4,-110,8,110);g.fillStyle='#ffd23f';g.fillRect(-4,-112,52,34);text('🏁',22,-87,22)}
 g.restore()}
function taxiHud(){if(mode!=='open'||!taxi||taxi.step==='wait')return;const x=taxi,w=300,l=W/2-w/2,y=184;
 rr(g,l,y,w,x.step==='ride'?44:30,10,'#0b0e17d9','#ffd23f');
 if(x.step==='offer')return text(T('🚕 طلب جديد بانتظارك في الهاتف','🚕 A request is waiting on your phone'),W/2,y+20,13,'#ffe37a');
 const m=Math.round(taxiTarget()-car.d);text(`🚕 ${x.step==='pickup'?T('الراكب','Passenger'):T('الوجهة','Destination')}: ${Math.abs(m)<30?T('قف هنا!','Stop here!'):m+T(' م',' m')}`,W/2,y+20,14,Math.abs(m)<30?'#2ee68a':'#fff');
 if(x.step==='ride'){g.fillStyle='#38425a';g.fillRect(l+16,y+30,w-110,7);g.fillStyle=x.comfort>=75?'#2ee68a':x.comfort>=45?'#ffc24b':'#ff5238';g.fillRect(l+16,y+30,(w-110)*x.comfort/100,7);text(`${T('الراحة','Comfort')} ${Math.round(x.comfort)}%`,l+w-50,y+38,11,'#cfe9ff')}}
function phoneButton(r){const call=taxi&&taxi.step==='offer',[x,y,w,h]=r,cx=x+w/2,ph=h-22,pw=ph*.56;box(r,call?'#1f7a5a':'#141a2ad9',call?'#2ee68a':undefined);
 g.save();g.translate(cx,y+h/2-6);if(call)g.rotate(Math.sin(clock*30)*.12);rr(g,-pw/2,-ph/2,pw,ph,7,'#0a0c12','#c9ced8',2);rr(g,-pw/2+3,-ph/2+6,pw-6,ph-12,3,'#16244a');
 for(let i=0;i<9;i++)rr(g,-pw/2+6+(i%3)*(pw-12)/3,-ph/2+11+(i/3|0)*(ph-22)/3,(pw-18)/3,(pw-18)/3,2,['#ffd23f','#2ee68a','#3ae0ff','#ff7a7a','#c38bff','#ff9f43','#8fd3ee','#fff','#63ff9e'][i]);g.restore();
 text(T('الهاتف','Phone'),cx,y+h-6,11,'#cfe9ff')}

// ---------- الراديو: ألحان مولّدة ----------
const STATIONS=[null,{ar:'هادئ',en:'Chill',step:.42,scale:[220,261.6,293.7,329.6,392,440],wave:'sine'},{ar:'شرقي',en:'Oriental',step:.24,scale:[220,233.1,277.2,293.7,329.6,349.2,415.3,440],wave:'triangle'},{ar:'حماسي',en:'Drive',step:.17,scale:[110,130.8,146.8,164.8,196,220],wave:'sawtooth'}];
let radioNext=0,radioN=0;
function radioTick(){const s=STATIONS[save.radio||0];if(!s||!ac||!save.sound||state!=='play'||paused){radioNext=0;return}
 if(radioNext<ac.currentTime)radioNext=ac.currentTime+.05;
 while(radioNext<ac.currentTime+.25){const n=radioN++,play=(f,d,v,w)=>{const o=ac.createOscillator(),gn=ac.createGain();o.type=w;o.frequency.value=f;gn.gain.setValueAtTime(.001,radioNext);gn.gain.linearRampToValueAtTime(v,radioNext+.02);gn.gain.exponentialRampToValueAtTime(.001,radioNext+d);o.connect(gn).connect(out);o.start(radioNext);o.stop(radioNext+d+.02)};
  const i=Math.floor(hash(n%32+(save.radio*91))*s.scale.length);if(hash(n%16+7)>.22)play(s.scale[i]*2,s.step*1.6,save.radio===3?.025:.05,s.wave);
  if(n%4===0)play(s.scale[(n/16|0)%3*2]/2,s.step*3.5,.07,'triangle');if(n%2===0&&save.radio>1)play(n%4?180:70,.08,.09,'square');radioNext+=s.step}}

// ---------- واجهة الهاتف ----------
const htm=(cls,html,par)=>{const e=el('div',cls,'',par);e.innerHTML=html;return e};
function closePhone(){phoneOn=false;paused=false;show(null)}
function openPhone(app){if(state!=='play')return;phoneOn=true;paused=true;show(()=>{
 const ph=el('div','phone',''),bar=htm('pbar',`<span>${new Date().toTimeString().slice(0,5)}</span><span>💵 ${save.money>1e8?'∞':save.money}</span><span>📶 🔋</span>`,ph),body=el('div','pbody','',ph);
 const head=t=>el('div','ptitle',t,body),card=h=>htm('pcard',h,body),b=(t,fn,cls,off)=>btn(t,fn,body,cls,off),again=a=>openPhone(a),S=taxiStats(),m=mods(save.car);
 if(!app){const grid=el('div','papps','',body);for(const [id,ic,ar,en,col] of [['taxi','🚕','تكسي','Taxi','#d9a400'],['wallet','💰','المحفظة','Wallet','#1f9d5a'],['reviews','⭐','التقييمات','Reviews','#c9741a'],['weather','🌦️','الطقس','Weather','#2f86d8'],['road','🛠️','خدمة الطريق','Roadside','#8a4ad0'],['radio','📻','الراديو','Radio','#d0455a'],['camera','🎥','الكاميرا','Camera','#4a5575'],['stats','📊','العدّاد','Stats','#127d86']]){
   const a=el('button','papp','',grid);a.innerHTML=`<i style="background:${col}">${ic}</i>${T(ar,en)}`;a.onclick=()=>id==='camera'?(nextView(),closePhone()):openPhone(id)}}
 else if(app==='taxi'){head(T('🚕 تكسي','🚕 Taxi'));
  if(mode!=='open')card(T('العمل بالتكسي متاح في العالم المفتوح فقط','Taxi works in open world only'));
  else if(!taxi){card(T('أجرتك حسب المسافة وراحة الراكب وتقييمه','You are paid by distance, comfort and rating'));b(T('ابدأ استقبال الطلبات','Go online'),()=>{taxiStart();closePhone()},'gold')}
  else if(taxi.step==='wait'){card(T('⏳ بانتظار طلب…','⏳ Waiting for a request…'));b(T('إيقاف العمل','Go offline'),()=>{taxi=null;again('taxi')})}
  else if(taxi.step==='offer'){card(`👤 <b>${T(...taxi.n)}</b><br>${T(...MOODS[taxi.mood])}<br>📍 ${taxi.dist} ${T('متر','m')} · 💵 ${T('نحو','about')} ${taxi.fare}$`);b(T('✅ قبول','✅ Accept'),()=>{taxiAccept();closePhone()},'gold');b(T('رفض','Decline'),()=>{taxiStart();again('taxi')})}
  else{card(`👤 ${T(...taxi.n)} · ${taxi.step==='ride'?T('في السيارة','on board'):T('ينتظرك','waiting')}<br>${T('الراحة','Comfort')} ${Math.round(taxi.comfort)}%`);b(T('إلغاء الرحلة','Cancel ride'),()=>{taxi=null;again('taxi')})}}
 else if(app==='wallet'){head(T('💰 المحفظة','💰 Wallet'));card(`${T('الرصيد','Balance')}: <b>${save.money>1e8?'∞':save.money}$</b><br>${T('الكوينز','Coins')}: ${save.gems>1e8?'∞':save.gems||0}<br>${T('أرباح التكسي','Taxi earnings')}: ${S.earned}$`)}
 else if(app==='reviews'){head(T('⭐ التقييمات','⭐ Reviews'));card(S.trips?`${T('المعدل','Average')}: <b>${(S.stars/S.trips).toFixed(1)} ★</b> · ${S.trips} ${T('رحلة','trips')}`:T('لا توجد رحلات بعد','No trips yet'));for(const r of S.reviews)card(`${T(...r.n)} <span style="color:#ffd23f">${'★'.repeat(r.stars)}</span><br>${r.m} ${T('م','m')} · ${r.pay}$`)}
 else if(app==='weather'){head(T('🌦️ الطقس','🌦️ Weather'));if(mode!=='open')card(T('متاح في العالم المفتوح','Open world only'));else[[T('طقس متغير','Changing'),0],[T('☀️ صحو','☀️ Dry'),1],[T('🌧️ مطر وبرق','🌧️ Storm'),2]].forEach(([t,i])=>b(t,()=>{save.weather=i;store();again('weather')},save.weather===i?'gold':''))}
 else if(app==='road'){head(T('🛠️ خدمة الطريق','🛠️ Roadside'));const stop=Math.abs(car.v)<1,f=fuel(),bad=bodyDmg()+car.dmg;card(stop?T('الفني جاهز','The mechanic is ready'):T('أوقف السيارة أولًا','Stop the car first'));
  b(T('⛽ توصيل وقود — 60$','⛽ Fuel delivery — 60$'),()=>{save.money-=60;m.fuel=1;store();again('road')},'',!stop||f>.9||save.money<60);
  b(T('🔧 إصلاح كامل — 200$','🔧 Full repair — 200$'),()=>{save.money-=200;m.body=0;m.wear=0;m.hits=0;car.dmg=0;car.broken=false;store();again('road')},'',!stop||save.money<200||!(bad>0||m.wear||car.broken))}
 else if(app==='radio'){head(T('📻 الراديو','📻 Radio'));STATIONS.forEach((s,i)=>b(s?'♫ '+T(s.ar,s.en):T('إيقاف','Off'),()=>{save.radio=i;store();again('radio')},(save.radio||0)===i?'gold':''))}
 else if(app==='stats'){head(T('📊 العدّاد','📊 Stats'));card(`${T('المسافة','Distance')}: ${((save.km||0)/1000).toFixed(1)} km<br>${T('أعلى سرعة','Top speed')}: ${save.record||0}<br>${T('المطبات','Bumps')}: ${save.bumps||0}`)}
 const nav=el('div','pnav','',ph);btn(T('⌂ الرئيسية','⌂ Home'),()=>openPhone(),nav);btn(T('✕ إغلاق','✕ Close'),closePhone,nav)},true)}
