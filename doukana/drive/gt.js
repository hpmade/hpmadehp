// SPDX-License-Identifier: CC0-1.0
// Original GT shell and wheels. https://creativecommons.org/publicdomain/zero/1.0/
// Coordinates in metres, +Z forward. emit(position, material, normal, brightness)
function gtGeometry(emit){
 const {cos,sin,PI,sqrt,abs,max,min,hypot}=Math;
 // Longitudinal stations: depth, half breadth, belt, crown, roof half breadth
 const stations=[
 [-2.24,.84,.848,.87,.66],[-2.19,.93,.91,.94,.7],[-2.06,.99,.93,.95,.73],
 [-1.73,1.037,.96,.99,.75],[-1.43,1.04,.96,1.05,.75],[-1.12,1.015,.94,1.17,.72],
 [-.65,.973,.915,1.338,.68],[-.32,.953,.902,1.392,.665],[.07,.947,.89,1.381,.669],
 [.33,.956,.882,1.333,.683],[.72,.974,.87,1.134,.738],[1.08,1,.87,.916,.785],
 [1.4,1.023,.862,.85,.765],[1.72,1.012,.825,.799,.743],[2,.958,.752,.736,.72],
 [2.16,.899,.68,.68,.685],[2.24,.79,.58,.604,.65]];
 function spline(a,i,t){
 return a[i].map((b,j)=>{
 const c=a[i+1][j],u=(c-a[max(i-1,0)][j])/2,v=(a[min(i+2,a.length-1)][j]-b)/2;
 return b+t*(u+t*(3*(c-b)-2*u-v+t*(2*(b-c)+u+v)))})
 }
 function sample(a,n){
 const out=[];
 for(let i=0;i<a.length-1;i++)for(let j=0;j<n;j++)out.push(spline(a,i,j/n));
 return out.concat([a[a.length-1]])
 }
 const sub=(a,b)=>a.map((x,i)=>x-b[i]);
 function face(a,b,c,d,m,l=1){for(const p of [a,b,c,a,c,d])emit(p,m,null,l)}
 for(const s of [-1,1]){
 const rows=sample(stations,8).map(([z,w,b,h,r])=>{
 const d=abs(abs(z)-1.41),arch=sqrt(max(0,.425**2-d*d));
 const bottom=max(.145,.385+arch-max(0,d-.425)*7);
 const side=(x,f)=>[s*x,bottom+(b-bottom)*f,z],p=(x,y)=>[s*x,y,z];
 return sample([p(0,.126),p(.77,.133),p(.86,bottom),side(w*.987,0),side(w,.09),
 side(w*.977,.29),side(w*.974,.49),side(w, .76),side(w*1.003,.84),side(w*.979,.97),
 p(w*.934,b),p(w*.89,b+.006),p(r+.039,b+(h-b)*.84),p(r,h-.027),
 p(r*.93,h-.008),p(r*.69,h+.008),p(r*.33,h+.014),p(0,h+.016)],3)
 });
 const normals=rows.map((row,i)=>row.map((p,j)=>{
 const [a,b,c]=sub(row[min(j+1,row.length-1)],row[max(0,j-1)]);
 const [d,e,f]=sub(rows[min(i+1,rows.length-1)][j],rows[max(0,i-1)][j]);
 const n=[j===row.length-1?0:b*f-c*e,c*d-a*f,a*e-b*d];
 return n.map(x=>s*x/(hypot(...n)||1))
 }));
 for(let i=0;i<rows.length-1;i++)for(let j=0;j<rows[i].length-1;j++){
 const z=rows[i][j][2],u=j/3;
 const windowSide=u>=11&&u<12&&i>=39&&i<84&&i!==53&&i!==54;
 const glass=windowSide||(u>=14&&((i>=32&&i<49)||(i>=72&&i<88)));
 const seam=(i===47||i===86)&&u>=3&&u<11;
 const mat=glass?'glass':u<3||seam||u===11&&i>=38&&i<85?'dark':'paint';
 for(const [x,y] of [[i,j],[i,j+1],[i+1,j+1],[i,j],[i+1,j+1],[i+1,j]]){
 const n=normals[x][y];
 emit(rows[x][y],mat,n,.72+.26*n[1]+.07*n[0]-.06*n[2])
 }
 }
 for(const row of [rows[0],rows[rows.length-1]])for(let j=1;j<row.length-1;j++)
 face(row[0],row[j],row[j+1],row[0],'paint',.72);
 for(const axle of [-1,1]){
 const p=(i,r,w)=>[s*w,.385+r*cos(i*PI/48),axle*1.41+r*sin(i*PI/48)];
 const bands=[[.385,.81],[.385,.99],[.376,1.022],[.35,1.04],[.313,1.046],[.294,1.042],[.289,1.05],[.275,1.053],[.266,1.04],[.263,1.012],[.236,1.011],[.228,1.022],[.11,1.022],[0,1.022]];
 for(let i=0;i<96;i++){
 for(let j=0;j<bands.length-1;j++){
 const a=bands[j],b=bands[j+1];
 face(p(i,...a),p(i,...b),p(i+1,...b),p(i+1,...a),j<5?'tire':j<9?'alloy':j===11?'disc':'dark',(.81+.19*cos(i*PI/48))*(j===3?.68:1))
 }
 if(i>=15&&i<33)face(p(i,.155,1.028),p(i,.249,1.028),p(i+1,.249,1.028),p(i+1,.155,1.028),'red');
 face(p(i,0,1.064),p(i,.066,1.064),p(i+1,.066,1.064),p(i+1,0,1.064),'hub');
 }
 for(let i=0;i<96;i+=16)for(const t of [-1,1]){
 const a=p(i,.05,1.064),b=p(i+2*t,.053,1.064),c=p(i+5*t,.28,1.054),d=p(i+3.6*t,.28,1.054);
 face(a,b,c,d,'spoke',t===1?.97:.74);
 face(b,c,p(i+5*t,.28,1.036),p(i+2*t,.053,1.036),'hub')
 }
 }
 }
}
