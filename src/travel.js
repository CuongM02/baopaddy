// Đi lại kiểu mới: chèo thuyền (me.boat), lặn (me.dive), cưỡi Chim Lạc (me.fly), và mọi việc gắn với chúng:
// thả thuyền, hết hơi thì tự nổi, nhặt ngọc trai, kết bạn với sinh vật biển, Thuồng Luồng, gọi chim, mở rương ngoài trời,
// màu nước khi máy quay ở dưới mặt biển. main.js gọi move() thay cho đi bộ khi busy(), pose() sau khi đặt dáng, view() ở cuối step().
// o: { G(), hero(), me, scene, keys, H, depAt, wlAt, solid, burst, toast, say, float, ui, bump, SFX, IC, MATS, prize, swing, heart, coinWord... }
import { $, PI, sin, cos, hypot, min, max, abs, atan2, clamp, lerp, sm, C, T3 } from './kit.js';
import { U } from './materials.js';
import { swell, isSea, HALF } from './terrain.js';
import { BOATS, boatMesh, stepBoat, floatBoat, wakeMesh, stepWake, boatPose, divePose, flyPose, helmet } from './boats.js';
import { seaG, stepSea, hideSea, seaFriend, seaCount, seaAll, TL, trenchD } from './sealife.js';
import { nodesNear, stepNodes, underFx, seaDepth } from './seafloor.js';
import { birdsG, stepBirds, lacBird } from './birds.js';
import { puffs } from './fx.js';
import { deckAt, LOOT, DRUM } from './places.js';
import { GEAR } from './data.js';

const DEEPEST = 1.75, // nước sâu từ đây thì lặn được
  BACK = 3; // số ngày san hô, ngọc trai mọc lại
const tmp = C(0),
  colA = C('#2aa5ad'),
  colB = C('#0c4058'),
  colC = C('#03131f');

export function makeTravel(o) {
  const { me, scene, keys, H, depAt, wlAt, SFX, IC } = o,
    root = new T3.Group();
  scene.add(root, seaG, birdsG);
  root.add(wakeMesh());
  const fx = underFx(),
    bub = puffs({ n: 16, r: 0.12, v: [0, 1.25, 0], life: 2.6, s0: 0.06, s1: 0.17, c0: '#dff8ff', a: 0.9, sw: 0.25, bub: 1, seed: 6 });
  bub.visible = false;
  root.add(fx.g, bub);
  const far = U.far.value;
  let boat = null, // thuyền đang có ngoài đời: { k, x, z, a, v, g }
    helm = null,
    lac = null,
    tt = 0,
    push = null,
    under = false,
    nodeT = 0,
    beat = 0,
    hi = 0, // đang ở cao bao nhiêu trên lưng chim, 0 tới 1
    said = {};
  const G = () => o.G(),
    once = (k, f) => said[k] || ((said[k] = 1), f()),
    touch = document.body.classList.contains('tc') || 'ontouchstart' in window,
    maxAir = () => (G().gear.bua ? 1e9 : G().gear.mulan ? 170 : 42);

  /* ---------- thuyền ---------- */
  function setBoat(k, x, z, a) {
    if (boat && boat.k != k) {
      root.remove(boat.g);
      boat = null;
    }
    if (!boat) {
      boat = { k, v: 0, g: boatMesh(k) };
      root.add(boat.g);
    }
    Object.assign(boat, { x, z, a, v: 0, px: 0, pz: 0 });
    G().boat = { k, x, z, a };
  }
  /** Gọi khi mở bản lưu: đặt lại thuyền đang đậu. */
  function load() {
    me.boat = me.fly = null;
    me.dive = false;
    me.air = maxAir();
    if (boat) root.remove(boat.g);
    boat = null;
    const b = G().boat;
    if (b && BOATS[b.k] && G().gear[b.k]) setBoat(b.k, +b.x || 0, +b.z || 0, +b.a || 0);
    if (lac) (root.remove(lac.g), (lac = null));
  }
  /** Chỗ nước đủ sâu phía trước mặt để thả thuyền k, hoặc null. */
  function launchAt(k) {
    const D = BOATS[k];
    for (let d = D.len + 1; d < D.len + 7; d += 0.8)
      for (const a of [0, 0.5, -0.5, 1.1, -1.1]) {
        const x = me.x + sin(me.ry + a) * d,
          z = me.z + cos(me.ry + a) * d;
        let ok = 1;
        for (let i = 0; i < 8 && ok; i++) ok = depAt(x + cos(i * 0.785) * D.len, z + sin(i * 0.785) * D.len) > D.dr + 0.15;
        if (ok && depAt(x, z) > D.dr + 0.15) return { x, z };
      }
    return null;
  }
  function launch(k) {
    const p = launchAt(k);
    if (!p) return SFX.no();
    setBoat(k, p.x, p.z, me.ry);
    o.burst(p.x, wlAt(p.x, p.z) + 0.2, p.z, ['#dff4f6', '#9edcf5'], 34, 2.6, 2.4);
    SFX.splash();
    o.toast('Đã thả thuyền', GEAR[k].n + ', lại gần bấm E để lên', IC[k]);
  }
  const owned = () => ['buom', 'thung'].filter((k) => G().gear[k]);
  function board() {
    if (me.ride) return;
    me.boat = boat;
    me.swim = me.dive = me.on = false;
    me.jy = me.jv = 0;
    me.ry = boat.a;
    SFX.land();
    o.bump('boat');
    if (boat.k == 'buom') o.bump('sail');
    once('lai', () => o.toast(GEAR[boat.k].n, boat.k == 'buom' ? 'Phím đi để lái, giữ Shift cho buồm căng gió' : 'Phím đi để chèo, giữ Shift chèo nhanh', IC[boat.k]));
  }
  /** Nhớ kết quả trong một phần tư giây: mấy việc dò quanh này hỏi độ cao đất hàng trăm lần. */
  const memo = (f) => {
    let t = -9,
      v;
    return () => (abs(tt - t) > 0.25 ? ((t = tt), (v = f())) : v);
  };
  /** Chỗ đứng được gần thuyền: ưu tiên cầu tàu, bờ cạn; không có thì null (nhảy xuống nước). */
  const landing = memo(() => {
    let b = null,
      bd = 1e9;
    for (let r = 1; r < 5.2; r += 0.7)
      for (let i = 0; i < 14; i++) {
        const a = (i / 14) * 6.283,
          x = boat.x + cos(a) * r,
          z = boat.z + sin(a) * r;
        if (depAt(x, z) > 0.45) continue;
        const d = r - (deckAt(x, z) != null ? 1 : 0);
        if (d < bd) (bd = d), (b = [x, z]);
      }
    return b;
  });
  function leave() {
    const p = landing();
    me.boat = null;
    boat.v = 0;
    G().boat = { k: boat.k, x: boat.x, z: boat.z, a: boat.a };
    if (p) [me.x, me.z] = p;
    else {
      const r = BOATS[boat.k].r + 1;
      me.x = boat.x + cos(boat.a) * r;
      me.z = boat.z - sin(boat.a) * r;
      o.burst(me.x, wlAt(me.x, me.z) + 0.2, me.z, ['#dff4f6', '#9edcf5'], 26, 2.4, 2);
      SFX.splash();
    }
    me.vx = me.vz = 0;
    me.fy = 0;
  }

  /* ---------- lặn ---------- */
  const canDive = () => me.swim && depAt(me.x, me.z) > DEEPEST;
  function dive() {
    if (!canDive()) return;
    me.dive = true;
    me.swim = false;
    me.y = wlAt(me.x, me.z) - 1.15;
    me.vy = -2.2;
    SFX.splash();
    o.bump('dive');
    once('lan', () => o.toast('Lặn xuống nước', touch ? 'Giữ Lên, Xuống để nổi và chìm' : 'Giữ Space để nổi lên, Q để xuống sâu', IC.mulan));
  }
  function surface() {
    me.dive = false;
    me.vy = 0;
    hero().root.rotation.x = 0;
    o.burst(me.x, wlAt(me.x, me.z) + 0.1, me.z, ['#dff4f6', '#9edcf5'], 14, 1.8, 1.4);
    SFX.water();
  }
  const hero = () => o.hero();

  /* ---------- Chim Lạc ---------- */
  function lacCome(wild) {
    if (!lac) {
      lac = { g: lacBird(), ph: 0, amp: 1 };
      root.add(lac.g);
    }
    const a = me.ry + 0.7,
      d = wild ? 6.4 : 3.6;
    let tx = me.x + sin(a) * d,
      tz = me.z + cos(a) * d;
    for (let i = 0; i < 12; i++) {
      const b = a + i * 0.52,
        x = me.x + sin(b) * d,
        z = me.z + cos(b) * d;
      if (depAt(x, z) < 0.1 && abs(H(x, z) - H(me.x, me.z)) < 2) {
        tx = x;
        tz = z;
        break;
      }
    }
    Object.assign(lac, { mode: 'den', t: 0, tx, tz, x: tx + 60, z: tz - 50, y: H(tx, tz) + 60, ry: 0, wait: 70 });
    SFX.lac();
  }
  /** Phím G: gọi chim đã quen. */
  function call() {
    if (!G().lac.on) return false;
    if (busy() || o.inside() || me.ride || me.sit || me.swim) return true;
    if (o.yard()) return o.toast('Chim Lạc', 'Ở vườn bạn bè thì chim không tới', IC.lac), true;
    if (depAt(me.x, me.z) > 0.3) return o.toast('Chim Lạc', 'Lên chỗ khô ráo rồi gọi nhé', IC.lac), true;
    lacCome();
    return true;
  }
  function mount() {
    me.fly = { v: 0, vy: 2.5, down: 0 };
    me.swim = me.dive = me.on = false;
    me.x = lac.x;
    me.z = lac.z;
    me.y = lac.y;
    me.ry = lac.ry;
    lac.mode = 'bay';
    SFX.lac();
    o.bump('fly');
    once('bay', () => o.toast('Cưỡi Chim Lạc', touch ? 'Giữ Lên, Xuống để đổi độ cao, Làm để đáp' : 'Space bay lên, Q bay xuống, Shift bay nhanh, E để đáp', IC.lac));
  }
  function dismount() {
    me.fly = null;
    const g = max(H(me.x, me.z), wlAt(me.x, me.z));
    hero().root.rotation.x = 0;
    lac.mode = 'dau';
    lac.wait = 70;
    me.x += cos(me.ry) * 1.7;
    me.z -= sin(me.ry) * 1.7;
    [me.x, me.z] = o.solid(me.x, me.z, 0.34);
    me.vx = me.vz = 0;
    me.fy = 0;
    if (depAt(me.x, me.z) > 0.85) lac.mode = 'di';
    return g;
  }

  const busy = () => !!(me.boat || me.dive || me.fly);
  /** Lên xuống: phím hoặc nút giữ trên màn hình cảm ứng. */
  const lift = () => (keys.Space || keys.Up ? 1 : 0) - (keys.KeyQ || keys.Down ? 1 : 0);

  /** Một bước di chuyển. (wx, wz): hướng muốn đi theo máy quay, độ dài 0..1. */
  function move(dt, wx, wz, run, go) {
    const il = min(1, hypot(wx, wz)),
      up = go ? lift() : 0;
    if (me.boat) {
      const b = me.boat;
      stepBoat(b, dt, wx, wz, run, depAt, o.solid);
      G().boat.x = b.x;
      G().boat.z = b.z;
      G().boat.a = b.a;
      me.vx = sin(b.a) * b.v;
      me.vz = cos(b.a) * b.v;
      me.ry = b.a;
      return;
    }
    if (me.dive) {
      const wl = wlAt(me.x, me.z),
        fast = G().gear.bua ? 1.35 : 1,
        sp = (run ? 5.6 : 3.7) * fast,
        out = me.air <= 0 && !G().gear.bua,
        k = 1 - Math.exp(-dt * 3.2);
      me.vx += (wx * sp - me.vx) * k;
      me.vz += (wz * sp - me.vz) * k;
      me.vy = lerp(me.vy || 0, (out ? 1.25 : up) * 3.1 * fast, k);
      if (push) {
        me.vx += push[0] * dt;
        me.vz += push[1] * dt;
        if ((push[2] -= dt) < 0) push = null;
      }
      if (il > 0.05) me.ry = o.turn(me.ry, atan2(wx, wz), 1 - Math.exp(-dt * 6));
      const [nx, nz] = o.solid(me.x + me.vx * dt, me.z + me.vz * dt, 0.4, me.y);
      // vách đá dựng đứng: không chui qua, trườn lên theo
      const floor = H(nx, nz) + 0.55;
      if (floor - me.y < 1.2) (me.x = nx), (me.z = nz);
      me.y = max(me.y + me.vy * dt, H(me.x, me.z) + 0.55);
      me.air = max(0, me.air - dt);
      if (out) once('hoi' + Math.floor(tt / 20), () => o.toast('Hết hơi rồi', 'Nổi lên thở một chút nhé' + (G().gear.mulan ? '' : '. Làm mũ lặn ở bàn chế tạo thì lặn được lâu hơn'), IC.mulan));
      if (me.y > wl - 0.78 && me.vy > -0.1) surface();
      else if (depAt(me.x, me.z) < 1.15) surface();
      return;
    }
    if (me.fly) {
      const f = me.fly,
        g = max(H(me.x, me.z), wlAt(me.x, me.z)),
        sp = il * (run ? 25 : 15.5);
      if (il > 0.05) me.ry = o.turn(me.ry, atan2(wx, wz), 1 - Math.exp(-dt * 1.9));
      f.bank = lerp(f.bank || 0, il > 0.05 ? clamp(sin(atan2(wx, wz) - me.ry), -1, 1) : 0, min(1, dt * 2.5));
      f.v = lerp(f.v, sp, 1 - Math.exp(-dt * 1.3));
      if (up > 0) f.down = 0;
      if (f.down && o.hot(me.x, me.z)) {
        f.down = 0;
        o.toast('Nóng quá!', 'Chim Lạc không đáp xuống dung nham đâu', IC.lac);
      }
      f.vy = lerp(f.vy, f.down ? -13 : up * 9, 1 - Math.exp(-dt * 2.2));
      me.vx = sin(me.ry) * f.v;
      me.vz = cos(me.ry) * f.v;
      const E = HALF - 28;
      me.x = clamp(me.x + me.vx * dt, -E, E);
      me.z = clamp(me.z + me.vz * dt, -E, E);
      me.y = min(me.y + f.vy * dt, 135);
      // núi phía trước thì tự nâng lên
      const a = max(g, H(me.x + sin(me.ry) * (6 + f.v * 0.6), me.z + cos(me.ry) * (6 + f.v * 0.6))) + (f.down ? 1.3 : 2.6);
      if (me.y < a) me.y = min(a, me.y + (4 + (a - me.y) * 3.4) * dt);
      me.y = max(me.y, g + 1.25);
      if (f.down && me.y < g + 1.7) dismount();
      if (il > 0.2 && f.down) f.down = 0;
    }
  }

  /** Đặt dáng người và độ cao sau bước di chuyển. Trả về độ cao gốc nhân vật. */
  function pose(dt, t) {
    const hr = hero(),
      v = hypot(me.vx, me.vz);
    if (me.boat) {
      const b = me.boat,
        D = BOATS[b.k],
        y = floatBoat(b.g, b, t, dt, wlAt(b.x, b.z));
      const ar = hr.aR.rotation.x;
      boatPose(hr, b.k, t, abs(b.v), b.g.userData.oar);
      hr.hold.visible = !!me.fish;
      if (me.fish || me.act) hr.aR.rotation.set(me.act ? ar : -0.9, 0, 0);
      me.x = b.x + sin(b.a) * D.sz;
      me.z = b.z + cos(b.a) * D.sz;
      me.y = me.base = y + D.sy - (b.k == 'thung' ? 0.1 : 0.44) + D.sz * sin(b.g.rotation.x) * -1;
      hr.root.rotation.order = 'YXZ';
      hr.root.rotation.x = b.g.rotation.x;
      hr.root.rotation.z = b.g.rotation.z;
    } else if (me.dive) {
      const ar = hr.aR.rotation.x;
      divePose(hr, t, hypot(v, me.vy || 0) * 0.8, clamp((me.vy || 0) * 0.22, -0.8, 0.6));
      hr.hold.visible = false;
      if (me.act) hr.aR.rotation.x = ar;
      me.base = me.y;
    } else if (me.fly) {
      flyPose(hr, t);
      hr.hold.visible = false;
      hr.root.rotation.order = 'YXZ';
      hr.root.rotation.x = -clamp(me.fly.vy * 0.04, -0.4, 0.3);
      hr.root.rotation.z = -(me.fly.bank || 0) * 0.45;
      me.base = me.y;
    }
    return me.y;
  }
  const clear = () => {
    const r = hero().root.rotation;
    r.x = r.z = 0;
  };

  /* ---------- sinh vật, đồ nhặt ---------- */
  const tlState = () => ((G().tl.n || 0) >= 3 ? 2 : G().tl.day === G().day ? 1 : 0);
  function hearts(q, dy = 1) {
    for (let i = 0; i < 4; i++) setTimeout(() => o.float(q.x + (i - 1.5) * 0.4, q.y + dy, q.z, o.heart), i * 150);
  }
  /** Vuốt ve, cho ăn; mỗi loài mỗi ngày tặng lại một món. */
  function greet(f) {
    const g = G(),
      B = (g.ban ||= {}),
      m = (B[f.k] ||= {});
    me.act = { t: 0, pet: 1, f() {} };
    if (f.k == 'tl') return offer();
    if (f.k == 'bach') {
      const fish = o.anyFish();
      if (m.day === g.day) return hearts(f.o, 1), SFX.pet();
      if (!fish) return o.toast('Bạch tuộc đang đói', 'Câu một con cá rồi mang lại đây', IC.ca);
      g.prod[fish]--;
      m.day = g.day;
      g.coin += 60;
      g.res.ngoc = (g.res.ngoc || 0) + 1;
      o.toast('Bạch tuộc tặng lại', '60 xu và 1 ngọc trai', IC.ngoc);
      hearts(f.o, 1);
      SFX.big();
      return o.ui();
    }
    f.o.pet = 2.4;
    hearts(f.o, f.k == 'voi' ? 3 : f.k == 'curua' ? 4 : 1);
    SFX.pet();
    if (f.k == 'voi') SFX.whale();
    if (!m.n) {
      m.n = 1;
      const T = { rua: 'Rùa biển hiền khô', duoi: 'Cá đuối dang cánh chào', heo: 'Cá heo thích đua với thuyền', voi: 'Cá voi hát cho bạn nghe', cau: 'Hải cẩu nằm phơi nắng cả ngày', den: 'Cá đèn soi đường trong vực', curua: 'Cụ đã bơi ở đây từ khi có biển' };
      setTimeout(() => o.toast('Bạn mới dưới biển! +25 xu', T[f.k], IC.rua), 500);
      g.coin += 25;
    }
    if (m.day !== g.day && (f.k == 'curua' || f.k == 'rua' || f.k == 'voi')) {
      const k = f.k == 'rua' ? 'sanho' : 'ngoc',
        n = f.k == 'curua' ? 2 : 1;
      g.res[k] = (g.res[k] || 0) + n;
      setTimeout(() => o.say(`+${n} ${o.MATS[k].n.toLowerCase()}`), 700);
    }
    m.day = g.day;
    o.bump('vuot');
    o.ui();
  }
  function offer() {
    const g = G(),
      s = tlState();
    if (s) return hearts(TL, 2.4), SFX.pet();
    if (!(g.res.ngoc > 0)) return o.toast('Thuồng Luồng nhìn bạn dè chừng', 'Nó thích ngọc trai. Tìm trong con trai khổng lồ', IC.ngoc);
    g.res.ngoc--;
    g.tl.n = (g.tl.n || 0) + 1;
    g.tl.day = g.day;
    g.res.vaytl = (g.res.vaytl || 0) + 2;
    hearts(TL, 2.4);
    SFX.big();
    o.toast(g.tl.n >= 3 ? 'Đã kết bạn với Thuồng Luồng!' : 'Thuồng Luồng nhận ngọc', g.tl.n >= 3 ? 'Từ nay Vực Thẳm mở cửa với bạn. +2 vảy' : `Nó tặng lại 2 vảy. Tặng thêm ${3 - g.tl.n} viên vào ngày khác nữa là thành bạn`, IC.vaytl);
    o.bump('tl');
    o.ui();
  }
  const taken = (id) => G().day - ((G().bien ||= {})[id] ?? -9) < BACK;
  function pick(q) {
    const g = G(),
      n = q.k == 'trai' ? 1 : Math.random() < 0.4 ? 2 : 1,
      k = q.k == 'trai' ? 'ngoc' : q.k;
    g.bien[q.id] = g.day;
    g.res[k] = (g.res[k] || 0) + n;
    o.float(q.x, q.y + 1, q.z, `+${n} ${o.MATS[k].n.toLowerCase()}`);
    o.burst(q.x, q.y + 0.5, q.z, k == 'ngoc' ? ['#fff4f2', '#ffd8e8'] : k == 'rong' ? ['#58a048', '#74bc58'] : ['#f0606e', '#ffb0a0'], 16, 1.6);
    k == 'ngoc' ? SFX.chime(2) : SFX.pop();
    o.bump(k == 'ngoc' ? 'ngoc' : 'bien');
    o.ui();
  }
  function nodeNear() {
    let b = null,
      bd = 1.9;
    const fx2 = me.x + sin(me.ry) * 0.6,
      fz = me.z + cos(me.ry) * 0.6;
    for (const q of nodesNear(me.x, me.z, 4)) {
      const d = hypot(q.x - fx2, (q.y + 0.4 - me.y) * 0.7, q.z - fz);
      if (d < bd && !taken(q.id)) (bd = d), (b = q);
    }
    return b;
  }
  function chest() {
    const q = LOOT.find((c) => !c.open && hypot(c.x - me.x, c.z - me.z) < 2 && abs((c.y ?? H(c.x, c.z)) - me.y) < 2.4);
    return q && { n: 'Mở rương', f: () => o.swing(() => openChest(q)) };
  }
  function openChest(q) {
    if (q.open) return;
    q.open = 1;
    G().loot[q.id] = 1;
    o.burst(q.x, H(q.x, q.z) + 0.8, q.z, ['#f6bd3a', '#fff3d9'], 44, 3);
    o.prize(q.n, q);
    o.bump('ruong');
  }
  const fishing = () => me.fish && (me.fish.ph == 'bite' ? { n: 'Giật cần!', f: o.reel } : { n: 'Thu cần', f: o.stopFish });

  /** Việc làm được khi đang ở trên thuyền, dưới nước, trên lưng chim. */
  function ctx(it) {
    if (me.fly) return { n: me.fly.down ? 'Đang đáp…' : me.y - max(H(me.x, me.z), wlAt(me.x, me.z)) < 4 ? 'Xuống lưng chim' : 'Đáp xuống', f: () => (me.y - max(H(me.x, me.z), wlAt(me.x, me.z)) < 4 ? dismount() : (me.fly.down = 1)) };
    if (me.boat) {
      const F = fishing();
      if (F) return F;
      const p = landing(),
        out = { n: p ? (deckAt(...p) != null ? 'Lên cầu tàu' : 'Lên bờ') : 'Nhảy xuống nước', f: leave },
        fr = seaFriend(me.x, me.y, me.z);
      if (fr) return { n: frName(fr), f: () => greet(fr), alt: out };
      if (it == 'rod' && abs(me.boat.v) < 1.4) {
        const s = o.castSpot();
        if (s) return { n: 'Thả câu', f: () => o.castLine(s), alt: out };
      }
      return out;
    }
    if (me.dive) {
      const c = chest();
      if (c) return c;
      const q = nodeNear();
      if (q) return { n: q.k == 'trai' ? 'Lấy ngọc trai' : q.k == 'sanho' ? 'Nhặt cành san hô' : 'Hái rong biển', f: () => o.swing(() => pick(q)) };
      const fr = seaFriend(me.x, me.y, me.z);
      if (fr) return { n: frName(fr), f: () => greet(fr) };
      return null;
    }
    return null;
  }
  const frName = (f) => (f.k == 'bach' ? ((G().ban || {}).bach?.day === G().day ? 'Vuốt ve bạch tuộc' : 'Cho bạch tuộc ăn cá') : f.k == 'tl' ? (tlState() ? 'Vuốt ve Thuồng Luồng' : 'Tặng ngọc trai cho Thuồng Luồng') : 'Vuốt ve ' + f.n);
  /** Việc ưu tiên khi đứng trên bờ hoặc đang bơi: lên thuyền, mở rương, trống đồng, Chim Lạc, hải cẩu. */
  function first() {
    if (boat && hypot(boat.x - me.x, boat.z - me.z) < BOATS[boat.k].len + 2.1) return { n: 'Lên ' + GEAR[boat.k].n.toLowerCase(), f: board };
    if (me.swim) {
      const fr = seaFriend(me.x, me.y, me.z);
      if (fr) return { n: frName(fr), f: () => greet(fr) };
      return canDive() ? { n: 'Lặn xuống', f: dive } : null;
    }
    const c = chest();
    if (c) return c;
    if (lac && lac.mode == 'dau' && hypot(lac.x - me.x, lac.z - me.z) < 3.6) {
      const g = G();
      if (g.lac.on) return { n: 'Cưỡi Chim Lạc', f: mount, alt: { n: 'Vuốt ve', f: () => ((me.act = { t: 0, pet: 1, f() {} }), hearts({ x: lac.x, y: lac.y, z: lac.z }, 1.6), SFX.pet()) } };
      return {
        n: 'Tặng lam ngọc cho Chim Lạc',
        f: () => {
          if (!(g.res.lam > 0)) return o.toast('Chim Lạc nghiêng đầu nhìn', 'Nó thích lam ngọc, đào được ở Hang Băng', IC.lam);
          g.res.lam--;
          g.lac.on = 1;
          lac.wait = 70;
          hearts({ x: lac.x, y: lac.y, z: lac.z }, 1.8);
          SFX.big();
          o.toast('Chim Lạc thành bạn của bạn!', touch ? 'Bấm Gọi chim trong Menu để gọi ở bất cứ đâu' : 'Bấm G để gọi chim ở bất cứ đâu', IC.lac);
          document.body.classList.add('lac');
          o.bump('lac');
          o.ui();
        },
      };
    }
    if (hypot(DRUM.x - me.x, DRUM.z - me.z) < 3 && me.y > H(DRUM.x, DRUM.z) - 2)
      return {
        n: 'Đánh trống đồng',
        f: () =>
          o.swing(() => {
            SFX.drum();
            o.burst(DRUM.x, H(DRUM.x, DRUM.z) + 2.8, DRUM.z, ['#f6bd3a', '#8a8a4e'], 30, 3, 3);
            if (!lac || lac.mode == 'di' || lac.mode == 'an') {
              beat = 0.9; // tiếng trống ngân một lúc rồi chim mới tới
              setTimeout(() => o.toast('Tiếng trống vang xa…', 'Có gì đó đang bay tới từ phía mặt trời', IC.lac), 300);
            }
          }),
      };
    const s = seaFriend(me.x, me.y, me.z);
    return s && s.k == 'cau' ? { n: 'Vuốt ve hải cẩu', f: () => greet(s) } : null;
  }
  const canLaunch = memo(() => (max(depAt(me.x + sin(me.ry) * 6, me.z + cos(me.ry) * 6), depAt(me.x + sin(me.ry) * 9, me.z + cos(me.ry) * 9)) < 0.4 ? [] : owned().filter((k) => launchAt(k))));
  /** Thả thuyền, thêm vào việc đang có ở bờ nước. */
  function shore(c) {
    if (c && c.alt) return c;
    if (me.ride || me.sit || me.swim || busy() || o.inside() || o.yard() || me.act || me.fish || o.held()) return c;
    const A = canLaunch().map((k) => ({ n: 'Thả ' + GEAR[k].n.toLowerCase(), f: () => launch(k) }));
    if (!A.length) return c;
    return c ? { ...c, alt: A[0] } : { ...A[0], alt: A[1] };
  }

  /* ---------- mỗi khung hình ---------- */
  function step(dt, t, night, inside) {
    tt = t;
    const g = G(),
      swim = me.swim || me.dive;
    if (!me.dive) me.air = min(maxAir(), (me.air ?? 99) + dt * 24);
    if (!inside) {
      if (boat && boat !== me.boat) {
        const near = hypot(boat.x - me.x, boat.z - me.z) < 190;
        boat.g.visible = near;
        boat.v = 0;
        if (near) floatBoat(boat.g, boat, t, dt, wlAt(boat.x, boat.z));
      }
      stepWake(me.boat, t, night);
      if (beat > 0 && (beat -= dt) <= 0) lacCome(1);
      stepLac(dt, t);
      stepBirds(dt, { x: me.x, y: me.y, z: me.z, t, night, v: hypot(me.vx, me.vz) });
      const s = isSea(me.x, me.z) || seaNear(me.x, me.z);
      if (s && o.playing()) {
        const b = me.boat;
        stepSea(dt, { x: me.x, y: me.y, z: me.z, t, ry: me.ry, dive: me.dive, boat: !!b, swim, v: hypot(me.vx, me.vz), tl: tlState() }, ev);
        if ((nodeT -= dt) < 0 || me.dive) {
          nodeT = 0.2;
          stepNodes(seaG, dt, t, me.x, me.y, me.z, taken);
        }
        if (b && push) {
          b.px = (b.px || 0) + push[0] * dt;
          b.pz = (b.pz || 0) + push[1] * dt;
          if ((push[2] -= dt) < 0) push = null;
        }
      } else hideSea();
    }
    // mũ lặn: quả cầu kính quanh đầu
    if (me.dive && g.gear.mulan && (!helm || helm.parent !== hero().head)) {
      helm ||= helmet();
      hero().head.add(helm);
    }
    if (helm) helm.visible = !!me.dive;
    bub.visible = !!me.dive && !inside;
    if (bub.visible) bub.position.set(me.x + sin(me.ry) * 0.5, me.y + 0.9, me.z + cos(me.ry) * 0.5);
    const a = $('#air');
    if (a) {
      const on = me.dive && maxAir() < 1e6;
      if (a.hidden == on) a.hidden = !on;
      if (on) {
        a.firstElementChild.style.width = min(1, me.air / maxAir()) * 100 + '%';
        a.classList.toggle('low', me.air < 8);
      }
    }
    const mode = me.fly || me.dive ? 'ud' : canDive() ? 'cd' : '';
    if (document.body.dataset.mv != mode) {
      document.body.dataset.mv = mode;
      $('#jump').textContent = mode == 'ud' ? 'Lên' : 'Nhảy';
    }
  }
  const seaNear = (x, z) => x > 250 && (isSea(x + 45, z) || isSea(x - 45, z) || isSea(x, z + 45) || isSea(x, z - 45));
  const ev = {
    splash: (x, z, n, up) => o.burst(x, wlAt(x, z) + 0.15, z, ['#eefaff', '#bfe8f2', '#9edcf5'], n, up, up * 0.6),
    sound: (k) => SFX[k](),
    meet() {
      const s = tlState();
      once('tl' + G().day, () => o.toast(s ? 'Thuồng Luồng bơi tới chào' : 'Thuồng Luồng trồi lên từ Vực Thẳm!', s ? 'Nó nhận ra bạn' : 'Nó không làm đau ai, chỉ thổi nước đuổi người lạ. Thử tặng ngọc trai xem', IC.vaytl));
      G().tl.seen = 1;
    },
    push(x, z) {
      push = [x * 13, z * 4, 1.7];
      o.burst(me.x + 3, me.boat ? wlAt(me.x, me.z) + 0.3 : me.y + 0.5, me.z, ['#dff4f6', '#9edcf5', '#4fc8d8'], 60, 3.4, 4);
      o.say('Ào! Nước cuốn bạn ra xa');
    },
  };
  function stepLac(dt, t) {
    if (!lac) return;
    const L = lac,
      F = L.g.userData.F,
      gr = max(H(L.x, L.z), wlAt(L.x, L.z) - 0.3);
    let amp = 1,
      rate = 4.2,
      fold = 0;
    L.t += dt;
    if (L.mode == 'den') {
      // lượn vòng xuống rồi đáp
      const k = min(1, L.t / 5.2),
        e = sm(0, 1, k),
        a = L.t * 1.05,
        r = lerp(46, 0, e),
        x = L.tx + cos(a) * r,
        z = L.tz + sin(a) * r;
      if (k < 0.97) L.ry = o.turn(L.ry, atan2(x - L.x, z - L.z), min(1, dt * 4));
      L.x = x;
      L.z = z;
      L.y = H(L.tx, L.tz) + 1.24 + lerp(44, 0, Math.pow(e, 0.8));
      amp = k > 0.8 ? 1.25 : 0.55;
      if (k >= 1) {
        L.mode = 'dau';
        L.t = 0;
        SFX.land();
        o.burst(L.x, L.y - 1, L.z, ['#e8d9a0', '#c9a35a'], 26, 1.8, 3);
      }
    } else if (L.mode == 'dau') {
      L.y = lerp(L.y, gr + 1.24, min(1, dt * 5));
      L.ry = o.turn(L.ry, atan2(me.x - L.x, me.z - L.z), min(1, dt * 0.7));
      amp = 0.035;
      rate = 1.4;
      fold = 1;
      L.wait -= dt;
      const d = hypot(me.x - L.x, me.z - L.z);
      if (L.wait < 0 || d > 60 || o.inside()) ((L.mode = 'di'), (L.t = 0));
    } else if (L.mode == 'bay') {
      if (!me.fly) L.mode = 'dau';
      L.x = me.x;
      L.z = me.z;
      L.y = me.y;
      L.ry = me.ry;
      const v = me.fly ? me.fly.v : 0,
        vy = me.fly ? me.fly.vy : 0;
      amp = vy > 1 ? 1.1 : v < 4 ? 0.9 : sin(t * 0.5) > 0.1 ? 0.6 : 0.12;
      rate = v < 4 || vy > 1 ? 5.4 : 4;
    } else if (L.mode == 'di') {
      L.y += dt * (6 + L.t * 4);
      L.x += sin(L.ry) * dt * (4 + L.t * 5);
      L.z += cos(L.ry) * dt * (4 + L.t * 5);
      if (L.t > 8) {
        L.mode = 'an';
        L.g.visible = false;
      }
    }
    if (L.mode == 'an') return;
    L.g.visible = true;
    L.amp = lerp(L.amp, amp, min(1, dt * 3));
    L.ph += dt * rate;
    L.fold = lerp(L.fold ?? 0, fold, min(1, dt * 2.6));
    F.set(L.amp, L.ph, L.fold);
    const fl = L.mode == 'bay' && me.fly;
    L.g.position.set(L.x, L.y + (fl ? -0.5 + sin(L.ph + 2) * 0.12 * L.amp : 0), L.z);
    L.g.rotation.set(fl ? -clamp(me.fly.vy * 0.04, -0.4, 0.3) : L.mode == 'den' ? 0.1 : L.mode == 'di' ? -0.4 : 0, L.ry, fl ? -(me.fly.bank || 0) * 0.45 : 0, 'YXZ');
  }

  /** Cuối step(): máy quay ở dưới nước thì đổi sương, ánh sáng, giấu trời. Trả về true nếu đang ở dưới. */
  function view(cam, V) {
    const wl = wlAt(cam.position.x, cam.position.z),
      p = cam.position,
      now = !V.inside && H(p.x, p.z) < wl && p.y < wl + swell(p.x, p.z, tt) - 0.04 && deckAt(p.x, p.z) == null;
    if (now != under) {
      under = now;
      V.sky.visible = !under;
      scene.background = under ? scene.fog.color : null;
      U.far.value = under ? 0 : far;
      fx.g.visible = under;
    }
    hi = lerp(hi, me.fly ? clamp((me.y - max(H(me.x, me.z), wl)) / 45, 0, 1) : 0, 0.03);
    if (hi < 0.004) hi = 0;
    if (!under) {
      // càng lên cao nhìn càng xa
      if (hi && !V.inside) {
        scene.fog.near = lerp(scene.fog.near, 130, hi);
        scene.fog.far = lerp(scene.fog.far, 470, hi);
      }
      return false;
    }
    const d = wl - p.y,
      nt = lerp(1, 0.3, V.night),
      k = sm(1, 17, d),
      q = sm(16, 44, d);
    tmp.copy(colA).lerp(colB, k).lerp(colC, q).multiplyScalar(nt);
    scene.fog.color.copy(tmp);
    scene.fog.near = lerp(3, 1, q);
    scene.fog.far = lerp(58, 36, max(k * 0.5, q));
    V.sun.intensity *= lerp(0.85, 0.05, sm(0, 30, d));
    V.hemi.intensity *= lerp(0.95, 0.5, sm(0, 34, d));
    V.hemi.color.lerp(tmp.set('#9fe6ee'), 0.7);
    V.hemi.groundColor.lerp(tmp.set('#2f7f86'), 0.75);
    fx.set(p, wl, (1 - V.night) * (1 - q) * (1 - V.wet * 0.7));
    // đèn mũ lặn: soi quanh người khi xuống sâu hoặc ban đêm
    if (me.dive) {
      const l = V.lamp,
        w = G().gear.mulan ? 1 : 0.35;
      l.color.set(0xd8f6ff);
      l.distance = 17;
      l.position.set(me.x + sin(me.ry) * 1.6, me.y + 1.5, me.z + cos(me.ry) * 1.6);
      l.intensity = 26 * w * max(sm(6, 22, d), V.night * 0.8);
    }
    return true;
  }
  /** Máy quay lùi thêm bao nhiêu. */
  const zoom = () => (me.boat ? BOATS[me.boat.k].cam : me.fly ? 5.5 : 0);
  /** Rời mọi thứ (vào vườn bạn, tới chỗ bạn, ngủ). */
  function quit() {
    if (me.boat) leave();
    if (me.fly) {
      me.fly = null;
      lac.mode = 'di';
      lac.t = 0;
    }
    if (me.dive) me.dive = false;
    clear();
  }
  return { busy, move, pose, clear, ctx, first, shore, step, view, zoom, quit, load, call, dive, canDive, board, launch, mount, lacCome, boat: () => boat, lac: () => lac, under: () => under, high: () => hi, taken, greet, trenchD, seaDepth, seaCount, seaAll, TL, nodesNear, birds: birdsG };
}
