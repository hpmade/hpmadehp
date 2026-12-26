'use strict';
const $=id=>document.getElementById(id),canvas=$('scene'),g=canvas.getContext('webgl',{alpha:true,antialias:true})||canvas.getContext('webgl',{antialias:false});
function showGameError(message){
 const panel=$('loading');
 panel.style.display='grid';panel.style.zIndex=100;panel.textContent=message
}
window.addEventListener('error',event=>showGameError('読み込みエラー　'+event.message),{once:true});
canvas.addEventListener('webglcontextlost',()=>showGameError('3D描画が停止しました。作品一覧に戻って開き直してください。'));
if(!g)throw Error('WebGL を利用できません。ブラウザのグラフィックアクセラレーション設定を確認してください。');
const {sin,cos,PI,abs,min,max,hypot}=Math,program=g.createProgram();
function shader(type,src){
 const s=g.createShader(type);g.shaderSource(s,src);g.compileShader(s);
 if(!g.getShaderParameter(s,g.COMPILE_STATUS))throw Error(g.getShaderInfoLog(s));g.attachShader(program,s)
}
shader(g.VERTEX_SHADER,`
attribute vec3 p,c; attribute vec2 uv; varying mediump vec2 st,world;varying mediump vec3 beamPoint;varying mediump vec3 windowRay; varying mediump float fog,facadeHeight; uniform vec4 eye,obj;uniform vec4 railPivot;uniform vec2 railMotion;uniform vec4 headlamp; uniform vec3 view;uniform vec2 pitch; uniform float bank;uniform vec2 roll;uniform float wheelbase;uniform vec4 frontSetup,rearSetup; uniform vec3 roadPose;uniform vec2 grade;uniform float beacon;uniform float indoorFloor;uniform vec2 stride;uniform vec4 life;uniform vec2 flight;uniform float ferris;uniform vec2 studioOffset;uniform vec3 paintRGB; varying lowp vec3 col;
void main(){
 if(uv.x < -8.5){facadeHeight=0.;gl_Position=vec4(p.xy,.99999,1.);st=uv;col=c;world=p.xy;fog=0.;return;}
 windowRay=vec3(0.);facadeHeight=p.y;vec3 q=p;
 if(uv.x>=23.&&uv.x<=26.){
   float size=uv.y;
   q.y/=size;
   float side=sign(p.x);
   float forward=side*stride.x;
   float passing=side*stride.y;
   float lift=max(passing,0.);
   float run=life.w;
   float bob=mix(-.076*stride.x*stride.x,.025*stride.x*stride.x-.056*stride.y*stride.y,run)+life.x*smoothstep(.93,1.48,q.y);
   if(uv.x==26.){
     float eyeZone=(1.-smoothstep(.009,.017,abs(q.y-1.632)))*smoothstep(.085,.108,q.z)*smoothstep(.009,.02,abs(q.x));
     q.y=mix(q.y,1.632,eyeZone*life.z);
   }

   if(uv.x==24.){
     // Drive the ankle in world-distance units. During stance the foot
     // travels back at walking speed. The swing leg clears the ground.
     vec2 rest=q.yz;
     float reach=.345;
     float strideSize=length(stride);
     float cycle=asin(clamp(forward/max(.001,strideSize),-1.,1.))*.63661977;
     float travel=mix(cycle,forward/max(.001,strideSize),smoothstep(-.18,.18,passing))*strideSize;
     float ankleZ=reach*travel;
     // Mid-stance is phase zero. A shorter contact interval gives two
     // flight phases per cycle. The heel folds back before the knee leads.
     float phase=atan(-forward,-passing+.00001);
     float t=abs(phase);
     float sweep=smoothstep(.87,2.98,t);
     float swing=mix(-.42*min(t,.96),-.01,sweep);
     float kick=exp(-5.*(t-1.51)*(t-1.51));
     float runZ=phase>0.?swing-.18*kick:-swing+.026*kick;
     runZ*=1.-smoothstep(2.92,3.141593,t);
     ankleZ=mix(ankleZ,runZ*strideSize,run);
     float rise=smoothstep(.49,1.55,t);
     float heel=rise*(phase>0.?.18+.205*exp(-3.*(t-1.99)*(t-1.99)):.17);
     float clearance=mix(.103*lift*lift,heel*strideSize,run);
     float drop=.82+bob-clearance;
     float bend=acos(clamp(length(vec2(drop,ankleZ))/.82,0.,1.));
     float hip=atan(ankleZ,drop)+bend;
     float knee=2.*bend;
     vec2 pivot=vec2(.50,0.);
     vec2 lower=mat2(cos(knee),sin(knee),-sin(knee),cos(knee))*(rest-pivot)+pivot;
     vec2 leg=mix(lower,rest,smoothstep(.435,.565,rest.x));
     vec2 joint=vec2(.91,0.);
     leg=mat2(cos(hip),-sin(hip),sin(hip),cos(hip))*(leg-joint)+joint;
     float rollFoot=-.30*lift*max(-forward,0.)+.19*lift*max(forward,0.);
     float toe=phase>0.?-.84*rise*(1.-smoothstep(1.85,3.14,t)):.12*rise*(1.-smoothstep(2.1,3.14,t));
     rollFoot=mix(rollFoot,toe*strideSize,run);
     vec2 foot=mat2(cos(rollFoot),-sin(rollFoot),sin(rollFoot),cos(rollFoot))*(rest-vec2(.09,0.))+vec2(.09+clearance-bob,ankleZ);
     leg=mix(foot,leg,smoothstep(.13,.24,rest.x));
     q.yz=mix(leg,rest,smoothstep(.71,.89,rest.x));
   }else if(uv.x==25.){
     float elbow=(.13+run*.99+.23*max(0.,-forward))*(1.-smoothstep(1.08,1.2,q.y));
     float shoulder=-(.29+.36*run)*forward-.47*run+.075*run*passing;
     vec2 arm=q.yz-vec2(1.14,-.018);
     q.yz=mat2(cos(elbow),-sin(elbow),sin(elbow),cos(elbow))*arm+vec2(1.14,-.018);
     q.yz=mat2(cos(shoulder),-sin(shoulder),sin(shoulder),cos(shoulder))*(q.yz-vec2(1.414,0.))+vec2(1.414,0.);
   }else{
     float twist=uv.x==26.?life.y-.038*stride.x:(.10+.10*run)*stride.x*smoothstep(.91,1.32,q.y);
     q.xz=mat2(cos(twist),-sin(twist),sin(twist),cos(twist))*q.xz;
   }
   // Rotate the upper body around the hips, keeping the head level.
   if(uv.x!=24.){
    float lean=run*.185;
    q.yz=mat2(cos(lean),sin(lean),-sin(lean),cos(lean))*(q.yz-vec2(.91,0.))+vec2(.91,0.);
    if(uv.x==26.)q.yz=mat2(cos(lean),-sin(lean),sin(lean),cos(lean))*(q.yz-vec2(1.52,.112*run))+vec2(1.52,.112*run);
   }
   q.x-=stride.y*(.023-.012*run)*smoothstep(.15,.92,q.y);
   q.y=(q.y+bob)*size;
 }
 if(uv.x < -3.5&&uv.x> -5.){
   vec2 hub=vec2(.385,sign(p.z)*wheelbase);
   vec2 r=p.yz-hub;
   if(uv.x> -4.25)r=vec2(r.x*roll.x-r.y*roll.y,r.x*roll.y+r.y*roll.x);
   vec4 setup=p.z>0.?frontSetup:rearSetup;
   float side=sign(p.x),tilt=setup.x*side,turn=setup.z-side*setup.y;
   vec3 local=vec3(p.x-side*setup.w,r);
   local.xy=mat2(cos(tilt),-sin(tilt),sin(tilt),cos(tilt))*local.xy;
   local.xz=mat2(cos(turn),-sin(turn),sin(turn),cos(turn))*local.xz;
   q=local+vec3(side*setup.w,hub);
 }
 if(uv.x>=110.){
 vec2 pivot=vec2(22.,96.);
 vec2 arm=uv.x==110.?q.yz-pivot:18.*vec2(cos(uv.y),sin(uv.y));
 q.yz+=mat2(cos(ferris),sin(ferris),-sin(ferris),cos(ferris))*arm-arm;
 }
 if(flight.x>0.&&uv.x!=21.){
 vec2 u=q.yz-vec2(.54,0.);
 q.yz=mat2(cos(flight.y),sin(flight.y),-sin(flight.y),cos(flight.y))*u+vec2(.54+flight.x,0.);
 }
 if(bank!=0.&&uv.x!=21.)q.xy=mat2(cos(bank),-sin(bank),sin(bank),cos(bank))*q.xy;
 q.y+=indoorFloor;
 vec3 a=vec3(q.x*obj.z+q.z*obj.w,q.y,q.z*obj.z-q.x*obj.w)+vec3(obj.x,0.,obj.y)-eye.xyz;
 if(railMotion.x>0.){
  vec2 normal=railPivot.zw;
  float side=dot(a.xz+eye.xz-railPivot.xy,normal);
  float h=q.y-indoorFloor;
  float angle=railMotion.x;
  a.xz+=normal*(side*(cos(angle)-1.)+h*sin(angle)+railMotion.y);
  a.y+=h*(cos(angle)-1.)-side*sin(angle)+.38*sin(3.*angle);
 }
 if(grade.x>0.){
   vec2 yz=a.yz+eye.yz-vec2(0.,obj.y);
   a.yz=mat2(grade.x,-grade.y,grade.y,grade.x)*yz-eye.yz+vec2(0.,obj.y);
   a.xy=mat2(roadPose.x,roadPose.y,-roadPose.y,roadPose.x)*(a.xy+eye.xy-vec2(obj.x,0.))+vec2(obj.x,roadPose.z)-eye.xy;
 }else if(uv.x<100.)a.y+=clamp((-a.x-eye.x-128.)*.115,0.,14.72);
 vec2 delta=a.xz+eye.xz-headlamp.xy;
 beamPoint=vec3(dot(delta,vec2(headlamp.w,-headlamp.z)),dot(delta,headlamp.zw),a.y+eye.y);
 float d=a.x*view.x+a.z*view.y;
 float z=d*pitch.x-a.y*pitch.y;
 gl_Position=vec4((a.x*view.y-a.z*view.x)*1.55/view.z,(a.y*pitch.x+d*pitch.y)*1.55,(eye.w>600. ? z*1.02532-50.633 : z*1.00078-.42),z);
 gl_Position.xy+=studioOffset*gl_Position.w;
 col=c;
 if(uv.x< -5.){
 float az=(uv.x+6.5)*3.14159265;
 bool painted=uv.y>8.;
 bool pane=uv.y>2.&&!painted;
 float el=painted?uv.y-10.:(pane?uv.y-5.:uv.y);
 vec3 n=vec3(cos(el)*cos(az),sin(el),cos(el)*sin(az));
 vec3 normal=vec3(n.x*obj.z+n.z*obj.w,n.y,n.z*obj.z-n.x*obj.w);
 vec3 incident=normalize(a);
 vec3 refl=reflect(incident,normal);
 float sky=smoothstep(-.12,.4,refl.y);
 float rim=pow(1.-clamp(abs(dot(normal,incident)),0.,1.),3.);
 float glint=pow(max(0.,dot(refl,normalize(vec3(.43,.78,-.62)))),45.);
 float line=exp(-52.*abs(refl.y-.21));
 float band=atan(refl.z,refl.x)*5.;
 float roof=.06+.37*fract(sin(floor(band)*14.3)*421.);
 float city=smoothstep(roof-.018,roof+.018,refl.y);
 vec3 tint=mix(vec3(.09,.12,.16),vec3(.82,.92,1.),city);
 tint+=vec3(.52,.54,.56)*exp(-86.*abs(refl.y-.57));
 tint+=vec3(.13,.15,.17)*step(.82,fract(band*6.))*(1.-city)*sky;
 col=(painted?paintRGB*c.r:c)*(.56+.37*sky)+tint*(.06+rim*(pane?.22:.53)+sky*(pane?.24:.16)+.24*line)+vec3(1.,.97,.91)*glint*.76;
 }
 st=uv.x < -3.5||uv.x>100.?vec2(-1.,0.):uv;world=p.xz;fog=z/eye.w;
 if(uv.x< -5.&&uv.y>8.)st=vec2(-.5,p.y);
 if(uv.x>=0.&&uv.x<=1.&&uv.y>1.){
   float angle=(floor(uv.y)-1.)*.523598776;
   vec3 n=vec3(sin(angle),0.,cos(angle));
   windowRay=reflect(a,n);
   st.y=fract(uv.y);
 }
 if(uv.x==21.||(uv.x>=23.&&uv.x<=26.))st=vec2(-1.,0.);
 if(uv.x>=23.&&uv.x<=26.){
   float wrap=.9+.1*obj.z+.075*obj.w;
   float rim=pow(clamp(abs(p.x)*3.5,0.,1.),3.);
   col=c*wrap+vec3(.06,.075,.095)*rim;
 }
 if(uv.x==102.){st=vec2(-8.,0.);windowRay=a;}
 if(uv.x==27.){
   float bright=step(0.,sin(beacon*15.)*sign(p.x));
   col=mix(vec3(.43,.014,.018),vec3(1.,.17,.1),bright);st=vec2(-1.,0.);
 }
 if(uv.x==28.)st=vec2(-1.,3.);
 if(uv.x==22.)st=vec2(-1.,2.);
 if(uv.x==20.){col=c.r*paintRGB;st=vec2(-1.,0.);}
}`);
shader(g.FRAGMENT_SHADER,`precision mediump float; varying lowp vec3 col; varying mediump vec2 st,world;varying mediump vec3 beamPoint;varying mediump vec3 windowRay; varying mediump float fog,facadeHeight; uniform sampler2D metroTex,wayfinding,foliage,facade,grainTex,shadeTex;uniform vec2 roomSize;uniform float tide,fxPass,lightLevel,patternId;uniform sampler2D trimAtlas,citySky;uniform vec3 stripeRGB;
 uniform float nightLevel; uniform float aerial;uniform vec3 conditions;
 uniform mediump vec4 skyView;
 uniform mediump vec2 skyPitch;
 vec3 atmosphere(vec2 screen){
 vec3 ray=normalize(vec3(screen.x*skyView.z,screen.y*skyPitch.x-1.55*skyPitch.y,1.55*skyPitch.x+screen.y*skyPitch.y));
 vec2 heading=vec2(ray.x*skyView.y+ray.z*skyView.x,ray.z*skyView.y-ray.x*skyView.x);
 float height=max(ray.y,0.);
 vec3 sky=mix(vec3(.92,.91,.87),vec3(.52,.68,.78),1.-exp(-height*3.6));
 float sun=max(0.,dot(vec3(heading,ray.y),normalize(vec3(.46,.81,.32))));
 sky+=vec3(.17,.14,.10)*pow(sun,36.)+vec3(.8,.8,.7)*smoothstep(.99935,.9997,sun);
 if(nightLevel>.5){
  vec3 direction=vec3(heading,ray.y);
  float moon=length(direction-normalize(vec3(.32,.235,1.)));
  sky=mix(vec3(.155,.19,.32),vec3(.009,.019,.074),1.-exp(-height*5.));
  sky+=vec3(.28,.36,.52)*exp(-moon*13.)+vec3(.84,.86,.87)*(1.-smoothstep(.028,.032,moon));
  vec3 cell=direction*76.;
  vec3 id=floor(cell);
  float star=fract(sin(dot(id,vec3(1.71,4.19,7.13)))*87.23);
  sky+=vec3(.72,.83,1.)*step(.935,star)*smoothstep(.045,.2,height)*(1.-smoothstep(.025,.18,length(fract(cell)-.5)));
 }
 vec2 cloudUV=heading*(.34/(height+.13))+vec2(tide*.001,.1);
 float veil=texture2D(grainTex,cloudUV).g;
 float cover=smoothstep(.51,.79,veil)*smoothstep(.01,.19,height);
 vec3 litCloud=mix(vec3(1.,.985,.95),vec3(.68,.74,.81),smoothstep(.62,1.,veil));
 sky=mix(sky,mix(litCloud,vec3(.115,.15,.23),nightLevel),cover*.84);
 vec3 cloud=mix(vec3(.61,.67,.72),vec3(.105,.14,.22),nightLevel)*(.82+.24*veil-.21*height);
 return mix(sky,cloud,conditions.x*.92);
 }
 void main(){
 if(st.x< -8.5){gl_FragColor=vec4(atmosphere(world),1.);return;}
 if(st.x< -7.5){
   vec3 ray=normalize(windowRay);
   vec2 pos=world*.024;
   float waves=texture2D(grainTex,pos*vec2(.12,.49)+vec2(tide*.004,.0)).r-.77;
   float swell=sin(world.x*.38+world.y*.21+tide)*.032+sin(world.y*.85-tide*1.6)*.021;
   vec3 normal=normalize(vec3(.06*waves,1.,waves*.52+swell));
   vec3 refl=reflect(ray,normal);
   float fresnel=pow(1.-clamp(-dot(ray,normal),0.,1.),3.);
   float spec=pow(max(0.,dot(refl,normalize(vec3(.46,.81,.32)))),90.);
   vec3 sea=mix(vec3(.034,.285,.332),vec3(.39,.61,.715),fresnel)+vec3(.15,.23,.23)*(waves+swell)+spec*vec3(1.,.93,.76);
   if(nightLevel>.5){
    float moon=pow(max(0.,dot(refl,normalize(vec3(.32,.235,1.)))),95.);
    sea=sea*vec3(.13,.21,.35)+moon*vec3(.58,.72,.9);
   }
   gl_FragColor=vec4(mix(sea,nightLevel>.5?vec3(.155,.19,.32):vec3(.846,.879,.895),smoothstep(.34,1.,fog)),1.);return;
 }
 if(fxPass>.5){
   gl_FragColor=vec4(col,st.y);return;
 }
 if(st.x>3.5&&st.x<5.5){
 vec4 leaf=texture2D(foliage,st-vec2(4.,0.));if(leaf.a<.41)discard;
 vec3 leaves=leaf.rgb*col/max(leaf.a,.68);
 if(nightLevel>.5)leaves*=vec3(.26,.345,.46);
 gl_FragColor=vec4(mix(leaves,nightLevel>.5?vec3(.155,.19,.32):vec3(.85,.88,.9),smoothstep(.48,1.,fog)),1.);return;
 }
 if(st.x>5.9&&st.x<7.1){
 gl_FragColor=vec4(mix((gl_FrontFacing||st.y>.688)?texture2D(wayfinding,st-vec2(6.,0.)).rgb:vec3(.28,.33,.35),nightLevel>.5?vec3(.155,.19,.32):vec3(.85,.88,.9),smoothstep(.46,1.,fog)),1.);return;
 }
 if(st.x>=8.&&st.x<9.){gl_FragColor=texture2D(metroTex,st-vec2(8.,0.));return;}
 if(st.x>9.){
 bool rear=st.x>13.;
 vec2 address=vec2(st.x-(rear?14.:10.),st.y);
 vec3 lens=texture2D(trimAtlas,address).rgb;
 if(rear)lens=mix(lens,texture2D(trimAtlas,address+vec2(0.,.171875)).rgb,lightLevel);
 if(nightLevel>.5)lens*=rear?vec3(1.8,.81,.85):vec3(1.32,1.45,1.6);
 gl_FragColor=vec4(lens,1.);return;
 }
 vec3 base=col,emission=vec3(0.);
 if(roomSize.x>0.&&st.x<0.){
   float edge=min(roomSize.x-abs(world.x),min(world.y,roomSize.y-world.y));
   float ambient=.82+.15*smoothstep(.0,1.35,edge);
   float lamp=pow(.5+.5*cos(world.y*1.57),2.)*(.55+.45*cos(world.x*1.54));
   float grain=texture2D(grainTex,world*.28).r-.79;
   base*=vec3(1.04,1.,.94)*(ambient+.11*lamp+.085*grain);
   base*=.84+.16*smoothstep(.0,.45,facadeHeight+.025);
 }
 if(st.x>-.7&&st.x<-.3&&patternId>.5){
 float X=abs(world.x),Z=world.y;
 bool striped=false;
 if(patternId<1.5)striped=X<.16;
 else if(patternId<2.5)striped=abs(X-.205)<.09;
 else if(patternId<3.5)striped=X<.5&&mod(floor(world.x*6.)+floor(Z*6.),2.)<1.;
 else if(patternId<4.5)striped=X>.82&&abs(st.y-.56)<.086;
 else striped=mod(Z+world.x*.6,1.12)<.23;
 if(striped)base=mix(base,stripeRGB*(.7+.36*max(max(col.r,col.g),col.b)),.93);
 }
 if(st.x>=0.){
 vec3 wall=texture2D(facade,st).rgb;
 base*=wall;
 if(dot(abs(windowRay),vec3(1.))>.01){
   vec3 ray=normalize(windowRay);
   vec2 pane=vec2(fract(st.x*6.),fract(st.y*16.));
   float row=floor(st.y*16.);
   float border=row==0.?.175:row==1.?.228:row==2.?.065:row==4.?.195:row==5.?.113:.024;
   float side=min(pane.x,1.-pane.x);
   float mask=smoothstep(border,border+.014,side)*smoothstep(row>=6.?.39:.1,row>=6.?.42:.13,pane.y)*(1.-smoothstep(.8,.835,pane.y));
   if(row==1.||row==4.)mask*=smoothstep(.18,.21,pane.y)*(1.-smoothstep(.68,.71,pane.y));
   if(row==2.)mask*=1.-smoothstep(.61,.64,pane.y);
   mask*=smoothstep(.012,.032,abs(pane.x-.5))*smoothstep(.012,.032,abs(pane.y-.28));
   float level=floor((facadeHeight-.14)/3.);
   float unit=fract(sin(dot(vec2(floor(st.x*12.),level),vec2(13.7,4.31))+floor(world.x*.003))*91.7);
   float angle=atan(ray.x,ray.z)*.159155+.5;
   vec2 env=vec2(angle+.0015*(unit-.5),clamp(.76-.78*ray.y-facadeHeight*.0018,.015,.985));
   vec3 reflected=texture2D(citySky,env).rgb;
   float sun=pow(max(0.,dot(ray,normalize(vec3(.46,.81,.32)))),110.);
   float closed=step(unit*.76+.06,pane.y)*step(.63,unit);
   vec3 room=mix(base*.68,vec3(.63,.62,.55)*(.89+.08*sin(125.*pane.y)),closed);
   room+=vec3(.71,.48,.23)*step(.89,unit)*smoothstep(.15,.26,pane.y);
   float strength=row>=6.?.26:(row==3.?.73:.53);
   vec3 glass=mix(room,reflected*vec3(.77,.91,1.03),strength)+vec3(1.,.86,.68)*sun*.55;
   if(nightLevel>.5){
    float lit=step(.52,unit);
    vec3 tint=mix(vec3(1.,.94,.82),vec3(1.,.75,.48),smoothstep(.59,.91,unit));
    emission=mask*lit*tint*(.40+.49*fract(unit*17.))*(.68+.32*pane.y);
    glass=mix(glass,vec3(dot(glass,vec3(.3,.59,.11))),.72)*.52;
    // Aerial windows are smaller than pixels. Blend to a diffuse glow.
    if(aerial>.5){
     float distant=smoothstep(.17,.53,fog);
     emission=mix(emission,vec3(.098,.087,.072),distant);
     mask=mix(mask,.38,distant);
    }
   }
   base=mix(base,glass,mask);
   base*=.78+.22*smoothstep(0.,19.,facadeHeight);
   base*=.88+.12*smoothstep(.0,.09,pane.y);
 }
 }else if(st.x< -1.5){base*=texture2D(shadeTex,world*(1.5/2048.)+.5).rgb; if(st.x< -2.5)base*=texture2D(grainTex,world*.19).rrr*1.25;}
 if(nightLevel>0.){
  vec3 shade=vec3(.245,.315,.49);
  if(st.x<0.){
   // Two overlapping low beams, aligned to the vehicle rather than its camera.
   float f=beamPoint.y;
   float spread=1.05+.235*max(0.,f);
   float edge=abs(abs(beamPoint.x)-.78)/spread;
   float cone=(1.-smoothstep(.32,1.,edge))*smoothstep(1.1,3.4,f)*(1.-smoothstep(14.,48.,f));
   shade+=vec3(1.14,1.09,.91)*cone;
   if(st.x< -1.5&&abs(world.x-64.)<68.&&abs(world.y-448.)<68.){
    vec2 curb=abs(mod(world+32.,64.)-32.);
    float glow=exp(-.022*pow(max(0.,12.-min(curb.x,curb.y)),2.));
    shade+=glow*mix(vec3(.81,.24,.17),vec3(.19,.46,.45),.5+.5*sin(.14*(world.x+world.y)));
   }
   if(st.x< -1.5&&abs(world.x)<330.&&abs(world.y)<650.){
    vec2 curb=abs(mod(world+32.,64.)-32.);
    vec2 lamp=vec2(curb.x-10.,abs(mod(world.y+24.4,64.)-32.));
    shade+=vec3(.98,.69,.31)*exp(-.018*dot(lamp,lamp));
   }
   if(st.y>1.5&&st.x== -1.)emission=st.y>2.5?col*.94:vec3(.96,.81,.48);
   if(st.x>-.7)shade+=vec3(.19,.18,.16);
  }
  base=mix(base,base*shade+emission,nightLevel);
 }
 base*=1.-conditions.x*.17;
 if(st.x< -2.5&&conditions.z>.01){
  float puddle=smoothstep(.68,.9,texture2D(grainTex,world*.042).r);
  base=mix(base,base*.65+vec3(.15,.2,.25)*(.22+puddle)*(.4+min(fog*5.,.6)),conditions.z);
 }
 base=mix(base,mix(vec3(.68,.72,.75),vec3(.12,.16,.22),nightLevel),conditions.y*smoothstep(.012,.44,fog));
 if(fog<.53){gl_FragColor=vec4(base,1.);return;}gl_FragColor=vec4(mix(base,atmosphere(gl_FragCoord.xy/skyView.ww*2./vec2(skyView.z,1.)-1.),smoothstep(.53,1.,fog)),1.);}`);
g.linkProgram(program);if(!g.getProgramParameter(program,g.LINK_STATUS))throw Error(g.getProgramInfoLog(program));
g.useProgram(program);g.enable(g.DEPTH_TEST);g.clearColor(0,0,0,0);
const loc=k=>g.getUniformLocation(program,k),wheelbase=loc('wheelbase'),pitch=loc('pitch'),eye=loc('eye'),obj=loc('obj'),view=loc('view');
const attrs=['p','c','uv'].map(k=>g.getAttribLocation(program,k));attrs.forEach(i=>g.enableVertexAttribArray(i));
let data=[],seed=733,rand=()=> (seed=seed*16807%2147483647)/2147483647;
function mesh(){
 const buf=g.createBuffer(),n=data.length/8;g.bindBuffer(g.ARRAY_BUFFER,buf);g.bufferData(g.ARRAY_BUFFER,new Float32Array(data),g.STATIC_DRAW);data=[];return {buf,n}
}
const aerialLoc=loc('aerial'),nightLoc=loc('nightLevel'),headlampLoc=loc('headlamp');
let night=false;
try{night=localStorage.getItem('city.night.1')==='on'}catch{}
function nightButton(){
 document.body.classList.toggle('night',night);
 $('night').textContent=night?'昼にする L':'夜にする L';
 $('night').setAttribute('aria-pressed',String(night))
}
$('night').onclick=()=>{
 night=!night;nightButton();
 try{localStorage.setItem('city.night.1',night?'on':'off')}catch{}
};
nightButton();
const gradeLoc=loc('grade'),poseLoc=loc('roadPose'),elevation=X=>min(14.72,max(0,(-X-128)*.115));
const flightLoc=loc('flight'),ferrisLoc=loc('ferris');
let ferrisAngle=0;
const axleLoc=[loc("frontSetup"),loc("rearSetup")];
const bankLoc=loc('bank');
function draw(m,x=0,z=0,a=0,rigid=false,body=null){
 const lean=body===air?clamp(yaw*(vx*sin(a)+vz*cos(a))*.033,-.61,.61):0;
 g.uniform1f(bankLoc,m.bare?lean:-lean*.055);
 const trafficCut=body&&!body.remote&&body!==air&&abs(x-64)<8&&abs(z)<56;
 const height=trafficCut?(u,v)=>trench(v):(u,v)=>heightAt(u,v,body?.remote?body.deck:(m===player||body===air)&&elevated);
 g.uniform2f(flightLoc,body?.lift||0,(body?.tilt||0)*min(1,(body?.lift||0)*2));
 const slope=rigid?Math.atan((height(x+1.4,z)-height(x-1.4,z))/2.8):0;
 const rise=rigid?Math.atan((height(x,z+1.4)-height(x,z-1.4))/2.8):0;
 g.uniform2f(gradeLoc,rigid?cos(rise):0,sin(rise));
 g.uniform3f(poseLoc,cos(slope),sin(slope),rigid?height(x,z)+.045:0);
 if(m.axles){
  m.axles.forEach(([camber,toe,center],i)=>g.uniform4f(axleLoc[i],camber,toe,i?0:garage?m.steer:body===air?wheel*.53:0,center));
  g.uniform1f(wheelbase,m.base)
 }
 g.bindBuffer(g.ARRAY_BUFFER,m.buf);attrs.forEach((i,j)=>g.vertexAttribPointer(i,j===2?2:3,g.FLOAT,false,32,j*12));
 g.uniform4f(obj,x,z,cos(a),sin(a));g.drawArrays(g.TRIANGLES,0,m.bare&&(body?.stationary||m===player&&!garage&&mobility==='walk'&&!body)?m.bare:m.n)
}
let surface=-1;
function vertex(x,y,z,k,s,u=surface,v=0){data.push(x,y,z,(k>>16)*s/255,((k>>8)&255)*s/255,(k&255)*s/255,u,v)}
const lampColors=new Set([0xffedc1,0xffe2a1,0xfff5d3,0xf6edd4,0xffefd3,0xffedc3,0xffb342,0xffe8be,0xfff8dc,0xfff5cc,0xfffbe0,0xfff6d4]);
function box(x,y,z,w,h,d,k){
 const v=[];for(let i=0;i<8;i++)v.push([x+(i&1?w:-w)/2,y+(i&2?h:0),z+(i&4?d:-d)/2]);
 const material=lampColors.has(k)?22:surface;
 function face(a,b,c,e,s){for(const i of [a,b,c,a,c,e])vertex(...v[i],k,s,material)}
 face(2,3,7,6,1);if(!h)return;
 face(0,1,3,2,.86);face(4,5,7,6,.71);face(0,4,6,2,.65);face(1,5,7,3,.94)
}
function model(m,x,z,w,h,d){
 for(let i=0;i<m.length;i+=4)vertex(x+m[i]*w,m[i+1]*h,z+m[i+2]*d,m[i+3],1)
}
const dark=0x203247,white=0xfff7df,gold=0xffdd39,glass=0x44809a;
// Bake architectural details once. Each row is a six-bay facade.
function texture(unit,size,paint){
 const sheet=document.createElement('canvas');sheet.width=sheet.height=size;
 paint(sheet.getContext('2d'),size);
 g.activeTexture(g.TEXTURE0+unit);g.bindTexture(g.TEXTURE_2D,g.createTexture());
 g.texImage2D(g.TEXTURE_2D,0,g.RGBA,g.RGBA,g.UNSIGNED_BYTE,sheet);g.generateMipmap(g.TEXTURE_2D);
 g.texParameteri(g.TEXTURE_2D,g.TEXTURE_MIN_FILTER,g.LINEAR_MIPMAP_LINEAR);
 g.uniform1i(loc(['facade','grainTex','shadeTex',null,'foliage','wayfinding','metroTex','citySky'][unit]),unit)
}
// A repeating skyline panorama for the glass. Separate seed keeps street generation stable.
texture(7,1024,(q,n)=>{
 let seed=413;
 const noise=()=> (seed=seed*16807%2147483647)/2147483647;
 const sky=q.createLinearGradient(0,0,0,n);
 for(const [t,k] of [[0,'#4579a3'],[.46,'#a8c6d9'],[.75,'#fff1da'],[1,'#47515b']])sky.addColorStop(t,k);
 q.fillStyle=sky;q.fillRect(0,0,n,n);
 for(let layer=0;layer<3;layer++){
  for(let x=-6;x<n;){
   const w=14+Math.floor(noise()*53),y=220+layer*160+noise()*245;
   q.fillStyle=['#9cabb1','#627483','#344653'][layer];q.fillRect(x,y,w,1024-y);
   q.fillStyle='#17293c55';q.fillRect(x,y,w*.32,1024-y);
   q.fillRect(x+w*.45,y-12,w*.32,12);
   for(let j=y+5;j<960;j+=12)for(let i=x+2;i<x+w-3;i+=6){
    q.fillStyle=noise()>.94?'#f5d4a8':noise()>.54?'#bddcef80':'#11243688';
    q.fillRect(i,j,4,7)
   }
   x+=w+noise()*13
  }
 }
});
texture(0,2048,q=>{
 q.scale(2,1);
 // Storefront names are rendered separately.
 const signs=['#724837','#303951','#47684c','#147c85','#232834','#837e74','#b46639','#283742','#197459','#b73727'];
 function rect(k,x,y,w,h){q.fillStyle=k;q.fillRect(x,y,w,h)}
 for(let j=0;j<16;j++){
 const y=j*128,shop=j>=6;
 rect(['#dbd4c5','#95624d','#b7bbc1','#426079','#d5b68f','#819394','#243347','#343537'][min(j,7)],0,y,1024,128);
 for(let i=0;i<6;i++){
 const x=i*171,p=[29,39,11,3,33,19][j]||3;
 if(!shop){
  // Masonry courses, staggered mortar joints and rain stains below sills.
  for(let line=0;line<128;line+=j===1?5:32){
   const step=j===1?18:85.5;
   rect('#231c192b',x,y+line,171,1);
   for(let u=0;u<171;u+=step)
    rect('#17181833',x+u+(j===1&&line%10?9:0),y+line,1,j===1?5:32)
  }
  for(let n=0;n<74;n++)rect(n%3?'#2d282217':'#fffbef33',x+n*73%170,y+n*41%124,1+n%3,1+n%4);
  const shade=q.createLinearGradient(0,y,0,y+20);
  shade.addColorStop(0,'#141c29a8');shade.addColorStop(1,'#141c2900');
  rect(shade,x,y,171,20)
 }
 rect('#141f2d77',x+p-3,y+8,171-2*p+7,105);
 const grad=q.createLinearGradient(0,y,0,y+112);
 grad.addColorStop(0,shop?'#34434d':'#9dbccc');grad.addColorStop(.53,'#536e80');grad.addColorStop(1,'#23394a');
 rect(grad,x+p,y+11,171-2*p,95);
 rect('#192635',x+84,y+10,4,97);rect('#293b4a',x+p,y+34,171-2*p,3);
 rect('#ffffff33',x+p,y+11,3,95);
 if(!shop){
  rect('#14223080',x+p,y+11,171-2*p,7);
  rect('#e6eee880',x+82,y+11,2,95);
  rect('#121d29',x+p,y+103,171-2*p,4);
  rect('#14192066',x+p,y+111,171-2*p,3);
  if((i+j)%3===1)for(let t=0;t<9;t++)rect('#e8e7d5ab',x+p+3,y+14+t*4,77-p,2)
 }
 if((i+j)%3===1)rect('#d5dddb70',x+p,y+12,82-p,48);
 if(j===1||j===4){
  const brick=j===1;
  for(const [top,height] of [[8,16],[91,25]]){
   rect(brick?'#9b6150':'#c8a67f',x,y+top,171,height);
   for(let t=0;t<height;t+=brick?5:24){
    rect('#513d314d',x,y+top+t,171,1);
    if(brick)for(let u=t%10?0:9;u<170;u+=18)rect('#dfc4a454',x+u,y+top+t,1,5)
   }
  }
  rect('#171f27',x+p-3,y+22,177-p*2,5);
  rect('#f0ddbf',x+p-7,y+90,185-p*2,4);
  rect('#25160e80',x+p-7,y+94,185-p*2,4);
 }
 if(j===2){
  rect('#a1a4a5',x,y+81,171,35);rect('#384654',x,y+79,171,4);
  for(let t=0;t<5;t++)rect('#4f555d',x,y+89+4*t,171,2)
 }
 if(shop){
 const shopId=j-6;
 rect(shopId%3===0?'#ecbd84':'#b6d5d9',x+10,y+44,152,4);
 if(i===2||i===3){
 rect('#162632',x+12,y+42,147,80);rect('#63828b',x+18,y+46,135,68);
 rect('#e3d2ab',x+(i===2?137:26),y+75,5,19)
 }else{
 for(let shelf=0;shelf<3;shelf++){
 const Y=y+62+shelf*18;
 rect('#242c33',x+10,Y,150,4);
 for(let n=0;n<10;n++){
 const v=(j*7+i*3+shelf+n*5)%11;
 rect(['#e3b68e','#a96246','#b2ab89','#5e7669','#e6dace'][v%5],x+13+n*14,Y-4-v,10,4+v)
 }
 }
 }
 }
 if(j!==1&&j!==2&&j!==4)rect('#ffffff66',x+p-3,y+107,176-p*2,4);
 rect('#0004',x,y+122,171,6)
 }
 if(shop){
 const n=j-6;
 rect(signs[n],0,y,1024,40);
 rect('#ffda9a',0,y+39,1024,2);

 if(n===6||n===2)for(let u=0;u<32;u++)rect(u%2?signs[n]:'#ebe2d0',32*u,y+41,32,10)
 }
 }
});
texture(1,256,(q,n)=>{
 const im=q.createImageData(n,n);
 for(let i=0;i<im.data.length;i+=4){
 const k=150+rand()*104;im.data.set([k,k,k,255],i)
 }
 // Tileable cloud density in green. Preserve the original asphalt noise in red.
 for(let y=0;y<n;y++)for(let x=0;x<n;x++){
  let density=.5;
  for(let cells=4;cells<=128;cells*=2){
   const u=x*cells/n,v=y*cells/n,a=Math.floor(u),b=Math.floor(v);
   const smooth=t=>t*t*(3-2*t),fx=smooth(u-a),fy=smooth(v-b);
   const sample=(i,j)=>im.data[4*((j%cells)*n+i%cells)]-202;
   density+=((1-fy)*((1-fx)*sample(a,b)+fx*sample(a+1,b))+fy*((1-fx)*sample(a,b+1)+fx*sample(a+1,b+1)))*.008*(4/cells)**.6
  }
  im.data[4*(y*n+x)+1]=255*density
 }
 q.putImageData(im,0,0)
});
const shadowList=[];
function bakeShadows(){
 texture(2,2048,(q,n)=>{
 q.fillStyle='white';q.fillRect(0,0,n,n);q.translate(1024,1024);q.scale(1.5,1.5);
 q.fillStyle='#a7b3c6';q.shadowBlur=4;q.shadowColor='#73899a';
 for(const [x,z,w,d,h] of shadowList){
 const u=x-w/2,v=z-d/2,A=-h*.57,B=h*.36;
 q.beginPath();q.moveTo(u,v);q.lineTo(u+w,v);q.lineTo(u+w,v+d);q.lineTo(u+w+A,v+d+B);q.lineTo(u+A,v+d+B);q.lineTo(u+A,v+B);q.closePath();q.fill()
 }
 })
}
function quad(a,b,c,d,k,s=1){
 for(const p of [a,b,c,a,c,d])vertex(...p,k,s)
}
const buildings=[],nearFacades=[];
function tower(x,z,w,d,h,k){
 // Low, rounded corner buildings leave space for the viaduct and its rails.
 const belowCurve=x===-237&&z===-173||x===147&&z===19;
 if(belowCurve)h=9;
 const kind=belowCurve?2:buildings.length%12;
 const style=[3,0,5,4,1,2,3,1,0,2,4,3][kind],sign=6+Math.floor(rand()*10);
 const tint=[0xd4e3e8,0xfff6e6,0xe4e8e8,0xe9d7c2,0xfff2df,0xe0e0ed,0xa6b6c5,0xe7ecf2,0xf5ebdc,0xced8dc,0xe5d4bd,0xbfd1d9][kind];
 if(h>15&&kind===4)h=15;
 if(h>60&&kind===8)h=48;
 shadowList.push([x,z,w,d,min(65,h)]);
 const steel=kind===7||kind===4?0x905a49:kind===6?0x293c55:kind===10?0xbd9262:0xc6cbca;
 const venue=z===-21?[21,43,-21].indexOf(x):-1;
 if(venue>=0)premises[venue]={x,z:z+d/2+1.74,id:venue,name:venueNames[venue]};
 const round=venue<0&&(kind===2||kind===11);
 buildings.push({x,z,h,kind,w,d,round,steel});
 const level=f=>kind===1?1-.12*Math.floor(f/h*3):kind===7&&f>h*.63?.73:kind===9?1-.26*f/h:1;
 for(let f=0;f<h;f+=3){
 const scale=level(f),W=w*scale,D=d*scale;
 const j=f?style:round?5:sign;
 if(round){
 const n=12;
 for(let r=0;r<n;r++){
 const angle=r*2*PI/n;
 for(const i of [0,1,3,0,3,2]){
 const a=angle+(i&1)*2*PI/n;
 vertex(x+sin(a)*W/2,f+(i&2?3:0)+.14,z+cos(a)*D/2,f?tint:white,.83+.21*sin(angle-.8),.003+.328*(i&1),1+r+(j+(i&2?.012:.988))/16)
 }
 if(f+3===h)quad([x,h+.14,z],[x+sin(angle)*W/2,h+.14,z+cos(angle)*D/2],[x+sin(angle+PI/6)*W/2,h+.14,z+cos(angle+PI/6)*D/2],[x,h+.14,z],steel)
 }
 continue
 }
 for(let r=0;r<4;r++){
 const u=[1,0,-1,0][r],v=[0,1,0,-1][r],width=r%2?D:W,depth=r%2?W:D;
 for(const i of [0,1,3,0,3,2]){
 const t=((i&1)-.5)*width;
 vertex(x+u*t+v*depth/2,f+(i&2?3:0)+.14,z+v*t-u*depth/2,f?tint:0xffffff,[.99,1,.76,.71][r],.002+.996*(i&1),1+r*3+((f?j:6+(sign-6+r*3)%10)+(i&2?.012:.988))/16)
 }
 }
 if(f+3===h||level(f+3)!==scale||kind===3&&f%6===0||kind===5&&f%12===0)
 box(x,f+3,z,W+.47,.23,D+.47,steel);
 if((kind===8||kind===3)&&f>0)for(const s of [-1,1]){
 box(x,f+.14,z+s*(D/2+.47),W*.82,.23,1.06,white);
 box(x,f+.37,z+s*(D/2+.93),W*.82,.74,.09,kind===8?0x62777d:0xc1b29d);
 box(x,f+1.11,z+s*(D/2+.93),W*.82,.054,.12,0x34383a);
 for(const t of [-.27,0,.27])box(x+W*t,f+.35,z+s*(D/2+.51),.09,1.83,.89,0xbab6a8)
 }
 }
 if(!round){
 if(kind===1||kind===4||kind===7){
  for(const side of [-1,1]){
   box(x+side*(w/2-.29),.15,z,.56,2.95,d+.16,0x988e7c);
   box(x,.18,z+side*(d/2+.05),w,.28,.18,0x575452)
  }
 }
 box(x,3.12,z,w+.62,.24,d+.62,0x394758);
 for(const side of [-1,1]){
 if(x===21&&z===-171&&side===-1)continue;
 const canopy=[0x734235,0x283548,0x2f604e,0xa3b4b6,0x343132][sign%5];
 box(x,2.14,z+side*(d*.5+.55),w*.68,.11,1.28,canopy);
 const special=side===1&&venue>=0;
 const label=special?26+venue:16+(sign-6+(side>0?6:0))%10;
 box(x,2.19,z+side*(d*.5+1.16),w*.68,.79,.1,dark);
 stationSign(x,2.21,z+side*(d*.5+1.23),w*.68,.74,label,-side);
 if(special){
  for(const u of [-1,1])box(x+u*1.22,.15,z+d/2+.22,.09,1.98,.12,0x5affcd);
  box(x,.156,z+d/2+.92,2.55,.035,1.6,0x238e80)
 }
 box(x+side*(w*.5+.53),2.12,z,1.22,.11,d*.66,canopy);
 for(const j of [-1,1]){
 box(x+j*w*.472,.15,z+side*d*.497,.53,3.11,.56,steel);
 box(x+j*w*.184,.15,z+side*(d*.5+.05),.11,2.4,.18,0x243139)
 }
 }
 if(kind===6||kind===0||kind===10){
 for(let y=5;y<h-4;y+=12){
 box(x,y,z,w+.36,.36,d+.36,steel);
 box(x,y+.36,z,w+.26,.29,d+.26,0x293d48)
 }
 }
 if([0,5,6,10].includes(kind))for(const s of [-1,1])for(let t=-2;t<=2;t++){
 box(x+s*w/2,.14,z+t*d*.235,.34,h,.25,steel);
 box(x+t*w*.235,.14,z+s*d/2,.25,h,.34,steel)
 }
 }
 if(!round){
 const W=w*level(h-3),D=d*level(h-3);
 for(const side of [-1,1]){
  box(x+side*(W/2-.12),h+.2,z,.21,.64,D,steel);
  box(x,h+.2,z+side*(D/2-.12),W,.64,.21,steel);
  box(x+side*W*.29,h+.22,z,1.35,1.04,D*.35,0xa4a69e);
  for(let j=-1;j<=1;j++)box(x+side*W*.29,h+1.27,z+j*D*.11,1,.04,D*.085,0x495659)
 }
 }
 box(x,h+.14,z,w*.34,1.62,d*.31,0x747f89);
 if(kind===1||kind===6||kind===11){
 box(x,h+1.7,z,w*.21,3,d*.2,steel);box(x,h+4.7,z,.32,9,.32,steel);box(x,h+13.7,z,.43,.5,.43,0xff4b30)
 }
 if(kind===4){
 for(const s of [-1,1])for(let r=0;r<5;r++)box(x+s*3,h+.2+r*.65,z,4.6-r*.7,.72,d*.59,0x9e5143)
 }
 if(kind===7||kind===10){
 box(x+w*.5,6,z,.42,10,1.9,0x912b32);
 for(let j=0;j<5;j++)box(x+w*.5+.22,7+j*1.7,z,.09,.65,1.28,0xffedc3)
 }
}
function car(k,hero=false,patrol=false){
 surface=21;box(0,.055,0,2.18,0,4.45,0x272c35);surface=-1
 if(hero&&models.car)model(models.car,0,0,2,1.55,4.4);
 else{
 const rubber=0x191d23,trim=0x272e35;
 // Cross sections along the chassis, from diffuser to nose.
 const slices=hero?[[-2.21,.86,.87],[-2.14,.942,.956],[-2.04,.988,1.006],[-1.82,1.013,1.038],[-1.42,1.03,1.048],[-1.19,1.016,1.023],[-.91,.991,.99],[-.35,.978,.961],[.42,.982,.937],[.88,1,.92],[1.36,1.027,.91],[1.62,1.006,.87],[1.91,.963,.794],[2.09,.906,.725],[2.19,.82,.66]]:[[-2.21,.84,.87],[-1.94,1.01,1.02],[-1.34,1.03,1.04],[.87,.98,.91],[1.55,1,.87],[2.19,.82,.66]];
 function section([z,w,h],s){
 if(hero)return [[0,.18,z],[s*w*.91,.205,z],[s*w*.97,.29,z],[s*w*.99,.44,z],[s*w,.66,z],[s*w*.994,h*.89,z],[s*w*.959,h*.962,z],[s*w*.88,h,z],[s*w*.69,h+.021,z],[0,h+.034,z]];
 return [[0,.18,z],[s*w*.92,.22,z],[s*w,.53,z],[s*w*.99,h-.09,z],[s*w*.89,h,z],[0,h+.035,z]]
 }
 for(const s of [-1,1]){
 for(let i=0;i<slices.length-1;i++){
 const A=section(slices[i],s),B=section(slices[i+1],s);
 for(let j=0;j<A.length-1;j++)quad(A[j],A[j+1],B[j+1],B[j],j? k:trim,(hero?[.54,.55,.68,.81,.97,1.17,1.36,1.14,1]:[.5,.65,.83,1.18,1])[j])
 }
 for(const line of [slices[0],slices[5]]){
 const P=section(line,s);for(let i=1;i<P.length-1;i++)quad(P[0],P[i],P[i+1],P[0],k,.78)
 }
 const shoulder=[s*.91,1,-1.5],roof=[s*.68,1.47,-.58],front=[s*.68,1.47,.34],hood=[s*.86,.92,1.18];
 quad(shoulder,roof,front,hood,0x263f50);
 quad(shoulder,roof,[0,1.5,-.58],[0,1.06,-1.5],0x314858);
 quad(front,hood,[0,.965,1.18],[0,1.5,.34],0x62869b);
 quad(roof,front,[0,1.5,.34],[0,1.5,-.58],k,1.16);
 quad(shoulder,roof,[s*.58,1.49,-.58],[s*.72,1.02,-1.5],k);
 quad([s*.84,.96,-.27],[s*.69,1.48,-.27],[s*.69,1.48,-.16],[s*.84,.96,-.16],trim);
 box(s*1.02,.97,.72,.26,.12,.24,k);box(s*1.02,.99,.59,.21,.075,.02,0x90b0bf);
 if(!hero){
 box(s*.59,.64,-2.222,.55,.155,.035,0x681323);
 box(s*.59,.715,-2.244,.49,.045,.02,0xff4234);
 box(s*.57,.49,2.19,.46,.104,.04,0xe7f6ff);
 box(s*.67,.235,-2.22,.23,.1,.11,0x909596);box(s*.67,.248,-2.28,.18,.071,.02,rubber);
 }
 for(const t of [-1,1]){
 const Z=t*1.41,n=hero?40:24;
 const ring=(i,r,w)=>[s*w,.385+r*cos(i*PI*2/n),Z+r*sin(i*PI*2/n)];
 for(let i=0;i<n;i++){
 quad(ring(i,.38,.83),ring(i,.38,1.06),ring(i+1,.38,1.06),ring(i+1,.38,.83),rubber);
 quad(ring(i,.38,1.06),ring(i,.25,1.065),ring(i+1,.25,1.065),ring(i+1,.38,1.06),trim);
 if(hero){
 quad(ring(i,.25,1.065),ring(i,.221,1.073),ring(i+1,.221,1.073),ring(i+1,.25,1.065),0xc2cbd1,.82+.27*cos(i*2*PI/n));
 quad(ring(i,.221,1.069),ring(i,0,1.069),ring(i+1,0,1.069),ring(i+1,.221,1.069),0x313944);
 surface=-4;
 if(i%[6,5,10,6,12,5,10,6,5,12][id]===0){
 const width=tall||pickup?2.3:1.1;
 quad(ring(i,.23,1.078),ring(i+width,.23,1.078),ring(i+4,.044,1.081),ring(i,.044,1.081),0xd5dadf,.81+.18*cos(i*PI/30));
 if(id===1||id===8)quad(ring(i+2,.23,1.078),ring(i+2.6,.23,1.078),ring(i+2,.075,1.081),ring(i+1,.075,1.081),0x9ba3ac)
 }
 quad(ring(i,.059,1.082),ring(i,0,1.082),ring(i+1,0,1.082),ring(i+1,.059,1.082),0x8b98a3);
 surface=-1
 }else quad(ring(i,.25,1.065),ring(i,.055,1.07),ring(i+1,.055,1.07),ring(i+1,.25,1.065),i%2?0xa9b1b8:rubber)
 }
 }
 }
 box(0,.32,-2.215,1.55,.14,.04,trim);box(0,.53,-2.232,.5,.19,.04,0xece8d9);
 for(let i=-2;i<=2;i++)box(i*.072,.578,-2.257,.036,.075,.01,trim);

 }
 if(patrol){const trim=0x141c24;
  box(0,1.51,0,1.27,.09,.34,trim);
  for(const s of [-1,1]){
   surface=27;box(.41*s,1.6,0,.51,.13,.32,0xff1122);surface=-1;
   box(1.015*s,.38,0,.046,.29,2.29,trim)
  }
  stationSign(0,.43,-2.29,1.38,.21,47)
 }
 return mesh()
}
// Metallic fastback. Each section describes the waist, crown and greenhouse.
// Model, class, paint, body length, roof height, acceleration, steering response.
const clampMat=n=>max(-1,min(1,n));
const fleet=[
 ['01','スポーツクーペ',0x669bc7,1,1,1,1],
 ['02','サーキット仕様',0xda302b,1.02,.92,1.23,1.08],
 ['03','ショートハッチ',0x49c9ae,.84,1.1,.86,1.19],
 ['04','スポーツセダン',0xd5d9df,1.06,1.04,1.02,.97],
 ['05','クロスオーバー',0xd57625,1.01,1.24,.89,.91],
 ['06','ロングセダン',0x323849,1.11,1.035,1.09,.88],
 ['07','オープンカー',0xf7b51e,.92,.93,1.07,1.16],
 ['08','ツーリングワゴン',0x2b6757,1.065,1.09,.97,.98],
 ['09','ミッドシップ',0x9050cb,1.035,.84,1.32,1.05],
 ['10','ピックアップ',0xc0a577,1.12,1.21,.92,.84],
];
// Shared chassis families, with model-specific rooflines and running gear.
const additions=[
 ['港 軽トラック',9,.75,1.18,.71],['ミコ 軽ハッチ',2,.74,1.07,.72],['汐 ロードスター',6,.87,.94,1.05],['環 スポーツハッチ',2,.99,.95,1.21],
 ['結 軽ワゴン',7,.75,1.23,.74],['北斗 パネルバン',9,1.08,1.39,.79],['羽 コンパクト',2,.86,.98,.92],['碧 ファストバック',3,1.04,.95,1.12],
 ['澪 タルガ',6,.93,1,1.18],['岳 四駆',4,.95,1.28,.96],['翼 ラリー',2,.93,1,1.2],['環 Rクラブ',1,.98,.93,1.28],
 ['港 平ボディ',9,1,1.26,.83],['燕 軽スポーツ',6,.75,.9,.96],['霧 シューティングブレーク',7,1.04,.94,1.16],['泉 ハイブリッド',3,.98,1,.88],
 ['銀 ハイヤー',5,1.15,1.04,.98],['朱 スーパースポーツ',8,1,.88,1.35],['野 キャンパー',9,1.13,1.44,.76],['陸 クロス',4,1.05,1.13,1.04],
 ['潮 サーフワゴン',7,1.09,1.08,.96],['結 スライド',7,.85,1.24,.86],['忍 ベルリネッタ',8,1.04,.81,1.31],['宵 カブリオレ',6,1.07,.97,1.14],
 ['京 タクシー',5,1.04,1.09,.97],['風 ヒルクライム',1,.96,.91,1.33],['郷 軽ダンプ',9,.76,1.21,.69],['雫 シティEV',2,.81,1.04,1.01],
 ['星 GTワゴン',7,1.12,.98,1.15],['凪 ラグジュアリー',5,1.12,.97,1.18],['霞 スピードスター',6,.9,.85,1.26],['磯 オフロード',4,.88,1.22,.91],
 ['影 トラック仕様',8,1.06,.86,1.36],['暁 RSセダン',3,1.07,.99,1.22],['峰 ロング四駆',4,1.14,1.29,.98],['港 冷蔵車',9,.93,1.34,.75],
 ['梢 ツアラー',7,1.02,1.02,1.03],['翼 ホットハッチ',2,.91,.97,1.14],['雷 耐久GT',1,1.09,.89,1.29],['光 V12',8,1.1,.91,1.34]
];
additions.forEach(([name,type,l,h,p],i)=>fleet.push([String(i+11),name,
 [0xe6e8e4,0x78bbae,0xb52134,0xf3f1e8,0x536e90,0xabb4bc,0xffab30,0x223445,0x276fa1,0x827b54,0x254892][i%11],l,h,p,1.96-l*.92-(h-1)*.35]));
fleet.push(['51','警らパトカー',0xf7f9f9,1.07,1.035,1.16,1.02]);
const beaconLoc=loc('beacon');
let selected=0,garage=true,garageAngle=.86;
const cache=[];
const bikeStart=fleet.length;
const bikeNames=['隼風','紅蓮','蒼雷','黒潮','白夜','山猫','砂嵐','疾風','岩燕','飛鳥','海王','月影','琥珀','鉄馬','夕凪','北斗','霧島','雷鳥','旅烏','雪峰'];
bikeNames.forEach((name,i)=>{
 const type=Math.floor(i/5),variant=i%5;
 fleet.push([String(fleet.length+1),name+' '+['スポーツ','モトクロス','クルーザー','アドベンチャー'][type]+' '+[250,400,500,750,1000][variant],
 [0xe33422,0xf5a519,0x2364cc,0x259476,0xe8eee9][(i+type)%5],.52,1.29,[1.19,.95,.94,1.02][type]+variant*.06,[1.15,1.24,.94,1.08][type]-.014*variant])
});
const raceStart=fleet.length;
// Name, colour, length, roof height, cabin centre, canopy width, nose, wing, accent.
const racers=[
 ['雷鳴 GT3',0xc61e35,1.04,1.29,-.28,.61,.68,1.34,0xffffff],
 ['青嵐 LM',0x174bb5,1.13,1.08,-.08,.43,.57,1.08,0xffdf39],
 ['陽炎 スプリント',0xf89516,.93,1.34,-.5,.65,.72,1.47,0x202635],
 ['雪豹 ラリー',0xe8edf6,.91,1.48,-.58,.68,.85,1.56,0x1647ae],
 ['紫電 ツーリング',0x6038b5,1.07,1.42,-.33,.71,.8,1.39,0x5cffe4],
 ['翡翠 プロト',0x068974,1.09,1.13,.14,.46,.61,1.23,0xfff2da],
 ['玄武 耐久GT',0x232835,1.12,1.25,-.44,.57,.77,1.27,0xff6128],
 ['日輪 ヒルクライム',0xf4cc14,.98,1.38,-.12,.62,.7,1.68,0x1e2131],
 ['白鷺 ロングテール',0xe5efe5,1.17,1.16,.06,.5,.59,1.16,0xc82434],
 ['紅蓮 タイムアタック',0x941328,1.015,1.21,-.24,.55,.63,1.52,0xffc448]
];
racers.forEach(([name,k,l,h],i)=>fleet.push([String(fleet.length+1),name,k,l,1,1.42+(1.5-h)*.38,1.27-(l-.9)*.42]));
const isBike=i=>i>=bikeStart&&i<raceStart;
const bikeAxle=i=>[.71,.745,.84,.79][Math.floor((i-bikeStart)/5)]+(i-bikeStart)%5*.009;
const carWidth=i=>i>=raceStart?[1.015,1.045,.985,.962,1.006,1.051,1.029,.994,1.041,1.034][i-raceStart]:i<10?1:fleet[i][3]<.8?.69:fleet[i][3]<.95?.82:.91;
const bodyRadius=i=>isBike(i)?.40:1.045*carWidth(i);
const bodyHalf=i=>isBike(i)?bikeAxle(i):2.24*fleet[i][3]-bodyRadius(i);
function motorcycle(id){
 const i=id-bikeStart,t=Math.floor(i/5),v=i%5,base=bikeAxle(id);
 const seat=[.81,.91,.69,.86][t],bar=[.99,1.18,1.09,1.16][t],reach=[.26,.07,-.04,.11][t];
 const black=0x161b23,steel=0xaab6bf,white=0xfafafa,old=surface;
 // Ellipsoids oriented along a limb or a mechanical part.
 function oval(x,y,z,w,h,d,k,angle=0,paint=false){
  surface=paint?20:-1;
  const point=(j,l)=>{
   const a=j*PI/8,b=l*PI/8,Y=h*sin(b),Z=d*cos(b)*sin(a);
   return [x+w*cos(b)*cos(a),y+Y*cos(angle)-Z*sin(angle),z+Y*sin(angle)+Z*cos(angle)]
  };
  for(let j=0;j<16;j++)for(let l=-4;l<4;l++)
   quad(point(j,l),point(j+1,l),point(j+1,l+1),point(j,l+1),k,.72+.24*sin((l+.5)*PI/8)+.1*cos(j*PI/8));
  surface=-1
 }
 function link(x,y,z,Y,Z,r,k,paint=false){
  oval(x,(y+Y)/2,(z+Z)/2,r,hypot(Y-y,Z-z)/2+r*.55,r,k,Math.atan2(Z-z,Y-y),paint)
 }
 surface=21;
 for(let j=0;j<32;j++){
  const edge=n=>[.245*cos(n*PI/16),.009,(base+.32)*sin(n*PI/16)];
  for(const n of [j,j+1])vertex(...edge(n),0x393a3b,1);
  vertex(0,.009,0,0x13181d,1)
 }
 for(const side of [-1,1]){
  const z=side*base,width=(side>0?.066:.09)+v*.003;
  surface=-4;
  const ring=(j,r,x)=>[x,.385+r*cos(j*PI/24),z+r*sin(j*PI/24)];
  for(let j=0;j<48;j++){
   const p=(j,l)=>ring(j,.31+.074*cos(l*PI/6),width*sin(l*PI/6));
   for(let l=0;l<12;l++)quad(p(j,l),p(j+1,l),p(j+1,l+1),p(j,l+1),t===1&&j%2?0x343637:0x191c20,.8+.18*cos(j*PI/24));
   for(const s of [-1,1]){
    const band=(r,R,x,k)=>quad(ring(j,r,x),ring(j+1,r,x),ring(j+1,R,x),ring(j,R,x),k);
    band(.25,.287,s*.046,steel);band(.045,.145,s*.052,j%3?0x8a929b:0x50565b);
    if(j%(t===1?2:6)===0)quad(ring(j,.26,s*.04),ring(j+.45,.26,s*.04),ring(j+2,.04,s*.04),ring(j,.04,s*.04),steel)
   }
  }
  link(side*.107,.385,base,bar,.43,.034,0xd3a756);
  link(side*.105,.385,-base,.48,.04,.047,steel);
  link(side*.15,.48,-.06,.77,.38,.04,black);
  box(side*.2,.37,-.09,.17,.04,.09,steel);
  if(t===3)box(side*.255,.6,-.62,.23,.33,.44,0x3a4650)
 }
 oval(0,.52,0,.2,.24,.27,0x414951);
 for(let j=0;j<6;j++)box(0,.47+j*.035,.08,.415,.012,.31,steel);
 link(.22,.34,.16,.55,-.8,.068,steel);
 oval(0,seat-.05,-.34,.15,.083,.45,black);
 oval(0,seat-.1,-.57,.16,.093,.35,white,.16,true);
 oval(0,seat+.034,.18,.19+v*.009,.15,.3,white,-.18,true);
 oval(0,.82,base,.116,.035,.27,white,0,true);
 if(t===0)oval(0,.71,.35,.235,.32,.23,white,.28,true);
 oval(0,bar-.08,.535,.156,.145,.126,white,0,true);
 if(t===0||t===3)oval(0,bar+.093,.52,.15,.18,.038,0x375163,-.31);
 oval(0,bar-.074,.65,.11,.066,.03,0xfffbd8);
 surface=22;box(0,seat-.11,-.91,.19,.048,.044,0xfa2024);surface=-1;
 box(0,bar,.43,.777,.04,.042,black);
 // Mirrors, radiator, foot controls and a perforated silencer.
 for(const side of [-1,1]){
  if(t!==1){
   link(side*.34,bar,.45,bar+.16,.49,.014,black);
   oval(side*.34,bar+.17,.49,.077,.05,.03,black);
   oval(side*.34,bar+.17,.467,.068,.041,.014,0x93b7c5)
  }
  oval(side*.2,.49,-.035,.037,.117,.13,0x747e86);
  oval(side*.23,.49,-.035,.014,.086,.094,0x303740);
  for(let n=0;n<6;n++)oval(side*.244,.49+.073*sin(n*PI/3),-.035+.078*cos(n*PI/3),.006,.009,.009,steel);
  link(side*.117,.39,-base,.8,-.33,.021,0xbc3430);
  if(t===1||t===3)link(side*.121,.385,base,.74,base-.14,.049,white,true)
 }
 oval(.22,.55,-.796,.052,.048,.022,black);
 for(let j=0;j<7;j++)box(0,.47+j*.031,.343,.29,.011,.036,0x30363e);
 const bare=data.length/8;
 const hip=seat+.052,shoulder=hip+(t===0?.413:.505);
 link(0,hip,-.21,shoulder,reach,.187,black);
 oval(0,shoulder-.07,reach-.025,.243,.16,.157,white,0,true);
 for(const s of [-1,1]){
  link(s*.195,hip,-.215,seat-.192,.139,.098,0x283141);
  link(s*.218,seat-.192,.139,.435,-.09,.073,black);
  oval(s*.217,.438,-.031,.078,.067,.157,black);
  oval(s*.224,seat-.19,.155,.075,.084,.07,steel);
  link(s*.24,shoulder,reach,bar+.043,.116,.081,white,true);
  link(s*.273,bar+.043,.116,bar,.429,.063,black);
  oval(s*.294,bar,.43,.077,.064,.078,black)
 }
 oval(0,shoulder+.091,reach,.103,.138,.105,black);
 oval(0,shoulder+.236,reach+.052,.156,.178,.178,white);
 oval(0,shoulder+.24,reach+.115,.16,.094,.147,0x182e40);
 oval(0,shoulder+.26,reach+.14,.151,.028,.127,0x527f97);
 oval(0,shoulder+.144,reach+.127,.136,.066,.125,white,0,true);
 for(const side of [-1,1]){
  oval(side*.155,shoulder+.228,reach+.057,.009,.033,.033,steel);
  oval(side*.162,shoulder+.228,reach+.057,.006,.019,.019,black);
  oval(side*.294,bar+.034,.452,.065,.033,.042,0x3e4751);
  oval(side*.231,seat-.177,.181,.05,.063,.049,black)
 }
 for(let j=-2;j<=2;j++)box(j*.019,shoulder+.125,reach+.25,.011,.024,.008,black);
 if(t===1)oval(0,shoulder+.35,reach+.18,.16,.021,.145,white,0,true);
 surface=old;
 return {...mesh(),bare,base,axles:[[0,0,0],[0,0,0]],steer:0}
}
function fastback(modelId){
 if(isBike(modelId))return motorcycle(modelId);
 const ri=modelId-raceStart,race=racers[ri];
 const d=designs[modelId],color=id=>parseInt(d[id].slice(1),16);
 function paintedBox(...args){
  const old=surface;surface=20;box(...args,k);surface=old
 }
 const scaleX=carWidth(modelId);
 const id=race?[1,8,1,2,3,8,5,7,8,1][ri]:modelId===50?3:additions[modelId-10]?.[1]??modelId;
 const [,,,length,height]=fleet[modelId],k=0xfdfdfd,trim=0x171e27,rubber=0x111820;
 const tall=[2,4,7].includes(id),sedan=id===3||id===5,open=id===6,pickup=id===9;
 // Each outline defines roof, shoulder, overhangs and cabin width in centimetres.
 const shapes=[null,
 [[91,97,101,105,110,119,137,145,148,146,140,126,106,95,89,80,72,65,61],85,76,64,98,78,57],
 [[103,120,141,149,151,152,153,153,153,152,149,137,115,103,99,95,90,83,77],96,89,75,96,86,71],
 [[91,96,99,100,101,108,134,147,152,151,145,130,108,98,96,90,84,79,73],88,86,69,94,85,67],
 [[110,119,139,148,151,152,153,154,154,154,152,145,122,112,110,108,105,101,96],101,99,81,99,93,89],
 [[95,99,101,102,104,117,141,149,151,151,147,132,111,102,100,97,93,89,85],91,90,73,97,90,80],
 [[84,88,91,93,94,93,92,91,90,90,91,93,93,90,87,82,76,69,62],81,77,65,90,74,56],
 [[102,116,135,145,149,151,152,153,153,152,148,135,113,102,98,94,89,83,78],96,87,76,93,82,71],
 [[91,98,103,106,108,108,115,129,140,147,149,140,115,98,88,79,70,64,59],89,74,61,103,76,54],
 [[105,108,108,108,108,110,143,151,152,152,151,146,124,112,110,109,107,105,102],101,100,82,101,94,94]
 ];
 const profile=id===0?[]:[-224,-218,-202,-179,-155,-125,-87,-55,-23,12,39,66,104,126,155,183,204,218,222].map((z,i)=>{
 if(race){
  const u=z/100,front=max(0,u-1.28),rear=max(0,-u-1.45);
  const arch=Math.exp(-((abs(u)-1.41)**2)/.16);
  const belt=.79+.07*arch-.12*front+.025*cos(ri);
  const canopy=Math.exp(-(((u-race[4])/(ri===3?1.29:.84+.06*(ri%4)))**4));
  const crown=max(belt+.035,.88+(race[3]-.88)*canopy-(.88-race[6])*front);
  return [u,.946+.115*arch-.14*front**2-.09*rear**2,belt,crown,race[5]+(.82-race[5])*(1-canopy)]
 }
 const [roof,rear,front,cabin,hip,tail,nose]=shapes[id];
 if(modelId>=10&&!pickup)roof[i]+=((modelId%7)-3)*2.6*Math.exp(-((z+95)**2)/5400);
 if(pickup){
  const top=[86,86,86,86,86,86,86,86,86,87,87,87,87,87,86,84,82,80,78][i];
  return [z/100,i<14?.96:.91,.76,top/100,.81]
 }
 // The front and rear taper independently on cars sharing a platform.
 if(modelId>=10&&modelId<50){
  const tailBias=.055*sin(modelId*1.7),noseBias=.046*cos(modelId*2.3);
  roof[i]+=100*(tailBias*Math.exp(-((z+200)**2)/1800)+noseBias*Math.exp(-((z-184)**2)/2000))
 }
 const waist=rear+(front-rear)*i/18;
 const w=i<3?[tail,tail*.45+hip*.55,hip][i]:i>15?[hip*.99,(hip+front)/2,front][i-16]:
 hip+(id===8?6:4)*Math.exp(-((Math.abs(z)-142)**2)/1600);
 const belt=min(roof[i]-4,i>14?waist+(nose-waist)*(i-14)/4:waist+3);
 return [z/100,w/100,belt/100,roof[i]/100,min(w-8,cabin+max(0,abs(z)-60)*.085)/100]
 });
 function section([z,w,b,h,r],s){
 const p=(width,y)=>[width*s,y,z];
 return [p(0,.145),p(w*.87,.159),p(w*.962,.24),p(w*.989,.39),p(w*.975,.54),p(w,.72*b),p(w*1.002,.85*b),p(w*.989,.933*b),p(w*.956,b),p(w*.883,b+.01),p(r+.044,b+(h-b)*.81),p(r,h-.035),p(r*.91,h-.009),p(r*.64,h+.009),p(r*.29,h+.018),p(0,h+.019)]
 }

 if(id===0){
 const palette={paint:k,glass:color("glassTint"),dark:trim,tire:0x202125,alloy:0xdbe0e4,disc:0x7f8489,red:0xbb291c,hub:0x444956,spoke:0xd5d9df};
 gtGeometry((point,m,n,l)=>{
 if(n)vertex(...point,palette[m],l,Math.atan2(n[2],n[0])/PI-6.5,Math.asin(n[1])+(m==='paint'?10:m==='glass'?5:0));
 else vertex(...point,palette[m],l,m==='spoke'||m==='hub'?-4:m==='paint'?20:-1)
 })
 }
 for(let i=0;i<48;i++){
 const shadow=j=>[1.035*Math.sign(cos(j*PI/24))*abs(cos(j*PI/24))**.61,.009,2.21*Math.sign(sin(j*PI/24))*abs(sin(j*PI/24))**.61];
 surface=21;quad([0,.009,0],shadow(i),shadow(i+1),[0,.009,0],0x1c2025);surface=-1
 }
 for(const s of [-1,1]){
 if(id!==0){
 // Interpolate each contour without moving the seams between body panels.
 const rows=profile.map(p=>section(p,s));
 const interp=(points,i,t)=>{
 const A=points[max(i-1,0)],B=points[i],C=points[i+1],D=points[min(i+2,points.length-1)];
 return B.map((b,k)=>{
 const c=C[k],m=(c-A[k])*.5,n=(D[k]-b)*.5;
 return b+t*(m+t*(3*(c-b)-2*m-n+t*(2*(b-c)+m+n)))
 })
 };
 const cols=3,steps=4,grid=[];
 for(let i=0;i<=(rows.length-1)*steps;i++){
 const base=min(rows.length-2,Math.floor(i/steps)),t=i/steps-base;
 const strip=rows[0].map((_,j)=>interp(rows.map(r=>r[j]),base,t));
 // Cut a curved wheel opening through the sill and lower door skin.
 const gap=abs(abs(strip[0][2])-1.41)*length;
 const lip=.385+Math.sqrt(max(0,.426**2-gap**2))-max(0,gap-.426)*6;
 if(lip>.16)for(let j=1;j<9;j++){
 strip[j][1]=lip+(strip[j][1]-.16)*(strip[8][1]-lip)/(strip[8][1]-.16);
 }
 const curve=[];
 for(let u=0;u<=(strip.length-1)*cols;u++){
 const b=min(strip.length-2,Math.floor(u/cols));
 curve.push(interp(strip,b,u/cols-b))
 }
 grid.push(curve)
 }
 const diff=(p,q)=>p.map((v,i)=>v-q[i]);
 const samples=grid.map((line,i)=>line.map((P,j)=>{
 const U=diff(line[min(j+1,line.length-1)],line[max(0,j-1)]);
 const V=diff(grid[min(grid.length-1,i+1)][j],grid[max(0,i-1)][j]);
 let nx=s*(U[1]*V[2]-U[2]*V[1]),ny=s*(U[2]*V[0]-U[0]*V[2]),nz=s*(U[0]*V[1]-U[1]*V[0]);
 if(j===line.length-1)nx=0;
 const inv=1/(hypot(nx,ny,nz)||1);
 return {P,az:Math.atan2(nz,nx)/PI-6.5,elev:Math.asin(max(-1,min(1,ny*inv))),shade:.75+.21*ny*inv+.08*(nx-nz)*inv}
 }));
 for(let m=0;m<grid.length-1;m++)for(let u=0;u<grid[0].length-1;u++){
 const i=Math.floor(m/steps),j=Math.floor(u/cols);
 if(open&&i>=5&&i<=10&&j>=9)continue;
 const side=j===9&&i>=(tall?2:pickup?(modelId>=10?9:6):id===8?7:5)&&i<=11&&!(sedan||tall?m===32||tall&&m===18:false)&&!open;
 const glass=race?j>=9&&((j===9&&i>=6&&i<=11&&m!==32)||(j>=11&&(i===5||i===6||i===10||i===11))):!pickup&&(side||j>=12&&((tall?i===1||i===2:pickup?i===5:sedan?i===5||i===6:id===8?i>=6&&i<=7:i>=3&&i<=6)||i>=10&&i<=12));
 const livery=race&&((j>=12&&[14,13,11,15,13,14,12,15,14,13][ri]===j&&(ri%3!==1||s>0))||
   (j===3+ri%4&&m>13+ri&&m<48+ri)||(j===7&&ri%2===1&&m%8<4));
 const seam=!race&&j>=3&&j<=8&&(m===43||m===(sedan||tall?30:21))&&abs(samples[m][u].P[2])<1.04;
 const paint=seam?0x232932:glass?color("glassTint"):livery?race[8]:j<2||j===9&&!side&&i>=5&&i<=11?trim:k;
 const A=samples[m],B=samples[m+1];
 for(const pt of [A[u],A[u+1],B[u+1],A[u],B[u+1],B[u]]){
 vertex(...pt.P,paint===k?0xffffff:paint,pt.shade,pt.az,pt.elev+(glass?5:paint===k?10:0))
 }
 }
 for(const i of [0,profile.length-1]){
 const P=section(profile[i],s);
 surface=20;for(let j=1;j<P.length-1;j++)quad(P[0],P[j],P[j+1],P[0],k,.61);surface=-1
 }
 }
 if(+d.stockSide)box(s*.972,.159,0,.094,.097,2.18,trim);
 box(s*.963,.78,-.55,.048,.038,.231,0xb7cfdd);
 if(race){
  box(s*.887,.847,.65,.362,.04,.069,trim);
  box(s*1.06,.864,.65,.175,.088,.135,race[8]);
  box(s*1.065,.875,.579,.15,.061,.013,0x7c939c)
 }else{
 box(s*.961,id===0?.91:.976,.694,.192,.043,.067,trim);
 box(s*1.06,id===0?.951:1.009,.696,.214,.085,.151,color("mirror"));
 box(s*1.06,id===0?.952:1.01,.613,.183,.066,.023,0x526978)
 }
 panel(s*.51,.447,2.254,.456,.124,4,450,1016,144);
 // Rolled steel exhaust tips, recessed bores and bumper vents.
 for(let i=0;i<32;i++){
 const tube=(j,r,z)=>[s*.615+d.exhaust/200*r*cos(j*PI/16),.268+.067*r*sin(j*PI/16),z];
 quad(tube(i,1,-2.19),tube(i+1,1,-2.19),tube(i+1,1,-2.31),tube(i,1,-2.31),0x89929a,.7+.3*sin(i*PI/16));
 quad(tube(i,1,-2.31),tube(i+1,1,-2.31),tube(i+1,.81,-2.31),tube(i,.81,-2.31),color("tip"));
 quad(tube(i,.81,-2.308),tube(i+1,.81,-2.308),tube(i,0,-2.308),tube(i,0,-2.308),0x080a0e)
 }
 for(let j=0;j<5;j++)box(s*.644,.348+j*.042,-2.25,.41,.025,.045,trim);
 box(s*.653,.55,-2.254,.31,.019,.032,0xac1622);
 for(let j=0;j<5;j++)box(s*.642,.22+j*.038,2.223,.26,.025,.051,trim);
 if(id===0){
 // Wrap the light housing into the rear quarter panel.
 const path=[[.827,-2.268],[.903,-2.224],[.954,-2.157],[.982,-2.067],[1.003,-1.96]];
 for(let j=0;j<4;j++){
 const P=(i,y)=>[s*path[i][0],y+i*.012,path[i][1]];
 for(const [y,h,color] of [[.625,.128,0x301622],[.704,.018,0xff2738],[.661,.009,0xba1b27]]){
 const q=(i,t)=>{const v=P(i,t);if(y>.625){v[0]+=.003*s;v[2]-=.003}return v};
 quad(q(j,y),q(j+1,y),q(j+1,y+h),q(j,y+h),color)
 }
 }
 }
 surface=20;if(id!==0)for(const axle of [-1,1]){
 const arc=(i,r)=>[s*1.044,.38+r*sin(i*PI/24),axle*1.41+r*cos(i*PI/24)/length];
 for(let i=0;i<24;i++)quad(arc(i,.382),arc(i,.419),arc(i+1,.419),arc(i+1,.382),k,.49+.65*sin(i*PI/24))
 }
 surface=-1;for(const t of [-1,1]){
 const key=t>0?'F':'R',Z=t*1.41,n=120,R=d['rimSize'+key]/200;
 const center=.945+d['track'+key]/100,width=d['tire'+key]/200,face=center+width;
 const alloy=color('alloy'+key),count=clamp(+d['spokes'+key],3,20);
 const ring=(i,r,w)=>[s*w,.385+r*cos(i*PI*2/n),Z+r*sin(i*PI*2/n)/length];
 function band(i,r,w,b,h,k,shade=1){
  quad(ring(i,r,w),ring(i,b,h),ring(i+1,b,h),ring(i+1,r,w),k,shade)
 }
 surface=-4.5;
 for(let i=0;i<n;i++){
  band(i,.38,center-width,.38,face,rubber,.81+.18*cos(i*2*PI/n));
  for(const q of [-.55,0,.55])band(i,.381,center+q*width-.006,.381,center+q*width+.006,0x080a0e);
  band(i,.38,center-width,0,center-width,trim);
  band(i,.38,face,R,face+.005,trim);
  band(i,R,face+.005,R-.022,face+.013,alloy,.81+.19*cos(i*2*PI/n));
  band(i,R-.022,face+.009,0,face+.009,0x313944);
  band(i,R*.8,face+.011,R*.29,face+.011,0x84888c);
  if(i>18&&i<42)band(i,R*.85,face+.014,R*.48,face+.014,color('brake'+key))
 }
 surface=-4;
 for(let j=0;j<20;j++){
  const u=j*n/20;
  quad(ring(u,R*.7,face+.012),ring(u+1,R*.7,face+.012),ring(u+1,R*.76,face+.012),ring(u,R*.76,face+.012),0x222830)
 }
 for(let j=0;j<count;j++){
  const i=j*n/count,w=min(3,42/count);
  quad(ring(i,R-.012,face+.018),ring(i+w,R-.012,face+.018),ring(i+5,.043,face+.021),ring(i,.043,face+.021),alloy)
 }
 for(let i=0;i<n;i++)band(i,.059,face+.022,0,face+.022,alloy,.7);
 surface=-1
 }
 }
 const aero=color('aero');
 if(+d.splitter)box(0,.112,2.21,1.94,.052,d.splitter/50,aero);
 if(+d.skirts)for(const side of [-1,1])box(side*.99,.114,0,d.skirts/50,.12,1.7,aero);
 if(+d.stockWing&&!race&&id===1){
 box(0,1.25,-1.989,2.13,.062,.279,trim);
 for(const s of [-1,1]){box(s*.658,1.01,-1.967,.05,.25,.12,trim);paintedBox(s*1.046,1.19,-1.998,.036,.182,.382)}
 }
 if(!race&&(id===4||id===7))for(const s of [-1,1]){
 if(+d.stockRoof)box(s*.62,1.535,-.58,.062,.066,1.97,trim);
 if(+d.stockSide)box(s*.975,.16,0,.14,.145,2.12,trim)
 }
 if(open){
 box(0,.67,-.08,1.64,.25,2.27,trim);
 for(const s of [-1,1]){box(s*.415,.81,-.46,.59,.386,.19,0x572c20);box(s*.415,1.18,-.47,.349,.176,.153,trim)}
 quad([-.86,.948,.83],[.86,.948,.83],[.69,1.386,.446],[-.69,1.386,.446],0x334e65)
 }
 if(pickup){
  paintedBox(0,.84,.79,1.84,.79,1.47);
  paintedBox(0,1.63,.79,1.89,.065,1.52);
  box(0,1.06,1.531,1.68,.51,.024,color("glassTint"));
  box(0,1.08,.043,1.47,.45,.026,color("glassTint"));
  for(const side of [-1,1]){
   box(side*.925,1.06,.8,.024,.51,1.26,color("glassTint"));
   box(side*.94,.94,.38,.028,.034,.21,trim)
  }
 }
 if(sedan)for(const side of [-1,1])box(side*.992,.78,.41,.038,.034,.226,0xc7d5e3);
 if(!race&&id===8){
 if(+d.stockVent)for(let j=0;j<8;j++)box(0,1.102+j*.011,-1.95+j*.135,1.43,.026,.088,trim);
 for(const side of [-1,1])for(let j=0;j<6;j++)box(side*1.041,.39+j*.061,-.74,.028,.04,.39,trim)
 }
 if(+d.stockWing&&!race&&(id===2||id===7))paintedBox(0,1.46,-1.96,1.67,.059,.34);
 if(id===5||id===9||id===4){
 const W=id===5?.86:1.07;
 box(0,.463,2.234,W,.34,.051,trim);
 for(let j=-7;j<=7;j++)box(j*W/16,.47,2.266,.017,.32,.012,id===5?0xb5bdc6:0x464f5a)
 }
 if(id===9)for(const side of [-1,1]){
 box(side*1.033,.164,0,.165,.092,2.05,trim);
 box(side*.864,1.08,-1.6,.115,.045,1.2,trim)
 }
 if(pickup){
 const van=[15,28,45].includes(modelId);
 box(0,.78,-1.11,1.92,.145,2.2,trim);
 paintedBox(0,.88,-.056,1.9,van?.91:.36,.084);
 for(const side of [-1,1]){
  box(side*.961,.89,-1.14,.028,.04,2.16,trim);
  for(const pos of [-2.1,-1.12,-.17])box(side*.97,.93,pos,.028,van?.78:.28,.041,0xaeb7ba)
 }
 for(const side of [-1,1])paintedBox(side*.92,.89,-1.12,.09,van?.89:.35,2.18);

 paintedBox(0,.89,-2.18,1.84,van?.89:.35,.08);
 if(van){paintedBox(0,1.77,-1.1,1.93,.05,2.22);box(0,.92,-2.23,.025,.84,.02,trim)}
 else for(let j=-4;j<=4;j++)box(j*.18,.93,-1.12,.04,.018,1.98,0x495057)
 }
 if(open){
 for(const side of [-1,1]){
 box(side*.43,.94,-.48,.51,.3,.16,trim);box(side*.43,1.24,-.48,.29,.15,.14,trim);
 box(side*.74,.94,.65,.055,.45,.055,trim)
 }
 box(0,1.36,.65,1.52,.05,.06,trim);box(0,.95,.65,1.43,.41,.024,0x476279)
 }
 if(+d.stockWing&&[13,20,47].includes(modelId))box(0,1.55,-2,1.85,.06,.48,trim);
 if(modelId===34)box(0,1.57,0,.46,.19,.25,0xffc325);
 box(0,.297,-2.24,1.64,.084,.077,trim);
 if(+d.stockRear)box(0,.18,-2.217,1.76,.052,.166,rubber);
 if(+d.stockRear)for(let i=0;i<min(15,+d.diffuser);i++)box((i-(d.diffuser-1)/2)*.86/max(1,d.diffuser-1),.29-d.finHeight/100,-2.217,.022,d.finHeight/100,.151,aero);
 if([0,3,8].includes(id))panel(0,.625,-2.275,1.69,id===8?.085:.134,4,624,1016,144,true);
 else for(const side of [-1,1]){
 const vertical=id===2||id===9;
 panel(side*(vertical?.69:.582),vertical?.49:.635,-2.275,vertical?.208:.484,vertical?.406:id===5?.098:.155,side<0?744:4,624,276,144,true)
 }
 panel(0,.369,-2.285,.529,.239,4,4,1016,264);
 panel(0,.227,2.267,.512,.223,4,4,1016,264);
 box(0,.245,2.205,1.33,.167,.065,trim);
 for(let i=0;i<4;i++)box(0,.263+i*.04,2.244,1.23,.008,.024,0x57636a);
 for(let i=0;i<data.length;i+=8){
 if(modelId===50&&data[i+1]<.62&&data[i+7]>8&&data[i+6]<-5){
  data[i+3]=.048;data[i+4]=.057;data[i+5]=.077;data[i+7]-=10
 }
 data[i]*=scaleX;

 data[i+2]*=length;
 if(data[i+1]>.79)data[i+1]+=(height-1)*(pickup?.82:1.45)*min(1,(data[i+1]-.79)/.7)
 }
 if(modelId===50){
  for(const s of [-1,1]){
   box(s*.45,1.466,.005,.09,.163,.18,trim);
   for(const i of [0,1,3,0,3,2]){
    const b=i>>1,u=i&1;
    vertex(s*.932,.643+b*.16,s*(u-.5)*1.02,white,1,8.75+(u-.5)*.1625,(23*50+2+(1-b)*46)/2048)
   }
  }
  box(0,1.59,0,1.33,.063,.34,trim);
  for(const side of [-1,1]){
   surface=27;box(side*.41,1.65,0,.54,.145,.316,0xfa1323);surface=-1;
   box(side*.92,.47,0,.025,.18,2.14,0x111922);
   box(side*.905,.225,-1.37,.09,.14,.37,trim)
  }
  box(0,1.65,0,.3,.16,.32,0xd1d8db);
  box(0,1.49,-.8,.018,.51,.018,trim);
  box(0,.56,-2.47,1.54,.21,.028,0x111a23);
  stationSign(0,.566,-2.49,1.28,.2,47)
 }
 if(race){
  const span=1.84+ri*.027,y=race[7],rear=-2.08*length;
  // End plates, side intakes and competition number panels.
  for(const s of [-1,1]){
   const X=s*.957*scaleX;
   box(X,.34,0,.028,.41,.49,0xf8f7e9);
   const digits=[63,6,91,79,102,109,125,7,127,111];
   for(const [n,digit] of [Math.floor((modelId+1)/10),(modelId+1)%10].entries()){
    for(const [b,[u,v,w,h]] of [[0,1,1,.21],[.5,.5,.2,.95],[.5,-.5,.2,.95],[0,-1,1,.21],[-.5,-.5,.2,.95],[-.5,.5,.2,.95],[0,0,1,.21]].entries()){
     if(digits[digit]&(1<<b))box(X+s*.019,.545+v*.123-h*.0615,.177*s*(n-.5)+s*u*.109,.008,h*.123,w*.109,0x131e2b)
    }
   }
  }
  if(+d.stockFront)box(0,.11,2.18*length,2.04,.046,.38,trim);
  if(+d.stockWing)box(0,y,rear,span,.055,.31,trim);
  if(+d.stockWing)box(0,y+.05,rear-.14,span,.04,.032,race[8]);
  for(const side of [-1,1]){
   if(+d.stockWing)box(side*.59,.79,rear,.048,y-.79,.14,trim);
   if(+d.stockWing)box(side*span/2,y-.09,rear,.034,.23,.43,race[8]);
   if(+d.stockSide)box(side*1.005,.115,0,.106,.07,1.85,race[8]);
   if(+d.stockRear)for(let n=0;n<2+ri%4;n++)box(side*(.33+n*.096),.12,-2.22*length,.026,.18,.32,trim);
   for(let n=0;n<3;n++)box(side*.68,.31+n*.055,2.253*length,.4,.02,.069,trim)
  }
 }
 for(const sign of [-1,1])for(let n=0;n<+d.canards;n++){
  const y=.19+.068*n;
  quad([sign*.8*scaleX,y,2.19*length],[sign*1.075*scaleX,y,2.16*length],[sign*1.098*scaleX,y+.067,1.86*length],[sign*.87*scaleX,y+.067,1.86*length],aero)
 }
 if(+d.roofScoop&&!open){
  const y=(race?race[3]:pickup?1.67:id===0?1.42:max(...profile.map(p=>p[3])))+(height-1)*(pickup?.82:1.45);
  const z=pickup?.7:race?race[4]:-.23;
  box(0,y-.07,z*length,.49,.17,.51,aero);
  box(0,y+.018,z*length+.26,.398,.061,.018,0x0a0e12)
 }
 if(+d.wing){
  const base=pickup?1.12: id===0?.89:profile[2][3]-.06;
  const y=base+(height-1)*(pickup?.82:1.45)*clamp((base-.79)/.7,0,1);
  for(const side of [-1,1])box(side*.51*scaleX,y,-2*length,.05,d.wing/100,.12,aero);
  const start=data.length,angle=d.wingAngle*PI/180;
  box(0,y+d.wing/100,-2*length,d.span/100,.048,d.blade/100,aero);
  for(let i=start;i<data.length;i+=8){
   const u=data[i+1]-y-d.wing/100,w=data[i+2]+2*length;
   data[i+1]=y+d.wing/100+u*cos(angle)-w*sin(angle);
   data[i+2]=-2*length+w*cos(angle)+u*sin(angle)
  }
 }
 for(let i=0;i<data.length;i+=8)if(![-4,-4.5,21].includes(data[i+6]))data[i+1]+=d.ride/100;
 const model=mesh();
 model.base=1.41*length;model.scaleX=scaleX;
 alignWheels(model,d);
 return model
}
function alignWheels(model,d){
 const scaleX=model.scaleX;
 model.steer=d.steering*PI/180;
 model.axles=['F','R'].map(key=>[d['camber'+key]*PI/180,d['toe'+key]*PI/180,(.945+d['track'+key]/100)*scaleX]);
}
let player;const cars=[white,gold,0x3c5361,0x44618f].map((k,i)=>car(k,i===0&&!!models.car));
const patrolTraffic=car(0xeef3f7,false,true);
const blocks=[],walls=[],parks=[],N=10,L=64,B=N*L/2;
// Water stays at sea level even below the rising western shoreline.
surface=102;
for(const side of [-1,1]){
 box(side*1815,-3.6,0,2970,0,6600,white);
 box(0,-3.6,side*1975,660,0,2650,white)
}
surface=-1;
for(const side of [-1,1]){
 box(side*331.5,-22,0,1,22,1304,0x52585a);
 for(let u=-328;u<=328;u+=8)box(u,-22,side*651.5,8,22,1,0x52585a)
}
surface=-3;
for(let u=-328;u<=328;u+=8)if(u<56||u>72)box(u,0,0,8,0,1304,0x555960);
for(const sign of [-1,1]){
 box(64,0,sign*354,24,0,596,0x555960);
 box(64+sign*10,0,0,4,0,112,0x555960)
}
box(64,0,0,16,0,16,0x555960);surface=-1;
let under=false;
function trench(z){
 const t=max(0,min(1,(56-abs(z))/45));return -6.3*t*t*(3-2*t)
}
for(let i=-56;i<56;i++){
 const h=trench(i),H=trench(i+1);
 const band=(l,r,y,k)=>quad([l,h+y,i],[r,h+y,i],[r,H+y,i+1],[l,H+y,i+1],k);
 band(56,72,0,0x42494f);band(63.91,64.09,.036,0xf3ba4f);
 for(const side of [-1,1]){
 const X=64+side*8;
 band(X-side*1.1,X-side*.92,.04,white);
 quad([X,h,i],[X,H,i+1],[X,0,i+1],[X,0,i],i%6?0x939da0:0x879093);
 if(abs(i)<42)quad([X-side*.04,h+.48,i],[X-side*.04,H+.48,i+1],[X-side*.04,H+.7,i+1],[X-side*.04,h+.7,i],0xe5ba52)
 }
}
box(64,-.58,0,16,0,16,0x566067);
for(const side of [-1,1]){
 box(64,-.58,side*7.96,16,.58,.14,0x858f95);
 box(64,.015,side*7.96,16,.7,.17,0xb6bcc1);
 for(const sign of [-1,1])box(64+side*8.06,0,sign*32,.26,.75,48,0xa8b2b5);
 for(let i=-6;i<=6;i+=4)box(64+side*4,-.68,i,1.6,.1,.48,0xffedc1)
}
const ground=mesh();
for(const [u,v] of [[-1,-1],[3,-1],[-1,3]])vertex(u,v,0,white,1,-9,0);
const skyMesh=mesh(),skyView=loc('skyView'),skyPitch=loc('skyPitch');
// Layered sprays of leaves with a transparent silhouette.
texture(4,512,q=>{
 let seed=41;
 const random=()=> (seed=seed*16807%2147483647)/2147483647;
 for(let j=0;j<120;j++){
 const a=random()*PI*2,r=Math.sqrt(random()),X=256+(164+26*sin(a*7))*r*sin(a),Y=256+(164+26*cos(a*5))*r*cos(a);
 q.strokeStyle='#473c2c';q.lineWidth=1.6;q.beginPath();q.moveTo(256,382);q.quadraticCurveTo(248,Y+85,X,Y);q.stroke();
 for(let k=0;k<180;k++){
 const u=random()*PI*2,d=65*Math.sqrt(random()),y=Y+sin(u)*d;
 const l=24+random()*12+(Y-y)*.16-y*.022;
 q.fillStyle='hsl('+(78+random()*25)+',36%,'+l+'%)';
 q.beginPath();q.ellipse(X+d*cos(u),y,3,8,u,0,PI*2);q.fill()
 }
 }
});
function tree(x,z){
 walls.push([x,z,.22,.22]);shadowList.push([x,z,3.8,3.8,5]);
 const H=5.4+rand()*3.2,phase=rand()*PI*2,width=H*(.22+rand()*.12);
 const tint=[0xadc47d,0xcae8b0,0xf4e895,0xc1d9ad,0xdfe6b6][Math.floor(rand()*5)];
 function branch(A,B,r,R){
 const point=(P,i,v)=>[P[0]+cos(i*PI/3)*v,P[1],P[2]+sin(i*PI/3)*v];
 for(let i=0;i<6;i++)quad(point(A,i,r),point(A,i+1,r),point(B,i+1,R),point(B,i,R),0x655345,.76+.22*cos(i*PI/3))
 }
 const fork=[x+.16*cos(phase),H*.4,z+.16*sin(phase)];
 branch([x,.08,z],fork,.193,.108);
 for(let j=0;j<8;j++){
 const angle=phase+j*2.4,r=width*(1-j/9)*.72;
 const X=x+r*cos(angle),Z=z+r*sin(angle),Y=H*(.52+j*.049);
 branch(fork,[X,Y,Z],.074,.022);
 for(let k=0;k<3;k++){
 const a=angle+k*PI/3,span=width*(.52+.18*sin(j*7+x));
 for(const i of [0,1,3,0,3,2]){
 const u=i&1,v=i>>1,d=(u*2-1)*span;
 vertex(X+d*cos(a),Y+(.5-v)*span*2.16,Z+d*sin(a),tint,.83+.058*j+.12*cos(angle),4+u,v)
 }
 }
 }
}
// The same centre lines drive the road mesh, map, route and recovery.
const boulevards=[-192,0,192];
function bend(base,z){
 if(abs(z)>=256||base===0&&z<0)return base;
 const q=(z+256)/256;
 return base+(base===0?26*sin(PI*q)**2*sin(2*PI*q):base<0?24*sin(PI*q)*sin(2*PI*q):22*sin(2*PI*q)*sin(PI*q)+9*sin(4*PI*q))
}
function district(base,j){
 const z0=j*64;
 const color=base===192?0xa6aaa5:base===0?0x9e9e98:0xb1afa3;
 for(let i=0;i<32;i++){
 const z=z0+i*2,X=bend(base,z),Y=bend(base,z+2);
 function strip(l,r,L,R,h,k){
 quad([l,h,z],[r,h,z],[R,h,z+2],[L,h,z+2],k)
 }
 if(i>=4&&i<28){
 surface=-2;
 strip(base-56,X-8,base-56,Y-8,.025,color);strip(X+8,base+56,Y+8,base+56,.025,color);
 surface=-3;strip(X-8,X+8,Y-8,Y+8,.03,0x52575d);
 surface=-2;
 for(const side of [-1,1]){
 const m=X+side*7.17,n=Y+side*7.17;
 strip(m-.088,m+.088,n-.088,n+.088,.063,white);
 const a=X+side*8,b=Y+side*8;
 strip(a-.23,a+.23,b-.23,b+.23,.08,0xc7c4b8)
 }
 if(i%4<2)strip(X-.1,X+.1,Y-.1,Y+.1,.065,0xffc45a)
 }else{
 for(let side of [-1,1]){
 const e=base+side*56,t=bend(base,Math.round(z/64)*64)+side*10;
 if(i===0)quad([e,.05,z],[t,.05,z],[t,.05,z+.16],[e,.05,z+.16],0xf9cb66);
 if(i===3||i===28){const Z=z+(i===3?1:0);quad([e,.046,Z],[t,.046,Z],[t,.046,Z+.15],[e,.046,Z+.15],white)}
 }
 }
 }
 surface=-1;
 for(const sign of [-1,1]){
 for(let t of [14,26,39,51]){
 const z=z0+t,X=bend(base,z)+sign*(14+rand()*3);
 tree(X,z)
 if(t===14||t===39){
 const pole=bend(base,z)+sign*9;
 walls.push([pole,z,.085,.085]);box(pole,.05,z,.15,6.8,.15,dark);box(pole-sign,6.76,z,2.14,.12,.15,dark);
 box(pole-2*sign,6.62,z,.96,.14,.39,white)
 }
 }
 // Infill between the boulevard and the outer row of towers.
 for(const t of [20,44]){
 const Z=z0+t,edge=sign>0?max(...Array.from({length:19},(_,i)=>bend(base,Z+i-9))):min(...Array.from({length:19},(_,i)=>bend(base,Z+i-9)));
 const X=edge+sign*26;
 if(sign*(X-base)>30||sign*(X-base)<5||j===1&&sign>0&&base>=0)continue;
 walls.push([X,Z,6,9]);tower(X,Z,12,18,18+3*Math.floor(rand()*19),white)
 }
 for(const t of [19,45]){
 const X=base+sign*45,Z=z0+t;
 if(abs(X-bend(base,Z))<26||((base===0||base===192)&&j===1)&&sign===1)continue;
 const h=base<0?24+3*Math.floor(rand()*17):base===0?54+3*Math.floor(rand()*34):24+3*Math.floor(rand()*21);
 walls.push([X,Z,7,8]);tower(X,Z,14,16,h,0xc8bfa7)
 }
 }
 if(base===0&&j===1){
 const X=base+43,Z=z0+32;
 box(X,.03,Z,17,.09,34,0x386471);
 box(X,.25,Z,16,0,33,0x489aa7);
 for(const side of [-1,1]){
  box(X+side*8.25,.11,Z,.5,.23,34,0xe0d9c9);
  box(X,.11,Z+side*16.75,16,.23,.5,0xe0d9c9)
 }
 walls.push([X,Z,8.5,17]);
 for(let t of [-9,0,9])box(X,.32,Z+t,.24,2.2,.24,0xc7edf1)
 }
 if(base===192&&j===1){
 // Observation wheel on the promenade
 const X=base+43,Z=z0+32;
 for(const side of [-1,1]){
 for(const dist of [8,16]){
 const u=X-dist,v=Z+side*14;
 if(abs(u-bend(base,v))<11)continue;
 tree(u,v);box(u,.07,v,2,.43,2,0x938878);
 box(u,.5,v,1.8,.06,1.8,0x486339);
 walls.push([u,v,1,1])
 }
 for(let n=0;n<4;n++)box(X-10,.042,Z+side*(3+n*2),12,0,.13,0xddd4c1)
 }
 walls.push([X,Z,4,19]);box(X,.1,Z,8,.7,37,0x797f85);
 const beam=(A,B,r,k)=>{
 const dy=B[1]-A[1],dz=B[2]-A[2],l=hypot(dy,dz)||1;
 const P=(a,i)=>[a[0]+r*cos(i*PI/3),a[1]+r*sin(i*PI/3)*dz/l,a[2]-r*sin(i*PI/3)*dy/l];
 for(let i=0;i<6;i++)quad(P(A,i),P(A,i+1),P(B,i+1),P(B,i),k,.83+.16*cos(i*PI/3))
 };
 for(const side of [-1,1]){
 const P=(i,r,w=1.5)=>[X+side*w,22+r*cos(i*PI/36),Z+r*sin(i*PI/36)];
 for(const foot of [-1,1])beam([X+side*3,.6,Z+foot*10],P(0,0,2.4),.52,white);
 surface=110;
 for(let i=0;i<72;i++){
 for(const radius of [17,18])beam(P(i,radius),P(i+1,radius),.12,white);
 beam(P(i,17+i%2),P(i+1,18-i%2),.075,0xc97b53);
 if(i%2===0)beam(P(i+6,1),P(i,17),.046,0xc3ced2);
 if(side>0&&i%3===0){
 const [,y,z]=P(i,18);const start=data.length;surface=111;
 box(X,y-.1,z,3.4,.18,.19,white);
 box(X,y-2.1,z,2.35,1.94,2.09,0x284656);
 for(const h of [-2.2,-.51])box(X,y+h,z,2.51,.39,2.26,i%2?0xbd4336:0xe1a145);
 for(const t of [-1,1])box(X,y-1.9,z+t*.92,2.41,1.5,.093,white);
 for(let n=start+7;n<data.length;n+=8)data[n]=i*PI/36;surface=110
 }
 }
 surface=-1;
 }
 box(X,21,Z,5.6,2,2,0xcd4938)
 }
 blocks.push({x:base,z:z0+32,m:mesh()})
}

// The lower five rows of the motorway atlas hold district signage.
function paintNightSigns(q){
 const names=['宵 凪','炭火 えん','MELLOW','中華そば 澄','鮨 みなと','喫茶 月舟','ORBIT','汐路酒場','宵待小路','炉端 六番','夜光座','BAR 27','天ぷら 凪','灯 映','LUCENT','波 音'];
 const sub=['YOINAGI','SUMIBI','MUSIC LOUNGE','RAMEN','SUSHI','COFFEE','KARAOKE','SAKE','YOIMACHI','ROBATA','CINEMA','COCKTAILS','TEMPURA','THEATER','HOTEL','JAZZ'];
 const colors=['#ff796d','#ffba70','#6fe9dc','#fff3ce','#ff849c'];
 q.save();q.textAlign='center';q.textBaseline='middle';
 names.forEach((name,i)=>{
  const X=i%4*512,Y=1408+Math.floor(i/4)*96,c=colors[i%5];
  q.save();q.translate(X,Y);
  q.fillStyle=i%4===1?'#341a17':'#0c101b';q.fillRect(0,0,512,96);
  q.strokeStyle=c;q.lineWidth=3;q.shadowColor=c;q.shadowBlur=7;
  q.save();q.translate(51,48);q.beginPath();
  if(i%4===0){
   q.arc(0,0,28,0,PI*2);q.moveTo(-26,6);q.bezierCurveTo(-8,-17,1,24,27,-5)
  }else if(i%4===1){
   for(const t of [-14,0,14]){q.moveTo(t,9);q.bezierCurveTo(t+15,-4,t-12,-13,t,-26)}
   q.moveTo(-26,16);q.lineTo(26,16);q.moveTo(-18,23);q.lineTo(18,23)
  }else if(i%4===2){
   for(let j=-3;j<=3;j++){const h=8+19*Math.abs(Math.cos(j*2));q.moveTo(j*8,-h);q.lineTo(j*8,h)}
  }else{
   q.moveTo(-30,0);q.lineTo(0,-29);q.lineTo(30,0);q.lineTo(0,29);q.closePath();q.moveTo(12,0);q.arc(0,0,12,0,PI*2)
  }
  q.stroke();q.restore();
  q.fillStyle='#fff2db';q.font='600 49px "Hiragino Mincho ProN",serif';
  q.fillText(name,293,36,379);q.shadowBlur=0;
  q.fillStyle=c;q.font='600 18px Arial';q.fillText([...sub[i]].join(' '),293,76,372);
  q.restore()
 });
 for(let i=0;i<16;i++){
  const X=i*128,name=['宵凪','炉端','潮鮨','炭火','月舟','小路','夜光座','灯映'][i%8],c=colors[(i+2)%5];
  q.fillStyle='#10111b';q.fillRect(X,1792,128,256);
  q.fillStyle=c;q.fillRect(X+12,1810,3,220);q.shadowColor=c;q.shadowBlur=9;
  q.font='500 69px "Hiragino Mincho ProN",serif';
  [...name].forEach((v,j)=>q.fillText(v,X+69,1805+(j+.5)*229/name.length));
  q.shadowBlur=0
 }
 q.restore()
}
function nightBlock(X,Z,w,d,h){
 // Assign distinct tenants to the sixteen buildings around the crossing.
 const row=[405,427,469,491].indexOf(Z),col=[21,43,85,107].indexOf(X);
 const id=[9,4,1,15, 11,6,5,3, 7,2,0,12, 14,8,13,10][row*4+col];
 shadowList.push([X,Z,w,d,h]);
 box(X,.14,Z,w,h,d,[0x231d25,0x323135,0x45322d,0x222830][id%4]);
 box(X,h,Z,w+.45,.43,d+.45,0x242733);
 box(X,h+.4,Z,w*.43,2,d*.56,0x535659);
 for(const axis of [0,1]){
  const side=Math.sign(axis?64-X:448-Z),span=axis?d:w,depth=axis?w:d;
  function point(u,y,v){
   const normal=side*(depth/2+v);
   return axis?[X+normal,y,Z+side*u]:[X-side*u,y,Z+normal]
  }
  function beam(u,y,v,width,height,thick,k){
   const [a,b,c]=point(u,y,v);box(a,b,c,axis?thick:width,height,axis?width:thick,k)
  }
  function sign(j,u,y,v,width,height,vertical=false){
   j%=16;
   const l=vertical?128*j:j%4*512,t=vertical?1792:1408+Math.floor(j/4)*96;
   for(const i of [0,1,3,0,3,2]){
    const a=i&1,b=i>>1;
    vertex(...point(u+(a-.5)*width,y+b*height,v),white,1,6+(l+3+a*(vertical?122:506))/2048,(t+3+(1-b)*(vertical?250:90))/2048)
   }
  }
  beam(0,.15,.09,span-.3,3.4,.15,0x251b1b);
  for(let i=0;i<8;i++){
   surface=28;beam((i-3.5)*span/9,.46,.29,span/9-.13,2.32,.09,i%3?0xd38a49:0x704238);surface=-1;
   beam((i-3.5)*span/9,1.82,.39,span/9,.07,.06,0x30242b)
  }
  for(let floor=6;floor<h-2;floor+=3){
   for(let i=-3;i<=3;i++){
    surface=28;beam(i*span/8,floor,.16,span/8-.23,1.65,.12,(i+floor+id)%4?0x392b31:0xeab779);surface=-1
   }
   beam(0,floor-.28,.14,span,.15,.35,0x717174)
  }
  beam(0,3,.55,span,.24,1.36,0x231f24);
  const accent=[0xff624b,0xffab51,0x4ee6d0,0xffe5ad,0xff4779][(id+axis)%5];
  surface=28;beam(0,3.14,1.24,span,.065,.045,accent);surface=-1;
  sign(id+axis,0,3.32,.33,span-.35,2.28);
  const variant=(id+axis)%4;
  if(variant===0||variant===3){
   // Wrap the facade in slim illuminated cornices with a recessed light strip.
   for(const y of [5.75,h-.2]){
    beam(0,y,.3,span+.45,.38,.93,0x131b25);
    surface=28;beam(0,y+.12,.78,span+.42,.11,.055,accent);surface=-1
   }
  }
  if(variant===0||variant===2){
   const top=variant===2?12:h-4.2;
   beam(0,top-.14,.34,span-.5,3.7,.45,0x13141e);
   sign(id+axis+5,0,top,.6,span-.78,3.4);
   surface=28;
   for(const y of [top-.1,top+3.48])beam(0,y,.62,span-.58,.068,.075,accent);
   surface=-1
  }
  if(variant!==2){
   const u=(variant===1?-1:1)*(span/2-1.6),height=variant===3?10:6;
   beam(u,6,.62,2.42,height,.98,0x151621);
   sign(id+axis,u,6.05,1.15,2.35,height-.1,true);
   surface=28;beam(u-1.22,6,1.14,.065,height,.08,accent);surface=-1
  }
  if(id===0&&axis===0){
   // A single curved neon installation marks the central corner.
   beam(0,6.25,.42,10.6,9.8,.48,0x101520);
   function tube(path,width,k){
    surface=28;
    for(let j=1;j<path.length;j++){
     const [x,y]=path[j-1],[u,v]=path[j],scale=width/hypot(u-x,v-y);
     const a=(v-y)*scale,b=(x-u)*scale;
     quad(point(x-a,y-b,.75),point(u-a,v-b,.75),point(u+a,v+b,.75),point(x+a,y+b,.75),k)
    }
    surface=-1
   }
   for(const r of [2.46,2.76])tube(Array.from({length:65},(_,i)=>{
    const angle=-.36+i*(PI+.72)/64;
    return [r*cos(angle),11.6+r*sin(angle)]
   }),.075,0xff7650);
   for(let j=0;j<4;j++)tube(Array.from({length:65},(_,i)=>{
    const u=(i-32)*.133;
    return [u,10.2-j*.61+.32*sin(u*1.24+j*.46)]
   }),.071,j%2?0x4ad3ce:0xffdeb1)
  }
  if(variant===1){
   for(let j=-3;j<=3;j++){
    beam(j*1.6,2.5,1,.04,.55,.04,0x2d2220);
    surface=28;beam(j*1.6,2.32,1,.32,.48,.32,0xffac56);surface=-1
   }
  }else if(variant===3){
   for(let j=0;j<3;j++){
    surface=28;beam(-span*.39+j*.29,5.8,.36,.08,h-6,.07,j===1?0xffded1:accent);surface=-1
   }
  }

 }
}
for(const base of boulevards)for(let j=base===0?0:-4;j<4;j++)district(base,j);
for(let i=-5;i<=5;i++)for(let j=-10;j<=10;j++){
 const x=i*L,z=j*L;surface=-2;
 const altered=i>=-4&&j>=-4&&i<4&&j<4&&boulevards.some(b=>(b!==0||j>=0)&&(x===b||x+64===b));
 for(let r=0;r<2;r++){
 if(r?j===10:i===5)continue;
 if(altered&&(!r||boulevards.includes(x))||r&&i===1&&(j===-1||j===0))continue;
 const line=(a,b,w,d,k)=>box(x+(r?b:a),.04,z+(r?a:b),r?d:w,0,r?w:d,k);
 for(let t=13;t<54;t+=8)line(t,0,4,.16,0xffcd73);
 for(const side of [-1,1]){
 line(32,side*7.75,48,.34,0x81878a);
 line(11,side*3.55,.35,6.6,white);
 for(let b of [18,46])line(b,side*7.38,1.1,.42,0x333b42)
 }
 for(const s of [-1,1])line(32,s*7,48,.15,white);
 for(let a of [9,55])for(let b=-6;b<=6;b+=1.5)line(a,b,2,.85,white)
 }
 surface=-1;
 if(i<5&&j<10&&!altered){
 const nightlife=(i===0||i===1)&&(j===6||j===7);
 const park=!nightlife&&((i*5+j+40)%7===0||i===-4&&(j===-3||j===4)||i===1&&j===4);
 box(x+32,0,z+32,48,.14,48,park?0x81a262:0xb9b6ae);
 surface=-1;
 if(i===3&&j===6)serviceBlock(x+32,z+32,true);
 else if(i===2&&j===5||i===-2&&j===-7)serviceBlock(x+32,z+32,false);
 else if(j===-6&&(i===2||i===3))civicBlock(x+32,z+32,i===3);
 else if(park){
 parks.push([x,z]);box(x+32,.16,z+32,5,0,48,white);box(x+32,.16,z+32,48,0,5,white);
 box(x+32,.17,z+32,15,.16,15,white);box(x+32,.49,z+32,14,0,14,0x52cddd);
 for(const s of [-1,1]){
  box(x+32+s*7.25,.33,z+32,.5,.23,15,white);
  box(x+32,.33,z+32+s*7.25,14,.23,.5,white)
 }
 walls.push([x+32,z+32,7.5,7.5]);
 for(let a of [14,23,41,50])for(let b of [15,49])tree(x+a,z+b)
 }else for(let a of [21,43])for(let b of [21,43]){
 const X=x+a,Z=z+b,w=15+rand()*5,d=15+rand()*5,h=3*Math.floor((hypot(i+.5,j+.5)<2.6?14+rand()*24:4+rand()*15));
 const k=[0xffc28c,0xe8ebde,0xe18675,0x98c4ce,0xffe2a4,0xb1b6cd][Math.floor(rand()*6)];
 walls.push([X,Z,w/2,d/2]);
 if(nightlife)nightBlock(X,Z,w,d,24+((a+b+i+j)%6)*3);
 else if(models.city?.length&&a===21&&b===21)model(models.city[Math.floor(rand()*models.city.length)],X,Z,w,h,d);
 else{
 tower(X,Z,w,d,h,k)
 }
 }
 if(!nightlife)for(let t of [15,32,49])tree(x+10,z+t);
 for(let a of [10,54]){
 walls.push([x+a,z+10,.11,.11]);box(x+a,.14,z+10,.21,5,.21,dark);box(x+a,5,z+8.8,.35,.25,2.7,dark);box(x+a,4.88,z+7.6,.5,.15,1,white)
 }
 }
 blocks.push({x:x+32,z:z+32,m:mesh()})
}
// Diagonal zebra crossings, stop bars and independently lit traffic heads.
for(const side of [-1,1]){
 for(let i=-11;i<=11;i++){
  const p=(t,u)=>[64+t+u,.098,448+side*(t-u)];
  quad(p(i*.74-.19,-.94),p(i*.74+.19,-.94),p(i*.74+.19,.94),p(i*.74-.19,.94),0xf2ecdd)
 }
 for(const s of [-1,1]){
  walls.push([64+side*9.4,448+s*9.4,.11,.11]);
  box(64+side*9.4,0,448+s*9.4,.21,5.65,.21,0x455360);
  box(64+side*6,5.36,448+s*9.4,7,.14,.16,0x31373b);
  box(64+side*3,4.85,448+s*9.4,1.78,.64,.45,0x171e25);
  box(64+side*9.4,5.36,448+s*6,.16,.14,7,0x31373b);
  box(64+side*9.4,4.85,448+s*3,.45,.64,1.78,0x171e25)
 }
}
blocks.push({x:64,z:448,m:mesh()});
const scrambleSignals=[false,true].map(stop=>{
 surface=28;
 for(const s of [-1,1])for(const t of [-1,1]){
  const k=stop?0xff3025:0x3bff98;
  box(64+s*3+(stop?.53:-.53),4.98,448+t*9.4,.38,.38,.51,k);
  box(64+s*9.4,4.98,448+t*3+(stop?.53:-.53),.51,.38,.38,k);
  box(64+9.4*s,2.3,448+t*9.4,.35,.5,.35,stop?0x4cffb4:0xff4529)
 }
 surface=-1;return mesh()
});
// Fictional coastal motorway and mountain pass. Heights are relative to the city terrain.
const entries=[[320,0],[-320,0],[320,192],[320,-192],[-320,192],[320,-64]];
for(const s of [-1,1]){
 // Long continuous parapets avoid coincident faces along the perimeter.
 box(0,0,s*651,662,.65,.48,0x838c90);
 let start=-651;
 const openings=[...entries,[320,448]].filter(e=>Math.sign(e[0])===s).sort((a,b)=>a[1]-b[1]);
 for(const [X,Z] of [...openings,[0,651]]){
 const w=X?(s<0?6.5:Z===192?6:9):0,end=Z-w;
 box(s*331,0,(start+end)/2,.48,.65,end-start,0x838c90);start=Z+w
 }
}
const coast=mesh();
const routes=[],bins=new Map(),binKey=(x,z)=>Math.floor(x/40)*10000+Math.floor(z/40);
let elevated=false;
function nearest(x,z,deck=elevated){
 let best=Infinity,result=null;
 for(const seg of bins.get(binKey(x,z))||[]){
 const {A,B,dx,dz,len,road}=seg;
 if(!deck&&(road.city||x<408&&road===express))continue;
 if(x<420&&deck&&road!==express&&!road.city)continue;
 const t=max(0,min(1,((x-A.x)*dx+(z-A.z)*dz)/(len*len)));
 const X=A.x+t*dx,Z=A.z+t*dz,d=(X-x)**2+(Z-z)**2;
 if(d>=best)continue;
 best=d;result={x:X,z:Z,d:Math.sqrt(d),road,h:A.h+t*(B.h-A.h),km:A.km+t*len,heading:Math.atan2(dx,dz)}
 }
 return result
}
function onRoute(x,z){
 const n=nearest(x,z);return n&&n.d<n.road.width
}
function heightAt(x,z,deck=elevated){
 if(dirtPark(x,z))return dirtHeight(x,z);
 if(under&&abs(x-64)<11&&abs(z)<56)return trench(z);
 if(!deck&&abs(x)<=330||harborArea(x,z))return elevation(x);
 const n=nearest(x,z,deck);if(!n)return elevation(x);
 // Smooth tangent changes across adjacent spline samples without changing the deck.
 const list=n.road.points;
 let lo=0,hi=list.length-1;
 while(hi-lo>1){const j=(lo+hi)>>1;if(list[j].km<=n.km)lo=j;else hi=j}
 const A=list[max(0,lo-1)],B=list[lo],C=list[hi],D=list[min(list.length-1,hi+1)];
 const span=C.km-B.km,t=(n.km-B.km)/span,u=span*(C.h-A.h)/(C.km-A.km),v=span*(D.h-B.h)/(D.km-B.km);
 return elevation(x)+B.h+t*(u+t*(3*(C.h-B.h)-2*u-v+t*(u+v-2*(C.h-B.h))))
}
function makeRoute(name,mountain,knots,width){
 const points=[],road={name,mountain,points,width,length:0};routes.push(road);
 for(let j=0;j<knots.length-1;j++){
 const A=knots[max(0,j-1)],B=knots[j],C=knots[j+1],D=knots[min(j+2,knots.length-1)];
 const count=Math.ceil(hypot(C[0]-B[0],C[1]-B[1])/4);
 for(let i=0;i<count;i++){
 const t=i/count;
 const [x,z,h]=B.map((b,k)=>{
 const u=(C[k]-A[k])*.5,v=(D[k]-b)*.5,w=C[k]-b;
 return b+t*(u+t*(3*w-2*u-v+t*(u+v-2*w)))
 });
 points.push({x,z,h:max(0,h)})
 }
 }
 const [x,z,h]=knots.at(-1);points.push({x,z,h});
 for(let i=0;i<points.length;i++){
 const A=points[i],B=points[i+1]||A,P=points[i-1]||A;
 A.a=Math.atan2(B.x-P.x,B.z-P.z);A.km=road.length;
 if(A===B)break;
 const dx=B.x-A.x,dz=B.z-A.z,len=hypot(dx,dz),seg={A,B,dx,dz,len,road};
 road.length+=len;
 for(let u=-1;u<=1;u++)for(let v=-1;v<=1;v++){
 const key=binKey(A.x+40*u,A.z+40*v);
 if(!bins.has(key))bins.set(key,[]);
 bins.get(key).push(seg)
 }
 }
 return road
}
const express=makeRoute('蒼灯環岸線',false,[
 [440,0,23],[500,0,18],[545,0,18],[600,23,19],[660,96,21],[680,192,22],[680,300,22],[680,400,22],
 [753,620,29],[955,754,37],[1260,780,27],[1490,671,19],[1680,738,24],[1880,720,32],[2020,540,39],
 [1980,307,33],[1820,120,24],[1810,-90,22],[1970,-360,30],[1900,-628,38],[1640,-740,29],
 [1370,-663,24],[1210,-474,18],[1030,-430,25],[818,-528,32],[636,-482,24],[590,-304,20],[553,-215,18],[500,-192,18],[440,-192,23],[390,-192,26],
 [320,-192,26],[180,-192,17],[64,-192,16],[0,-192,16],[-128,-192,16],[-208,-192,16],
 [-243,-179,16],[-256,-144,16],[-256,-64,16],[-256,128,16],[-256,224,16],[-256,272,16],
 [-243,307,16],[-208,320,16],[-128,320,16],[0,320,16],[80,320,16],[115,307,16],
 [128,272,16],[128,192,16],[128,128,16],[128,48,16],[136,9,16],[168,0,16],[232,0,19],[320,0,26],[390,0,26],[440,0,23]
],9);
// Level T junctions keep both turning directions open on the main deck.
const ramp=makeRoute('星汀 IC',false,[[332,192,0],[368,192,0],[438,192,5],[538,192,16],[612,192,22],[680,192,22]],7);
const interchanges=[ramp];
for(const [name,Z,side] of [['蒼灯 IC',0,1],['凪架 IC',-192,-1]]){
 interchanges.push(makeRoute(name,false,[[332,Z,0],[364,Z,0],[402,Z+side*17,4],[445,Z+side*43,12],
 [477,Z+side*42,17],[496,Z+side*26,18],[500,Z,18]],7))
}
// Local ramps start beyond the intersection. Only crossing the mouth
// along its axis switches the player between surface and deck.
const cityIC=[];
for(const [name,X,Z,dx,dz] of [['宵凪中央 IC',0,512,0,-1],['南町 IC',0,-384,0,1],['東通 IC',320,128,-1,0]]){
 const knots=[[12,0],[22,.25],[36,2],[64,7],[128,14],[172,16],[192,16]].map(([u,h])=>[X+u*dx,Z+u*dz,h]);
 const link=makeRoute(name,false,knots,6);
 Object.assign(link,{city:true,X,Z,dx,dz});
 cityIC.push(link);interchanges.push(link)
}
function switchLevel(oldX,oldZ){
 if(x>=420){elevated=false;return}
 if(oldX>=420){elevated=nearest(x,z)?.road===express;return}
 for(const {X,Z,dx,dz} of cityIC){
  if(abs((x-X)*dz-(z-Z)*dx)>5)continue;
  const before=(oldX-X)*dx+(oldZ-Z)*dz,now=(x-X)*dx+(z-Z)*dz;
  if(before<12&&now>=12)elevated=true;
  if(before>=12&&now<12)elevated=false
 }
}
const pass=makeRoute('翠折峠',true,[
 [-332,0,0],[-380,0,0],[-460,-9,6],[-520,-64,13],[-590,-95,19],[-694,-71,25],[-746,-111,30],[-716,-165,36],
 [-582,-214,44],[-550,-268,49],[-610,-302,55],[-810,-265,66],[-913,-193,73],[-979,-70,82],[-1080,-20,90],
 [-1214,-56,99],[-1290,20,109],[-1220,114,110],[-1058,120,102],[-973,185,94],[-1020,248,87],
 [-1180,291,75],[-1214,360,69],[-1104,412,60],[-909,344,51],[-818,238,42],[-723,187,35],
 [-625,255,27],[-513,274,18],[-442,210,7],[-376,192,0],[-332,192,0]
],6.5);
const circuit=makeRoute('潮風ベイサーキット',false,[
 [950,-180],[950,-100],[950,-28],[950,100],[974,191],[1050,230],[1170,204],[1230,99],
 [1310,66],[1440,185],[1535,167],[1580,84],[1540,-9],[1370,-65],
 [1280,-178],[1140,-134],[1090,-242],[1000,-269],[950,-230],[950,-180]
].map(([x,z])=>[x,z,8]),10);
// The bridge meets the straight at its west edge. Both decks are level here.
const circuitLink=makeRoute('潮風サーキット連絡橋',false,[
 [332,-64,0],[370,-64,0],[490,-64,6],[610,-64,8],[820,-64,8],[940,-64,8]
],9);
const pitOpening=(A,B)=>max(A.z,B.z)>-74&&min(A.z,B.z)<-54&&A.x<951;
// Signs use original names, artwork and route numbering.
texture(5,2048,q=>{
 const names=['蒼灯 IC   /   環岸線','星汀 IC   /   両方向','凪架 IC   /   環岸線','翠折峠   /   登り口','風枝口   /   翠折峠','市街地   /   出口','左右へ　環岸線','峠頂上   125 m',...cityIC.map(link=>link.name)];
 paintNightSigns(q);q.scale(2,1);names.forEach((name,i)=>{
 const y=i*128;q.fillStyle=i===3||i===4||i===7?'#295377':'#14604f';q.fillRect(0,y,1024,128);
 q.strokeStyle='#eff6eb';q.lineWidth=4;q.strokeRect(9,y+6,1006,116);
 q.fillStyle='#f5f7ed';q.font='800 61px '+cityFont;q.textAlign='center';q.fillText((i<3||i>=8?'ETC  ｜  ':'↑  ')+name,512,y+86,965)
 })
});
function roadMesh(road){
 const {points,mountain,width:w}=road;
 const at=(p,d,y)=>[p.x+cos(p.a)*d,p.h+y,p.z-sin(p.a)*d];
 function board(p,id,reverse){
 const shift=reverse?1:-1;
 for(const s of [-1,1]){
 const [x,y,z]=at(p,s*(w-.35),0);box(x,y,z,.19,6.9,.19,0x8a9799)
 }
 const bar=(d,y)=>at(p,d,y);
 quad(bar(-w,6.6),bar(w,6.6),bar(w,6.87),bar(-w,6.87),0x697982);
 for(const i of [0,1,3,0,3,2]){
 const u=i&1,v=i>>1;
 vertex(...bar(shift*(.5-u)*11.76,5.1+v*1.47),white,1,6.002+u*.996,(id+(v?.012:.988))/16)
 }
 }
 for(let i=0;i<points.length-1;i++){
 const A=points[i],B=points[i+1];
 const strip=(l,r,h,k,top=h)=>quad(at(A,l,h),at(A,r,top),at(B,r,top),at(B,l,h),k);
 const ic=interchanges.indexOf(road);
 const merging=ic>=0&&road.length-A.km<15;
 const junction=road===express&&interchanges.find(link=>{
  const p=link.points.at(-1);return hypot(A.x-p.x,A.z-p.z)<17
 });
 const merge=merging||junction;
 const y=ic>=0?.026:0;
 surface=-3;
 strip(-w,w,y,mountain?0x484e52:0x434950);surface=-1;
 if(!mountain&&!merge){
 for(const lane of [-6,-2,2,6])if(abs(lane)<w-.8)for(const off of [-.78,.78])
 strip(lane+off-.16,lane+off+.16,y+.012,0x41474c);
 if(i%8===0)for(const side of [-1,1]){
 const [x,h,z]=at(A,side*.28,.04);box(x,h,z,.13,.022,.17,0xffe2a1)
 }
 }
 if(!merge&&road!==circuit){
 strip(-.085,.085,y+.027,mountain?0xf3a243:0xffcb53);
 if(!mountain&&w>7&&i%3===0)for(const d of [-4.2,4.2])strip(d-.09,d+.09,.034,white)
 }
 for(const side of [-1,1]){
 if(road===circuit&&side<0&&pitOpening(A,B))continue;
 // Only retain an outer rail while its full segment is outside the other deck.
 if(merging&&road.length-A.km<11)continue;
 if(junction){
  const branch=junction.points.at(-4),end=junction.points.at(-1);
  const lateral=(branch.x-end.x)*cos(A.a)-(branch.z-end.z)*sin(A.a);
  if(side*lateral>0&&min(hypot(A.x-end.x,A.z-end.z),hypot(B.x-end.x,B.z-end.z))<10)continue
 }
 const edge=w*side;
 strip(edge-side*.76,edge-side*.58,y+.036,white);
 strip(edge,edge,.01,mountain?0x63716f:0x888f93,mountain?.42:1.08);
 strip(edge,edge+side*.33,mountain?.42:1.08,0xd2d4c9);
 if(mountain){
 strip(edge,edge,.59,0xb8bdba,.83);
 if(i%2===0){const [x,h,z]=at(A,edge,0);box(x,h,z,.14,.85,.14,0x626d67)}
 }else strip(edge,edge,-1.48,0x5a6369);
 if(i%5===0){const [x,h,z]=at(A,edge,mountain?.78:1.09);box(x,h,z,.21,.16,.21,0xffb342)}
 if(i%10===0&&!mountain){
 const [x,h,z]=at(A,edge,1);box(x,h,z,.14,7,.14,0x59666c);
 box(x,h+7,z,1.3,.18,.6,0xf6edd4)
 }
 }
 if(!mountain){
 strip(-w,w,-1.44,0x525963);
 if(road.city||road===express&&A.x<425){
  // Keep the street's running lanes clear below the viaduct.
  const across=abs(sin(A.a))>.95,along=across?A.x:A.z;
  if(i%12===0&&abs(along-64*Math.round(along/64))>14&&A.x<310&&A.h>6&&!merge){
   for(const side of [-1,1]){
    const [X,,Z]=at(A,side*(w-.6),0);
    box(X,0,Z,.8,A.h-1,.8,0x858c91);walls.push([X,Z,.4,.4])
   }
   box(A.x,A.h-2.35,A.z,across?1.2:w*2,1,across?w*2:1.2,0x707880)
  }
 }else if(!merge&&i%10===0&&A.h>2){box(A.x,-7,A.z,3,A.h+6,3,0x929799);box(A.x,A.h-2.4,A.z,6,1.1,6,0x838d90)}
 }else{
 for(const side of [-1,1]){
 if(A.x> -408){strip(side*w,side*w,0,0x717a81,-1.3);continue}
 strip(w*side,11*side,-.04,0x687952,-.6);
 strip(11*side,17*side,-.6,0x536842,-4.3);
 strip(17*side,19*side,-4.3,0x485940,-15);
 }
 }
 // A pair of cable-stayed pylons marks the high crossing.
 if(road===express&&i>=409&&i<=489){
 for(const side of [-1,1]){
 const anchor=i<449?429:469,top=points[anchor],d=side*(w+.72);
 if(i===anchor){
 const [x,h,z]=at(top,d,0);
 box(x,-7,z,1.45,h+42,1.45,0xdddcd4);
 box(x,h+35,z,1.5,.32,1.5,0xff563b);
 const edge=(s,y)=>at(top,s*(w+.72),y);
 quad(edge(-1,29),edge(1,29),edge(1,30.5),edge(-1,30.5),0xcccac5)
 }
 if(i%3===0){
 const T=at(top,d,33-abs(i-anchor)*.38),U=at(A,d,.1);
 const shift=P=>[P[0],P[1]+.21,P[2]];
 quad(U,T,shift(T),shift(U),0xd8d6cd)
 }
 }
 }
 // Short concrete avalanche gallery with open windows on the valley side.
 if(mountain&&i>=266&&i<=307){
 strip(-w-.4,w+.4,6.25,0x969996);
 strip(-w,-w,0,0x727979,6.3);
 strip(-w,-w,1.12,0xd1ad59,1.32);
 if(i%2===0){
 const [x,h,z]=at(A,w,0);box(x,h,z,.64,6.4,.64,0xb9b9af);
 const [u,v,b]=at(A,0,6.15);box(u,v,b,1.7,.11,.64,0xfff5d3)
 }
 }
 if(road===circuit){
  for(const side of [-1,1])if(side>0||!pitOpening(A,B))strip(side*8,side*9.1,.054,i%2?white:0xd64339);
  if(i===14){
   for(let j=0;j<24;j++)for(let r=0;r<2;r++)box(940.8+j*.8,8.06,A.z+r*.8,.8,.02,.8,(j+r)%2?white:dark);
   for(const side of [-1,1])box(950+side*9.8,8,A.z,.3,6,.3,dark);
   box(950,13,A.z,20,1,.4,dark);
   for(let j=-4;j<=4;j++)box(950+j,13.24,A.z-.25,.56,.52,.2,0x61ffc8)
  }
  if(i<65&&i%4===0&&abs(A.z+64)>22){
   box(930,0,A.z,18,8,16,0x435064);
   for(let j=0;j<6;j++)box(936-j*1.7,8+j*.72,A.z,1.75,.72,16,j%2?0x298faa:white);
   box(927,8,A.z,.36,9,.36,dark);box(932,17,A.z,15,.4,16,white)
  }
 }else if(road===circuitLink){
  if(i===6||i===points.length-13){
   const q=A.x;
   for(const side of [-1,1])box(q,A.h,-64+side*8.55,.25,6.95,.25,0xb6c6c8);
   box(q,A.h+5.05,-64,.28,1.87,17.3,0x133d57);
   for(const side of [-1,1])for(const j of [0,1,3,0,3,2]){
    const u=j&1,b=j>>1;
    vertex(q+side*.16,A.h+5.13+b*1.7,-64+side*(u-.5)*13.6,white,1,8.25+(side>0?.5:0)+(u-.5)*8*52/2048,(40*50+2+(1-b)*46)/2048)
   }
  }
 }else{
 if(ic>=0){
  if(i===3)board(A,[1,0,2,8,9,10][ic],false);
  if(i===points.length-6)board(A,6,false);
  if(i===points.length-10)board(A,5,true);
  if(i===6){
   const X=A.x,Z=A.z,H=A.h;
   function toll(u,h,v,width,height,depth,k){
    const vertical=road.city&&road.dz;
    box(X+(vertical?v:u),H+h,Z+(vertical?u:v),vertical?depth:width,height,vertical?width:depth,k)
   }
   toll(0,5.4,0,7,.46,2*w+1.6,0x218378);
   for(const side of [-1,1]){
    toll(0,0,side*(w-.45),.55,5.4,.55,0xbfc9c7);
    toll(0,.1,side*(w-.9),3.5,1.1,1.05,0x226565);
    toll(0,1.2,side*(w-.9),3.5,1.27,1.05,0x233946);
    toll(0,2.47,side*(w-.9),3.7,.14,1.25,white);
    toll(0,5.25,side*2.8,4.8,.1,.35,0xfff6d4);
    for(const t of [-1,1]){
     toll(t*3.35,4.65,side*2.8,.24,.74,3.6,0x172c43);
     toll(t*3.5,4.82,side*2.8,.1,.36,1.3,0x55f39a);
     toll(t*2.7,0,side*(w-1.45),.28,1.16,.28,0xffad32)
    }
   }
  }
 }else if(road===express){
  for(const [j,link] of interchanges.entries()){
   const end=link.points.at(-1),distance=p=>hypot(p.x-end.x,p.z-end.z);
   if(distance(A)>60&&distance(B)<=60)board(A,[1,0,2,8,9,10][j],false);
   if(distance(A)<=60&&distance(B)>60)board(A,[1,0,2,8,9,10][j],true)
  }
 }else{
 if(i===5)board(A,3,false);
 if(i===points.length-7&&road!==ramp)board(A,mountain?4:2,true);
 if(i===points.length-(road===ramp?34:19))board(A,road===ramp?6:5,false);
 if(i===18)board(A,5,true);
 }
 if(mountain&&i===Math.floor(points.length*.54))board(A,7,false);
 }
 if(i%12===11||i===points.length-2)blocks.push({x:A.x,z:A.z,m:mesh()})
 }
}
for(const road of routes)roadMesh(road);
// Project each low ramp onto the street, leaving its approach open.
// The side rails prevent entering the deck from a cross street.
const tollIslands=[];
for(const road of interchanges.filter(r=>!r.city)){
 const p=road.points[6];
 for(const side of [-1,1])tollIslands.push([p.x,p.z+side*(road.width-.9),1.85,.63])
}
for(const road of cityIC){
 const {X,Z,dx,dz,width}=road;
 const extent=p=>(p.x-X)*dx+(p.z-Z)*dz;
 const along=(u,v,l,w)=>[X+dx*u+dz*v,Z+dz*u-dx*v,dx?l:w,dx?w:l];
 const end=extent(road.points.find(p=>p.h>3.5));
 for(const side of [-1,1]){
  walls.push(along((end+12)/2,side*width,(end-12)/2,.24));
  tollIslands.push(along(extent(road.points[6]),side*(width-.9),1.85,.63))
 }
 walls.push(along((end+15)/2,0,(end-15)/2,width))
}
// Bridge abutments and piers at the low ends of the sea crossings.
for(const road of routes)for(let i=0;i<road.points.length;i+=5){
 const P=road.points[i];
 if(road.city||(road.mountain?P.x< -480:P.h>2))continue;
 box(P.x,-23,P.z,2,22+P.h,2,0x78848a);
 box(P.x,P.h-2,P.z,road.width*1.7,1.5,2.8,0x939da3)
}
blocks.push({x:350,z:0,m:mesh(),always:true});
// A height field cut to the road shoulder, with ridges beyond the bends.
function ridge(x,z){
 const n=nearest(x,z),base=max(0,min(1,(-x-332)/940))*105;
 const edge=min((-x-388)/94,(x+1630)/225,(573-abs(z-47))/144);
 if(edge<0)return -25;
 const raw=base+(18+33*sin(x*.018+z*.009)+22*cos(z*.031))*min(1,base/32);
 if(!n)return -25+(raw+25)*min(1,edge);
 const f=min(1,max(0,(n.d-18)/27));
 return -25+((n.h-2.8-max(0,n.d-9)*.3)*(1-f)+raw*f+25)*min(1,edge)
}
for(let X=-1676;X< -332;X+=64)for(let Z=-640;Z<768;Z+=64){
 const P=(x,z)=>[x,ridge(x,z),z];
 for(let i=0;i<8;i++)for(let j=0;j<8;j++){
 const x=X+i*8,z=Z+j*8;if(x>=-332)continue;
 const A=P(x,z),B=P(x+8,z),C=P(x+8,z+8),D=P(x,z+8);
 quad(A,B,C,D,abs(A[1]-B[1])>5?0x646959:0x486139,.88+.13*sin(z*.06)+.09*cos(x*.081))
 }
 for(let i=0;i<19;i++){
 const x=X+rand()*64,z=Z+rand()*64,n=nearest(x,z);
 if(x> -336||n&&n.d<13)continue;
 // Interpolate the same two terrain triangles used beneath this tree.
 const u=X+8*Math.floor((x-X)/8),v=Z+8*Math.floor((z-Z)/8),a=(x-u)/8,b=(z-v)/8;
 const y=(1-max(a,b))*ridge(u,v)+min(a,b)*ridge(u+8,v+8)+abs(a-b)*(a>b?ridge(u+8,v):ridge(u,v+8));
 if(y< -14)continue;
 const h=7+rand()*10;
 box(x,y-1.5,z,.34,h*.67,.34,0x524437);
 // Opaque, staggered crowns have a stable silhouette even at distance.
 const color=[0x365745,0x456647,0x53745a,0x385e50][i%4];
 for(let tier=0;tier<3;tier++){
  const radius=h*(.26-.049*tier),base=y+h*(.21+tier*.21);
  const rim=k=>{
   const t=k*PI/4+x+tier*.51,r=radius*(1+.09*cos(3*t));
   return [x+r*cos(t),base+radius*.13*sin(2*t),z+r*sin(t)]
  };
  for(let k=0;k<8;k++){
   const A=rim(k),B=rim(k+1),tip=[x,base+h*.43,z],root=[x,base-radius*.22,z];
   vertex(...A,color,.84+.09*tier+.15*cos(k*PI/4+x));vertex(...B,color,.84+.09*tier+.15*cos(k*PI/4+x));vertex(...tip,color,1.17);
   for(const v of [B,A,root])vertex(...v,color,.61)
  }
 }
 }
 blocks.push({x:X+32,z:Z+32,m:mesh()})
}
// Street-level detail is streamed separately from the distant skyline.
function detailMesh(b){
 const {x,z,w,d,h,kind,steel}=b;
 const frame=kind%3===0?0x394956:0x878c8c;
 for(let face=0;face<4;face++){
  const side=face<2?1:-1,alongX=face%2===0;
  if(x===21&&z===-171&&face===2)continue;
  const span=alongX?w:d,depth=alongX?d:w;
  function beam(t,y,out,width,height,thickness,color){
   const offset=side*(depth*.5+out);
   box(x+(alongX?t:offset),y,z+(alongX?offset:t),alongX?width:thickness,height,alongX?thickness:width,color)
  }
  // Stone plinth, recessed doorway trim, long transom, lighting under the awning.
  for(const s of [-1,1]){
   beam(s*span/3,.14,.08,span*.33,.23,.18,0x495154);
   beam(s*span/6,.14,.085,.105,2.06,.19,frame);
   beam(s*.105,.89,.145,.032,.56,.08,0xd2bd94);
   beam(s*span*.23,2.06,.93,1.5,.08,.13,0xffe8be);
  }
  beam(0,2.02,.09,span,.1,.17,frame);
  beam(0,2.12,1.16,span*.68,.075,.12,0x202b31);
  beam(0,.15,.32,span*.33,.08,.72,0x989894);
  const tall=min(h,kind===1?Math.ceil(h/9)*3:kind===7?h*.6:kind===9?3:24);
  for(let j=-3;j<=3;j++){
   const t=j*span/6;
   beam(t,.23,.045,.085,1.86,.12,0x233442);
   if(tall>3&&![1,7,4,10].includes(kind))beam(t,3.21,.066,.11,tall-3,.145,frame)
  }
  for(let floor=3;floor<tall;floor+=3){
   beam(0,floor+.25,.09,span,.13,.23,steel);
   beam(0,floor+.42,.065,span,.066,.14,0x424644);
   if((kind===8||kind===3)&&alongX){
    beam(0,floor+1.12,.94,span*.83,.057,.1,0x323c43);
    for(let j=-4;j<=4;j++)beam(j*span*.1,floor+.34,1,.042,.79,.048,frame)
   }
   if((kind===4||kind===3||kind===10)&&face%2){
    const t=span*.32;
    beam(t,floor+.5,.24,.96,.62,.47,0xd5d1c1);
    for(let j=0;j<5;j++)beam(t,floor+.59+j*.093,.49,.8,.042,.035,0x5c686a)
   }
  }
  if(kind===1||kind===4||kind===7||kind===10){
   for(let floor=3;floor<tall;floor+=3)for(let j=-2.5;j<3;j++)
    beam(j*span/6,floor+.98,.095,span*.125,.095,.22,0xd2c6b3)
  }
  if(kind%2===0){
   beam(-span*.43,.16,.19,.11,tall,.13,0x626866);
   for(let j=1;j<tall;j+=3)beam(-span*.43,j,.19,.16,.055,.17,0xb3b1a7)
  }
 }
 return mesh()
}
function drawDetails(X,Z,s,c){
 const range=[48,0,96][mode];
 for(const b of nearFacades){
  const dx=b.x-X,dz=b.z-Z,d2=dx*dx+dz*dz;
  if(d2>(range+32)**2&&b.detail){g.deleteBuffer(b.detail.buf);b.detail=null}
  if(!range||d2>range*range||dx*s+dz*c< -18)continue;
  if(!b.detail)b.detail=detailMesh(b);
  draw(b.detail)
 }
}
for(const b of buildings){
 if(!b.round&&abs(b.x)<330&&abs(b.z)<650)nearFacades.push(b)
}

bakeShadows();
for(const s of [-1,1]){box(s*6,0,0,.65,6,.65,gold);box(s*6,1,0,.7,1,.7,dark)}
box(0,6,0,12.65,.8,.65,gold);for(let i=-5;i<=5;i+=2)box(i,6,-.34,1,.8,.08,dark);
const gate=mesh();
// Exhaust jets are drawn only while the local driver holds boost.
const jets=[.65,.9,1.15].map(length=>{
 surface=28;
 for(const side of [-1,1])for(let i=0;i<14;i++){
  const nozzle=(j,r,z)=>[side*.615+r*cos(j*PI/7),.268+r*.68*sin(j*PI/7),z];
  const tip=nozzle(i,0,-length);
  quad(nozzle(i,.09,0),nozzle(i+1,.09,0),nozzle(i+1,.075,-.19),nozzle(i,.075,-.19),0xc7faff);
  quad(nozzle(i,.075,-.19),nozzle(i+1,.075,-.19),tip,tip,0x368fff)
 }
 surface=-1;return mesh()
});
const route=[[0,96,0],[192,160,0],[192,-32,0],[32,-192,1],[-192,-96,0],[-192,160,0],[0,32,0]].map(([u,w,r])=>r?[u,w,r]:[bend(u,w),w,r]);
// Rounded rectangular routes tangent to each road, with left-hand lanes.
const traffic=[];
// Separate nested loops avoid crossing and merging conflicts.
for(const X of [64,128,256,320]){
 for(const dir of [-1,1]){
 const w=X+dir*3.5,h=X===320?w+256:w,R=9,A=2*(w-R),B=2*(h-R),C=PI*R/2;
 const length=2*(A+B)+4*C;
 function point(distance){
 let d=(distance+length)%length;
 for(let i=0;i<4;i++){
 const side=i%2?B:A,angle=i*PI/2;
 const cx=[w-R,w-R,R-w,R-w][i],cz=[R-h,h-R,h-R,R-h][i];
 const turn=min(PI/2,max(0,(d-side)/R)),u=angle+turn;
 if(d<=side+C)return {x:cx+min(0,d-side)*cos(angle)+R*sin(u),z:cz+min(0,d-side)*sin(angle)-R*cos(u),angle:PI/2-u+(dir<0?PI:0)};
 d-=side+C
 }
 }
 const count=X===320?22:X/64+3,phase=rand()*length;
 for(let n=0;n<count;n++){
 const t=(phase+n*length/count)%length;
 traffic.push({...point(t),model:traffic.length%17===0?50:[0,2,3,4,5,7,9,11,17,25,34,37][traffic.length%12],t,point,length,dir,v:9+X/80,wait:0,dx:0,dz:0,speed:0,lift:0,up:0,tilt:0})
 }
 }
}
// Circulate taxis through the entertainment district.
for(const dir of [-1,1]){
 // Follow the street grid with quarter-circle turns.
 const width=128+dir*6.8,R=10,L=width-2*R,quarter=L+PI*R/2,length=4*quarter;
 function lane(t){
  t=(t%length+length)%length;
  const i=Math.floor(t/quarter),u=t%quarter,angle=i*PI/2,turn=max(0,u-L)/R;
  const X=min(u,L)-L/2+R*sin(turn),Z=-L/2-R*cos(turn);
  return {x:64+X*cos(angle)-Z*sin(angle),z:512+Z*cos(angle)+X*sin(angle),angle:PI/2-angle-turn+(dir<0?PI:0)}
 }
 for(let n=0;n<5;n++){
  const t=(n+.35)*length/5;
  traffic.push({...lane(t),model:n%2?34:5,t,point:lane,length,dir,v:8,wait:0,dx:0,dz:0,speed:0,lift:0,up:0,tilt:0})
 }
}
let x=-3.5,z=0,a=0,cam=0,v=0,stage=0,time=0,done=false,paused=false,keys={},mode=2,last=0;
const map=$('map').getContext('2d'),clamp=(n,l,h)=>max(l,min(h,n));
let scale=1,slowFrames=0;
function resize(){
 // Fullscreen transitions can briefly report a hidden iframe or a zero viewport.
 const w=innerWidth,h=innerHeight;
 if(!w||!h)return;
 const density=mode===2?min(2,max(1.25,window.devicePixelRatio||1)):1;
 const factor=scale*min(density,[960,560,3200][mode]/max(w,h),Math.sqrt(4608000/(w*h)));
 const W=max(1,Math.round(w*factor)),H=max(1,Math.round(h*factor));
 if(canvas.width!==W)canvas.width=W;
 if(canvas.height!==H)canvas.height=H;
 g.viewport(0,0,g.drawingBufferWidth,g.drawingBufferHeight)
}
let resizePending=false;
function scheduleResize(){
 if(resizePending)return;
 resizePending=true;
 requestAnimationFrame(()=>{resizePending=false;resize()})
}
addEventListener('resize',scheduleResize);
addEventListener('pageshow',scheduleResize);
document.addEventListener('fullscreenchange',scheduleResize);
document.addEventListener('visibilitychange',scheduleResize);
if(window.ResizeObserver)new ResizeObserver(scheduleResize).observe(canvas);
resize();
$('quality').onclick=()=>{mode=(mode+1)%3;scale=1;slowFrames=0;$('quality').textContent=['軽量','最軽量','高画質'][mode];resize()};
function reset(){
 if(cityLife.testing){cityLife.backToShop();return}
 stopLap();
 if(police.busy())return;
 orbit=pitchOffset=0;zoom=1;
 if(under){x=64;a=cos(a)>0?0:PI;z=clamp(z,-55,55)}
 air.lift=air.up=air.tilt=0;
document.body.classList.toggle('driver',driver);
 gear=0;clutch=0;running=true;rpm=850;noticeTime=0;
 if(!under&&done&&!party.racing()){stage=0;time=0;done=false;elevated=false;x=-3.5;z=0;a=0}
 else if(dirtPark(x,z)){x=395;z=-384;a=PI/2}
 else if(harborLand(x,z)){z=448;a=PI/2}
 else if(!under&&(elevated||abs(x)>330)&&nearest(x,z)){
 const n=nearest(x,z);x=n.x;z=n.z;a=n.heading+(cos(a-n.heading)<0?PI:0)
 }
 else if(!under){const roads=Array.from({length:11},(_,i)=>(i-5)*64).map(u=>boulevards.includes(u)?bend(u,clamp(z,-256,256)):u);
 const near=roads.sort((a,b)=>abs(x-a)-abs(x-b))[0];
 if(abs(x-near)<abs(z-Math.round(z/L)*L)){x=near;a=z>0?PI:0}else{z=Math.round(z/L)*L;a=x>0?-PI/2:PI/2}}
 particles.length=tracks.length=0;previousTires=null;trackClock=hitClock=0;brakeGlow=driftGrip=v=vx=vz=yaw=wheel=impact=0;cam=a
}
// Synthesized four-stroke engine. Create the audio graph only on user request.
let audio,motor,level,filter,sound=false;
$('sound').onclick=()=>{
 if(!audio){
 const Audio=window.AudioContext||window.webkitAudioContext;
 if(!Audio){$('sound').textContent='音声非対応';return}
 audio=new Audio();motor=audio.createOscillator();filter=audio.createBiquadFilter();level=audio.createGain();
 motor.type='sawtooth';filter.type='lowpass';level.gain.value=0;
 motor.connect(filter);filter.connect(level);level.connect(audio.destination);motor.start()
 }
 audio.resume();sound=!sound;$('sound').textContent=sound?'音 ON':'音 OFF';audioUpdate()
};
function audioUpdate(){
 if(!audio)return;
 const now=audio.currentTime;
 if(mobility!=='car'){
 const railSpeed=cabRun?.speed??train.speed;
 motor.frequency.setTargetAtTime(46+railSpeed*6.6,now,.09);
 filter.frequency.setTargetAtTime(125+railSpeed*12,now,.09);
 level.gain.setTargetAtTime(sound&&!paused&&mobility==='train'?.009+railSpeed*.0017:0,now,.08);return
 }
 const load=keys.ArrowUp||(!manual&&keys.KeyW);
 motor.frequency.setTargetAtTime(max(23,rpm/30),now,.035);
 filter.frequency.setTargetAtTime(115+rpm*(load?.19:.08),now,.05);
 level.gain.setTargetAtTime(sound&&running&&!paused&&!garage?(load?.072:.032):0,now,.045)
}
function pause(){if(railCrash)return;paused=!paused;clearInputs();$('pause').hidden=!paused;last=0;audioUpdate()}
$('pause').onclick=$('stop').onclick=pause;$('reset').onclick=reset;
onblur=()=>{if(!paused&&!garage)pause()};
// Engine torque, clutch slip and reflected wheel speed (SI units).
let manual=false,gear=0,rpm=850,running=true,clutch=0,notice='',noticeTime=0,cut=false;
const ratios=[0,3.64,2.19,1.52,1.15,.93,.76],slots={KeyQ:1,KeyA:2,KeyW:3,KeyS:4,KeyE:5,KeyD:6,KeyN:0,KeyB:-1};
const ratioOf=n=>(n<0?-3.41:ratios[n])*4.1*tune.gearing/(1+max(0,n-3)*.033*(+designs[selected].engine+ +designs[selected].turbo));
const wheelRPM=(speed,n)=>speed*ratioOf(n)*60/(2*PI*.335);
function message(t){notice=t;noticeTime=1.7}
function toggleMT(){
 manual=!manual;gear=0;clutch=0;running=true;rpm=850;cut=false;
 clearInputs();syncPad();message(manual?(document.body.classList.contains('touch')?'クラッチ＋で1速':'R を押しながら Q で1速'):'オートマチック');
 $('mode').textContent=manual?'変速：MT':'変速：AT';
 $('hint').textContent=manual?'↑ 加速  ← → 操舵  V 制動 ｜ R クラッチ  F 半クラ ｜ N 中立  B 後退':'矢印 / WASD  運転　Space ドリフト　M 変速切替　H 復帰'
}
function shift(n){
 if(n!==0&&!keys.KeyR){message('R でクラッチを切ってください');return}
 const speed=vx*sin(a)+vz*cos(a);
 if(n!==0&&((n<0&&speed>1)||(n>0&&speed< -1))){message('停止してから前後進を切替');return}
 if(wheelRPM(speed,n)>7700){message('回転数が高すぎます');return}
 gear=n;clutch=0;noticeTime=0
}
function power(dt,speed,gas){
 const ratio=ratioOf(gear),sync=wheelRPM(speed,gear);
 const target=!gear||keys.KeyR?0:keys.KeyF?.34:1;
 clutch=target===0?0:clutch+clamp(target-clutch,-dt*12,dt*7);
 if(!running){rpm=0;return speed*Math.exp(-dt*clutch*4)}
 if(rpm>7120)cut=true;else if(rpm<6800)cut=false;
 const throttle=gas&&!cut?(keys.KeyF&&!keys.KeyR?clamp((3700-rpm)/1700,.12,1):1):0;
 const idle=clamp((900-rpm)*.53,0,66);
 const torque=throttle*(158+118*Math.sin(PI*min(rpm,7800)/7800))+idle-12-rpm*.0048;
 const limit=clutch*395;
 const transfer=clamp((rpm-sync)*.65,-limit,limit);
 rpm=clamp(rpm+(torque-transfer)*dt*9.5493/.32,0,8100);
 if(rpm<450&&clutch>.48){running=false;rpm=0;message('エンスト　R を押して再始動');return speed}
 return speed+dt*clamp(transfer*ratio*.91*fleet[selected][5]*drivePower()/(.335*1370*tune.gearing),-12,9*tune.accel)
}
function controls(code){
 if(code==='Escape'&&!$('railPanel').hidden){$('railDone').click();return}
 if(code==='KeyP'||code==='Escape'){pause();return}
 if(paused)return;
 if(code==='KeyL'){$('night').click();return}
 if(code==='KeyV'&&passenger){cycleServiceView();return}
 if(code==='KeyX'){action();return}
 if(code==="KeyC"){camera();return}
 if(mobility!=='car'){keys[code]=true;return}
 if(code==='KeyM'||code==='KeyJ'){toggleMT();return}
 if(code==='KeyH'||(!manual&&code==='KeyR')){reset();return}
 keys[code]=true;
 if(manual&&code==='KeyR'){clutch=0;if(!running){running=true;rpm=900;message('再始動')}}
 if(manual&&code in slots)shift(slots[code])
}
$('mode').onclick=toggleMT;
const toolsMenu=$('toolsMenu');
let lapRun=null,unlocked=false;
const garageCount=()=>unlocked?fleet.length:raceStart;
function stopLap(){
 if(!lapRun)return;
 lapRun.button.textContent='1000 km/h';
 lapRun=null;v=vx=vz=wheel=yaw=0;rpm=850;clearInputs()
}
function startSprint(button,road,dir){
 if(mobility!=='car'||police.busy()||cabRun||room||railCrash||garage)return;
 party.cancelRace();clearInputs();
 air.lift=air.up=air.tilt=orbit=pitchOffset=impact=0;zoom=1;boom=8;previousTires=null;
 let distance=0,lane=0;
 if(road){
  const here=nearest(x,z);
  if(here?.road===road&&here.d<=road.width){
   distance=here.km;
   lane=clamp((x-here.x)*cos(here.heading)-(z-here.z)*sin(here.heading),2-road.width,road.width-2)
  }else if(dir<0)distance=road.length;
  under=false
 }else if(dir<0)a+=PI;
 lapRun={button,road,dir,distance,lane,lap:1};button.textContent='高速走行を終了';
 runLap(0);hud()
}
function runLap(dt){
 const run=lapRun,{road,dir}=run;
 if(keys.ArrowDown||keys.KeyS||keys.KeyV||keys.Space||mobility!=='car'||party.racing()||police.busy()){
  stopLap();return
 }
 const steer=stickX||Number(!!(keys.ArrowRight||keys.KeyD))-Number(!!(keys.ArrowLeft||keys.KeyA));
 const speed=1000/3.6;
 if(road){
  const list=road.points,loop=road===circuit||road===express;
  run.lane=clamp(run.lane+dir*steer*dt*12,2-road.width,road.width-2);
  run.distance+=dt*speed*dir;
  if(run.distance>road.length||run.distance<0){
   if(!loop){stopLap();message('コース終点');return}
   run.distance=(run.distance+road.length)%road.length;run.lap++
  }
  let lo=0,hi=list.length-1;
  while(hi-lo>1){const mid=(lo+hi)>>1;if(list[mid].km<=run.distance)lo=mid;else hi=mid}
  const A=list[lo],B=list[hi],t=(run.distance-A.km)/(B.km-A.km);
  const delta=B.a-A.a,heading=A.a+t*Math.atan2(sin(delta),cos(delta));
  const angle=heading+(dir<0?PI:0);
  a+=Math.atan2(sin(angle-a),cos(angle-a));
  x=A.x+(B.x-A.x)*t+cos(heading)*run.lane;
  z=A.z+(B.z-A.z)*t-sin(heading)*run.lane;
  elevated=road===express&&x<420
 }else a+=steer*dt*1.95;
 cam=a;v=speed;vx=v*sin(a);vz=v*cos(a);spin=(spin+v*dt/.38)%(2*PI);rpm=8800;
 wheel=steer*.25;yaw=0;braking=boosting=false;brakeGlow=0;
 if(!road&&dt>0){
  // Limit displacement so even a narrow bike cannot skip a post.
  const steps=Math.ceil(speed*dt/.38);
  for(let j=0;j<steps;j++){
   const X=x,Z=z;
   x+=vx*dt/steps;z+=vz*dt/steps;
   switchLevel(X,Z);
   if(elevated||abs(x-64)>10)under=false;
   else if(abs(z)>=55)under=abs(x-64)<7.8&&abs(z)<60;
   const u=x,w=z;
   contacts();
   if(hypot(x-u,z-w)>.001||hypot(vx,vz)<speed-.01){
    air.lift=air.up=air.tilt=0;stopLap();message('接触のため高速走行を終了');return
   }
  }
 }
}
function sprintMenu(button){
 if(lapRun){stopLap();return}
 if(mobility!=='car'||police.busy()||cabRun||room||railCrash){message('通常走行中に使用できます');return}
 const options=[];
 for(const road of [null,circuit,express,pass]){
  for(const dir of [1,-1]){
   const label=road?road.name+(dir>0?'　順走':'　逆走'):'現在地から　'+(dir>0?'前方へ':'反対方向へ');
   options.push([label,()=>startSprint(button,road,dir)])
  }
 }
 showGuide('1000 km/h','現在地では左右でハンドル操作。コースでは左右で車線移動。ブレーキで終了します。',options)
}
(()=>{
 let buffer='';
 const sequence='w↑d→s↓a←';
 function accept(value){
  if($('intro').hidden||!value)return;
  buffer=(buffer+value.toLowerCase()).slice(-sequence.length);
  if(buffer!==sequence||toolsMenu.querySelector('[data-lap]'))return;
  const button=document.createElement('button');
  unlocked=true;addCards();choose(selected);
  button.dataset.lap='';button.textContent='1000 km/h';
  toolsMenu.querySelector('div').append(button);
  button.onclick=()=>sprintMenu(button);
  $('intro').querySelector('span').textContent='操作方法を選んでスタート　✓'
 }
 window.addEventListener('keydown',e=>{
  if($('intro').hidden||e.repeat||e.metaKey||e.ctrlKey||e.altKey)return;
  const arrow={ArrowUp:'↑',ArrowRight:'→',ArrowDown:'↓',ArrowLeft:'←'}[e.key];
  if(arrow){e.preventDefault();accept(arrow)}
  else if(e.key.length===1&&e.target!==field)accept(e.key)
 });
 const field=document.createElement('input');
 field.style.cssText='position:fixed;opacity:0;left:0;top:0;width:1px;height:1px;pointer-events:none;font-size:16px';
 field.tabIndex=-1;field.autocomplete='off';field.autocapitalize='off';field.spellcheck=false;
 $('intro').append(field);
 $('intro').querySelector('h1').addEventListener('click',()=>field.focus({preventScroll:true}));
 field.oninput=()=>{accept(field.value);field.value=''}
})();

$('garage').append($('party'));
function selectDevice(touch){
 document.activeElement?.blur();
 syncPad();
 document.body.classList.toggle('touch',touch);
 $('deviceSwitch').textContent=touch?'PC操作に変更':'スマホ操作に変更';
 $('intro').hidden=true;g.uniform1f(aerialLoc,0);
 document.body.classList.remove('opening');
 clearInputs();last=0
}
$('desktop').onclick=()=>selectDevice(false);
$('mobile').onclick=()=>selectDevice(true);
$('toolsOpen').onclick=()=>{clearInputs();toolsMenu.showModal()};
toolsMenu.addEventListener('click',e=>{
 if(e.target===toolsMenu||e.target.closest('button'))toolsMenu.close()
},true);
$('deviceSwitch').onclick=()=>selectDevice(!document.body.classList.contains('touch'));
function blockGameKeys(e){
 return $('vault').open||!$('intro').hidden||toolsMenu.open||$('atlas').open||$('lobby').open||e.isComposing||
  e.target?.isContentEditable||/^(INPUT|TEXTAREA|SELECT)$/.test(e.target?.tagName)
}
document.addEventListener('focusin',e=>{if(blockGameKeys(e))clearInputs()});
onkeydown=e=>{
 if(police.held()||railCrash||$('networkDialog').open||blockGameKeys(e))return;
 if($('tickets').open||$('transitPanel').open)return;
 if(e.metaKey||e.ctrlKey||e.altKey)return;
 if(garage){
 if(styling){if(e.code==='Escape')setStudio(false);return}
 if(e.target?.tagName==='BUTTON'&&(e.code==='Space'||e.code==='Enter'))return;
 if(e.code==='KeyP'){choose(50);return}
 if(e.code==='Enter'||e.code==='Space'){e.preventDefault();if(!e.repeat)depart()}
 else if(e.code==='ArrowLeft'||e.code==='ArrowRight'){e.preventDefault();choose(selected+(e.code==='ArrowLeft'?-1:1))}
 else if(/^Digit[0-9]$/.test(e.code))choose(min(garageCount()-1,selected-selected%10+(Number(e.code.slice(-1))+9)%10));
 return
 }
 if(e.code==='KeyG'&&!paused&&mobility==='car'){enterGarage();return}
 if(e.metaKey||e.altKey||e.ctrlKey||!/^(Key[QWEASDRFVBNMJHPCXL]|Arrow(Left|Right|Up|Down)|ShiftLeft|ShiftRight|Space|Escape)$/.test(e.code))return;
 e.preventDefault();if(!e.repeat)controls(e.code)
};
onkeyup=e=>keys[e.code]=false;
const padTouches=new Map(),heldButtons=new Map(),stick=$('stick'),master=$('master'),pad=$('pad');
let stickX=0,stickY=0,notch=0;
function centerStick(){
 stickX=stickY=0;stick.firstElementChild.style.transform=''
}
function setNotch(n){
 notch=n;
 master.lastElementChild.style.top=(4.5+n)*12.5+'%';
 master.setAttribute('aria-valuenow',n);
 master.setAttribute('aria-valuetext',master.children[n+4].textContent)
}
function railInput(){
 return {power:keys.ArrowUp||keys.KeyW?1:max(0,notch/3),
 brake:keys.ArrowDown||keys.KeyS?1:max(0,-notch/3),emergency:keys.Space||notch===-4}
}
function clearInputs(){
 dragging=false;
 keys={};
 for(const button of heldButtons.values())button.classList.remove('held');
 padTouches.clear();heldButtons.clear();centerStick();setNotch(0)
}
function syncPad(){
 const kind=mobility==='train'?(cabRun&&!cabRun.manual?'auto':'train'):mobility==='car'?'car':'walk';
 if(pad.dataset.kind!==kind){
  pad.dataset.kind=kind;
  pad.querySelector('[data-k=Space]').textContent=kind==='walk'?'走る':'ドリフト'
 }
 pad.classList.toggle('mt',manual);

}
function moveControl(e){
 const b=heldButtons.get(e.pointerId);
 if(b!==stick&&b!==master)return;
 const r=b.getBoundingClientRect();
 if(b===master){
  setNotch(clamp(Math.floor((e.clientY-r.top)*8/r.height)-4,-4,3));return
 }
 const dx=e.clientX-r.left-r.width/2,dy=mobility==='car'?0:e.clientY-r.top-r.height/2;
 const radius=.31*r.width,scale=max(radius,hypot(dx,dy));
 const axis=t=>Math.sign(t)*max(0,(abs(t)-.1)/.9);
 stickX=axis(dx/scale);stickY=axis(-dy/scale);
 stick.firstElementChild.style.transform='translate('+dx*radius/scale+'px,'+dy*radius/scale+'px)'
}
function releaseButton(e){
 const b=heldButtons.get(e.pointerId);
 if(!b)return;
 padTouches.delete(e.pointerId);heldButtons.delete(e.pointerId);
 if([...heldButtons.values()].includes(b))return;
 b.classList.remove('held');
 if(b===stick)centerStick();
 else if(b===master){if(e.type!=='pointerup')setNotch(0)}
 else keys[b.dataset.k]=false
}
document.addEventListener('contextmenu',e=>{
 if(e.pointerType==='touch'||e.target.closest('#pad,#nitro')||matchMedia('(pointer:coarse)').matches)e.preventDefault()
});
document.addEventListener('visibilitychange',()=>{
 if(document.hidden&&!garage&&!paused)pause()
});
window.addEventListener('pagehide',clearInputs);
// A captured finger belongs to the layout in which it first touched down.
let landscapeLayout=innerWidth>innerHeight;
function checkPadLayout(){
 const landscape=innerWidth>innerHeight;
 if(landscape===landscapeLayout)return;
 landscapeLayout=landscape;
 if(!document.body.classList.contains('touch'))return;
 clearInputs();dragging=false;scheduleResize()
}
window.addEventListener('resize',checkPadLayout);
window.visualViewport?.addEventListener('resize',checkPadLayout);
for(const type of ['pointerup','pointercancel','lostpointercapture'])window.addEventListener(type,releaseButton,true);
window.addEventListener('pointermove',e=>{
 if(e.buttons===0)releaseButton(e);else moveControl(e)
},true);
// Touch identifiers and pointer IDs are separate namespaces. Pair them at
// contact, then use the live touch list if a pointer termination is missed.
function reconcileTouches(e){
 if(!padTouches.size)return;
 const live=new Set(Array.from(e.touches,t=>t.identifier));
 if(e.type==='touchstart'){
  for(const t of e.changedTouches){
   for(const finger of padTouches.values()){
    if(finger.id==null&&abs(finger.x-t.clientX)<1&&abs(finger.y-t.clientY)<1){
     finger.id=t.identifier;break
    }
   }
  }
 }
 for(const [pointerId,finger] of padTouches){
  if(!live.size||(finger.id!=null&&!live.has(finger.id)))
   releaseButton({pointerId,type:e.type==='touchend'?'pointerup':'pointercancel'})
 }
}
for(const type of ['touchstart','touchmove','touchend','touchcancel'])
 window.addEventListener(type,reconcileTouches,{capture:true,passive:true});
window.addEventListener('blur',clearInputs);
function padControl(el){
 return el?.closest?.('#pad button,#master,#nitro')
}
document.addEventListener('pointerdown',e=>{
 checkPadLayout();
 if(e.pointerType==='touch'&&e.isPrimary){
  for(const pointerId of padTouches.keys())releaseButton({pointerId,type:'pointercancel'})
 }
 releaseButton(e);
 if(paused||garage||railCrash||e.button!==0)return;
 const target=padControl(e.target);
 // Mobile browsers can snap a touch near an edge to a neighbouring button.
 // Hit-test the visible layout in CSS pixels once, then keep this finger assigned.
 const b=e.pointerType==='touch'&&document.body.classList.contains('touch')
  ?padControl(document.elementFromPoint(e.clientX,e.clientY)):target;
 if(!b&&!target)return;

 e.preventDefault();
 if(b!==target)e.stopPropagation();
 if(!b)return;
 if(b.dataset.step){shift(clamp(gear+Number(b.dataset.step),-1,6));return}
 if((b===stick||b===master)&&[...heldButtons.values()].includes(b))return;
 try{b.setPointerCapture(e.pointerId)}catch{}
 if(e.pointerType==='touch')padTouches.set(e.pointerId,{x:e.clientX,y:e.clientY});
 heldButtons.set(e.pointerId,b);
 b.classList.add('held');
 if(b===stick||b===master)moveControl(e);
 else if(b.dataset.k==='KeyR'&&manual)controls('KeyR');
 else keys[b.dataset.k]=true
},true);
function blocked(X,Z){
 if(abs(X)>330&&!dirtPark(X,Z)&&!harborLand(X,Z))return !onRoute(X,Z)||tollIslands.some(([u,w,h,d])=>abs(X-u)<h&&abs(Z-w)<d);if(abs(Z)>650)return true;
 for(const w of walls)if(abs(X-w[0])<w[2]&&abs(Z-w[1])<w[3])return true;
 return false
}
// Five overlapping discs approximate a rounded chassis. Resolve only inward velocity.
let vx=0,vz=0,wheel=0,yaw=0,impact=0,boom=8,braking=false;
// One streamed batch for skid ribbons and hot fragments.
const particles=[],tracks=[],effectBuffer=g.createBuffer(),fxPass=loc('fxPass');
let trackClock=0,hitClock=0,previousTires=null,spin=0;
function sparks(X,Z,nx,nz,speed){
 if(hitClock>0)return;
 hitClock=.105;
 const count=min([16,9,32][mode],Math.ceil(speed*1.5));
 for(let i=0;i<count;i++){
 const across=(rand()-.5)*min(21,speed),away=1+rand()*5;
 particles.push({x:X,y:.32+rand()*.36,z:Z,dx:nx*away-nz*across+vx*.22,dy:1+rand()*5,dz:nz*away+nx*across+vz*.22,age:0,life:.24+rand()*.39})
 }
}
function updateFX(dt,sliding){
 hitClock=max(0,hitClock-dt);trackClock-=dt;
 for(let i=particles.length-1;i>=0;i--){
 const p=particles[i];p.age+=dt;
 if(p.age>=p.life){particles.splice(i,1);continue}
 p.x+=p.dx*dt;p.z+=p.dz*dt;p.y+=p.dy*dt;
 p.dy-=17*dt;if(p.y<.09){p.y=.09;p.dy=abs(p.dy)*.38;p.dx*=.65;p.dz*=.65}
 }
 for(const line of tracks)line.age+=dt;
 while(tracks.length&&tracks[0].age>6)tracks.shift();
 if(!sliding){previousTires=null;return}
 if(trackClock>0)return;
 trackClock=[.046,.077,.031][mode];
 const s=sin(a),c=cos(a),tires=[];
 for(const sign of player.bare?[0]:[-1,1]){
 const rear=player.base,X=x-rear*s+sign*.92*c,Z=z-rear*c-sign*.92*s;
 const y=under?trench(Z)+.07:elevated||abs(X)>330?heightAt(X,Z)-elevation(X)+.065:boulevards.some(b=>(b!==0||Z>0)&&abs(X-b)<56)?.084:abs(X-64*Math.round(X/64))>8&&abs(Z-64*Math.round(Z/64))>8?.19:.066;
 const edges=[[X-.12*c,y,Z+.12*s],[X+.12*c,y,Z-.12*s]];
 if(previousTires)tracks.push({from:previousTires[tires.length],to:edges,age:0});
 tires.push(edges);
 }
 previousTires=tires;
 while(tracks.length>[170,80,290][mode])tracks.shift()
}
function drawFX(s,c){
 if(!tracks.length&&!particles.length)return;
 function ribbon(A,B,C,D,k,alpha){
 for(const pt of [A,B,C,A,C,D])vertex(...pt,k,1,-1,alpha)
 }
 for(const t of tracks)ribbon(t.from[0],t.from[1],t.to[1],t.to[0],0x121519,.64*min(1,6-t.age));
 for(const p of particles){
 const t=p.age/p.life,Y=p.y+heightAt(p.x,p.z)-elevation(p.x);
 const w=.018+.014*(1-t),A=[p.x,Y,p.z],B=[p.x-p.dx*.042,Y-p.dy*.042,p.z-p.dz*.042];
 const edge=(P,k)=>[P[0]+c*w*k,P[1]+w*k*.7,P[2]-s*w*k];
 ribbon(edge(A,-1),edge(A,1),edge(B,1),edge(B,-1),t<.28?0xfff8bc:0xffa02c,1-t*t)
 }
 g.bindBuffer(g.ARRAY_BUFFER,effectBuffer);
 g.bufferData(g.ARRAY_BUFFER,new Float32Array(data),g.DYNAMIC_DRAW);
 g.enable(g.BLEND);g.blendFunc(g.SRC_ALPHA,g.ONE_MINUS_SRC_ALPHA);g.depthMask(false);
 g.uniform1f(fxPass,1);draw({buf:effectBuffer,n:data.length/8});g.uniform1f(fxPass,0);
 g.depthMask(true);g.disable(g.BLEND);data=[]
}
const roll=loc('roll');
function hit(nx,nz,depth,offset,other=null){
 const lever=offset*(cos(a)*nx-sin(a)*nz);
 const rel=(vx-(other?.dx||0))*nx+(vz-(other?.dz||0))*nz+yaw*lever;
 const push=depth;
 x+=push*nx;z+=push*nz;

 if(rel>=0)return;
 const impulse=-rel*(1+clamp((-rel-5)*.019,0,.5))/(1+lever*lever*.44);
 if(rel< -11&&air.lift===0){
 air.up=min(10,(-rel-10)*.36);air.tilt=clamp(offset*.28+lever*.13,-.46,.46);
 if(other){other.up=min(11,-rel*.37);other.tilt=-air.tilt*.86;other.speed=0}
 }
 vx+=nx*impulse;vz+=nz*impulse;
 yaw=clamp(yaw+lever*impulse*.44,-2,2);
 if(other){
 other.dx=other.dz=0;
 other.wait=.85
 }
 if(rel<-4){
 cityLife.collision(-rel);
 impact=max(impact,min(.22,-rel*.007));
 sparks(x+sin(a)*offset-nx*.965,z+cos(a)*offset-nz*.965,nx,nz,-rel)
 }
}
// Test the complete oriented chassis against a fixed object's footprint.
function chassisHit(w,s,c,width,length){
 const dx=x-w[0],dz=z-w[1],rx=w[2],rz=w[3],S=abs(s),C=abs(c);
 const side=c*dx-s*dz,along=s*dx+c*dz;
 const px=rx+C*width+S*length-abs(dx),pz=rz+S*width+C*length-abs(dz);
 if(px<=0||pz<=0)return false;
 const u=width+C*rx+S*rz-abs(side),v=length+S*rx+C*rz-abs(along);
 const depth=min(px,pz,u,v);
 if(depth<=0)return false;
 const sign=n=>n<0?-1:1;
 const nx=depth===px?sign(dx):depth===pz?0:depth===u?c*sign(side):s*sign(along);
 const nz=depth===pz?sign(dz):depth===px?0:depth===u?-s*sign(side):c*sign(along);
 hit(nx,nz,depth,clamp(-along,-length,length));return true
}
function contacts(){
 const s=sin(a),c=cos(a);
 for(let pass=0;pass<3;pass++){
 let touched=false;
 const radius=bodyRadius(selected),offset=bodyHalf(selected);
 if(!elevated&&!under&&!player.bare){
  for(const w of walls){
   if(abs(x-w[0])>w[2]+3.5||abs(z-w[1])>w[3]+3.5)continue;
   if(chassisHit(w,s,c,radius,2.285*fleet[selected][3]))touched=true
  }
 }
 for(const off of [offset,-offset,0,offset*.5,-offset*.5]){
 const X=x+s*off,Z=z+c*off;
 if(party.contact(X,Z,off))touched=true;
 if(elevated||X>330){
  for(const [cx,cz,hx,hz] of tollIslands){
   const u=X-cx,q=Z-cz;
   if(abs(u)>=hx+radius||abs(q)>=hz+radius)continue;
   const dx=hx+radius-abs(u),dz=hz+radius-abs(q);
   if(dx<dz)hit(Math.sign(u)||1,0,dx,off);else hit(0,Math.sign(q)||1,dz,off);
   touched=true
  }
 }
 if(elevated){
  const n=nearest(X,Z);
  if(n&&n.d>n.road.width-radius-.1){
   hit((n.x-X)/n.d,(n.z-Z)/n.d,n.d-n.road.width+radius+.1,off);touched=true
  }
  continue
 }
 if(tramContact(X,Z,off))touched=true;
 if(under&&abs(Z)<55&&abs(X-64)>6.85)hit(-Math.sign(X-64),0,abs(X-64)-6.85,off);
 if(!under&&abs(X-64)<8.8&&abs(Z)>6.85&&abs(Z)<55){
 if(abs(z)<=8)hit(0,-Math.sign(Z),abs(Z)-6.85,off);
 else hit(Math.sign(X-64)||1,0,8.8-abs(X-64),off)
 }
 if(abs(X)>330&&!dirtPark(X,Z)&&!harborArea(X,Z)){
 const near=nearest(X,Z);
 if(near&&near.d<=near.road.width+4){
 const depth=near.d-near.road.width+radius+.1;
 if(depth>0){hit((near.x-X)/near.d,(near.z-Z)/near.d,depth,off);touched=true}
 }else hit(-Math.sign(X),0,abs(X)-330,off)
 }
 if(abs(X)<=330&&abs(Z)>650)hit(0,-Math.sign(Z),abs(Z)-650,off);
 if(player.bare&&!under)for(const w of walls){
 const u=X-w[0],q=Z-w[1];
 if(abs(u)>w[2]+radius||abs(q)>w[3]+radius)continue;
 const dx=u-clamp(u,-w[2],w[2]),dz=q-clamp(q,-w[3],w[3]),r=hypot(dx,dz);
 if(r>=radius)continue;
 if(r>.00001)hit(dx/r,dz/r,radius-r,off);
 else if(w[2]-abs(u)<w[3]-abs(q))hit(Math.sign(u)||1,0,w[2]-abs(u)+radius,off);
 else hit(0,Math.sign(q)||1,w[3]-abs(q)+radius,off);
 touched=true
 }
 for(const t of traffic){
 if(t.stationary?t.under!==under:abs(t.x-64)<8&&abs(t.z)<50&&!under)continue;
 if(abs(air.lift-t.lift)>1.5||abs(x-t.x)>5||abs(z-t.z)>5)continue;
 const u=x+s*off-t.x,q=z+c*off-t.z;
 const S=sin(t.angle),C=cos(t.angle),half=bodyHalf(t.model),d=clamp(u*S+q*C,-half,half),dx=u-S*d,dz=q-C*d,r=hypot(dx,dz);
 const gap=radius+bodyRadius(t.model);
 if(r<gap){hit(r?dx/r:C,r?dz/r:-S,gap-r,off,t.stationary?null:t);touched=true}
 }
 }
 if(!touched)break
 }
}
const air={lift:0,up:0,tilt:0};
function fly(body,dt){
 body.up-=16*dt;body.lift+=body.up*dt;
 if(body.lift<=0){
 body.lift=0;body.up=body.up< -3?-body.up*.24:0;
 body.tilt*=Math.exp(-18*dt)
 }
}
function moveTraffic(dt){
 const idleCars=traffic.filter(t=>t.stationary);
 for(const t of traffic){
 if(t.stationary)continue;
 fly(t,dt);
 t.wait=max(0,t.wait-dt);
 let gap=100;
 if(railwayClock%32<16&&abs(t.z-448)<7&&abs(t.x-64)>12&&abs(t.x-64)<38&&(64-t.x)*sin(t.angle)>0)
  gap=min(gap,abs(t.x-64)-8);
 for(const o of traffic)if(o!==t&&o.point===t.point)
 gap=min(gap,((o.t-t.t)*t.dir+t.length)%t.length);
 // Look along the actual curve to detect the driver around a bend.
 if((!cabRun&&hypot(x-t.x,z-t.z)<24||parked&&hypot(parked.x-t.x,parked.z-t.z)<24)&&air.lift<1.6){
 for(let d=1;d<=23;d+=2){
 const P=t.point(t.t+t.dir*d);
 if(!under&&abs(P.x-64)<8&&abs(P.z)<40)continue;
 if(!cabRun&&!elevated&&hypot(P.x-x,P.z-z)<3.3||parked&&hypot(P.x-parked.x,P.z-parked.z)<3.3){gap=min(gap,d+2);break}
 }
 }
 if(abs(t.z-tramZ)<26&&abs(t.x-tram.pos)<13){
  for(let d=1;d<=23;d+=2){
   const P=t.point(t.t+t.dir*d);
   if(abs(P.x-tram.pos)<10&&abs(P.z-tramZ)<3.1){gap=min(gap,d+2);break}
  }
 }
 for(const o of idleCars)if(hypot(o.x-t.x,o.z-t.z)<24){
  for(let d=1;d<=23;d+=2){
   const P=t.point(t.t+t.dir*d);
   if(carDistance(P.x,P.z,o.x,o.z,o.angle)<2.2){gap=min(gap,d+2);break}
  }
 }
 const target=t.wait?0:min(t.v,max(0,(gap-6)*.93));
 t.speed+=clamp(target-t.speed,-12*dt,3.6*dt);
 const travel=min(t.speed*dt,max(0,gap-5.4));
 t.t=(t.t+t.dir*travel+t.length)%t.length;Object.assign(t,t.point(t.t));
 t.dx=sin(t.angle)*t.speed;t.dz=cos(t.angle)*t.speed
 }
}
let driver=false;
function camera(){
 if(cabRun){railView=!railView;return}
 orbit=pitchOffset=0;zoom=1;
 if(passenger?.seated){message('X で立ってから視点を変更できます');return}
 if(mobility==='train'){railView=!railView;return}
 if(mobility==='platform')return;
 driver=!driver;document.body.classList.toggle('driver',driver&&mobility==='car');
 $('camera').textContent=driver?'追従 C':'視点 C'
}
$('camera').onclick=camera;
let travelIndex=0;
const tideLoc=loc('tide');
$('travel').onclick=()=>{
 cityLife.cancel('移動のため仕事を中止しました');
 stopLap();
 if(police.busy())return;
 if(room?.rail||cabRun)return;
 party.cancelRace();
 if(mobility!=='car'){returnToCar();return}
 overview=false;$('map').classList.remove('expanded');orbit=pitchOffset=0;zoom=1;
 const [X,Z,angle]=[[64,410,0],[395,-384,PI/2],[160,-321,PI],[224,-321,PI],...cityIC.map(l=>[l.X,l.Z,Math.atan2(l.dx,l.dz)]),[0,594],[21,0],[43,0],[-21,0],...entries,[64,-64],[0,0]][travelIndex++%19];
 if(Z===594)pitchOffset=-.24;
 elevated=false;x=X;z=Z;a=angle??(X&&abs(X)>300?Math.sign(X)*PI/2:Z===0&&X?PI:0);under=false;
 air.lift=air.up=air.tilt=v=vx=vz=wheel=yaw=impact=0;cam=a;boom=8;previousTires=null;particles.length=tracks.length=0;clearInputs();hud()
};
let nitro=1,boosting=false,recharge=0;
function drivePower(){
 return tune.accel*(1+tune.boost*turboPressure)/(1+tune.boost)
}
function tick(dt){
 if(lapRun){
  cityLife.cancel("高速走行のため仕事を中止しました");
  noticeTime-=dt;railwayClock+=dt;
  if(!lapRun.road){police.step(dt);moveTraffic(dt)}
  runLap(dt);return
 }
 if(police.step(dt))return;
 if(railCrash){advanceRailCrash(dt);return}
 if(guidePanel.open)return;
 cityLife.tick(dt);
 if(guidePanel.open)return;
 noticeTime-=dt;
 railwayClock+=dt;
 transitTick(dt);
 if(cabRun)return;
 if(room?.rail)serviceTick(dt);
 if(mobility==='train'){railStep(dt);return}

 if(mobility!=='car'){walkStep(dt);return}
 if(party.gridLocked())return;
 fly(air,dt);
 const gas=(manual||!keys.KeyR)&&((!manual&&keys.KeyW)||keys.ArrowUp),brake=(!manual&&keys.KeyS)||keys.ArrowDown||keys.KeyV,slide=keys.Space;
 const steer=stickX||Number(!!((!manual&&keys.KeyD)||keys.ArrowRight))-Number(!!((!manual&&keys.KeyA)||keys.ArrowLeft));
 if(!done&&(time||gas||brake))time+=dt;
 moveTraffic(dt);
 const s=sin(a),c=cos(a);
 let forward=vx*s+vz*c,side=vx*c-vz*s;
 const dirt=dirtPark(x,z)&&x>384;
 const grip=tune.grip*(1-cityLife.rain*(1-tune.wet))*(dirt?tune.soil:1)*(1+tune.downforce*min(1,v*v/1800));
 turboPressure+=((gas?clamp(abs(forward)/16,.12,1):0)-turboPressure)*(1-Math.exp(-dt/(gas?tune.spool+.05:.14)));
 braking=!!(brake||slide);
 brakeGlow+=((braking?1:0)-brakeGlow)*(1-Math.exp(-dt*32));
 driftGrip=slide?1:max(0,driftGrip-dt*2.35);
 boosting=!!(keys.ShiftLeft||keys.ShiftRight)&&gas&&!brake&&!slide&&forward>=1&&air.lift<.01&&nitro>0&&(!manual||running&&gear>0&&!keys.KeyR);
 if(boosting){nitro=max(0,nitro-dt/tune.duration);recharge=2}
 else if(recharge>0)recharge-=dt;
 else if(!keys.ShiftLeft&&!keys.ShiftRight)nitro=min(1,nitro+dt/12);
 if(air.lift<.01){
 if(manual){
 forward=power(dt,forward,gas);
 const resistance=.19+forward*forward*.00038/(tune.speed*tune.speed)+(brake?13*tune.brake*grip:0)+(slide?2.3:0);
 forward=Math.sign(forward)*max(0,abs(forward)-dt*resistance)
 }else{
 const previousForward=forward;
 forward+=dt*(gas?(forward<0?19:10*fleet[selected][5]*drivePower()*min(1,grip+.15)):brake?(forward>0?-18*tune.brake*grip:keys.KeyR?0:-6):0);
 const limit=42*fleet[selected][5]*tune.speed;
 forward=Math.sign(forward)*clamp(abs(forward)-dt*((slide?3.25:1.05)+forward*forward*.004/(tune.speed*tune.speed)),0,forward<0?11:boosting?limit+17*tune.nitro:max(limit,previousForward-dt*4));
 rpm=850+abs(forward)*118;
 }
 if(boosting)forward=min(forward+dt*11*tune.nitro,manual?82*tune.speed:42*fleet[selected][5]*tune.speed+17*tune.nitro);
 if(!brake||abs(forward)>.2)forward+=dt*4.9*(heightAt(x-s,z-c)-heightAt(x+s,z+c));
 const offroad=!elevated&&abs(z)<256&&boulevards.some(b=>(b||z>0)&&abs(x-b)<56&&abs(x-bend(b,z))>8.5&&abs(z-64*Math.round(z/64))>8);
 if(offroad)forward*=Math.exp(-dt*.84);
 // Turn lateral momentum into forward travel as the rear tyres regain grip.
 if(dirt)forward*=Math.exp(-dt*(selected>=56&&selected<=60?.105:.21/tune.soil));
 const lateral=side;
 side*=Math.exp(-dt*((dirt?7:12)*grip*(1-(.8+.16*tune.lock)*driftGrip)));
 if(driftGrip>0&&forward>2&&!brake&&!offroad){
 const share=(slide?.64:.88)*min(1,driftGrip*3)*min(1,forward/7);
 forward=Math.sqrt(forward*forward+share*(lateral*lateral-side*side))
 }
 vx=forward*s+side*c;vz=forward*c-side*s;
 wheel+=(steer-wheel)*min(1,dt*9*tune.steering);
 const turn=fleet[selected][6]*Math.sqrt(grip)*wheel*clamp(forward/7,-1,1)*(slide?2.25:max(.38,1.68-abs(forward)*.021));
 yaw+=(turn-yaw)*min(1,dt*8*tune.steering);
 }
 const substeps=max(1,Math.ceil((hypot(vx,vz)+abs(yaw)*3)*dt/.36));
 for(let part=0;part<substeps;part++){
 const prevX=x,prevZ=z;
 a+=yaw*dt/substeps;x+=vx*dt/substeps;z+=vz*dt/substeps;
 if(dirtPark(x,z)&&prevX<471&&x>=471&&abs(z+384)<7&&vx>13&&air.lift===0){air.up=min(6,vx*.18);air.tilt=-.15}
 switchLevel(prevX,prevZ);
 if(elevated)under=false;
 else if(abs(z)>=55)under=abs(x-64)<7.8&&abs(z)<60;
 else if(abs(x-64)>10)under=false;
 contacts()
 }
 v=hypot(vx,vz);
 spin=(spin+(vx*s+vz*c)*dt/.38)%(PI*2);
 updateFX(dt,!air.lift&&v>5&&(slide||abs(vx*c-vz*s)>4.2));
 cam+=(a-cam)*min(1,dt*6);impact*=Math.exp(-dt*9);
 if(!done){
 const [u,w,r]=route[stage];
 if(abs(x-u)<(r?2:6)&&abs(z-w)<(r?6:2)){stage++;done=stage===route.length}
 }
}
let overview=false;
$('map').width=$('map').height=800;map.scale(4,4);
$('map').title='マップを開いて目的地を設定';
$('map').onclick=()=>{
 cityGuide.open()
};
function hud(){
 if(room){roomHud();return}
 const [u,w]=route[stage%route.length],outside=elevated||abs(x)>325||abs(z)>260;
 const scale=.55;
 const px=n=>100+(n-x)*scale,pz=n=>100-(n-z)*scale;
 map.fillStyle='#144358';map.fillRect(0,0,200,200);
 map.fillStyle='#172936';map.fillRect(px(-332),pz(652),664*scale,1304*scale);
 map.fillStyle='#314c46';map.fillRect(px(-1590),pz(580),1160*scale,1050*scale);
 cityGuide.harbor(map,px,pz);
 map.lineWidth=2;map.strokeStyle='#91acb6';
 for(let i=-10;i<=10;i++){
 map.beginPath();map.moveTo(px(-330),pz(i*64));map.lineTo(px(330),pz(i*64));map.stroke();
 if(abs(i)>5)continue;map.beginPath();for(let j=-640;j<=640;j+=8)map.lineTo(px(boulevards.includes(i*64)?bend(i*64,j):i*64),pz(j));map.stroke()
 }
 for(const road of routes){
 map.strokeStyle=road===circuitLink||road===circuit?'#ff9776':road.mountain?'#a2df76':'#59e7e2';map.lineWidth=4;map.beginPath();
 for(const P of road.points)map.lineTo(px(P.x),pz(P.z));map.stroke()
 }
 if(!outside||overview){map.fillStyle='#ffdcb1';map.font='bold 10px '+cityFont;map.fillText('コース→',px(320)-28,pz(-64)-5)}
 for(const [X,Z] of [...entries,...cityIC.map(l=>[l.X,l.Z])]){map.fillStyle='#ffe38b';map.fillRect(px(X)-3,pz(Z)-3,6,6)}
 map.font='800 12px '+cityFont;
 for(const S of stations){
 map.fillStyle='#044d63';map.fillRect(px(S.x)-6,pz(S.z)-6,13,13);
 map.fillStyle='#7cffdf';map.fillText('M',px(S.x)-5,pz(S.z)+5)
 }
 transitMap(px,pz);drawLandmarks(px,pz);drawVenueMap(px,pz);drawLoopMap(px,pz);
 if(parked){map.fillStyle='#fac663';map.fillRect(px(parked.x)-4,pz(parked.z)-4,8,8)}
 if(!done&&!party.racing()){map.fillStyle='#ffe144';map.beginPath();map.arc(px(u),pz(w),6,0,7);map.fill()}
 cityGuide.mini(px,pz);cityLife.marker(px,pz);party.markers(px,pz);police.marker(px,pz);map.save();map.translate(px(x),pz(z));map.rotate(a);map.beginPath();map.moveTo(0,-10);map.lineTo(7,7);map.lineTo(0,4);map.lineTo(-7,7);map.closePath();map.fillStyle='#ff502e';map.strokeStyle='white';map.lineWidth=2;map.stroke();map.fill();map.restore();
 $('gear').textContent=manual?(gear===-1?'R':gear||'N'):(vx*sin(a)+vz*cos(a)<-.3?'R':'D');
 $('rpm').textContent=Math.round(rpm/10)*10+' rpm';
 $('tach').style.width=min(100,rpm/75)+'%';
 $('tach').style.background=rpm>6300?'#ff5243':'#58e7cc';
 $('info').textContent=manual?(!running?'エンスト ｜ R 再始動':noticeTime>0?notice:keys.KeyR?'クラッチ切断':keys.KeyF?'半クラッチ':gear?'直結':'ニュートラル'):'';
 $('shift').hidden=!manual;
 $('speed').textContent=Math.round(abs(v)*3.6);
 $('nitro').textContent=(boosting?'BOOST':'N₂O')+'　'+Math.ceil(nitro*100)+'%';
 $('nitro').style.setProperty('--charge',nitro*100+'%');$('nitro').classList.toggle('active',boosting);
 $('action').textContent=cityLife.testing?'改造に戻る X':'降車 X';

 if(mobility==='walk'){streetPrompt();return}
 $('action').classList.remove('ready');
 $('hint').textContent=manual?'↑ 加速　V 制動　R クラッチ　F 半クラッチ':'停車して X で降車　交通案内で駅・免許センターへ';
 const n=outside?nearest(x,z):null;
 const localExit=elevated&&cityIC.find(l=>{
  const end=l.points.at(-1),dx=end.x-x,dz=end.z-z;
  return hypot(dx,dz)<75&&dx*sin(a)+dz*cos(a)>-3
 });
 $('travel').textContent='移動 › '+['宵凪スクランブル','潮風オフロードパーク','潮風警察署','潮風刑務所',...cityIC.map(l=>l.name),'中央ターミナル',...venueNames.slice(0,3),'蒼灯IC','翠折峠','星汀IC','凪架IC','風枝口','サーキット連絡橋','地下道','市街地'][travelIndex%19];
 $('goal').textContent=lapRun?(lapRun.road?lapRun.road.name+(lapRun.dir<0?' 逆走':' 順走')+(lapRun.road===pass?'':' '+lapRun.lap+'周目'):'自由走行')+' ｜ ブレーキで終了':noticeTime>0&&!manual?notice:dirtPark(x,z)?'潮風オフロードパーク　外周コース・中央ジャンプ台':localExit&&n?.road===express?localExit.name+'　'+(localExit.dz*cos(a)+localExit.dx*sin(a)>.7?'直進':localExit.dz*sin(a)-localExit.dx*cos(a)>0?'右折で出口':'左折で出口'):!elevated&&hypot(x-64,z-448)<60?'宵凪スクランブル　'+(railwayClock%32<16?'歩行者横断中':'車両通行可'):under?'中央地下道':x>210&&x<332&&abs(z+64)<10?'直進 → 潮風ベイサーキット':n?.road===circuitLink&&x>845&&sin(a)>.2?'この先 左折　サーキット本線':n?.road===circuit&&x<965&&abs(z+64)<48?'西側の連絡橋から市街地へ':n?n.road.name+'　'+(n.km/1000).toFixed(2)+' / '+(n.road.length/1000).toFixed(2)+' km　標高 '+Math.round(heightAt(x,z))+' m':done?'完走 '+time.toFixed(2)+' 秒 ｜ H で再挑戦':'旗 '+(stage+1)+' / 7　'+Math.round(hypot(u-x,w-z))+' m　'+time.toFixed(1)+' s'
}
// One reusable atlas for lettering and lamp lenses. The two brake states
// share identical geometry and UV coordinates.
const trimSheet=document.createElement('canvas'),trimTex=g.createTexture();
trimSheet.width=trimSheet.height=1024;
const partDefaults={region:'横浜',classNo:'301',kana:'さ',ink:'#123e32'};
function partGroup(fields){
 const group=$('parts');
 for(const [id,name,value,lo,hi,unit=''] of fields){
  const label=document.createElement('label'),input=document.createElement('input');label.htmlFor=id;
  label.textContent=name;input.id=id;partDefaults[id]=String(value);
  if(lo===undefined)input.type='color';
  else{
   input.type='range';input.min=lo;input.max=hi;
   label.className='slider';
   const text=document.createElement('span'),out=document.createElement('output');
   text.textContent=name;label.replaceChildren(text,out);
   for(const delta of [-1,1]){
    const btn=document.createElement('button');btn.type='button';btn.textContent=delta<0?'−':'+';
    btn.setAttribute('aria-label',name+(delta<0?'を減らす':'を増やす'));
    btn.onclick=e=>{e.preventDefault();input.value=+input.value+delta;input.dispatchEvent(new Event('input'))};
    if(delta>0)label.append(input);label.append(btn)
   }
   input.refresh=()=>out.textContent=input.value+unit;
   input.addEventListener('input',input.refresh)
  }
  if(lo===undefined)label.append(input);group.append(label)
 }
}
for(const key of ['F','R'])partGroup([
 ['camber'+key,'キャンバー（負で上が内側）',0,-14,8,'°'],['toe'+key,'トー（正で内向き）',0,-10,10,'°'],
 ['track'+key,'左右への張り出し',0,-6,14,' cm'],['tire'+key,'タイヤ幅',23,16,34,' cm'],
 ['rimSize'+key,'リム径',50,38,62,' cm'],['spokes'+key,'スポーク数',6,3,20,' 本'],
 ['alloy'+key,'リム・スポーク','#c2cbd1'],['brake'+key,'キャリパー','#bd2920']
]);
partGroup([
 ['steering','展示時の前輪角',0,-36,36,'°'],['ride','車高補正',0,-7,12,' cm'],
 ['splitter','フロントリップ',0,0,25,' cm'],['skirts','サイドスカート幅',0,0,18,' cm'],
 ['wing','リアウイング高さ',0,0,60,' cm'],['span','ウイング幅',180,120,230,' cm'],
 ['blade','ウイング奥行き',24,10,45,' cm'],['aero','エアロ色','#232830'],['wingAngle','ウイング迎角',0,-12,30,'°'],
 ['diffuser','リアディフューザーのフィン数',7,0,15,' 枚'],['finHeight','フィンの高さ',13,4,18,' cm'],
 ['glassTint','ウィンドウ色','#233342'],['mirror','ミラー色','#b4bdc3'],['exhaust','マフラー開口幅',29,10,36,' cm'],['tip','マフラー色','#e6e8e9']
]);
const upgrades={
 engine:['エンジン',['純正','吸排気・ECU','ハイカム','強化内部パーツ'],[0,1500,4800,9500]],
 turbo:['過給機',['なし','低回転ターボ','ツインスクロール','大容量ターボ'],[0,1800,5300,10500]],
 diet:['軽量化',['純正','軽量バッテリー','内装軽量化','カーボン外装'],[0,800,2600,6500]],
 brakes:['ブレーキ',['純正','強化パッド','大径ローター','カーボンブレーキ'],[0,700,2200,4900]],
 compound:['タイヤ',['標準','スポーツ','セミスリック','レイン','ダート'],[0,800,1900,1200,1200]],
 boostKit:['ニトロ',['標準','高流量','大容量'],[0,1600,4200]]
};
const stockParts={stockWing:'純正ウイング',stockFront:'純正リップ',stockSide:'純正サイドスカート',stockRear:'純正リア下部',stockRoof:'ルーフレール',stockVent:'リアルーバー'};
function hasStock(i,id){
 const type=additions[i-10]?.[1]??i,r=i>=raceStart;
 if(isBike(i))return false;
 return ({stockWing:r||[1,2,7].includes(type)||[13,20,47].includes(i),stockFront:r,stockSide:true,stockRear:true,stockRoof:!r&&[4,7].includes(type),stockVent:!r&&type===8})[id]
}
for(const [id,[title,options,prices]] of Object.entries({...upgrades,...Object.fromEntries(Object.entries(stockParts).map(([k,v])=>[k,[v,['取り外す','装着']]]))})){
 const label=document.createElement('label'),select=document.createElement('select');
 label.textContent=title;label.className='wide';select.id=id;
 options.forEach((name,i)=>select.add(new Option(name+(prices?.[i]?'　¥'+prices[i].toLocaleString():''),String(i))));
 partDefaults[id]=prices?'0':'1';label.append(select);$('parts').append(label)
}
partGroup([['finalDrive','ギア比（高速寄り ← → 加速寄り）',0,-15,15,'%'],['steerRate','ステアリング応答',0,-20,30,'%'],['lsd','LSD ロック率',25,0,100,'%'],['canards','カナード枚数／片側',0,0,3],['roofScoop','ルーフ吸気口',0,0,1]]);
const customization=[...Object.keys(partDefaults),'paint','pattern','accent','lens','headlight','taillight','registration','plateColor'];
let styling=false,previewBrake=false,brakeGlow=0,driftGrip=0;
const hex=n=>'#'+n.toString(16).padStart(6,'0');
function defaults(i){return {...partDefaults,paint:hex(fleet[i][2]),pattern:'0',accent:'#fff2d1',lens:['bar','ring','fin','bar','fin','bar','ring','fin','bar','fin'][i%10],headlight:'#e4f7ff',taillight:'#ff2435',registration:'81-23',plateColor:'#f8f6ea'}}
const designs=fleet.map((_,i)=>{
 try{
 const saved=JSON.parse(localStorage.getItem('bayline.design.1.'+i)||'{}'),d=defaults(i);
 for(const key of customization)if(typeof saved[key]==='string'){
  const input=$(key);
  if(input.tagName==='SELECT'&&![...input.options].some(o=>o.value===saved[key]))continue;
  if(input.type==='range'&&(!Number.isFinite(+saved[key])||+saved[key]<+input.min||+saved[key]>+input.max))continue;
  if(input.type==='color'&&!/^#[0-9a-f]{6}$/i.test(saved[key]))continue;
  d[key]=saved[key]
 }
 if(!saved.ink&&parseInt(d.plateColor.slice(1,3),16)<100)d.ink='#f3f4ea';
 return d
 }catch{return defaults(i)}
});
const lightLoc=loc('lightLevel'),patternLoc=loc('patternId'),baseLoc=loc('paintRGB'),stripeLoc=loc('stripeRGB'),offsetLoc=loc('studioOffset');
function rgb(location,value){
 const n=parseInt(value.slice(1),16);g.uniform3f(location,(n>>16)/255,((n>>8)&255)/255,(n&255)/255)
}
function applyDesign(){
 const d=designs[selected],q=trimSheet.getContext('2d');
 q.fillStyle='#10151d';q.fillRect(0,0,1024,1024);
 // Bespoke condensed plate numerals. Each stroke uses a 60 × 100 grid.
 const digits=[
 'M30 4 Q6 4 6 29 V71 Q6 96 30 96 T54 71 V29 Q54 4 30 4 Z',
 'M12 23 L34 5 V95',
 'M6 25 Q8 4 30 4 Q54 4 54 25 Q54 39 39 55 L6 94 H55',
 'M7 15 Q15 4 30 4 Q52 4 52 26 Q52 48 29 48 H22 M29 48 Q54 48 54 72 Q54 96 30 96 Q12 96 5 81',
 'M44 95 V6 H39 L5 66 H56',
 'M52 6 H10 L7 48 Q17 40 31 40 Q54 40 54 67 Q54 96 30 96 Q12 96 6 82',
 'M49 13 Q43 4 31 4 Q6 4 6 43 V69 Q6 96 30 96 Q54 96 54 69 Q54 44 31 44 Q14 44 6 60',
 'M5 6 H54 L20 95',
 'M30 48 C-1 48 0 4 30 4 C60 4 61 48 30 48 C-3 48 -3 96 30 96 C63 96 63 48 30 48 Z',
 'M10 86 Q17 96 30 96 Q54 96 54 57 V31 Q54 4 30 4 Q6 4 6 31 Q6 56 29 56 Q46 56 54 40'
 ];

 const color=d.ink;
 q.save();q.fillStyle=d.plateColor;q.fillRect(0,0,1024,272);
 q.strokeStyle=color;q.lineWidth=6;q.strokeRect(14,7,996,258);
 q.fillStyle=color;q.textAlign='center';q.textBaseline='middle';
 q.font='800 61px '+cityFont;
 q.fillText([...d.region].join(' ')+'  '+[...d.classNo].join(' '),512,48,680);
 for(const x of [111,913]){
 q.beginPath();q.ellipse(x,44,15,11,0,0,2*PI);q.fill()
 }
 const value=d.registration.normalize('NFKC');
 if(/^[0-9]{2}-?[0-9]{2}$/.test(value)){
 q.font='800 78px '+cityFont;q.fillText(d.kana,115,175,137);
 q.fillRect(512,164,79,12);
 q.lineWidth=10;q.lineJoin='round';q.lineCap='square';
 [...value.replace('-','')].forEach((n,i)=>{
 q.save();q.translate([198,362,622,786][i],94);q.scale(2.19,1.46);
 q.stroke(new Path2D(digits[+n]));q.restore()
 })
 }else{
 let size=145;
 do{q.font='800 '+size+'px '+cityFont;size--}while(q.measureText(value).width>505&&size>24);
 q.save();q.fillText(d.kana,115,175,137);q.translate(595,176);q.scale(1.5,1);q.fillText(value,0,0,508);q.restore()
 }
 q.restore();
 function lens(y,color,front,lit){
 const W=front?1024:282,H=148;
 q.save();q.translate(0,y);q.beginPath();q.rect(0,0,1024,H);q.clip();
 q.fillStyle=front?'#1c2530':'#260f19';q.fillRect(0,0,1024,H);
 q.shadowColor=color;q.shadowBlur=lit?22:7;q.fillStyle=q.strokeStyle=color;
 q.globalAlpha=lit?1:.58;
 for(const x of front?[0]:[0,1024-W]){
 if(d.lens==='ring'){
 for(const f of [.26,.74]){q.lineWidth=lit?22:12;q.beginPath();q.ellipse(x+W*f,74,W*.173,48,0,0,PI*2);q.stroke()}
 }else if(d.lens==='fin'){
 for(let j=0;j<4;j++){const X=x+W*(.08+j*.231);q.beginPath();q.moveTo(X,122);q.lineTo(X+W*.068,24);q.lineTo(X+W*.195,24);q.lineTo(X+W*.126,122);q.fill()}
 }else{
 q.fillRect(x+W*.04,32,W*.92,lit?34:21);q.fillRect(x+W*.04,89,W*.92,lit?28:12)
 }
 }
 if(!front&&d.lens==='bar')q.fillRect(W-14,36,1024-2*W+28,lit?24:13);
 if(lit&&!front){q.shadowBlur=0;q.fillStyle='#fff4df';for(const x of [18,1024-W+18])q.fillRect(x,121,W-36,9)}
 q.restore()
 }
 lens(448,d.headlight,true,true);lens(622,d.taillight,false,false);lens(798,d.taillight,false,true);
 g.activeTexture(g.TEXTURE0+3);g.bindTexture(g.TEXTURE_2D,trimTex);
 g.texImage2D(g.TEXTURE_2D,0,g.RGBA,g.RGBA,g.UNSIGNED_BYTE,trimSheet);g.generateMipmap(g.TEXTURE_2D);
 g.texParameteri(g.TEXTURE_2D,g.TEXTURE_MIN_FILTER,g.LINEAR_MIPMAP_LINEAR);
 g.uniform1i(loc('trimAtlas'),3);g.uniform1f(patternLoc,Number(d.pattern));
 rgb(baseLoc,d.paint);rgb(stripeLoc,d.accent);
 cards[selected].style.setProperty('--paint',d.paint)
}
function panel(x,y,z,w,h,left,top,width,height,brake=false){
 for(const i of [0,1,3,0,3,2]){
 const u=i&1,v=i>>1;
 vertex(x+(u-.5)*w*(z>0?-1:1),y+v*h,z,white,1,(brake?14:10)+(left+u*width)/1024,(top+(1-v)*height)/1024)
 }
}
const partTabs=[
 ['外装','paint accent pattern glassTint mirror'],
 ['ライト','lens headlight taillight'],
 ['ナンバー','region classNo kana registration ink plateColor'],
 ['前輪','steering camberF toeF trackF tireF rimSizeF spokesF alloyF brakeF'],
 ['後輪','camberR toeR trackR tireR rimSizeR spokesR alloyR brakeR'],
 ['エアロ','ride splitter skirts aero wing span blade wingAngle diffuser finHeight exhaust tip canards roofScoop'],
 ['純正部品',Object.keys(stockParts).join(' ')],
 ['動力','engine turbo diet finalDrive boostKit'],
 ['走行','brakes compound steerRate lsd']
].map(([name,list])=>[name,list.split(' ')]);
let currentTab=0,focusAngle=.24,focusZ=0,focusY=.8,focusScale=1,focusX=0;
let viewZ=0,viewY=.8,viewScale=1,viewX=0;
function focusPart(id){
 const length=fleet[selected][3];
 let [angle,Z,Y,scale,X]=[.65,0,.8,1,0];
 if(/[FR]$/.test(id)||id==='steering'){
  const front=id!=='steering'?id.endsWith('F'):true;
  [angle,Z,Y,scale,X]=[front?1.83:1.31,(front?1.41:-1.41)*length,.42,.42,.88]
 }else if(partTabs[2][1].includes(id))[angle,Z,Y,scale]=[0,-2.28*length,.49,.33];
 else if(['lens','headlight','splitter','stockFront','canards'].includes(id))[angle,Z,Y,scale]=[PI+.14,2.2*length,.48,.65];
 else if(['wing','stockWing','stockVent','blade','span','wingAngle'].includes(id))[angle,Z,Y,scale]=[.65,-1.93*length,1.04+designs[selected].wing/100,.65];
 else if(['diffuser','stockRear','finHeight','tip','exhaust','taillight'].includes(id))[angle,Z,Y,scale]=[.14,-2.23*length,.48,.63];
 else if(['ride','skirts','stockSide'].includes(id))angle=PI/2;
 else if(id==='mirror')[angle,Z,Y,scale,X]=[1.18,.68*length,1,.48,1];
 else if(id==='glassTint')[angle,Z,Y,scale]=[2.48,.38,1.17,.8];
 [focusAngle,focusZ,focusY,focusScale,focusX]=[angle,Z,Y,scale,X]
}
function wholeCar(angle){focusPart('paint');focusAngle=angle}
function selectParts(i){
 currentTab=i;
 const ids=partTabs[i][1];
 for(const id of customization)$(id).closest('label').hidden=!ids.includes(id)||(!+designs[selected].stockRear&&["diffuser","finHeight"].includes(id))||(id in stockParts&&!hasStock(selected,id));
 $('workshopInfo').hidden=i<6;
 if(i>=6)cityLife.parts(i);

 [...$('partTabs').children].forEach((b,j)=>b.setAttribute('aria-pressed',i===j));
 $('editFields').scrollTop=0;focusPart(ids.find(id=>!$(id).closest('label').hidden)||'paint')
}
for(const [i,[name,ids]] of partTabs.entries()){
 const button=document.createElement('button');button.textContent=name;button.onclick=()=>selectParts(i);$('partTabs').append(button);
 for(const id of ids){
  const field=$(id);
  $('editFields').append(field.closest('label'));
  field.onfocus=field.onpointerdown=()=>focusPart(id)
 }
}
$('parts').remove();
$('resetTab').onclick=()=>{
 const stock=defaults(selected);
 for(const id of partTabs[currentTab][1]){$(id).value=stock[id];$(id).refresh?.()}
 saveSettings();selectParts(currentTab)
};
function tuning(d){
 const rolling=(abs(+d.toeF)+abs(+d.toeR))*.0008+(abs(+d.camberF)+abs(+d.camberR))*.00035;
 const wing=+d.wing?(.004+abs(+d.wingAngle)*.0004)*d.span/180:0;
 const drag=wing+d.splitter*.0002+d.ride*.0008+d.canards*.002+d.roofScoop*.003;
 const mass=(+d.rimSizeF + +d.rimSizeR-100)*.00052;
 const gearing=1+d.finalDrive/100,light=1+.048*d.diet;
 const force=(1+.122*d.engine)*light,boost=[0,.135,.265,.43][d.turbo];
 const accel=(1+(d.tireR-23)*.0015-mass-rolling)*force*(1+boost)*gearing;
 const speed=(1-drag-rolling-(+d.tireR + +d.tireF-46)*.00048)*(1+.075*d.engine+.082*d.turbo+.012*d.diet)/gearing;
 const rubber=+d.compound;
 return {accel,speed,gearing,boost,spool:[0,.18,.4,.78][d.turbo],brake:(1+.116*d.brakes)*Math.sqrt(light),
 grip:[1,1.12,1.24,.96,.88][rubber],wet:[.76,.72,.51,.98,.8][rubber],soil:rubber===4?1.43:rubber===2?.7:1,
 steering:1+d.steerRate*.01,lock:(d.lsd-25)/100,downforce:wing*6+.012*d.canards+.001*d.splitter+(hasStock(selected,'stockWing')&&+d.stockWing?.045:0),
 nitro:[1,1.35,1.55][d.boostKit],duration:[4,4,6][d.boostKit]}
}
let turboPressure=0;
let tune={accel:1,speed:1};
function updateTune(){
 tune=tuning(designs[selected]);
 const pct=n=>(n>=1?'+':'')+((n-1)*100).toFixed(1)+'%';
 $('tuneStats').textContent='加速 '+pct(tune.accel)+'\n最高速 '+pct(tune.speed)
}
function syncSettings(){
 for(const id of customization){$(id).value=designs[selected][id];$(id).refresh?.()}
 $('editing').textContent='No. '+fleet[selected][0];updateTune();$('state').textContent='変更はこのブラウザに保存';applyDesign()
}
function setStudio(value){
 styling=value;previewBrake=false;$('testBrake').setAttribute('aria-pressed','false');
 document.body.classList.toggle('styling',value);garageAngle=.24;
 if(value){
  [...$('partTabs').children].forEach((b,j)=>b.hidden=isBike(selected)&&[2,3,4,5,6].includes(j));
  syncSettings();selectParts(0)
 }
}
function saveSettings(rebuild=true){
 const d=designs[selected];
 for(const id of customization)d[id]=$(id).value;
 updateTune();if(rebuild){
  const next=fastback(selected);
  g.deleteBuffer(player.buf);player=cache[selected]=next
 }
 try{localStorage.setItem('bayline.design.1.'+selected,JSON.stringify(d));$('state').textContent='保存しました'}catch{$('state').textContent='今回はこの画面でのみ保持'}
 applyDesign()
}
for(const id of customization){
 $(id).oninput=()=>{
 if(id in upgrades&&!cityLife.purchase(id)){
  $(id).value=designs[selected][id];return
 }
 if(id==='plateColor'){
 const n=parseInt($(id).value.slice(1),16);
 $('ink').value=(n>>16)*.3+((n>>8)&255)*.59+(n&255)*.11<125?'#f3f4ea':'#123e32'
 }
 const alignment=/^(camber[FR]|toe[FR]|steering)$/.test(id);
 saveSettings(!alignment&&!(id in upgrades)&&!['finalDrive','steerRate','lsd'].includes(id)&&id in partDefaults&&!['region','classNo','kana','ink'].includes(id));
 if(currentTab>=6)cityLife.parts(currentTab);
 if(alignment&&!player.bare)alignWheels(player,designs[selected]);
 focusPart(id)
 }
}
$('customize').onclick=()=>setStudio(true);
$('finish').onclick=()=>setStudio(false);
$('frontView').onclick=()=>wholeCar(PI);
$('backView').onclick=()=>wholeCar(0);
$('sideView').onclick=()=>wholeCar(PI/2);
$('testBrake').onclick=()=>{focusPart('taillight');previewBrake=!previewBrake;$('testBrake').setAttribute('aria-pressed',String(previewBrake))};
$('factory').onclick=()=>{designs[selected]=defaults(selected);syncSettings();saveSettings();selectParts(currentTab)};

const cards=[];
function choose(i){
 selected=(i+garageCount())%garageCount();
 const [name,kind,color,len,height,power,turn]=fleet[selected];
 if(!cache[selected]){
 if(cache.filter(Boolean).length>=5){
 const old=cache.findIndex((m,i)=>m&&i!==selected);
 g.deleteBuffer(cache[old].buf);cache[old]=null
 }
 cache[selected]=fastback(selected)
 }
 player=cache[selected];turboPressure=0;updateTune();applyDesign();
 $('model').textContent=name;$('kind').textContent=kind;
 $('number').textContent=String(selected+1).padStart(2,'0')+' / '+garageCount();
 $('power').style.width=min(100,power*64*tune.accel)+'%';$('turn').style.width=turn*80+'%';
 cards.forEach((button,n)=>{
 button.hidden=Math.floor(n/10)!==Math.floor(selected/10);
 button.setAttribute('aria-pressed',String(n===selected))
 });
 garageAngle=.83
}
function addCards(){
 fleet.slice(cards.length,garageCount()).forEach(([name,kind,color])=>{
 const i=cards.length;
 const card=document.createElement('button');
 card.style.setProperty('--paint','#'+color.toString(16).padStart(6,'0'));
 card.textContent=name;card.title=kind;card.onclick=()=>choose(i);cards.push(card);$('lineup').appendChild(card)
 });
}
addCards();
function enterGarage(){
 cityLife.cancel("車両変更のため仕事を中止しました");
 stopLap();
 if(police.busy())return;
 $('garage').append($('party'));
 party.cancelRace();
 garage=true;police.status();clearInputs();paused=false;$('pause').hidden=true;last=0;
 document.body.classList.add('choosing');audioUpdate();choose(selected)
}
function depart(){
 $('deviceSwitch').before($('party'));
 setMobility("car");
 air.lift=air.up=air.tilt=0;
document.body.classList.toggle('driver',driver);
 setStudio(false);g.uniform2f(offsetLoc,0,0);brakeGlow=driftGrip=0;garage=false;last=0;clearInputs();document.body.classList.remove('choosing');
 v=vx=vz=wheel=yaw=0;gear=0;rpm=850;running=true;clutch=0;previousTires=null;
 $('hint').textContent=manual?'↑ 加速  ← → 操舵  V 制動 ｜ R クラッチ  F 半クラ ｜ N 中立  B 後退':'矢印 / WASD 運転　X 降車　M印 地下鉄　H 復帰';
 hud()
}
$('go').onclick=depart;$('change').onclick=enterGarage;
$('previous').onclick=()=>choose(selected-1);$('next').onclick=()=>choose(selected+1);
let cameraFinger=null,dragging=false,dragX=0,dragY=0,orbit=0,pitchOffset=0,zoom=1;
canvas.onpointerdown=e=>{if(!dragging&&(!paused||garage)){cameraFinger=e.pointerId;dragY=e.clientY;dragging=true;dragX=e.clientX;canvas.setPointerCapture(e.pointerId)}};
canvas.onpointermove=e=>{if(dragging&&cameraFinger===e.pointerId){if(garage){garageAngle+=(e.clientX-dragX)*.012;focusAngle=garageAngle;}else{
 if(mobility==='car'||passenger?.view||cabRun)orbit+=(e.clientX-dragX)*.008;
 else a+=(e.clientX-dragX)*.008;
 pitchOffset=clamp(pitchOffset+(e.clientY-dragY)*.005,-.38,.68);dragY=e.clientY
 }dragX=e.clientX}};
canvas.onwheel=e=>{if(!garage&&!driver)zoom=clamp(zoom+e.deltaY*.002,.48,1.8)};
canvas.ondblclick=()=>{orbit=pitchOffset=0;zoom=1};
canvas.onlostpointercapture=canvas.onpointercancel=canvas.onpointerup=e=>{
 if(cameraFinger===e.pointerId){dragging=false;cameraFinger=null}
};
$('prevPage').onclick=()=>choose(selected<10?garageCount()-1:selected-10);
$('nextPage').onclick=()=>choose(selected>=garageCount()-1?0:min(garageCount()-1,selected+10));
choose(0);
$('loading').style.display='none';
let openingAngle=-.75;
const stillOpening=matchMedia('(prefers-reduced-motion: reduce)');
function cityOpening(dt,now){
 if(!stillOpening.matches)openingAngle+=dt*.048;
 const s=sin(openingAngle),c=cos(openingAngle),aspect=canvas.width/canvas.height;
 const radius=540/max(.62,min(1,aspect)),height=radius*.65,tilt=.45;
 g.clear(g.COLOR_BUFFER_BIT|g.DEPTH_BUFFER_BIT);
 g.uniform2f(roll,1,0);
 g.uniform2f(pitch,cos(tilt),sin(tilt));
 g.uniform4f(eye,-radius*s,height,-radius*c,1750);
 g.uniform3f(view,s,c,aspect);
 g.uniform4f(skyView,s,c,aspect,canvas.height);
 g.uniform2f(skyPitch,cos(tilt),sin(tilt));
 g.uniform1f(tideLoc,now*.001%500);
 g.disable(g.DEPTH_TEST);draw(skyMesh);g.enable(g.DEPTH_TEST);
 draw(ground);draw(coast);
 for(const b of blocks)if(b.always||b.x*b.x+b.z*b.z<950*950)draw(b.m)
}
function showroom(dt){
 if(!dragging&&!styling)garageAngle+=dt*.19;
 const narrow=innerWidth<=740&&innerHeight>=innerWidth;
 const f=1-Math.exp(-dt*10);
 if(styling){
  garageAngle+=Math.atan2(sin(focusAngle-garageAngle),cos(focusAngle-garageAngle))*f;
  viewY+=(focusY-viewY)*f;viewZ+=(focusZ-viewZ)*f;viewX+=(focusX-viewX)*f;viewScale+=(focusScale-viewScale)*f
 }else{viewY=.8;viewZ=viewX=0;viewScale=1}
 g.uniform2f(offsetLoc,styling&&!narrow?min(.45,$("studio").offsetWidth/innerWidth+.035):0,styling&&narrow?.50:0);
 g.uniform1f(lightLoc,previewBrake?1:0);
 const aspect=canvas.width/canvas.height,dist=styling?viewScale*(narrow?max(6,4.6/aspect):max(4.55,7.4/aspect)):max(4.75,4.75/aspect),tilt=styling?.145:.23;
 g.clear(g.COLOR_BUFFER_BIT|g.DEPTH_BUFFER_BIT);
 g.uniform2f(pitch,cos(tilt),sin(tilt));const S=sin(garageAngle),C=cos(garageAngle);
 g.uniform4f(eye,viewX*C+viewZ*S,styling?viewY+dist*Math.tan(tilt):.77+dist*(Math.tan(tilt)-.085),viewZ*C-viewX*S-dist,200);
 g.uniform3f(view,0,1,aspect);g.uniform4f(skyView,0,1,aspect,canvas.height);g.uniform2f(skyPitch,1,0);
 g.uniform2f(roll,1,0);draw(player,0,0,garageAngle)
}

let hudTime=-100,roadPitch=0;
function frame(now){
 if(heldButtons.size)checkPadLayout();
 requestAnimationFrame(frame);if(paused||mode!==2&&last&&now-last<1000/[30,24][mode]-.8)return;
 if(mode===2&&!garage&&last){
 slowFrames=now-last>25?slowFrames+1:max(0,slowFrames-1);
 if(slowFrames>35&&scale>.85){scale=max(.85,scale*.93);slowFrames=0;resize()}
 }
 let dt=last?min(.1,(now-last)/1000):0;last=now;const dtFrame=dt;
 g.uniform1f(beaconLoc,now*.001);
 party.clearLabels();cityLife.frame(now);
 if(garage){g.uniform1f(aerialLoc,$('intro').hidden?0:1);g.uniform1f(nightLoc,$('intro').hidden?0:1);if($('intro').hidden)showroom(dt);else cityOpening(dt,now);return}
 party.frame(dtFrame);
 do{tick(min(dt,.009));dt-=.009}while(dt>0);
 ferrisAngle=(ferrisAngle+dtFrame*.14)%(PI*2);g.uniform1f(ferrisLoc,ferrisAngle);
 const outdoor=!room&&(!!cabRun||mobility==='car'||mobility==='walk')||passenger?.view;
 g.uniform1f(nightLoc,night?(outdoor?1:.16):0);
 if(night){
  if(mobility==='car')g.uniform4f(headlampLoc,x,z,sin(a),cos(a));
  else g.uniform4f(headlampLoc,0,0,0,0)
 }
 if((cabRun||room||mobility==='platform'||mobility==='train')&&now-hudTime>100){
  cityGuide.update();hudTime=now
 }
 if(cabRun){renderRun();return}
 if(room){roomFrame(dtFrame);return}
 if(mobility==='platform'||mobility==='train'){metroFrame();return}
 const walking=mobility==='walk',inside=driver,heading=(inside?a:cam)+(walking?0:orbit),s=sin(heading),c=cos(heading),far=[240,150,475][mode];
 let back=(walking?4.25+.42*runBlend:8)*zoom;
 for(const w of walls){
 if(max(w[2],w[3])<=1||abs(x-w[0])>w[2]+16||abs(z-w[1])>w[3]+16)continue;
 const ax=(x-w[0]-w[2]-.32)/(s||1e-8),bx=(x-w[0]+w[2]+.32)/(s||1e-8);
 const az=(z-w[1]-w[3]-.32)/(c||1e-8),bz=(z-w[1]+w[3]+.32)/(c||1e-8);
 const entry=max(min(ax,bx),min(az,bz));
 if(entry>=0&&entry<=min(max(ax,bx),max(az,bz)))back=min(back,max(1,entry))
 }
 boom=min(back,boom+dtFrame*5);
 const X=inside?x+(walking?0:.36)*c:x-s*boom;
 const Z=inside?z-(walking?0:.36)*s:z-c*boom;
 if(inside)$('rim').style.transform='translateX(-50%) rotate('+wheel*95+'deg)';
 g.clear(g.COLOR_BUFFER_BIT|g.DEPTH_BUFFER_BIT);
 const slopeAngle=Math.atan((heightAt(x-5*s,z-5*c)-heightAt(x+5*s,z+5*c))/10);
 roadPitch+=(slopeAngle-roadPitch)*(1-Math.exp(-dtFrame*8));
 const tilt=pitchOffset+(inside?.055:walking?.16-.014*runBlend:Math.atan2(2.55,boom)-.18)+roadPitch;g.uniform2f(pitch,cos(tilt),sin(tilt));
 const cameraY=(walking?(inside?1.65:2.05+.012*runBlend*cos(steps*2)):inside?1.21*fleet[selected][4]:3.18)+(inside?0:max(-.85,boom*sin(pitchOffset)))+air.lift*(inside?1:.48)+impact+heightAt(x,z)-roadPitch*(inside?0:-boom);g.uniform4f(eye,X,cameraY,Z,far);
 g.uniform3f(view,s,c,canvas.width/canvas.height);
 g.uniform4f(skyView,s,c,canvas.width/canvas.height,canvas.height);
 g.uniform2f(skyPitch,cos(tilt),sin(tilt));
 g.uniform1f(tideLoc,now*.001%500);g.disable(g.DEPTH_TEST);draw(skyMesh);g.enable(g.DEPTH_TEST);draw(ground);draw(coast);
 for(const b of blocks){
 const dx=b.x-X,dz=b.z-Z;
 if(b.always||dx*s+dz*c>-48&&abs(dx*c-dz*s)<52+max(0,dx*s+dz*c+52)*canvas.width/canvas.height*.72&&dx*dx+dz*dz<(far+48)**2)draw(b.m)
 }
 drawDetails(X,Z,s,c);drawLoopTrains(dtFrame,far);
 if(!done&&!party.racing()){const [u,w,r]=route[stage];draw(gate,u,w,r*PI/2)}
 cityLife.drawObjective();drawStreetTraffic(X,Z,far);police.render();drawTram();
 if(hypot(X-64,Z-448)<far)draw(scrambleSignals[Number(railwayClock%32<16)]);
 g.uniform2f(roll,cos(spin),sin(spin));g.uniform1f(lightLoc,brakeGlow);if(walking){
 draw(player,parked.x,parked.z,parked.a,true);
 if(!inside)person(x,z,a,true)
 }else if(!inside&&!police.held()){
  draw(player,x,z,a,true,air);
  if(boosting){
   const back=2.31*fleet[selected][3];
   g.uniform1f(floorLoc,designs[selected].ride/100);
   draw(jets[Math.floor(now/52)%3],x-back*sin(a),z-back*cos(a),a,true,air);
   g.uniform1f(floorLoc,0)
  }
 }
 party.labels(X,cameraY,Z,s,c,tilt,far);party.render();streetFrame(dtFrame);drawFX(s,c);audioUpdate();if(now-hudTime>90){hud();cityGuide.update();hudTime=now}
}
