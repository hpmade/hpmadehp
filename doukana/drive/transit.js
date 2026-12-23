'use strict';
// T1 runs in the median of the east-west avenue. Positions are in metres.
const tramZ=-192,stops=[-96,-32,21,96,160,224],stopNames=['西公園','市役所','免許センター','銀杏通り','東市場','港東'];
const tram={pos:21,index:2,dir:1,door:1,speed:0,wait:12,docked:true,lock:false};
let cabRun=null,licensed=false;
try{licensed=localStorage.getItem('city.railPermit.1')==='yes'}catch{}
const centre={x:21,z:-182};
const teal=0x008987,navy=0x203643,silver=0xb7c5ca,ivory=0xf2f0df;
function buildTramway(){
 box(21,.14,-179,15,5.1,2.3,navy);
 walls.push([21,-179,7.5,1.16]);
 for(const s of [-1,1]){
  box(21+s*4.9,.24,-180.21,4.9,3.17,.14,0x4b8191);
  for(let i=0;i<4;i++)box(21+s*(2.48+1.6*i),.24,-180.32,.1,3.23,.14,silver)
 }
 stationDoors(21,-180.34,1.52,.15);
 box(21,2.91,-182.12,6.8,.87,.14,navy);
 stationSign(21,2.96,-182.21,6.5,.76,71);
 box(21,3.32,-180.9,15.3,.19,2.4,teal);
 box(21,.15,-181.65,5,.013,2.65,teal);
 blocks.push({x:21,z:-181,m:mesh()});
 for(let u=-112;u<240;u+=16){
  box(u+8,.055,tramZ,16,.01,3.35,0x696b68);
  for(const s of [-1,1]){
   box(u+8,.066,tramZ+s*.717,16,.019,.22,navy);
   box(u+8,.086,tramZ+s*.717,16,.018,.106,silver)
  }
  box(u+8,5.48,tramZ,16,.034,.035,navy);
  if(u%32!==0){
   box(u,0,tramZ-7.55,.155,5.94,.155,navy);
   box(u,5.76,tramZ-3.48,.112,.112,8.35,navy);
   box(u,5.5,tramZ,.065,.3,.065,silver);
   walls.push([u,tramZ-7.55,.1,.1])
  }
  blocks.push({x:u+8,z:tramZ,m:mesh()})
 }
 stops.forEach((u,i)=>{
  box(u,.07,tramZ+2.57,16,.26,2.12,0xafaead);
  box(u,.34,tramZ+1.82,16,.02,.24,0xffc542);
  box(u,3.06,tramZ+2.72,12,.14,2.36,teal);
  box(u,3,tramZ+2.4,11,.055,.19,ivory);
  for(const s of [-1,1]){
   box(u+s*5.5,.33,tramZ+3.43,.12,2.76,.12,navy);
   walls.push([u+s*5.5,tramZ+3.43,.07,.07]);
   box(u+s*2.34,.33,tramZ+3.25,.16,.46,.46,navy)
  }
  box(u,.79,tramZ+3.25,5.35,.1,.52,0xae7249);
  walls.push([u,tramZ+3.25,2.7,.27]);
  box(u,2.25,tramZ+3.42,5.8,.79,.12,navy);
  for(const s of [-1,1])stationSign(u,2.29,tramZ+3.42+.08*s,4.6,.69,73+i,-s);
  box(u-6.9,.33,tramZ+3.26,.08,2.65,.08,navy);
  box(u-6.9,2.3,tramZ+3.26,1.3,.62,.13,teal);
  blocks.push({x:u,z:tramZ,m:mesh()})
 })
}
buildTramway();
function makeTram(){
 // Low-floor saloon, two bogies, folding pantograph and glazed sliding doors.
 box(0,.27,0,2.47,.14,14.8,navy);
 box(0,.41,0,2.43,.03,14.7,0x909790);
 box(0,2.92,0,2.51,.22,14.86,ivory);
 box(0,3.14,-2,2.06,.35,5,0x81919a);
 for(let i=0;i<10;i++)box(0,3.49,-4+i*.42,1.85,.03,.18,navy);
 for(const s of [-1,1]){
  box(s*.75,2.87,0,.18,.05,13.9,0xfff8dc);
  box(s*.74,2.48,0,.045,.045,9.8,silver);
  for(let j=-4;j<=4;j++){
   box(s*.74,2.2,j,.025,.28,.038,ivory);
   box(s*.74,2.15,j,.04,.052,.19,0xffbf45);
   box(s*1.155,2.56,j,.027,.16,.78,j%2?0x22768a:0xe59c4a)
  }
  for(const t of [-1,1]){
   box(s*1.17,1.25,7.35*t,.13,1.29,.14,navy);
   box(s*1.065,.55,t*4.84,.17,.023,1.38,0xffcd46);
   box(s*.84,1.4,6.87*t,.125,.065,.23,0x61b6bb)
  }
  box(s*1.22,2.52,0,.09,.41,14.7,navy);
  box(s*1.24,2.76,0,.1,.14,14.76,teal);
  for(const [z,w] of [[-6.48,1.74],[0,8.1],[6.48,1.74]]){
   box(s*1.21,.41,z,.12,.92,w,ivory);
   box(s*1.28,.5,z,.03,.42,w,teal);
   box(s*1.23,1.29,z,.12,.12,w,navy);
   const n=w>2?5:1;
   for(let j=0;j<=n;j++)box(s*1.21,1.34,z+w*(j/n-.5),.14,1.24,.109,navy)
  }
  for(let j=-3;j<=3;j++){
   box(s*.91,.46,j*.97,.56,.39,.87,0x29424e);
   box(s*.91,.85,j*.97,.6,.11,.86,teal);
   box(s*1.126,.96,j*.97,.1,.56,.86,teal)
  }
  for(const t of [-1,1]){
   box(s*.73,.44,t*3.8,.052,2.48,.052,0xfcc340);
   for(const off of [-.67,.67]){
    const z=t*4.86+off;
    for(let j=0;j<12;j++){
     const A=j*PI/6,B=A+PI/6;
     quad([s*1.03,.45,z],[s*1.03,.45+.35*cos(A),z+.35*sin(A)],[s*1.03,.45+.35*cos(B),z+.35*sin(B)],[s*1.03,.45,z],0x22272b)
    }
   }
   box(s*.84,.91,t*7.46,.45,.15,.07,t>0?0xfff5cc:0xda4336)
  }
  box(0,.43,s*7.38,2.46,.84,.14,teal);
  box(0,1.27,s*7.38,2.48,.13,.14,navy);
  box(0,2.46,s*7.38,2.48,.48,.14,navy);
  stationSign(0,2.51,s*7.47,2.3,.36,72,-s);
  box(0,1.15,s*6.92,1.98,.26,.59,navy);
  for(const [y,z,Y,Z] of [[3.14,1.5,4.31,3.3],[4.31,3.3,5.43,2]]){
   const x=s*.44;quad([x,y,z],[x,y,z+.1],[x,Y,Z+.1],[x,Y,Z],navy)
  }
 }
 box(0,5.43,2,1.84,.065,.12,navy);
 const body=mesh();
 box(0,.42,0,.08,.94,.75,teal);box(0,2.44,0,.08,.13,.75,navy);
 for(const s of [-1,1])box(0,1.36,s*.345,.08,1.08,.06,navy);
 return {body,leaf:mesh()}
}
const streetcar=makeTram();
function drawTram(){
 draw(streetcar.body,tram.pos,tramZ,PI/2);
 for(const side of [-1,1])for(const door of [-4.83,4.83])for(const s of [-1,1]){
  const gap=side>0?tram.door:0;
  draw(streetcar.leaf,tram.pos+door+s*(.38+.82*gap),tramZ+side*(1.245+.1*gap),PI/2)
 }
}
function tramContact(X,Z,off){
 if(under||air.lift>3||abs(X-tram.pos)>8.6||abs(Z-tramZ)>2.45)return false;
 const u=X-tram.pos,w=Z-tramZ;
 if(off===undefined)return abs(u)<7.8&&abs(w)<1.65;
 const dx=7.49+bodyRadius(selected)-abs(u),dz=1.30+bodyRadius(selected)-abs(w);
 if(min(dx,dz)<=0)return false;
 if(dx<dz)hit(Math.sign(u)||1,0,dx,off);else hit(0,Math.sign(w)||1,dz,off);
 return true
}
const streetModels=new Map();
function drawStreetTraffic(X,Z,far){
 const old=under;
 g.uniform1f(patternLoc,0);g.uniform2f(roll,1,0);
 for(const t of traffic){
  const d=hypot(t.x-X,t.z-Z);
  if(d>far)continue;
  under=t.stationary?t.under:abs(t.x-64)<8&&abs(t.z)<56;
  if(d>105&&t.model<bikeStart){draw(t.model===50?patrolTraffic:cars[t.model%4],t.x,t.z,t.angle,true,t);continue}
  if(!streetModels.has(t.model))streetModels.set(t.model,fastback(t.model));
  rgb(baseLoc,designs[t.model].paint);g.uniform1f(lightLoc,t.wait>0?1:0);
  draw(streetModels.get(t.model),t.x,t.z,t.angle,true,t)
 }
 under=old;rgb(baseLoc,designs[selected].paint);g.uniform1f(patternLoc,Number(designs[selected].pattern));g.uniform1f(lightLoc,brakeGlow)
}
function takeVehicle(t){
 if(!traffic.includes(t)||t.lift>.1)return;
 traffic.splice(traffic.indexOf(t),1);
 traffic.push({...parked,angle:parked.a,model:selected,stationary:true,lift:0,tilt:0,wait:0,dx:0,dz:0,speed:0});
 parked=null;x=t.x;z=t.z;cam=a=t.angle;under=t.stationary?t.under:abs(x-64)<8&&abs(z)<56;
 choose(t.model);depart();message(fleet[selected][1]+' に乗りました')
}
function transitMap(px,pz){
 map.fillStyle='#ff81ba';map.fillRect(px(-96),pz(tramZ)-1,px(224)-px(-96),2);
 for(const u of stops)map.fillRect(px(u)-2,pz(tramZ)-2,4,4);
 map.fillStyle='#fff';map.fillRect(px(tram.pos)-3,pz(tramZ)-3,6,6);
 map.fillStyle='#92ffe3';map.fillText('免許',px(centre.x)-8,pz(centre.z)-3)
}

const guidePanel=$('transitPanel');
function showGuide(title,copy,options){
 clearInputs();footSpeed=0;
 $('guideTitle').textContent=title;$('guideCopy').textContent=copy;
 $('guideOptions').replaceChildren();
 for(const [label,fn] of options){
  const b=document.createElement('button');b.textContent=label;
  b.onclick=()=>{guidePanel.close();fn()};$('guideOptions').append(b)
 }
 if(!guidePanel.open)guidePanel.showModal()
}
$('endGuide').onclick=()=>guidePanel.close();
guidePanel.onclose=()=>{clearInputs();if(!guidePanel.open)canvas.focus()};
guidePanel.onkeydown=e=>e.stopPropagation();
const exam=[
 ['ドアが開いているときは？','乗降を確認して閉めてから発車','すぐに加速',0],
 ['停留所に近づいたら？','最後まで加速する','早めに減速して停止位置を確認',1],
 ['進路に障害物を発見したら？','非常ブレーキをかける','そのまま進む',0]
];
function testPermit(i=0){
 if(i===exam.length){
  licensed=true;
  let note='免許をこのブラウザに保存しました。';
  try{localStorage.setItem('city.railPermit.1','yes')}catch{note='保存できないため、今回のプレイ中のみ有効です。'}
  showGuide('合格　鉄道運転免許',note+'\n全路線で運転できます。',[['運転する路線を選ぶ',dispatchMenu]]);return
 }
 const [q,A,B,answer]=exam[i];
 showGuide('運転免許試験　'+(i+1)+' / 3',q,[A,B].map((text,j)=>[text,()=>j===answer?testPermit(i+1):
  showGuide('安全確認',exam[i][answer+1]+'のが正解です。',[['もう一度挑戦',()=>testPermit()]])]))
}
function dispatchMenu(){
 if(!licensed){
  showGuide('鉄道ライセンスセンター','3問に全問正解すると、路面電車・環状線・新幹線・地下鉄の運転免許を発行します。\n乗客としての利用は免許不要です。',[['試験を受ける',()=>testPermit()]]);return
 }
 showGuide('乗務受付　免許取得済み','始発地点に移動して運転します。\n'+(document.body.classList.contains('touch')?'マスコンを下へ引くと加速、切で惰行、上へ押すと制動。最上段は非常制動。指を離しても段は変わりません。':'↑ 加速　↓ ブレーキ　Space 非常制動')+'\n停止位置の前後3 m以内に手動で停車。ドアが開いたら X で乗務終了。制限速度を10％以上超過するか、超過が3秒続くと脱線します。',[
  ['T1　潮風市電 ｜ 免許センター発',()=>beginRun(null,2,true)],
  ...railLines.map(l=>[l.name+' ｜ '+(l.metro?stations[l.stops[0]].name:'潮風中央')+'発',()=>beginRun(l,l.stops?.[0]??0,true)])
 ])
}
function goOnFoot(X,Z,A){
 if(mobility==='car'){
  if(abs(z-tramZ)<3.8&&x>-110&&x<240){message('線路から車を移動してください');return}
  party.cancelRace();parked={x,z,a,under,driver,elevated};elevated=false;air.lift=air.up=air.tilt=0
 }
 room=null;under=false;driver=true;x=X;z=Z;cam=a=A;
 setMobility('walk');hud()
}
$('guide').onclick=()=>{
 if(garage||paused||room||cabRun)return;
 showGuide('交通案内','行き先を選ぶと徒歩で移動します。車は元の場所に残ります。\n黄色のボタンか X で表示中の操作を実行。街の車は近づいて呼び止められます。',[
  ['鉄道ライセンスセンター　'+(licensed?'乗務受付':'免許試験'),()=>{goOnFoot(21,-185,0);pitchOffset=-.29}],
  ['路面電車　免許センター電停',()=>goOnFoot(25.8,-187.6,PI)],
  ['環状線・新幹線・地下鉄港南線　潮風中央駅',()=>goOnFoot(0,645,0)],
  ['宵凪一番街　スクランブル交差点',()=>goOnFoot(54,438,PI/4)],
  ['地下鉄3路線　中央広場駅',()=>goOnFoot(9.5,9.3,0)]
 ])
};
function tramStopMenu(i){
 const here=tram.index===i&&tram.docked&&tram.door>.93;
 const options=[['全鉄道路線図',()=>{
  networkTexture({name:stopNames[i]});g.bindTexture(g.TEXTURE_2D,trimTex);
  $('liveTrains').textContent='T1　潮風市電　'+stopNames.join(' → ');$('networkDialog').showModal()
 }]];
 if(here){
  options.push(['乗客として乗る',()=>beginRun(null,i,false)]);
  if(licensed)options.push(['運転台に入る',()=>beginRun(null,i,true)])
 }else options.push(['次の電車を待って乗る',()=>{waitingStop=i;message('この停留所でお待ちください')}]);
 showGuide('T1　'+stopNames[i],(here?'停車中':'次は '+stopNames[tram.index+(tram.docked?0:tram.dir)])+'　｜　'+(tram.dir>0?'港東':'西公園')+'方面\n'+stopNames.join(' → ')+(licensed?'':'\n運転免許は「交通案内」から免許センターへ。'),options)
}
let waitingStop=-1;
function streetTargets(){
 const list=[];
 function add(d,limit,label,fn){if(d<limit)list.push({d,label,fn})}
 if(!under){
  add(hypot(x-centre.x,z-centre.z),3.9,licensed?'乗務受付':'免許を取る',dispatchMenu);
  stops.forEach((u,i)=>add(hypot(max(0,abs(x-u)-6),z-tramZ-2.4),3.6,stopNames[i]+'電停',()=>tramStopMenu(i)));
  const shop=nearestVenue(),l=nearbyLoop(),n=nearestStation();
  if(shop)add(shop.dist,3.6,shop.name+'に入る',()=>enterRoom('shop',shop.id));
  add(l.d,6,loopNames[l.i].split(' ')[0]+'に入る',()=>{enterRoom('loop',l.i);room.side=l.side});
  add(n.d,4.2,stations[n.i].name+'駅に入る',()=>enterRoom('metro',n.i))
 }
 if(parked&&under===parked.under)add(hypot(x-parked.x,z-parked.z),4.5,'自分の車に乗る',returnToCar);
 for(const t of traffic){
  if((t.stationary?t.under:abs(t.x-64)<8&&abs(t.z)<56)!==under||t.lift>.1)continue;
  const d=carDistance(x,z,t.x,t.z,t.angle);
  if(d<5.8&&!t.stationary)t.wait=max(t.wait,.9);
  add(d,4.3,fleet[t.model][1]+'に乗る',()=>takeVehicle(t))
 }
 return list.sort((a,b)=>a.d-b.d)
}
function streetPrompt(){
 const targets=streetTargets(),nearest=targets[0];
 $('gear').textContent='歩';$('rpm').textContent=keys.Space?'走る':'徒歩';$('tach').style.width='0%';
 $('travel').textContent='車に戻る';$('action').classList.toggle('ready',!!nearest);
 $('action').textContent=!nearest?'交通案内 X':targets.length>1?'操作を選ぶ X':nearest.label+' X';
 const n=nearestStation(),l=nearbyLoop();
 const closest=[{d:n.d,label:stations[n.i].name+'駅'},{d:l.d,label:loopNames[l.i].split(' ')[0]},
  {d:hypot(x-parked.x,z-parked.z),label:'自分の車'},...stops.map((u,i)=>({d:hypot(x-u,z-tramZ-2.4),label:stopNames[i]+'電停'})),...premises.map(b=>({d:hypot(x-b.x,z-b.z),label:b.name}))].sort((a,b)=>a.d-b.d)[0];
 $('goal').textContent=noticeTime>0?notice:waitingStop>=0?'市電の到着待ち　離れると取消':nearest?'X　'+targets.map(t=>t.label).join(' ／ '):closest.label+'　'+Math.round(closest.d)+' m';
 $('hint').textContent=nearest?'黄色のボタンまたは X で操作':'WASD 移動　Space 走る　車・駅・店に近づいて X'
}
function streetAction(){
 const choices=streetTargets();
 if(!choices.length){$('guide').click();return}
 if(choices.length===1){choices[0].fn();return}
 showGuide('操作を選ぶ','近くにあるもの',choices.map(t=>[t.label+'　'+t.d.toFixed(1)+' m',t.fn]))
}
// Manual trains have no speed governor or target-position braking.
const stopZone=3,railPivot=loc('railPivot'),railMotion=loc('railMotion');
let railCrash=null;
function checkRailSpeed(r,limit,dt){
 const ratio=r.speed*3.6/limit;
 r.overTime=ratio>1?(r.overTime||0)+dt:0;
 if(ratio>=1.1||r.overTime>=3){
  railFailure(r,'速度超過による脱線',true);return true
 }
 return false
}
function railNotice(r,limit,label,gap){
 const fast=r.speed*3.6>limit;
 document.body.classList.toggle('overspeed',fast);
 if(fast)return '速度超過！　制限 '+limit+' km/h　直ちに減速';
 if(noticeTime>0)return notice;
 if(abs(gap)<=stopZone&&r.speed>0)return label+'　停止範囲内　ブレーキ';
 return label+'　'+Math.ceil(abs(gap))+' m　制限 '+limit+' km/h'
}
function railFailure(r,reason,fatal){
 if(railCrash)return;
 const speed=Math.round(r.speed*3.6),line=r.line||null;
 railCrash={line,reason,fatal,speed,age:0,index:line?.metro?metroStops[station].id:r.index,dir:r.dir};
 railView=true;orbit=pitchOffset=0;clearInputs();document.body.classList.add('derailed');
 r.speed=0;audioUpdate()
}
function advanceRailCrash(dt){
 const c=railCrash;
 c.age+=dt;
 if(c.age<(c.fatal?1.65:.25)||$('railResult').open)return;
 $('incidentType').textContent=c.fatal?'GAME OVER':'乗務終了';
 $('incidentTitle').textContent=c.fatal?'脱線事故で死亡':'終点をオーバーラン';
 $('incidentDetail').textContent=(c.line?.name||'潮風市電')+'　'+c.speed+' km/h\n'+c.reason;
 $('railResult').showModal()
}
function animateDerailment(X,Z,angle){
 if(!railCrash?.fatal)return;
 const t=clamp(railCrash.age/1.45,0,1),f=t*t*(3-2*t);
 g.uniform4f(railPivot,X,Z,cos(angle),-sin(angle));
 g.uniform2f(railMotion,1.29*f+.085*sin(t*15)*f*(1-t),1.36*f)
}
function resetRailPose(){g.uniform2f(railMotion,0,0)}
$('railResult').oncancel=e=>e.preventDefault();
function recoverRail(retry){
 const {line,index,dir}=railCrash;
 railCrash=null;cabRun=null;railView=false;resetRailPose();clearInputs();
 $('railResult').close();document.body.classList.remove('derailed','overspeed');
 if(!line)Object.assign(tram,{manual:false,index,pos:stops[index],dir,door:1,docked:true,departing:false,wait:8,speed:0});
 if(retry)beginRun(line,index,true,dir);
 else if(line){enterRailHall(line.metro?'metro':'loop',index,true);x=line.u}
 else goOnFoot(stops[index]+4.8,tramZ+2.35,PI);
 canvas.focus()
}
$('retryRail').onclick=()=>recoverRail(true);
$('leaveRail').onclick=()=>recoverRail(false);
function beginRun(line,index,manualRun,dir=1){
 if(manualRun&&!licensed){message('交通案内 → 免許センターで免許を取得してください');return}
 if(!line&&!manualRun&&(!tram.docked||tram.index!==index||tram.door<.93)){waitingStop=index;return}
 room=null;passenger=null;railView=false;under=false;waitingStop=-1;noticeTime=0;
 setMobility('train');$('reset').hidden=true;
 if(line?.metro){
  metroName=line.name;train.line=line;
  let km=0;
  metroStops=line.stops.map((id,i)=>{
   const S=stations[id],prev=stations[line.stops[i-1]];
   if(prev)km+=Math.ceil(hypot(S.x-prev.x,S.z-prev.z)/48)*48+288;
   return {...S,id,km:line===railLines[3]?S.km:km}
  });
  station=line.stops.indexOf(index);
  if(!metroStops[station+dir])dir*=-1;
  Object.assign(train,{overTime:0,pos:metroStops[station].km,speed:0,dir,docked:true,lock:false,departing:false,door:1});return
 }
 if(!line&&manualRun)Object.assign(tram,{pos:stops[index],index,dir:index===stops.length-1?-1:index===0?1:tram.dir,speed:0,door:1,docked:true,wait:10,lock:false});
 cabRun=line?{line,index,pos:index*loopLength/8,dir:line.dir,door:1,docked:true,speed:0,lock:false,manual:true,remaining:0}:tram;
 cabRun.overTime=0;cabRun.manual=manualRun;syncPad();cabRun.departing=false;
 $('railStyle').hidden=true;
 if(!line&&!manualRun)tram.wait=5
}
function endRun(){
 const r=cabRun;
 if(!r.docked||r.door<.94||r.departing)return;
 cabRun=null;r.manual=false;r.wait=8;railView=false;
 if(r.line){enterRailHall('loop',r.index,true);x=r.line.u;return}
 goOnFoot(r.pos+4.8,tramZ+2.35,PI)
}
function driveService(r,dt){
 const auto=!r.manual,{power,brake,emergency}=railInput();
 const line=r.line,bullet=line?.bullet;
 if(r.docked){
  if(!power)r.lock=false;
  if(!r.departing){
   r.door=min(1,r.door+dt*.95);
   if(r.door<1)return;
   if(auto){if((r.wait-=dt)>0)return}
   else if(!power||r.lock||brake||emergency)return;
   r.departing=true
  }
  r.door=max(0,r.door-dt*.9);
  if(r.door>0)return;
  r.docked=r.departing=false;
  r.next=line?(r.index+(bullet?4:r.dir)+8)%8:r.index+r.dir;
  r.remaining=line?loopLength/(bullet?2:8)+(r.index*loopLength/8-r.pos)*r.dir:abs(stops[r.next]-r.pos);
  if(line)r.remaining-=Math.round((r.remaining-loopLength/(bullet?2:8))/loopLength)*loopLength
 }
 const accel=bullet?1.28:line?1.07:1.32,decel=bullet?1.42:1.21;
 const limit=bullet?66.67:line?26.39:11.11;
 const force=auto?accel:emergency?-2.6:brake?-decel*brake:power?accel*power:-.047;
 if(!auto){
  r.speed=max(0,r.speed+force*dt);
  if(checkRailSpeed(r,bullet?240:line?95:40,dt))return;
  r.pos+=r.dir*r.speed*dt;
  r.remaining-=r.speed*dt;
  if(!r.speed&&abs(r.remaining)<=stopZone){
   r.index=r.next;r.docked=true;r.door=0;r.lock=true;r.remaining=0;
   if(!line&&(r.index===0||r.index===stops.length-1))r.dir*=-1
  }else if(r.remaining< -stopZone){
   r.index=r.next;
   if(!line&&(r.index===0||r.index===stops.length-1)){
    r.index-=r.dir;railFailure(r,'終点の停止位置を通過',false);return
   }
   message((line?loopNames[r.index].split(' ')[0]:stopNames[r.index])+' を通過しました');
   r.next=line?(r.index+(bullet?4:r.dir)+8)%8:r.index+r.dir;
   r.remaining+=line?loopLength/(bullet?2:8):abs(stops[r.next]-stops[r.index])
  }
  return
 }
 r.speed=clamp(r.speed+force*dt,0,min(limit,Math.sqrt(2*decel*r.remaining)));
 // Stop short of a pedestrian or vehicle occupying the track.
 let clearance=Infinity;
 if(!line){
  function obstacle(X,Z,along,across){
   const d=(X-r.pos)*r.dir;
   if(d>0&&abs(Z-tramZ)<1.35+across)clearance=min(clearance,max(0,d-7.65-along))
  }
  if(!room&&!cabRun&&mobility==='walk')obstacle(x,z,.38,.38);
  if(mobility==='car')obstacle(x,z,1+1.35*abs(sin(a)),1+1.35*abs(cos(a)));
  if(parked)obstacle(parked.x,parked.z,1+1.35*abs(sin(parked.a)),1+1.35*abs(cos(parked.a)));
  for(const t of traffic)if(abs(t.z-tramZ)<4&&abs(t.x-r.pos)<32)
   obstacle(t.x,t.z,1+1.35*abs(sin(t.angle)),1+1.35*abs(cos(t.angle)));
  r.speed=min(r.speed,Math.sqrt(5*clearance))
 }
 const step=min(r.remaining,r.speed*dt,clearance);
 r.pos+=r.dir*step;r.remaining-=step;
 if(r.remaining<.12){
  r.index=r.next;r.pos=line?r.index*loopLength/8:stops[r.index];r.speed=r.remaining=0;
  r.docked=true;r.wait=8;r.lock=true;
  if(!line&&(r.index===0||r.index===stops.length-1))r.dir*=-1
 }
}
function transitTick(dt){
 driveService(tram,dt);
 if(waitingStop>=0){
  if(mobility!=='walk'||room||hypot(x-stops[waitingStop],z-tramZ)>10)waitingStop=-1;
  else if(tram.index===waitingStop&&tram.docked&&tram.door>.94&&!guidePanel.open)beginRun(null,waitingStop,false)
 }
 if(cabRun?.line)driveService(cabRun,dt);
 if(cabRun===tram)moveTraffic(dt)
}

function renderRun(){
 const r=cabRun,l=r.line,dir=r.dir,external=railView,passengerView=!l&&!r.manual&&!external;
 const length=l?(l.bullet?70:40):7.4;
 const offset=l?(l.bullet?expressOffset:2.17*dir):0;
 const ahead=external?-length-19:passengerView?0:length+(l?.bullet?1:.35);
 const p=l?railPoint(r.pos+dir*ahead,offset):{x:r.pos+dir*ahead,z:tramZ,a:PI/2};
 const heading=p.a+(dir<0?PI:0)+(external?.32:0)+orbit;
 const S=sin(heading),C=cos(heading),tilt=pitchOffset+(external?.24:.055),aspect=canvas.width/canvas.height;
 const X=p.x-(external?7:0)*cos(p.a)*dir,Z=p.z+(external?7:0)*sin(p.a)*dir;
 const floor=l?(l.bullet?19.04:10.22):0;
 if(night){
  const front=l?railPoint(r.pos+dir*length,offset):{x:r.pos+dir*length,z:tramZ,a:PI/2};
  g.uniform4f(headlampLoc,front.x,front.z,dir*sin(front.a),dir*cos(front.a))
 }
 const Y=elevation(X)+floor+(external?8.1:passengerView?1.68:1.97);
 g.clear(g.COLOR_BUFFER_BIT|g.DEPTH_BUFFER_BIT);
 g.uniform4f(eye,X,Y,Z,420);g.uniform2f(pitch,cos(tilt),sin(tilt));g.uniform2f(roll,1,0);
 g.uniform3f(view,S,C,aspect);g.uniform4f(skyView,S,C,aspect,canvas.height);g.uniform2f(skyPitch,cos(tilt),sin(tilt));
 g.uniform1f(tideLoc,railwayClock);g.disable(g.DEPTH_TEST);draw(skyMesh);g.enable(g.DEPTH_TEST);
 draw(ground);draw(coast);
 for(const b of blocks)if(b.always||hypot(b.x-X,b.z-Z)<465)draw(b.m);
 drawLoopTrains(0,420,X,Z);
 if(l){
  g.uniform1f(floorLoc,floor);drawConsist(l,0,0,r.door,true,r.pos,!!railCrash);g.uniform1f(floorLoc,0)
 }else{
  drawStreetTraffic(X,Z,260);if(night&&passengerView)g.uniform1f(nightLoc,.16);
  if(railCrash)animateDerailment(tram.pos,tramZ,PI/2);
  drawTram();resetRailPose();
  if(parked)draw(player,parked.x,parked.z,parked.a,true)
 }
 const name=i=>l?loopNames[i].split(' ')[0]:stopNames[i];
 const state=r.docked?(r.departing?'閉扉中':r.door<.94?'開扉中':r.lock&&r.manual?'加速解除':'停車中'):
  r.manual&&railInput().emergency?'非常制動':!r.manual?'自動運転':railInput().brake?'制動':railInput().power?'力行':'惰行';
 const kmh=Math.round(r.speed*3.6),limit=l?(l.bullet?240:95):40;
 $('goal').textContent=r.manual&&!r.docked?railNotice(r,limit,'次は '+name(r.next),r.remaining):(l?l.name:'T1 潮風市電')+'　'+(r.docked?name(r.index):'次は '+name(r.next)+'　'+Math.ceil(r.remaining)+' m');
 $('gear').textContent=state;$('speed').textContent=kmh;$('rpm').textContent='制限 '+limit+' km/h';
 $('tach').style.width=kmh/limit*100+'%';
 $('action').disabled=!r.docked||r.door<.94||r.departing;
 $('action').classList.toggle('ready',!$('action').disabled);
 $('action').textContent=$('action').disabled?'停車後に降車':r.manual?'乗務終了 X':'降車 X';
 $('camera').textContent=external?(r.manual?'運転台 C':'客室 C'):'車外 C';
 $('cab').hidden=external||!r.manual;
 $('cabRead').textContent=state+'　'+kmh+' km/h'+(document.body.classList.contains('touch')?'':'　↑ 力行　↓ 制動　Space 非常');
 $('needle').style.transform='rotate('+(-116+kmh/limit*232)+'deg)';
 map.fillStyle='#122a3b';map.fillRect(0,0,200,200);
 const px=u=>100+u*.12,pz=w=>100-w*.12;
 if(l){drawLoopMap(px,pz);const q=railPoint(r.pos,offset);map.fillStyle='#ff694a';map.fillRect(px(q.x)-4,pz(q.z)-4,8,8)}
 else{
  map.fillStyle='#60dac9';map.fillRect(25,17,3,166);map.font='bold 13px '+cityFont;
  stops.forEach((u,i)=>{const v=183-(u+96)*.52;map.fillStyle='#eef6f4';map.fillRect(22,v-3,9,6);map.fillText(stopNames[i],40,v+4)});
  map.fillStyle='#ff9d4c';map.fillRect(19,177-(r.pos+96)*.52,15,12)
 }
 audioUpdate()
}
