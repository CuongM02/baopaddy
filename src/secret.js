// Rương bí mật: mấy chục chỗ khuất (chân vách, khe núi, đảo nhỏ), mỗi ngày chỉ vài chỗ có rương, có chỗ chỉ hiện ban đêm hay lúc trời mưa.
// Không mở thì hôm sau biến mất. Chọn chỗ theo ngày nên cùng một ngày mở lại game vẫn thấy đúng rương đó; đã mở ghi ở G.rg.
import { T3, sin, min, floor, hypot, atan2, rng, CLS, part, sph, torus, leafBlade } from './kit.js';
import { mk } from './materials.js';
import { IC, MATS } from './data.js';
import { H, BIOMES, biomeAt } from './terrain.js';
import { chestMesh } from './places.js';
import { puffs } from './fx.js';
import { RUONG, RUONGRES } from './wardata.js';

/** Các chỗ khuất (tìm bằng cách dò độ cao quanh từng điểm: ba bề là vách, ở giữa phẳng). Thêm chỗ mới thì thêm vào CUỐI. */
export const HIDE = [
  [-209.2, -445.8], [65.7, -473.5], [287.2, -389.8], [166.2, -458.1], [-346.3, -414.1], [63.1, -696.7], [-389.4, 11], [-669.2, 291.2], [-278.1, 167.9], [-595, 712.3],
  [-398.2, 235], [-739.7, 435.5], [-735.5, 254.7], [-259.1, 303.7], [-564.1, 295.5], [-308.3, -173.8], [-322, 58.3], [290.1, 396.7], [-214, -533.9], [-626, -738.8],
  [-738, -700.5], [-573.5, -463], [-17, -654.5], [308.3, -548.9], [-699.2, -511], [-724.4, -420.1], [-158.9, 268.3], [-427.5, -134.8], [366, -228.8], [-540.4, 208],
  [-732.5, -91.5], [-155.2, -240.6], [170.2, -690.3], [-88.2, -284.4], [-728.5, 53.9], [162.5, 500.6], [-270.9, 738.3], [200, 404.2], [106.9, 285.7], [106.8, 655.2],
  [559.6, -143.2], [-88.9, 559.8], [121.7, -233.8], [-315.4, 240.7], [-306, 452.8], [484.6, -731.6], [-299.3, 614.3], [26.8, 482.6], [124.2, 570.5], [617.7, 450.8],
  [-203.3, 103.5], [-100.7, 380.9], [-3.6, 389.1], [-206.9, 501.3], [60.2, 212.6], [-75.5, -161.2], [81.9, 418.5], [137.4, 359], [-259.9, -244.8], [19.3, -222.2],
];
const PERDAY = 11;
const WHEN = { dem: 'ban đêm', mua: 'lúc trời mưa' };

/** Rương của ngày d: [{ i, x, z, lv, khi, r: hạt giống }]. */
export function chestsOf(d) {
  const r = rng(d * 7919 + 13),
    L = HIDE.map((_, i) => i);
  for (let i = 0; i < 6; i++) r();
  const near = L.filter((i) => hypot(...HIDE[i]) < 300),
    out = [];
  const take = (A) => {
    const i = A.splice(floor(r() * A.length), 1)[0];
    if (out.some((q) => q.i == i)) return;
    let w = r() * 100,
      lv = 0;
    while (w > RUONG[lv].w && lv < 2) w -= RUONG[lv++].w;
    const c = r();
    out.push({ i, x: HIDE[i][0], z: HIDE[i][1], lv, khi: c < 0.25 ? 'dem' : c < 0.37 ? 'mua' : '', r: floor(r() * 1e6) });
  };
  // vài chỗ trong thung lũng cho người mới chơi, còn lại rải khắp bản đồ
  for (let i = 0; i < 4; i++) take(near);
  while (out.length < PERDAY) take(L);
  return out;
}

/** o: { G, me, scene, SFX, burst, prize, gear, bump, swing, night() } */
export function makeSecret(o) {
  const { me } = o,
    P = []; // mô hình theo hạng, dựng khi cần
  let day = -1,
    L = [],
    cur = null, // rương gần nhất đang hiện
    tick = 0,
    ping = 0,
    anim = null; // rương vừa mở: nắp bật lên rồi tan
  const G = () => o.G(),
    book = () => (G().rg.d == G().day ? G().rg : (G().rg = { d: G().day, o: [], n: G().rg.n || 0 }));
  const on = (q) => !q.khi || (q.khi == 'dem' ? G().h >= 19 || G().h < 5 : !!G().wx);
  const list = () => {
    if (day != G().day) (day = G().day), (L = chestsOf(day));
    return L.filter((q) => !book().o.includes(q.i));
  };
  function model(lv) {
    if (P[lv]) return P[lv];
    const g = new T3.Group(),
      c = chestMesh(lv == 2),
      E = [];
    if (lv == 0) {
      for (let i = 0; i < 9; i++) E.push(part(sph(0.12, 10, 6), i % 2 ? '#6b8f4a' : '#89a857', [sin(i * 2.4) * 0.45, 0.12 + (i % 3) * 0.16, 0.3 * (i % 2 ? 1 : -1)], undefined, [1.5, 0.6, 1], CLS.leaf));
      for (let i = 0; i < 6; i++) E.push(part(leafBlade(0.3, 0.12, 0.5, 4), '#5c8a3a', [(i - 2.5) * 0.2, 0.05, 0.36], [0.3, i, 0], undefined, CLS.leaf));
    } else if (lv == 1) {
      for (const x of [-0.4, 0, 0.4]) E.push(part(torus(0.1, 0.022, 7, 18), '#dfe8ee', [x, 0.26, 0.35], undefined, undefined, CLS.gloss));
      E.push(part(sph(0.07, 12, 8), '#6ab8e0', [0, 0.28, 0.37], undefined, [1, 1, 0.6], CLS.gloss));
    } else for (const x of [-0.4, 0.4]) E.push(part(new T3.OctahedronGeometry(0.08, 0), '#e2506a', [x, 0.28, 0.37], undefined, undefined, CLS.gloss));
    g.add(c, mk(E));
    const s = puffs({ n: 20, r: 0.7, v: [0.2, 0.7, 0.2], life: 2.6, s0: 0.14, s1: 0.03, c0: ['#d8ff9a', '#bfe8ff', '#ffe27a'][lv], c1: '#ffffff', a: 0.95, add: 1, sw: 0.7, seed: 5 + lv });
    s.position.y = 0.3;
    g.add(s);
    g.userData = { lid: c.userData.lid, s };
    g.visible = false;
    o.scene.add(g);
    return (P[lv] = g);
  }
  function step(dt, t, inside) {
    if (anim) {
      anim.t += dt;
      const g = anim.g;
      g.userData.lid.rotation.x += (-1.9 - g.userData.lid.rotation.x) * min(1, dt * 7);
      if (anim.t > 2.4) g.scale.setScalar(Math.max(0.001, 1 - (anim.t - 2.4) * 2.4));
      if (anim.t > 2.8) (g.visible = false), (anim = null);
      return;
    }
    if ((tick -= dt) < 0) {
      tick = 0.4;
      const q = inside ? null : list().filter((c) => on(c) && hypot(c.x - me.x, c.z - me.z) < 75).sort((a, b) => hypot(a.x - me.x, a.z - me.z) - hypot(b.x - me.x, b.z - me.z))[0] || null;
      if (q != cur) {
        for (const g of P) if (g) g.visible = false;
        cur = q;
        if (q) {
          const g = model(q.lv);
          g.visible = true;
          g.scale.setScalar(1);
          g.userData.lid.rotation.x = 0;
          g.position.set(q.x, H(q.x, q.z) + 0.02, q.z);
          g.rotation.y = q.r % 6.28;
        }
      }
    }
    if (!cur) return;
    const d = hypot(cur.x - me.x, cur.z - me.z);
    P[cur.lv].position.y = H(cur.x, cur.z) + 0.02 + sin(t * 2) * 0.01;
    // tới gần thì nghe leng keng, càng gần càng dồn
    if (d < 26 && (ping -= dt) < 0) {
      ping = 0.9 + d * 0.09;
      o.SFX.chime(d < 8 ? 3 : 1);
    }
  }
  function open(q) {
    const R = RUONG[q.lv],
      r = rng(q.r),
      g = G();
    for (let i = 0; i < 4; i++) r();
    book().o.push(q.i);
    g.rg.n = (g.rg.n || 0) + 1;
    const coin = floor(R.coin[0] + r() * (R.coin[1] - R.coin[0])),
      res = {};
    for (let i = 0; i < R.res; i++) {
      const A = RUONGRES[q.lv],
        k = A[floor(r() * A.length)];
      if (k in MATS) res[k] = (res[k] || 0) + (k.startsWith('tim') || k == 'kim' ? 1 : 1 + floor(r() * 3));
    }
    const a = r() < R.gear ? o.gear(R.bac[0] + floor(r() * (R.bac[1] - R.bac[0] + 1))) : null;
    const m = P[q.lv];
    anim = { g: m, t: 0 };
    cur = null;
    o.burst(q.x, H(q.x, q.z) + 0.8, q.z, ['#f6bd3a', '#fff3d9', '#ffe27a'], 46, 3.4);
    o.prize(R.n, { coin, res, gear: a });
    o.bump('rbm');
  }
  return {
    step,
    list,
    on,
    get cur() {
      return cur;
    },
    ctx: (x, z) => (cur && !anim && hypot(cur.x - x, cur.z - z) < 1.5 ? { n: 'Mở ' + RUONG[cur.lv].n.toLowerCase(), f: () => cur && o.swing(() => cur && open(cur)) } : null),
    /** Lời mách của dân làng về một rương hôm nay, hoặc ''. */
    hint() {
      const A = list();
      if (!A.length) return '';
      const q = A[floor(Math.random() * A.length)],
        b = BIOMES[biomeAt(q.x, q.z)].n,
        a = atan2(q.x, -q.z),
        w = ['bắc', 'đông bắc', 'đông', 'đông nam', 'nam', 'tây nam', 'tây', 'tây bắc'][(Math.round(a / 0.7854) + 8) % 8];
      return `Nghe đồn hôm nay có rương lạ ở ${b}, phía ${w}${q.khi ? ', mà ' + WHEN[q.khi] + ' mới hiện' : ''}. Nhìn chân vách, hốc khuất thử xem!`;
    },
    far: () => list().length,
    IC: IC.ruongbm,
  };
}

