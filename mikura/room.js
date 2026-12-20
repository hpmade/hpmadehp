// Original floating seed couriers. Dimensions are in world units.
const outfits=[
 ['芽吹きの配達人','207664','83d89b','ffcb54','153e48'],
 ['夕焼けの帆走士','b84248','ff9365','ffe6a4','512946'],
 ['星読みの旅人','504696','a79aff','6ef6eb','272552'],
 ['雪原の灯守','457fa2','dbf6fa','ffa749','233e62']
]
function costume(id,step,box){
 const [,coat,hood,trim,dark]=outfits[id],cream='fff1ce'
 box(0,.74,0,.52,.61,.38,coat)
 box(0,.5,0,.59,.11,.43,hood)
 box(0,.65,0,.55,.065,.42,dark)
 box(.02,.65,.22,.12,.09,.04,trim)
 box(0,1.31,0,.68,.59,.55,hood)
 box(0,1.3,.275,.57,.39,.055,dark)
 box(0,1.05,0,.72,.13,.61,trim)
 box(-.19,.88,.24,.11,.26,.06,trim)
 box(0,.88,-.26,.44,.43,.19,dark)
 box(0,.94,-.37,.36,.12,.04,trim)
 for(const s of [-1,1]){
  box(s*.135,1.32,.31,.069,.14,.036,cream)
  box(s*.208,1.22,.31,.065,.035,.025,trim)
  box(s*.147,.29,s*step,.2,.35,.21,dark)
  box(s*.147,.11,s*step+.03,.225,.18,.29,coat)
  box(s*.147,.04,s*step+.03,.23,.065,.3,trim)
  box(s*.346,.83,-s*step,.17,.35,.26,coat)
  box(s*.346,.67,-s*step,.18,.07,.27,hood)
  box(s*.346,.585,-s*step,.15,.11,.19,dark)
  if(id===0)box(s*.11,1.73,.01,.215,.09,.13,s>0?'abdf59':'54af56')
  if(id===1){box(s*.34,1.48,0,.16,.24,.25,coat);box(s*.43,1.58,0,.09,.18,.14,trim)}
  if(id===2){box(s*.34,1.29,0,.12,.22,.27,trim);box(s*.36,1.29,0,.12,.13,.15,coat)}
  if(id===3)box(s*.24,1.62,0,.15,.16,.25,coat)
 }
 if(id===0)box(0,1.65,0,.045,.18,.05,coat)
 if(id===1)box(0,1.57,.16,.49,.095,.36,coat)
 if(id===2){box(0,1.61,0,.44,.14,.4,coat);box(0,1.73,0,.19,.13,.19,trim)}
 if(id===3){box(0,1.58,.29,.2,.15,.09,dark);box(0,1.58,.35,.12,.1,.05,trim)}
}
let skin=0,session=null,peers=[],pending=[],revision=0,sequence=0
const bodyMesh={},labels=new Map()
function dress(i){
 skin=(i+4)%4
 $('outfit').textContent=outfits[skin][0]
 const ctx=$('portrait').getContext('2d'),parts=[]
 costume(skin,0,(...part)=>parts.push(part))
 ctx.clearRect(0,0,180,220)
 for(const [a,b,c,w,h,d,color] of parts.sort((a,b)=>a[2]+a[5]/2-b[2]-b[5]/2)){
  ctx.fillStyle='#'+color
  ctx.fillRect(90+(a-w/2)*110,210-(b+h/2)*110,w*110,h*110)
 }
}
function drawFriends(){
 if(!session)return
 const geometry=[],live=new Set()
 for(const [seat,name,id,[a,b,c,angle]] of peers){
  const dx=a-x,dz=c-z,dy=b+.47-y
  const depth=dx*Math.sin(yaw)+dz*Math.cos(yaw),forward=depth*Math.cos(pitch)+dy*Math.sin(pitch)
  if(Math.hypot(dx,dz,b-y)>75)continue
  if(forward>.4){
   live.add(seat)
   if(!labels.has(seat)){
    const tag=document.createElement('span');tag.className='tag';$('hud').append(tag);labels.set(seat,tag)
   }
   const tag=labels.get(seat),scale=innerHeight*.655/forward
   tag.textContent=name
   tag.style.left=innerWidth/2+(dx*Math.cos(yaw)-dz*Math.sin(yaw))*scale+'px'
   tag.style.top=innerHeight/2-(dy*Math.cos(pitch)-depth*Math.sin(pitch))*scale+'px'
  }
  const cs=Math.cos(angle),sn=Math.sin(angle)
  costume(id,.045*Math.sin(performance.now()/340+seat),(u,v,t,w,h,d,color)=>{
   const rgb=color.match(/../g).map(n=>parseInt(n,16)/255)
   for(let f=0;f<6;f++){
    const face=corners(0,0,0,f),light=[.8,.73,1,.58,.96,.76][f]
    for(const n of [0,1,2,0,2,3]){
     const [i,j,k]=face[n],r=u+(i-.5)*w,s=t+(k-.5)*d
     geometry.push(a+r*cs+s*sn,b+v+(j-.5)*h,c+s*cs-r*sn,...rgb.map(e=>e*light))
    }
   }
  })
 }
 for(const [key,tag] of labels)if(!live.has(key)){tag.remove();labels.delete(key)}
 if(geometry.length){upload(bodyMesh,geometry);draw(bodyMesh,gl.TRIANGLES)}
}
function receive(events){
 for(const [i,j,k,m] of events){
  const a=i>>4,b=k>>4,n=idx(i,j,k)
  ;(edits[[a,b]]??={})[n]=m
  const o=chunks.get(a+','+b)
  if(o)o.data[n]=m
  for(const [u,,v] of dirs){
   const neighbor=chunks.get(((i+u)>>4)+','+((k+v)>>4))
   if(neighbor)neighbor.dirty=true
  }
 }
 revision+=events.length
 if(events.length)while(blocked(x,y,z))y++
}
async function api(path,data){
 const res=await fetch('/'+path,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data),signal:AbortSignal.timeout(5000)})
 const result=await res.json()
 if(!res.ok)throw Object.assign(new Error(result),{status:res.status})
 return result
}
async function sync(){
 if(!session)return
 try{
  const changes=pending.slice(0,64)
  const response=await api('sync',{token:session,rev:revision,pos:[x,y,z,yaw],changes})
  pending.splice(0,changes.length)
  receive(response.events)
  peers=response.others
  $('online').textContent='部屋 '+(peers.length+1)+'/8'
  $('status').textContent='参加中　'+[$('nickname').value,...peers.map(p=>p[1])].join(' ・ ')+'　｜　部屋終了で建築は消えます'
 }catch(e){
  $('online').textContent='通信待ち'
  $('status').textContent='通信待ち・変更は未送信の可能性があります'
  if(e.status){document.exitPointerLock?.();pause();$('status').textContent=e.message+'。退室して入り直してください';return}
 }
 setTimeout(sync,100)
}
$('prevSkin').onclick=()=>dress(skin-1)
$('nextSkin').onclick=()=>dress(skin+1)
dress(0)
$('wifi').onclick=()=>{
 if(session){leave();location.reload();return}
 $('lobby').showModal()
 $('enter').disabled=true
 $('secret').disabled=true
 if(location.protocol!=='http:'||location.port!=='8765')return
 fetch('/room-info',{signal:AbortSignal.timeout(3500)}).then(r=>r.json()).then(info=>{
  if(info.game!=='soranoha-lan-1')return
  $('secret').disabled=$('enter').disabled=false
  $('notice').textContent='信頼できる家庭内Wi-Fi専用です。通信は暗号化されません。部屋を閉じると建築は消えます。'
 }).catch(()=>{$('notice').textContent='ホストに接続できません。部屋が開いているか確認してください。'})
}
$('cancelRoom').onclick=()=>$('lobby').close()
$('join').onsubmit=async e=>{
 e.preventDefault()
 if($('enter').disabled)return
 $('enter').disabled=true
 $('notice').textContent='接続中…'
 try{
  const data=await api('join',{name:$('nickname').value.trim(),password:$('secret').value,skin})
  session=data.token
  $('secret').value=''
  for(const o of chunks.values())if(o.buf)gl.deleteBuffer(o.buf)
  chunks.clear()
  for(const key of Object.keys(edits))delete edits[key]
  receive(data.events)
  home()
  x+=(data.seat%4)*2-3;z+=floor(data.seat/4)*3
  y=height(floor(x),floor(z))+1
  while(blocked(x,y,z))y++
  $('wifi').textContent='退室する'
  $('lobby').close()
  $('play').textContent='部屋で探索する →'
  sync()
 }catch(err){$('notice').textContent=err.status?err.message:'Macで「部屋を開く.command」を起動し、表示されたURLを開いてください。'}
 finally{$('enter').disabled=false}
}
function leave(){
 if(session)fetch('/leave',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({token:session}),keepalive:true}).catch(()=>{})
}
addEventListener('pagehide',leave)
