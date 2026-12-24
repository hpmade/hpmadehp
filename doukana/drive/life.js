'use strict';
// The wallet belongs to this save, not to exported designs.
const cityLife=(()=>{
 const storage='shiokaze.career.1',yen=n=>'¥'+Math.round(n).toLocaleString('ja-JP');
 let state={cash:12000,owned:{},completed:0,weather:'自動',favorite:null};
 let persistent=true;
 try{
  const saved=JSON.parse(localStorage.getItem(storage));
  if(saved&&Number.isSafeInteger(saved.cash)&&saved.cash>=0&&saved.owned){state={...state,...saved};delete state.tanks}
 }catch{persistent=false}
 function save(){
  try{localStorage.setItem(storage,JSON.stringify(state));persistent=true}catch{persistent=false}
 }
 window.addEventListener('pagehide',save);
 const home={name:'自宅',x:224,z:423};
 const trips=[
  {title:'朝市の配達',stops:[['東市場で集荷',160,-128],['港路に配達',21,0]],pay:2000,limit:85},
  {title:'深夜の送迎',stops:[['宵凪で乗車',43,448],['潮風中央駅で降車',0,594],['ホテルへ送迎',-21,0]],pay:4500,limit:145},
  {title:'湾岸の精密機器',stops:[['南町で積み込み',-96,-384],['市役所で伝票受取',-32,-128],['灯波で納品',504,448]],pay:6900,limit:200}
 ];
 let job=null,tip='',ttl=0,hold=0,impactDelay=0;
 const distance=p=>hypot(x-p.x,z-p.z);
 function notify(text){tip=text;ttl=4}
 function navigate(p){cityGuide.destination(p);notify(p.name+' までナビを開始')}
 function objective(){
  const [name,X,Z]=job.stops[job.index];return {name,x:X,z:Z}
 }
 function cancel(reason){
  sprint=null;
  if(!job)return;
  job=null;hold=0;cityGuide.destination(null);notify(reason)
 }
 function start(t){
  if(sprint||mobility!=='car'||lapRun||party.racing()||police.busy()||cabRun||room){notify('通常走行中に受注できます');return}
  job={...t,index:0,seconds:t.limit,damage:0,car:selected};
  hold=0;navigate(objective())
 }
 function jobs(){
  if(job){
   showGuide(job.title,'停車して1秒待つと作業完了。衝突で報酬が減ります。',[
    ['現在の目的地を再案内',()=>navigate(objective())],['仕事を中止',()=>cancel('依頼を取り消しました')]]);return
  }
  showGuide('仕事を探す　'+yen(state.cash),'各地点の半径10 m以内に1秒停車。衝突で減額、無事故なら20%増額。移動・車両変更・レースで中止します。',trips.map(t=>[
   t.title+'　'+yen(t.pay)+' ／ '+t.limit+'秒',()=>showGuide(t.title,t.stops.map(p=>p[0]).join(' → '),[['受注してナビを開始',()=>start(t)],['戻る',jobs]])]))
 }
 function collision(speed){
  if(sprint&&speed>4){sprint=null;notify('接触により計測を中止しました')}
  if(job&&speed>4&&impactDelay<=0){job.damage=min(.65,job.damage+min(.25,speed*.009));impactDelay=1.2;notify('荷傷み・乗り心地で減額 '+Math.round(job.damage*100)+'%')}
 }
 function work(dt){
  if(!job)return;
  if(lapRun||police.busy()||party.racing()||cabRun||mobility!=='car'||job.car!==selected){cancel('仕事を中止しました');return}
  job.seconds-=dt;
  if(job.seconds<=0){cancel('時間切れです');return}
  hold=!elevated&&!under&&distance(objective())<=10&&v<.65?hold+dt:0;
  if(hold<1)return;
  hold=0;job.index++;
  if(job.index<job.stops.length){navigate(objective());return}
  const reward=Math.round(job.pay*(job.damage?1-job.damage:1.2));
  state.cash+=reward;state.completed++;save();
  cancel('完了　'+(job.damage?'':'無事故ボーナス込み　')+'+'+yen(reward))
 }
 function apartment(){
  const inside=room?.type==='shop'&&room.id===3;
  const options=inside?[
   [night?'朝まで休む':'夜まで休む',()=>{$('night').click();save();message('休憩しました')}],
   ['今の車を愛車に登録',()=>{state.favorite=selected;save();apartment()}],
   ['自宅のガレージで改造',()=>{exitRoom();returnToCar();enterGarage();setStudio(true)}]
  ]:[['自宅まで案内',()=>navigate(home)]];
  if(inside&&Number.isInteger(state.favorite)&&state.favorite>=0&&state.favorite<garageCount()){
   options.push(['愛車に乗る　'+fleet[state.favorite][1],()=>{exitRoom();returnToCar();choose(state.favorite);depart()}])
  }
  showGuide('宵凪の自宅',yen(state.cash)+'　｜　仕事 '+state.completed+' 件完了'+(inside?'':'　玄関まで歩いて X で入室。')+(persistent?'':'　この端末では保存できません。'),options)
 }
 const modes=['自動','晴れ','曇り','雨','濃霧'];
 let weatherTime=0,rain=0,mist=0,cloud=0;
 function weather(){return state.weather==='自動'?['晴れ','曇り','雨','曇り','濃霧'][Math.floor(weatherTime/150)%5]:state.weather}
 function forecast(){
  showGuide('天気　'+weather(),'自動では約2分半ごとに天気が変わります。雨天時はグリップと制動力が低下します。',modes.map(m=>[(m===state.weather?'✓ ':'')+m,()=>{state.weather=m;save();notify('天気　'+m)}]))
 }
 function purchase(id){
  const tier=+$(id).value,token=selected+'/'+id+'/'+tier;
  if(!tier||state.owned[token])return true;
  const [name,opts,prices]=upgrades[id],cost=prices[tier];
  if(state.cash<cost){$('workshopInfo').textContent='残高不足　あと '+yen(cost-state.cash)+' ｜ スマホの「仕事」で稼げます';return false}
  const after=tuning({...designs[selected],[id]:String(tier)});
  const preview=t=>'加速 '+Math.round(t.accel*100)+'% ・ AT上限 '+Math.round(151.2*fleet[selected][5]*t.speed)+' km/h ・ 制動 '+Math.round(t.brake*100)+'%';
  if(!confirm(name+' ／ '+opts[tier]+' を '+yen(cost)+' で購入しますか？\n現在　'+preview(tune)+'\n装着　'+preview(after)+'\n残高 '+yen(state.cash)+' → '+yen(state.cash-cost)+'\nこの車では何度でも無料で付け替えられます。'))return false;
  state.owned[token]=true;state.cash-=cost;save();return true
 }
 function parts(i){
  for(const [id,[,opts,prices]] of Object.entries(upgrades)){
   opts.forEach((name,k)=>$(id).options[k].textContent=name+(k?(state.owned[selected+'/'+id+'/'+k]?'　購入済み':'　'+yen(prices[k])):''))
  }
  const top=Math.round(42*fleet[selected][5]*tune.speed*3.6);
  const pct=n=>Math.round(n*100)+'%';
  $('workshopInfo').textContent=i===6?'純正品は無料で着脱できます。後付け品は「エアロ」で変更。':
   yen(state.cash)+'　AT上限 '+top+' km/h　制動 '+pct(tune.brake)+'　ドライ '+pct(tune.grip)+'　雨 '+pct(tune.grip*tune.wet)
 }
 let sprint=null;
 function testDrive(){
  const origin={x,z,a,under,elevated};
  depart();cityGuide.destination(null);elevated=under=false;
  x=950;z=-155;a=cam=orbit=pitchOffset=0;zoom=1;boom=8;nitro=1;
  sprint={origin,time:0,started:false,boost:false,previous:0};
  ttl=0
 }
 function backToShop(){
  if(!sprint)return;
  ({x,z,a,under,elevated}=sprint.origin);cam=a;sprint=null;
  v=vx=vz=yaw=wheel=air.lift=air.tilt=air.up=0;
  enterGarage();setStudio(true);selectParts(7)
 }
 function measure(dt){
  if(!sprint||!dt)return;
  if(mobility!=='car'||lapRun||party.racing()||abs(x-950)>10||z< -158||z>110){sprint=null;notify('試走区間を離れました');return}
  if(!sprint.started&&v<.03)return;
  sprint.started=true;sprint.time+=dt;sprint.boost||=boosting;
  const speed=v*3.6;
  if(speed>=100){
   const seconds=sprint.time-dt*clamp((speed-100)/max(.001,speed-sprint.previous),0,1);
   const category=selected+'/'+(manual?'MT':'AT')+(sprint.boost?'＋N₂O':'');
   state.records??={};
   const record=state.records[category]??Infinity;
   state.records[category]=min(record,seconds);save();
   const result=seconds.toFixed(2)+' 秒　'+(seconds<record?'自己ベスト':'ベスト '+record.toFixed(2)+' 秒');
   const returnData=sprint;sprint=null;
   showGuide('0 → 100 km/h　'+result,(manual?'MT':'AT')+(returnData.boost?' ／ ニトロ使用':'')+' ／ '+weather()+' ／ '+(z+155).toFixed(1)+' m で到達',[
    ['改造画面に戻る',()=>{sprint=returnData;backToShop()}],
    ['このまま走る',()=>{}]
   ])
  }else sprint.previous=speed
 }
 function setupMenu(){
  const actions=[];
  for(const slot of ['A','B','C']){
   const id='shiokaze.setup.1.'+selected+'.'+slot;
   let item;
   try{item=JSON.parse(localStorage.getItem(id))}catch{}
   actions.push([slot+'　'+(item?'現在の設定で上書き':'現在の設定を保存'),()=>{
    if(item&&!confirm('セット '+slot+' を上書きしますか？'))return;
    try{localStorage.setItem(id,JSON.stringify({design:designs[selected],speed:Math.round(42*3.6*fleet[selected][5]*tune.speed),date:new Date().toLocaleDateString('ja-JP')}));$('state').textContent=slot+' に保存しました'}
    catch{$('state').textContent='保存できませんでした'}
   }]);
   if(item?.design)actions.push([slot+'　読込 ／ '+item.speed+' km/h　'+item.date,()=>{
    if(!confirm('現在の設定をセット '+slot+' に切り替えますか？'))return;
    for(const id of customization)$(id).value=item.design[id]??defaults(selected)[id];
    saveSettings();syncSettings();selectParts(currentTab);$('state').textContent=slot+' を装着中'
   }])
  }
  showGuide('セット管理　No. '+fleet[selected][0],'外装と走行設定をこの端末に保存します。速度はATの上限目安です。',actions)
 }
 $('setups').onclick=setupMenu;
 $('timeTrial').onclick=()=>showGuide('0 → 100 km/h 計測','サーキットの直線で、発進から時速100 kmまでを測定します。AT・MT・ニトロの使用別に記録します。途中で戻るには X を押します。',[
  ['試走する',testDrive]
 ]);
 const previousSurface=surface;
 surface=28;
 for(let i=0;i<48;i++){
  const point=(j,r)=>[r*cos(j*PI/24),.2,r*sin(j*PI/24)];
  quad(point(i,8.7),point(i,9),point(i+.84,9),point(i+.84,8.7),0xffc548);
 }
 for(let j=-1;j<=1;j++){
  const y=3.3+j*.51;
  for(const sign of [-1,1])quad([0,y,0],[sign*.88,y+.49,0],[sign*.88,y+.72,0],[0,y+.23,0],0xffdc64)
 }
 const beacon=mesh();surface=previousSurface;
 function drawObjective(){
  if(!job||elevated||under)return;
  const point=objective();
  if(distance(point)<130)draw(beacon,point.x,point.z,cam,true)
 }
 function tick(dt){
  weatherTime+=dt;impactDelay-=dt;ttl-=dt;
  const now=weather(),f=1-Math.exp(-dt*.72);
  rain+=((now==='雨'?1:0)-rain)*f;
  mist+=((now==='濃霧'?1:now==='雨'?.32:0)-mist)*f;
  cloud+=((now==='晴れ'?0:now==='曇り'?.65:1)-cloud)*f;
  work(dt);measure(dt);
 }
 const atmosphere=loc('conditions'),screen=$('rainLayer'),ctx=screen.getContext('2d');
 const drops=Array.from({length:350},()=>[Math.random(),Math.random(),.45+Math.random()]);
 let lastPaint=0;
 function frame(now){
  const outside=!garage&&!room&&!cabRun&&(mobility==='car'||mobility==='walk');
  g.uniform3f(atmosphere,outside?cloud:0,outside?mist:0,outside?rain:0);
  $('cityStrip').hidden=!outside;
  screen.hidden=!outside||under||rain<.025;
  if(!screen.hidden){
   const W=innerWidth,H=innerHeight;
   if(screen.width!==W||screen.height!==H){screen.width=W;screen.height=H}
   ctx.clearRect(0,0,W,H);ctx.strokeStyle='rgba(198,228,249,'+(.41*rain)+')';ctx.beginPath();
   for(const [u,w,k] of drops){
    const X=((u+now*.000052*k)%1)*W,Y=((w+now*.00115*k)%1)*H;
    ctx.moveTo(X,Y);ctx.lineTo(X+2*k,Y+k*(10+min(24,v*.48)))
   }
   ctx.stroke()
  }
  if(!outside||now-lastPaint<100)return;
  lastPaint=now;
  $('cityMoney').textContent=yen(state.cash);
  $('cityWeather').textContent=weather();
  $('cityNote').textContent=sprint?(sprint.started?'0–100  '+sprint.time.toFixed(2)+' 秒 ｜ X で戻る':'加速で計測開始 ｜ X で戻る'):ttl>0?tip:job?objective().name+'　'+Math.ceil(job.seconds)+'秒　'+(hold?'停車中':Math.round(distance(objective()))+' m'):'';
 }
 function marker(px,pz){
  map.save();
  map.fillStyle='#79fdd3';map.fillRect(px(home.x)-3,pz(home.z)-3,6,6)
  if(job){const target=objective();map.strokeStyle='#ffde57';map.lineWidth=2;map.beginPath();map.arc(px(target.x),pz(target.z),6,0,PI*2);map.stroke()}
  map.restore()
 }
 $('workApp').onclick=jobs;$('homeApp').onclick=apartment;$('weatherApp').onclick=forecast;
 return {home,tick,frame,marker,drawObjective,backToShop,get testing(){return !!sprint},purchase,parts,apartment,cancel,collision,get rain(){return rain}}
})();
