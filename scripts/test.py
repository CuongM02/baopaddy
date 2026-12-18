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
 'shatter':("()=>{const v=baopaddy;document.querySelectorAll('.dlg').forEach(d=>d.hidden=true);v.G.h=10;v.G.wx=0;v.pick(3);if(!window.RK||v.cut.has(window.RK.id)){"+RKF+"}const t=window.RK;v.me.x=t.x;v.me.z=t.z-t.r-.5;v.me.ry=0;v.step(.001);for(let i=0;i<6&&v.ctx()&&v.ctx().chop===t.id;i++){v.act();for(let j=0;j<12;j++)v.step(.05)}v.me.x=t.x;v.me.z=t.z+t.r+.6;v.me.ry=Math.PI;v.cam({yaw:Math.PI,pitch:.3,dist:2*t.r+4.5})}",10),
 'ride':("()=>{const v=baopaddy,b=v.bufA,me=v.me;document.querySelectorAll('.dlg').forEach(d=>d.hidden=true);v.G.h=10;v.G.wx=0;v.cam({fp:0});if(v.inside)v.exitHouse();me.up=false;me.x=b.x+1.6;me.z=b.z;me.ry=Math.atan2(b.x-me.x,b.z-me.z);v.step(.001);if(!me.ride)v.ride();v.cam({yaw:b.ry+Math.PI/2+0.35,pitch:.28,dist:5})}",30),
 'winter':("()=>{const v=baopaddy;document.querySelectorAll('.dlg').forEach(d=>d.hidden=true);if(v.me.ride)v.ride();v.G.sea=3;v.G.h=18.4;v.me.x=-7;v.me.z=-5;v.cam({yaw:.4,pitch:.25,dist:10})}",90),
 'fp':("()=>{const v=baopaddy,me=v.me;document.querySelectorAll('.dlg').forEach(d=>d.hidden=true);if(me.ride)v.ride();v.G.sea=0;v.G.h=10;me.x=2;me.z=13;me.ry=Math.PI;v.cam({fp:1,yaw:0,fpPitch:.25})}",30),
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
      s(220);r.push((v.falls.length==0&&!v.chops.size?'ok ':'SAI ')+'cây đổ rồi chìm hết, còn gốc')}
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
    for n,(js,a) in S.items():
        if want and n not in want: continue
        g.evaluate(js); g.evaluate(ADV,a); shot(g,n)
    if not want or 'phone' in want:
        m=page(390,780,has_touch=True,is_mobile=True); m.evaluate("document.querySelector('#bPlay').click()"); m.wait_for_timeout(700); m.evaluate(ADV,30); shot(m,'phone')
        m.evaluate("document.querySelector('#bMenu').click()"); bb=m.evaluate("(b=>{const q=b.getBoundingClientRect();b.click();return q.width>0&&!document.querySelector('#bag').hidden})(document.querySelector('#bBag'))"); print('ok gùi: điện thoại mở bằng nút trong Menu' if bb else 'SAI gùi: điện thoại không mở được')
    print('giây',round(time.time()-t)); b.close()
print('LỖI' if errs else 'Không có lỗi',list(dict.fromkeys(errs))[:6])
