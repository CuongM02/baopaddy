"""Chơi thử tự động và chụp ảnh. Cần: pip install playwright, Chrome. Chạy sau `npm run single`: python3 scripts/test.py [tên cảnh...]"""
import os, sys, time, shutil, pathlib
from playwright.sync_api import sync_playwright
ROOT=os.path.dirname(os.path.dirname(os.path.abspath(__file__))); OUT=ROOT+'/shots'; os.makedirs(OUT,exist_ok=True)
want=sys.argv[1:]; errs=[]
# Chrome: tìm trong PATH trước, rồi các chỗ cài mặc định trên Windows và macOS
CHROME=next((c for c in [shutil.which('google-chrome'),shutil.which('chromium'),shutil.which('chrome'),
  os.path.expandvars(r'%ProgramFiles%\Google\Chrome\Application\chrome.exe'),
  os.path.expandvars(r'%ProgramFiles(x86)%\Google\Chrome\Application\chrome.exe'),
  os.path.expandvars(r'%LOCALAPPDATA%\Google\Chrome\Application\chrome.exe'),
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'] if c and os.path.isfile(c)),None)
URL=pathlib.Path(ROOT,'dist','baopaddy.html').as_uri()
ADV="n=>{for(let i=0;i<n;i++)baopaddy.step(.05)}"
SNAP="()=>{const v=baopaddy;v.camera.updateMatrixWorld();for(let i=0;i<2;i++){v.step(.016);v.shot()}}"
RKF="{let t=null;for(let x=-60;x<=60&&!t;x++)for(let z=-60;z<=60&&!t;z++){const q=v.nearSolid(x,z,.3,['rock']);if(q&&!v.cut.has(q.id)&&!v.smash.has(q.id)&&q.r>1&&Math.hypot(q.x,q.z)>12){v.me.x=q.x;v.me.z=q.z-q.r-.5;v.me.ry=0;v.step(.001);const c=v.ctx();if(c&&c.chop===q.id)t=q}}window.RK=t}"
# nhà tự ghép: nha(x, z) tìm chỗ trống gần đó rồi ghép một nhà hai tầng 3x3 ô (tầng dưới đá, tầng trên gỗ, mái ngói), trả về khung nhà
GHEP="""const nha=(X,Z)=>{const v=baopaddy,G=v.G;for(const k in G.res)G.res[k]=900;let F=null;
 const put=(kd,k,m,r=0)=>{const q=v.pieceSlots(F,kd,m,r).find(q=>q.k==k);if(!q||q.ok===false)throw Error('không ghép được '+kd+' '+k+' '+(q&&q.why));v.attach(q,kd,m,G.st)};
 for(let d=0;d<40&&!F;d+=2)for(let a=0;a<12&&!F;a++){const x=X+Math.cos(a*.524)*d,z=Z+Math.sin(a*.524)*d,s=v.freshSpot(x,z,0);if(!s.ok)continue;v.attach(s,'mong','da',G.st);F=v.frames[v.frames.length-1];
  try{for(let i=0;i<3;i++)for(let j=0;j<3;j++)if(i||j)put('mong','f:'+i+','+j+',0','da')}catch{while(!v.detach(F,Object.keys(F.d.p)[0],G.st).gone);F=null}}
 for(let i=0;i<3;i++){put(i==1?'cua':'cuaso','h:'+i+',3,0','da');put(i==1?'cuaso':'tuong','h:'+i+',0,0','da');put(i==1?'cuaso':'tuong','v:0,'+i+',0','da');put(i==1?'tuong':'cuaso','v:3,'+i+',0','da')}
 put('thang','t:1,2,0','da');put('thang','s:0,1,0','go',0);for(let i=0;i<3;i++)for(let j=0;j<3;j++)if(i||j!=1)put('san','f:'+i+','+j+',1','go');
 for(let i=0;i<3;i++){put(i==1?'cua':'cuaso','h:'+i+',2,1','go');put('cuaso','h:'+i+',0,1','go');put('lancan','h:'+i+',3,1','go')}
 for(let j=0;j<2;j++){put('cuaso','v:0,'+j+',1','go');put('tuong','v:3,'+j+',1','go')}put('lancan','v:0,2,1','go');put('lancan','v:3,2,1','go');
 for(let i=0;i<3;i++)for(let j=0;j<2;j++)put('mai','r:'+i+','+j+',2','da');return F};"""
S={
 'play':("()=>{}",30),
 'close':("()=>{const v=baopaddy;v.G.h=9;v.me.sit=false;v.me.x=-3.2;v.me.z=4.2;v.me.ry=.6;v.cam({yaw:.75,pitch:.12,dist:4})}",40),
 'buf':("()=>{const v=baopaddy;v.G.h=16.2;v.me.x=v.bufA.x+1.6;v.me.z=v.bufA.z+1;v.cam({yaw:1,pitch:.16,dist:5})}",30),
 'wide':("()=>{const v=baopaddy;v.G.h=10;v.me.x=-1;v.me.z=5;v.cam({yaw:.1,pitch:.5,dist:16})}",40),
 'pond':("()=>{const v=baopaddy;v.G.h=17.3;v.me.x=8;v.me.z=8.5;v.cam({yaw:-1.2,pitch:.2,dist:7})}",40),
 'fire':("()=>{const v=baopaddy;v.G.h=19.8;v.me.x=-9.6;v.me.z=8;v.me.ry=-1.5;v.step(.001);v.act();v.cam({yaw:2.6,pitch:.2,dist:8})}",40),
 'spring':("()=>{const v=baopaddy;if(v.me.sit)v.act();v.G.h=10;v.G.sea=0;v.me.x=8;v.me.z=2;v.cam({yaw:-.6,pitch:.35,dist:11})}",90),
 'folk':("()=>{const v=baopaddy;v.G.h=10;v.G.sea=2;v.folk.forEach((f,i)=>{f.x=-6+i*1.5;f.z=2;f.home=[f.x,f.z];f.tx=f.x;f.tz=f.z;f.w=99;f.ry=0});v.me.x=0;v.me.z=4.6;v.me.ry=Math.PI;v.cam({yaw:0,pitch:.05,dist:4.5})}",20),
 'set':("()=>{document.querySelectorAll('.dlg').forEach(d=>d.hidden=true);document.querySelector('#talk').hidden=true;dispatchEvent(new KeyboardEvent('keydown',{code:'Escape'}))}",5),
 'ward':("()=>{const v=baopaddy;document.querySelectorAll('.dlg').forEach(d=>d.hidden=true);v.me.x=0;v.me.z=8;v.me.ry=.4;v.ward()}",20),
 'inside':("async()=>{const v=baopaddy;document.querySelectorAll('.dlg').forEach(d=>d.hidden=true);v.G.h=20.5;v.enterHouse('home',[0.3,0.6]);v.me.ry=2.6;v.cam({yaw:-2.3,pitch:.7,dist:8})}",20),
 'houses':("async()=>{const v=baopaddy,G=v.G;if(v.inside)v.exitHouse();v.me.up=false;document.querySelectorAll('.dlg').forEach(d=>d.hidden=true);G.h=10;G.sea=0;for(const k in G.res)G.res[k]=400;const L=['nhatre','nha','nhada','nhachua','nhanam','nhangoi'];L.forEach(k=>G.know[k]=1);for(const k of L){v.startBuild(k);let ok=0;for(let x=14;x<60&&!ok;x+=2)for(let z=8;z<40&&!ok;z+=2){v.me.x=x;v.me.z=z;v.me.ry=0;if(v.placeSpot().ok){v.place();ok=1}}if(v.build)v.endBuild()}v.me.x=24;v.me.z=34;v.me.ry=Math.PI;v.cam({yaw:.3,pitch:.5,dist:22})}",40),
 'bighouses':("async()=>{const v=baopaddy,G=v.G;document.querySelectorAll('.dlg').forEach(d=>d.hidden=true);G.h=10;G.sea=0;for(const k in G.res)G.res[k]=900;const L=['nhatron','nhaL','nhathap','nhacoi','nharong','nha2tang','nhaba'];L.forEach(k=>G.know[k]=1);for(const k of L){v.startBuild(k);let ok=0;for(let x=-40;x>-90&&!ok;x-=2)for(let z=30;z<70&&!ok;z+=2){v.me.x=x;v.me.z=z;v.me.ry=0;if(v.placeSpot().ok){v.place();ok=1}}if(v.build)v.endBuild()}v.me.x=-50;v.me.z=62;v.me.ry=Math.PI;v.cam({yaw:-.4,pitch:.45,dist:30})}",40),
 'village':("()=>{const v=baopaddy;document.querySelectorAll('.dlg').forEach(d=>d.hidden=true);v.G.h=10;v.G.sea=1;v.me.x=-3;v.me.z=111;v.me.ry=0;v.cam({yaw:2.75,pitch:.5,dist:28})}",60),
 'village2':("()=>{const v=baopaddy;document.querySelectorAll('.dlg').forEach(d=>d.hidden=true);v.G.h=10;v.G.sea=1;v.me.x=121;v.me.z=22;v.me.ry=0;v.cam({yaw:-0.9,pitch:.5,dist:34})}",60),
 'village3':("()=>{const v=baopaddy;document.querySelectorAll('.dlg').forEach(d=>d.hidden=true);v.G.h=10;v.G.sea=1;v.me.x=-192;v.me.z=213;v.me.ry=0;v.cam({yaw:0.1,pitch:.55,dist:36})}",60),
 'chop':("()=>{const v=baopaddy;document.querySelectorAll('.dlg').forEach(d=>d.hidden=true);v.G.h=10;v.G.wx=0;v.pick(2);let t=null;for(let x=-40;x<=40&&!t;x++)for(let z=-40;z<=40&&!t;z++){const q=v.nearSolid(x,z,.3,['tree']);if(q&&q.sp=='broad'&&!v.cut.has(q.id)&&Math.hypot(q.x,q.z)>18)t=q}v.me.x=t.x;v.me.z=t.z-1.1;v.me.ry=0;v.step(.001);for(let i=0;i<4;i++){v.act();for(let j=0;j<12;j++)v.step(.05)}v.me.x=t.x+.9;v.me.z=t.z-1.9;v.me.ry=.3;v.cam({yaw:-2.9,pitch:.2,dist:1.9})}",30),
 'fall':("()=>{const v=baopaddy;document.querySelectorAll('.dlg').forEach(d=>d.hidden=true);v.G.h=10;v.G.wx=0;v.pick(2);let t=null;for(let x=-40;x<=40&&!t;x++)for(let z=-40;z<=40&&!t;z++){const q=v.nearSolid(x,z,.3,['tree']);if(q&&q.sp=='broad'&&!v.cut.has(q.id)&&!v.chops.has(q.id)&&Math.hypot(q.x,q.z)>18)t=q}v.me.x=t.x;v.me.z=t.z-t.r-.45;v.me.ry=0;v.step(.001);for(let i=0;i<12&&v.ctx()&&v.ctx().chop===t.id;i++){v.act();for(let j=0;j<12;j++)v.step(.05)}v.cam({yaw:-1.8,pitch:.14,dist:10})}",16),
 'rock':("()=>{const v=baopaddy;document.querySelectorAll('.dlg').forEach(d=>d.hidden=true);v.G.h=10;v.G.wx=0;v.pick(3);"+RKF+"const t=window.RK;for(let i=0;i<3;i++){v.act();for(let j=0;j<12;j++)v.step(.05)}v.me.x=t.x;v.me.z=t.z+t.r+.6;v.me.ry=Math.PI;v.cam({yaw:Math.PI,pitch:.18,dist:2*t.r+3.6})}",30),
 'goc':("()=>{const v=baopaddy;document.querySelectorAll('.dlg').forEach(d=>d.hidden=true);v.G.h=10;v.G.wx=0;v.pick(0);const L=[];for(const K of [['broad'],0])for(let x=-60;x<=40;x++)for(let z=-40;z<=40;z++){const q=v.nearSolid(x,z,.3,['tree']);if(!q||v.cut.has(q.id)||v.chops.has(q.id)||L.some(p=>p.id==q.id))continue;if(K?!L.length&&q.sp=='broad'&&Math.hypot(q.x,q.z)>18:Math.hypot(q.x-L[0].x,q.z-L[0].z)<9)L.push(q)}v.G.day+=9;L.forEach((q,i)=>{v.cut.add(q.id);v.G.cut[q.id]=v.G.day+v.G.h/24-(i?[1.2,2.4][i%2]:.1)});v.regrow();const t=L[0];v.me.x=t.x;v.me.z=t.z-.95;v.me.ry=0;v.step(.001);for(let i=0;i<6&&!v.dug.has(t.id);i++){v.act();for(let j=0;j<14;j++)v.step(.05)}v.G.sea=0;v.cam({yaw:.5,pitch:.34,dist:7})}",8),
 'trong':("()=>{const v=baopaddy,G=v.G;document.querySelectorAll('.dlg').forEach(d=>d.hidden=true);G.h=10;G.wx=0;G.sea=1;G.day+=9;v.folk.forEach(f=>{f.w=99});const K=['bamboo','palm','pine','birch','willow','maple','broad'];let B=null;for(let x=-72;x<=60&&!B;x+=1.3)for(let z=-60;z<=60&&!B;z+=2.6){let ok=1;for(let i=0;i<7&&ok;i++){v.startPlant(K[i]);v.me.x=x+i*2.6;v.me.z=z-1.6;v.me.ry=0;ok=v.placeSpot().ok&&!v.nearSolid(x+i*2.6,z-4,2.4,['tree','rock','bamboo'])}if(ok)B=[x,z]}K.forEach((k,i)=>{G.sap[k]=1;v.startPlant(k);v.me.x=B[0]+i*2.6;v.me.z=B[1]-1.6;v.me.ry=0;v.act();const t=G.tr.at(-1);G.cut[t.i]-=[0,.8,1.6,2.4][i%4]});v.endBuild();v.regrow();G.sap.maple=1;v.startPlant('maple');v.me.x=B[0]+7.8;v.me.z=B[1]-4.4;v.me.ry=0;v.cam({yaw:Math.PI-.25,pitch:.3,dist:7.5,fp:0})}",60),
 'shatter':("()=>{const v=baopaddy;document.querySelectorAll('.dlg').forEach(d=>d.hidden=true);v.G.h=10;v.G.wx=0;v.pick(3);if(!window.RK||v.cut.has(window.RK.id)){"+RKF+"}const t=window.RK;v.me.x=t.x;v.me.z=t.z-t.r-.5;v.me.ry=0;v.step(.001);for(let i=0;i<6&&v.ctx()&&v.ctx().chop===t.id;i++){v.act();for(let j=0;j<12;j++)v.step(.05)}v.me.x=t.x;v.me.z=t.z+t.r+.6;v.me.ry=Math.PI;v.cam({yaw:Math.PI,pitch:.3,dist:2*t.r+4.5})}",10),
 'ride':("()=>{const v=baopaddy,b=v.bufA,me=v.me;document.querySelectorAll('.dlg').forEach(d=>d.hidden=true);v.G.h=10;v.G.wx=0;v.cam({fp:0});if(v.inside)v.exitHouse();me.up=false;me.x=b.x+1.6;me.z=b.z;me.ry=Math.atan2(b.x-me.x,b.z-me.z);v.step(.001);if(!me.ride)v.ride();v.cam({yaw:b.ry+Math.PI/2+0.35,pitch:.28,dist:5})}",30),
 'winter':("()=>{const v=baopaddy;document.querySelectorAll('.dlg').forEach(d=>d.hidden=true);if(v.me.ride)v.ride();v.G.sea=3;v.G.h=18.4;v.me.x=-7;v.me.z=-5;v.cam({yaw:.4,pitch:.25,dist:10})}",90),
 'ghep':("()=>{"+GHEP+"const v=baopaddy,me=v.me;document.querySelectorAll('.dlg').forEach(d=>d.hidden=true);if(me.ride)v.ride();if(v.inside)v.exitHouse();v.G.sea=0;v.G.h=10;v.G.wx=0;v.cam({fp:0});me.up=false;const F=window.NHA=nha(30,32),d=F.d;me.x=d.x+6;me.z=d.z+15;me.ry=Math.PI;v.cam({yaw:.35,pitch:.12,dist:7})}",40),
 'ghepin':("()=>{"+GHEP+"const v=baopaddy,me=v.me;document.querySelectorAll('.dlg').forEach(d=>d.hidden=true);const F=window.NHA||nha(30,32),d=F.d;v.G.sea=0;v.G.h=10;me.up=false;me.x=d.x+2.6;me.z=d.z+2.6;me.base=d.y;me.on=true;me.ry=2.6;v.G.furn.f_giuong=1;v.startItem('f_giuong');v.step(.01);v.act();v.endBuild();v.cam({yaw:.4,pitch:.5,dist:8})}",40),
 'nho':("()=>{const v=baopaddy,G=v.G,me=v.me,q=s=>document.querySelector(s);document.querySelectorAll('.dlg').forEach(d=>d.hidden=true);v.G.sea=0;v.G.h=10;v.G.wx=0;v.G.day=4;me.up=me.on=false;G.job={};const I=['suong','may','truc'];for(const i of ['v_hien',...I])G.vil[i]={met:1,pts:30,talk:0,gift:0,ask:i=='v_hien'?1:0};for(const i of I.slice(0,2)){v.favor.meet(v.folk.find(f=>f.v.id==i).v);q('#askOk').click()}q('#talk').hidden=true;const f=v.folk.find(f=>f.v.id=='v_hien');f.w=99;me.x=f.x+Math.sin(f.ry)*1.5;me.z=f.z+Math.cos(f.ry)*1.5;me.ry=f.ry+Math.PI;v.cam({yaw:f.ry+2.4,pitch:.2,dist:5.5});for(let i=0;i<10;i++)v.step(.05);v.favor.meet(f.v)}",4),
 'cho':("()=>{const v=baopaddy,G=v.G,me=v.me;document.querySelectorAll('.dlg').forEach(d=>d.hidden=true);G.job={};v.favor.draw();G.sea=0;G.wx=0;G.day=6;G.h=8.2;me.up=me.on=false;for(const f of v.folk)f.w=0;me.x=0;me.z=129;for(let i=0;i<500;i++){v.step(.05);G.h=Math.min(G.h,10)}me.x=0;me.z=111;me.ry=0;v.cam({yaw:Math.PI,pitch:.42,dist:11})}",30),
 'hangngoai':("()=>{const v=baopaddy,G=v.G,me=v.me,M=v.MOUTH;document.querySelectorAll('.dlg').forEach(d=>d.hidden=true);G.sea=0;G.wx=0;G.h=10;me.up=me.on=false;if(v.inside)v.exitHouse();me.x=M.x+Math.sin(M.a)*3.5;me.z=M.z+Math.cos(M.a)*3.5;me.ry=M.a+Math.PI;v.cam({yaw:M.a+.15,pitch:.12,dist:6.5})}",60),
 'hangra':("()=>{const v=baopaddy;document.querySelectorAll('.dlg').forEach(d=>d.hidden=true);v.G.h=10;v.G.wx=0;v.enterCave(true);v.step(.05);v.leaveCave(true)}",40),
 'hang':("()=>{const v=baopaddy,me=v.me;v.G.h=23;v.enterCave(true);[me.x,me.z]=v.toW(0,3);me.ry=v.inside.a+Math.PI;v.cam({yaw:v.inside.a+.2,pitch:.34,dist:9})}",40),
 'hangho':("()=>{const v=baopaddy,me=v.me;if(!v.inside)v.enterCave(true);v.G.h=10;[me.x,me.z]=v.toW(7.5,-6);me.ry=v.inside.a+2.2;v.cam({yaw:v.inside.a-.9,pitch:.35,dist:9})}",40),
 'hangfp':("()=>{const v=baopaddy,me=v.me;if(!v.inside)v.enterCave(true);v.SAOLA.x=6.5;v.SAOLA.z=-21.5;v.SAOLA.w=9;[me.x,me.z]=v.toW(5.6,-16.5);v.cam({fp:1,yaw:v.inside.a-.1,fpPitch:.02})}",40),
 'nuilua':("()=>{const v=baopaddy,G=v.G,me=v.me,tr=v.travel;document.querySelectorAll('.dlg').forEach(d=>d.hidden=true);if(v.inside)v.exitHouse();if(me.ride)v.ride();v.travel.quit();me.up=me.on=false;me.swim=false;v.cam({fp:0});G.wx=0;G.h=17.5;me.x=-470;me.z=-318;me.base=v.H(-470,-318);me.vx=me.vz=0;v.terrain(-470,-318,99);me.ry=-2.6;v.cam({yaw:.62,pitch:.04,dist:8})}",30),
 'samac':("()=>{const v=baopaddy,G=v.G,me=v.me,tr=v.travel;document.querySelectorAll('.dlg').forEach(d=>d.hidden=true);if(v.inside)v.exitHouse();if(me.ride)v.ride();v.travel.quit();me.up=me.on=false;me.swim=false;v.cam({fp:0});G.wx=0;G.h=10;me.x=-420;me.z=470;me.base=v.H(-420,470);me.vx=me.vz=0;v.terrain(-420,470,99);me.ry=2.4;v.cam({yaw:-.7,pitch:.14,dist:8})}",30),
 'daingan':("()=>{const v=baopaddy,G=v.G,me=v.me,tr=v.travel;document.querySelectorAll('.dlg').forEach(d=>d.hidden=true);if(v.inside)v.exitHouse();if(me.ride)v.ride();v.travel.quit();me.up=me.on=false;me.swim=false;v.cam({fp:0});G.wx=0;G.h=10;me.x=-586;me.z=86;me.base=v.H(-586,86);me.vx=me.vz=0;v.terrain(-586,86,99);me.ry=-1;v.cam({yaw:1.2,pitch:.08,dist:8})}",30),
 'bangha':("()=>{const v=baopaddy,G=v.G,me=v.me,tr=v.travel;document.querySelectorAll('.dlg').forEach(d=>d.hidden=true);if(v.inside)v.exitHouse();if(me.ride)v.ride();v.travel.quit();me.up=me.on=false;me.swim=false;v.cam({fp:0});G.wx=0;G.h=10;me.x=2;me.z=-515;me.base=v.H(2,-515);me.vx=me.vz=0;v.terrain(2,-515,99);me.ry=3.44;v.cam({yaw:.3,pitch:.25,dist:10})}",30),
 'davoi':("()=>{const v=baopaddy,G=v.G,me=v.me,tr=v.travel;document.querySelectorAll('.dlg').forEach(d=>d.hidden=true);if(v.inside)v.exitHouse();if(me.ride)v.ride();v.travel.quit();me.up=me.on=false;me.swim=false;v.cam({fp:0});G.wx=0;G.h=10;me.x=241;me.z=422;me.base=v.H(241,422);me.vx=me.vz=0;v.terrain(241,422,99);me.ry=2.44;v.cam({yaw:-.7,pitch:.14,dist:11})}",30),
 'cautau':("()=>{const v=baopaddy,G=v.G,me=v.me,tr=v.travel;document.querySelectorAll('.dlg').forEach(d=>d.hidden=true);if(v.inside)v.exitHouse();if(me.ride)v.ride();v.travel.quit();me.up=me.on=false;me.swim=false;v.cam({fp:0});G.wx=0;G.h=10;me.x=384;me.z=60;me.base=v.H(384,60);me.vx=me.vz=0;v.terrain(384,60,99);me.ry=1.57;me.base=.4;v.cam({yaw:-1.2,pitch:.22,dist:9})}",30),
 'thuyen':("()=>{const v=baopaddy,G=v.G,me=v.me,tr=v.travel;document.querySelectorAll('.dlg').forEach(d=>d.hidden=true);if(v.inside)v.exitHouse();if(me.ride)v.ride();v.travel.quit();me.up=me.on=false;me.swim=false;v.cam({fp:0});G.wx=0;G.h=10;me.x=470;me.z=30;me.base=v.H(470,30);me.vx=me.vz=0;v.terrain(470,30,99);G.gear.buom=1;G.boat={k:'buom',x:470,z:30,a:1.4};tr.load();tr.board();v.cam({yaw:-1,pitch:.2,dist:9})}",40),
 'lan':("()=>{const v=baopaddy,G=v.G,me=v.me,tr=v.travel;document.querySelectorAll('.dlg').forEach(d=>d.hidden=true);if(v.inside)v.exitHouse();if(me.ride)v.ride();v.travel.quit();me.up=me.on=false;me.swim=false;v.cam({fp:0});G.wx=0;G.h=10;me.x=536;me.z=20;me.base=v.H(536,20);me.vx=me.vz=0;v.terrain(536,20,99);G.gear.mulan=1;me.dive=true;me.y=v.H(536,20)+2;me.ry=1.2;me.air=170;v.cam({yaw:-2.2,pitch:.12,dist:6})}",30),
 'thanhco':("()=>{const v=baopaddy,G=v.G,me=v.me,tr=v.travel;document.querySelectorAll('.dlg').forEach(d=>d.hidden=true);if(v.inside)v.exitHouse();if(me.ride)v.ride();v.travel.quit();me.up=me.on=false;me.swim=false;v.cam({fp:0});G.wx=0;G.h=10;me.x=564;me.z=76;me.vx=me.vz=0;v.terrain(566,64,99);G.gear.mulan=1;me.dive=true;me.y=v.H(566,64)+4.5;me.ry=3;me.air=170;v.cam({yaw:-.1,pitch:.12,dist:7})}",30),
 'thuongluong':("()=>{const v=baopaddy,G=v.G,me=v.me,tr=v.travel,T=tr.TL;document.querySelectorAll('.dlg').forEach(d=>d.hidden=true);if(v.inside)v.exitHouse();if(me.ride)v.ride();v.travel.quit();me.up=me.on=false;me.swim=false;v.cam({fp:0});G.wx=0;G.h=10;G.gear.mulan=1;me.dive=true;me.x=T.x-8;me.z=T.z;me.y=T.y+3;me.air=170;v.terrain(T.x,T.z,99);for(let i=0;i<130;i++)v.step(.05);const a=Math.atan2(T.x-me.x,T.z-me.z);me.x=T.x-Math.sin(a)*8;me.z=T.z-Math.cos(a)*8;me.y=T.y+1.5;me.ry=a;me.vx=me.vz=me.vy=0;me.air=170;v.cam({yaw:a+Math.PI+.35,pitch:.1,dist:8})}",6),
 'chimlac':("()=>{const v=baopaddy,G=v.G,me=v.me,tr=v.travel;document.querySelectorAll('.dlg').forEach(d=>d.hidden=true);if(v.inside)v.exitHouse();if(me.ride)v.ride();v.travel.quit();me.up=me.on=false;me.swim=false;v.cam({fp:0});G.wx=0;G.h=10;me.x=-380;me.z=-250;me.base=v.H(-380,-250);me.vx=me.vz=0;v.terrain(-380,-250,99);G.lac.on=1;tr.lacCome();for(let i=0;i<150;i++)v.step(.05);tr.mount();me.y+=45;me.ry=-2.4;v.cam({yaw:.75,pitch:.26,dist:9})}",40),
 'hammo':("()=>{const v=baopaddy,G=v.G,me=v.me,tr=v.travel;document.querySelectorAll('.dlg').forEach(d=>d.hidden=true);if(v.inside)v.exitHouse();if(me.ride)v.ride();v.travel.quit();me.up=me.on=false;me.swim=false;v.cam({fp:0});G.wx=0;G.h=10;me.x=-404;me.z=-6;me.base=v.H(-404,-6);me.vx=me.vz=0;v.terrain(-404,-6,99);v.enterCave(true,null,'dongcu');[me.x,me.z]=v.toW(0,3);me.ry=v.inside.a+Math.PI+.5;v.cam({yaw:v.inside.a+.3,pitch:.3,dist:8})}",30),
 'danh':("()=>{const v=baopaddy,G=v.G,me=v.me,tr=v.travel;document.querySelectorAll('.dlg').forEach(d=>d.hidden=true);if(v.inside)v.exitHouse();if(me.ride)v.ride();v.travel.quit();me.up=me.on=false;me.swim=false;v.cam({fp:0});G.hq=1;G.wx=0;G.sea=1;G.h=10;G.hp=100;v.mobs.clear();const at=(x,z,ry)=>{me.x=x;me.z=z;me.ry=ry;me.base=v.H(x,z);me.vx=me.vz=0;v.terrain(x,z,99);v.step(.05);v.mobs.clear()},gear=(a,g,w,k)=>{G.arm={kiem:a,giao:a,chuy:a,cung:a};G.gp={mu:g,ao:g,quan:g,giay:g};G.wk=w;G.kham=k||{};v.gearLook();v.pick(v.VK)};at(-196,-196,.7);gear(3,3,'kiem',{kiem:'lua'});v.cam({yaw:2.3,pitch:.24,dist:6});for(let i=0;i<40;i++)v.step(.05);v.mobs.clear();const a=v.mobs.spawn('heo',-194.6,-194.4,{up:1,st:'duoi',ang:1,w:9}),b=v.mobs.spawn('soi',-196.6,-193.6,{up:1,st:'duoi',ang:1});a.gcd=b.gcd=9;G.quai=0;v.step(.05);v.fight.attack()}",6),
 'trai':("()=>{const v=baopaddy,G=v.G,me=v.me,tr=v.travel;document.querySelectorAll('.dlg').forEach(d=>d.hidden=true);if(v.inside)v.exitHouse();if(me.ride)v.ride();v.travel.quit();me.up=me.on=false;me.swim=false;v.cam({fp:0});G.hq=1;G.wx=0;G.sea=1;G.h=10;G.hp=100;v.mobs.clear();const at=(x,z,ry)=>{me.x=x;me.z=z;me.ry=ry;me.base=v.H(x,z);me.vx=me.vz=0;v.terrain(x,z,99);v.step(.05);v.mobs.clear()},gear=(a,g,w,k)=>{G.arm={kiem:a,giao:a,chuy:a,cung:a};G.gp={mu:g,ao:g,quan:g,giay:g};G.wk=w;G.kham=k||{};v.gearLook();v.pick(v.VK)};const T=v.TOC.coc,p=v.camps.loc('coc',3,T.R+5);G.camp={};at(p[0],p[1],T.a+Math.PI);gear(2,2,'giao');G.quai=0;v.cam({yaw:T.a+.35,pitch:.34,dist:9})}",30),
 'dante':("()=>{const v=baopaddy,G=v.G,me=v.me,tr=v.travel;document.querySelectorAll('.dlg').forEach(d=>d.hidden=true);if(v.inside)v.exitHouse();if(me.ride)v.ride();v.travel.quit();me.up=me.on=false;me.swim=false;v.cam({fp:0});G.hq=1;G.wx=0;G.sea=1;G.h=10;G.hp=100;v.mobs.clear();const at=(x,z,ry)=>{me.x=x;me.z=z;me.ry=ry;me.base=v.H(x,z);me.vx=me.vz=0;v.terrain(x,z,99);v.step(.05);v.mobs.clear()},gear=(a,g,w,k)=>{G.arm={kiem:a,giao:a,chuy:a,cung:a};G.gp={mu:g,ao:g,quan:g,giay:g};G.wk=w;G.kham=k||{};v.gearLook();v.pick(v.VK)};const D=v.DAN.bocapchua;at(D.x+Math.sin(D.a)*4.6,D.z+Math.cos(D.a)*4.6,D.a+Math.PI);gear(4,4,'chuy');G.quai=0;for(const m in D.need)G.res[m]=D.need[m];v.camps.summon('bocapchua');v.cam({yaw:D.a+.5,pitch:.28,dist:10})}",34),
 'giap':("()=>{const v=baopaddy,G=v.G,me=v.me,tr=v.travel;document.querySelectorAll('.dlg').forEach(d=>d.hidden=true);if(v.inside)v.exitHouse();if(me.ride)v.ride();v.travel.quit();me.up=me.on=false;me.swim=false;v.cam({fp:0});G.hq=1;G.wx=0;G.sea=1;G.h=10;G.hp=100;v.mobs.clear();const at=(x,z,ry)=>{me.x=x;me.z=z;me.ry=ry;me.base=v.H(x,z);me.vx=me.vz=0;v.terrain(x,z,99);v.step(.05);v.mobs.clear()},gear=(a,g,w,k)=>{G.arm={kiem:a,giao:a,chuy:a,cung:a};G.gp={mu:g,ao:g,quan:g,giay:g};G.wk=w;G.kham=k||{};v.gearLook();v.pick(v.VK)};at(2,13,0);gear(5,5,'kiem',{kiem:'bang'});v.cam({yaw:.35,pitch:.14,dist:4.6});me.ry=.2}",20),
 'ruongbm':("()=>{const v=baopaddy,G=v.G,me=v.me,tr=v.travel;document.querySelectorAll('.dlg').forEach(d=>d.hidden=true);if(v.inside)v.exitHouse();if(me.ride)v.ride();v.travel.quit();me.up=me.on=false;me.swim=false;v.cam({fp:0});G.hq=1;G.wx=0;G.sea=1;G.h=10;G.hp=100;v.mobs.clear();const at=(x,z,ry)=>{me.x=x;me.z=z;me.ry=ry;me.base=v.H(x,z);me.vx=me.vz=0;v.terrain(x,z,99);v.step(.05);v.mobs.clear()},gear=(a,g,w,k)=>{G.arm={kiem:a,giao:a,chuy:a,cung:a};G.gp={mu:g,ao:g,quan:g,giay:g};G.wk=w;G.kham=k||{};v.gearLook();v.pick(v.VK)};G.day=77;G.rg={};const c=v.secret.list().find(q=>v.secret.on(q)&&q.lv==1)||v.secret.list().find(q=>v.secret.on(q));let a=0;while(a<6&&!v.dryAt(c.x+Math.sin(a)*2,c.z+Math.cos(a)*2))a+=.4;at(c.x+Math.sin(a)*1.6,c.z+Math.cos(a)*1.6,a+Math.PI);v.pick(null);v.cam({yaw:a+.5,pitch:.3,dist:5})}",30),
 'fp':("()=>{const v=baopaddy,me=v.me;v.travel.quit();if(v.inside)v.exitHouse();document.querySelectorAll('.dlg').forEach(d=>d.hidden=true);if(me.ride)v.ride();v.G.sea=0;v.G.h=10;me.x=2;me.z=13;me.ry=Math.PI;v.cam({fp:1,yaw:0,fpPitch:.25})}",30),
}
with sync_playwright() as p:
    b=p.chromium.launch(executable_path=CHROME,args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--no-sandbox'])
    def page(w,h,**k):
        g=b.new_context(viewport={'width':w,'height':h},**k).new_page(); g.set_default_timeout(280000)
        g.on('console',lambda m:errs.append(m.text[:900]) if m.type in('error','warning') and not any(s in m.text for s in('fonts','GPU stall','ERR_FAILED')) else None); g.on('pageerror',lambda e:errs.append('PE '+str(e)+str(e.stack)[:500]))
        g.route('**/fonts.g**',lambda r:r.abort()); g.add_init_script("window.requestAnimationFrame=f=>0;try{localStorage.setItem('baopaddy-gfx','1')}catch{}"); g.goto(URL,wait_until='domcontentloaded'); g.wait_for_timeout(500); return g
    def shot(g,n): g.evaluate("document.querySelectorAll('.fl').forEach(e=>e.remove())"); g.evaluate(SNAP); g.screenshot(path=f'{OUT}/{n}.png')
    g=page(960,600); t=time.time()
    if errs: print(errs); sys.exit(1)
    if not want or 'title' in want: shot(g,'title')
    g.evaluate("document.querySelector('#bPlay').click()"); g.wait_for_timeout(700); g.evaluate("baopaddy.G.quai=2"); g.evaluate(ADV,10) # tắt quái cho các cảnh khác khỏi bị quấy
    if not want: print(g.evaluate("""()=>{const r=[],s=n=>{for(let i=0;i<n;i++)baopaddy.step(.05)},v=baopaddy,G=v.G,max=Math.max,cos=Math.cos,sin=Math.sin;const at=(x,z,ry=Math.PI)=>{v.me.x=x;v.me.z=z;v.me.ry=ry;v.me.vx=v.me.vz=0;v.step(.001)};
     const go=(l,e)=>{const c=v.ctx();r.push((c&&c.n.startsWith(e)?'ok ':'SAI ')+l+': '+(c&&c.n));v.act();s(14)};
     v.pick(0);at(5.2,4.8);go('cuốc','Cuốc');at(6.5,4.8);go('cuốc 2','Cuốc');v.pick(5);at(5.2,4.8);go('gieo','Gieo');v.pick(1);go('tưới','Tưới');s(650);go('hái','Hái');
     v.me.x=v.bufA.x+1.6;v.me.z=v.bufA.z;v.step(.001);go('trâu','Vuốt');s(10);v.ride();s(5);{const hy=v.me.y-v.H(v.me.x,v.me.z);r.push((v.me.ride&&hy>1.45&&hy<1.7?'ok ':'SAI ')+'cưỡi trâu, ngồi trên lưng: cao '+hy.toFixed(2))}go('xuống','Xuống');
     at(1.5,-9.2);go('sạp','Mua');document.querySelector('#bSell').click();document.querySelector('#shop [data-x]').click();
     for(const k in G.res)G.res[k]=60;G.coin=900;
     v.pick(0);at(-3,7,0);v.startBuild('lamp');go('đèn','Xây');v.endBuild();v.pick(2);at(-3,7.6,0);go('dỡ','Dỡ');
     at(12,12,0);v.startBuild('chuong');go('chuồng gà','Xây');v.shop();document.querySelector('#shop [data-b=aga]').click();document.querySelectorAll('.dlg').forEach(d=>d.hidden=true);r.push((v.stock.length==1?'ok ':'SAI ')+'mua gà');
     const f=v.folk[0];at(f.x,f.z+1.2);go('dân làng','Trò chuyện');document.querySelector('#talk').hidden=true;v.folk.forEach(f=>{f.x+=60;f.tx=f.x;f.w=99});
     at(v.stray.x,v.stray.z+1);go('cún lạc','Nhận nuôi');document.querySelectorAll('.dlg').forEach(d=>d.hidden=true);r.push((v.buddies.length==1?'ok ':'SAI ')+'thú cưng');
     v.craft();document.querySelector('#craft [data-r=rom]').click();document.querySelectorAll('.dlg').forEach(d=>d.hidden=true);r.push((G.wear.includes('rom')?'ok ':'SAI ')+'may mũ rơm');
     at(-9.6,8);go('lửa','Ngồi');r.push('ngồi '+v.me.sit);go('dậy','Đứng');v.pick(1);G.water=0;at(8.1,7);go('ao','Múc');
     at(0,8.5,0);v.jump();s(4);r.push((v.me.jy>0.3?'ok ':'SAI ')+'nhảy: cao '+v.me.jy.toFixed(2));s(30);r.push((v.me.jy==0?'ok ':'SAI ')+'tiếp đất');
     v.pick(0);at(-2,8.5,0);go('cuốc 3','Cuốc');go('lấp đất','Lấp');r.push((v.ctx()?.n=='Cuốc đất'?'ok ':'SAI ')+'đã lấp');
     v.craftHere();r.push((document.querySelector('#craft').hidden?'ok ':'SAI ')+'xa bàn chế tạo thì không mở');
     const bk=Object.keys(G.tiles).find(k=>G.tiles[k].t=='ban');if(!bk)r.push('SAI không có bàn chế tạo');else{const[i,j]=bk.split(',').map(Number);at(i*1.3,j*1.3+1.2);go('bàn chế tạo','Chế tạo');document.querySelector('#craft [data-r=f_ghe]').click();document.querySelectorAll('.dlg').forEach(d=>d.hidden=true);r.push((G.furn.f_ghe==1?'ok ':'SAI ')+'đóng ghế đẩu')}
     {let t=null;for(let x=-40;x<=40&&!t;x++)for(let z=14;z<=40&&!t;z++){const q=v.nearSolid(x,z,.3,['tree']);if(q&&q.sp=='broad'&&!v.cut.has(q.id))t=q}
      const kd=(c,d)=>dispatchEvent(new KeyboardEvent(d?'keydown':'keyup',{code:c}));v.pick(2);const g0=G.res.go;at(t.x,t.z-t.r-.45,0);
      v.act();s(12);const c1=v.ctx();r.push((!v.cut.has(t.id)&&c1&&c1.n.includes('(1/')?'ok ':'SAI ')+'chặt cây nhiều nhát: '+(c1&&c1.n));
      kd('KeyE',1);let k=0;for(;k<200&&!v.cut.has(t.id);k++)s(1);kd('KeyE',0);
      r.push((v.cut.has(t.id)&&G.res.go==g0+3&&v.falls.length==1?'ok ':'SAI ')+'giữ E chặt tới khi cây đổ: '+(k*.05).toFixed(1)+' giây, gỗ +'+(G.res.go-g0));
      s(220);r.push((v.falls.length==0&&!v.chops.size?'ok ':'SAI ')+'cây đổ rồi chìm hết, còn gốc');
      const c2=v.ctx();r.push((c2&&c2.n=='Đào gốc phải dùng cuốc'&&v.nearStump(t.x,t.z,.5)?'ok ':'SAI ')+'cầm rìu ở gốc cây: '+(c2&&c2.n));
      // để gốc lại: nhú chồi, lớn dần, đủ bốn ngày thì như cũ
      const d0=G.day,ys=[];for(let i=1;i<=4;i++){G.day=d0+i;v.regrow();ys.push(v.cut.has(t.id)?+(v.young.get(t.id)||0).toFixed(2):1)}
      r.push((ys[0]>.2&&ys[0]<ys[1]&&ys[1]<ys[2]&&ys[2]<1&&ys[3]==1&&!(t.id in G.cut)&&v.nearSolid(t.x,t.z,.3,['tree'])?'ok ':'SAI ')+'cây lớn lại dần sau mỗi ngày: '+ys.join(' '));
      // đào gốc: thêm gỗ, hết mọc lại, đất trống
      G.day=d0;v.cut.add(t.id);G.cut[t.id]=d0+G.h/24;v.pick(0);at(t.x,t.z-.95,0);const c3=v.ctx(),g1=G.res.go;v.act();s(12);const c4=v.ctx();
      kd('KeyE',1);for(k=0;k<200&&!v.dug.has(t.id);k++)s(1);kd('KeyE',0);
      r.push((c3&&c3.n=='Đào gốc cây'&&c4&&c4.n.includes('(1/')&&v.dug.has(t.id)&&G.res.go==g1+2&&v.stumpsOut()==1&&!v.nearStump(t.x,t.z,.5)?'ok ':'SAI ')+'giữ E đào gốc: '+(c4&&c4.n)+', gỗ +'+(G.res.go-g1));
      s(160);G.day=d0+9;v.regrow();r.push((v.stumpsOut()==0&&v.cut.has(t.id)&&G.cut[t.id]==-1&&!v.nearSolid(t.x,t.z,.3,['tree'])?'ok ':'SAI ')+'đã đào gốc thì không mọc lại');G.day=d0;
      // trồng cây con vừa đào được: lớn dần, đủ cỡ thì chặt được, chặt xong có gốc, đào gốc thì hết hẳn và lại có cây con
      v.startPlant('broad');const s0=G.sap.broad;let P=null;for(let x=-30;x<=30&&!P;x+=1.3)for(let z=14;z<=40&&!P;z+=1.3){at(x,z,0);if(v.placeSpot().ok)P=v.placeSpot()}
      const c5=v.ctx();v.act();s(3);const T=G.tr.at(-1);v.endBuild();r.push((s0>=1&&c5.n=='Trồng cây sồi con'&&G.sap.broad==s0-1&&T&&v.sown.has(T.i)&&v.young.get(T.i)>.2?'ok ':'SAI ')+'đào gốc có cây con, trồng xuống: '+c5.n);
      at(T.x,T.z-1.6,0);v.startPlant('broad');G.sap.broad++;const c6=v.ctx();v.endBuild();G.sap.broad--;v.pick(0);at(T.x,T.z-1,0);const c7=v.ctx();r.push((c6.n=='Sát cây con khác quá'&&c7&&c7.n=='Nhổ cây sồi con lên'?'ok ':'SAI ')+'không trồng chồng lên nhau, cầm cuốc thì nhổ được: '+c6.n+' / '+(c7&&c7.n));
      const zs=[];for(let i=1;i<=4;i++){G.day=d0+i;v.regrow();zs.push(v.cut.has(T.i)?+v.young.get(T.i).toFixed(2):1)}
      r.push((zs[0]<zs[1]&&zs[1]<zs[2]&&zs[3]==1&&!v.sown.has(T.i)&&!T.w&&v.nearSolid(T.x,T.z,.3,['tree'])?.id==T.i?'ok ':'SAI ')+'cây tự trồng lớn dần: '+zs.join(' '));
      const sv=JSON.stringify(G.tr);v.pick(2);at(T.x,T.z-.95,0);kd('KeyE',1);for(k=0;k<200&&!v.cut.has(T.i);k++)s(1);kd('KeyE',0);s(230);const st=v.nearStump(T.x,T.z,.5),s1=G.sap.broad;
      v.pick(0);at(T.x,T.z-.95,0);v.act();s(12);kd('KeyE',1);for(k=0;k<200&&v.digs.size;k++)s(1);kd('KeyE',0);s(160);
      r.push((st&&!st.sown&&G.sap.broad==s1+1&&!G.tr.some(q=>q.i==T.i)&&!(T.i in G.cut)&&!v.nearStump(T.x,T.z,.5)&&!v.nearSolid(T.x,T.z,.3,['tree'])?'ok ':'SAI ')+'chặt rồi đào cây tự trồng: hết hẳn, lại được cây con');G.day=d0}
     {const kd=(c,d)=>dispatchEvent(new KeyboardEvent(d?'keydown':'keyup',{code:c}));v.pick(3);
      const rk=Object.keys(G.tiles).find(k=>G.tiles[k].t=='rock');if(!rk)r.push('SAI không có đá trong vườn');else{const[i,j]=rk.split(',').map(Number),d0=G.res.da;at(i*1.3,j*1.3-1,0);
       v.act();s(12);const c1=v.ctx();r.push((G.tiles[rk]&&c1&&c1.n=='Đập đá (1/3)'?'ok ':'SAI ')+'đá vườn đập nhiều nhát: '+(c1&&c1.n));
       kd('KeyE',1);let k=0;for(;k<120&&G.tiles[rk];k++)s(1);kd('KeyE',0);
       r.push((!G.tiles[rk]&&G.res.da==d0+2&&v.shardCount()>3?'ok ':'SAI ')+'giữ E đập vỡ đá vườn: '+(k*.05).toFixed(1)+' giây, '+v.shardCount()+' mảnh, đá +'+(G.res.da-d0));s(130)}
      """+RKF+"""const t=window.RK;
      if(!t)r.push('SAI không thấy tảng đá');else{const d0=G.res.da;at(t.x,t.z-t.r-.5,0);
       v.act();s(12);const c1=v.ctx();r.push((!v.cut.has(t.id)&&c1&&/\(1\/[345]\)/.test(c1.n)?'ok ':'SAI ')+'tảng đá nứt dần: '+(c1&&c1.n));
       kd('KeyE',1);let k=0;for(;k<200&&!v.cut.has(t.id);k++)s(1);kd('KeyE',0);
       r.push((v.cut.has(t.id)&&G.res.da>=d0+3&&v.shardCount()>3&&!v.smash.size?'ok ':'SAI ')+'giữ E đập vỡ tảng đá: '+(k*.05).toFixed(1)+' giây, '+v.shardCount()+' mảnh');
       s(130);r.push((v.shardCount()==0?'ok ':'SAI ')+'mảnh đá chìm hết')}}
     {const kd=c=>{dispatchEvent(new KeyboardEvent('keydown',{code:c}));dispatchEvent(new KeyboardEvent('keyup',{code:c}))};at(2,13,0);v.cam({yaw:0});s(4);kd('KeyV');s(6);const x0=v.me.x,z0=v.me.z;
      dispatchEvent(new KeyboardEvent('keydown',{code:'KeyW'}));s(10);dispatchEvent(new KeyboardEvent('keyup',{code:'KeyW'}));s(6);
      r.push((!document.querySelector('#cross').hidden&&Math.abs(v.me.x-x0)<.2&&v.me.z-z0<-1.5&&Math.abs(v.camera.position.y-v.me.y-1)<.15?'ok ':'SAI ')+'V: góc nhìn thứ nhất, W đi theo hướng nhìn: '+(v.me.z-z0).toFixed(1)+' m');
      kd('KeyO');const wo=!document.querySelector('#ward').hidden;kd('KeyO');kd('KeyV');s(4);r.push((wo&&document.querySelector('#ward').hidden&&document.querySelector('#cross').hidden?'ok ':'SAI ')+'O mở tủ đồ, V đổi lại máy quay sau lưng')}
     {const kd=c=>{dispatchEvent(new KeyboardEvent('keydown',{code:c}));dispatchEvent(new KeyboardEvent('keyup',{code:c}))};v.pick(0);at(-2,8.5,0);s(2);const c0=v.ctx();kd('Digit1');s(2);const c1=v.ctx(),on1=document.querySelectorAll('#bar .on').length;
      v.me.x=v.bufA.x+1.6;v.me.z=v.bufA.z;v.step(.001);const c2=v.ctx();kd('Digit1');at(-2,8.5,0);s(2);const c3=v.ctx(),on3=document.querySelector('#bar .on');
      r.push((c0&&c0.n=='Cuốc đất'&&on1==0&&!(c1&&c1.n.startsWith('Cuốc'))&&c2&&c2.n.startsWith('Vuốt')&&c3&&c3.n=='Cuốc đất'&&on3==document.querySelector('#bar').children[0]?'ok ':'SAI ')+'bấm lại số 1 thành tay không, vẫn vuốt ve được, bấm nữa cầm cuốc lại: '+[c0&&c0.n,c1&&c1.n,c2&&c2.n,c3&&c3.n].join(' / '))}
     {const a=v.fixLook({sp:'capy',hat:'rom'}),b=v.fixLook({sp:'meo'}),c=v.fixLook({sp:'capy',hair:'bui'});
      r.push((a.sp=='nguoi'&&a.hat=='rom'&&a.hair=='gon'&&b.sp=='meo'&&c.sp=='capy'&&v.G.look.sp=='nguoi'?'ok ':'SAI ')+'nhân vật người: bản lưu cũ capy thành người, loài khác giữ nguyên, chọn lại capy thì giữ: '+[a.sp,b.sp,c.sp,v.G.look.sp].join(' / '))}
     {const l0={...v.G.look},kd=c=>dispatchEvent(new KeyboardEvent('keydown',{code:c})),cl=n=>{const b=[...document.querySelectorAll('#wardL button')].find(e=>e.textContent==n);b&&b.click();return v.G.look.hair},on=()=>[...document.querySelectorAll('#wardL .chips .on')].slice(1,3).map(e=>e.textContent).join('+');
      kd('KeyO');const h0=v.G.look.hair,o0=on(),h1=cl('Nữ'),o1=on(),h2=cl('Hai bím'),h3=cl('Nữ'),h4=cl('Nam'),h5=cl('Tóc xoăn'),o5=on();kd('KeyO');Object.assign(v.G.look,l0);v.rebuildHero();
      r.push((h0=='gon'&&o0=='Nam+Cắt gọn'&&h1=='ngan'&&o1=='Nữ+Tóc ngắn'&&h2=='bim'&&h3=='bim'&&h4=='gon'&&h5=='xoan'&&o5=='Nam+Tóc xoăn'?'ok ':'SAI ')+'tủ đồ chọn nam nữ: '+[o0,o1,h2,h3,h4,o5].join(' / '))}
     {const l0={...v.G.look},bad=[];let n=0,worst=0;for(const hair in v.HAIRS)for(const hat of ['none','nonla','rom','mulen']){v.G.look={...l0,sp:'nguoi',hair,hat};const t=performance.now();v.rebuildHero();worst=Math.max(worst,performance.now()-t);n++;
        let ok=0;v.hero.head.traverse(o=>{const p=o.geometry&&o.geometry.attributes.position;if(p){ok+=p.count;for(let i=0;i<p.array.length;i++)if(!Number.isFinite(p.array[i])){ok=-1e9;break}}});if(ok<2000)bad.push(hair+'/'+hat)}
      v.G.look=l0;v.rebuildHero();const nn=Object.values(v.HAIRS),nam=nn.filter(h=>h.nam).length;r.push((!bad.length&&nam==10&&nn.length==23?'ok ':'SAI ')+'kiểu tóc: '+nam+' nam, '+(nn.length-nam)+' nữ, dựng '+n+' bộ với mũ, lâu nhất '+Math.round(worst)+' ms '+bad.join(' '))}
     {const key=c=>dispatchEvent(new KeyboardEvent('keydown',{code:c,cancelable:true})),bh=document.querySelector('#bag');const hid=getComputedStyle(document.querySelector('#bBag')).display=='none';key('Tab');const op=!bh.hidden;key('Tab');r.push((hid&&op&&bh.hidden?'ok ':'SAI ')+'gùi: máy tính không có nút, Tab mở rồi đóng')}
     {const key=c=>dispatchEvent(new KeyboardEvent('keydown',{code:c,cancelable:true})),q=x=>document.querySelector(x),sh=x=>!q(x).hidden,hit=x=>q('#setL [data-s="'+x+'"]').click(),on=x=>q('#setL [data-s="'+x+'"]').classList.contains('on');
      document.querySelectorAll('.dlg').forEach(d=>d.hidden=true);q('#talk').hidden=true;const sea=G.sea;key('Escape');
      const a=sh('#set'),gfx=[0,1,2,3,4].find(i=>on('gfx:'+i));hit('sea:3');const b=G.sea==3&&on('sea:3');hit('sea:'+sea);hit('snd:1');const c=on('snd:1');hit('snd:0');hit('gfx:2');const d=on('gfx:2');hit('gfx:'+gfx);
      q('#bHelp').click();const e=sh('#help')&&!sh('#set');key('Escape');const f=!sh('#help')&&!sh('#set');key('Escape');q('#bCoop').click();const g=sh('#coop')&&!sh('#set');key('Escape');
      v.startBuild('chuong');const bt=sh('#buildTip');key('Escape');const h=bt&&!sh('#buildTip')&&!sh('#set');key('Escape');const i=sh('#set');key('Escape');
      const top=[...document.querySelectorAll('#btns button')].filter(b=>getComputedStyle(b).display!='none').map(b=>b.textContent).join(', ');
      const ok=a&&b&&c&&d&&e&&f&&g&&h&&i&&!sh('#set')&&top=='Tủ đồ, Sổ tay, Cài đặt';r.push((ok?'ok ':'SAI ')+'cài đặt: Esc mở đóng, mùa, tiếng, đồ họa, trợ giúp, chơi cùng, đang xây thì Esc chỉ thôi xây ['+[a,b,c,d,e,f,g,h,i].map(Number)+'] nút trên cùng: '+top)}
     {document.querySelectorAll('.dlg').forEach(d=>d.hidden=true);document.querySelector('#bBook').click();const t=document.querySelector('#bookL').textContent;r.push((!document.querySelector('#book').hidden&&t.includes('Sống ở Làng Lúa')&&!t.includes('undefined')?'ok ':'SAI ')+'sổ tay mở được, ghi đúng làng của dân chưa quen');document.querySelector('#book').hidden=true}
     const vf=v.folk.filter(f=>f.v.at.startsWith('v:')).length,vp=v.pets.filter(p=>p.vil),lon=vp.filter(p=>p.kind=='lon').length;r.push((vf==12&&vp.length==55&&lon==10?'ok ':'SAI ')+'làng: '+vf+' dân, '+vp.length+' thú, '+lon+' lợn');
     const nv=v.VILLAGES.map(V=>vp.filter(p=>p.vil==V.k).length+'/'+V.items.filter(o=>o.t=='h').length);r.push((new Set(nv).size==v.VILLAGES.length?'ok ':'SAI ')+'mỗi làng một khác (thú/nhà): '+nv.join(' '));
     let pg=[];for(const V of v.VILLAGES)for(const o of V.items)if(o.t=='pen'){let nx,nz,gx,gz;if(o.shape=='round'){nx=cos(o.gate);nz=sin(o.gate);gx=o.x+nx*o.r;gz=o.z+nz*o.r}else{const a=o.a||0;nx=sin(a);nz=cos(a);gx=o.x+nx*o.d/2;gz=o.z+nz*o.d/2}let x=gx+nx*3,z=gz+nz*3,st=0;for(let i=0;i<100;i++){const tx=x-nx*.05,tz=z-nz*.05,[px,pz]=v.villageCol(tx,tz,.6);if(Math.hypot(px-tx,pz-tz)>.02)st++;x=px;z=pz}pg.push(V.k+(st?'✗':'✓'))}r.push((pg.every(q=>q.endsWith('✓'))?'ok ':'SAI ')+'cổng chuồng đi qua được: '+pg.join(' '));
     at(-3,111,0);s(8);r.push((document.querySelector('#where').textContent=='Làng Lúa'?'ok ':'SAI ')+'tên làng: '+document.querySelector('#where').textContent);
     const pv=vp[0];at(pv.x,pv.z+1.2);r.push((v.ctx()&&v.ctx().n.startsWith('Vuốt')?'ok ':'SAI ')+'thú trong làng: '+(v.ctx()&&v.ctx().n));
     {const LV=v.VILLAGES.find(q=>q.k=='lua'),F=v.folk.filter(f=>f.V===LV);G.wx=0;F.forEach(f=>{f.w=0;f.s=null});G.h=8;at(LV.x,LV.z-100);s(2);G.h=8;at(LV.x+3,LV.z+3,0);s(2);const th=F.find(f=>f.v.id=='v_thong');at(th.x+1.2,th.z,-Math.PI/2);s(30);const c=v.ctx();r.push((th.arr&&th.s.k=='paddy'&&c&&c.n.includes('(đang ')?'ok ':'SAI ')+'lịch: 8 giờ ra ruộng: '+(c&&c.n));
      G.h=23.5;at(LV.x,LV.z-100);s(2);G.h=23.5;at(LV.x+3,LV.z+3,0);s(2);r.push((F.every(f=>!f.m.root.visible)?'ok ':'SAI ')+'lịch: khuya vào nhà ngủ');
      G.h=12;at(LV.x+3,LV.z+3,0);let t=0;for(;t<60&&!F.every(f=>f.arr);t++)s(20);r.push((F.every(f=>f.arr&&f.slot=='san')?'ok ':'SAI ')+'lịch: trưa đi bộ ra '+F[0].s.at+' sau '+t+' giây');F.forEach(f=>{f.w=99})}
     const key=(c,d)=>dispatchEvent(new KeyboardEvent(d?'keydown':'keyup',{code:c}));
     at(-8,-5.2);v.cam({yaw:0,pitch:.3,dist:7});key('KeyW',1);let up=0;for(let i=0;i<70;i++){s(1);up=max(up,v.me.fy)}key('KeyW',0);r.push((up>1.2?'ok ':'SAI ')+'đi lên bậc thang: cao '+up.toFixed(2));return r}"""))
    g.wait_for_timeout(700)
    if not want: print(g.evaluate("""async()=>{const r=[],s=n=>{for(let i=0;i<n;i++)baopaddy.step(.05)},v=baopaddy,G=v.G,w=t=>new Promise(f=>setTimeout(f,t));
     r.push((v.inside?'ok ':'SAI ')+'bước qua cửa vào nhà: '+(v.inside&&v.inside.items.length)+' món');
     const n0=G.rooms.home.length;v.me.x=-8+0.4;v.me.z=-12-0.4;v.me.ry=-Math.PI/2;v.step(.001);v.startFurn('f_ghe');const sp=v.furnSpot();v.placeFurn();
     r.push((G.rooms.home.length==n0+1?'ok ':'SAI ')+'đặt ghế trong nhà ('+sp.x+','+sp.z+')');
     v.me.x=-8;v.me.z=-12+0.6;v.cam({yaw:0,pitch:.6,dist:6});dispatchEvent(new KeyboardEvent('keydown',{code:'KeyS'}));for(let i=0;i<40&&v.inside;i++)s(1);dispatchEvent(new KeyboardEvent('keyup',{code:'KeyS'}));s(2);
     r.push((!v.inside&&v.me.up&&v.me.z>-10&&v.me.z<-8.5?'ok ':'SAI ')+'đi ra cửa, đứng trên hiên: '+v.me.x.toFixed(1)+','+v.me.z.toFixed(1));return r}"""))
    # tự ghép nhà: bấm đúng phím và ngắm bằng chuột như người chơi
    if not want: print(g.evaluate("""()=>{const r=[],v=baopaddy,G=v.G,me=v.me,q=x=>document.querySelector(x),s=n=>{for(let i=0;i<n;i++)v.step(.05)},W=2.6,ok=(c,t)=>r.push((c?'ok ':'SAI ')+t);
     const kd=c=>{dispatchEvent(new KeyboardEvent('keydown',{code:c,cancelable:true}));dispatchEvent(new KeyboardEvent('keyup',{code:c}))};
     document.querySelectorAll('.dlg').forEach(d=>d.hidden=true);me.up=false;G.wx=0;for(const k in G.res)G.res[k]=200;
     let P=null;for(let x=14;x<70&&!P;x+=2)for(let z=14;z<70&&!P;z+=2){let a=1;for(const i of [0,W])for(const j of [0,W,2*W])if(!v.freshSpot(x+i,z+j,0).ok)a=0;if(a)P=[x,z]}
     me.x=P[0]+1.3;me.z=P[1]+8;me.ry=Math.PI;v.cam({yaw:0,pitch:.5,dist:8});s(20);
     const aim=(x,y,z)=>{v.step(.45);v.camera.updateMatrixWorld();const p=me.x===undefined?0:v.camera.position.clone().set(x,y,z).project(v.camera);v.aim([p.x,p.y]);v.step(.001);return v.aimSpot()};
     kd('KeyB');q('#buildL [data-g=go]').click();ok(v.ghep&&v.ghep.k=='mong'&&q('#build').hidden&&getComputedStyle(q('#bar')).display=='none','B, chọn Nhà gỗ: vào chế độ ghép, cầm móng');
     const g0=G.res.go,d0=G.res.da;aim(P[0],v.H(...P),P[1]);kd('KeyE');const F=v.frames[v.frames.length-1];ok(F&&G.res.go==g0-2&&G.res.da==d0-1,'đặt móng đầu tiên, trừ 2 gỗ 1 đá');
     const bad=[],put=(key,kind,x,y,z,want)=>{kd(key);const a=aim(F.d.x+x,F.d.y+y,F.d.z+z);if(!a||a.k!=want||a.ok===false)bad.push(want+' ngắm ra '+(a&&a.k+' '+a.why));else kd('KeyE')};
     for(const [i,j] of [[1,0],[0,1],[1,1]])put('Digit1','mong',i*W,0,j*W,'f:'+i+','+j+',0');
     for(const i of [0,1]){put('Digit3','tuong',i*W,1.3,-W/2,'h:'+i+',0,0');put('Digit4','cuaso',-W/2,1.3,i*W,'v:0,'+i+',0');put('Digit4','cuaso',1.5*W,1.3,i*W,'v:2,'+i+',0')}
     put('Digit5','cua',0,1.3,1.5*W,'h:0,2,0');put('Digit3','tuong',W,1.3,1.5*W,'h:1,2,0');
     kd('Digit7');kd('KeyR');kd('KeyR');put('Digit7','thang',W,W*.45,0,'s:1,0,0');
     for(const [i,j] of [[0,0],[0,1],[1,1]])put('Digit6','san',i*W,W,j*W,'f:'+i+','+j+',1');
     ok(!bad.length&&Object.keys(F.d.p).length==16,'ngắm bằng chuột đặt đủ 16 mảnh '+bad.join('; '));
     const a6=aim(F.d.x+W,F.d.y+W,F.d.z);ok(a6&&(a6.k!='f:1,0,1'||a6.ok===false),'không cho lấp ô trên cầu thang');
     kd('Digit8');for(const [i,j] of [[0,0],[0,1]]){const a=aim(F.d.x+i*W,F.d.y+W+.7,F.d.z+j*W);if(a&&a.ok)kd('KeyE')}ok(F.d.p['r:0,0,1']&&F.d.p['r:0,1,1'],'lợp mái');
     kd('Digit0');for(const k of ['r:0,0,1','r:0,1,1'])v.detach(F,k,G.st);kd('Escape');s(1);ok(!v.ghep&&q('#set').hidden&&q('#buildTip').hidden&&getComputedStyle(q('#bar')).display!='none','Esc thôi ghép');
     const walk=(x,z,n=90)=>{let i=0;x+=F.d.x;z+=F.d.z;for(;i<n;i++){const a=x-me.x,b=z-me.z;if(Math.hypot(a,b)<.2)break;v.cam({yaw:Math.atan2(a,b)+Math.PI,pitch:.3,dist:7});dispatchEvent(new KeyboardEvent('keydown',{code:'KeyW'}));v.step(.033)}dispatchEvent(new KeyboardEvent('keyup',{code:'KeyW'}));s(3);return i<n};
     me.x=F.d.x+W;me.z=F.d.z+2*W+2;s(3);const w1=walk(W,W*.8,60);ok(!w1&&me.z-F.d.z>1.5*W,'tường chặn lại');
     me.x=F.d.x;me.z=F.d.z+1.5*W+2.5;s(3);const w2=walk(0,W);ok(w2&&me.on&&Math.abs(me.base-F.d.y)<.02&&v.under&&v.under.n==0,'qua cửa vào nhà, có mái che');
     const w3=walk(W,-W*.3)||1;me.x=F.d.x+W;me.z=F.d.z-W*.5+.45;s(1);
     const w4=walk(W,W)&&Math.abs(me.base-F.d.y-W)<.05;ok(w4&&!v.under,'đi cầu thang lên tầng trên: cao '+(me.base-F.d.y).toFixed(2));
     const w5=walk(0,W);me.vx=me.vz=0;dispatchEvent(new KeyboardEvent('keydown',{code:'KeyW'}));v.cam({yaw:Math.PI/2+0,pitch:.3,dist:7});let top=0;for(let i=0;i<60;i++){v.step(.033);top=Math.max(top,me.y)}dispatchEvent(new KeyboardEvent('keyup',{code:'KeyW'}));s(10);
     ok(w5&&!me.on&&top<F.d.y+W+.1&&Math.abs(me.y-v.H(me.x,me.z))<.05,'bước khỏi mép sàn thì rơi xuống đất');
     const n0=Object.keys(F.d.p).length;v.reFrames();const F2=v.frames.find(f=>f.d.x==F.d.x&&f.d.z==F.d.z);ok(F2&&Object.keys(F2.d.p).length==n0,'lưu rồi mở lại còn đủ '+n0+' mảnh');
     const sum=()=>G.res.go+G.res.da,b0=sum();v.startGhep('go','do');let n=0;while(v.frames.includes(F2)&&n++<40){const k=Object.keys(F2.d.p)[0];me.x=F2.d.x+W/2;me.z=F2.d.z+W;me.base=F2.d.y;me.on=true;v.aim(null);v.step(.45);const a=v.aimSpot();if(!a)break;v.putPiece()}
     ok(!v.frames.includes(F2)&&G.res.go==196&&G.res.da==200,'dỡ hết nhà, trả đủ nguyên liệu (trừ 4 gỗ của hai ô mái đã bỏ lúc thử): gỗ '+G.res.go+', đá '+G.res.da);v.endBuild();v.aim(null);return r}"""))
    # việc nhờ của dân làng, chợ phiên
    if not want or 'nho' in want or 'cho' in want: print(g.evaluate("""()=>{const v=baopaddy,G=v.G,me=v.me,q=s=>document.querySelector(s),r=[],s=n=>{for(let i=0;i<n;i++)v.step(.05)},ok=(b,t)=>r.push((b?'ok ':'SAI ')+t),shut=()=>document.querySelectorAll('.dlg').forEach(d=>d.hidden=true);
     shut();v.endBuild();if(v.inside)v.exitHouse();if(me.ride)v.ride();me.up=me.on=false;const d0=G.day,h0=G.h;G.wx=0;G.job={};
     const ids=Object.keys(v.JOBS),F=id=>v.folk.find(f=>f.v.id==id),pal=(id,ask)=>(G.vil[id]={met:1,pts:30,talk:0,gift:0,ask}),find=p=>{for(const id of ids)for(let i=0;i<v.JOBS[id].length;i++)if(p(v.JOBS[id][i]))return [id,i,v.JOBS[id][i]]};
     G.day=4;for(const id of ids)delete G.vil[id];
     // mang đồ: hỏi thăm bằng nút E, nhận, đủ đồ thì báo xong
     const [a,ai,A]=find(j=>j.need),fa=F(a);pal(a,ai);fa.w=99;for(const k in A.need)v.giveX(k,-v.haveX(k));me.x=fa.x;me.z=fa.z+1.1;me.ry=Math.PI;s(1);me.x=fa.x;me.z=fa.z+1.1;const c=v.ctx();c&&c.f();
     ok(c&&c.n.startsWith('Hỏi thăm')&&!q('#ask').hidden,'người cần giúp có nút Hỏi thăm, mở bảng nhờ việc: '+(c&&c.n));
     q('#askOk').click();s(2);ok(G.job[a]&&!q('#jobs').hidden&&q('#ask').hidden&&v.favor.mark(a)==0,'nhận việc thì hiện ở góc trái: '+q('#jobs').textContent);
     for(const [k,n] of Object.entries(A.need))v.giveX(k,n-v.haveX(k)>0?n:0);const x0=G.coin,h1=Object.entries(A.need).map(([k])=>v.haveX(k));const w=v.favor.mark(a),o=v.favor.meet(fa.v);
     ok(w==2&&o==A.ok&&G.coin==x0+A.r[0]&&!G.job[a]&&G.vil[a].ask==ai+1&&Object.entries(A.need).every(([k,n],i)=>v.haveX(k)==h1[i]-n),'đủ đồ thì giao, được quà: +'+(G.coin-x0)+' xu');
     // đưa đồ cho người khác
     const [b,bi,B]=find(j=>j.to);pal(b,bi);v.favor.meet(F(b).v);q('#askOk').click();const p=v.favor.parcel(B.to),x1=G.coin,t0=v.favor.targets().includes(B.to),o2=v.favor.meet(F(B.to).v);
     ok(p==b&&t0&&o2==B.ok&&G.coin==x1+B.r[0]&&!G.job[b],'đưa '+B.w+' tới tận tay người nhận');
     // làm việc ngoài đồng
     const [e,ei,E]=find(j=>j.ev);pal(e,ei);v.favor.meet(F(e).v);q('#askOk').click();for(let i=0;i<E.n-1;i++)v.favor.event(E.ev);const r0=v.favor.ready(e);v.favor.event(E.ev);const r1=v.favor.ready(e);v.favor.meet(F(e).v);ok(!r0&&r1&&!G.job[e],'việc phải làm đủ lần: '+E.w);
     // từ chối thì mai mới nhờ lại, nhận tối đa ba việc
     const L=ids.filter(i=>i!=a&&i!=b&&i!=e&&v.JOBS[i][0].h==0).slice(0,5);L.forEach(i=>pal(i,0));v.favor.meet(F(L[0]).v);q('#askNo').click();const n0=v.favor.offer(L[0]);G.day++;const n1=v.favor.offer(L[0]);
     for(const i of L.slice(1,4)){v.favor.meet(F(i).v);q('#askOk').click()}ok(!n0&&n1&&Object.keys(G.job).length==3&&!v.favor.offer(L[0]),'để mai thì mai nhờ lại, nhận cùng lúc ba việc');G.job={};v.favor.draw();shut();
     // chợ phiên
     for(const i of ids)G.vil[i]={met:1,pts:6,talk:0,gift:0,ask:9,ad:99};for(const f of v.folk)f.w=0;G.day=3;G.h=8.2;me.x=0;me.z=112.5;me.ry=0;for(let i=0;i<900&&!v.STALLS.every(q=>{const f=F(q.v);return f.slot=='cho'&&f.arr});i++){s(1);G.h=Math.min(G.h,11)}
     const at=v.STALLS.filter(q=>{const f=F(q.v);return f.slot=='cho'&&f.arr&&Math.hypot(f.x-q.x,f.z-q.z)<2.2});ok(v.market.isOpen()&&at.length==6,'phiên chợ: '+at.length+'/6 người ra ngồi sạp');
     const S=v.STALLS[0],dx=Math.sin(S.a),dz=Math.cos(S.a);me.x=S.x+dx*1.1;me.z=S.z+dz*1.1;me.ry=Math.atan2(-dx,-dz);s(2);const c2=v.ctx();c2&&c2.f();ok(c2&&c2.n.startsWith('Xem sạp')&&!q('#cho').hidden,'đứng trước sạp: '+(c2&&c2.n));
     G.coin=999;const [k,pr]=S.sell[0],h2=v.haveX(k);q('#choL [data-cho="0"]').click();ok(G.coin==999-pr&&v.haveX(k)==h2+1,'mua ở sạp: '+k+' giá '+pr);
     const wk=v.market.want(S);v.giveX(wk,12);v.market.open(S.v);const x3=G.coin,h3=v.haveX(wk);q('#choL [data-cho=want]').click();const g1=(G.coin-x3)/(h3-v.haveX(wk));ok(h3-v.haveX(wk)<=10&&g1>0&&q('#choL [data-cho=want]').disabled,'sạp thu mua '+wk+': '+(h3-v.haveX(wk))+' cái, '+g1+' xu một cái');shut();
     G.h=17.6;me.z=60;s(60);G.h=18.5;for(let i=0;i<200;i++)s(1);ok(!v.market.live()&&v.STALLS.every(q=>F(q.v).slot!='cho'&&v.villageCol),'tan chợ, ai về nhà nấy');G.day=d0;G.h=h0;s(2);return r}"""))
    # hang pha lê
    if not want or 'hang' in want: print(g.evaluate("""async()=>{const v=baopaddy,G=v.G,me=v.me,M=v.MOUTH,r=[],s=n=>{for(let i=0;i<n;i++)v.step(.05)},ok=(b,t)=>r.push((b?'ok ':'SAI ')+t),kd=(c,d)=>dispatchEvent(new KeyboardEvent(d?'keydown':'keyup',{code:c})),zz=t=>new Promise(q=>setTimeout(q,t)),say=c=>c&&c.n;
     document.querySelectorAll('.dlg').forEach(d=>d.hidden=true);v.endBuild();if(v.inside)v.exitHouse();if(me.ride)v.ride();me.up=me.on=false;G.h=10;G.wx=0;G.cave={n:{}};
     const at=(x,z,ry)=>{[me.x,me.z]=v.toW(x,z);me.ry=ry+v.inside.a;me.vx=me.vz=0;s(1)};
     me.x=M.x+Math.sin(M.a)*5;me.z=M.z+Math.cos(M.a)*5;v.cam({yaw:M.a,pitch:.3,dist:7});s(2);kd('KeyW',1);let n=0;for(;n<60&&!+document.querySelector('#fade').style.opacity;n++)s(1);kd('KeyW',0);await zz(800);s(2);
     ok(v.inside&&v.inside.cave&&me.y<-80&&G.cave.seen,'đi thẳng vào cửa hang: sau '+(n*.05).toFixed(1)+' giây, sâu '+Math.round(me.y)+' m');
     ok(!v.fall.visible,'trong hang không có lá rơi, tuyết rơi');v.save();ok(Math.hypot(G.p[0]-M.x,G.p[1]-M.z)<4,'lưu lúc trong hang thì lần sau đứng trước cửa hang');
     const N=v.NODES.find(q=>q.k=='pha'),p0=G.res.pha||0;v.pick(null);at(N.x+1,N.z,-Math.PI/2);const c0=say(v.ctx());v.pick(3);const c1=say(v.ctx());v.act();s(12);const c2=say(v.ctx());kd('KeyE',1);for(n=0;n<80&&N.on;n++)s(1);kd('KeyE',0);s(12);
     ok(/cuốc chim/.test(c0)&&c1=='Đập pha lê'&&/1\/3/.test(c2)&&!N.on&&G.res.pha>p0,'đập pha lê nhiều nhát: '+c0+' / '+c2+', +'+(G.res.pha-p0));
     const Q=v.NODES.find(q=>q.k=='nam');at(Q.x,Q.z+.8,Math.PI);const c3=say(v.ctx()),m0=G.prod.namsang||0;v.act();s(12);ok(c3=='Hái nấm sáng'&&G.prod.namsang==m0+1&&!Q.on,c3);
     const C=v.NODES.find(q=>q.k=='ruong'),x0=G.coin;at(C.x+.9,C.z+.5,-2);const c4=say(v.ctx());v.act();s(12);ok(G.coin==x0+150&&G.cave.ruong,c4+': +'+(G.coin-x0)+' xu');
     const A=v.SAOLA,p1=G.res.pha;at(A.x+1.4,A.z,-Math.PI/2);const c5=say(v.ctx());v.act();s(30);at(A.x+1.4,A.z,-Math.PI/2);v.act();s(30);ok(c5=='Vuốt ve sao la'&&G.res.pha==p1+1,c5+', mỗi ngày một viên pha lê');
     v.pick(4);at(v.LAKE.x-v.LAKE.r-.5,v.LAKE.z,Math.PI/2);const c6=say(v.ctx());v.act();s(12);if(me.fish)me.fish.ph='bite';const f0=(G.fishN.mu||0)+(G.fishN.phac||0);const c7=say(v.ctx());v.act();s(12);ok(c6=='Thả câu'&&c7=='Giật cần!'&&(G.fishN.mu||0)+(G.fishN.phac||0)==f0+1,'câu ở hồ ngầm được cá hang');
     let out=0,far=0;v.pick(null);at(0,4,0);for(let i=0;i<60;i++){v.cam({yaw:i*2.4});kd('KeyW',1);for(let j=0;j<22;j++){v.step(.05);if(!v.inside)break;const c=Math.cos(v.inside.a),w=Math.sin(v.inside.a),dx=me.x-v.inside.cx,dz=me.z-v.inside.cz,X=dx*c-dz*w,Z=dx*w+dz*c;if(Z>13){at(0,6,0);continue}if(v.caveField(X,.6,Z)>-.3)out++;far=Math.max(far,Math.hypot(X,Z))}}kd('KeyW',0);ok(!out&&far>8,'đi lung tung không lọt qua vách: xa nhất '+far.toFixed(0)+' m');
     v.leaveCave(true);s(2);const gy=Math.abs(me.y-v.H(me.x,me.z));G.day+=3;v.enterCave(true);ok(gy<.1&&N.on&&Q.on&&!C.on,'ba ngày sau pha lê, nấm mọc lại, rương thì không');G.day-=3;
     at(0,13.5,0);v.cam({yaw:v.inside.a+Math.PI});kd('KeyW',1);for(n=0;n<60&&!+document.querySelector('#fade').style.opacity;n++)s(1);kd('KeyW',0);await zz(800);s(2);ok(!v.inside&&Math.hypot(me.x-M.x,me.z-M.z)<4&&Math.abs(me.y-v.H(me.x,me.z))<.1,'đi ra cửa hang: về lại sườn núi');me.x=0;me.z=5;me.ry=Math.PI;v.cam({yaw:.3,pitch:.3,dist:7});return r}"""))
    # quặng, lò luyện, sáu bậc dụng cụ
    if not want or 'quang' in want: print(g.evaluate("""async()=>{const v=baopaddy,G=v.G,me=v.me,r=[],s=n=>{for(let i=0;i<n;i++)v.step(.05)},ok=(b,t)=>r.push((b?'ok ':'SAI ')+t),q=x=>document.querySelector(x),kd=(c,d)=>dispatchEvent(new KeyboardEvent(d?'keydown':'keyup',{code:c})),zz=t=>new Promise(q=>setTimeout(q,t)),say=c=>c&&c.n,
 shut=()=>document.querySelectorAll('.dlg').forEach(d=>d.hidden=true);
 shut();v.endBuild();if(v.inside)v.exitHouse();if(me.ride)v.ride();me.up=me.on=false;const K=['tool','res','gear','day','h','mines'],keep=JSON.stringify(K.map(k=>G[k])),tiles=JSON.stringify(G.tiles);G.h=10;G.wx=0;G.day=40;G.mines={};for(const k in G.tool)G.tool[k]=0;v.heroTools();
 const put=(x,z,ry=0)=>{me.x=x;me.z=z;me.ry=ry;me.vx=me.vz=me.jy=me.jv=0;me.base=v.H(x,z);s(1);me.x=x;me.z=z;me.ry=ry},
  // đứng cạnh một tảng đá quặng gần chỗ (X, Z) mà game cho đập đúng nó
  by=(k,X,Z,R=110)=>{v.terrain(X,Z,99);for(const p of v.solidsNear(X,Z,R)){if(p.kind!='rock'||p.cut)continue;const S=v.solidSrc(p.id);if(!S||v.oreOf(S.p.k)!=k)continue;for(let a=0;a<6.2;a+=.52){const x=p.x+Math.sin(a)*(p.r+.5),z=p.z+Math.cos(a)*(p.r+.5);if(v.hotAt(x,z)>0||Math.abs(v.H(x,z)-v.H(p.x,p.z))>1.2)continue;put(x,z,a+Math.PI);const c=v.ctx();if(c&&(c.chop===p.id||/cứng quá/.test(c.n)))return p}}return null},
  hits=()=>{const id=v.ctx()&&v.ctx().chop;let n=0;while(id&&n<14&&v.ctx()&&v.ctx().chop===id){v.act();n++;s(16)}return n},
  where={than:[-486,-400],dong:[-410,-12],quang:[60,-330],bac:[150,-505],kvang:[-478,378],hac:[-486,-400],hong:[-486,-400],luc:[250,412],lam:[150,-505],kim:[-486,-400]};
 v.pick(3);
 // cuốc gỗ chỉ đập được quặng mềm, phải đúng bậc mới đập nổi
 for(const k in where){const o=v.ORES[k];G.tool.pick=0;v.heroTools();const p=by(k,...where[k]);if(!p){r.push('SAI không thấy tảng '+k);continue}const c0=say(v.ctx());let t='';if(o.lv){G.tool.pick=o.lv-1;const a=v.ctx();v.act();s(12);t=!v.smash.has(p.id)&&!a.chop?'chặn đúng ('+a.n+')':'KHÔNG CHẶN '+a.n}G.tool.pick=o.lv;const g0=G.res[k]||0,n=hits();ok((G.res[k]||0)>g0&&v.cut.has(p.id)&&!t.startsWith('KHÔNG'),o.n+': '+n+' nhát, +'+((G.res[k]||0)-g0)+', '+t)}

 // nâng dụng cụ: thiếu đồ thì nút mờ, đủ đồ thì lên từng bậc tới kim cương
 for(const k in G.tool)G.tool[k]=0;for(const k in G.res)G.res[k]=0;v.heroTools();v.craft();const b0=q('#craftL [data-up=axe]');const dis=b0&&b0.disabled;b0&&b0.click();const same=G.tool.axe==0;
 const L=[];for(const k in G.tool)for(let t=1;t<6;t++){for(const m in v.UPNEED[t])G.res[m]=v.UPNEED[t][m];v.craft();const b=q('#craftL [data-up='+k+']');b&&b.click();L.push(G.tool[k]==t&&Object.keys(v.UPNEED[t]).every(m=>!G.res[m]))}
 ok(dis&&same&&L.length==25&&L.every(Boolean)&&!q('#craftL [data-up=axe]'),'nâng đủ 5 dụng cụ lên 5 bậc, trừ đúng nguyên liệu, hết bậc thì hết nút');shut();
 // lò luyện
 G.res.dong=4;G.res.than=1;G.res.tdong=0;v.cook('smelt');q('#cookL [data-c=tdong]').click();const x1=[G.res.dong,G.res.than,G.res.tdong].join();q('#cookL [data-c=tdong]').click();ok(x1=='2,0,1'&&G.res.tdong==1,'lò luyện: 2 quặng đồng + 1 than ra 1 thỏi, hết than thì thôi ['+x1+']');shut();
 // nhiệm vụ: luyện xong thỏi thứ ba thì nhảy qua luôn việc đã làm từ trước (nâng dụng cụ, đóng thuyền)
 {const q0=[G.q,G.qn],g0=G.gear,w=t=>new Promise(r=>setTimeout(r,t));G.gear={thung:1};G.q=v.QUEST.findIndex(q=>q[0]=='smelt');G.qn=2;G.res.dong=2;G.res.than=1;v.cook('smelt');q('#cookL [data-c=tdong]').click();shut();await w(1900);ok(v.QUEST[G.q][0]=='boat','nhiệm vụ: luyện xong thì qua việc kế, việc đã làm trước được tính ('+q('#qt').textContent+')');[G.q,G.qn]=q0;G.gear=g0}
 // rìu, cuốc chim: càng xịn càng ít nhát, nhanh hơn, được nhiều hơn
 const T=[];for(const t of [0,2,5]){G.tool.axe=G.tool.pick=t;v.heroTools();v.pick(2);let p=null;v.terrain(-3,30,99);for(const c of v.solidsNear(-3,30,90)){if(c.kind!='tree'||c.cut||c.sown)continue;const S=v.solidSrc(c.id);if(!S||S.p.k!='broad'||S.p.sc>1.3)continue;put(c.x,c.z-c.r-.5,0);if(v.ctx()&&v.ctx().chop===c.id){p=c;break}}const g0=G.res.go;let n=0,f=0;while(p&&f<600&&!v.cut.has(p.id)){if(!me.act){v.act();n++}v.step(.05);f++}s(6);T.push([n,+(f*.05).toFixed(1),G.res.go-g0])}
 ok(T[0][0]>T[1][0]&&T[1][0]>T[2][0]&&T[0][1]>T[2][1]*2.4,'chặt cây bằng rìu gỗ, sắt, kim cương [nhát, giây, gỗ]: '+JSON.stringify(T));
 // cuốc, bình tưới rộng hơn
 const sq=(t,k)=>{G.h=10;G.wx=0;G.tool.hoe=G.tool.can=t;v.heroTools();let n0=Object.values(G.tiles).filter(t=>t.t=='soil').length;v.pick(0);v.act();s(16);const n=Object.values(G.tiles).filter(t=>t.t=='soil').length-n0;G.water=80;v.pick(1);for(const p of v.pets)if(p.bud){p.x=me.x+12;p.z=me.z+12}const cn=(v.ctx()||{}).n;const w0=Object.values(G.tiles).filter(t=>t.t=='soil'&&t.w>0).length;v.act();s(16);return [n,Object.values(G.tiles).filter(t=>t.t=='soil'&&t.w>0).length-w0].concat(cn=='Tưới nước'?[]:[cn])};
 const A=[];for(const t of [0,2,5]){let hit=0;for(let x=-30;x<30&&!hit;x+=2)for(let z=4;z<50&&!hit;z+=2){G.tool.hoe=5;put(x*1.3,z*1.3,0);v.pick(0);const c=v.ctx(),n0=Object.keys(G.tiles).length;if(!c||c.n!='Cuốc đất')continue;let f=1;for(let a=-2;a<3&&f;a++)for(let b=0;b<5&&f;b++)if(G.tiles[(x+a)+','+(z+b)]||v.nearSolid((x+a)*1.3,(z+b)*1.3,1.2,['tree','rock','bamboo'])||v.nearStump((x+a)*1.3,(z+b)*1.3,1.2))f=0;if(f)hit=1}A.push(hit?sq(t):0)}
 ok(JSON.stringify(A)=='[[1,1],[3,3],[9,9]]','cuốc và tưới một lần được mấy ô (gỗ, sắt, kim cương): '+JSON.stringify(A));
 JSON.parse(keep).forEach((x,i)=>{G[K[i]]=x});for(const k of Object.keys(G.tiles))if(!(k in JSON.parse(tiles))){delete G.tiles[k];v.draw(k)}v.heroTools();v.pick(0);put(0,5,Math.PI);return r}"""))
    # năm hầm mỏ: đi bộ vào, đập hết quặng, mở rương, đi lung tung, đi ra
    if not want or 'mo' in want: print(g.evaluate("""async()=>{const v=baopaddy,G=v.G,me=v.me,r=[],s=n=>{for(let i=0;i<n;i++)v.step(.05)},ok=(b,t)=>r.push((b?'ok ':'SAI ')+t),kd=(c,d)=>dispatchEvent(new KeyboardEvent(d?'keydown':'keyup',{code:c})),zz=t=>new Promise(q=>setTimeout(q,t)),say=c=>c&&c.n;
 document.querySelectorAll('.dlg').forEach(d=>d.hidden=true);v.endBuild();if(v.inside)v.exitHouse();if(me.ride)v.ride();me.up=me.on=false;const K=['tool','res','day','h','mines'],keep=JSON.stringify(K.map(k=>G[k]));G.h=10;G.wx=0;G.day=40;G.mines={};
 for(const M of v.MINES){
  const n0=M.n+': ',mx=M.x+Math.sin(M.a)*6,mz=M.z+Math.cos(M.a)*6;G.tool.pick=0;
  v.terrain(M.x,M.z,99);me.x=mx;me.z=mz;me.base=v.H(mx,mz);me.vx=me.vz=0;v.cam({yaw:M.a,pitch:.3,dist:7});s(2);kd('KeyW',1);let n=0;for(;n<80&&!+document.querySelector('#fade').style.opacity;n++)s(1);kd('KeyW',0);await zz(800);s(2);
  const c=v.inside&&v.cavOf(M.k);if(!(v.inside&&v.inside.key==M.k)){ok(0,n0+'không vào được, đứng ở '+[me.x-M.x,me.z-M.z].map(a=>a.toFixed(1)));v.enterCave(true,null,M.k)}
  const C=v.cavOf(M.k),at=(x,z,ry)=>{[me.x,me.z]=v.toW(x,z);me.ry=ry+v.inside.a;me.vx=me.vz=0;s(1)};
  // mỗi mỏ: có chỗ đứng để đập, đúng tên, đủ bậc mới đập được
  let bad=[],kinds={},got=0,spots=[];const ores0={...G.res};v.pick(3);
  for(const N of C.NODES){if(N.k=='ruong')continue;kinds[N.k]=(kinds[N.k]||0)+1;G.tool.pick=5;let t=null;for(let a=0;a<6.2&&!t;a+=.4){const x=N.x+Math.sin(a)*1.15,z=N.z+Math.cos(a)*1.15;if(C.field(x,.6,z)>-.35)continue;at(x,z,a+Math.PI);const q=v.ctx();if(q&&(q.chop=='hang:'+N.id||N.k=='nam'&&q.n=='Hái nấm sáng'))t=q}if(t)spots.push([me.x,me.z]);if(!t){bad.push(N.k+N.id);continue}let m=0;while(N.on&&m++<9){v.act();s(16)}if(!N.on)got++;else bad.push('kẹt '+N.k)}
  const gain=Object.keys(G.res).filter(k=>G.res[k]>(ores0[k]||0)).map(k=>k+' +'+(G.res[k]-(ores0[k]||0)));
  ok(!bad.length&&got,n0+got+' mỏ '+JSON.stringify(kinds)+', được '+gain.join(', ')+(bad.length?' KẸT '+bad:''));
  const R=C.NODES.find(q=>q.k=='ruong');let o=null;for(let a=0;a<6.2&&!o;a+=.4){at(R.x+Math.sin(a)*1.05,R.z+Math.cos(a)*1.05,a+Math.PI);const q=v.ctx();if(q&&q.n=='Mở rương cổ')o=q}const x0=G.coin;if(o){v.act();s(12)}ok(o&&G.coin>x0&&G.mines[M.k]&&G.mines[M.k].ruong,n0+'rương +'+(G.coin-x0)+' xu');
  // đi lung tung không lọt vách
  let out=0,far=0;v.pick(null);at(0,4,0);for(let i=0;i<48;i++){if(i%3==0)[me.x,me.z]=spots[(i/3)%spots.length];v.cam({yaw:i*2.4});kd('KeyW',1);for(let j=0;j<26;j++){v.step(.05);if(!v.inside)break;const c=Math.cos(v.inside.a),w=Math.sin(v.inside.a),dx=me.x-v.inside.cx,dz=me.z-v.inside.cz,X=dx*c-dz*w,Z=dx*w+dz*c;if(Z>13){at(0,6,0);continue}if(C.field(X,.6,Z)>-.2)out++;far=Math.max(far,Math.hypot(X,Z))}}kd('KeyW',0);
  // đi ra cửa
  at(0,13.5,0);v.cam({yaw:v.inside.a+Math.PI});kd('KeyW',1);for(n=0;n<60&&!+document.querySelector('#fade').style.opacity;n++)s(1);kd('KeyW',0);await zz(800);s(2);const gy=Math.abs(me.y-v.H(me.x,me.z)),d=Math.hypot(me.x-M.x,me.z-M.z);ok(!out&&far>9&&!v.inside&&d<5&&gy<.3,n0+'không lọt vách (xa '+far.toFixed(0)+' m'+(out?', LỌT '+out:'')+'), đi ra đứng cách cửa '+d.toFixed(1)+' m, hụt '+gy.toFixed(2));
  s(60);ok(!v.inside,n0+'ra rồi không bị hút vào lại');
 }
 const M=v.MINES[0];G.day+=3;v.enterCave(true,null,M.k);ok(v.cavOf(M.k).NODES.every(q=>q.on==(q.k!='ruong')),'ba ngày sau quặng mọc lại, rương thì không');v.leaveCave(true);s(2);
 JSON.parse(keep).forEach((x,i)=>{G[K[i]]=x});v.heroTools();v.pick(0);me.x=0;me.z=5;me.ry=Math.PI;me.base=v.H(0,5);v.cam({yaw:.3,pitch:.3,dist:7});s(1);return r}"""))
    # vũ khí, áo giáp, quái vật, bộ lạc, đàn tế, rương bí mật
    if not want or 'quai' in want: print(g.evaluate("""async()=>{const v=baopaddy,G=v.G,me=v.me,r=[],s=(n,d=.05)=>{for(let i=0;i<n;i++)v.step(d)},ok=(b,t)=>r.push((b?'ok ':'SAI ')+t),q=x=>document.querySelector(x),kd=(c,d)=>dispatchEvent(new KeyboardEvent(d?'keydown':'keyup',{code:c})),key=c=>{kd(c,1);kd(c,0)},shut=()=>document.querySelectorAll('.dlg').forEach(d=>d.hidden=true);
 shut();v.endBuild();if(v.inside)v.exitHouse();if(me.ride)v.ride();v.travel.quit();me.up=me.on=false;me.swim=false;
 const K=['res','prod','day','h','wx','sea','arm','gp','wk','kham','hp','hg','quai','mob','camp','boss','dan','rg','dem','coin','hq','q','qn','seen','vseen','look','mines'],keep=JSON.stringify(K.map(k=>G[k]));
 const put=(x,z,ry=0)=>{me.x=x;me.z=z;me.ry=ry;me.vx=me.vz=me.jy=me.jv=me.kx=me.kz=0;me.atk=me.roll=me.down=null;me.inv=0;me.on=me.up=false;me.base=me.y=v.H(x,z);v.mobs.clear();v.terrain(x,z,99);s(1);v.mobs.clear();me.x=x;me.z=z;me.ry=ry};
 const day=()=>{G.h=10;G.wx=0;G.sea=0;G.hp=100;G.quai=0};day();G.hq=1;G.day=50;G.boss={};G.mob={};G.camp={};G.dan={};G.kham={};G.rg={};G.hg=1;
 G.arm={kiem:0,giao:-1,chuy:-1,cung:-1};G.gp={mu:-1,ao:-1,quan:-1,giay:-1};G.wk='kiem';v.gearLook();
 // phím 0 cầm, bấm lại thì cất; món đang cầm hiện đúng trên tay
 const shown=()=>v.hero.hold.children.filter(m=>m.visible).map(m=>m.name).join();
 put(-196,-196);v.pick(null);key('Digit0');const a0=v.sel+shown();key('Digit0');const a1=v.sel+shown();ok(a0==v.VK+'kiem'&&a1=='-1','phím 0 cầm kiếm, bấm lại thì tay không: '+a0+' '+a1);
 // làm đủ bốn vũ khí, bốn món giáp, sáu bậc
 for(const k in G.res)G.res[k]=0;v.craft();const dis=q('#craftL [data-war=giao]').disabled&&q('#craftL [data-war=mu]').disabled,L=[];
 for(const [B,o] of [['arm',v.ARMS],['gp',v.GIAP]])for(const k in o)for(let t=G[B][k]+1;t<6;t++){const N=B=='arm'?v.ARMNEED[t]:v.giapNeed(k,t);for(const m in N)G.res[m]=N[m];v.craft();const b=q('#craftL [data-war='+k+']');b&&b.click();L.push(G[B][k]==t&&Object.keys(N).every(m=>!G.res[m]))}
 ok(dis&&L.length==47&&L.every(Boolean)&&!q('#craftL [data-war]'),'làm đủ 4 vũ khí, 4 món giáp tới kim cương, trừ đúng nguyên liệu ('+L.filter(Boolean).length+'/47)');
 for(const h of ['lua','bang','sam','moc']){const N=v.HONNEED(h);for(const m in N)G.res[m]=N[m];v.craft();q('#craftL [data-hon='+h+']').click()}ok(G.kham.kiem=='moc','khảm được bốn loại tim, còn lại '+G.kham.kiem);shut();
 ok(G.look.gi=='5555','áo giáp kim cương hiện trên người: '+G.look.gi);
 const dmg=g=>{G.gp={mu:g,ao:g,quan:g,giay:g};let t=0;for(let i=0;i<30;i++){G.hp=100;me.inv=0;me.down=null;v.fight.hurt(30,me.x+1,me.z);t+=100-G.hp}me.kx=me.kz=0;return Math.round(t/30)};const D=[-1,0,1,2,3,4,5].map(dmg);ok(D.every((x,i)=>!i||x<D[i-1])&&D[6]<D[0]*.5,'đòn 30 máu, mặc giáp từng bậc chỉ mất: '+D);
 // đánh: mỗi loại quái đều hạ được, rơi đồ, ghi sổ
 day();G.kham={};const fightOne=(key,wk,t=4,e={})=>{put(-196,-196,.6);G.arm={kiem:t,giao:t,chuy:t,cung:t};G.gp={mu:t,ao:t,quan:t,giay:t};G.wk=wk;G.hp=100;v.gearLook();v.pick(v.VK);const m=v.mobs.spawn(key,me.x+2.5,me.z+3,{up:1,st:'duoi',ang:1,...e});let n=0;while(m.hp>0&&!me.down&&n++<1400){const dx=m.x-me.x,dz=m.z-me.z,d=Math.hypot(dx,dz)-m.r;v.cam({yaw:Math.atan2(-dx,-dz)});kd('KeyW',d>(wk=='cung'?8:1.1)?1:0);if(d<(wk=='cung'?12:1.8))v.fight.attack();if(G.hp<40)G.hp=100;s(1,.04)}kd('KeyW',0);return m.hp<=0};
 const bad=[],W=['kiem','giao','chuy','cung'];let wi=0;for(const k in v.QUAI){const D=v.QUAI[k];if(D.khi=='dem'||D.khi=='khuya'||D.khi=='ram')G.h=23;else G.h=10;G.wx=D.khi=='mua'?1:0;G.sea=D.khi=='tuyet'?3:0;G.day=49;G.dem={d:49,cay:20,mo:20,xong:{}};const c0=G.coin,key=k=='thach'?'thach:0':k;if(!fightOne(key,W[wi++%4],D.boss?5:4)||!G.mob[k]||G.coin<=c0)bad.push(k);s(10);G.boss={}}
 ok(!bad.length,'hạ được cả '+Object.keys(v.QUAI).length+' loại quái bằng bốn loại vũ khí, có xu và ghi sổ'+(bad.length?': KẸT '+bad:''));day();G.day=50;
 // né, ăn, tự rút vũ khí, xỉu
 put(-196,-196);v.pick(v.VK);G.gp={mu:-1,ao:-1,quan:-1,giay:-1};v.gearLook();G.hp=60;s(20);key('KeyQ');s(2);const h0=G.hp;v.fight.hurt(30,me.x+1,me.z);ok(me.roll&&G.hp>=h0,'đang lộn né thì không mất máu');s(20);
 for(const k in G.prod)G.prod[k]=0;G.prod.dau=2;const h1=G.hp;key('KeyH');s(20);const h2=G.hp;ok(h2>h1&&G.prod.dau==1,'phím H ăn quả dâu: '+Math.round(h1)+' lên '+Math.round(h2)+' máu');G.prod.dau=0;s(20);key('KeyH');
 v.pick(0);put(-196,-196,0);v.mobs.spawn('thach:0',me.x,me.z+1.6,{up:1,st:'duoi',ang:1});v.mobs.list()[0].gcd=9;s(1);v.act();ok(v.sel==v.VK&&me.atk,'đang cầm cuốc mà quái tới sát thì E rút vũ khí đánh luôn');s(30);
 put(-196,-196);G.coin=500;G.hp=5;v.fight.hurt(50,me.x+1,me.z);const dn=!!me.down;s(70);ok(dn&&!me.down&&Math.hypot(me.x,me.z-5)<2&&G.hp>=49&&G.coin==450,'hết máu thì xỉu, tỉnh dậy ở nhà, mất 50 xu: '+[Math.round(G.hp),G.coin]);
 // quái không bén mảng vào vườn và làng
 {let n=0,B={};for(const [x,z] of [[0,5],...v.VILLAGES.map(V=>[V.x,V.z])]){put(x,z);for(let i=0;i<80;i++)v.mobs.director();for(const m of v.mobs.all)if(Math.hypot(m.x,m.z)<76)n++}ok(!n,'quanh vườn nhà không có quái')}
 // con nào có điều kiện thì đúng lúc mới ra
 {const t=(k,b,...S)=>S.map(f=>{day();G.day=50;G.dem={d:50,cay:0,mo:0,xong:{}};f();return v.mobs.okNow(k,b)?1:0}).join('');const X={matroi:t('matroi',7,()=>G.h=10,()=>G.h=23),bunhin:t('bunhin',8,()=>G.h=20,()=>G.h=23),cocsam:t('cocsam',7,()=>0,()=>G.wx=1),nguoituyet:t('nguoituyet',4,()=>0,()=>G.sea=3),holy:t('holy',2,()=>G.h=23,()=>{G.h=23;G.day=56}),moctinh:t('moctinh',2,()=>G.dem.cay=7,()=>G.dem.cay=8),thachnhan:t('thachnhan',4,()=>G.dem.mo=11,()=>G.dem.mo=12),heo:t('heo',2,()=>G.h=10,()=>G.h=23)};ok(Object.entries(X).every(([k,x])=>x==(k=='heo'?'11':'01')),'chỉ ra đúng lúc: '+JSON.stringify(X));day();G.day=50}
 // đi khắp nơi, đủ ngày đêm mưa nắng: loại nào cũng gặp được
 {const S=new Set(),spots=[[-196,-196],[-196,-120],[0,-200],[150,-505],[-540,120],[-430,470],[176,290],[300,-40],[150,412],[-486,-400],[-470,-318],[60,-560],[-200,40],[120,200],[-120,220],[220,-160],[-300,160],[0,240]];for(const [h,wx,sea] of [[10,0,0],[23,0,0],[10,1,0],[10,0,3]])for(const [x,z] of spots){put(x,z);G.h=h;G.wx=wx;G.sea=sea;G.day=56;G.dem={d:56,cay:9,mo:13,xong:{}};for(let i=0;i<30;i++){v.mobs.director();for(const m of v.mobs.all)S.add(m.k);if(i%5==4)v.mobs.clear()}}
  day();G.day=50;G.dem={d:50,cay:0,mo:0,xong:{}};for(const M of v.MINES){v.enterCave(true,null,M.k);v.mobs.clear();for(let i=0;i<40;i++){v.mobs.director();for(const m of v.mobs.all)S.add(m.k);if(i%6==5)v.mobs.clear()}v.leaveCave(true)}s(2);const miss=Object.keys(v.QUAI).filter(k=>!v.QUAI[k].boss&&!S.has(k));ok(!miss.length,'đi khắp nơi gặp đủ '+(Object.keys(v.QUAI).length-4)+' loại'+(miss.length?': THIẾU '+miss:''))}
 // cài đặt: hiền thì không đuổi, tắt thì biến mất
 put(-196,-196);G.quai=1;let m1=v.mobs.spawn('heo',me.x+3,me.z+3,{up:1});s(40);const hien=!m1.ang;v.mobs.hurt(m1,{d:5,k:'kiem'});s(4);const giu=m1.ang;G.quai=2;s(60);ok(hien&&giu&&!v.mobs.all.length,'Cài đặt: Hiền thì chỉ đánh lại, Tắt thì không còn con nào');day();
 // bảy trại: đủ quân, hàng rào chắn, hạ tù trưởng mở rương, hai ngày sau dựng lại
 {const bad=[];let got=0;for(const k in v.TOC){const T=v.TOC[k],o=v.camps,P=(X,Z)=>o.loc(k,X,Z);G.day=50;put(...P(0,T.R+6),T.a+Math.PI);for(let i=0;i<30;i++)s(1);const n=v.mobs.camp(k).length,want=T.q[0]+T.q[1]+T.q[2]+1;if(n!=want)bad.push(k+' quân '+n+'/'+want);
   const c=v.campCol(...P(T.R,0),.34);if(Math.hypot(c[0]-T.x,c[1]-T.z)<T.R+.3&&Math.hypot(c[0]-T.x,c[1]-T.z)>T.R-.3)bad.push(k+' rào');
   const Y=o.lay(k),near=p=>{put(...P(p[0],p[1]+1.3),T.a+Math.PI);s(1);return v.ctx()};v.mobs.clear();v.pick(null);G.quai=2;
   let c1=near(Y.chest);if(!c1||!/khóa/.test(c1.n))bad.push(k+' rương phải khóa: '+(c1&&c1.n));const tv=G.res.tinvat||0;let c2=near(Y.thung[0]);if(!c2||!/Lục/.test(c2.n))bad.push(k+' thùng: '+(c2&&c2.n));else{const x=G.coin;v.act();s(16);c2=near(Y.thung[0]);if(G.coin<=x||!/trống/.test(c2&&c2.n))bad.push(k+' lục thùng')}
   G.quai=0;put(...P(0,0));G.arm.kiem=5;const b=v.mobs.spawn(k+':truong',...P(0,1),{camp:k,up:1});v.mobs.hurt(b,{d:9999,k:'kiem'});s(2);G.quai=2;v.mobs.clear();
   c1=near(Y.chest);if(!c1||!/Mở rương/.test(c1.n))bad.push(k+' mở rương: '+(c1&&c1.n));else{const x=G.coin;v.act();s(16);if(G.coin>x&&G.res.tinvat>tv)got++}G.quai=0;
   put(...P(0,T.R+6));s(30);const away=v.mobs.camp(k).length;G.day=52;s(30);if(away||!v.mobs.camp(k).length)bad.push(k+' dựng lại '+away+' '+v.mobs.camp(k).length)}
  ok(!bad.length&&got==7,'bảy trại bộ lạc: đủ quân, rào chắn, rương khóa tới khi hạ tù trưởng, hai ngày sau dựng lại'+(bad.length?' SAI '+bad.join('; '):''));G.day=50}
 // bốn đàn tế
 {const bad=[];G.boss={};for(const k in v.DAN){const D=v.DAN[k];day();G.h=D.dem?10:12;for(const m in D.need)G.res[m]=0;const at=()=>{put(D.x+Math.sin(D.a)*2.9,D.z+Math.cos(D.a)*2.9,D.a+Math.PI);s(1);return v.ctx()};v.pick(null);let c=at();if(!c||!/chờ trời tối|lễ vật/.test(c.n))bad.push(k+' 1 '+(c&&c.n));if(D.dem)G.h=21;for(const m in D.need)G.res[m]=D.need[m];c=at();if(!c||!/Dâng lễ/.test(c.n)){bad.push(k+' 2 '+(c&&c.n));continue}v.act();s(40);const b=v.mobs.list().find(m=>m.k==k);if(!b||Object.keys(D.need).some(m=>G.res[m])||q('#boss').hidden){bad.push(k+' không hiện trùm');continue}
   const hp=v.fight.maxHp();G.gp={mu:-1,ao:-1,quan:-1,giay:-1};for(let i=0;i<9&&b.hp>0;i++)v.mobs.hurt(b,{d:999,k:'chuy'});s(40);if(v.fight.maxHp()!=hp+10||!G.boss[k]||Object.values(G.gp).concat(Object.values(G.arm)).every(t=>t<0))bad.push(k+' thưởng')}
  ok(!bad.length,'bốn đàn tế: thiếu lễ vật thì không gọi được, đủ thì trùm hiện, hạ xong thêm máu và có đồ'+(bad.length?' SAI '+bad.join('; '):''))}
 // rương bí mật
 {day();let mn=99,S=new Set(),bad=[];for(let d=1;d<60;d++){const L=v.chestsOf(d);mn=Math.min(mn,L.length);for(const c of L){S.add(c.i);}}for(const h of v.HIDE){if(!v.dryAt(h[0],h[1])&&v.H(h[0],h[1])<.2)bad.push(h)}G.day=77;G.rg={};G.h=10;const L=v.secret.list(),c=L.find(q=>v.secret.on(q)),night=v.chestsOf(77).concat(v.chestsOf(78),v.chestsOf(79)).filter(q=>q.khi).length;
  v.pick(null);let o=null;for(let a=0;a<6.2&&!o;a+=.5){put(c.x+Math.sin(a)*1.3,c.z+Math.cos(a)*1.3,a+Math.PI);s(12);o=v.ctx()&&/^Mở rương/.test(v.ctx().n)?v.ctx():null}const x=G.coin;if(o){v.act();s(80)}const gone=!v.secret.list().some(q=>q.i==c.i);G.day=78;
  ok(mn>=8&&S.size>50&&!bad.length&&o&&G.coin>x&&gone&&G.rg.n==1&&night,'rương bí mật: ít nhất '+mn+' chỗ mỗi ngày trong '+S.size+' chỗ giấu, mở được ('+(o&&o.n)+'), mở rồi thì mất, có cái chờ đêm hoặc mưa')}
 // bản lưu cũ chưa có phần này
 {v.setup({});const z=JSON.stringify([v.G.arm,v.G.gp,v.G.hp,v.G.wk]);v.setup({arm:{kiem:99,giao:'x'},gp:{mu:-7},hp:1e9,wk:'zzz'});ok(z.includes('"kiem":0')&&z.includes('"mu":-1')&&v.G.arm.kiem==5&&v.G.hp<=100&&v.G.wk=='kiem','bản lưu cũ hoặc hỏng vẫn mở được');v.setup(G)}
 const g=v.G;JSON.parse(keep).forEach((x,i)=>{g[K[i]]=x});v.rebuildHero();v.gearLook();v.pick(0);put(0,5,Math.PI);v.mobs.clear();s(1);return r}"""))
    # thanh công cụ: kéo đổi chỗ, cất vào gùi, lấy ra lại
    if not want or 'thanh' in want:
        r=g.evaluate("""async()=>{const v=baopaddy,r=[],ok=(b,t)=>r.push((b?'ok ':'SAI ')+t),q=x=>document.querySelector(x),key=c=>{dispatchEvent(new KeyboardEvent('keydown',{code:c}));dispatchEvent(new KeyboardEvent('keyup',{code:c}))},bar=()=>v.G.bar.join(),now=()=>[...document.querySelectorAll('#bar>button')].map(b=>b.className.includes('trong')?'_':b.title).length;
 document.querySelectorAll('.dlg').forEach(d=>d.hidden=true);v.endBuild();if(v.inside)v.exitHouse();if(v.me.ride)v.ride();v.travel.quit();const q0=v.G.q,B0=[...v.G.bar];v.pick(null);v.bag();
 const mid=e=>{const b=e.getBoundingClientRect();return [b.x+b.width/2,b.y+b.height/2]},drag=async(a,b)=>{q(b).scrollIntoView({block:'nearest'});const A=q(a),[x,y]=mid(A),[X,Y]=mid(q(b)),e=(n,t,x,y)=>t.dispatchEvent(new PointerEvent(n,{bubbles:true,pointerId:7,button:0,clientX:x,clientY:y}));e('pointerdown',A,x,y);e('pointermove',A,(x+X)/2,(y+Y)/2);const g=!!q('.keoG');e('pointermove',A,X,Y);e('pointerup',A,X,Y);await new Promise(k=>setTimeout(k,90));return g&&!q('.keoG')};
 const g1=await drag('#bagBar [data-b="0"]','#bagBar [data-b="2"]');ok(g1&&bar()=='axe,can,hoe,pick,rod,lua,bi,bao,den,vk','kéo ô 1 sang ô 3 thì hai món đổi chỗ');
 await drag('#bagBar [data-keo=rod]','#bagGrid');await drag('#bagBar [data-keo=vk]','#bagGrid');ok(bar()=='axe,can,hoe,pick,,lua,bi,bao,den,'&&q('#bagGrid [data-keo=rod]')&&q('#bagGrid [data-keo=vk]')&&!q('#bag').hidden,'kéo lên gùi thì cất, ô thành trống, món nằm trong gùi');
 await drag('#bagGrid [data-keo=rod]','#bagBar [data-b="0"]');ok(bar()=='rod,can,hoe,pick,,lua,bi,bao,den,'&&q('#bagGrid [data-keo=axe]'),'kéo từ gùi xuống ô đang có món: món cũ về gùi');
 q('#bagGrid [data-keo=axe]').click();q('#bagBar [data-b="4"]').click();ok(bar()=='rod,can,hoe,pick,axe,lua,bi,bao,den,','chọn món trong gùi rồi bấm ô trống thì đặt vào');
 q('#bagInfo [data-doi="-1"]').click();key('Digit0');ok(bar()=='rod,can,hoe,,pick,lua,bi,bao,den,axe','nút dời trái và bấm phím số trong gùi: '+bar());
 q('#bag').hidden=true;v.pick(null);key('Digit3');const a=v.sel;key('Digit4');const b=v.sel;key('Digit0');const c=v.sel;key('BracketRight');const d=v.sel;ok(a==0&&b==-1&&c==2&&d==4&&document.querySelectorAll('#bar>button').length==10&&now()==10,'phím số theo chỗ mới, ô trống là tay không, ] vòng về đầu: '+[a,b,c,d]);
 v.G.q=9;v.setBar(v.G.bar);const t1=q('#qt').textContent;v.setBar(v.G.bar.map(k=>k=='axe'?'':k));const t2=q('#qt').textContent;ok(/phím 0/.test(t1)&&/trong gùi/.test(t2)&&v.sel==4,'câu nhắc việc chỉ đúng phím: '+t1+' / '+t2);
 const s0=JSON.parse(JSON.stringify(v.G));v.setup(s0);const k1=bar();v.setup({...s0,bar:['hoe','hoe','xyz',5]});const k2=bar();v.setup({...s0,bar:undefined});const k3=bar();ok(k1=='rod,can,hoe,,pick,lua,bi,bao,den,'&&k2=='hoe,,,,,,,,,'&&k3=='hoe,can,axe,pick,rod,lua,bi,bao,den,vk','lưu lại cách xếp, bản lưu cũ hoặc hỏng vẫn mở được');
 v.bag();v.setBar(['vk','','','','','','','','','']);v.bag();q('#barReset').click();ok(bar()=='hoe,can,axe,pick,rod,lua,bi,bao,den,vk'&&q('#barReset').hidden,'nút Xếp như cũ');q('#bag').hidden=true;v.G.q=q0;v.setBar(B0);v.pick(0);for(let i=0;i<3;i++)v.step(.05);return r}""")
        print(r)
    # bốn thanh: máu, thức ăn, nước uống, sức bền
    if not want or 'doi' in want: print(g.evaluate("""async()=>{const v=baopaddy,G=v.G,me=v.me,N=G.need,r=[],s=(n,d=.05)=>{for(let i=0;i<n;i++)v.step(d)},ok=(b,t)=>r.push((b?'ok ':'SAI ')+t),q=x=>document.querySelector(x),kd=(c,d)=>dispatchEvent(new KeyboardEvent(d?'keydown':'keyup',{code:c})),key=c=>{kd(c,1);kd(c,0)},R=Math.round;
 document.querySelectorAll('.dlg').forEach(d=>d.hidden=true);v.endBuild();if(v.inside)v.exitHouse();if(me.ride)v.ride();v.travel.quit();me.swim=false;v.cam({fp:0});
 const K=['prod','day','h','wx','sea','hp','quai','water','bau','sinh','coin','q','qn'],keep=JSON.stringify(K.map(k=>G[k])),full=()=>Object.assign(G.need,{an:100,uong:100,ben:100});
 const put=(x,z,ry=0)=>{me.x=x;me.z=z;me.ry=ry;me.vx=me.vz=me.jy=me.jv=0;me.act=null;me.on=me.up=false;me.base=me.y=v.H(x,z);v.terrain(x,z,99);s(2);me.x=x;me.z=z;me.ry=ry};
 G.quai=2;G.sinh=0;G.h=9;G.wx=0;G.sea=2;G.bau=5;full();v.pick(null);put(0,5,Math.PI);s(5);
 const bars=()=>['#hp','#v_an','#v_uong','#v_ben'].map(k=>q(k).getBoundingClientRect());
 ok(bars().every(b=>b.width>60&&b.height>10)&&bars().every((b,i,L)=>!i||b.left>L[i-1].right-2),'bốn thanh máu, thức ăn, nước uống, sức bền hiện thành một hàng');
 // tụt dần theo giờ chơi
 s(600);const a1=100-G.need.an,u1=100-G.need.uong;ok(a1>3&&a1<9&&u1>a1&&u1<12,'ba mươi giây: thức ăn tụt '+a1.toFixed(1)+', nước tụt '+u1.toFixed(1));
 // chạy tới hết sức, nghỉ thì hồi
 full();put(0,60,0);v.cam({yaw:0});kd('KeyS',1);kd('ShiftLeft',1);let n=0;while(v.needs.canRun()&&n<900){s(1);n++}const vmax=Math.hypot(me.vx,me.vz);s(12);const vm=Math.hypot(me.vx,me.vz);kd('KeyS',0);kd('ShiftLeft',0);let m=0;while(G.need.ben<99&&m<900){s(1);m++}
 ok(n>200&&n<500&&vmax>5.5&&vm<4.6&&m<200&&v.needs.canRun(),'chạy '+R(n*.05)+' giây thì mệt, phải đi bộ, nghỉ '+R(m*.05)+' giây là khỏe lại');
 full();put(0,5);v.jump();s(4);const j=G.need.ben;s(40);v.pick(v.VK);key('KeyQ');const ro=!!me.roll,b2=G.need.ben;s(20);G.need.ben=0;v.needs.spend(1);s(1);key('KeyQ');ok(j<99&&ro&&b2<95&&!me.roll,'nhảy, né tốn sức; hết sức thì không né được');full();s(80);v.pick(null);
 // uống ở ao: nút E, bầu nước đầy theo
 put(14.5-6.3,7,Math.PI/2);G.need.uong=30;G.bau=1;s(1);const c=v.ctx();v.act();s(40);ok(c&&c.n=='Uống nước'&&G.need.uong>95&&G.bau==5&&!v.ctx()?.n?.includes('Uống'),'đứng cạnh ao đang khát thì E là Uống nước, bầu nước đầy theo');
 v.pick(1);G.water=3;G.need.uong=50;s(1);const d=v.ctx();ok(/^Múc nước/.test(d.n)&&d.alt&&d.alt.n=='Uống nước','cầm bình: E múc nước, F uống');v.pick(null);
 const w=v.WELLS[0];let uw=0;for(let a=0;a<6.3;a+=.8)uw+=(me.x=w.x+Math.sin(a)*1.8,me.z=w.z+Math.cos(a)*1.8,v.waterNear()==1);ok(v.WELLS.length>1&&uw>6,'uống được ở giếng làng');
 // bầu nước, nước biển
 put(0,5);G.need.uong=20;G.bau=2;key('KeyN');s(10);const g1=v.hero.hold.children.length;s(40);const g2=v.hero.hold.children.length;key('KeyN');s(50);const u3=G.need.uong;key('KeyN');s(50);ok(u3>66&&u3<71&&G.bau==0&&G.need.uong<=u3&&g1==g2+1,'phím N tu bầu nước hai ngụm, cạn thì thôi, uống xong cất bầu');
 G.need.uong=30;G.bau=0;let sea=0;for(let x=370;x<760&&!sea;x+=1){me.x=x;me.z=150;me.ry=Math.PI/2;if(v.waterNear())sea=x}put(sea,150,Math.PI/2);const sv=v.waterNear();key('KeyN');s(30);ok(sea&&sv==-1&&!/Uống/.test(v.ctx()?.n||'')&&G.need.uong<31,'nước biển (x '+sea+') không uống được');
 // ăn: no, đỡ khát, nút Ăn trong gùi
 put(0,5);full();G.hp=v.fight.maxHp();for(const k in G.prod)G.prod[k]=0;G.prod.canhbi=1;G.prod.bi=2;G.prod.thuoc=1;G.need.an=40;G.need.uong=40;key('KeyH');s(30);ok(G.prod.canhbi==0&&G.prod.thuoc==1&&G.need.an>85&&G.need.uong>65,'đói thì H chọn món no nhất vừa bụng, không uống thuốc, canh đỡ khát: '+[R(G.need.an),R(G.need.uong)]);
 G.need.an=50;v.bag();q('[data-s=bi]').click();const eb=q('#bagInfo [data-e=bi]');eb&&eb.click();ok(eb&&G.prod.bi==1&&G.need.an>70,'ăn thẳng trong gùi');q('#bag').hidden=true;s(30);
 full();G.hp=v.fight.maxHp();key('KeyH');s(5);ok(G.prod.bi==1,'đang no thì không ăn phí đồ');
 // đói lả không xỉu
 G.need.an=G.need.uong=0;G.hp=30;s(2000);ok(!me.down&&G.hp>=19&&G.hp<=21,'đói khát lả: máu tụt còn '+R(G.hp)+' rồi dừng, không xỉu');G.need.an=G.need.uong=100;s(400);ok(G.hp>24,'ăn uống lại thì máu hồi: '+R(G.hp));
 // tắt trong cài đặt
 q('#set').hidden=false;v.settings();[...q('#setL').querySelectorAll('[data-s="sinh:1"]')][0].click();q('#set').hidden=true;G.need.an=50;G.need.ben=0;s(40);ok(G.sinh==1&&G.need.an==50&&v.needs.canRun()&&getComputedStyle(q('#v_an')).display=='none','tắt Đói, khát, mệt thì ba thanh ẩn, không tụt, chạy thoải mái');
 {v.setup({});const z=JSON.stringify([v.G.need,v.G.bau]);v.setup({need:{an:'x',uong:-9},bau:99});ok(z=='[{"an":100,"uong":100,"ben":100},5]'&&v.G.need.an==100&&v.G.need.uong==0&&v.G.bau==5,'bản lưu cũ hoặc hỏng thì các thanh đầy');v.setup(G)}
 const z=v.G;JSON.parse(keep).forEach((x,i)=>{z[K[i]]=x});Object.assign(z.need,{an:100,uong:100,ben:100});v.pick(0);put(0,5,Math.PI);s(1);return r}"""))
    # biển: đóng thuyền, câu cá, lặn, rương, Thuồng Luồng, Chim Lạc, dung nham
    if not want or 'bien' in want: print(g.evaluate("""async()=>{const v=baopaddy,G=v.G,me=v.me,tr=v.travel,r=[],s=n=>{for(let i=0;i<n;i++)v.step(.05)},ok=(b,t)=>r.push((b?'ok ':'SAI ')+t),kd=(c,d=1)=>dispatchEvent(new KeyboardEvent(d?'keydown':'keyup',{code:c})),zz=t=>new Promise(q=>setTimeout(q,t)),say=c=>c&&c.n,f1=x=>+x.toFixed(1),q=x=>document.querySelector(x);
 document.querySelectorAll('.dlg').forEach(d=>d.hidden=true);v.endBuild();if(v.inside)v.exitHouse();if(me.ride)v.ride();tr.quit();me.up=me.on=false;const K=['gear','boat','loot','bien','ban','tl','lac','res','day','h'],keep=JSON.stringify(K.map(k=>G[k]));G.h=10;G.wx=0;G.day=40;G.gear={};G.boat=null;G.loot={};for(const l of v.LOOT)l.open=false;G.bien={};G.ban={};G.tl={};G.lac={};for(const k in G.res)G.res[k]=0;tr.load();
 const put=(x,z,ry=0)=>{tr.quit();me.x=x;me.z=z;me.ry=ry;me.vx=me.vz=me.jy=me.jv=0;me.base=v.H(x,z);v.terrain(x,z,99);s(2);me.x=x;me.z=z;me.ry=ry};
 const go=(yaw,n,run)=>{v.cam({yaw:yaw+Math.PI});kd('KeyW');if(run)kd('ShiftLeft');s(n);kd('KeyW',0);kd('ShiftLeft',0)};
 const P=v.SPOTS.cautau;try{
 // đóng thuyền ở bàn chế tạo
 Object.assign(G.res,{tre:10,nhua:6,soi:24,go:24,tsat:3,tdong:3,pha:1});v.craft();for(const k of ['thung','buom','mulan']){const b=q('#craftL [data-r='+k+']');b&&!b.disabled&&b.click();v.craft()}ok(G.gear.thung&&G.gear.buom&&G.gear.mulan&&!G.res.go&&!G.res.tre,'đóng thúng, thuyền buồm, mũ lặn ở bàn chế tạo: '+Object.keys(G.gear));document.querySelectorAll('.dlg').forEach(d=>d.hidden=true);
 const air1=(put(P.x,P.z,0),me.air=1e3,s(2),f1(me.air));
 // cầu tàu: thả thuyền, lên, chạy, câu, lên bờ
 put(P.x-6,P.z,Math.PI/2);v.cam({yaw:-Math.PI/2});kd('KeyW');for(let i=0;i<300&&me.x<P.x+P.n+4;i++)s(1);kd('KeyW',0);s(8);const c0=v.ctx(),y0=f1(me.y);if(!c0){ok(0,'cuối cầu tàu không có việc gì: '+[me.x-P.x,me.y,me.z-P.z,me.swim]);return r}c0&&c0.f&&c0.n.startsWith('Thả')?c0.f():c0&&c0.alt&&c0.alt.f();s(8);const c1=v.ctx();ok(c0&&/Thả/.test(c0.n+(c0.alt?c0.alt.n:''))&&G.boat&&/^Lên/.test(c1.n),'đứng cuối cầu tàu (cao '+y0+' m): '+c0.n+(c0.alt?' / '+c0.alt.n:'')+', rồi '+say(c1));
 c1.f();s(5);const bx=me.x,bz=me.z;go(Math.PI/2,120,1);const d=Math.hypot(me.x-bx,me.z-bz);ok(me.boat&&d>40,(G.boat.k=='buom'?'thuyền buồm':'thúng')+' chạy 6 giây được '+d.toFixed(0)+' m');
 s(80);v.pick(4);s(6);const c2=v.ctx();c2&&c2.n=='Thả câu'&&c2.f();s(16);if(me.fish)me.fish.ph='bite';const n0=Object.values(G.fishN).reduce((a,b)=>a+b,0);s(1);const c3=v.ctx();c3&&c3.f();s(14);const n1=Object.values(G.fishN).reduce((a,b)=>a+b,0);ok(say(c2)=='Thả câu'&&say(c3)=='Giật cần!'&&n1==n0+1,'câu cá trên thuyền: '+say(c2)+', '+say(c3));v.pick(null);
 // nhảy xuống nước, lặn, hết hơi thì nổi lên
 const c4=v.ctx();c4.f();s(4);ok(c4.n=='Nhảy xuống nước'&&!me.boat&&me.swim,'giữa biển rời thuyền: '+c4.n);me.x+=14;s(4);const c5=v.ctx();c5&&c5.f();s(6);ok(say(c5)=='Lặn xuống'&&me.dive,'đang bơi: '+say(c5));
 G.gear.mulan=0;me.air=5;kd('KeyQ');s(50);const y1=me.y;s(90);kd('KeyQ',0);s(120);ok(y1<-3&&!me.dive&&me.y>-2.2,'không mũ lặn: xuống '+f1(y1)+' m, hết hơi thì tự nổi lên '+f1(me.y));G.gear.mulan=1;
 // nhặt ngọc trai, san hô, rong
 const dv=(x,z,up=1)=>{put(x,z);me.swim=true;me.dive=true;me.swim=false;me.y=v.H(x,z)+up;me.vy=0;me.air=200};
 const T={};for(const k of ['trai','sanho','rong']){let N=null;for(let X=400;X<700&&!N;X+=30)for(let Z=-200;Z<400&&!N;Z+=30)for(const n of tr.nodesNear(X,Z,30))if(n.k==k&&!tr.taken(n.id)){dv(n.x,n.z-1.2,.5);s(3);me.x=n.x;me.z=n.z-1.1;me.y=n.y+.4;me.ry=0;const c=v.ctx();if(c&&/ngọc|san hô|rong/.test(c.n)){N=n;T[k]=c.n;const k2=k=='trai'?'ngoc':k,g0=G.res[k2]||0;c.f();s(14);if(!((G.res[k2]||0)>g0))T[k]+=' KHÔNG ĐƯỢC';break}}}
 ok(Object.keys(T).length==3&&!JSON.stringify(T).includes('KHÔNG'),'dưới đáy biển: '+Object.values(T).join(', '));
 // rương trên cạn và dưới nước
 const bad=[],x0=G.coin;for(const l of v.LOOT){let c=null;for(let a=0;a<6.2&&!c;a+=.5){const x=l.x+Math.sin(a)*1.4,z=l.z+Math.cos(a)*1.4;if(l.wet){dv(x,z,.6);me.y=(l.y??v.H(l.x,l.z))+.6}else put(x,z,a+Math.PI);const q=v.ctx();if(q&&q.n=='Mở rương')c=q}if(!c){bad.push(l.id);continue}c.f();s(14);if(!G.loot[l.id])bad.push(l.id+' không mở')}
 ok(!bad.length,v.LOOT.length+' rương báu: +'+(G.coin-x0)+' xu, kim cương '+G.res.kim+(bad.length?' HỎNG '+bad:''));
 // Thuồng Luồng: tặng ngọc ba ngày thì kết bạn
 const TL=tr.TL;dv(TL.home?TL.home[0]:TL.x,TL.home?TL.home[1]:TL.z,14);s(60);const U=[];G.res.ngoc=3;G.res.vaytl=0;for(let i=0;i<3;i++){G.day++;let c=null;for(let j=0;j<400&&!c;j++){me.x=TL.x;me.z=TL.z+2.5;me.y=TL.y;me.air=200;s(1);const q=v.ctx();if(q&&/Thuồng/.test(q.n))c=q}U.push(say(c));c&&c.f();s(12)}ok(G.tl.n==3&&G.res.vaytl==6,'Thuồng Luồng: '+U[0]+' ba lần, được '+G.res.vaytl+' vảy');
 G.res.tvang=1;G.res.ngoc=2;v.craft();q('#craftL [data-r=bua]').click();document.querySelectorAll('.dlg').forEach(d=>d.hidden=true);dv(655,-60,12);me.air=3;s(200);ok(G.gear.bua&&me.dive,'có bùa thì lặn mãi không hết hơi: '+[G.gear.bua,me.dive,f1(me.y)]);
 // lên mặt nước bơi được, đi ra bờ đứng được
 kd('Space');for(let i=0;i<900&&me.dive;i++)s(1);kd('Space',0);ok(!me.dive&&me.swim,'giữ Space thì nổi lên mặt nước');
 // Chim Lạc
 const D=v.SPOTS.trong;put(D.x,D.z+2.6,Math.PI);const c6=v.ctx();c6.f();let w=0;while(!(tr.lac()&&tr.lac().mode=='dau')&&w<600){s(1);w++}const L=tr.lac();G.res.lam=1;put(L.x+1.6,L.z+1.6,-2.4);const c7=v.ctx();c7.f();s(3);const c8=v.ctx();c8.f();s(4);const ya=me.y;kd('Space');s(60);kd('Space',0);const yb=me.y,X=me.x;go(-Math.PI/2,200,1);const far=Math.hypot(me.x-X);ok(c6.n=='Đánh trống đồng'&&/Tặng lam ngọc/.test(c7.n)&&c8.n=='Cưỡi Chim Lạc'&&yb>ya+8&&far>80,c6.n+' (chim tới sau '+f1(w*.05)+' giây), '+c7.n+', '+c8.n+', lên cao '+f1(yb-ya)+' m, 10 giây bay '+far.toFixed(0)+' m');
 put(0,14,0);tr.call();for(w=0;w<600&&!(tr.lac()&&tr.lac().mode=='dau');w++)s(1);const l2=tr.lac(),near=l2&&Math.hypot(l2.x-me.x,l2.z-me.z);ok(near<9,'gọi chim ở vườn nhà: đậu cách '+f1(near)+' m');me.x=l2.x+1.5;me.z=l2.z+1.5;s(1);const c9=v.ctx();c9&&c9.f();s(3);kd('Space');s(50);kd('Space',0);v.ctx().f();for(w=0;w<500&&me.fly;w++)s(1);ok(!me.fly&&Math.abs(me.y-v.H(me.x,me.z))<.2,'bấm E thì đáp xuống đất');
 // dung nham đẩy lùi
 const O=v.MINES.find(m=>m.k=='dungnham');let hot=null;for(let d=8;d<90&&!hot;d+=2)for(let a=0;a<6.2&&!hot;a+=.2){const x=O.x+Math.sin(a)*d,z=O.z+Math.cos(a)*d;if(v.hotAt(x,z)>1.4)hot=[x,z]}const hx=hot[0],hz=hot[1];let st=null;for(let a=0;a<6.2&&!st;a+=.2){const x=hx+Math.sin(a)*7,z=hz+Math.cos(a)*7;if(v.hotAt(x,z)==0&&Math.abs(v.H(x,z)-v.H(hx,hz))<4)st=[x,z,a+Math.PI]}put(...st);go(st[2],60);ok(v.hotAt(me.x,me.z)<.5,'đi vào dòng dung nham thì bị đẩy ra: '+f1(v.hotAt(me.x,me.z)));
 }catch(e){r.push('SAI dừng giữa chừng: '+e.stack.slice(0,300)+JSON.stringify([me.x,me.y,me.z,me.swim,me.dive,!!me.boat,!!me.fly,say(v.ctx())]))}
 JSON.parse(keep).forEach((x,i)=>{G[K[i]]=x});tr.quit();tr.load();v.heroTools();v.pick(0);me.swim=false;me.x=0;me.z=5;me.ry=Math.PI;me.base=v.H(0,5);v.cam({yaw:.3,pitch:.3,dist:7});s(2);return r}"""))
    for n,(js,a) in S.items():
        if want and n not in want: continue
        g.evaluate("baopaddy.endBuild()"); g.evaluate(js); g.evaluate(ADV,a); shot(g,n)
    if not want or 'phone' in want:
        m=page(844,390,has_touch=True,is_mobile=True); m.evaluate("document.querySelector('#bPlay').click()"); m.wait_for_timeout(700); m.evaluate(ADV,30); shot(m,'phone')
        m.evaluate("()=>{const v=baopaddy;for(const k in v.G.res)v.G.res[k]=90;v.me.x=16;v.me.z=40;v.me.ry=Math.PI;v.cam({yaw:0,pitch:.5,dist:8});v.startGhep('da')}"); m.evaluate(ADV,30); m.touchscreen.tap(422,150); m.evaluate(ADV,1); c=m.evaluate("()=>{const c=baopaddy.ctx();document.querySelector('#act').click();return c&&c.n}"); m.evaluate(ADV,2); m.evaluate("document.querySelector('#pbar [data-p=tuong]').click()"); m.evaluate(ADV,10); print('ok' if m.evaluate("baopaddy.frames.length")==1 else 'SAI','ghép nhà trên điện thoại: chạm rồi bấm Làm ('+str(c)+')'); shot(m,'phone_ghep'); m.evaluate("baopaddy.endBuild()")
        m.evaluate("document.querySelector('#bMenu').click()"); bb=m.evaluate("(b=>{const q=b.getBoundingClientRect();b.click();return q.width>0&&!document.querySelector('#bag').hidden})(document.querySelector('#bBag'))"); print('ok gùi: điện thoại mở bằng nút trong Menu' if bb else 'SAI gùi: điện thoại không mở được')
        # cầm dọc thì che game, nhắc xoay; bấm nút thì vào toàn màn hình và khóa hướng ngang; cầm ngang thì các nút không đè nhau
        n=page(390,844,has_touch=True,is_mobile=True); vis="()=>getComputedStyle(document.querySelector('#turn')).display!='none'"; doc=n.evaluate(vis); shot(n,'phone_doc')
        n.evaluate("()=>{window.LK=[];Element.prototype.requestFullscreen=async()=>{LK.push('full')};screen.orientation.lock=async x=>{LK.push(x)};document.querySelector('#bTurn').click()}"); n.wait_for_timeout(100); lk=n.evaluate("LK.join()")
        n.set_viewport_size({'width':844,'height':390}); n.wait_for_timeout(200); ng=n.evaluate(vis); n.evaluate("document.querySelector('#bPlay').click()"); n.wait_for_timeout(700); n.evaluate(ADV,10)
        hit=n.evaluate("""()=>{const bad=[];for(const [W,H] of [[0,0]]){const q=['#info','#quest','#bMenu','#mini','#stick','#act','#jump','#bar'].map(s=>[s,document.querySelector(s).getBoundingClientRect()]);
          for(const [s,r] of q)if(r.width<8||r.left<0||r.top<0||r.right>innerWidth+1||r.bottom>innerHeight+1)bad.push(s+' ra ngoài');
          for(let i=0;i<q.length;i++)for(let j=i+1;j<q.length;j++){const a=q[i][1],b=q[j][1];if(a.left<b.right-1&&b.left<a.right-1&&a.top<b.bottom-1&&b.top<a.bottom-1)bad.push(q[i][0]+' đè '+q[j][0])}}return bad.join(', ')}""")
        print('ok' if doc and not ng and lk=='full,landscape' and not hit else 'SAI','điện thoại: cầm dọc nhắc xoay ngang, cầm ngang chơi được ['+str([doc,ng,lk,hit])+']')
    print('giây',round(time.time()-t)); b.close()
print('LỖI' if errs else 'Không có lỗi',list(dict.fromkeys(errs))[:6])
