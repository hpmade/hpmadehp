'use strict';
(()=>{
 const panel=$('vault'),field=$('vaultKey'),file=$('vaultFile');
 const online=document.documentElement.dataset.relay==='lan'&&
  (location.protocol==='https:'||['localhost','127.0.0.1'].includes(location.hostname));
 let key='',rows=[],busy=false;
 const say=text=>$('vaultStatus').textContent=text;
 const label=i=>fleet[i][0]+'　'+fleet[i][1];
 function validate({car,design}){
  if(!Number.isInteger(car)||car<0||car>=fleet.length||!design||typeof design!=='object')throw Error('車両データを確認してください。');
  if(car>=garageCount())throw Error('この端末で該当車種を選べるようにしてから読み込んでください。');
  const clean=defaults(car);
  for(const id of customization){
   if(!(id in design)&&(id in upgrades||id in stockParts||['finalDrive','lsd','steerRate','canards','roofScoop'].includes(id)))continue;
   const input=$(id),value=design[id];
   if(typeof value!=='string'||value.length>32||/[\x00-\x1f]/.test(value)||
      (input.type==='color'&&!/^#[0-9a-f]{6}$/i.test(value))||
      (input.type==='range'&&(!/^-?\d+$/.test(value)||+value<+input.min||+value>+input.max))||
      (input.tagName==='SELECT'&&![...input.options].some(o=>o.value===value))||
      (input.maxLength>0&&value.length>input.maxLength))throw Error('カスタム設定が不正です。読み込みを中止しました。');
   clean[id]=value
  }
  return clean
 }
 function restore(row){
  const next=validate(row),i=row.car;
  if(!confirm(label(i)+' の端末内のカスタムを置き換えますか？'))return;
  let saved=true;
  try{localStorage.setItem('bayline.design.1.'+i,JSON.stringify(next))}catch{saved=false}
  designs[i]=next;
  if(cache[i]){g.deleteBuffer(cache[i].buf);cache[i]=null}
  if(streetModels.has(i)){g.deleteBuffer(streetModels.get(i).buf);streetModels.delete(i)}
  choose(i);setStudio(true);render();
  say(saved?'読み込みました。閉じると車を確認できます。':'読み込みましたが、端末には保存できませんでした。')
 }
 function render(){
  $('vaultOnline').hidden=!online;$('vaultOffline').hidden=online;
  $('vaultCar').textContent=label(selected);
  $('vaultSave').disabled=busy||!key;
  $('vaultCreate').disabled=busy||!!key;
  $('vaultLogin').disabled=busy;
  $('vaultLogout').disabled=$('vaultCopy').disabled=busy||!key;
  field.readOnly=!!key||busy;
  $('vaultClose').disabled=busy;
  $('vaultList').replaceChildren();
  for(const row of rows){
   if(!Number.isInteger(row.car)||row.car<0||row.car>=garageCount())continue;
   const b=document.createElement('button');b.disabled=busy;
   b.textContent=label(row.car)+'　読込 ｜ '+new Date(row.modified*1000).toLocaleString('ja-JP');
   b.onclick=()=>{try{restore(row)}catch(e){say(e.message)}};
   $('vaultList').append(b)
  }
 }
 async function request(action){
  if(!online||busy)return;
  const token=key||field.value.trim();
  if(action!=='create'&&!/^[\w-]{32}$/.test(token)){say('専用キーを確認してください。');return}
  const body={action,key:token};
  if(action==='save'){
   const prev=rows.find(r=>r.car===selected);
   if(prev&&!confirm(label(selected)+' のサーバー保存を上書きしますか？'))return;
   Object.assign(body,{car:selected,revision:prev?.revision||0,design:designs[selected]})
  }
  busy=true;render();say('通信中…');
  const ctrl=new AbortController(),timer=setTimeout(()=>ctrl.abort(),12000);
  try{
   const res=await fetch('/garage',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body),signal:ctrl.signal,redirect:'error'});
   if(!res.ok){say(({401:'専用キーが違います。',409:'別の端末で更新されました。「開く・更新」で確認してください。',429:'10秒後にもう一度お試しください。'})[res.status]||'保存先に接続できませんでした。');return}
   const result=await res.json();
   key=action==='create'?result.key:token;rows=result.vehicles;field.value=key;
   field.type=action==='create'?'text':'password';
   say(action==='create'?'登録完了。キーを安全な場所に控え、「この車をサーバーに保存」を押してください。':action==='save'?'サーバーに保存しました。':'開きました。保存車を選んでください。')
  }catch{say('通信できませんでした。接続を確認して更新してください。')}
  finally{clearTimeout(timer);busy=false;render()}
 }
 $('vaultOpen').onclick=()=>{clearInputs();render();panel.showModal()};
 panel.oncancel=e=>{if(busy)e.preventDefault()};
 panel.onclose=()=>{field.type='password';clearInputs()};
 $('vaultClose').onclick=()=>panel.close();
 $('vaultCreate').onclick=()=>request('create');
 $('vaultLogin').onclick=()=>request('list');
 $('vaultSave').onclick=()=>request('save');
 $('vaultLogout').onclick=()=>{key=field.value='';rows=[];field.type='password';render();say('ログアウトしました。端末に読み込んだ車は残ります。')};
 $('vaultCopy').onclick=async()=>{
  try{await navigator.clipboard.writeText(key);say('専用キーをコピーしました。第三者には渡さないでください。')}
  catch{field.type='text';field.select();say('選択されたキーをコピーしてください。')}
 };
 $('vaultExport').onclick=()=>{
  const data=JSON.stringify({format:'shiokaze-car-1',car:selected,design:designs[selected]});
  const link=document.createElement('a');
  link.href=URL.createObjectURL(new Blob([data],{type:'application/json'}));link.download='shiokaze-'+fleet[selected][0]+'.json';
  document.body.append(link);link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(link.href),30000);
  say('ダウンロード先を確認してください。')
 };
 $('vaultImport').onclick=()=>file.click();
 file.onchange=async()=>{
  const f=file.files[0];file.value='';if(!f)return;
  try{
   if(f.size>8192)throw Error();
   const row=JSON.parse(await f.text());
   if(row?.format!=='shiokaze-car-1')throw Error();
   restore(row)
  }catch(e){say(e instanceof SyntaxError||!e.message?'この車両ファイルは読み込めません。':e.message)}
 }
})();
