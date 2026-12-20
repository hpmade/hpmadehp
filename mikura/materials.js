// Append new entries only. Saved worlds reference these positions.
const finishes='石材 石畳 レンガ タイル 原木 板材 寄木 竹編み 布 織物 陶器 金属 鉱石 結晶 灯石 花壇'.split(' ')
const dyes='雪:fff5de 霧:c4ced6 鉛:788599 墨:353649 夜:242444 茜:c44a44 珊瑚:ff8270 桜:ffafcb 桃:e76eab 苺:af2755 葡萄:753877 藤:b08cdc 菫:7552c4 瑠璃:344ca8 藍:294b70 空:70bbee 氷:b2f2ff 湖:278fcc 潮:1eacb5 翡翠:38bc91 若葉:86ca62 苔:728a3f 森:296047 檸檬:ebed73 蜂蜜:ffc345 杏:ffb76f 柿:ef793d 銅:bb6743 栗:824938 砂:dabb89 胡桃:956747 黒茶:503639'.split(' ')
function library(names,colors,choose,close,locked){
 const groups=names.map(()=>0)
 finishes.forEach((label,k)=>dyes.forEach(entry=>{
  const [name,hex]=entry.split(':')
  names.push(name+'の'+label)
  colors.push('#'+hex.match(/../g).map(v=>Math.round(parseInt(v,16)*(.75+.015*k)).toString(16).padStart(2,'0')).join(''))
  groups.push(k+1)
 }))
 const dialog=document.createElement('dialog')
 dialog.innerHTML='<div class="tools"><strong>素材帳</strong><input type="search" placeholder="素材名で検索" aria-label="素材名"><select aria-label="種類"><option value="-1">すべて</option>'+['基本',...finishes].map((v,i)=>'<option value="'+i+'">'+v+'</option>').join('')+'</select><button>閉じる</button></div><p></p><div class="grid"></div>'
 document.body.append(dialog)
 const [search,filter,done,count,grid]=dialog.querySelectorAll('input,select,button,p,.grid')
 function refresh(){
  grid.replaceChildren()
  names.forEach((name,i)=>{
   if((filter.value!=-1&&groups[i]!=filter.value)||!name.includes(search.value.trim()))return
   const b=document.createElement('button')
   b.disabled=locked(i)
   b.innerHTML='<span style="background:'+colors[i]+'"></span>'+name+(b.disabled?' 🔒':'')
   b.onclick=()=>{choose(i);dialog.close()}
   grid.append(b)
  })
  count.textContent=grid.childElementCount+' / '+names.length+' 種　・　選ぶと手持ちの枠にセット'
  grid.scrollTop=0
 }
 search.oninput=filter.onchange=refresh
 done.onclick=()=>dialog.close()
 dialog.onclose=close
 return {groups,dialog,open(){refresh();dialog.showModal();done.focus()}}
}
