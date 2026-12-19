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
 'fp':("()=>{const v=baopaddy,me=v.me;if(v.inside)v.exitHouse();document.querySelectorAll('.dlg').forEach(d=>d.hidden=true);if(me.ride)v.ride();v.G.sea=0;v.G.h=10;me.x=2;me.z=13;me.ry=Math.PI;v.cam({fp:1,yaw:0,fpPitch:.25})}",30),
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
    g.evaluate("document.querySelector('#bPlay').click()"); g.wait_for_timeout(700); g.evaluate(ADV,10)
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
