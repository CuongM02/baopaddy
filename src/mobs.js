// Quái vật, phần luật: con nào xuất hiện ở đâu, lúc nào; đi lại, đuổi, lấy đà rồi ra đòn; trúng đòn, rơi đồ.
// Hình ở foes.js, số liệu ở wardata.js. Chơi cùng: con nào máy nào sinh ra thì máy đó điều khiển (own), máy khác chỉ vẽ lại theo tin nhận được;
// máy nào cũng tự xét đòn có trúng NGƯỜI CHƠI CỦA MÌNH không, nên né trên màn hình mình thấy sao thì đúng vậy.
import { T3, PI, sin, cos, min, max, abs, floor, hypot, atan2, lerp, clamp, sm, rng } from './kit.js';
import { IC, MATS } from './data.js';
import { QUAI, TOC, VAI, ARMS, HON, tocHp, tocD } from './wardata.js';
import { foe, shotMesh, flashM } from './foes.js';
import { ring, warG } from './arms.js';

const rand = (a, b) => a + Math.random() * (b - a),
  pick = (L) => L[floor(Math.random() * L.length)],
  dAng = (a, b) => ((((a - b) % (2 * PI)) + 3 * PI) % (2 * PI)) - PI;

/* ---------- các đòn ----------
 * k: 'can' áp sát (r tầm với, l mét lao tới), 'huc' húc thẳng (v tốc độ), 'ban' bắn (p loại đạn, n viên, spr độ xoè, lob: ném vòng cầu),
 *    'dam' nện đất (R bán kính, f lệch ra trước, jump: nhảy tới chỗ mình), 'mua' đá rơi quanh mình, 'chui' lặn xuống đất rồi trồi lên, 'goi' gọi thêm lính, 'hoi' chữa cho đồng bọn
 * g: giây lấy đà, s: giây ra đòn, cd: nghỉ, min/max: khoảng cách dùng được, d: nhân sát thương
 */
const ATK = {
  thach: [{ k: 'can', g: 0.5, s: 0.5, r: 1.25, l: 2, cd: 1.4 }],
  nam: [{ k: 'can', g: 0.55, s: 0.5, r: 1.3, l: 1.5, cd: 1.4 }],
  heo: [{ k: 'huc', g: 0.85, s: 1, v: 10, min: 2.4, max: 9, cd: 2.8 }, { k: 'can', g: 0.5, s: 0.45, r: 1.5, l: 0.5, max: 2.2, cd: 1.5, d: 0.8 }],
  soi: [{ k: 'can', g: 0.45, s: 0.5, r: 1.5, l: 2.6, max: 3.6, cd: 1.5 }],
  cua: [{ k: 'can', g: 0.6, s: 0.55, r: 1.7, l: 0.5, cd: 1.6 }],
  bocap: [{ k: 'can', g: 0.65, s: 0.5, r: 1.9, l: 0.7, cd: 1.6, doc: 1 }],
  hoacan: [{ k: 'ban', g: 0.6, s: 0.5, p: 'doc', sp: 10, lob: 1, min: 2.4, max: 11, cd: 2, doc: 1, d: 0.8 }, { k: 'can', g: 0.45, s: 0.5, r: 1.9, max: 2.4, cd: 1.2 }],
  tilua: [{ k: 'ban', g: 0.6, s: 0.45, p: 'lua', sp: 8.5, min: 2.2, max: 11, cd: 2 }, { k: 'can', g: 0.45, s: 0.45, r: 1.4, max: 2.2, cd: 1.3 }],
  bangtinh: [{ k: 'ban', g: 0.7, s: 0.45, p: 'bang', n: 3, spr: 0.24, sp: 11, max: 11, cd: 2.4, d: 0.75 }],
  doi: [{ k: 'can', g: 0.5, s: 0.55, r: 1.1, l: 4, max: 4.6, cd: 1.8 }],
  boda: [{ k: 'huc', g: 0.75, s: 1.2, v: 8.5, min: 1.6, max: 8, cd: 2.6 }, { k: 'can', g: 0.5, s: 0.5, r: 1.5, max: 1.9, cd: 1.5, d: 0.8 }],
  matroi: [{ k: 'ban', g: 0.65, s: 0.45, p: 'ma', sp: 6.2, home: 1.3, max: 10, cd: 2.4 }],
  cocsam: [{ k: 'dam', g: 0.8, s: 0.75, R: 3, jump: 1, min: 2.4, max: 9, cd: 3 }, { k: 'ban', g: 0.6, s: 0.45, p: 'sam', sp: 13, max: 12, cd: 2.4, d: 0.8 }, { k: 'can', g: 0.5, s: 0.5, r: 1.9, max: 2.6, cd: 1.6, d: 0.8 }],
  bunhin: [{ k: 'can', g: 0.6, s: 0.5, r: 2.1, l: 1, cd: 1.5 }, { k: 'ban', g: 0.7, s: 0.5, p: 'ma', sp: 7.5, home: 1, min: 4, max: 10, cd: 3, d: 0.8 }],
  nguoituyet: [{ k: 'dam', g: 0.8, s: 0.6, R: 2.5, f: 1.3, max: 3, cd: 2 }, { k: 'ban', g: 0.65, s: 0.5, p: 'tuyet', sp: 11, lob: 1, min: 3, max: 13, cd: 2.6, d: 0.8 }],
  holy: [{ k: 'can', g: 0.5, s: 0.5, r: 1.8, l: 3.6, max: 5, cd: 1.6 }, { k: 'ban', g: 0.8, s: 0.5, p: 'lua', n: 5, spr: 0.3, sp: 8, min: 3, max: 14, cd: 3.4, d: 0.7 }, { k: 'mua', g: 0.9, s: 0.9, p: 'lua', n: 4, R: 1.7, max: 14, cd: 6, d: 0.8 }],
  moctinh: [{ k: 'dam', g: 1, s: 0.7, R: 3.2, f: 1.6, max: 3.8, cd: 2.4 }, { k: 'mua', g: 0.9, s: 0.8, p: 're', n: 4, R: 1.5, min: 3, max: 14, cd: 3.6, d: 0.8 }, { k: 'goi', g: 1, s: 0.6, q: 'nam', n: 2, max: 16, cd: 13 }],
  thachnhan: [{ k: 'dam', g: 1, s: 0.7, R: 3.4, f: 1.5, max: 4, cd: 2.6 }, { k: 'ban', g: 0.9, s: 0.6, p: 'dato', sp: 11, lob: 1, min: 4, max: 15, cd: 3.4 }],
  chantinh: [
    { k: 'can', g: 0.75, s: 0.6, r: 2.7, l: 3, max: 6, cd: 1.8 },
    { k: 'ban', g: 0.9, s: 0.6, p: 'doc', n: 3, spr: 0.34, sp: 11, lob: 1, pool: 5, min: 3, max: 18, cd: 4, doc: 1, d: 0.6 },
    { k: 'dam', g: 1.05, s: 0.7, R: 5.4, max: 5.5, cd: 5, d: 0.9 },
  ],
  bocapchua: [
    { k: 'can', g: 0.8, s: 0.55, r: 3.3, l: 1.6, max: 5, cd: 1.8, doc: 1 },
    { k: 'chui', g: 0.7, s: 2.3, R: 3.3, max: 22, cd: 7 },
    { k: 'goi', g: 0.9, s: 0.6, q: 'bocap', n: 2, max: 20, cd: 16 },
  ],
  voibang: [
    { k: 'huc', g: 1.1, s: 1.5, v: 13, min: 4, max: 20, cd: 4 },
    { k: 'dam', g: 1.1, s: 0.7, R: 5.2, max: 5.6, cd: 3.4 },
    { k: 'ban', g: 0.9, s: 0.6, p: 'bang', n: 7, spr: 0.2, sp: 12, min: 4, max: 18, cd: 5, d: 0.55 },
  ],
  vualua: [
    { k: 'dam', g: 1.05, s: 0.7, R: 4, f: 2.2, max: 5, cd: 2.4 },
    { k: 'ban', g: 0.9, s: 0.6, p: 'lua', n: 3, spr: 0.22, sp: 11, min: 4, max: 20, cd: 3.4, d: 0.7 },
    { k: 'mua', g: 1.1, s: 1.2, p: 'dalua', n: 7, R: 2, max: 22, cd: 7, d: 0.85 },
    { k: 'goi', g: 1, s: 0.6, q: 'tilua', n: 2, max: 22, cd: 18 },
  ],
  linh: [{ k: 'can', g: 0.5, s: 0.45, r: 1.9, l: 0.9, cd: 1.5 }],
  nem: [{ k: 'ban', g: 0.55, s: 0.45, p: 'da', sp: 11, lob: 1, min: 2.4, max: 12, cd: 2.2 }, { k: 'can', g: 0.5, s: 0.45, r: 1.4, max: 2.2, cd: 1.5, d: 0.8 }],
  thay: [{ k: 'hoi', g: 0.8, s: 0.5, max: 30, cd: 6 }, { k: 'ban', g: 0.7, s: 0.5, p: 'phep', sp: 7, home: 0.8, max: 12, cd: 2.4 }],
  truong: [{ k: 'can', g: 0.65, s: 0.5, r: 2.5, l: 1.6, max: 4, cd: 1.6 }, { k: 'dam', g: 1, s: 0.6, R: 3.4, f: 1.1, max: 4.2, cd: 4.5 }, { k: 'goi', g: 0.9, s: 0.5, q: 'linh', n: 2, max: 18, cd: 20, half: 1 }],
};
const HOT = ['tilua', 'vualua', 'lua'],
  COLD = ['bangtinh', 'nguoituyet', 'voibang', 'bang'],
  WOOD = ['moctinh', 'hoacan', 'ngan', 'nam', 'bunhin'],
  PC = { lua: ['#ff8a2a', '#ffd25a'], bang: ['#bfeaff', '#ffffff'], da: ['#b4aea2', '#8d8880'], doc: ['#9ad84a', '#d8ff9a'], ma: ['#2fd0c8', '#eafffb'], sam: ['#c9a0ff', '#fff6c0'], tuyet: ['#ffffff', '#dfeefa'], phep: ['#ffd25a', '#ff9a5a'], dalua: ['#ff6a14', '#ffd25a'], re: ['#7b4a33', '#6bae49'], dato: ['#b4aea2', '#8d8880'] };

/** Tất cả khóa quái, theo thứ tự cố định: số thứ tự gửi đi khi chơi cùng. */
export const KEYS = [...['0', '1', '2', '3'].map((v) => 'thach:' + v), ...Object.keys(QUAI).filter((k) => k != 'thach'), ...Object.keys(TOC).flatMap((k) => Object.keys(VAI).map((v) => k + ':' + v))];
const DEF = {};
/** Số liệu của khóa quái (đã gộp bộ lạc và vai). */
export function defOf(key) {
  if (DEF[key]) return DEF[key];
  const [k, v] = key.split(':');
  let D;
  if (TOC[k]) {
    const T = TOC[k],
      W = VAI[v],
      big = v == 'truong';
    D = {
      n: big ? T.tt : W.n + ' ' + T.n.replace('Tộc ', ''),
      hp: Math.round(tocHp(T.lv) * W.hp),
      d: tocD(T.lv) * W.d,
      r: W.r,
      v: W.v,
      see: 10,
      xu: big ? [30 * T.lv, 45 * T.lv] : [1 + T.lv, 3 + T.lv * 2],
      roi: big ? { tinvat: 3, ...T.roi } : { tinvat: v == 'thay' ? 0.6 : 0.28, ...Object.fromEntries(Object.entries(T.roi).map(([a, b]) => [a, b * 0.45])) },
      atk: ATK[v],
      tribe: k,
      vai: v,
      chief: big,
    };
  } else D = { ...QUAI[k], atk: ATK[k] };
  D.k = k;
  D.key = key;
  D.vd = k in QUAI ? k : k + ':' + v;
  return (DEF[key] = D);
}
const ST = ['ngu', 'vui', 'di', 'thay', 'duoi', 'gong', 'danh', 'nghi', 'choang', 've', 'chet', 'tan'],
  DEAD = new Set(['chet', 'tan']);

/**
 * o: { G, me, fight, scene, cam, SFX, burst, float, toast, bump, ui, H, biome(x, z), wet(x, z): nước sâu bao nhiêu, hot(x, z), solid(x, z, r), dry(x, z): chỗ đứng được không,
 *      safe(x, z): chỗ quái không được vào, night(), inside(), cav(), away(), playing(), net, mates(): bạn ở gần, camp: { clear(k), ... } }
 */
export function makeMobs(o) {
  const { me, burst, float } = o,
    MUTE = new Proxy({}, { get: () => () => {} }),
    snd = (m) => (hypot(m.x - me.x, m.z - me.z) < 30 ? o.SFX : MUTE), // con ở xa thì không nghe tiếng
    SFX = o.SFX,
    L = [], // quái của máy mình
    far = new Map(), // quái của máy khác: 'số:id' -> con
    all = [],
    shots = [],
    falls = [],
    pools = [];
  let nid = 1,
    t = 0,
    spawnT = 1,
    sendT = 0,
    caveKey = '',
    tgt = [],
    tgT = 0;

  /* ---------- nền đất, va chạm ---------- */
  const inCave = () => !!(o.inside() && o.inside().cave);
  const gy = (x, z) => (inCave() ? o.inside().y : o.H(x, z));
  /** Đi từ chỗ cũ tới (x, z), tránh vật cản, nước sâu, dung nham. */
  function go(m, x, z) {
    const ox = m.x,
      oz = m.z,
      fly = m.D.fly;
    if (inCave()) [x, z] = o.cbump(x, z, m.D.r);
    else {
      if (!fly || m.D.r > 0.45) [x, z] = o.solid(x, z, m.D.r * 0.8);
      const w = o.wet(x, z);
      if ((!fly && w > 0.45 && w > o.wet(ox, oz)) || (!HOT.includes(m.D.k) && o.hot(x, z) > o.hot(ox, oz)) || (o.safe(x, z) && !o.safe(ox, oz))) [x, z] = [ox, oz];
    }
    m.x = x;
    m.z = z;
    return hypot(x - ox, z - oz);
  }

  /* ---------- sinh ra ---------- */
  function make(key, x, z, e = {}) {
    const D = defOf(key),
      f = foe(key),
      m = { id: e.id ?? nid++, own: 1, key, D, n: D.n, k: D.k, root: f.root, P: f.P, anim: f.anim, sc: e.sc || 1, x, z, y: gy(x, z), ry: rand(-PI, PI), vx: 0, vz: 0, kx: 0, kz: 0, st: 'di', t: 0, cd: D.atk.map(() => rand(0, 0.6)), gcd: 0, q: { sp: 0, ph: rand(0, 6), g: 0, s: 0, ai: 0, hide: 0, n: rand(0, 50) }, home: [x, z], wx: x, wz: z, w: rand(0, 2), an: 0, ai: 0, at: 0, tx: 0, tz: 0, fl: 0, bar: 0, mine: 0, sink: 0, up: e.up ? 0 : 1, ...e };
    m.h = f.h * m.sc;
    m.r = D.r * m.sc;
    m.hm = m.hm || Math.round(D.hp * (e.hpk || 1));
    m.hp = m.hp ?? m.hm;
    m.ang = m.st == 'duoi';
    m.gyAt = (X, Z) => gy(X, Z) - m.y;
    m.skin = [];
    m.root.traverse((q) => q.isMesh && m.skin.push([q, q.material]));
    o.scene.add(m.root);
    m.root.scale.setScalar(m.sc * (m.up ? 1 : 0.01));
    m.root.position.set(x, m.y, z);
    return m;
  }
  function spawn(key, x, z, e) {
    const m = make(key, x, z, e);
    L.push(m);
    all.push(m);
    return m;
  }
  function remove(m) {
    o.scene.remove(m.root);
    if (m.hb) warG.remove(m.hb);
    for (const A of [L, all]) {
      const i = A.indexOf(m);
      if (i >= 0) A.splice(i, 1);
    }
    for (const [k, q] of far) if (q == m) far.delete(k);
  }
  const puff = (m, c = ['#e8e0f0', '#ffffff', '#bfb4c8']) => burst(m.x, m.y + m.h * 0.4, m.z, c, 18, 2.2, 1.4);

  /* ---------- người chơi để nhắm: mình và bạn bè ở gần ---------- */
  const alive = () => o.playing() && !me.down && !o.away() && o.G().quai != 2 && (!o.inside() || inCave());
  function targets(dt) {
    tgT -= dt;
    if (tgT <= 0) {
      tgT = 0.25;
      tgt = o.mates().filter((q) => q.ok).map((q) => ({ x: q.x, y: q.y, z: q.z, k: q.k, vx: 0, vz: 0 }));
    }
    const T = tgt.slice();
    if (alive()) T.push({ x: me.x, y: me.y, z: me.z, me: 1, vx: me.vx, vz: me.vz });
    return T;
  }
  const nearest = (m, T) => {
    let b = null,
      bd = 1e9;
    for (const q of T) {
      if (abs(q.y - m.y) > 14) continue;
      const d = hypot(q.x - m.x, q.z - m.z);
      if (d < bd) (bd = d), (b = q);
    }
    return [b, bd];
  };

  /** Có bạn nào ở trong r mét quanh (x, z) không. */
  const mate = (x, z, r) => o.mates().some((q) => hypot(q.x - x, q.z - z) < r);

  /* ---------- điều kiện xuất hiện ---------- */
  const hour = () => o.G().h,
    dem = () => hour() >= 19 || hour() < 4.8,
    khuya = () => hour() >= 22 || hour() < 4;
  function okNow(k, b) {
    const G = o.G(),
      c = QUAI[k].khi,
      D = o.today();
    if (!c) return true;
    if (c == 'dem') return dem();
    if (c == 'khuya') return khuya();
    if (c == 'mua') return !!G.wx && G.sea != 3;
    if (c == 'tuyet') return G.sea == 3 || (!!G.wx && (b == 4 || b == 10));
    if (c == 'ram') return G.day % 7 == 0 && dem() && !D.xong[k];
    if (c == 'chat') return D.cay >= 8 && !D.xong[k];
    if (c == 'dao') return D.mo >= 12 && !D.xong[k];
    return false;
  }
  const cap = () => (dem() ? 8 : 6) - (o.low() ? 2 : 0);
  function director() {
    const G = o.G();
    if (G.quai == 2 || !o.playing() || o.yard()) return;
    if (inCave()) return caveSpawn();
    if (o.inside() || o.away() || me.swim) return;
    const near = all.filter((m) => !m.camp && !m.D.boss && hypot(m.x - me.x, m.z - me.z) < 75 && !DEAD.has(m.st));
    if (near.length >= cap()) return;
    // thử vài chỗ ở rìa tầm mắt
    for (let i = 0; i < 6; i++) {
      const a = rand(-PI, PI),
        d = rand(24, 44),
        x = me.x + sin(a) * d,
        z = me.z + cos(a) * d;
      if (!o.dry(x, z) || o.safe(x, z)) continue;
      const b = o.biome(x, z),
        P = Object.entries(QUAI).filter(([k, D]) => !D.boss && D.b && D.b.includes(b) && okNow(k, b) && !(D.one && all.some((m) => m.k == k)) && near.filter((m) => m.k == k).length < (D.dan ? 5 : 3));
      if (!P.length) continue;
      let r = Math.random() * P.reduce((s, [, D]) => s + D.w, 0);
      const [k, D] = P.find(([, D]) => (r -= D.w) < 0) || P[0];
      if (D.khi && !D.big && Math.random() < 0.15) continue;
      const n = D.dan ? 1 + floor(Math.random() * D.dan + 0.5) : 1;
      for (let j = 0; j < n; j++) {
        const X = x + (j ? rand(-2.5, 2.5) : 0),
          Z = z + (j ? rand(-2.5, 2.5) : 0);
        if (j && !o.dry(X, Z)) continue;
        born(k, X, Z, b);
      }
      return;
    }
  }
  function born(k, x, z, b) {
    const D = QUAI[k];
    if (k == 'thach') {
      const big = Math.random() < 0.45;
      return spawn('thach:' + (b == 1 ? 1 : b == 8 || b == 14 ? 2 : b == 7 ? 3 : 0), x, z, { sc: big ? 1.3 : 0.95, hpk: big ? 1.7 : 1, big, up: 1 });
    }
    const m = spawn(k, x, z, { up: 1 });
    if (k == 'nam' || k == 'bunhin') (m.st = 'ngu'), (m.q.hide = 1);
    if (D.big) {
      o.today().xong[k] = 1;
      m.st = 'duoi';
      m.ang = 1;
      SFX.gam(1);
      o.toast({ moctinh: 'Rừng rùng mình, có gì đó đang tới', thachnhan: 'Đất đá rung lên bần bật', holy: 'Trăng tròn, có tiếng cáo gọi' }[k], D.n + ' xuất hiện!', IC.qv || IC.mau);
    }
    return m;
  }
  const G0 = () => o.G().quai;
  function caveSpawn() {
    const c = o.cav();
    if (!c || c.key == 'hang') return;
    if (all.filter((m) => !DEAD.has(m.st)).length >= 5 || G0() == 2) return;
    const P = Object.entries(QUAI).filter(([k, D]) => D.mo && D.mo.includes(c.key) && okNow(k) && !(D.one && all.some((m) => m.k == k)));
    if (!P.length) return;
    let r = Math.random() * P.reduce((s, [, D]) => s + D.w, 0);
    const [k] = P.find(([, D]) => (r -= D.w) < 0) || P[0];
    for (let i = 0; i < 24; i++) {
      const X = rand(-26, 26),
        Z = rand(-30, 18);
      if (c.field(X, 0.6, Z) + 0.45 + 1.2 > 0 || (c.LAKE && hypot(X - c.LAKE.x, Z - c.LAKE.z) < c.LAKE.r + 1)) continue;
      const [x, z] = o.toW(X, Z);
      if (hypot(x - me.x, z - me.z) < 9) continue;
      return born(k, x, z, -1);
    }
  }

  /* ---------- ra đòn ---------- */
  const A_ = (m) => m.D.atk[m.ai];
  /** Bắt đầu lấy đà cho đòn i, nhắm vào (x, z). */
  function begin(m, i, x, z) {
    const A = m.D.atk[i];
    m.ai = i;
    m.at = 0;
    m.an = (m.an + 1) % 250;
    m.tx = x;
    m.tz = z;
    m.st = 'gong';
    m.did = 0;
    m.t = 0;
    m.lx = m.lz = 0;
    if (A.k == 'dam') {
      const a = atan2(x - m.x, z - m.z),
        X = A.jump ? x : m.x + sin(a) * (A.f || 0) * m.sc,
        Z = A.jump ? z : m.z + cos(a) * (A.f || 0) * m.sc;
      m.cx = X;
      m.cz = Z;
      ring(X, Z, A.R, A.g + A.s * (A.jump ? 0.8 : 0.16), '#ff5a3a', gy);
    }
    if (m.D.boss || m.D.big || m.D.chief) snd(m).gam(m.D.boss ? 1 : 0.6);
    else snd(m).lay();
  }
  /** Đòn m đánh trúng mình không: trong vòng r quanh (x, z). */
  function zap(m, A, x, z, r, e = {}) {
    if (!alive() || abs(me.y - m.y) > 3.2 + (m.D.fly ? 1 : 0)) return;
    const d = hypot(me.x - x, me.z - z);
    if (d > r + 0.3) return;
    if (e.arc && d > 0.9 && abs(dAng(atan2(me.x - x, me.z - z), m.ry)) > e.arc) return;
    if (e.low && me.jy > 0.45) return void float(me.x, me.y + 1.8, me.z, '<b class="ne">Nhảy qua!</b>');
    if (o.fight.hurt(m.D.d * (A.d || 1) * (m.dk || 1), m.x, m.z, { doc: A.doc, kb: e.kb })) m.hitMe = 1;
  }
  function stepAtk(m, dt, T) {
    const A = A_(m),
      q = m.q,
      p0 = m.at;
    m.at += dt * (m.slow > 0 ? 0.65 : 1);
    q.ai = m.ai;
    if (m.at < A.g) {
      q.g = sm(0, 0.75, m.at / A.g);
      q.s = 0;
      // còn xoay theo mục tiêu tới gần hết lúc lấy đà
      if (m.at < A.g * 0.72) {
        const [b] = nearest(m, T);
        if (b && m.own && A.k != 'dam' && A.k != 'mua') (m.tx = b.x), (m.tz = b.z);
        m.ry = turn(m.ry, atan2(m.tx - m.x, m.tz - m.z), min(1, dt * 9));
      }
      return;
    }
    const s = (m.at - A.g) / A.s,
      s0 = (p0 - A.g) / A.s,
      hit = (f) => s >= f && s0 < f;
    if (m.st == 'gong') {
      m.st = 'danh';
      q.s = 0.01;
    }
    q.g = max(0, q.g - dt * 14);
    q.s = min(1, max(0.01, s));
    if (A.k == 'can') {
      if (A.l && s < 0.5 && m.own) {
        const d = hypot(m.tx - m.x, m.tz - m.z),
          v = min(A.l, max(0, d - m.r - 0.35)) / (A.s * 0.5);
        go(m, m.x + sin(m.ry) * v * dt, m.z + cos(m.ry) * v * dt);
      }
      if (hit(0.12) && !m.D.fly) snd(m).chem(m.r > 1 ? 0 : 3, 0.5);
      for (const f of [0.3, 0.5]) if (hit(f) && !m.hitMe) zap(m, A, m.x, m.z, A.r * m.sc + m.r * 0.3, { arc: 1.15 });
    } else if (A.k == 'huc') {
      if (m.own) {
        const v = A.v * (s < 0.75 ? 1 : 1 - (s - 0.75) * 3),
          u = go(m, m.x + sin(m.ry) * v * dt, m.z + cos(m.ry) * v * dt);
        if (s > 0.1 && s < 0.75 && u < v * dt * 0.4) {
          // húc phải cây, đá, vách: choáng
          m.st = 'choang';
          m.t = 0;
          q.s = q.g = 0;
          m.gcd = 0.6;
          snd(m).crumble();
          burst(m.x + sin(m.ry) * m.r, m.y + 0.8, m.z + cos(m.ry) * m.r, ['#ffe27a', '#ffffff'], 16, 2.6);
          return;
        }
      }
      if (floor(s * 8) != floor(s0 * 8)) burst(m.x, m.y + 0.1, m.z, ['#cdb892', '#a98d68'], 4, 1.4, 1);
      if (s < 0.85 && !m.hitMe) zap(m, A, m.x + sin(m.ry) * m.r * 0.5, m.z + cos(m.ry) * m.r * 0.5, m.r + 0.25, { kb: 10 });
    } else if (A.k == 'ban') {
      if (hit(0.12)) fire(m, A);
    } else if (A.k == 'dam') {
      const f = A.jump ? 0.8 : 0.16;
      if (A.jump && m.own && s < 0.8) {
        const k = min(1, dt / max(0.02, (0.8 - s0) * A.s));
        go(m, lerp(m.x, m.cx, k), lerp(m.z, m.cz, k));
      }
      m.hop = A.jump && s < 0.8 ? sin((s / 0.8) * PI) * 2.4 : 0;
      if (hit(f)) {
        ring(m.cx, m.cz, A.R * 1.15, 0.45, '#ffd9a0', gy, 1);
        burst(m.cx, gy(m.cx, m.cz) + 0.15, m.cz, COLD.includes(m.k) ? ['#ffffff', '#cfe6f6'] : ['#cdb892', '#a98d68', '#ffffff'], 26, 3, A.R);
        snd(m).thud();
        zap(m, A, m.cx, m.cz, A.R, { low: 1, kb: 8 });
      }
    } else if (A.k == 'mua') {
      if (hit(0.05)) {
        const r = rng(m.id * 31 + m.an);
        for (let i = 0; i < A.n; i++) {
          const a = r() * 6.28,
            d = i ? 1.4 + r() * 4.6 : 0;
          falls.push({ m, A, p: A.p, x: m.tx + sin(a) * d, z: m.tz + cos(a) * d, t: -i * 0.22, T: 0.95, on: 0 });
        }
      }
    } else if (A.k == 'chui') {
      // lặn xuống, bò ngầm theo mình, vòng báo hiện ra rồi trồi lên
      m.sink = s < 0.14 ? s / 0.14 : s < 0.78 ? 1 : max(0, 1 - (s - 0.78) / 0.08);
      if (s < 0.5 && m.own) {
        const [b] = nearest(m, T);
        if (b && s > 0.14) (m.x = lerp(m.x, b.x, min(1, dt * 4))), (m.z = lerp(m.z, b.z, min(1, dt * 4)));
        m.tx = m.x;
        m.tz = m.z;
      }
      if (hit(0.5)) ring(m.x, m.z, A.R, A.s * 0.3, '#ff5a3a', gy);
      if (floor(s * 20) != floor(s0 * 20) && s < 0.8) burst(m.x, m.y + 0.1, m.z, ['#e0b478', '#c98b50'], 8, 2, 1.6);
      if (hit(0.1)) snd(m).crumble();
      if (hit(0.8)) {
        ring(m.x, m.z, A.R * 1.2, 0.45, '#ffd9a0', gy, 1);
        burst(m.x, m.y + 0.2, m.z, ['#e0b478', '#c98b50', '#fff0d0'], 34, 4, 2.6);
        snd(m).thud();
        zap(m, A, m.x, m.z, A.R, { kb: 9 });
      }
    } else if (A.k == 'goi') {
      if (hit(0.2)) {
        snd(m).gam(0.5);
        if (m.own) {
          const kids = L.filter((q) => q.boss == m.id && !DEAD.has(q.st)).length;
          for (let i = kids; i < min(A.n * 2, kids + A.n); i++) {
            const a = rand(-PI, PI),
              x = m.x + sin(a) * 3,
              z = m.z + cos(a) * 3,
              key = A.q == 'linh' ? m.k + ':linh' : A.q;
            if (!inCave() && !o.dry(x, z)) continue;
            const c = spawn(key, x, z, { up: 1, st: 'duoi', boss: m.id, camp: m.camp, home: [m.x, m.z], hpk: 0.7, kid: 1 });
            puff(c);
          }
        }
      }
    } else if (A.k == 'hoi' && hit(0.2)) {
      snd(m).chime(3);
      for (const q of all) {
        if (q == m || DEAD.has(q.st) || hypot(q.x - m.x, q.z - m.z) > 11) continue;
        burst(q.x, q.y + 1, q.z, ['#9dff8a', '#eaffd8'], 10, 2, 0.8);
        if (q.own) q.hp = min(q.hm, q.hp + q.hm * 0.22);
      }
    }
    if (s >= 1) {
      q.s = q.g = 0;
      m.sink = m.hop = 0;
      m.hitMe = 0;
      m.st = 'nghi';
      m.t = 0;
      m.cd[m.ai] = A.cd * (m.D.boss && m.hp < m.hm / 2 ? 0.7 : 1);
      m.gcd = rand(0.35, 0.8);
    }
  }

  /* ---------- đạn, đá rơi, vũng độc ---------- */
  function fire(m, A) {
    const n = A.n || 1,
      a0 = atan2(m.tx - m.x, m.tz - m.z),
      D = max(1, hypot(m.tx - m.x, m.tz - m.z)),
      y0 = m.y + m.h * 0.55;
    for (let i = 0; i < n; i++) {
      const a = a0 + (i - (n - 1) / 2) * (A.spr || 0),
        x = m.x + sin(a) * (m.r + 0.25),
        z = m.z + cos(a) * (m.r + 0.25),
        k = A.p == 'dato' ? 'da' : A.p,
        g = shotMesh(k);
      if (A.p == 'dato') g.scale.setScalar(2.6);
      else if (m.D.boss) g.scale.setScalar(1.7);
      const T = D / A.sp,
        ty = gy(m.tx, m.tz) + 0.6,
        vy = A.lob ? (ty - y0 + 0.5 * 12 * T * T) / T : (ty - y0) / T;
      warG.add(g);
      shots.push({ g, m, A, x, y: y0, z, vx: sin(a) * A.sp, vy, vz: cos(a) * A.sp, t: 0, gr: A.lob ? 12 : 0, r: A.p == 'dato' || m.D.boss ? 0.85 : 0.5, c: PC[A.p] });
    }
    snd(m).phun(A.p == 'lua' || A.p == 'ma' || A.p == 'phep' || A.p == 'sam' ? 1 : 0);
  }
  const endShot = (i, hit) => {
    const s = shots[i];
    burst(s.x, s.y, s.z, s.c, hit ? 12 : 8, 1.8, 1);
    if (s.A.pool && !hit) {
      pools.push({ x: s.x, z: s.z, t: s.A.pool, k: 0, A: s.A, m: s.m });
      ring(s.x, s.z, 1.7, s.A.pool, '#8fd84a', gy);
    }
    if (s.r > 0.8 && !hit) zap(s.m, s.A, s.x, s.z, 1.5);
    s.g.parent.remove(s.g);
    shots.splice(i, 1);
  };
  function stepShots(dt) {
    for (let i = shots.length - 1; i >= 0; i--) {
      const s = shots[i],
        A = s.A;
      s.t += dt;
      s.vy -= s.gr * dt;
      if (A.home && s.t < 2.2 && alive()) {
        // đạn đuổi: bẻ lái từ từ về phía mình
        const a = atan2(s.vx, s.vz),
          b = atan2(me.x - s.x, me.z - s.z),
          c = a + clamp(dAng(b, a), -A.home * dt, A.home * dt);
        s.vx = sin(c) * A.sp;
        s.vz = cos(c) * A.sp;
        s.vy = lerp(s.vy, clamp((me.y + 0.7 - s.y) * 2, -4, 4), min(1, dt * 4));
      }
      s.x += s.vx * dt;
      s.y += s.vy * dt;
      s.z += s.vz * dt;
      s.g.position.set(s.x, s.y, s.z);
      s.g.rotation.set(-atan2(s.vy, hypot(s.vx, s.vz)), atan2(s.vx, s.vz), 0, 'YXZ');
      if (alive() && hypot(me.x - s.x, me.z - s.z) < s.r && abs(me.y + 0.65 - s.y) < 0.65 + s.r * 0.5) {
        const was = !!me.roll;
        if (o.fight.hurt(s.m.D.d * (A.d || 1), s.x - s.vx, s.z - s.vz, { doc: A.doc, kb: 3.5 }) || !was) endShot(i, 1);
        continue;
      }
      if (s.t > 4 || s.y < gy(s.x, s.z) + 0.05 || o.wall(s.x, s.y, s.z)) endShot(i);
    }
    for (let i = falls.length - 1; i >= 0; i--) {
      const f = falls[i],
        y = gy(f.x, f.z);
      f.t += dt;
      if (f.t < 0) continue;
      if (!f.on) {
        f.on = 1;
        ring(f.x, f.z, f.A.R, f.T, f.p == 're' ? '#c98b30' : '#ff5a3a', gy);
        if (f.p != 're') warG.add((f.g = shotMesh(f.p == 'lua' ? 'lua' : 'dalua')));
      }
      const u = f.t / f.T;
      if (f.g) f.g.position.set(f.x, y + (1 - u) * 13, f.z), (f.g.rotation.x = f.p == 'lua' ? PI / 2 : 0);
      if (u < 1) continue;
      burst(f.x, y + 0.2, f.z, PC[f.p], 22, f.p == 're' ? 4 : 3, 1.6);
      ring(f.x, f.z, f.A.R * 1.1, 0.35, PC[f.p][1], gy, 1);
      f.p == 're' ? snd(f).uproot() : snd(f).thud();
      zap(f.m, f.A, f.x, f.z, f.A.R, { kb: 4 });
      if (f.g) warG.remove(f.g);
      falls.splice(i, 1);
    }
    for (let i = pools.length - 1; i >= 0; i--) {
      const p = pools[i];
      p.t -= dt;
      p.k -= dt;
      if (p.k < 0 && alive() && me.jy < 0.2 && hypot(me.x - p.x, me.z - p.z) < 1.7) (p.k = 0.9), o.fight.hurt(p.m.D.d * 0.35, p.x, p.z, { doc: 1, kb: 0 });
      if (p.t <= 0) pools.splice(i, 1);
    }
  }

  /* ---------- trúng đòn, chết, rơi đồ ---------- */
  /** h: { d, crit, k: vũ khí, el: nguyên tố }; kx, kz: lực đẩy lùi. */
  function hurt(m, h, kx = 0, kz = 0) {
    if (DEAD.has(m.st) || m.sink > 0.4) return;
    let d = h.d;
    const D = m.D;
    if (D.vo && h.k) d *= ARMS[h.k].vo;
    if (m.st == 'choang') d *= 1.5;
    else if (m.st == 'nghi') d *= 1.2;
    if (m.q.hide > 0.5) d *= 1.6; // đánh lúc nó đang ngủ, đang giả làm đồ vật
    const e = h.el;
    if (e) {
      if ((e == 'bang' && HOT.includes(m.k)) || (e == 'lua' && (COLD.includes(m.k) || WOOD.includes(m.k)))) d *= 1.5;
      if ((e == 'lua' && HOT.includes(m.k)) || (e == 'bang' && COLD.includes(m.k))) d *= 0.7;
    }
    d = max(1, Math.round(d));
    m.mine += d;
    m.bar = 5;
    m.fl = 0.09;
    const y = m.y + m.h + 0.15,
      hard = D.vo && h.k && h.k != 'chuy';
    float(m.x + rand(-0.25, 0.25), y, m.z, `<b class="dm${h.crit ? ' cr' : ''}">${d}</b>`);
    burst(m.x, m.y + m.h * 0.5, m.z, hard ? ['#ffe9a0', '#ffffff'] : ['#ffffff', '#ffd0a0', e ? HON[e].c[0] : '#ff9a7a'], h.crit ? 16 : 9, 2, 1.3);
    hard ? SFX.keng() : SFX.trung(h.crit);
    if (e == 'moc') o.fight.heal(min(7, d * 0.06));
    const r = m.D.boss ? 0.08 : m.D.big || m.D.chief ? 0.25 : 1 / (0.6 + m.r);
    if (!m.own) return o.net.hit(m.from, m.id, d, kx * r, kz * r, e);
    take(m, d, kx * r, kz * r, e);
    if (e == 'sam' && !h.lan) {
      // giật lan sang con đứng gần
      const n = all.filter((q) => q != m && !DEAD.has(q.st) && hypot(q.x - m.x, q.z - m.z) < 4.5).slice(0, 2);
      for (const q of n) bolt(m, q), hurt(q, { d: h.d * 0.45, lan: 1 });
    }
  }
  function bolt(a, b) {
    for (let i = 1; i < 7; i++) burst(lerp(a.x, b.x, i / 7) + rand(-0.2, 0.2), lerp(a.y, b.y, i / 7) + 0.8 + rand(-0.3, 0.3), lerp(a.z, b.z, i / 7), ['#e8d8ff', '#b98cff'], 2, 0.6, 0.3);
  }
  /** Con của mình mất máu (do mình hoặc bạn đánh). */
  function take(m, d, kx, kz, e) {
    m.hp -= d;
    m.kx += kx;
    m.kz += kz;
    m.bar = 5;
    if (e == 'lua' && !HOT.includes(m.k)) m.burn = { t: 3, k: 0, d: max(1, Math.round(d * 0.12)) };
    if (e == 'bang' && !COLD.includes(m.k)) m.slow = 2.5;
    if (m.hp <= 0) return die(m);
    wake(m);
    // đang lấy đà mà bị búa hoặc nhát mạnh thì đứng khựng (trừ con to)
    if (m.st == 'gong' && hypot(kx, kz) > 4.2 && !m.D.big && !m.D.boss && !m.D.chief) (m.st = 'nghi'), (m.t = 0), (m.gcd = 0.5), (m.q.g = 0);
  }
  /** Bị đánh động: con này và cả bọn đứng gần cùng xông ra. */
  function wake(m, quiet) {
    if (m.ang || DEAD.has(m.st)) return;
    m.ang = 1;
    if (['ngu', 'vui', 'di', 've'].includes(m.st)) (m.st = 'thay'), (m.t = 0);
    if (quiet) return;
    for (const q of L) if (q != m && !q.ang && !DEAD.has(q.st) && (q.camp ? q.camp == m.camp : q.k == m.k) && hypot(q.x - m.x, q.z - m.z) < (m.camp ? 8 : 9)) wake(q, 1);
  }
  function die(m) {
    m.hp = 0;
    m.st = 'chet';
    m.t = 0;
    m.q.g = m.q.s = 0;
    m.bar = 0;
    snd(m).ha(m.r > 0.9);
    if (m.mine > 0) loot(m);
    if (m.own && m.k == 'thach' && m.big) for (const s of [-1, 1]) spawn(m.key, m.x + s * 0.4, m.z, { sc: 0.68, hpk: 0.5, st: 'duoi', kx: s * 4, kid: 1, up: 1 });
    if (m.own && (m.D.boss || m.D.chief || m.D.big)) for (const q of [...L]) if (q != m && !DEAD.has(q.st) && (q.boss == m.id || (m.camp && q.camp == m.camp))) (q.st = 'tan'), (q.t = -rand(0, 0.8)); // đầu đàn ngã thì cả bọn bỏ chạy
    if (m.D.chief && m.camp && (m.mine > 0 || hypot(m.x - me.x, m.z - me.z) < 40)) o.camps().won(m.camp);
    if (m.D.boss && (m.mine > 0 || hypot(m.x - me.x, m.z - me.z) < 45)) o.camps().slain(m.k);
  }
  function loot(m) {
    const G = o.G(),
      D = m.D,
      k0 = m.kid ? 0.3 : 1,
      xu = Math.round(rand(...D.xu) * k0),
      out = [];
    G.mob[D.vd] = (G.mob[D.vd] || 0) + 1;
    for (const k in D.roi) {
      const v = D.roi[k] * k0,
        n = floor(v) + (Math.random() < v % 1 ? 1 : 0);
      if (!n) continue;
      const q = k[0] == '+' ? k.slice(1) : k,
        B = k[0] == '+' ? G.prod : G.res;
      B[q] = (B[q] || 0) + n;
      out.push([`+${n} ${(MATS[q] && k[0] != '+' ? MATS[q].n : o.goods(q).n).toLowerCase()}`, IC[q] || o.icOf(q)]);
    }
    if (xu) (G.coin += xu), out.unshift([`+${xu} xu`, IC.xu || '']);
    out.forEach(([s, ic], i) => float(m.x, m.y + m.h * 0.6 + 0.5 + i * 0.34, m.z, `<span class="lt">${ic}${s}</span>`));
    if (m.big || D.big || D.boss || D.chief) SFX.big();
    o.bump('ha');
    if (D.tribe) o.bump('toc');
    if (D.boss) o.bump('trum');
    if (G.mob[D.vd] == 1 && !D.boss && !D.tribe) setTimeout(() => o.toast('Ghi vào sổ tay', D.n, IC.book), 700);
    o.ui();
  }

  /* ---------- mỗi con một khung hình ---------- */
  const turn = (a, b, k) => a + dAng(b, a) * k;
  function brain(m, dt, T) {
    const D = m.D,
      [b, bd] = nearest(m, T),
      gap = bd - m.r,
      hien = o.G().quai == 1,
      sp = D.v * (m.slow > 0 ? 0.5 : 1) * (D.boss && m.hp < m.hm / 2 ? 1.2 : 1),
      hd = hypot(m.x - m.home[0], m.z - m.home[1]),
      leash = m.camp ? o.camps().R(m.camp) + 18 : D.boss ? 60 : 32;
    let want = null, // [x, z, tốc độ]
      face = null;
    m.t += dt;
    m.gcd -= dt;
    for (let i = 0; i < m.cd.length; i++) m.cd[i] -= dt;
    // thấy người
    if (!m.ang && b && !(hien && !D.boss)) {
      let s = D.see * (m.st == 'ngu' ? 0.35 : m.st == 'vui' ? 0.7 : 1);
      if (m.st == 'di' && abs(dAng(atan2(b.x - m.x, b.z - m.z), m.ry)) > 1.5) s *= 0.55; // đi sau lưng thì khó thấy hơn
      if (bd < s) wake(m);
    }
    if (m.ang && (!b || bd > max(26, D.see * 2.2) || hd > leash)) {
      if (!D.boss || !b || bd > 70) {
        m.ang = 0;
        m.st = 've';
        m.t = 0;
      }
    }
    if (m.st == 'thay') {
      if (b) face = atan2(b.x - m.x, b.z - m.z);
      if (!m.said) (m.said = 1), float(m.x, m.y + m.h + 0.25, m.z, '<b class="warn">!</b>'), SFX.pop();
      m.q.hide = max(0, m.q.hide - dt * 5);
      if (m.t > 0.55) (m.st = 'duoi'), (m.t = 0), (m.said = 0);
    } else if (m.st == 'duoi' && b) {
      face = atan2(b.x - m.x, b.z - m.z);
      // chọn đòn
      const busy = L.reduce((s, q) => s + (q != m && (q.st == 'gong' || q.st == 'danh') ? 1 : 0), 0);
      if (m.gcd <= 0 && (busy < 2 || D.boss || D.big || D.chief) && abs(b.y - m.y) < 4) {
        const can = D.atk
          .map((A, i) => i)
          .filter((i) => {
            const A = D.atk[i];
            if (m.cd[i] > 0 || gap < (A.min || 0) || gap > (A.max ?? A.r - m.r * 0.5 + (A.l || 0) * 0.8 + 0.2)) return false;
            if (A.half && m.hp > m.hm * 0.6) return false;
            if (A.k == 'hoi') return all.some((q) => q != m && !DEAD.has(q.st) && q.hp < q.hm * 0.65 && hypot(q.x - m.x, q.z - m.z) < 11);
            if (A.k == 'goi') return L.filter((q) => q.boss == m.id && !DEAD.has(q.st)).length < A.n;
            return true;
          });
        if (can.length) {
          const i = can.length > 1 && can[0] == m.ai && Math.random() < 0.6 ? can[1 + floor(Math.random() * (can.length - 1))] : pick(can);
          return begin(m, i, b.x + b.vx * 0.12, b.z + b.vz * 0.12);
        }
      }
      const shoot = D.atk[0].k == 'ban' || D.vai == 'thay' || D.vai == 'nem',
        near = shoot ? 5.5 : max(0.3, (D.atk[0].r || 2) * 0.55);
      if (gap > (shoot ? 8 : near)) want = [b.x, b.z, sp];
      else if (shoot && gap < 3 && D.v) want = [m.x * 2 - b.x, m.z * 2 - b.z, sp * 0.75];
      else if (D.v) {
        // đi vòng quanh chờ tới lượt
        const a = atan2(m.x - b.x, m.z - b.z) + (m.id % 2 ? 0.5 : -0.5);
        want = [b.x + sin(a) * (bd + (gap < near * 0.8 ? 0.6 : 0)), b.z + cos(a) * (bd + (gap < near * 0.8 ? 0.6 : 0)), sp * 0.35];
      }
    } else if (m.st == 'nghi') {
      if (b) face = atan2(b.x - m.x, b.z - m.z);
      if (m.t > 0.55) (m.st = 'duoi'), (m.t = 0);
    } else if (m.st == 'choang') {
      if (floor(m.t * 5) != floor((m.t - dt) * 5)) burst(m.x, m.y + m.h + 0.1, m.z, ['#ffe27a', '#ffffff'], 2, 0.9, 0.8);
      if (m.t > 1.9) (m.st = 'duoi'), (m.t = 0);
    } else if (m.st == 've') {
      want = [m.home[0], m.home[1], sp];
      m.hp = min(m.hm, m.hp + m.hm * 0.15 * dt);
      if (hd < 1.6 || m.t > 12) (m.st = m.st0 || 'di'), (m.t = 0), (m.home = hd < 1.6 ? m.home : [m.x, m.z]);
    } else if (m.st == 'di') {
      m.w -= dt;
      if (m.w < 0 && D.v) {
        const a = rand(-PI, PI),
          r = rand(0, m.camp ? 3.5 : 7);
        m.wx = m.home[0] + sin(a) * r;
        m.wz = m.home[1] + cos(a) * r;
        m.w = rand(2.5, 6);
      }
      if (D.v && hypot(m.wx - m.x, m.wz - m.z) > 0.5) want = [m.wx, m.wz, sp * 0.36];
      m.q.hide = max(0, m.q.hide - dt * 3);
    } else if (m.st == 'vui') face = atan2(m.fx - m.x, m.fz - m.z);
    else if (m.st == 'tan') {
      // bỏ chạy rồi tan biến
      if (b && D.v) want = [m.x * 2 - b.x, m.z * 2 - b.z, sp * 1.5];
    }
    if (m.st == 'ngu') m.q.hide = min(1, m.q.hide + dt * 2);
    m.q.vui = m.st == 'vui' ? 1 : 0;
    let mv = 0;
    if (want && want[2] > 0) {
      let a = atan2(want[0] - m.x, want[1] - m.z);
      if (m.side > 0) (a += m.sg), (m.side -= dt);
      const v = want[2],
        u = go(m, m.x + sin(a) * v * dt, m.z + cos(a) * v * dt);
      if (u < v * dt * 0.35 && !(m.side > 0)) {
        // vướng: rẽ sang bên một lúc
        if ((m.stuck = (m.stuck || 0) + dt) > 0.25) (m.side = 0.9), (m.sg = Math.random() < 0.5 ? 1.3 : -1.3), (m.stuck = 0);
      } else m.stuck = 0;
      m.vx = (u / max(dt, 1e-3)) * sin(a);
      m.vz = (u / max(dt, 1e-3)) * cos(a);
      mv = u / max(dt, 1e-3);
      if (face == null || D.vai == undefined) face = v > 1 || m.st == 'di' ? a : face;
    } else m.vx = m.vz = 0;
    if (face != null) m.ry = turn(m.ry, face, 1 - Math.exp(-dt * (m.st == 'di' ? 4 : D.boss ? 4.5 : 9)));
    m.q.sp = lerp(m.q.sp, mv, min(1, dt * 10));
  }
  function common(m, dt) {
    // bị đẩy lùi, không chồng lên nhau, cháy, chậm
    if (m.own) {
      if (abs(m.kx) + abs(m.kz) > 0.05) {
        go(m, m.x + m.kx * dt, m.z + m.kz * dt);
        const k = Math.exp(-dt * 8);
        m.kx *= k;
        m.kz *= k;
      }
      if (m.st != 'danh' && m.D.v)
        for (const q of all) {
          if (q == m || DEAD.has(q.st)) continue;
          const dx = m.x - q.x,
            dz = m.z - q.z,
            d = hypot(dx, dz),
            r = (m.r + q.r) * 0.95;
          if (d < r && d > 0.01) go(m, m.x + (dx / d) * (r - d) * min(1, dt * 6), m.z + (dz / d) * (r - d) * min(1, dt * 6));
        }
      if (m.burn) {
        m.burn.t -= dt;
        m.burn.k += dt;
        if (m.burn.k > 0.5) {
          m.burn.k = 0;
          m.hp -= m.burn.d;
          burst(m.x, m.y + m.h * 0.6, m.z, ['#ff8a2a', '#ffd25a'], 5, 1.8, 0.7);
          if (m.hp <= 0) return die(m);
        }
        if (m.burn.t <= 0) m.burn = null;
      }
      m.slow = max(0, (m.slow || 0) - dt);
    }
    // mình không đi xuyên qua quái
    if (!m.D.fly && !DEAD.has(m.st) && !(m.sink > 0.3) && alive() && !me.roll && abs(me.y - m.y) < m.h) {
      const dx = me.x - m.x,
        dz = me.z - m.z,
        d = hypot(dx, dz),
        r = m.r * 0.82 + 0.26;
      if (d < r && d > 0.01) (me.x = m.x + (dx / d) * r), (me.z = m.z + (dz / d) * r);
    }
  }
  function draw(m, dt) {
    const R = m.root,
      d = hypot(m.x - me.x, m.z - me.z),
      g = gy(m.x, m.z);
    m.y = m.y0 == null ? g : lerp(m.y, g, min(1, dt * 12));
    m.y0 = 1;
    R.visible = d < 90 && abs(m.y - me.y) < 60;
    if (!R.visible) return;
    m.up = min(1, m.up + dt * 2.6);
    let k = m.sc * (m.up < 1 ? sm(0, 1, m.up) : 1),
      dy = (m.hop || 0) - (m.sink || 0) * m.h * 1.25;
    if (m.st == 'chet') {
      // ngã lật ra rồi co lại, tan thành khói
      const u = min(1, m.t / 0.75);
      R.rotation.set(-1.4 * sm(0, 0.5, u), m.ry, 0, 'YXZ');
      k *= 1 - sm(0.55, 1, u);
      dy += sin(min(1, u * 2) * PI) * 0.35;
    } else R.rotation.set(0, m.ry, 0, 'YXZ');
    if (m.st == 'tan' && m.t > 0.6) k *= max(0.01, 1 - (m.t - 0.6) / 0.4);
    R.position.set(m.x, m.y + dy, m.z);
    R.scale.setScalar(max(0.001, k));
    m.q.ph += dt * m.q.sp * (2.7 / Math.sqrt(max(0.5, m.r * 1.8)));
    if (m.st != 'chet') m.anim(m.P, m.q, dt, t, m);
    if (m.slow > 0 && Math.random() < dt * 6) burst(m.x, m.y + m.h * 0.6, m.z, ['#dff4ff', '#9ad4f0'], 1, 0.6, 0.6);
    // chớp trắng lúc trúng đòn; ở xa thì thôi đổ bóng
    const fl = m.fl > 0;
    m.fl -= dt;
    if (fl != !!m.fw) {
      m.fw = fl;
      for (const [q, mt] of m.skin) if (!q.geometry.isInstancedBufferGeometry) q.material = fl ? flashM : mt;
    }
    const fa = d > 30;
    if (fa != !!m.fa) {
      m.fa = fa;
      for (const [q] of m.skin) if (q.userData.cs ?? (q.userData.cs = q.castShadow)) q.castShadow = !fa;
    }
    bar(m, dt, d);
  }

  /* ---------- thanh máu nhỏ trên đầu ---------- */
  const bG = new T3.PlaneGeometry(1, 1);
  function bar(m, dt, d) {
    m.bar = max(0, m.bar - dt);
    const on = m.bar > 0 && m.hp > 0 && d < 40 && !m.D.boss && !m.D.big && !m.D.chief && !(m.sink > 0.3);
    if (!on) return void (m.hb && (m.hb.visible = false));
    if (!m.hb) {
      m.hb = new T3.Mesh(
        bG,
        new T3.ShaderMaterial({
          uniforms: { h: { value: 1 } },
          vertexShader: 'varying vec2 U;void main(){U=uv;vec4 p=modelViewMatrix*vec4(0.,0.,0.,1.);p.xy+=position.xy*vec2(.95,.13);gl_Position=projectionMatrix*p;}',
          fragmentShader: 'varying vec2 U;uniform float h;void main(){vec2 e=min(U,1.-U)*vec2(7.3,1.);float b=step(.16,min(e.x,e.y));vec3 c=U.x<h?mix(vec3(.75,.09,.05),vec3(.95,.3,.12),U.y):vec3(.05,.03,.03);gl_FragColor=vec4(mix(vec3(.02,.012,.01),c,b),.92);}',
          transparent: true,
          depthTest: false,
        }),
      );
      m.hb.renderOrder = 9;
      m.hb.frustumCulled = false;
      warG.add(m.hb);
    }
    m.hb.visible = true;
    m.hb.position.set(m.x, m.y + m.h + 0.28 + (m.hop || 0), m.z);
    m.hb.material.uniforms.h.value = m.hp / m.hm;
  }

  /* ---------- vòng lặp ---------- */
  function step(dt, tt, on) {
    t = tt;
    const G = o.G(),
      ck = inCave() ? o.cav().key : o.inside() ? 'nha' : '';
    if (ck != caveKey) {
      // ra vào hang, nhà: bỏ hết quái của chỗ cũ
      caveKey = ck;
      for (const m of [...L]) remove(m);
      clearShots();
      spawnT = ck ? 0.2 : 2;
      if (ck && ck != 'nha' && ck != 'hang') for (let i = 0; i < 4; i++) director();
    }
    o.today();
    const T = targets(dt),
      run = on || o.net.on();
    if (run) {
      spawnT -= dt;
      if (spawnT < 0) {
        spawnT = inCave() ? 18 : 2.6;
        director();
      }
      o.camps().step(dt, t, T);
    }
    for (const m of [...all]) {
      if (run) {
        if (DEAD.has(m.st)) {
          m.t += dt;
          if (m.st == 'tan' && m.own) (m.t -= dt), brain(m, dt, T);
          if (m.t > (m.st == 'chet' ? 0.8 : 1)) {
            puff(m);
            if (m.own) remove(m);
            else m.gone = 1;
            if (!m.own) remove(m);
            continue;
          }
        } else if (m.own) {
          if (m.st == 'gong' || m.st == 'danh') stepAtk(m, dt, T), (m.q.sp = lerp(m.q.sp, 0, min(1, dt * 12)));
          else brain(m, dt, T);
          const D = m.D,
            [, d] = nearest(m, T.length ? T : [{ x: me.x, y: me.y, z: me.z }]);
          // xa quá thì bỏ; hết giờ của nó thì tan
          if (!m.camp && !D.boss && d > 95) {
            remove(m);
            continue;
          }
          if (!m.camp && D.khi && !D.big && !m.chk) m.chk = 2;
          if (m.chk && (m.chk -= dt) <= 0) {
            m.chk = 2;
            if (!okNow(m.k, o.biome(m.x, m.z))) (m.st = 'tan'), (m.t = 0.4);
          }
          if (D.boss && !m.ang && m.st == 'di' && d > 45) {
            o.toast('Trùm đã bỏ đi', D.n + ' chờ được gọi lại', IC.mau);
            remove(m);
            continue;
          }
          if (G.quai == 2) {
            remove(m);
            continue;
          }
        } else follow(m, dt, T);
        common(m, dt);
      }
      draw(m, dt);
    }
    if (run) stepShots(dt);
    if (o.net.on()) {
      sendT -= dt;
      if (sendT < 0) {
        sendT = 0.15;
        o.net.mobs(pack());
      }
    } else if (far.size) for (const m of [...far.values()]) remove(m);
  }
  function clearShots() {
    for (const s of shots) s.g.parent.remove(s.g);
    for (const f of falls) if (f.g) warG.remove(f.g);
    shots.length = falls.length = pools.length = 0;
  }

  /* ---------- chơi cùng ---------- */
  const r1 = (v) => Math.round(v * 20) / 20;
  /** Mỗi con một dòng: [id, loại, x, z, hướng, máu, máu tối đa, trạng thái, đòn, đếm đòn, x nhắm, z nhắm, cỡ, trại]. */
  function pack() {
    const M = o.mates();
    if (!M.length) return [];
    return L.filter((m) => M.some((q) => hypot(q.x - m.x, q.z - m.z) < 110 && abs(q.y - m.y) < 60))
      .slice(0, 24)
      .map((m) => [m.id, KEYS.indexOf(m.key), r1(m.x), r1(m.z), r1(m.ry), Math.ceil(m.hp), m.hm, ST.indexOf(m.st), m.ai, m.an, r1(m.tx), r1(m.tz), m.sc, m.camp || '']);
  }
  function recv(i, rows) {
    const who = o.mates().find((q) => q.k == i);
    if (o.G().quai == 2 || !who || abs(who.y - me.y) > 40 || (o.inside() && !inCave())) rows = []; // người kia trong hang, mình ở ngoài (hoặc ngược lại)
    const ids = new Set();
    for (const q of rows) {
      const id = i + ':' + q[0],
        key = KEYS[q[1]],
        st = ST[q[7]];
      if (!key || !st) continue;
      ids.add(id);
      let m = far.get(id);
      if (!m || m.key != key) {
        if (m) remove(m);
        if (far.size > 60 || DEAD.has(st)) continue;
        m = make(key, q[2], q[3], { id: q[0], own: 0, from: i, sc: clamp(q[12], 0.5, 1.6), hm: clamp(q[6], 1, 2e4), up: 1, st, camp: TOC[q[13]] ? q[13] : '', an: q[9], kid: 0 });
        far.set(id, m);
        all.push(m);
      }
      m.sx = q[2];
      m.sz = q[3];
      m.sr = q[4];
      if (q[5] < m.hp) m.bar = 5;
      m.hp = clamp(q[5], 0, m.hm);
      m.rs = st;
      if (st == 'chet' && m.st != 'chet') die(m);
      else if (st == 'tan' && m.st != 'tan') (m.st = 'tan'), (m.t = 0);
      else if ((st == 'gong' || st == 'danh') && q[9] != m.an) {
        m.hitMe = 0;
        begin(m, clamp(q[8] | 0, 0, m.D.atk.length - 1), q[10], q[11]);
        m.an = q[9];
      } else if (m.st == 'gong' || m.st == 'danh') (m.tx = q[10]), (m.tz = q[11]);
      m.ang = !['ngu', 'vui', 'di', 've'].includes(st);
      // cùng một trại mà hai máy cùng dựng lính: máy có số nhỏ hơn giữ
      if (m.camp && i < o.net.my()) for (const w of [...L]) if (w.camp == m.camp) remove(w);
    }
    for (const [id, m] of [...far]) if (m.from == i && !ids.has(id) && !DEAD.has(m.st)) puff(m), remove(m);
  }
  /** Quái của bạn bè: trượt về vị trí vừa nhận, tự diễn đòn đang đánh. */
  function follow(m, dt, T) {
    m.t += dt;
    const k = min(1, dt * 9),
      ox = m.x,
      oz = m.z;
    m.x = lerp(m.x, m.sx ?? m.x, hypot((m.sx ?? m.x) - m.x, (m.sz ?? m.z) - m.z) > 9 ? 1 : k);
    m.z = lerp(m.z, m.sz ?? m.z, hypot((m.sx ?? m.x) - m.x, (m.sz ?? m.z) - m.z) > 9 ? 1 : k);
    m.ry = turn(m.ry, m.sr ?? m.ry, k);
    const v = hypot(m.x - ox, m.z - oz) / max(dt, 1e-3);
    m.vx = (m.x - ox) / max(dt, 1e-3);
    m.vz = (m.z - oz) / max(dt, 1e-3);
    if (m.st == 'gong' || m.st == 'danh') return stepAtk(m, dt, T), void (m.q.sp = lerp(m.q.sp, 0, k));
    if (m.st == 'nghi' || !['gong', 'danh'].includes(m.rs)) m.st = m.rs || m.st;
    m.q.sp = lerp(m.q.sp, v, min(1, dt * 8));
    m.q.hide = lerp(m.q.hide, m.st == 'ngu' ? 1 : 0, min(1, dt * 5));
    m.q.vui = m.st == 'vui' ? 1 : 0;
  }
  return {
    list: () => all.filter((m) => !DEAD.has(m.st) && !(m.sink > 0.4) && m.root.visible),
    all,
    own: L,
    spawn,
    remove,
    hurt,
    step,
    recv,
    okNow,
    director,
    clear() {
      clearShots();
      for (const m of [...all]) remove(m);
    },
    born,
    begin,
    shots,
    pack,
    /** Bạn bè đánh trúng con của mình. */
    hitBy(id, d, kx, kz, e) {
      const m = L.find((q) => q.id == id);
      if (!m || DEAD.has(m.st)) return;
      m.fl = 0.09;
      take(m, d, kx, kz, HON[e] ? e : '');
    },
    /** Người chơi số i rời phòng. */
    drop(i) {
      for (const m of [...far.values()]) if (m.from == i) remove(m);
    },
    /** Mình xỉu: cả bọn quay về chỗ cũ, trùm bỏ đi. */
    forget() {
      clearShots();
      for (const m of [...L]) if (hypot(m.x - me.x, m.z - me.z) > 60 && !mate(m.x, m.z, 50)) remove(m); // bạn còn đang đánh thì để lại cho bạn
    },
    mate,
    /** Trùm, quái to hoặc tù trưởng đang đánh nhau ở gần: hiện thanh máu lớn. */
    big: () => all.filter((m) => (m.D.boss || m.D.big || m.D.chief) && (m.ang || m.D.boss) && !DEAD.has(m.st) && hypot(m.x - me.x, m.z - me.z) < 50).sort((a, b) => b.hm - a.hm)[0] || null,
    /** Đang có trùm k không (của mình hay của bạn). */
    has: (k) => all.some((m) => m.k == k && !DEAD.has(m.st)),
    camp: (k) => all.filter((m) => m.camp == k),
  };
}

