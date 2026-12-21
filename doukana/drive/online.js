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
   brake:brakeGlow,under,lift:air.lift,steps,gait,name:session.name}
 }
 function updateUI(){
  const active=!!session;
  form.hidden=active;$('leaveRoom').hidden=!active;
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
  const old=peers.get(p.slot);
  const snap=!old||old.scene!==p.scene||hypot(old.x-p.x,old.z-p.z)>24;
  peers.set(p.slot,{...p,X:snap?p.x:old.X,Z:snap?p.z:old.Z,A:snap?p.a:old.A,phase:snap?p.steps:old.phase})
 }
 // Accept only the fields used by the renderer, including when the host relays a guest.
 function readState(p,slot){
  if(!p||!Number.isInteger(slot)||slot<0||slot>7||typeof p.name!=='string'||!p.name.length||p.name.length>12||
     typeof p.scene!=='string'||!/^(street|garage|cab|(?:shop|loop|metro)[0-7](?:\/[1-3])?)$/.test(p.scene)||
     !Number.isInteger(p.car)||!fleet[p.car]||typeof p.paint!=='string'||!/^#[0-9a-f]{6}$/i.test(p.paint))return;
  const result={slot,name:p.name,scene:p.scene,paint:p.paint,car:p.car,walk:!!p.walk,under:!!p.under};
  for(const [field,limit] of Object.entries({x:3000,z:3000,a:1e6,lift:200,steps:1e12,gait:3,brake:5})){
   if(!Number.isFinite(p[field])||abs(p[field])>limit)return;
   result[field]=p[field]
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
   clearTimeout(s.timeout);connected=true;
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
    send(c,{slot:link.slot,clock:railwayClock,states:states.filter(p=>p.slot!==link.slot)})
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
   if(host){start(0);s.timer=setInterval(broadcast,85);return}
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
   for(const p of data.peers)remember(p);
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
 button.onclick=()=>{
  clearInputs();panel.showModal();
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
    g.uniform1f(floorLoc,room?.rail?stationHeight(p.Z)+.038:room?roomLevel(p.Z):0);
    draw(footShadow,p.X,p.Z,p.A,!room);
    g.uniform2f(strideLoc,sin(p.phase)*p.gait,cos(p.phase)*p.gait);
    draw(walkerMesh,p.X,p.Z,p.A,!room);
    g.uniform2f(strideLoc,0,0);g.uniform1f(floorLoc,0)
   }else if(!room){
    if(!models.has(p.car)){
     if(models.size>=8){const id=models.keys().next().value;g.deleteBuffer(models.get(id).buf);models.delete(id)}
     models.set(p.car,fastback(p.car))
    }
    rgb(baseLoc,p.paint);g.uniform1f(patternLoc,0);g.uniform1f(lightLoc,p.brake);
    g.uniform2f(roll,1,0);g.uniform2f(flightLoc,p.lift,0);
    draw(models.get(p.car),p.X,p.Z,p.A,true,{lift:p.lift,remote:true});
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
 return {frame,render,markers}
})();
