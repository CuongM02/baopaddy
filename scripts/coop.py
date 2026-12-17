"""Thử "Chơi cùng" với hai trình duyệt riêng (hai bản lưu riêng). Chạy sau `npm run single`: python3 scripts/coop.py [--cloud]
Tự bật máy chủ PeerJS trên máy (node_modules/peer, cổng 9000); hai trang mở với ?peer=127.0.0.1:9000.
--cloud: dùng máy chủ PeerJS công khai như bản đăng web (cần mạng).
Mít tạo phòng, Xoài vào bằng mã; cả hai đi, nhảy, cưỡi trâu, vào nhà, đổi đồ, rời phòng. Ảnh lưu ở shots/coop_*.png."""
import os, sys, time, socket, shutil, subprocess, pathlib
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
        g.evaluate("document.querySelector('#bPlay').click()"); g.wait_for_timeout(600)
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
        g.evaluate("document.querySelectorAll('.fl').forEach(e=>e.remove())"); g.evaluate(SNAP); g.screenshot(path=f'{OUT}/coop_{n}.png')
    MATE="k=>{const m=baopaddy.coop.mates.get(k);return m&&m.s?{x:m.s.x,y:m.s.y,z:m.s.z,f:m.s.f,v:m.s.v,n:m.n,vis:m.av.root.visible,tag:!m.tag.hidden&&m.tag.textContent,buf:!!(m.buf&&m.buf.root.visible),hat:m.l.hat}:null}"
    ME="()=>{const v=baopaddy,p=v.camera&&v.me;return {x:v.me.x,z:v.me.z,ride:v.me.ride}}"
    t0=time.time()
    A=page(); Bc=b.new_context(viewport={'width':960,'height':600}); B=page(ctx=Bc)
    # 1. tạo phòng, vào phòng
    A.evaluate("baopaddy.coop.create('Mít')")
    ok(until(A,"baopaddy.coop.net.on",20000),'tạo phòng: '+A.evaluate("document.querySelector('#coopMsg').textContent"))
    code=A.evaluate("baopaddy.coop.net.code"); ok(len(code)==5,'mã phòng '+code)
    B.evaluate("c=>baopaddy.coop.join(c,'Xoài')",code)
    ok(until(B,"baopaddy.coop.net.on&&baopaddy.coop.mates.size==1",25000,A,B),'Xoài vào phòng: '+B.evaluate("document.querySelector('#coopMsg').textContent"))
    ok(until(A,"baopaddy.coop.mates.size==1",5000,A,B),'Mít thấy Xoài vào')
    ok(B.evaluate("baopaddy.coop.mates.get(0)?.n")=='Mít' and A.evaluate("baopaddy.coop.mates.get(1)?.n")=='Xoài','tên hai bên: '+str(B.evaluate("baopaddy.coop.mates.get(0)?.n"))+' / '+str(A.evaluate("baopaddy.coop.mates.get(1)?.n")))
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
    A.evaluate("()=>{const v=baopaddy;v.me.x=-2;v.me.z=9;v.me.ry=0.3;v.step(.001)}"); pump(500,A,B)
    A.evaluate("()=>{baopaddy.jump();for(let i=0;i<4;i++)baopaddy.step(.05)}"); pump(160,A); B.wait_for_timeout(250)
    shot(B,'jump')
    # 6. cưỡi trâu
    A.evaluate("()=>{const v=baopaddy;for(let i=0;i<30;i++)v.step(.05);v.me.x=v.bufA.x+1.4;v.me.z=v.bufA.z+.6;v.step(.001);v.ride()}")
    ok(A.evaluate("baopaddy.me.ride"),'Mít lên trâu')
    A.evaluate("()=>{baopaddy.cam({yaw:2.2});dispatchEvent(new KeyboardEvent('keydown',{code:'KeyW'}))}"); pump(900,A,B)
    A.evaluate("dispatchEvent(new KeyboardEvent('keyup',{code:'KeyW'}))"); pump(600,A,B)
    m=B.evaluate(MATE,0); a=A.evaluate(ME)
    ok(m and m['f']&1 and m['buf'] and abs(m['x']-a['x'])<.5,'Xoài thấy Mít cưỡi trâu (có trâu: '+str(m and m['buf'])+')')
    B.evaluate("a=>{const v=baopaddy;v.me.x=a.x+3.2;v.me.z=a.z+3.4;v.me.ry=-2.4;v.cam({yaw:0.75,pitch:.2,dist:5.5});v.step(.001)}",a); pump(300,A,B)
    shot(B,'ride')
    # 7. Xoài bấm "Đến chỗ bạn" trong bảng Chơi cùng
    A.evaluate("()=>{const v=baopaddy;v.ride();v.me.x=-30;v.me.z=60;v.me.ry=1;for(let i=0;i<4;i++)v.step(.05)}"); pump(600,A,B)
    B.evaluate("()=>{baopaddy.coop.open();for(let i=0;i<3;i++)baopaddy.step(.05)}")
    B.evaluate("document.querySelector('#coopL [data-go=\"0\"]').click()")
    a=A.evaluate(ME); bm=B.evaluate(ME)
    ok(abs(bm['x']-a['x'])<3 and abs(bm['z']-a['z'])<3 and B.evaluate("document.querySelector('#coop').hidden"),f'đến chỗ bạn: Xoài ở ({bm["x"]:.1f}, {bm["z"]:.1f}), Mít ở ({a["x"]:.1f}, {a["z"]:.1f})')
    # 8. Mít nhìn Xoài vừa tới, Xoài vẫy rìu: ảnh
    B.evaluate("()=>{const v=baopaddy;v.pick(2);v.me.ry=-2.3;v.step(.001)}"); pump(500,A,B)
    A.evaluate("()=>{const v=baopaddy;v.me.ry=0.8;v.cam({yaw:-2.6,pitch:.18,dist:5});v.step(.001)}"); pump(300,A,B)
    shot(A,'arrive')
    m=A.evaluate(MATE,1); ok(m and m['vis'] and m['tag']=='Xoài','Mít thấy Xoài, bảng tên: '+str(m and m['tag']))
    # 9. bản đồ: chấm của bạn
    ok(A.evaluate("baopaddy.coop.pins().length")==1,'chấm bạn trên bản đồ')
    # 10. đổi đồ: Mít đội mũ rơm
    A.evaluate("()=>{const v=baopaddy;v.G.look.hat='rom';v.rebuildHero()}")
    ok(until(B,"baopaddy.coop.mates.get(0)?.l.hat=='rom'",4000,A,B),'Xoài thấy Mít đổi mũ rơm')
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
