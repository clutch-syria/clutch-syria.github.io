// صوت المحرك: نبضات احتراق لكل أسطوانة بدل نغمة إلكترونية ثابتة
const LAYER_RPM=[1100,2800,5200],ENG_CACHE={};
function engineWave(sr,cyl,rpm,heavy,seed){
 const cycles=8,cyc=120/rpm,n=Math.round(sr*cyc*cycles),d=new Float32Array(n),gap=cyc/cyl;
 let s=seed*9301+7;const rnd=()=>(s=(s*9301+49297)%233280)/233280;
 // لكل أسطوانة قوة مختلفة قليلًا، ومحركات V8 وV6 لها هدير غير منتظم
 const amp=Array.from({length:cyl},(_,i)=>(cyl===8?[1,.62,.9,.55,.75,1,.6,.82][i]:cyl===6?[1,.82,.92,.78,.96,.85][i]:1-.14*(i%2))*(.93+rnd()*.14));
 const skew=Array.from({length:cyl},(_,i)=>cyl===8?[0,.1,-.04,.12,0,-.1,.06,-.08][i]:(rnd()-.5)*.035);
 const f0=(heavy?52:78)+cyl*3.5,len=Math.round(sr*Math.min(gap*2.6,.05));
 for(let c=0;c<cycles;c++)for(let i=0;i<cyl;i++){
  const at=Math.round((c*cyc+(i+skew[i])*gap+(rnd()-.5)*gap*.035)*sr),a=amp[i]*(.86+rnd()*.28),tau=Math.min(gap*.75,heavy?.018:.011);let lp=0;
  for(let k=0;k<len;k++){const t=k/sr,env=Math.exp(-t/tau)*Math.min(1,k/(sr*.0007));
   lp+=((rnd()*2-1)-lp)*(heavy?.22:.34);
   const body=Math.sin(6.2832*f0*t)*.8+Math.sin(6.2832*f0*2.03*t+1)*.42+Math.sin(6.2832*f0*3.9*t+2)*.18;
   d[((at+k)%n+n)%n]+=a*env*(body+lp*(heavy?1.3:.8))+(heavy&&k<sr*.0022?(rnd()-.5)*a*.9:0)}}
 let mean=0;for(const v of d)mean+=v;mean/=n;let peak=0;for(let k=0;k<n;k++){d[k]=Math.tanh((d[k]-mean)*1.25);peak=Math.max(peak,Math.abs(d[k]))}
 for(let k=0;k<n;k++)d[k]*=.9/(peak||1);return d}

let EN=null,skid;
function engineInit(ac,out,noise){
 const mix=ac.createGain(),sh=ac.createWaveShaper(),body=ac.createBiquadFilter(),low=ac.createBiquadFilter(),lp=ac.createBiquadFilter(),vol=ac.createGain(),comp=ac.createDynamicsCompressor();
 const curve=new Float32Array(1024);for(let i=0;i<1024;i++){const x=i/512-1;curve[i]=Math.tanh(x*1.8)/Math.tanh(1.8)}sh.curve=curve;
 body.type='peaking';body.Q.value=1.1;body.gain.value=7;low.type='lowshelf';low.frequency.value=160;low.gain.value=6;lp.type='lowpass';lp.Q.value=.6;vol.gain.value=0;
 mix.connect(sh).connect(body).connect(low).connect(lp).connect(vol).connect(comp).connect(out);
 const loop=(buf,f,q)=>{const s=ac.createBufferSource(),b=ac.createBiquadFilter(),gn=ac.createGain();s.buffer=buf;s.loop=true;b.type='bandpass';b.frequency.value=f;b.Q.value=q;gn.gain.value=0;s.connect(b).connect(gn).connect(out);s.start();return{b,gn}};
 EN={ac,mix,body,lp,vol,car:-1,layers:[],intake:loop(noise,700,1.4)};
 skid=[loop(noise,980,14),loop(noise,1630,20)]}
function engineCar(i){
 const c=CARS[i].s,heavy=CARS[i].h>55,ac=EN.ac;EN.car=i;
 for(const l of EN.layers){l.src.stop();l.gn.disconnect()}
 EN.layers=LAYER_RPM.map((rpm,n)=>{const key=c.cyl+':'+n+':'+heavy,data=ENG_CACHE[key]||(ENG_CACHE[key]=engineWave(ac.sampleRate,c.cyl,rpm,heavy,c.cyl*7+n));
  const buf=ac.createBuffer(1,data.length,ac.sampleRate);buf.getChannelData(0).set(data);const src=ac.createBufferSource(),gn=ac.createGain();src.buffer=buf;src.loop=true;gn.gain.value=0;src.connect(gn).connect(EN.mix);src.start();return{src,gn,rpm}});
 EN.body.frequency.value=clamp(c.cut*.55,140,900)}
// كل إطار: الدورات تحدد السرعة، ودعسة الوقود تحدد القوة وصفاء الصوت
function engineUpdate(i,rpm,gas,on,squeal){
 if(!EN)return;if(EN.car!==i)engineCar(i);const t=EN.ac.currentTime,r=Math.max(650,rpm),lg=Math.log(r);
 const L=LAYER_RPM.map(Math.log),w=L.map((v,n)=>n===0&&lg<=v?1:n===2&&lg>=v?1:clamp(1-Math.abs(lg-v)/(L[1]-L[0])*1.02,0,1)),sum=Math.hypot(...w)||1;
 EN.layers.forEach((l,n)=>{l.src.playbackRate.setTargetAtTime(clamp(r/l.rpm,.45,2.2),t,.03);l.gn.gain.setTargetAtTime(w[n]/sum,t,.05)});
 EN.lp.frequency.setTargetAtTime(520+r*.34+gas*(1100+r*.45),t,.05);
 EN.vol.gain.setTargetAtTime(on?.3+gas*.34+r/7500*.12:0,t,on?.05:.09);
 EN.intake.b.frequency.setTargetAtTime(420+r*.22,t,.05);EN.intake.gn.gain.setTargetAtTime(on?gas*(r/7500)*.13:0,t,.06);
 skid[0].b.frequency.setTargetAtTime(920+Math.sin(t*23)*70,t,.02);skid[1].b.frequency.setTargetAtTime(1600+Math.sin(t*31)*110,t,.02);
 skid[0].gn.gain.setTargetAtTime(squeal*.55,t,.04);skid[1].gn.gain.setTargetAtTime(squeal*.3,t,.04)}
