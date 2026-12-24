'use strict';
const party=(()=>{
 const panel=$('lobby'),button=$('party'),form=$('joinRoom'),status=$('joinStatus');
 const peers=new Map(),models=new Map();
 let session=null,offset=null,connected=false;
 function scene(){
  if(garage)return 'garage';
  if(room)return room.type+room.id+(passenger?'/'+passenger.line.number:'');
  return mobility==='train'||mobility==='platform'?'cab':'street'
 }
 function snapshot(){
  return {scene:scene(),x,z,a,walk:mobility==='walk',car:selected,paint:designs[selected].paint,
   brake:brakeGlow,deck:elevated,under,lift:air.lift,steps,gait,run:runBlend,name:session.name,chat:outbox,race:race&&{course:race.course,start:race.start,progress:race.progress,finish:race.finish}}
 }
 function updateUI(){
  const active=!!session;
  if(!connected){
   setChatMode(false);
   $('chatOpen').classList.remove('unread')
  }
  $('chatForm').hidden=!connected;form.hidden=active;$('leaveRoom').hidden=!active;
  button.textContent=!active?'オンライン':connected?'●  '+(1+peers.size)+' / 8 人':'接続中…';
  button.classList.toggle('live',connected);
  $('members').textContent=active?[session.name+'（自分）',...[...peers.values()].map(p=>{
   const label=p.scene==='garage'?'車種選択':p.scene==='cab'?'運転台':p.scene===scene()?Math.round(hypot(p.x-x,p.z-z))+' m':p.scene==='street'?'街':p.scene.startsWith('shop')?'店内':'駅・列車';
   return p.name+'　'+label
  })].join('\n'):''
 }
 const lan=document.documentElement.dataset.relay==='lan';
 $('p2pActions').hidden=$('privacy').hidden=lan;$('lanJoin').hidden=!lan;
 function remember(p){
  for(const item of p.chat||[])receive(p.name,item);
  const old=peers.get(p.slot);
  const snap=!old||old.scene!==p.scene||hypot(old.x-p.x,old.z-p.z)>24;
  peers.set(p.slot,{...p,X:snap?p.x:old.X,Z:snap?p.z:old.Z,A:snap?p.a:old.A,phase:snap?p.steps:old.phase})
 }
 // Accept only the fields used by the renderer, including when the host relays a guest.
 function readState(p,slot){
  if(!p||!Number.isInteger(slot)||slot<0||slot>7||typeof p.name!=='string'||!p.name.length||p.name.length>12||
     typeof p.scene!=='string'||!/^(street|garage|cab|(?:shop|loop|metro)[0-7](?:\/[1-3])?)$/.test(p.scene)||
     !Number.isInteger(p.car)||!fleet[p.car]||typeof p.paint!=='string'||!/^#[0-9a-f]{6}$/i.test(p.paint))return;
  const result={slot,name:p.name,scene:p.scene,paint:p.paint,car:p.car,walk:!!p.walk,deck:!!p.deck,under:!!p.under};
  for(const [field,limit] of Object.entries({x:3000,z:3000,a:1e6,lift:200,steps:1e12,gait:3,brake:5})){
   if(!Number.isFinite(p[field])||abs(p[field])>limit)return;
   result[field]=p[field]
  }
  result.chat=Array.isArray(p.chat)?p.chat.slice(-4).filter(m=>typeof m?.id==='string'&&/^[a-f0-9]{12}-[0-9]{1,12}$/.test(m.id)&&typeof m.text==='string'&&m.text.length<=90&&!/[\x00-\x1f]/.test(m.text)).map(({id,text})=>({id,text})):[];
  if(p.race){
   const {course,start,progress,finish}=p.race;
   if(Number.isInteger(course)&&courses[course]&&[start,progress,finish].every(v=>Number.isFinite(v)&&abs(v)<1e9))result.race={course,start,progress,finish}
  }
  return result
 }
 async function browserRoom(s,host){
  const fail=msg=>{if(session===s){leave(msg);if(!panel.open){clearInputs();panel.showModal()}}};
  if(!window.Peer||!window.RTCPeerConnection||!window.crypto?.subtle)return fail('HTTPSまたは手元のHTMLを、WebRTC対応ブラウザで開いてください。');
  const digest=async label=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',
    new TextEncoder().encode('shiokaze-v1/'+label+'/'+s.code))),v=>v.toString(16).padStart(2,'0')).join('');
  const [id,proof]=await Promise.all([digest('room'),digest('entry')]);
  if(session!==s)return;
  const target='shiokaze-'+id,links=new Map();
  const peer=s.peer=new Peer(host?target:'guest-'+s.key,{secure:true,debug:0});
  function send(c,msg){
   if(c.open&&c.dataChannel?.bufferedAmount<65536)c.send(msg)
  }
  function start(slot){
   clearTimeout(s.timeout);s.slot=slot;connected=true;
   if(garage&&x===-3.5&&z===0)z=-7*slot;
   status.textContent=host?'部屋を作りました。友達が遊んでいる間はこのタブを開いておいてください。':'友達の部屋に入りました。閉じるとゲームに戻ります。';
   if(host)$('invite').textContent=location.protocol==='file:'?'友達も同じ版のHTMLを開き、同じ合言葉で「友達の部屋に入る」を選びます。':'参加用URL\n'+location.href.split('#')[0];
   updateUI()
  }
  function broadcast(){
   if(session!==s)return;
   const states=[{...snapshot(),slot:0}];
   for(const link of links.values())if(link.state)states.push(link.state);
   for(const [c,link] of links){
    if(performance.now()-link.seen>20000){c.close();continue}
    send(c,{slot:link.slot,clock:clock(),states:states.filter(p=>p.slot!==link.slot)})
   }
   updateUI()
  }
  s.timeout=setTimeout(()=>fail('接続がタイムアウトしました。通信環境と部屋の状態を確認してください。'),23000);
  peer.on('error',err=>{
   if(session!==s)return;
   if(host&&connected&&['peer-unavailable','webrtc'].includes(err.type))return;
   fail(({'unavailable-id':'この合言葉は使用中です。別の合言葉を選ぶか、友達の部屋に入ってください。',
    'peer-unavailable':'部屋が見つかりません。先に友達が部屋を作ったか、合言葉が同じか確認してください。'})[err.type]||'通信サービスに接続できません。時間をおいて再度お試しください。')
  });
  peer.on('disconnected',()=>{if(session===s&&!peer.destroyed)fail('接続サービスとの通信が切れました。もう一度入室してください。')});
  peer.on('connection',c=>{
   if(!host||session!==s||c.serialization!=='json'){c.close();return}
   const deadline=setTimeout(()=>{if(!links.has(c))c.close()},10000);
   const drop=()=>{
    clearTimeout(deadline);
    const link=links.get(c);if(!link||s!==session)return;
    links.delete(c);peers.delete(link.slot);updateUI()
   };
   c.on('error',drop);c.on('close',drop);
   c.on('data',data=>{
    if(session!==s)return;
    let link=links.get(c);
    if(!link){
     if(data?.proof!==proof){c.close();return}
     if(links.size>=7){send(c,{full:true});setTimeout(()=>c.close(),500);return}
     const slot=[1,2,3,4,5,6,7].find(i=>![...links.values()].some(v=>v.slot===i));
     link={slot,seen:performance.now()};links.set(c,link);clearTimeout(deadline);broadcast();return
    }
    const state=readState(data,link.slot);
    if(state){link.state=state;link.seen=performance.now();remember(state)}
   })
  });
  peer.on('open',()=>{
   if(session!==s)return;
   if(host){offset=railwayClock-performance.now()/1000;start(0);s.timer=setInterval(broadcast,85);return}
   const c=peer.connect(target,{serialization:'json',reliable:true});
   let seen=performance.now();
   c.on('open',()=>send(c,{proof}));
   c.on('close',()=>fail('主催者が部屋を閉じたか、接続が切れました。'));
   c.on('error',()=>fail('友達との通信が切れました。'));
   c.on('data',data=>{
    if(s!==session)return;
    if(data?.full)return fail('この部屋は満員です。定員は8人です。');
    if(!Array.isArray(data?.states)||data.states.length>7||!Number.isInteger(data.slot)||data.slot<1||data.slot>7||
      !Number.isFinite(data.clock)||data.clock<0||data.clock>1e9)return;
    seen=performance.now();offset=data.clock-seen/1000;
    const ids=new Set();
    for(const raw of data.states){
     const p=readState(raw,raw?.slot);if(!p||p.slot===data.slot)continue;
     ids.add(p.slot);remember(p)
    }
    for(const i of peers.keys())if(!ids.has(i))peers.delete(i);
    if(!connected){
     start(data.slot);
     s.timer=setInterval(()=>{
      if(session!==s)return;
      if(performance.now()-seen>20000)return fail('主催者と通信できなくなりました。');
      send(c,snapshot())
     },85);
     send(c,snapshot())
    }
    updateUI()
   })
  })
 }
 function leave(msg='退出しました'){
  const prev=session;session=null;
  if(prev){
   clearTimeout(prev.timer);prev.controller?.abort();
   clearTimeout(prev.timeout);prev.peer?.destroy();
   if(lan)fetch('/sync',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({code:prev.code,key:prev.key,leave:true}),keepalive:true}).catch(()=>{})
  }
  history.length=outbox.length=0;seenChat.clear();$('chatLog').textContent=$('chatFeed').textContent=$('chatText').value='';cancelRace();clearLabels();
  $('invite').textContent='';session=null;connected=false;offset=null;peers.clear();
  status.textContent=msg;updateUI()
 }
 async function poll(s){
  if(s!==session)return;
  const start=performance.now(),controller=s.controller=new AbortController();
  const timeout=setTimeout(()=>controller.abort(),4000);
  try{
   const res=await fetch('/sync',{method:'POST',headers:{'Content-Type':'application/json'},signal:controller.signal,
    body:JSON.stringify({key:s.key,code:s.code,state:snapshot()})});
   if(s!==session)return;
   if(res.status===409)return leave('この部屋は満員です。定員は8人です。');
   if(!res.ok)throw Error();
   const data=await res.json();
   if(s!==session)return;
   const now=performance.now(),estimate=data.clock-(now+start)/2000;
   offset=offset===null?estimate:offset*.92+estimate*.08;
   const ids=new Set(data.peers.map(p=>p.slot));
   for(const i of peers.keys())if(!ids.has(i))peers.delete(i);
   s.slot=data.slot;
   for(const raw of data.peers){const p=readState(raw,raw.slot);if(p)remember(p)}
   if(!connected){
    if(garage&&x===-3.5&&z===0)z=-7*data.slot;
    const local=['localhost','127.0.0.1'].includes(location.hostname);
    status.textContent='入室しました。友達に参加用URLと合言葉を伝えてください。';
    $('invite').textContent=local?(data.links?.length?'同じWi-Fiの参加用URL\n'+data.links.join('\n'):'このURLは自分専用です。友達を招くにはオンライン起動.command を使ってください。'):'参加用URL\n'+location.origin+'/';
   }
   connected=true;s.fail=0;updateUI()
  }catch{
   if(s!==session)return;
   if(!connected&&!s.fail)return leave('接続できません。オンライン起動.command から開いたURLを使ってください。');
   connected=false;peers.clear();s.fail++;status.textContent='通信が途切れました。再接続しています…';updateUI()
  }finally{clearTimeout(timeout)}
  if(session===s)s.timer=setTimeout(()=>poll(s),s.fail?1800:Math.max(10,(garage||paused?500:85)-(performance.now()-start)))
 }
 function setChatMode(chat){
  panel.classList.toggle('chatOnly',chat);
  $('partyTitle').textContent=chat?'ルームチャット':'友達と遊ぶ';
  $('closeLobby').autofocus=chat
 }
 function sizeLobby(){
  if(!panel.open)return;
  const view=window.visualViewport;
  panel.style.setProperty('--viewH',(view?.height??innerHeight)+'px');
  panel.style.setProperty('--viewTop',(view?.offsetTop??0)+'px');
  panel.classList.toggle('compact',(view?.height??innerHeight)<245)
 }
 window.visualViewport?.addEventListener('resize',sizeLobby);
 window.visualViewport?.addEventListener('scroll',sizeLobby);
 $('chatOpen').onclick=()=>openLobby(connected);
 button.onclick=()=>openLobby(false);
 function openLobby(chat){
  setChatMode(chat);
  $('chatOpen').classList.remove('unread');
  clearInputs();panel.showModal();sizeLobby();
  $('chatLog').scrollTop=$('chatLog').scrollHeight;
  if(!session)status.textContent=lan?'同じ合言葉の部屋がなければ、新しく作ります。':'主催者が部屋を作り、友達が同じ合言葉で参加します。最大8人です。';
 };
 panel.addEventListener('keydown',e=>e.stopPropagation());
 $('closeLobby').onclick=()=>{panel.close();button.blur()};
 $('leaveRoom').onclick=()=>leave();
 form.onsubmit=e=>{
  e.preventDefault();if(session)return;
  const name=$('nickname').value.trim(),code=$('passcode').value.trim().normalize('NFC');
  if(!name||Array.from(code).length<4){status.textContent='名前と4文字以上の合言葉を入力してください。';return}
  const key=Array.from(crypto.getRandomValues(new Uint8Array(16)),v=>v.toString(16).padStart(2,'0')).join('');
  session={name,code,key,fail:0};$('passcode').value='';
  status.textContent='接続中…';updateUI();
  const s=session;
  if(lan)poll(s);
  else browserRoom(s,e.submitter?.value!=='guest').catch(()=>{if(session===s)leave('ブラウザで通信を開始できませんでした。')})
 };

 addEventListener('pagehide',()=>{if(session)leave()});
 function frame(dt){
  raceFrame();
  if(!connected)return;
  if(offset!==null){
   const target=max(0,performance.now()/1000+offset-dt);
   // Keep riders on the same timetable without jumping back across a stop.
   if(!passenger)railwayClock=target;
   else if(Math.abs(target-railwayClock)<3)railwayClock+=clamp(target-railwayClock,-dt*.4,dt*2)
  }
  const f=1-Math.exp(-dt*16);
  for(const p of peers.values()){
   p.X+=(p.x-p.X)*f;p.Z+=(p.z-p.Z)*f;p.phase+=(p.steps-p.phase)*f;
   p.A+=Math.atan2(sin(p.a-p.A),cos(p.a-p.A))*f
  }
 }
 function render(){
  if(!connected)return;
  const place=scene(),localUnder=under;
  for(const p of peers.values()){
   if(p.scene!==place||hypot(x-p.X,z-p.Z)>(room?90:300))continue;
   under=p.under;
   if(p.walk){
    g.uniform1f(floorLoc,room?.rail?stationHeight(p.Z,p.X)+.038:room?roomLevel(p.Z):0);
    draw(footShadow,p.X,p.Z,p.A,!room);
    g.uniform2f(strideLoc,sin(p.phase)*p.gait,cos(p.phase)*p.gait);
    expression(p.slot,0,Number.isFinite(p.run)?clamp(p.run,0,1):0);
    draw(walkerMesh,p.X,p.Z,p.A,!room);neutralPose();
    g.uniform2f(strideLoc,0,0);g.uniform1f(floorLoc,0)
   }else if(!room){
    if(!models.has(p.car)){
     if(models.size>=8){const id=models.keys().next().value;g.deleteBuffer(models.get(id).buf);models.delete(id)}
     models.set(p.car,fastback(p.car))
    }
    rgb(baseLoc,p.paint);g.uniform1f(patternLoc,0);g.uniform1f(lightLoc,p.brake);
    g.uniform2f(roll,1,0);g.uniform2f(flightLoc,p.lift,0);
    draw(models.get(p.car),p.X,p.Z,p.A,true,{lift:p.lift,remote:true,deck:p.deck});
    rgb(baseLoc,designs[selected].paint);g.uniform1f(patternLoc,Number(designs[selected].pattern));g.uniform1f(lightLoc,brakeGlow)
   }
   under=localUnder
  }
 }
 function markers(px,pz){
  for(const p of peers.values())if(p.scene==='street'){
   const u=clamp(px(p.X),8,192),w=clamp(pz(p.Z),8,192);
   map.fillStyle='#54ffea';map.strokeStyle='#11273b';map.lineWidth=2;
   map.beginPath();map.arc(u,w,5,0,2*PI);map.fill();map.stroke();
   map.textAlign=u>100?'right':'left';map.strokeText(p.name,u,w-7);map.fillText(p.name,u,w-7);map.textAlign='left'
  }
 }
 const history=[],seenChat=new Set(),outbox=[],tags=[];
 let feedTimer,sequence=0,race=null;
 function receive(name,item){
  if(seenChat.has(item.id))return;
  seenChat.add(item.id);
  if(seenChat.size>512)seenChat.delete(seenChat.values().next().value);
  if(!panel.open)$('chatOpen').classList.add('unread');
  history.push(name+'　'+item.text);
  if(history.length>50)history.shift();
  const log=$('chatLog'),follow=log.scrollHeight-log.scrollTop-log.clientHeight<32;
  log.textContent=history.join('\n');
  if(follow)log.scrollTop=log.scrollHeight;
  $('chatFeed').textContent=history.slice(-3).join('\n');
  clearTimeout(feedTimer);feedTimer=setTimeout(()=>$('chatFeed').textContent='',8000)
 }
 function sendChat(text){
  if(!connected||!text)return false;
  const item={id:session.key.slice(0,12)+'-'+(++sequence),text};
  outbox.push(item);if(outbox.length>4)outbox.shift();
  receive(session.name,item);
  $('chatLog').scrollTop=$('chatLog').scrollHeight;
  return true
 }
 $('replies').onclick=e=>{
  const reply=e.target.closest('button');
  if(reply)sendChat(reply.textContent)
 };
 const input=$('chatText');
 let composing=false;
 input.oncompositionstart=()=>composing=true;
 input.oncompositionend=()=>composing=false;
 $('chatForm').onsubmit=e=>{
  e.preventDefault();
  if(!composing&&sendChat(input.value.trim().slice(0,90))){
   input.value='';input.focus()
  }
 };
 addEventListener('keydown',e=>{
  if(!blockGameKeys(e)&&e.code==='KeyT'&&!guidePanel.open&&connected&&!panel.open&&!$('racePanel').open&&!$('tickets').open&&!e.metaKey&&!e.ctrlKey){
   e.preventDefault();button.click();$('chatText').focus()
  }
 });
 function clearLabels(){for(const tag of tags)if(tag)tag.hidden=true}
 function labels(X,Y,Z,s,c,tilt,far){
  const ratio=canvas.width/canvas.height;
  for(const p of peers.values()){
   if(p.scene!=='street'||p.walk||p.under!==under)continue;
   const dx=p.X-X,dz=p.Z-Z,dy=heightAt(p.X,p.Z,p.deck)+p.lift+2.3-Y;
   const d=dx*s+dz*c,depth=d*cos(tilt)-dy*sin(tilt);
   if(depth<1||depth>min(160,far))continue;
   const u=(dx*c-dz*s)*1.55/ratio/depth,w=(dy*cos(tilt)+d*sin(tilt))*1.55/depth;
   if(abs(u)>1||abs(w)>1)continue;
   if(!tags[p.slot]){
    const tag=tags[p.slot]=document.createElement('div');tag.className='owner';$('owners').append(tag)
   }
   const tag=tags[p.slot];tag.hidden=false;tag.textContent=p.name;
   tag.style.left=(1+u)*50+'%';tag.style.top=(1-w)*50+'%'
  }
 }
 function contact(X,Z,off){
  for(const p of peers.values()){
   if(p.scene!=='street'||p.walk||p.under!==under||p.deck!==elevated||abs(p.lift-air.lift)>1.6||abs(p.X-X)>5||abs(p.Z-Z)>5)continue;
   const s=sin(p.A),c=cos(p.A),half=bodyHalf(p.car),gap=bodyRadius(p.car)+bodyRadius(selected);
   const t=clamp((X-p.X)*s+(Z-p.Z)*c,-half,half);
   const dx=X-p.X-s*t,dz=Z-p.Z-c*t,d=hypot(dx,dz);
   if(off===undefined){
    if(d<bodyRadius(p.car)+.33&&d<=carDistance(x,z,p.X,p.Z,p.A,half))return true
   }else if(d<gap){
    hit(d?dx/d:c,d?dz/d:-s,gap-d,off);return true
   }
  }
  return false
 }
 const courses=[pass,express,circuit],menu=$('racePanel');
 const clock=()=>offset===null?railwayClock:performance.now()/1000+offset;
 const gridLocked=()=>race&&clock()<race.start;
 function cancelRace(){race=null;$('raceInfo').textContent='';$('raceButton').textContent='レース'}
 function startRace(course,start){
  if(police.busy()||garage||paused||mobility!=='car'||start<=clock())return;
  const road=courses[course],slot=session?.slot||0;
  const P=road.points[(road===express?40:14)-2*Math.floor(slot/2)],lane=slot%2?2:-2;
  x=P.x+lane*cos(P.a);z=P.z-lane*sin(P.a);cam=a=P.a;under=elevated=false;
  v=vx=vz=yaw=wheel=air.lift=air.up=air.tilt=impact=orbit=pitchOffset=0;
  previousTires=null;clearInputs();menu.close();canvas.focus();
  nitro=1;boosting=false;recharge=0;race={course,start,progress:0,finish:0,last:P.km};
  $('raceButton').textContent='レース中'
 }
 function invite(){
  return [...peers.values()].find(p=>p.race&&p.race.start>clock()&&p.race.start<clock()+25&&p.race.start!==race?.start)
 }
 for(const [i,road] of courses.entries()){
  const b=document.createElement('button');
  b.textContent=['峠','市街・海上高速 2周','サーキット 1周'][i]+'　'+road.name+'　'+(road.length*(road===express?2:1)/1000).toFixed(1)+' km';
  b.onclick=()=>startRace(i,clock()+(connected?20:3));$('courseList').append(b)
 }
 $('raceButton').onclick=()=>{
  if(paused||garage||mobility!=='car')return;
  clearInputs();$('quitRace').hidden=!race&&nearest(x,z)?.road!==circuit;menu.showModal()
 };
 menu.onkeydown=e=>e.stopPropagation();
 $('closeRace').onclick=()=>menu.close();
 $('quitRace').onclick=()=>{menu.close();cancelRace();under=false;done=true;reset()};
 $('joinRace').onclick=()=>{const p=invite();if(p)startRace(p.race.course,p.race.start)};
 function raceFrame(){
  const p=invite(),join=$('joinRace'),info=$('raceInfo');
  join.hidden=!p;
  if(p)join.textContent=p.name+' の '+courses[p.race.course].name+' に参加　'+Math.ceil(p.race.start-clock())+' 秒';
  if(!race){info.textContent=p&&mobility==='car'?'レースから参加　'+join.textContent:'';return}
  if(mobility!=='car'){cancelRace();return}
  const road=courses[race.course],elapsed=clock()-race.start;
  if(elapsed<0){info.textContent=road.name+'　スタートまで '+Math.ceil(-elapsed)+' 秒';return}
  const n=nearest(x,z),origin=road.points[road===express?40:14].km;
  const length=road===express?road.length*2:road===circuit?road.length:road.length-origin-5;
  if(!race.finish&&n?.road===road){
   let delta=n.km-race.last;
   if(road===circuit||road===express)delta-=Math.round(delta/road.length)*road.length;
   if(abs(delta)<25){
    race.last=n.km;
    if(road===circuit||road===express){
     if(!race.crossed&&n.km>=origin&&n.km<origin+25)race.crossed=true;
     if(race.crossed)race.progress=race.distance=(race.distance??(n.km-origin-delta))+delta
    }else race.progress=max(0,n.km-origin);
    if(race.progress>=length)race.finish=max(.001,elapsed)
   }
  }
  const field=[{name:session?.name||'自分',race},...[...peers.values()].filter(p=>p.race?.start===race.start&&p.race.course===race.course)];
  field.sort((a,b)=>(a.race.finish||Infinity)-(b.race.finish||Infinity)||b.race.progress-a.race.progress);
  const rank=field.findIndex(p=>p.race===race)+1;
  info.textContent=road.name+'　'+rank+' / '+field.length+'位　'+(race.finish||elapsed).toFixed(2)+' 秒\n'+
   (race.finish?'完走　'+field.map((p,i)=>(i+1)+'位 '+p.name+' '+(p.race.finish?p.race.finish.toFixed(2)+'秒':'走行中')).join('　'):
   (n?.road!==road?'コースに戻ってください':cos(a-n.heading)<0?'逆走中':(road===express?(race.progress>=road.length?'2 / 2 周　':'1 / 2 周　'):'')+'残り '+Math.ceil(length-race.progress)+' m'))
 }
 return {locations:()=>Array.from(peers.values(),p=>({name:p.name,x:p.X,z:p.Z,scene:p.scene,slot:p.slot})),frame,render,markers,contact,labels,clearLabels,gridLocked,cancelRace,racing:()=>!!race}
})();

requestAnimationFrame(frame);
