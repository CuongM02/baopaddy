"""Thử "Chơi cùng" với hai trình duyệt riêng (hai bản lưu riêng). Chạy sau `npm run single`: python3 scripts/coop.py [--cloud]
Tự bật máy chủ PeerJS trên máy (node_modules/peer, cổng 9000); hai trang mở với ?peer=127.0.0.1:9000.
--cloud: dùng máy chủ PeerJS công khai như bản đăng web (cần mạng).
nha: chỉ thử phần thấy nhà tự ghép của nhau. vuon: chỉ thử phần ghé vườn của nhau.
quai: chỉ thử phần đánh quái cùng nhau.
bien: chỉ thử phần thấy nhau đi thuyền, lặn, cưỡi Chim Lạc, cầm dụng cụ kim cương.
Mít tạo phòng, Xoài vào bằng mã; cả hai đi, nhảy, cưỡi trâu, vào nhà, đổi đồ, ghé nhà tự ghép của nhau, vẫy chào và nhắn tin, rời phòng. Ảnh lưu ở shots/coop_*.png."""
import os, re, sys, time, socket, shutil, subprocess, pathlib
from playwright.sync_api import sync_playwright
ROOT=os.path.dirname(os.path.dirname(os.path.abspath(__file__))); OUT=ROOT+'/shots'; os.makedirs(OUT,exist_ok=True)
CLOUD='--cloud' in sys.argv; PORT=9000; errs=[]; res=[]
CHROME=next((c for c in [shutil.which('google-chrome'),shutil.which('chromium'),shutil.which('chrome'),
  os.path.expandvars(r'%ProgramFiles%\Google\Chrome\Application\chrome.exe'),
  os.path.expandvars(r'%ProgramFiles(x86)%\Google\Chrome\Application\chrome.exe'),
  os.path.expandvars(r'%LOCALAPPDATA%\Google\Chrome\Application\chrome.exe'),
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'] if c and os.path.isfile(c)),None)
URL=pathlib.Path(ROOT,'dist','baopaddy.html').as_uri()+('' if CLOUD else f'?peer=127.0.0.1:{PORT}')
SNAP="()=>{const v=baopaddy;v.camera.updateMatrixWorld();for(let i=0;i<2;i++){v.step(.016);v.shot()}}"
# dựng nhà hai tầng 3×3 ô giống bài thử trong test.py
GHEP=re.search(r'GHEP="""(.*?)"""',open(ROOT+'/scripts/test.py',encoding='utf-8').read(),re.S).group(1)
def ok(c,s): res.append(('ok ' if c else 'SAI ')+s)

srv=None
if not CLOUD:
    srv=subprocess.Popen(['node',ROOT+'/node_modules/peer/dist/bin/peerjs.js','--port',str(PORT),'--path','/'],stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL)
    for _ in range(100):
        try: socket.create_connection(('127.0.0.1',PORT),.2).close(); break
        except OSError: time.sleep(.1)
try:
  with sync_playwright() as p:
    b=p.chromium.launch(executable_path=CHROME,args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--no-sandbox','--disable-features=WebRtcHideLocalIpsWithMdns'])
    def page(url=URL,ctx=None,w=960,h=600):
        c=ctx or b.new_context(viewport={'width':w,'height':h}); g=c.new_page(); g.set_default_timeout(120000)
        g.on('console',lambda m:errs.append(m.text[:600]) if m.type in('error','warning') and not any(s in m.text for s in('fonts','GPU stall','ERR_FAILED')) else None)
        g.on('pageerror',lambda e:errs.append('PE '+str(e)))
        g.route('**/fonts.g**',lambda r:r.abort())
        g.add_init_script("window.requestAnimationFrame=f=>0;try{localStorage.setItem('baopaddy-gfx','1')}catch{}")
        g.goto(url,wait_until='domcontentloaded'); g.wait_for_timeout(500)
        g.evaluate("document.querySelector('#bPlay').click()"); g.wait_for_timeout(600); g.evaluate("baopaddy.G.quai=2")
        g.evaluate("n=>{for(let i=0;i<n;i++)baopaddy.step(.05)}",10)
        return g
    def pump(ms,*pages,probe=None):
        """Cho các trang chạy song song như đang chơi thật: mỗi trang vài bước, rồi chờ mạng."""
        seen=[]; t=time.time()
        while (time.time()-t)*1000<ms:
            for g in pages: g.evaluate("n=>{for(let i=0;i<n;i++)baopaddy.step(.05)}",2)
            if probe: seen.append(probe())
            pages[0].wait_for_timeout(40)
        return seen
    def until(g,js,ms,*pages):
        t=time.time()
        while (time.time()-t)*1000<ms:
            if g.evaluate(js): return True
            pump(150,*(pages or (g,)))
        return False
    def shot(g,n):
        # thông báo che bảng tên: tắt ngay, không đợi hiệu ứng mờ dần
        g.evaluate("()=>{document.querySelectorAll('.fl').forEach(e=>e.remove());const t=document.querySelector('#toast');t.style.transition='none';t.classList.remove('on');t.offsetWidth;t.style.transition=''}"); g.evaluate(SNAP)
        g.screenshot(path=f'{OUT}/{"coopcloud" if CLOUD else "coop"}_{n}.png')
    def beside(g,o,side=1.9,dist=6,pitch=.2):
        """Đặt mình đứng cạnh bạn (o: {x,z,ry}), cùng quay mặt về máy quay ở phía trước."""
        g.evaluate("([o,s,d,p])=>{const v=baopaddy,c=Math.cos(o.ry),n=Math.sin(o.ry);v.me.x=o.x+c*s;v.me.z=o.z-n*s;v.me.ry=o.ry;v.cam({yaw:o.ry,pitch:p,dist:d,fp:false});v.step(.001)}",[o,side,dist,pitch])
    MATE="k=>{const m=baopaddy.coop.mates.get(k);return m&&m.s?{x:m.s.x,y:m.s.y,z:m.s.z,f:m.s.f,v:m.s.v,n:m.n,vis:m.av.root.visible,tag:!m.tag.hidden&&m.tag.textContent,buf:!!(m.buf&&m.buf.root.visible),bufy:m.buf?m.buf.root.position.y-baopaddy.H(m.s.x,m.s.z):null,sp:m.l.sp,hat:m.l.hat}:null}"
    ME="()=>{const v=baopaddy;return {x:v.me.x,z:v.me.z,ry:v.me.ry,ride:v.me.ride}}"
    t0=time.time()
    A=page(); Bc=b.new_context(viewport={'width':960,'height':600}); B=page(ctx=Bc)
    # 1. tạo phòng, vào phòng
    A.evaluate("baopaddy.coop.create('Mít')")
    ok(until(A,"baopaddy.coop.net.on",20000),'tạo phòng: '+A.evaluate("document.querySelector('#coopMsg').textContent"))
    code=A.evaluate("baopaddy.coop.net.code"); ok(len(code)==5,'mã phòng '+code)
    B.evaluate("()=>{const v=baopaddy;Object.assign(v.G.look,{sp:'meo',hat:'rom',top:'vay',acc:'khan',c1:1,c2:2,c3:4});v.rebuildHero()}")
    B.evaluate("c=>baopaddy.coop.join(c,'Xoài')",code)
    ok(until(B,"baopaddy.coop.net.on&&baopaddy.coop.mates.size==1",25000,A,B),'Xoài vào phòng: '+B.evaluate("document.querySelector('#coopMsg').textContent"))
    ok(until(A,"baopaddy.coop.mates.size==1",5000,A,B),'Mít thấy Xoài vào')
    ok(A.evaluate("baopaddy.coop.mates.get(1)?.l.sp")=='meo','Mít thấy Xoài là mèo mặc váy (bộ đồ theo người chơi)')
    ok(B.evaluate("baopaddy.coop.mates.get(0)?.n")=='Mít' and A.evaluate("baopaddy.coop.mates.get(1)?.n")=='Xoài','tên hai bên: '+str(B.evaluate("baopaddy.coop.mates.get(0)?.n"))+' / '+str(A.evaluate("baopaddy.coop.mates.get(1)?.n")))
    # 1a. vườn: Mít cuốc, gieo, xây, trồng cây, nuôi gà; Xoài ghé vườn Mít, tưới giúp, rồi về vườn mình
    if not {'nha','bien','quai'}&set(sys.argv):
        V=A.evaluate("""()=>{const v=baopaddy,G=v.G,me=v.me;for(const k in G.tiles)delete G.tiles[k];G.h=10;G.wx=0;G.sea=1;G.day=9;
          const b=(k,x,z)=>{G.tiles[x+','+z]=k};for(let i=-3;i<4;i++)for(let j=0;j<3;j++)b({t:'soil',w:j==1?0:99999,c:['lua','bi','den'][j],g:j==1?.3:1},i,j);
          b({t:'b',b:'chuong',r:0,w:2,d:2},6,1);for(const [a,c] of [[7,1],[6,2],[7,2]])b({t:'occ',at:'6,1'},a,c);b({t:'b',b:'nhada',r:1,w:3,d:3},-9,2);for(let a=0;a<3;a++)for(let c=0;c<3;c++)if(a||c)b({t:'occ',at:'-9,2'},-9+a,2+c);
          b({t:'lamp',r:0},4,0);b({t:'path'},-4,0);G.farm.push({id:71,k:'ga',n:'<b>Gà</b>',b:'6,1',got:1});G.sap.maple=1;G.sap.pine=1;v.setup(JSON.parse(JSON.stringify(G)));
          const L=[];for(const [k,r0,r1] of [['maple',20,40],['pine',56,90]]){v.startPlant(k);let ok=0;for(let a=0;a<6.2&&!ok;a+=.2)for(let r=r0;r<r1&&!ok;r+=3){v.me.x=Math.cos(a)*r;v.me.z=Math.sin(a)*r;v.me.ry=0;v.me.base=v.H(v.me.x,v.me.z);if(v.placeSpot().ok&&!v.nearSolid(v.me.x,v.me.z+1.6,2,['tree','rock','bamboo']))ok=1}v.act();L.push([v.G.tr.at(-1).x,v.G.tr.at(-1).z])}
          for(const t of v.G.tr)v.G.cut[t.i]-=3.2;v.endBuild();v.regrow();let t=null;for(let x=-24;x<=24&&!t;x++)for(let z=10;z<=34&&!t;z++)t=v.nearSolid(x,z,.5,['tree']);v.cut.add(t.id);v.G.cut[t.id]=v.G.day;
          me.x=2;me.z=8;me.on=false;me.base=v.H(2,8);return {n:Object.keys(v.G.tiles).length,tr:L,c:[t.x,t.z,t.id]}}""")
        SAVE="()=>{const v=baopaddy;return JSON.stringify([Object.keys(v.G.tiles).length,v.G.tr,v.G.farm.length,v.G.st.length,Object.keys(v.G.cut).length])}"; b0=B.evaluate(SAVE)
        Y="()=>{const Y=baopaddy.coop.mates.get(0)?.Y;return Y&&[Object.keys(Y.t).length,Y.tr.size,Y.cut.size,Y.ani.size]}"
        ok(until(B,f"(Y=>Y&&Object.keys(Y.t).length=={V['n']}&&Y.tr.size==2&&Y.ani.size==1)(baopaddy.coop.mates.get(0)?.Y)",9000,A,B),'Xoài nhận được vườn của Mít: '+str(B.evaluate(Y)))
        T1="([x,z])=>!!baopaddy.nearSolid(x,z,.3,['tree'])"
        ok(B.evaluate(T1,V['tr'][1]) and not B.evaluate(T1,V['tr'][0]),'cây Mít trồng ngoài đất hoang hiện ngay, cây trong vườn thì chưa: '+str(B.evaluate("V=>{const v=baopaddy;return [V,[...v.coop.mates.get(0).Y.tr.values()],v.grove(),V.tr.map(([x,z])=>v.nearSolid(x,z,.3,['tree','bamboo','rock']))]}",V)))
        B.evaluate("()=>{baopaddy.coop.open();for(let i=0;i<14;i++)baopaddy.step(.05);document.querySelector('#coopL [data-yard=\"0\"]').click();for(let i=0;i<5;i++)baopaddy.step(.05)}")
        y=B.evaluate("()=>{const v=baopaddy;return [!!v.yard,Object.keys(v.land()).length,v.pets.filter(p=>p.pal&&p.root.visible).map(p=>p.n).join(),document.querySelector('#buildTip').textContent]}")
        ok(y[0] and y[1]==V['n'] and y[2]=='bGà/b' and 'Mít' in y[3],'Xoài ghé vườn Mít: '+str(y)); ok(B.evaluate(T1,V['tr'][0]) and not B.evaluate(T1,V['c'][:2]),'trong vườn Mít: thấy cây phong Mít trồng, cây Mít đã chặt thì ẩn')
        B.evaluate("()=>{const v=baopaddy;v.G.h=10;v.G.wx=0;v.G.sea=1;v.cam({pitch:.45,dist:9.5});for(let i=0;i<40;i++)v.step(.05)}"); pump(1200,A,B); shot(B,'vuon'); ok('vườn của bạn' in A.evaluate("()=>{baopaddy.coop.open();baopaddy.step(.6);const s=document.querySelector('#coopL').textContent;document.querySelector('#coop').hidden=true;return s}"),'Mít thấy Xoài đang ở vườn mình')
        c=B.evaluate("()=>{const v=baopaddy,me=v.me,o=[];const at=(x,z)=>{me.x=x*v.T;me.z=(z+.8)*v.T;me.ry=Math.PI;v.step(.001);return v.ctx()};v.pick(0);o.push((at(0,2)||{}).n,(at(1,4)||{}).n);v.pick(2);o.push((at(0,1)||{}).n);v.buildKey();o.push(document.querySelector('#build').hidden);v.pick(1);v.G.water=9;const c=at(0,1);o.push(c&&c.n);c.f();for(let i=0;i<12;i++)v.step(.05);return o}")
        ok(c[0] and 'chín rồi' in c[0] and c[1] is None and 'đất khô' in c[2] and c[3] and c[4].startswith('Tưới giúp'),'trong vườn bạn chỉ xem và tưới giúp: '+str(c))
        ok(until(A,"baopaddy.G.tiles['0,1'].w>0",4000,A,B),'ô Xoài tưới giúp bên Mít đã ướt'); pump(900,A,B)
        A.evaluate("()=>{const v=baopaddy;delete v.G.tiles['-4,0'];v.G.tiles['0,5']={t:'fire',r:0};v.draw&&0}"); ok(until(B,"!baopaddy.land()['-4,0']&&baopaddy.land()['0,5']",4000,A,B),'Mít sửa vườn, Xoài thấy ngay')
        B.evaluate("()=>{document.querySelector('#buildTip').click();for(let i=0;i<5;i++)baopaddy.step(.05)}"); y=B.evaluate("()=>{const v=baopaddy;return [!v.yard,v.land()===v.G.tiles,v.pets.some(p=>p.pal),document.querySelector('#buildTip').hidden]}")
        ok(y==[True,True,False,True] and B.evaluate(SAVE)==b0,'về vườn mình, bản lưu không đổi: '+str(y)+' '+B.evaluate(SAVE)+' '+b0)
        B.evaluate("()=>{baopaddy.coop.net.yard([['1,1','b','constructor',0],['2,2','__proto__'],['3,3','soil',1,'toString',9],['__proto__','soil'],['t5','maple','x',null,9,9,9],['a1','__proto__','1,1','x'],['9,9','soil',1]])}"); pump(500,A,B)
        y=A.evaluate("()=>{const Y=baopaddy.coop.mates.get(1).Y;return [Y.t['1,1']||null,Y.t['2,2']||null,Y.t['3,3']||null,Y.t['9,9'],Y.ani.has('a1')]}"); ok(y==[None,None,{'t':'soil','w':30},{'t':'soil','w':30},False],'tin vườn lạ bị lọc: '+str(y))
        y=A.evaluate("()=>{const v=baopaddy,M=v.coop.mates,a=v.grove(1).length;for(let k=91;k<98;k++){const tr=new Map();for(let i=0;i<220;i++)tr.set('t'+i,{k:'maple',x:-300+(i%22)*9+k-91,z:-200+(k-91)*55+(i/22|0)*5,s:.5,ry:0,g:1,w:false});M.set(k,{k,n:'x',Y:{t:{},tr,cut:new Set(),ani:new Map()}})}const b=v.grove(1).length;for(let k=91;k<98;k++)M.delete(k);return [a,b,v.grove(1).length]}"); ok(300<y[1]<=400 and y[2]==y[0],'phòng đông trồng 1540 cây thì chỉ hiện tối đa 400, chừa chỗ cho cây mình: '+str(y))
        ok(B.evaluate("()=>{baopaddy.coop.leave();baopaddy.step(.05);return !baopaddy.forage.some(f=>f.mask)}") and not B.evaluate(T1,V['tr'][1]),'Xoài rời phòng: cây của Mít biến mất')
        A.evaluate("baopaddy.coop.create('Mít')"); until(A,"baopaddy.coop.net.on",20000); code=A.evaluate("baopaddy.coop.net.code"); B.evaluate("c=>baopaddy.coop.join(c,'Xoài')",code)
        ok(until(B,f"Object.keys(baopaddy.coop.mates.get(0)?.Y.t||{{}}).length=={V['n']}",25000,A,B),'vào lại phòng: nhận lại đủ vườn')
        # trong Hang Pha Lê: Xoài vào trước, Mít ở ngoài không thấy, bấm Đến chỗ bạn thì vào theo và thấy nhau
        B.evaluate("()=>{const v=baopaddy;v.enterCave(true);v.me.x+=.01;for(let i=0;i<5;i++)v.step(.05)}"); until(A,"baopaddy.coop.mates.get(1)?.s?.y<-45",4000,A,B); SEE="k=>{const m=baopaddy.coop.mates.get(k);return m.av.root.visible}"
        y=A.evaluate("()=>{const M=baopaddy.MOUTH,me=baopaddy.me;me.x=M.x+3;me.z=M.z+6;me.on=false;for(let i=0;i<10;i++)baopaddy.step(.05);baopaddy.coop.open();for(let i=0;i<14;i++)baopaddy.step(.05);return document.querySelector('#coopL').textContent}"); ok('Hang Pha Lê' in y and not A.evaluate(SEE,1),'Xoài trong hang: Mít đứng trên núi không thấy, bảng ghi đúng chỗ')
        A.evaluate("()=>{document.querySelector('#coopL [data-go=\"1\"]').click();for(let i=0;i<5;i++)baopaddy.step(.05)}"); pump(900,A,B)
        ok(A.evaluate("!!(baopaddy.inside&&baopaddy.inside.cave)") and A.evaluate(SEE,1) and B.evaluate(SEE,0),'bấm Đến chỗ bạn thì Mít vào hang theo, hai bên thấy nhau'); A.evaluate("()=>{const v=baopaddy;document.querySelector('#coop').hidden=true;[v.me.x,v.me.z]=v.toW(-.9,12.6);v.me.ry=v.inside.a+2.6;v.cam({yaw:v.inside.a+2.7,pitch:.3,dist:7});for(let i=0;i<20;i++)v.step(.05)}"); pump(700,A,B); shot(A,'hang')
        for q in (A,B): q.evaluate("()=>{baopaddy.leaveCave(true);baopaddy.me.x=2;baopaddy.me.z=8;baopaddy.step(.05)}")
        if 'vuon' in sys.argv:
            for r in res: print(r)
            print('giây',round(time.time()-t0)); print('LỖI' if errs else 'Không có lỗi',list(dict.fromkeys(errs))[:6]); b.close(); raise SystemExit
    # 1a2. ra biển: Mít chèo thúng, lái thuyền buồm, lặn, cưỡi Chim Lạc, cầm cuốc chim kim cương; Xoài bơi gần đó nhìn
    if not {'nha','quai'}&set(sys.argv):
        VEH="k=>{const m=baopaddy.coop.mates.get(k),s=m&&m.s;if(!s)return null;const B=Object.entries(m.boats).filter(q=>q[1].visible).map(q=>q[0]).join(),g=m.boats[B];return {f:s.f,vis:m.av.root.visible,boat:B,d:g?Math.hypot(g.position.x-s.x,g.position.z-s.z):-1,up:g?m.av.root.position.y-g.position.y:-1,lac:!!(m.lac&&m.lac.visible),helm:!!(m.helm&&m.helm.visible),y:s.y,q:s.q,tool:m.av.hold.children.filter(c=>c.visible).map(c=>c.name+c.userData.t).join(),txt:document.querySelector('#coopL').textContent}}"
        SEA=[440,60]
        def sea(js): A.evaluate("()=>{const v=baopaddy,me=v.me,G=v.G,tr=v.travel;G.h=10;G.wx=0;G.sea=1;"+js+"}")
        sea("Object.assign(G.gear,{thung:1,buom:1,mulan:1});G.tool.pick=5;v.heroTools();v.pick(3);me.x=2;me.z=9")
        B.evaluate("()=>{const v=baopaddy;v.G.h=10;v.G.wx=0;v.G.sea=1;v.me.x=4.4;v.me.z=9;v.coop.open?.();document.querySelector('#coop').hidden=false}"); pump(900,A,B)
        q=B.evaluate(VEH,0); ok(q and q['q']==5 and q['tool']=='pick5','Xoài thấy Mít cầm cuốc chim kim cương: '+str(q and q['tool']))
        B.evaluate("()=>{const v=baopaddy;v.me.x=452;v.me.z=63;v.terrain(452,63,99);v.cam({yaw:1.2,pitch:.2,dist:8})}")
        for k,n in (('thung','chèo thuyền thúng'),('buom','lái thuyền buồm')):
            sea("tr.quit();me.x=440;me.z=56;v.terrain(440,60,99);G.boat={k:'%s',x:440,z:58,a:.9};tr.load();tr.board()"%k); pump(1500,A,B); q=B.evaluate(VEH,0)
            ok(q and q['vis'] and q['boat']==k and q['d']<2.4 and 0<q['up']<1.2 and n in q['txt'],f"Xoài thấy Mít {n}: {({x:q[x] for x in ('boat','d','up')} if q else q)}")
            B.evaluate("()=>{document.querySelector('#coop').hidden=true;const v=baopaddy;v.cam({yaw:1.9,pitch:.16,dist:7})}"); pump(300,A,B); shot(B,'thuyen_'+k); B.evaluate("document.querySelector('#coop').hidden=false")
        sea("tr.quit();me.x=536;me.z=20;me.ry=1.2;me.swim=false;me.dive=true;me.y=v.H(536,20)+2;me.air=170;v.cam({yaw:-1.2})")
        B.evaluate("()=>{const v=baopaddy,me=v.me;me.x=538.4;me.z=22;v.terrain(538,22,99);me.swim=false;me.dive=true;me.y=v.H(538,22)+1.7;me.air=40;v.cam({yaw:.9,pitch:.1,dist:5})}"); pump(1500,A,B); q=B.evaluate(VEH,0)
        ok(q and q['vis'] and q['helm'] and q['y']<-2.5 and not q['boat'] and 'đang lặn' in q['txt'],f"Xoài lặn cùng, thấy Mít đội mũ lặn ở độ sâu {-q['y']:.1f} m"); B.evaluate("document.querySelector('#coop').hidden=true"); shot(B,'lan'); B.evaluate("document.querySelector('#coop').hidden=false")
        sea("tr.quit();me.x=366;me.z=20;me.ry=0;me.base=v.H(366,20);G.lac.on=1;tr.lacCome();for(let i=0;i<150;i++)v.step(.05);tr.mount();me.y+=60")
        B.evaluate("()=>{const v=baopaddy;v.travel.quit();v.me.x=366;v.me.z=30;v.me.base=v.H(366,30);v.terrain(366,30,99);v.cam({yaw:.2,pitch:.1,dist:9})}"); pump(1500,A,B); q=B.evaluate(VEH,0)
        ok(q and q['vis'] and q['lac'] and not q['helm'] and q['y']>50 and 'Chim Lạc' in q['txt'],f"Xoài đứng dưới đất thấy Mít cưỡi Chim Lạc ở độ cao {q['y']:.0f} m")
        sea("me.y=v.H(me.x,me.z)+5.5;me.fly.v=0;me.ry=1.2"); B.evaluate("()=>{const v=baopaddy,m=v.coop.mates.get(0).s;v.me.x=m.x-5;v.me.z=m.z+9;document.querySelector('#coop').hidden=true;v.cam({yaw:-.35,pitch:.02,dist:6})}"); pump(700,A,B); shot(B,'chimlac')
        sea("tr.quit();v.enterCave(true,null,'vang')"); pump(700,A,B); B.evaluate("document.querySelector('#coop').hidden=false"); pump(700,A,B); q=B.evaluate(VEH,0)
        ok(q and not q['vis'] and not q['lac'] and 'Mỏ Vàng Hẻm Đỏ' in q['txt'],'Mít vào hầm mỏ: Xoài không thấy nữa, danh sách ghi tên mỏ')
        B.evaluate("()=>{document.querySelector('#coopL [data-go=\"0\"]').click();for(let i=0;i<5;i++)baopaddy.step(.05)}"); pump(900,A,B); q=B.evaluate(VEH,0)
        ok(B.evaluate("!!(baopaddy.inside&&baopaddy.inside.key=='vang')") and q['vis'],'bấm Đến chỗ bạn thì vào đúng mỏ, hai bên thấy nhau')
        for g in (A,B): g.evaluate("()=>{baopaddy.leaveCave(true);baopaddy.me.x=2;baopaddy.me.z=8;document.querySelector('#coop').hidden=true;baopaddy.pick(null);baopaddy.step(.05)}")
        if 'bien' in sys.argv:
            for r in res: print(r)
            print('giây',round(time.time()-t0)); print('LỖI' if errs else 'Không có lỗi',list(dict.fromkeys(errs))[:6]); b.close(); raise SystemExit
    # 1c. đánh quái chung: thấy quái của nhau, đánh giúp, thấy giáp và dáng đánh, trại bộ lạc không bị nhân đôi
    if 'nha' not in sys.argv:
        PUT="([x,z,ry,q])=>{const v=baopaddy,G=v.G,me=v.me;G.hq=1;G.h=10;G.wx=0;G.hp=100;G.quai=q||0;me.on=me.up=false;me.x=x;me.z=z;me.ry=ry;me.vx=me.vz=0;me.base=me.y=v.H(x,z);v.terrain(x,z,99);v.mobs.clear();document.querySelectorAll('.dlg').forEach(d=>d.hidden=true);v.pick(v.VK);v.step(.05);v.mobs.clear()}"
        B.evaluate("()=>{const G=baopaddy.G;G.arm={kiem:5,giao:4,chuy:-1,cung:-1};G.gp={mu:3,ao:4,quan:5,giay:0};G.kham={kiem:'lua'};G.wk='kiem';baopaddy.gearLook()}")
        for _ in range(2): A.evaluate(PUT,[-196,-196,.6,1]); B.evaluate(PUT,[-192,-193,-2.4,1]); pump(500,A,B)
        q=A.evaluate("()=>{const m=baopaddy.coop.mates.get(1);return [m.l.gi,m.wp&&m.wp.k+m.wp.t+m.wp.h]}"); ok(q==['3450','kiem5lua'],'Mít thấy giáp và kiếm kim cương khảm lửa của Xoài: '+str(q))
        ID=A.evaluate("()=>{const v=baopaddy;for(const m of [...v.mobs.own])v.mobs.remove(m);const m=v.mobs.spawn('heo',-194,-194.5,{up:1});m.home=[-194,-194.5];m.w=99;m.wx=m.x;m.wz=m.z;return m.id}")
        ok(until(B,"baopaddy.mobs.all.some(m=>!m.own&&m.k=='heo')",4000,A,B),'Xoài thấy con heo rừng ở máy Mít')
        h0=A.evaluate("i=>baopaddy.mobs.own.find(m=>m.id==i).hp",ID); c0=B.evaluate("[baopaddy.G.coin,baopaddy.G.mob.heo||0]")
        B.evaluate("()=>{const v=baopaddy,m=v.mobs.all.find(m=>!m.own&&m.k=='heo');v.me.ry=Math.atan2(m.x-v.me.x,m.z-v.me.z);v.me.x=m.x-Math.sin(v.me.ry)*1.6;v.me.z=m.z-Math.cos(v.me.ry)*1.6;v.mobs.hurt(m,{d:20,k:'kiem'},1,0)}"); pump(500,A,B)
        h1=A.evaluate("i=>(baopaddy.mobs.own.find(m=>m.id==i)||{}).hp",ID); ok(h1 is not None and 0<h1<h0,f'Xoài chém, heo bên Mít mất máu: {h0} còn {h1}')
        q=0
        for _ in range(12):
            B.evaluate("()=>{baopaddy.fight.attack();baopaddy.step(.05)}"); pump(60,A); q=q or A.evaluate("()=>{const m=baopaddy.coop.mates.get(1);return !!(m.s.f&32768)&&m.av.hold.children.some(c=>c.visible&&c.name=='kiem')}")
        ok(q,'Mít thấy Xoài đang vung kiếm')
        B.evaluate("()=>{const v=baopaddy,m=v.mobs.all.find(m=>!m.own&&m.k=='heo');if(m)v.mobs.hurt(m,{d:400,k:'kiem'},1,0)}"); pump(1800,A,B)
        q=[A.evaluate("i=>baopaddy.mobs.own.some(m=>m.id==i)",ID),B.evaluate("[baopaddy.mobs.all.some(m=>m.k=='heo'&&!m.own),baopaddy.G.coin,baopaddy.G.mob.heo||0]")]; ok(not q[0] and not q[1][0] and q[1][1]>c0[0] and q[1][2]==c0[1]+1,'Xoài hạ heo: hai bên cùng biến mất, Xoài được xu và ghi sổ')
        # quái của Mít đánh trúng Xoài
        A.evaluate(PUT,[-196,-196,.6,0]); B.evaluate(PUT,[-192,-193,-2.4,0]); B.evaluate("()=>{baopaddy.G.gp={mu:-1,ao:-1,quan:-1,giay:-1}}"); pump(300,A,B)
        A.evaluate("()=>{const v=baopaddy;for(const m of [...v.mobs.own])v.mobs.remove(m);v.me.inv=99;const m=v.mobs.spawn('soi',-192.5,-191,{up:1,st:'duoi',ang:1})}"); ok(until(B,"baopaddy.G.hp<100",9000,A,B),'sói của Mít cắn Xoài thì Xoài mất máu'); shot(A,'quai')
        # trại bộ lạc: hai máy cùng tới mà chỉ có một đội quân
        P=A.evaluate("()=>{const v=baopaddy,T=v.TOC.chuot,k=T.R+7;for(const g of [v.G])g.camp={};return [[...v.camps.loc('chuot',-2,k),T.a+Math.PI,1],[...v.camps.loc('chuot',2,k),T.a+Math.PI,1]]}")
        B.evaluate("()=>{baopaddy.G.camp={}}"); A.evaluate(PUT,P[0]); B.evaluate(PUT,P[1]); pump(3500,A,B)
        q=[g.evaluate("()=>{const L=baopaddy.mobs.camp('chuot');return [L.length,L.filter(m=>m.own).length]}") for g in (A,B)]; ok(q==[[6,6],[6,0]],'trại Chuột Đồng: mỗi máy thấy đúng một đội quân '+str(q)); shot(B,'trai')
        B.evaluate("()=>{const v=baopaddy,m=v.mobs.camp('chuot').find(m=>m.D.chief);v.mobs.hurt(m,{d:400,k:'kiem'},0,0)}"); a=until(A,"!baopaddy.camps.active('chuot')",5000,A,B) and until(B,"!baopaddy.camps.active('chuot')",3000,A,B); q=[g.evaluate("[baopaddy.camps.active('chuot'),baopaddy.mobs.camp('chuot').map(m=>m.key+m.st+Math.round(m.hp)).join(' '),JSON.stringify(baopaddy.G.camp)]") for g in (A,B)]; ok(a and not q[1][0],'hạ tù trưởng: trại tan ở cả hai máy, ai cũng mở được rương của mình'+('' if a and not q[1][0] else str(q)))
        # tin lạ
        B.evaluate("()=>{const n=baopaddy.coop.net;n.mobs([[NaN,1e9,'x'],[1,-5,0,0,0,0,0,99],[7,3,1e9,-1e9,0,1e30,-4,2,99,5,0,0,900,'__proto__'],'x',null,[8,4,-196,-196,0,50,50,5,77,9,0,0,1,'']]);n.hit(0,-1,1e9,1e9,1e9,'constructor');n.hit(55,1,1,1,1,{})}"); pump(700,A,B); ok(A.evaluate("baopaddy.mobs.all.every(m=>isFinite(m.x)&&m.hm>0)"),'tin quái lạ không làm hỏng game')
        for g in (A,B): g.evaluate("()=>{const v=baopaddy,G=v.G;G.quai=2;v.mobs.clear();G.arm={kiem:0,giao:-1,chuy:-1,cung:-1};G.gp={mu:-1,ao:-1,quan:-1,giay:-1};G.kham={};G.camp={};G.mob={};v.gearLook();v.me.x=2;v.me.z=8;v.me.base=v.H(2,8);v.pick(null);for(let i=0;i<5;i++)v.step(.05)}")
        pump(400,A,B); q=[g.evaluate("baopaddy.mobs.all.length") for g in (A,B)]; ok(q==[0,0],'tắt quái vật thì không còn con nào '+str(q))
        if 'quai' in sys.argv:
            for r in res: print(r)
            print('giây',round(time.time()-t0)); print('LỖI' if errs else 'Không có lỗi',list(dict.fromkeys(errs))[:6]); b.close(); raise SystemExit
    # 1b. nhà tự ghép: Mít dựng nhà ở chỗ mà bên Xoài còn cây, Xoài thấy, đi vào, lên lầu
    HOUSE="()=>{const L=baopaddy.frames.filter(F=>F.own),F=L[0];return {n:L.length,g:baopaddy.ghosts.length,p:F?Object.keys(F.d.p).length:0,f:F?F.d.f.length:0,x:F&&F.d.x,y:F&&F.d.y,z:F&&F.d.z}}"
    NHA=A.evaluate("()=>{"+GHEP+"""const v=baopaddy,K=['tree','rock','bamboo','pine','cactus','palm'];let t=null;for(let x=20;x<60&&!t;x++)for(let z=20;z<60&&!t;z++){const q=v.nearSolid(x,z,.3,['tree']);if(q)t=q}
      for(let i=0;i<60;i++){const q=v.nearSolid(t.x+2.6,t.z+2.6,9,[...new Set([t.kind,...K])]);if(!q)break;v.cut.add(q.id);v.G.cut[q.id]=v.G.day}
      const F=nha(t.x,t.z),d=F.d;d.f.push({k:'f_ghe',x:2.6,z:2.75,n:0,r:0});v.reFrames();return {x:d.x,y:d.y,z:d.z,p:Object.keys(d.p).length,t:[t.x,t.z,t.id],hit:Math.hypot(d.x-t.x,d.z-t.z)<.1}}""")
    ok(NHA['hit'] and B.evaluate("t=>!!baopaddy.nearSolid(t[0],t[1],.3,['tree'])",NHA['t']),'nhà của Mít nằm đúng chỗ cây còn sống bên Xoài')
    ok(until(B,"baopaddy.frames.some(F=>F.own)",6000,A,B),'Xoài nhận được nhà của Mít')
    h=B.evaluate(HOUSE); ok(h['n']==1 and h['p']==NHA['p'] and h['f']==1 and abs(h['y']-NHA['y'])<.01,f'nhà đủ mảnh và đồ đạc: {h["p"]}/{NHA["p"]} mảnh, {h["f"]} món')
    t=B.evaluate("t=>{const v=baopaddy;return [!!v.nearSolid(t[0],t[1],.3,['tree']),t[2] in v.G.cut,v.forage.filter(f=>f.on&&v.covers(f.x,f.z,.2)).length,v.G.st.length]}",NHA['t'])
    ok(t==[False,False,0,0],'cây của Xoài chỗ đó tạm ẩn, bản lưu không đổi: '+str(t))
    # Mít lên lầu, Xoài đi bộ vào cửa
    A.evaluate("()=>{const v=baopaddy,d=v.frames[0].d,me=v.me;me.x=d.x+3.4;me.z=d.z+4.6;me.base=d.y+2.6;me.on=true;me.ry=0;v.step(.01)}"); pump(600,A,B)
    m=B.evaluate(MATE,0); fl=B.evaluate("m=>{const f=baopaddy.floorAt(m.x,m.z,m.y+.3);return f&&f.y}",m)
    ok(m and fl and abs(m['y']-NHA['y']-2.6)<.12 and abs(fl-NHA['y']-2.6)<.01,'Mít đứng trên lầu, Xoài thấy Mít đứng đúng trên sàn lầu')
    B.evaluate("()=>{const v=baopaddy,d=v.frames[0].d,me=v.me;v.G.h=10;v.G.wx=0;me.x=d.x+5.5;me.z=d.z+14;me.ry=Math.PI;v.cam({yaw:.3,pitch:.12,dist:6});for(let i=0;i<20;i++)v.step(.05)}"); pump(300,A,B); shot(B,'nha')
    B.evaluate("()=>{const v=baopaddy,d=v.frames[0].d,me=v.me;me.x=d.x+2.6;me.z=d.z+9.2;me.ry=Math.PI;v.cam({yaw:0,pitch:.3,dist:6});dispatchEvent(new KeyboardEvent('keydown',{code:'KeyW'}))}"); pump(2600,A,B)
    B.evaluate("dispatchEvent(new KeyboardEvent('keyup',{code:'KeyW'}))"); pump(300,A,B)
    w=B.evaluate("()=>{const v=baopaddy,d=v.frames[0].d,me=v.me;return [me.z-d.z,me.base-d.y,me.on,!!(me.F&&me.F.own),!!v.under]}")
    ok(w[0]<6 and abs(w[1])<.05 and w[2] and w[3] and w[4],'Xoài đi bộ qua cửa vào nhà Mít: '+str([round(w[0],2),round(w[1],2)]+w[2:]))
    B.evaluate("()=>{const v=baopaddy,d=v.frames[0].d,me=v.me;me.x=d.x+2.6;me.z=d.z+3.5;me.ry=Math.PI;v.cam({yaw:.3,pitch:.5,dist:7});v.step(.01)}"); pump(500,A,B)
    c=B.evaluate("()=>{const c=baopaddy.ctx();return c&&[c.n,!c.alt]}"); ok(c==['Ngồi',True],'ghế nhà Mít: ngồi nhờ được, không cất được '+str(c)); shot(B,'trongnha')
    m=B.evaluate(MATE,0); cu=B.evaluate("()=>{const c=baopaddy.coop;return [!!baopaddy.under,c.mates.get(0).s.y-baopaddy.frames[0].d.y]}"); ok(m and not m['vis'],'đứng tầng trệt: Mít ở trên lầu ẩn theo trần nhà '+str([m['vis'],m['tag']]+cu))
    c=B.evaluate("()=>{const v=baopaddy;v.save();const py=v.G.py;v.startGhep('go');v.ghep.k='do';v.aim([0,0]);v.step(.05);v.step(.5);const a=v.aimSpot();v.endBuild();const s=v.freshSpot(v.me.x,v.me.z,0);return [py,!!a,s.ok,s.why]}")
    ok(c==[None,False,False,'Sát nhà của bạn bè quá'],'Xoài không dỡ, không xây đè được nhà của Mít: '+str(c))
    # nút Đến chỗ bạn: lên thẳng lầu
    B.evaluate("()=>{const v=baopaddy;v.me.x=0;v.me.z=9;v.me.on=false;v.me.base=v.H(0,9);v.step(.01);v.coop.open();v.step(.6);document.querySelector('#coopL [data-go=\"0\"]').click();for(let i=0;i<5;i++)v.step(.05)}")
    w=B.evaluate("()=>{const v=baopaddy,d=v.frames[0].d;return [v.me.base-d.y,Math.hypot(v.me.x-d.x-3.4,v.me.z-d.z-4.6)]}"); ok(abs(w[0]-2.6)<.05 and w[1]<1.2,'đến chỗ bạn đang trên lầu: lên thẳng lầu '+str([round(q,2) for q in w]))
    # Mít sửa nhà: Xoài thấy ngay
    A.evaluate("()=>{const v=baopaddy,F=v.frames[0];v.detach(F,'h:0,3,0',v.G.st)}"); ok(until(B,f"Object.keys(baopaddy.frames[0].d.p).length<{NHA['p']}",4000,A,B),'Mít dỡ một bức tường: nhà bên Xoài đổi theo')
    # tin lạ: mảnh không có thật bị bỏ, nhà hỏng thì không dựng
    B.evaluate("()=>{const n=baopaddy.coop.net,H=baopaddy.H(-60,40);n.home(901,{x:-60,z:40,a:0,y:H+.3,rows:[['f:0,0,0','mong','go',0],['f:1,0,0','mong','__proto__',0],['h:0,0,0','constructor','go',0],['r:0,0,0','mai','go',0],['s:0,0,0','tuong','go',0],['toString',0,0,0,0],['f_ghe',0,0,0,0],[],'x',null]});n.home(902,{x:NaN,z:0,a:0,y:0,rows:[]});n.home(903,{x:10,z:60,a:0,y:500,rows:[['f:0,0,0','mong','go',0]]})}")
    until(A,"baopaddy.frames.some(F=>F.own)",4000,A,B); pump(500,A,B)
    c=A.evaluate("()=>baopaddy.frames.filter(F=>F.own).map(F=>[F.id,Object.keys(F.d.p).join(),F.d.f.length])"); ok(c==[[901,'f:0,0,0',1]],'nhà lạ bị lọc: '+str(c))
    B.evaluate("baopaddy.coop.net.home(901,null)"); ok(until(A,"!baopaddy.frames.some(F=>F.own)",4000,A,B),'báo nhà đã dỡ thì bên kia bỏ nhà')
    # Xoài rời phòng lúc đang trên lầu: rơi xuống đất, cây hiện lại
    B.evaluate("()=>{baopaddy.coop.leave();for(let i=0;i<40;i++)baopaddy.step(.05)}")
    w=B.evaluate("t=>{const v=baopaddy;return [v.frames.length,!!v.nearSolid(t[0],t[1],.3,['tree']),Math.abs(v.me.base-v.H(v.me.x,v.me.z))<.02,v.me.jy>0,v.forage.filter(f=>f.mask).length]}",NHA['t'])
    ok(w==[0,True,True,False,0],'Xoài rời phòng: nhà Mít biến mất, cây hiện lại, Xoài rơi xuống đất '+str(w))
    # Xoài cũng có nhà ở đúng chỗ đó: hai bên thấy nhà của nhau hiện mờ
    B.evaluate("d=>{const v=baopaddy;for(const q of d.t?[0]:[]){}const s=v.freshSpot(d.x+14,d.z,0);v.attach({F:null,k:'f:0,0,0',x:d.x+2.6,z:d.z+2.6,a:.3,y:d.y+.1,r:0},'mong','tre',v.G.st);v.me.x=d.x+2;v.me.z=d.z+13;v.me.on=false;v.me.base=v.H(v.me.x,v.me.z)}",NHA)
    B.evaluate("c=>baopaddy.coop.join(c,'Xoài')",code); until(B,"baopaddy.coop.net.on&&baopaddy.ghosts.length",25000,A,B); until(A,"baopaddy.ghosts.length",4000,A,B)
    g=[B.evaluate(HOUSE),A.evaluate(HOUSE)]; ok([q['n'] for q in g]==[0,0] and [q['g'] for q in g]==[1,1],'trùng chỗ: vào lại phòng thì hai bên thấy nhà kia hiện mờ '+str([(q['n'],q['g']) for q in g]))
    B.evaluate("()=>{const v=baopaddy;v.cam({yaw:.3,pitch:.14,dist:7});for(let i=0;i<10;i++)v.step(.05)}"); pump(300,A,B); shot(B,'nhamo')
    B.evaluate("()=>{const v=baopaddy;v.detach(v.frames.find(F=>!F.own),'f:0,0,0',v.G.st)}"); ok(until(B,"baopaddy.ghosts.length==0&&baopaddy.frames.length==1",6000,A,B),'Xoài dỡ nhà mình: nhà của Mít thành nhà thật')
    if 'nha' in sys.argv:
        for r in res: print(r)
        print('giây',round(time.time()-t0)); print('LỖI' if errs else 'Không có lỗi',list(dict.fromkeys(errs))[:6]); b.close(); raise SystemExit
    # mở phòng mới: Xoài lại là số 1 như các bước sau cần
    A.evaluate("baopaddy.coop.create('Mít')"); until(A,"baopaddy.coop.net.on",20000); code=A.evaluate("baopaddy.coop.net.code")
    B.evaluate("c=>baopaddy.coop.join(c,'Xoài')",code); ok(until(B,"baopaddy.coop.net.on&&baopaddy.frames.some(F=>F.own)",25000,A,B) and A.evaluate("baopaddy.coop.mates.has(1)"),'phòng mới: Xoài lại thấy nhà của Mít')
    # 2. vị trí: Mít đứng ngoài vườn, Xoài đứng cách 4 m nhìn về phía Mít
    A.evaluate("()=>{const v=baopaddy;v.me.x=-2;v.me.z=9;v.me.ry=0.4;v.step(.001)}")
    B.evaluate("()=>{const v=baopaddy;v.me.x=-2;v.me.z=13;v.me.ry=Math.PI;v.cam({yaw:0.25,pitch:.22,dist:6});v.step(.001)}")
    pump(900,A,B)
    m=B.evaluate(MATE,0); ok(m and abs(m['x']+2)<.3 and abs(m['z']-9)<.3 and m['vis'],'Xoài thấy Mít đúng chỗ: '+str(m and (round(m['x'],2),round(m['z'],2),m['vis'])))
    ok(m and m['tag']=='Mít','bảng tên trên đầu Mít: '+str(m and m['tag']))
    # 3. đi bộ: giữ W
    A.evaluate("()=>{baopaddy.cam({yaw:3.14});dispatchEvent(new KeyboardEvent('keydown',{code:'KeyW'}))}")
    vs=pump(1200,A,B,probe=lambda:(B.evaluate(MATE,0) or {}).get('v',0))
    A.evaluate("dispatchEvent(new KeyboardEvent('keyup',{code:'KeyW'}))"); pump(500,A,B)
    a=A.evaluate(ME); m=B.evaluate(MATE,0)
    ok(max(vs)>3 and m and abs(m['x']-a['x'])<.4 and abs(m['z']-a['z'])<.4,f'Xoài thấy Mít đi: tốc độ tới {max(vs):.1f}, lệch {m and abs(m["z"]-a["z"]):.2f} m')
    # 4. nhảy
    A.evaluate("baopaddy.jump()")
    fs=pump(800,A,B,probe=lambda:(B.evaluate(MATE,0) or {}).get('f',0))
    ys=[]
    ok(any(f&8 for f in fs),'Xoài thấy Mít nhảy (cờ nhảy '+str(sum(1 for f in fs if f&8))+' lần)')
    # 5. Xoài nhìn Mít nhảy: ảnh
    A.evaluate("()=>{const v=baopaddy;v.me.x=-2;v.me.z=9;v.me.ry=0.5;v.step(.001)}"); pump(500,A,B)
    beside(B,A.evaluate(ME)); pump(300,A,B)
    A.evaluate("()=>{baopaddy.jump();for(let i=0;i<5;i++)baopaddy.step(.05)}"); A.wait_for_timeout(120); A.evaluate("baopaddy.step(.001)")
    pump(450,B); shot(B,'jump')
    # 6. cưỡi trâu
    A.evaluate("()=>{const v=baopaddy;for(let i=0;i<30;i++)v.step(.05);v.me.x=v.bufA.x+1.4;v.me.z=v.bufA.z+.6;v.step(.001);v.ride()}")
    ok(A.evaluate("baopaddy.me.ride"),'Mít lên trâu')
    A.evaluate("()=>{baopaddy.cam({yaw:2.2});dispatchEvent(new KeyboardEvent('keydown',{code:'KeyW'}))}"); pump(900,A,B)
    A.evaluate("dispatchEvent(new KeyboardEvent('keyup',{code:'KeyW'}))"); pump(600,A,B)
    m=B.evaluate(MATE,0); a=A.evaluate(ME)
    ok(m and m['f']&1 and m['buf'] and abs(m['x']-a['x'])<.5,'Xoài thấy Mít cưỡi trâu (có trâu: '+str(m and m['buf'])+')')
    ok(m and m['bufy'] is not None and abs(m['bufy'])<.12,'trâu của Mít đứng trên mặt đất, Mít ngồi trên lưng: lệch '+str(m and m['bufy'] is not None and round(m['bufy'],3)))
    beside(B,a,side=2.6,dist=7,pitch=.16); pump(400,A,B)
    shot(B,'ride')
    # bảng tên đi qua chỗ khung giờ, xu thì phải nằm dưới khung (không đè lên)
    top=B.evaluate("""()=>{const t=[...document.querySelectorAll('.tag')].find(e=>!e.hidden);if(!t)return 'không có bảng tên';const r=document.querySelector('#coin').getBoundingClientRect(),x=r.left+r.width/2,y=r.top+r.height/2;
      t.style.transform=`translate(${x}px,${y}px) translate(-50%,-50%)`;const i=document.querySelector('#info');i.style.pointerEvents=t.style.pointerEvents='auto';const e=document.elementFromPoint(x,y);i.style.pointerEvents=t.style.pointerEvents='';return e&&e.closest('#info')?'khung xu':e&&e.closest('.tag')?'bảng tên':(e&&(e.id||e.tagName))}""")
    ok(top=='khung xu','bảng tên của Mít đi qua khung xu thì nằm dưới khung: trên cùng là '+str(top))
    # 7. Xoài bấm "Đến chỗ bạn" trong bảng Chơi cùng
    A.evaluate("()=>{const v=baopaddy;v.ride();v.me.x=-30;v.me.z=60;v.me.ry=1;for(let i=0;i<4;i++)v.step(.05)}"); pump(600,A,B)
    B.evaluate("()=>{baopaddy.coop.open();for(let i=0;i<3;i++)baopaddy.step(.05)}")
    B.evaluate("document.querySelector('#coopL [data-go=\"0\"]').click()")
    a=A.evaluate(ME); bm=B.evaluate(ME)
    ok(abs(bm['x']-a['x'])<3 and abs(bm['z']-a['z'])<3 and B.evaluate("document.querySelector('#coop').hidden"),f'đến chỗ bạn: Xoài ở ({bm["x"]:.1f}, {bm["z"]:.1f}), Mít ở ({a["x"]:.1f}, {a["z"]:.1f})')
    # 8. Mít nhìn Xoài vừa tới, Xoài vẫy rìu: ảnh
    B.evaluate("()=>{const v=baopaddy;v.pick(2);v.step(.001)}"); beside(B,a,side=-1.9); pump(500,A,B)
    A.evaluate("()=>{const v=baopaddy;v.cam({yaw:v.me.ry,pitch:.18,dist:6});v.step(.001)}"); pump(300,A,B)
    shot(A,'arrive')
    m=A.evaluate(MATE,1); ok(m and m['vis'] and m['tag']=='Xoài','Mít thấy Xoài, bảng tên: '+str(m and m['tag']))
    # 8b. biểu cảm và câu nhắn: có thêm Cam trong phòng để thử chủ phòng chuyển tin giữa hai khách
    Cc=b.new_context(viewport={'width':960,'height':600}); C=page(ctx=Cc); C.evaluate("c=>baopaddy.coop.join(c,'Cam')",code)
    ok(until(C,"baopaddy.coop.mates.size==2",25000,A,B,C),'Cam vào phòng, thấy hai bạn'); pump(400,A,B,C)
    EMO="k=>{const m=baopaddy.coop.mates.get(k);return m?[m.em&&m.em.k,!!(m.bub&&m.bub.el.querySelector('svg')),m.bub&&!m.bub.el.querySelector('svg')?m.bub.el.textContent:'',+m.av.aR.rotation.z.toFixed(2)]:null}"
    B.evaluate("()=>{const k=c=>dispatchEvent(new KeyboardEvent('keydown',{code:c}));k('KeyT');k('Digit1')}"); pump(700,A,B,C)
    e=[A.evaluate(EMO,1),C.evaluate(EMO,1),B.evaluate("()=>{const v=baopaddy;return [v.me.em&&v.me.em.k,v.hero.aR.rotation.z>1.5]}")]
    A.evaluate("()=>{const m=baopaddy.coop.mates.get(1);m.bub&&(m.bub.end+=20000)}") # máy thử vẽ chậm: giữ biểu tượng cho kịp chụp
    ok(e[0] and e[0][:3]==[0,True,''] and e[0][3]>1.5 and e[1][0]==0 and e[2]==[0,True],'Xoài vẫy chào (T rồi 1): Mít, Cam và chính Xoài đều thấy '+str(e)); shot(A,'vay')
    B.evaluate("()=>{const v=baopaddy;dispatchEvent(new KeyboardEvent('keydown',{code:'Enter'}));const t=document.querySelector('#emoT');t.value='  Ra hồ câu cá <b>không</b>? ';t.form.requestSubmit()}"); pump(500,A,B,C)
    e=[A.evaluate(EMO,1),C.evaluate(EMO,1)]; L="()=>[...document.querySelectorAll('#chat div')].map(d=>d.textContent).filter(s=>!s.startsWith('Mẹo'))"
    T='Ra hồ câu cá <b>không</b>?'; ok(e[0][2]==T==e[1][2] and A.evaluate(L)==['Xoài '+T]==C.evaluate(L) and B.evaluate(L)==['Bạn '+T] and B.evaluate("document.querySelector('#emo').hidden"),'Xoài nhắn cả phòng: '+str([e[0][2],A.evaluate(L),B.evaluate(L)])); shot(A,'nhan')
    # đi thì điệu múa dừng ở cả hai bên
    B.evaluate("()=>{baopaddy.coop.emo(5)}"); pump(700,A,B,C); d0=A.evaluate(EMO,1)[0]
    B.evaluate("dispatchEvent(new KeyboardEvent('keydown',{code:'KeyS'}))"); pump(900,A,B,C); B.evaluate("dispatchEvent(new KeyboardEvent('keyup',{code:'KeyS'}))")
    ok(d0==5 and A.evaluate(EMO,1)[0] is None and B.evaluate("baopaddy.me.em==null"),'đang múa mà bước đi thì dừng múa')
    # tin lạ và gửi dồn dập
    pump(5200,A,B,C); B.evaluate("()=>{const n=baopaddy.coop.net;n.send({t:'e',k:49});n.send({t:'e',k:'constructor'});n.send({t:'e',k:-1,m:{a:1}});n.send({t:'e',k:-1,m:'a\u202e'+'b\u0301'.repeat(3)+'c'+'\u0301'.repeat(40)+'x'.repeat(500)});for(let i=0;i<30;i++)n.send({t:'e',k:-1,m:'lần '+i})}"); pump(700,A,B,C)
    l=A.evaluate(L); x=A.evaluate("()=>{const d=[...document.querySelectorAll('#chat div')].find(d=>d.textContent.includes('xxx'));return d?[d.textContent.length,/[\u202e]|\u0301{3}/.test(d.textContent)]:null}")
    ok(x and x[0]<=90 and not x[1] and sum('lần' in s for s in l)<=5,'tin lạ bị bỏ, câu dài bị cắt, gửi 30 câu liền chỉ nhận vài câu: '+str([x,sum('lần' in s for s in l)]))
    C.close(); Cc.close(); ok(until(A,"baopaddy.coop.mates.size==1",8000,A,B),'Cam đóng trang'); beside(B,A.evaluate(ME),side=-1.9); pump(400,A,B)
    # góc nhìn thứ nhất: capy của mình ẩn, bạn vẫn hiện
    B.evaluate("a=>{const v=baopaddy;v.me.ry=Math.atan2(a.x-v.me.x,a.z-v.me.z);v.step(.001)}",A.evaluate(ME)); pump(400,A,B)
    A.evaluate("()=>{const v=baopaddy,m=v.coop.mates.get(1).s,a=Math.atan2(-(m.x-v.me.x),-(m.z-v.me.z));v.me.x+=Math.sin(a)*2;v.me.z+=Math.cos(a)*2;v.cam({fp:true,yaw:a,fpPitch:.08});for(let i=0;i<6;i++)v.step(.05)}"); pump(300,A,B)
    m=A.evaluate(MATE,1)
    ok(m and m['vis'] and m['tag']=='Xoài','góc nhìn thứ nhất: vẫn thấy Xoài và bảng tên')
    ok(B.evaluate(MATE,0)['vis'],'Mít đang nhìn thứ nhất: Xoài vẫn thấy Mít')
    shot(A,'fp')
    A.evaluate("()=>{baopaddy.cam({fp:false});baopaddy.step(.05)}")
    # 9. bản đồ: chấm của bạn
    ok(A.evaluate("baopaddy.coop.pins().length")==1,'chấm bạn trên bản đồ')
    # 10. đổi đồ: Mít đội mũ rơm
    A.evaluate("()=>{const v=baopaddy;Object.assign(v.G.look,{sp:'nguoi',hat:'rom',hair:'bim',hc:3,sk:2});v.rebuildHero()}")
    ok(until(B,"(l=>l&&l.hat=='rom'&&l.sp=='nguoi'&&l.hair=='bim'&&l.hc==3&&l.sk==2)(baopaddy.coop.mates.get(0)?.l)",4000,A,B),'Xoài thấy Mít là người tóc hai bím, đổi mũ rơm')
    # 10b. tin lạ: bộ đồ không có thật ('constructor', '__proto__') thì về mặc định, game không hỏng
    B.evaluate("baopaddy.coop.net.send({t:'l',n:'<b>Xoài</b>',l:{sp:'constructor',hat:'__proto__',top:'toString',c1:'99',hair:'__proto__',hc:'-1',sk:'1.5'}})")
    ok(until(A,"baopaddy.coop.mates.get(1)?.n=='<b>Xoài</b>'",4000,A,B) and A.evaluate("(m=>m.l.sp=='nguoi'&&m.l.hat=='nonla'&&m.l.c1==0&&m.l.hair=='gon'&&m.l.hc==0&&m.l.sk==0&&m.tag.textContent=='<b>Xoài</b>'&&!m.tag.querySelector('b'))(baopaddy.coop.mates.get(1))"),'tin bộ đồ lạ bị lọc, tên hiện đúng chữ')
    B.evaluate("baopaddy.coop.net.send({t:'l',n:'Xoài',l:baopaddy.G.look})")
    ok(until(A,"baopaddy.coop.mates.get(1)?.l.sp=='meo'",4000,A,B),'Xoài lại là mèo')
    # 11. vào nhà: bạn ẩn đi; mình trong nhà thì không thấy ai ngoài trời
    A.evaluate("()=>{document.querySelectorAll('.dlg').forEach(d=>d.hidden=true);baopaddy.enterHouse('home',[0.3,0.6])}"); pump(700,A,B)
    m=B.evaluate(MATE,0)
    ok(m and m['f']&512 and not m['vis'],'Mít vào nhà: Xoài không thấy Mít')
    ok(not A.evaluate("baopaddy.coop.mates.get(1).av.root.visible"),'trong nhà không thấy bạn ngoài trời')
    B.evaluate("()=>{baopaddy.coop.open();baopaddy.step(.05)}")
    ok('trong nhà' in B.evaluate("document.querySelector('#coopL').textContent"),'danh sách ghi Mít đang trong nhà')
    A.evaluate("baopaddy.exitHouse()"); pump(700,A,B)
    ok(B.evaluate(MATE,0)['vis'],'Mít ra khỏi nhà: Xoài lại thấy Mít')
    # 12. bảng Chơi cùng của chủ phòng: ảnh
    A.evaluate("()=>{baopaddy.coop.open();for(let i=0;i<3;i++)baopaddy.step(.05)}"); pump(600,A,B)
    shot(A,'panel')
    A.evaluate("document.querySelector('#coop').hidden=true")
    link=A.evaluate("document.querySelector('#coopLink').value")
    ok(('?phong='+code) in link,'link mời: '+link.split('/')[-1])
    # 13. Xoài rời phòng
    B.evaluate("document.querySelector('#coopLeave').click()")
    ok(until(A,"baopaddy.coop.mates.size==0",5000,A,B),'Xoài rời phòng: Mít không còn thấy')
    # 14. mở link mời: tự vào phòng (tên Xoài đã nhớ trong máy)
    B.close(); B=page(link,Bc)
    ok(until(A,"baopaddy.coop.mates.size==1",25000,A,B),'mở link mời là vào thẳng phòng')
    ok(until(B,"baopaddy.frames.some(F=>F.own)",6000,A,B),'người vào sau cũng thấy nhà của Mít')
    # 15. đóng hẳn trang: chủ phòng xóa bạn ngay
    B.close()
    ok(until(A,"baopaddy.coop.mates.size==0",8000,A),'Xoài đóng trang: Mít thấy Xoài rời đi')
    # 16. mã sai
    C=page(ctx=Bc); C.evaluate("baopaddy.coop.join('ZZZZZ','Xoài')")
    ok(until(C,"!baopaddy.coop.net.on&&!baopaddy.coop.net.busy",30000),'mã sai: '+C.evaluate("document.querySelector('#coopMsg').textContent"))
    # 17. chủ phòng thoát: khách được báo, không còn ai
    C.evaluate("c=>baopaddy.coop.join(c,'Xoài')",code)
    ok(until(C,"baopaddy.coop.mates.size==1",25000,A,C),'Xoài vào lại')
    A.evaluate("baopaddy.coop.leave()")
    ok(until(C,"!baopaddy.coop.net.on&&baopaddy.coop.mates.size==0",8000,C),'chủ phòng thoát: '+C.evaluate("document.querySelector('#coopMsg').textContent"))
    for r in res: print(r)
    print('giây',round(time.time()-t0)); b.close()
finally:
    if srv: srv.terminate()
print('LỖI' if errs else 'Không có lỗi',list(dict.fromkeys(errs))[:6])
