/* Nhà tự ghép từng mảnh: luật ghép khớp, chỗ tựa, mặt sàn để đứng, va chạm, cửa tự mở, cắt mái khi ở trong nhà.
 *
 * Mỗi khung nhà có gốc và góc xoay riêng (móng đầu tiên đặt tự do), các mảnh sau hít vào lưới của khung đó.
 * Bản ghi trong G.st: { x, z, a, y (mặt sàn tầng 0), p: { mã: [mảnh, vật liệu, r] }, f: [đồ đạc] }. Mã của mảnh:
 *   f:i,j,n  móng (n = 0) hoặc sàn tầng n ở ô (i, j)          r:i,j,n  mái úp lên tầng n - 1
 *   h:i,j,n  cạnh phía -z của ô, chạy dọc x                   v:i,j,n  cạnh phía -x của ô, chạy dọc z
 *   c:i,j,n  cột ở góc (-x, -z) của ô                         s:i,j,n  cầu thang từ tầng n lên n + 1 (r: hướng lên)
 *   t:i,j,d  bậc thềm ngoài cạnh d của ô móng (0 +z, 1 +x, 2 -z, 3 -x)
 * Ô (i, j) trải từ (i - 0,5)S tới (i + 0,5)S theo toạ độ của khung. */
import { T3, PI, sin, cos, abs, min, max, floor, hypot, clamp, C } from './kit.js';
import { H, WL, EDGE, T, POND, PR, HOUSE, villageNear } from './terrain.js';
import { col } from './world.js';
import { vm, mk } from './materials.js';
import { BID, bare, away, fordAt, solidsNear, setFloors, forage, setForage } from './flora.js';
import { S, WH, DW, STEPH, STEPD, STEPW, CUT, cutM, wallM, pieceGeo, roofGeo } from './pieces.js';
import { PIECES, PMATS } from './data.js';
import { furn } from './home.js';
export { S, WH };

export const frames = []; // khung nhà đứng lên được: của mình (dữ liệu nằm trong G.st) và của bạn chơi cùng (có own)
export const ghosts = []; // nhà của bạn chơi cùng trùng chỗ với đồ của mình: chỉ hiện mờ, đi xuyên qua được
export const hushed = new Set(); // ô vườn có cỏ dại, gỗ, đá nằm dưới nhà của bạn chơi cùng: tạm ẩn
export const STEP = 0.5; // bước lên được bậc cao chừng này mà không cần nhảy
const NMAX = 6, // số tầng tối đa
  FAR = 2; // sàn, mái vươn xa chỗ tựa tối đa mấy ô
export const PMAX = 700; // số mảnh tối đa của một khung
const DIR = [
    [0, 1],
    [1, 0],
    [0, -1],
    [-1, 0],
  ],
  WALL = { tuong: 1, cuaso: 1, cua: 1 };
const key = (t, i, j, n) => `${t}:${i},${j},${n}`;
const parse = (k) => {
  const [i, j, n] = k.slice(2).split(',').map(Number);
  return { t: k[0], i, j, n };
};
/** Mã cạnh phía d của ô (i, j) tầng n. */
const edgeOf = (i, j, n, d) => (d == 0 ? key('h', i, j + 1, n) : d == 2 ? key('h', i, j, n) : d == 1 ? key('v', i + 1, j, n) : key('v', i, j, n));
/** Hai ô hai bên một cạnh, hai góc hai đầu cạnh, bốn ô quanh một góc. */
const sides = (o) => (o.t == 'h' ? [[o.i, o.j], [o.i, o.j - 1]] : [[o.i, o.j], [o.i - 1, o.j]]);
const tips = (o) => (o.t == 'h' ? [[o.i, o.j], [o.i + 1, o.j]] : [[o.i, o.j], [o.i, o.j + 1]]);
const round4 = (i, j) => [[i, j], [i - 1, j], [i, j - 1], [i - 1, j - 1]];
const isWall = (p, k) => !!p[k] && !!WALL[p[k][0]];

/* ---------- toạ độ ---------- */
const toL = (F, x, z) => {
  const dx = x - F.d.x,
    dz = z - F.d.z;
  return [dx * F.c - dz * F.s, dx * F.s + dz * F.c];
};
export const toW = (F, lx, lz) => [F.d.x + lx * F.c + lz * F.s, F.d.z - lx * F.s + lz * F.c];
/** Chỗ neo của một mảnh (toạ độ khung): [x, y, z, góc xoay]. y tính từ mặt sàn tầng 0. */
function anchor(k, r = 0) {
  const o = parse(k),
    y = o.n * WH;
  if (o.t == 'h') return [o.i * S, y, (o.j - 0.5) * S, 0];
  if (o.t == 'v') return [(o.i - 0.5) * S, y, o.j * S, PI / 2];
  if (o.t == 'c') return [(o.i - 0.5) * S, y, (o.j - 0.5) * S, 0];
  if (o.t == 't') {
    const [a, b] = DIR[o.n];
    return [(o.i + a / 2) * S, 0, (o.j + b / 2) * S, (o.n * PI) / 2];
  }
  return [o.i * S, y, o.j * S, o.t == 's' ? (r * PI) / 2 : 0];
}

/* ---------- chỗ tựa ---------- */
/** Mảnh nào đứng vững: mã → khoảng cách tới chỗ tựa (0 là tựa thẳng). Mảnh không có trong kết quả thì sẽ rơi. */
function stable(p) {
  const ok = new Map(),
    L = Object.keys(p).map((k) => ({ k, ...parse(k) })),
    lv = (t, n) => L.filter((o) => o.t == t && o.n == n);
  for (const o of L) if (o.t == 'f' && o.n == 0) ok.set(o.k, 0);
  for (let n = 0; n <= NMAX; n++) {
    if (n)
      for (const t of ['f', 'r']) {
        let front = lv(t, n).filter((o) => resting(p, ok, o.i, o.j, n) || (t == 'r' && ok.has(key('f', o.i, o.j, n))));
        for (const o of front) ok.set(o.k, 0);
        for (let d = 1; d <= FAR; d++)
          front = front.flatMap((o) =>
            DIR.map(([a, b]) => ({ k: key(t, o.i + a, o.j + b, n), i: o.i + a, j: o.j + b })).filter((q) => p[q.k] && !ok.has(q.k) && (ok.set(q.k, d), true)),
          );
      }
    for (const t of 'hvc') for (const o of lv(t, n)) if (footing(ok, p, o)) ok.set(o.k, 0);
    for (const o of lv('s', n)) if (ok.has(key('f', o.i, o.j, n))) ok.set(o.k, 0);
  }
  for (const o of L) if (o.t == 't' && ok.has(key('f', o.i, o.j, 0))) ok.set(o.k, 0);
  return ok;
}
/** Ô (i, j) tầng n có tường hoặc cột của tầng dưới đỡ không. */
const resting = (p, ok, i, j, n) =>
  [0, 1, 2, 3].some((d) => ((k) => ok.has(k) && isWall(p, k))(edgeOf(i, j, n - 1, d))) ||
  [[0, 0], [1, 0], [0, 1], [1, 1]].some(([a, b]) => ok.has(key('c', i + a, j + b, n - 1)));
/** Tường, cột đứng trên sàn cùng tầng hoặc chồng lên tường, cột tầng dưới. */
function footing(ok, p, o) {
  if ((o.t == 'c' ? round4(o.i, o.j) : sides(o)).some(([i, j]) => ok.has(key('f', i, j, o.n)))) return true;
  if (!o.n) return false;
  const b = key(o.t, o.i, o.j, o.n - 1);
  return ok.has(b) && (o.t == 'c' || isWall(p, b));
}

/* ---------- dựng hình ---------- */
/** Góc quay thêm để mặt ngoài của tường (+z của mảnh) hướng ra phía không có sàn. */
function outward(p, o) {
  const [a, b] = sides(o).map((c) => p[key('f', ...c, o.n)] || p[key('r', ...c, o.n + 1)]);
  return a && !b ? PI : 0; // ô đầu nằm phía + của cạnh
}
const Y = new T3.Vector3(0, 1, 0),
  q4 = new T3.Quaternion(),
  m4 = new T3.Matrix4(),
  v1 = new T3.Vector3(),
  v2 = new T3.Vector3(),
  tc = C(0);
function rebuild(F) {
  const { p } = F.d,
    I = new Map(),
    add = (k, m, x, y, z, a = 0, sy = 1) => (I.get(k + '|' + m) || I.set(k + '|' + m, []).get(k + '|' + m)).push([x, y, z, a, sy]);
  if (F.g) {
    scene.remove(F.g);
    for (const o of F.g.children) if (o.isInstancedMesh) o.dispose();
  }
  F.g = new T3.Group();
  F.g.position.set(F.d.x, F.d.y, F.d.z);
  F.g.rotation.y = F.d.a;
  F.c = cos(F.d.a);
  F.s = sin(F.d.a);
  F.ok = stable(p);
  F.floors = new Map(); // ô → độ cao các mặt sàn
  F.stairs = new Map(); // ô → cầu thang
  F.tops = new Map(); // ô → tầng của sàn, mái (để biết có mái che không)
  F.walls = []; // [x0, x1, z0, z1, y0, y1, loại]
  F.steps = [];
  F.rad = 0;
  F.n = 0;
  F.lo = undefined; // chỗ đất thấp nhất dưới nền, tính khi cần
  const old = F.doors || [];
  F.doors = [];
  const roofs = [],
    posts = new Map(), // góc có tường: mã → vật liệu
    feet = new Map(),
    put = (M, k, v) => (M.get(k) || M.set(k, []).get(k)).push(v),
    gy = (lx, lz) => H(...toW(F, lx, lz)) - F.d.y; // mặt đất so với sàn
  // bậc thềm từ mép (x, z) đi ra phía d xuống tới đất
  const porch = (x, z, d, m) => {
    const [c, e] = DIR[d],
      out = steps(F, x, z, c, e);
    for (let q = 1; q <= out; q++)
      for (let b = 0; b < out - q + 2; b++) add('bac', m, x + c * (q - 0.5) * STEPD, -(q + b + 1) * STEPH, z + e * (q - 0.5) * STEPD, (d * PI) / 2);
    F.steps.push({ x, z, c, e, len: out * STEPD });
    F.rad = max(F.rad, hypot(x, z) + out * STEPD + 1);
  };
  for (const k in p) {
    const [kind, m, r] = p[k],
      o = parse(k),
      [x, y, z, a0] = anchor(k, r),
      cell = o.i + ',' + o.j;
    let a = a0;
    F.n++;
    F.rad = max(F.rad, hypot(x, z) + S * 1.5);
    if (o.t == 'r') {
      roofs.push({ i: o.i, j: o.j, n: o.n, m, r });
      put(F.tops, cell, o.n);
      continue;
    }
    if (o.t == 'f') {
      put(F.floors, cell, o.n);
      if (o.n) put(F.tops, cell, o.n);
      else {
        for (const [c, d] of [[0, 0], [1, 0], [0, 1], [1, 1]]) feet.set(key('c', o.i + c, o.j + d, 0), m);
        // kè đá dưới mép ngoài nếu sàn không cao quá, cao nữa thì để trống như nhà sàn
        for (let d = 0; d < 4; d++) {
          const [c, e] = DIR[d];
          if (m == 'tre' || p[key('f', o.i + c, o.j + e, 0)]) continue;
          const ex = (o.i + c / 2) * S,
            ez = (o.j + e / 2) * S,
            lo = min(...[-0.5, 0, 0.5].map((t) => gy(ex + e * S * t, ez + c * S * t)));
          if (lo > (m == 'da' ? -2.7 : -1.1)) for (let q = 0, yy = -0.24; yy > lo - 0.02 && q < 9; q++, yy -= 0.3) add('ke', 'da', ex - c * 0.1, yy - 0.3, ez - e * 0.1, (d * PI) / 2);
        }
      }
    }
    if (o.t == 's') {
      put(F.stairs, cell, { n: o.n, r });
      for (const s of [-1, 1]) {
        // lan can hai bên thang
        const w = s * (S / 2 - 0.2);
        F.walls.push([...(r % 2 ? [x - S / 2, x + S / 2, z + w - 0.05, z + w + 0.05] : [x + w - 0.05, x + w + 0.05, z - S / 2, z + S / 2]), y, y, 'thang', k]);
      }
    }
    if (o.t == 'h' || o.t == 'v') {
      a += outward(p, o);
      const hw = kind == 'lancan' ? 0.08 : 0.11,
        y1 = y + (kind == 'lancan' ? 1 : WH),
        box = (s0, s1) => F.walls.push(o.t == 'h' ? [x + s0, x + s1, z - hw, z + hw, y, y1, kind] : [x - hw, x + hw, z + s0, z + s1, y, y1, kind]);
      if (kind == 'cua') {
        box(-S / 2, -DW);
        box(DW, S / 2);
        const was = old.find((q) => q.k == k);
        F.doors.push({ k, m, x, y, z, a, open: was ? was.open : 0 });
        // cửa tầng trệt mở ra đất thì tự có bậc thềm
        if (!o.n) {
          const [A, B] = sides(o),
            fa = p[key('f', ...A, 0)],
            fb = p[key('f', ...B, 0)],
            d = (fa ? 2 : 0) + (o.t == 'v' ? 1 : 0), // phía ngoài: +z, +x khi trong nhà là ô B
            io = fa ? A : B;
          if (!fa != !fb && !p[key('t', ...io, d)]) porch(x, z, d, m);
        }
      } else box(-S / 2, S / 2);
      if (WALL[kind]) for (const [i, j] of tips(o)) if (!p[key('c', i, j, o.n)]) posts.set(key('c', i, j, o.n), m);
    }
    if (o.t == 'c') F.walls.push([x - 0.17, x + 0.17, z - 0.17, z + 0.17, y, y + WH, kind]);
    if (o.t == 't') {
      porch(x, z, o.n, m);
      continue;
    }
    add(kind == 'mong' ? 'mong' : kind, m, x, y, z, a);
  }
  for (const [k, m] of posts) {
    const [x, y, z] = anchor(k);
    add('goc', m, x, y, z);
    F.walls.push([x - 0.12, x + 0.12, z - 0.12, z + 0.12, y, y + WH, 'goc']);
  }
  for (const [k, m] of feet) {
    const [x, , z] = anchor(k),
      len = max(0.2, -gy(x, z) - 0.16 + 0.35);
    add('chan', m, x, -0.16 - len, z, 0, len);
  }
  const mesh = (g, n) => {
    const o = n ? new T3.InstancedMesh(g, wallM, n) : new T3.Mesh(g, wallM);
    o.userData.wall = 1;
    o.castShadow = o.receiveShadow = true;
    F.g.add(o);
    return o;
  };
  for (const [km, L] of I) {
    const [k, m] = km.split('|'),
      o = mesh(pieceGeo(k, m), L.length);
    L.forEach(([x, y, z, a, sy], i) => {
      o.setMatrixAt(i, m4.compose(v1.set(x, y, z), q4.setFromAxisAngle(Y, a), v2.set(1, sy, 1)));
      // mỗi mảnh đậm nhạt một chút cho đỡ đều tăm tắp
      const t = sin(x * 3.1 + z * 5.7 + y * 2.3) * 0.055 + 0.98;
      o.setColorAt(i, tc.setRGB(t, t, t));
    });
    o.computeBoundingSphere();
  }
  const tall = (i, j, n) => !p[key('r', i, j, n)] && !!p[key('f', i, j, n)] && [0, 1, 2, 3].some((d) => isWall(p, edgeOf(i, j, n, d))),
    sig =
      roofs.map((c) => [c.i, c.j, c.n, c.m, c.r].join()).join(';') +
      '|' +
      Object.keys(p).filter((k) => k[0] == 'f' && ((o) => o.n && tall(o.i, o.j, o.n))(parse(k)));
  // lợp mái tốn công nhất: mái không đổi thì dùng lại hình cũ
  if (sig != F.sig) {
    if (F.roof) F.roof.dispose();
    F.roof = roofs.length ? roofGeo(roofs, tall) : null;
    F.sig = sig;
  }
  if (F.roof) mesh(F.roof);
  for (const d of F.doors) {
    d.o = mesh(pieceGeo('canhcua', d.m));
    // bản lề ở mép trái ô cửa, nhìn từ ngoài vào
    d.o.position.set(d.x + cos(d.a) * (0.05 - DW), d.y + 0.02, d.z - sin(d.a) * (0.05 - DW));
    d.o.rotation.y = d.a;
  }
  // đồ đạc không đổi thì dùng lại, khỏi dựng hình
  const had = F.items || [];
  F.items = (F.d.f || []).map((it) => {
    const i = had.findIndex((q) => q.it === it || (F.own && ['k', 'x', 'z', 'n', 'r'].every((e) => q.it[e] === it[e])));
    if (i < 0) return spawnItem(F, it);
    const [q] = had.splice(i, 1);
    q.it = it;
    F.g.add(q.o);
    return q;
  });
  for (const q of had) junk(q);
  scene.add(F.g);
  if (!F.own) grounds();
}
const junk = (q) => q.o.traverse((o) => o.isMesh && o.geometry.dispose());
/** Bỏ hẳn một khung nhà khỏi cảnh. */
function scrap(F) {
  scene.remove(F.g);
  for (const o of F.g.children) if (o.isInstancedMesh) o.dispose();
  if (F.roof) F.roof.dispose();
  for (const q of F.items) junk(q);
}
export const veil = new Set(); // cây, đá tạm ẩn khi đang ghé vườn bạn (main.js điền rồi gọi grounds)
const kept = []; // nhà của mình cất đi trong lúc ghé vườn bạn
/** on: ghé vườn bạn, cất nhà của mình đi cho nhà của bạn hiện đủ. Bản lưu G.st không đổi. */
export function stash(on) {
  if (on) {
    for (const F of frames.filter((F) => !F.own)) {
      frames.splice(frames.indexOf(F), 1);
      F.g.visible = false;
      kept.push(F);
    }
  } else frames.push(...kept.splice(0));
  for (const F of palsOf()) settle(F);
  grounds();
}
/** Nền nhà vừa đổi: cỏ hoa và gốc cây còn lại ở dưới nền thì ẩn. */
export function grounds() {
  bare.clear();
  away.clear();
  for (const id of veil) away.add(id);
  for (const F of frames)
    if (F.g)
      for (const s of solidsNear(F.d.x, F.d.z, F.rad + 2))
        if (s.cut) covers(s.x, s.z, 0.3) && bare.add(s.id);
        else if (F.own && covers1(F, s.x, s.z, s.kind == 'rock' ? s.r : s.r * 0.6 + 0.25)) away.add(s.id);
  // đồ của mình nằm dưới nhà bạn bè: quà rừng, cỏ dại, gỗ, đá trong vườn
  const pals = frames.filter((F) => F.own && F.g),
    under = (x, z, m) => pals.some((F) => near(F, x, z, m) && covers1(F, x, z, m));
  for (const q of forage)
    if (q.on || q.mask) {
      const m = under(q.x, q.z, 0.25);
      if (m != !!q.mask) setForage(q, !(q.mask = m));
    }
  const was = [...hushed];
  hushed.clear();
  if (pals.length)
    for (const k in tilesOf()) {
      const [i, j] = k.split(',');
      if (WILD[tilesOf()[k].t] && under(i * T, j * T, 0.45)) hushed.add(k);
    }
  onHush(new Set([...was, ...hushed]));
  setFloors(frames.length ? covers : null);
}
const WILD = { weed: 1, log: 1, rock: 1 };
let onHush = () => {};
/** f(các ô vừa đổi): main.js ẩn hoặc hiện lại mô hình của ô theo hushed. */
export const setHush = (f) => (onHush = f);
/** Số bậc thềm từ sàn xuống tới đất, đi ra theo hướng (c, e) từ mép (x, z). */
function steps(F, x, z, c, e) {
  for (let q = 1; q <= 16; q++) {
    const d = (q - 0.5) * STEPD;
    if (-(q + 1) * STEPH <= H(...toW(F, x + c * d, z + e * d)) - F.d.y) return q;
  }
  return 0;
}

/* ---------- đồ đạc trong nhà ---------- */
function spawnItem(F, it) {
  const o = furn(it.k);
  o.position.set(it.x, it.n * WH, it.z);
  o.rotation.y = (it.r * PI) / 2;
  F.g.add(o);
  return { it, o };
}

/* ---------- đứng, va chạm ---------- */
const near = (F, x, z, m = 0) => hypot(x - F.d.x, z - F.d.z) < F.rad + m;
const cellOf = (lx, lz) => [Math.round(lx / S), Math.round(lz / S)];
/** Điểm (x, z) có nằm trên nền nhà tự ghép không, nới ra m mét. */
export function covers(x, z, m = 0, mine = false) {
  for (const F of frames) {
    if ((mine && F.own) || !near(F, x, z, m)) continue;
    const [lx, lz] = toL(F, x, z),
      [a0, b0] = cellOf(lx - m, lz - m),
      [a1, b1] = cellOf(lx + m, lz + m);
    for (let a = a0; a <= a1; a++) for (let b = b0; b <= b1; b++) if (F.d.p[key('f', a, b, 0)]) return true;
    for (const t of F.steps) {
      const u = (lx - t.x) * t.c + (lz - t.z) * t.e,
        w = abs((lx - t.x) * t.e) + abs((lz - t.z) * t.c);
      if (u > -m && u < t.len + m && w < STEPW / 2 + m) return true;
    }
  }
  return false;
}
/** Độ cao mặt dốc cầu thang (tính từ sàn tầng 0) tại điểm trong ô. */
const ramp = (s, lx, lz, i, j) => {
  const x = lx - i * S,
    z = lz - j * S,
    u = [z, x, -z, -x][s.r]; // chân thang ở phía +u
  return s.n * WH + clamp((S / 2 - u) / S, 0, 1) * WH;
};
const ST = { y: 0, F: null, n: 0 };
/** Mặt sàn, bậc thang cao nhất không vượt quá top dưới điểm (x, z). null: không có. Kết quả dùng chung một object. */
export function floorAt(x, z, top) {
  let best = null;
  for (const F of frames) {
    if (!near(F, x, z)) continue;
    const [lx, lz] = toL(F, x, z),
      [i, j] = cellOf(lx, lz),
      c = i + ',' + j,
      t = top - F.d.y,
      hit = (y, n) => {
        if (y <= t + 1e-6 && (!best || F.d.y + y > best.y)) {
          best = ST;
          ST.y = F.d.y + y;
          ST.F = F;
          ST.n = n;
        }
      };
    for (const n of F.floors.get(c) || []) hit(n * WH, n);
    for (const s of F.stairs.get(c) || []) hit(ramp(s, lx, lz, i, j), s.n);
    for (const s of F.steps) {
      const u = (lx - s.x) * s.c + (lz - s.z) * s.e,
        w = abs((lx - s.x) * s.e) + abs((lz - s.z) * s.c);
      if (u >= 0 && u < s.len && w < STEPW / 2 + 0.1) hit(-(u / STEPD) * STEPH - 0.1, 0);
    }
  }
  return best;
}
/** Chỗ này bị vướng gầm cầu thang, hông bậc thềm không (feet: độ cao bàn chân). */
function jammed(x, z, feet) {
  for (const F of frames) {
    if (!near(F, x, z)) continue;
    const [lx, lz] = toL(F, x, z),
      [i, j] = cellOf(lx, lz),
      t = feet - F.d.y;
    for (const s of F.stairs.get(i + ',' + j) || []) {
      const y = ramp(s, lx, lz, i, j);
      if (y > t + STEP && y < t + 1.75) return true;
    }
    for (const s of F.steps) {
      const u = (lx - s.x) * s.c + (lz - s.z) * s.e,
        w = abs((lx - s.x) * s.e) + abs((lz - s.z) * s.c);
      if (u > 0 && u < s.len && w < STEPW / 2 + 0.1 && -(u / STEPD) * STEPH - 0.1 > t + STEP) return true;
    }
  }
  return false;
}
/**
 * Đẩy vật tròn bán kính r ra khỏi tường, cột, đồ đạc, hông móng. feet: độ cao bàn chân; null là thú, dân làng (không lên sàn).
 * (ox, oz): chỗ đứng trước đó, để lùi lại khi vướng gầm thang.
 */
export function pushFrames(x, z, r, feet, ox, oz) {
  for (const F of frames) {
    if (!near(F, x, z, 1)) continue;
    let [lx, lz] = toL(F, x, z);
    const solid = feet == null,
      t = solid ? 0 : feet - F.d.y,
      out = (x0, x1, z0, z1) => {
        const nx = clamp(lx, x0, x1),
          nz = clamp(lz, z0, z1),
          e = hypot(lx - nx, lz - nz);
        if (e >= r) return;
        if (e > 1e-3) {
          lx = nx + ((lx - nx) / e) * r;
          lz = nz + ((lz - nz) / e) * r;
        } else {
          const o = [lx - x0, x1 - lx, lz - z0, z1 - lz],
            m = o.indexOf(min(...o));
          if (m == 0) lx = x0 - r;
          else if (m == 1) lx = x1 + r;
          else if (m == 2) lz = z0 - r;
          else lz = z1 + r;
        }
      };
    if (solid || t + STEP < 0) {
      // còn ở dưới đất mà sàn cao quá: hông móng là vật cản
      const [i, j] = cellOf(lx, lz);
      for (let a = i - 1; a <= i + 1; a++) for (let b = j - 1; b <= j + 1; b++) if (F.d.p[key('f', a, b, 0)]) out((a - 0.5) * S, (a + 0.5) * S, (b - 0.5) * S, (b + 0.5) * S);
    }
    if (!solid) {
      for (let pass = 0; pass < 2; pass++)
        for (const w of F.walls) {
          if (lx < w[0] - r || lx > w[1] + r || lz < w[2] - r || lz > w[3] + r) continue;
          if (w[6] == 'thang') {
            // lan can thang: chỉ cản người đang ở quãng giữa thang
            const o = parse(w[7]),
              y = ramp({ n: o.n, r: F.d.p[w[7]][2] }, clamp(lx, w[0], w[1]), clamp(lz, w[2], w[3]), o.i, o.j);
            if (y < t - 0.5 || y > t + 0.9 || y < w[4] + 0.35 || y > w[4] + WH - 0.35) continue;
          } else if (t + 0.35 > w[5] || t + 1.5 < w[4]) continue;
          out(w[0], w[1], w[2], w[3]);
        }
      for (const { it } of F.items) {
        if (FLAT[it.k] || abs(it.n * WH - t) > 0.6) continue;
        const [w, d] = size(it);
        out(it.x - w / 2, it.x + w / 2, it.z - d / 2, it.z + d / 2);
      }
    }
    [x, z] = toW(F, lx, lz);
  }
  if (feet != null && ox !== undefined && jammed(x, z, feet) && !jammed(ox, oz, feet)) {
    if (!jammed(x, oz, feet)) return [x, oz];
    if (!jammed(ox, z, feet)) return [ox, z];
    return [ox, oz];
  }
  return [x, z];
}
let FURN = {};
const FLAT = {};
/** Bảng nội thất (data.js): cỡ chân đế, món trải sàn. */
export function setFurn(t) {
  FURN = t;
  for (const k in t) if (t[k].flat) FLAT[k] = 1;
}
export const size = (it) => (it.r % 2 ? [FURN[it.k].d, FURN[it.k].w] : [FURN[it.k].w, FURN[it.k].d]);

/* ---------- mỗi khung hình: cửa, cắt mái ---------- */
let hid = 0;
/** me: { x, z, y (chân) }. o: { fp, build, cam (vị trí máy quay), door(), pals: chỗ đứng của bạn chơi cùng }. Trả về { F, n, top } nếu đang đứng dưới mái che. */
export function stepFrames(dt, me, o) {
  const who = [me, ...(o.pals || [])];
  for (const F of ghosts) F.g.visible = hypot(me.x - F.d.x, me.z - F.d.z) < F.rad + 230;
  for (const F of frames) {
    const d = hypot(me.x - F.d.x, me.z - F.d.z);
    F.g.visible = d < F.rad + 230;
    const P = who.filter((q) => near(F, q.x, q.z, 6)).map((q) => [...toL(F, q.x, q.z), q.y - F.d.y]);
    if (!P.length && !F.ajar) continue;
    F.ajar = false; // còn cửa nào chưa khép
    for (const q of F.doors) {
      const want = P.some(([x, z, y]) => hypot(x - q.x, z - q.z) < 1.5 && abs(y - q.y) < 1) ? 1 : 0;
      if (want && q.open < 0.03 && d < F.rad + 6) o.door();
      q.open += (want - q.open) * (1 - Math.exp(-dt * 7));
      q.o.rotation.y = q.a - q.open * 1.75;
      if (q.open > 0.01) F.ajar = true;
    }
  }
  const f = floorAt(me.x, me.z, me.y + 0.3);
  let under = null;
  if (f) {
    const c = cellOf(...toL(f.F, me.x, me.z)).join(),
      n = floor((me.y + 0.3 - f.F.d.y) / WH + 1e-6),
      up = (f.F.tops.get(c) || []).filter((q) => q > n);
    if (up.length) under = { F: f.F, n, top: min(...up) };
  }
  const want = under && !o.fp && !o.build ? 1 : 0;
  hid += (want - hid) * (1 - Math.exp(-dt * 8));
  if (want) cutN = under;
  if (hid < 0.02) hid = 0;
  for (const F of frames) {
    const m = hid && cutN && F == cutN.F ? cutM : wallM;
    for (const q of F.g.children) if (q.userData.wall) q.material = m;
  }
  const a = CUT.a.value,
    b = CUT.b.value;
  a.set(me.x, me.y, me.z, hid);
  if (hid && cutN) {
    const dx = o.cam.x - me.x,
      dz = o.cam.z - me.z,
      l = hypot(dx, dz) || 1,
      y0 = cutN.F.d.y + cutN.n * WH;
    b.set(dx / l, dz / l, cutN.F.d.y + cutN.top * WH - 0.28, y0 + 0.42);
  }
  CUT.hole.value = o.build ? 0.2 : 0.13;
  return under;
}
let cutN = null;

/* ---------- chọn chỗ ghép ---------- */
/** Nền đất dưới một ô móng: { ok, why, lo, hi }. F: khung đang nối thêm (null là nhà mới). */
export function ground(cx, cz, a, F) {
  const c = cos(a),
    s = sin(a),
    W = (lx, lz) => [cx + lx * c + lz * s, cz - lx * s + lz * c],
    L = (x, z) => [(x - cx) * c - (z - cz) * s, (x - cx) * s + (z - cz) * c],
    off = (x, z) => {
      const [lx, lz] = L(x, z);
      return hypot(max(abs(lx) - S / 2, 0), max(abs(lz) - S / 2, 0));
    };
  let lo = 99,
    hi = -99,
    why = '';
  for (const u of [-0.5, 0, 0.5])
    for (const w of [-0.5, 0, 0.5]) {
      const [x, z] = W(u * S, w * S),
        h = H(x, z);
      lo = min(lo, h);
      hi = max(hi, h);
      const o = !why && frames.find((f) => f != F && near(f, x, z, 1) && covers1(f, x, z, 0.4));
      if (o) why = o.own ? 'Sát nhà của bạn bè quá' : 'Sát nhà khác quá';
    }
  if (max(abs(cx), abs(cz)) > EDGE - 8) why = 'Sát rìa thung lũng quá';
  else if (villageNear(cx, cz, 3)) why = 'Đất của làng, không xây ở đây được';
  else if (abs(cx - HOUSE[0]) < 5.4 && cz - HOUSE[1] > -4.6 && cz - HOUSE[1] < 7.4) why = 'Sát nhà sàn quá';
  else if (off(...POND) < PR + 0.9) why = 'Sát ao quá';
  else if (col.some((q) => off(q[0], q[1]) < q[2] + 0.15)) why = 'Vướng đồ trong vườn';
  else if (fordAt(cx, cz)) why = 'Vướng bãi đá qua suối';
  else if (!why) {
    for (const q of solidsNear(cx, cz, S + 2))
      if (q.id < BID && (!q.cut || q.sown) && off(q.x, q.z) < (q.kind == 'rock' ? q.r : q.r * 0.6 + 0.25)) {
        why = q.sown && q.cut ? 'Vướng cây con, nhổ lên đã' : q.kind == 'rock' ? 'Vướng tảng đá, đập trước đã' : q.kind == 'cactus' ? 'Vướng cây xương rồng' : 'Vướng cây, chặt trước đã';
        break;
      }
    const ti = Math.round(cx / T),
      tj = Math.round(cz / T);
    for (let i = ti - 3; i <= ti + 3 && !why; i++)
      for (let j = tj - 3; j <= tj + 3; j++) {
        const t = tilesOf()[i + ',' + j];
        if (t && off(i * T, j * T) < 0.5) {
          why = { soil: 'Vướng luống đất, lấp trước đã', weed: 'Vướng bụi cỏ, dọn bằng rìu trước', log: 'Vướng khúc gỗ, dọn bằng rìu trước', rock: 'Vướng hòn đá, đập trước đã' }[t.t] || 'Vướng đồ đã đặt, dỡ trước đã';
          break;
        }
      }
  }
  return { ok: !why, why, lo, hi };
}
const covers1 = (F, x, z, m) => {
  const [lx, lz] = toL(F, x, z),
    [a0, b0] = cellOf(lx - m, lz - m),
    [a1, b1] = cellOf(lx + m, lz + m);
  for (let a = a0; a <= a1; a++) for (let b = b0; b <= b1; b++) if (F.d.p[key('f', a, b, 0)]) return true;
  return false;
};
let tilesOf = () => ({}),
  scene;
/** Chỗ cho móng đầu tiên của một nhà mới. */
export function freshSpot(x, z, a) {
  const g = ground(x, z, a, null);
  const y = max(g.hi, WL + 0.35) + 0.22;
  if (g.ok && g.hi - g.lo > 2.2) g.ok = !(g.why = 'Dốc quá');
  if (g.ok && WL - g.lo > 2.5) g.ok = !(g.why = 'Nước sâu quá');
  return { F: null, k: 'f:0,0,0', x, z, a, y, ok: g.ok, why: g.why, p: [x, y, z] };
}
/**
 * Mọi chỗ ghép được mảnh kind của khung F: [{ F, k, r, ok, why, old (mảnh đang chiếm chỗ, sẽ bị thay), drop (sàn phải bỏ), p (điểm ngắm, thế giới) }].
 */
export function slots(F, kind, m, r) {
  const { p } = F.d,
    ok = F.ok,
    out = new Map(),
    push = (k, lift, o = {}) => {
      if (out.has(k)) return;
      const cur = p[k],
        rr = PIECES[kind].rot ? r : 0;
      if (cur && WALL[cur[0]] && kind == 'lancan') return; // tường đang đỡ tầng trên, không thay bằng lan can
      if (cur && cur[0] == kind && cur[1] == m && (!PIECES[kind].rot || k[0] == 't' || cur[2] == rr)) return; // y hệt rồi
      const [x, y, z] = anchor(k),
        [wx, wz] = toW(F, x + (o.dx || 0), z + (o.dz || 0));
      out.set(k, { F, k, r: k[0] == 't' ? 0 : rr, ok: true, why: '', old: cur || null, p: [wx, F.d.y + y + lift, wz], ...o });
    };
  const fs = Object.keys(p)
    .filter((k) => k[0] == 'f')
    .map(parse);
  const above = () => {
    // các ô tầng n có chỗ tựa: trên tường, trên cột, hoặc vươn ra từ ô kề đã tựa
    const L = new Map(),
      put = (i, j, n) => n <= NMAX && L.set(key('f', i, j, n), { i, j, n });
    for (const k in p) {
      const o = parse(k);
      if (!ok.has(k)) continue;
      if ((o.t == 'h' || o.t == 'v') && isWall(p, k)) for (const [i, j] of sides(o)) put(i, j, o.n + 1);
      if (o.t == 'c') for (const [i, j] of round4(o.i, o.j)) put(i, j, o.n + 1);
      if (((o.t == 'f' && kind == 'san') || (o.t == 'r' && kind == 'mai')) && o.n) {
        put(o.i, o.j, o.n);
        if (ok.get(k) < FAR) for (const [a, b] of DIR) put(o.i + a, o.j + b, o.n);
      }
      if (o.t == 'f' && o.n && kind == 'mai') put(o.i, o.j, o.n);
    }
    return L.values();
  };
  if (kind == 'mong') {
    for (const f of fs) {
      if (f.n) continue;
      push(key('f', f.i, f.j, 0), 0);
      for (const [a, b] of DIR) push(key('f', f.i + a, f.j + b, 0), 0);
    }
    for (const s of out.values()) {
      if (s.old) continue;
      const g = ground(s.p[0], s.p[2], F.d.a, F),
        up = g.hi > F.d.y - 0.04 ? g.hi + 0.1 - F.d.y : 0; // đất chỗ này cao hơn sàn: kê cả nhà lên một chút
      if (F.lo === undefined) F.lo = min(...fs.filter((f) => !f.n).flatMap((f) => [0, 1, 2, 3].map((d) => H(...toW(F, (f.i + (d % 2) - 0.5) * S, (f.j + (d >> 1) - 0.5) * S)))));
      s.why = g.why || (up > 1 || F.d.y + up - F.lo > 4.2 ? 'Đất ở đây cao quá' : g.lo < F.d.y + up - 4.2 ? 'Chỗ này hụt sâu quá' : '');
      s.ok = !s.why;
      s.lift = s.ok ? up : 0;
      s.p[1] += s.lift;
    }
  } else if (kind == 'san' || kind == 'mai') {
    const t = kind == 'san' ? 'f' : 'r';
    for (const { i, j, n } of above()) {
      if (kind == 'san' && p[key('s', i, j, n - 1)]) {
        if (!p[key('f', i, j, n)]) push(key(t, i, j, n), 0, { ok: false, why: 'Chừa ô trống trên cầu thang để đi lên' });
        continue;
      }
      // ô đã là phòng của tầng n thì mái phải ở cao hơn
      if (kind == 'mai' && [0, 1, 2, 3].some((d) => isWall(p, edgeOf(i, j, n, d)))) if (p[key('f', i, j, n)]) continue;
      push(key(t, i, j, n), kind == 'mai' ? 0.7 : 0, { pen: p[key('f', i, j, n - 1)] ? 0 : 0.16 }); // ngoài mép nhà: ít ưu tiên hơn
    }
  } else if (kind == 'cot') {
    for (const f of fs) for (const [a, b] of [[0, 0], [1, 0], [0, 1], [1, 1]]) push(key('c', f.i + a, f.j + b, f.n), WH / 2);
    for (const k in p) if (k[0] == 'c') ((o) => o.n < NMAX && push(key('c', o.i, o.j, o.n + 1), WH / 2))(parse(k));
  } else if (kind == 'thang') {
    for (const f of fs) {
      if (f.n < NMAX) {
        const up = key('f', f.i, f.j, f.n + 1);
        push(key('s', f.i, f.j, f.n), WH * 0.45, { drop: p[up] ? up : null });
      }
      if (f.n) continue;
      for (let d = 0; d < 4; d++) {
        const [a, b] = DIR[d];
        if (p[key('f', f.i + a, f.j + b, 0)]) continue;
        const k = key('t', f.i, f.j, d),
          [x, , z] = anchor(k);
        push(k, -0.1, { dx: a * 0.7, dz: b * 0.7, ...(steps(F, x, z, a, b) ? {} : { ok: false, why: 'Đất ở đây thấp quá, không bắc thềm được' }) });
      }
    }
  } else {
    const h = kind == 'lancan' ? 0.5 : WH / 2;
    for (const f of fs) for (let d = 0; d < 4; d++) push(edgeOf(f.i, f.j, f.n, d), h);
    if (kind != 'lancan') for (const k in p) if ((k[0] == 'h' || k[0] == 'v') && isWall(p, k)) ((o) => o.n < NMAX && push(key(o.t, o.i, o.j, o.n + 1), h))(parse(k));
  }
  return [...out.values()];
}
/** Mọi mảnh đang có (để dỡ): { F, k, p }. */
export function parts(F) {
  return Object.keys(F.d.p).map((k) => {
    const [kind] = F.d.p[k],
      [x, y, z] = anchor(k),
      t = k[0],
      [dx, dz] = t == 't' ? DIR[parse(k).n].map((v) => v * 0.7) : [0, 0],
      [wx, wz] = toW(F, x + dx, z + dz);
    return { F, k, p: [wx, F.d.y + y + (t == 'r' ? 0.7 : t == 's' ? WH * 0.45 : t == 'f' ? 0 : t == 't' ? -0.1 : kind == 'lancan' ? 0.5 : WH / 2), wz] };
  });
}

/* ---------- ghép, dỡ ---------- */
/** Ghép mảnh vào chỗ s. Trả về { F, back: [mảnh bị thay hoặc phải bỏ] }. */
export function attach(s, kind, m, st) {
  let F = s.F;
  const back = [];
  if (!F) {
    const d = { x: +s.x.toFixed(2), z: +s.z.toFixed(2), a: s.a, y: +s.y.toFixed(3), p: {}, f: [] };
    st.push(d);
    frames.push((F = { d }));
  }
  const p = F.d.p;
  if (s.old) back.push(s.old);
  if (s.drop && p[s.drop]) {
    back.push(p[s.drop]);
    delete p[s.drop];
  }
  p[s.k] = [kind, m, s.r || 0];
  if (s.lift) F.d.y = +(F.d.y + s.lift).toFixed(3);
  // bậc thềm đứng trên chỗ vừa thành móng thì bỏ
  if (kind == 'mong') {
    const o = parse(s.k);
    DIR.forEach(([a, b], d) => {
      const k = key('t', o.i - a, o.j - b, d);
      if (p[k]) {
        back.push(p[k]);
        delete p[k];
      }
    });
  }
  rebuild(F);
  return { F, back };
}
/** Những mảnh sẽ mất nếu dỡ mảnh k: chính nó và các mảnh không còn chỗ tựa. */
export function losing(F, k) {
  const p = { ...F.d.p };
  delete p[k];
  const ok = stable(p);
  return [k, ...Object.keys(p).filter((q) => !ok.has(q))];
}
/** Dỡ mảnh k (kéo theo mảnh mất chỗ tựa). Trả về { back: [mảnh], furn: [mã đồ đạc rơi ra], gone }. */
export function detach(F, k, st) {
  const L = losing(F, k),
    back = L.map((q) => F.d.p[q]);
  for (const q of L) delete F.d.p[q];
  const keep = [],
    out = [];
  for (const it of F.d.f) (cellsOf(it).every(([i, j]) => F.d.p[key('f', i, j, it.n)]) ? keep : out).push(it);
  F.d.f = keep;
  const gone = !Object.keys(F.d.p).length;
  if (gone) {
    scrap(F);
    frames.splice(frames.indexOf(F), 1);
    st.splice(st.indexOf(F.d), 1);
    grounds();
  } else rebuild(F);
  return { back, furn: out.map((it) => it.k), gone };
}
const cellsOf = (it) => {
  const [w, d] = size(it),
    e = 0.12,
    [a0, b0] = cellOf(it.x - w / 2 + e, it.z - d / 2 + e),
    [a1, b1] = cellOf(it.x + w / 2 - e, it.z + d / 2 - e),
    L = [];
  for (let a = a0; a <= a1; a++) for (let b = b0; b <= b1; b++) L.push([a, b]);
  return L;
};
/** Dựng lại mọi khung nhà của mình từ bản lưu (nhà của bạn chơi cùng giữ nguyên). */
export function loadFrames(sc, st, tiles) {
  scene = sc;
  tilesOf = tiles;
  const pals = [...frames, ...ghosts].filter((F) => F.own);
  for (const F of frames) if (!F.own) scrap(F);
  frames.length = ghosts.length = 0;
  for (const d of st) {
    const F = { d };
    frames.push(F);
    rebuild(F);
  }
  for (const F of pals) settle(F);
  grounds();
}

/* ---------- nhà của bạn chơi cùng ---------- */
const FITEM = 300; // số món đồ tối đa gửi đi của một căn nhà
/** Căn nhà viết gọn để gửi đi: mảnh là [mã, mảnh, vật liệu, r], món đồ là [món, x, z, tầng, r]. */
export const pack = (d) => ({
  x: d.x,
  z: d.z,
  a: d.a,
  y: d.y,
  rows: [
    ...Object.entries(d.p)
      .slice(0, PMAX)
      .map(([k, [q, m, r]]) => [k, q, m, r || 0]),
    ...d.f.slice(0, FITEM).map((it) => [it.k, +it.x.toFixed(2), +it.z.toFixed(2), it.n, it.r]),
  ],
});
const own = (o, k) => typeof k == 'string' && Object.prototype.hasOwnProperty.call(o, k),
  inR = (v, a, b) => Number.isInteger(v) && v >= a && v <= b,
  KEYRE = /^([fhvcsrt]):(-?\d{1,2}),(-?\d{1,2}),(\d)$/;
/** Mảnh loại kind có nằm đúng kiểu chỗ (t, tầng n) không. */
const fits = (t, n, kind) =>
  t == 'f' ? kind == (n ? 'san' : 'mong') : t == 'h' || t == 'v' ? own(WALL, kind) || kind == 'lancan' : t == 'c' ? kind == 'cot' : t == 'r' ? n > 0 && kind == 'mai' : t == 't' ? n < 4 && kind == 'thang' : n < NMAX && kind == 'thang';
/** Đọc căn nhà nhận từ máy khác: chỉ giữ mảnh và món đồ có thật, đúng chỗ. null là không dùng được. */
export function unpack(q) {
  const d = { x: q.x, z: q.z, a: q.a, y: q.y, p: {}, f: [] };
  if (![d.x, d.z, d.a, d.y].every(Number.isFinite) || max(abs(d.x), abs(d.z)) > EDGE || abs(d.a) > 100 || abs(d.y - H(d.x, d.z)) > 9) return null;
  let n = 0;
  for (const o of q.rows) {
    const k = typeof o[0] == 'string' && KEYRE.exec(o[0]);
    if (k) {
      if (n++ < PMAX && own(PMATS, o[2]) && +k[4] <= NMAX && fits(k[1], +k[4], o[1]) && inR(o[3], 0, 3)) d.p[o[0]] = [o[1], o[2], k[1] == 'r' ? o[3] % 3 : o[3]];
    } else if (d.f.length < FITEM && own(FURN, o[0]) && max(abs(o[1]), abs(o[2])) < 260 && inR(o[3], 0, NMAX) && inR(o[4], 0, 3)) d.f.push({ k: o[0], x: o[1], z: o[2], n: o[3], r: o[4] });
  }
  return Object.keys(d.p).some((k) => k[0] == 'f' && k.endsWith(',0')) ? d : null;
}
const ghostM = new T3.MeshBasicMaterial({ color: 0xcfe6ff, vertexColors: true, transparent: true, opacity: 0.3, depthWrite: false });
/** Nhà F của bạn có trùng chỗ với nhà khác, luống đất, công trình trong vườn mình không. */
function clash(F) {
  for (const k in F.d.p) {
    const o = parse(k);
    if (o.t != 'f' || o.n) continue;
    for (const u of [-0.48, 0, 0.48])
      for (const w of [-0.48, 0, 0.48]) {
        const [x, z] = toW(F, (o.i + u) * S, (o.j + w) * S);
        if (frames.some((f) => f != F && near(f, x, z) && covers1(f, x, z, 0))) return true;
      }
  }
  const t = tilesOf();
  for (const k in t) {
    if (WILD[t[k].t]) continue;
    const [i, j] = k.split(',');
    if (near(F, i * T, j * T, 0.45) && covers1(F, i * T, j * T, 0.45)) return true;
  }
  return false;
}
/** Xếp nhà của bạn vào frames (đứng lên được) hoặc ghosts (hiện mờ). */
function settle(F) {
  for (const L of [frames, ghosts]) if (L.includes(F)) L.splice(L.indexOf(F), 1);
  F.ghost = clash(F);
  (F.ghost ? ghosts : frames).push(F);
  for (const q of F.g.children)
    if (q.userData.wall) {
      q.material = F.ghost ? ghostM : wallM;
      q.castShadow = q.receiveShadow = !F.ghost;
    }
  for (const q of F.items) q.o.visible = !F.ghost;
}
const palsOf = (who) => [...frames, ...ghosts].filter((F) => F.own && (!who || F.own == who));
/** Nhà mã id của bạn who vừa tới hoặc vừa đổi; d null là đã dỡ. who là chữ khác rỗng. */
export function setPal(who, id, d) {
  let F = palsOf(who).find((q) => q.id === id);
  if (!d) {
    if (F) dropPals([F]);
    return;
  }
  if (F) F.d = d;
  else F = { own: who, id, d };
  rebuild(F);
  settle(F);
  grounds();
}
function dropPals(L) {
  if (!L.length) return;
  for (const F of L) {
    for (const A of [frames, ghosts]) if (A.includes(F)) A.splice(A.indexOf(F), 1);
    scrap(F);
  }
  checkPals();
  grounds();
}
/** Bạn who rời phòng: bỏ mọi nhà của bạn đó. */
export const palGone = (who) => dropPals(palsOf(who));
/** Vườn mình có thể vừa đổi: xét lại nhà nào trùng chỗ. */
export function checkPals() {
  const L = palsOf().filter((F) => clash(F) != F.ghost);
  for (const F of L) settle(F);
  if (L.length) grounds();
}
/** Độ cao sàn của nhà bạn vừa dựng trùm lên chỗ người đang đứng dưới đất; null nếu không bị trùm. */
export function buried(x, z, y) {
  const F = frames.find((f) => f.own && y < f.d.y - STEP && near(f, x, z) && covers1(f, x, z, 0));
  return F ? F.d.y : null;
}
/** Căn nhà mờ mà điểm (x, z) đang ở trong. */
export const ghostAt = (x, z) => ghosts.find((F) => near(F, x, z) && covers1(F, x, z, 0));

/* ---------- bày đồ đạc ---------- */
/** Chỗ đặt món k trên sàn: trước mặt người chơi, bắt lưới 0,25 m theo hướng nhà. */
export function itemSpot(me, k, r) {
  const f = floorAt(me.x, me.z, me.y + 0.3);
  if (!f || f.F.own) return null; // nhà của bạn chơi cùng: không bày đồ được
  const { F } = f,
    n = f.n,
    it = { k, r, n, x: 0, z: 0 },
    [w, d] = size(it),
    [lx, lz] = toL(F, me.x, me.z),
    [tx, tz] = toL(F, me.x + sin(me.ry), me.z + cos(me.ry)),
    dist = 0.45 + max(w, d) / 2,
    snap = (v) => Math.round(v / 0.25) * 0.25;
  it.x = snap(lx + (tx - lx) * dist);
  it.z = snap(lz + (tz - lz) * dist);
  // áp sát tường thì đẩy ra cho khỏi lún vào tường
  for (const q of F.walls) {
    if (q[6] == 'thang' || q[4] > n * WH + 1 || q[5] < n * WH + 0.5) continue;
    const ox = min(it.x + w / 2, q[1]) - max(it.x - w / 2, q[0]),
      oz = min(it.z + d / 2, q[3]) - max(it.z - d / 2, q[2]);
    if (ox <= 0.001 || oz <= 0.001) continue;
    if (q[1] - q[0] < q[3] - q[2]) it.x += it.x > (q[0] + q[1]) / 2 ? ox : -ox;
    else it.z += it.z > (q[2] + q[3]) / 2 ? oz : -oz;
  }
  let ok = cellsOf(it).every(([i, j]) => F.d.p[key('f', i, j, n)] && !F.d.p[key('s', i, j, n)]);
  const hit = (x0, x1, z0, z1) => it.x + w / 2 > x0 + 0.02 && it.x - w / 2 < x1 - 0.02 && it.z + d / 2 > z0 + 0.02 && it.z - d / 2 < z1 - 0.02;
  for (const q of F.walls) if (q[6] != 'thang' && q[4] < n * WH + 1 && q[5] > n * WH + 0.5 && hit(q[0], q[1], q[2], q[3])) ok = false;
  if (!FLAT[k]) {
    for (const { it: o } of F.items) {
      if (FLAT[o.k] || o.n != n) continue;
      const [a, b] = size(o);
      if (hit(o.x - a / 2, o.x + a / 2, o.z - b / 2, o.z + b / 2)) ok = false;
    }
    for (const q of F.doors) if (q.y == n * WH && hit(q.x - 0.6, q.x + 0.6, q.z - 0.6, q.z + 0.6)) ok = false;
    if (hit(lx - 0.3, lx + 0.3, lz - 0.3, lz + 0.3)) ok = false;
  }
  return { F, it, ok };
}
export function addItem(F, it) {
  F.d.f.push(it);
  F.items.push(spawnItem(F, it));
}
export function dropItem(F, q) {
  F.d.f.splice(F.d.f.indexOf(q.it), 1);
  F.items.splice(F.items.indexOf(q), 1);
  F.g.remove(q.o);
  junk(q);
}
/** Món đồ ngay trước mặt người chơi, cùng tầng. */
export function itemAhead(me) {
  const f = floorAt(me.x, me.z, me.y + 0.3);
  if (!f) return null;
  const { F, n } = f,
    [px, pz] = toL(F, me.x + sin(me.ry) * 0.6, me.z + cos(me.ry) * 0.6);
  let best = null,
    bd = 0.75;
  for (const q of F.items) {
    if (q.it.n != n) continue;
    const [w, d] = size(q.it),
      e = hypot(max(abs(px - q.it.x) - w / 2, 0), max(abs(pz - q.it.z) - d / 2, 0)) + (FLAT[q.it.k] ? 0.5 : 0);
    if (e < bd) {
      bd = e;
      best = q;
    }
  }
  return best && { F, q: best, w: toW(F, best.it.x, best.it.z) };
}

/* ---------- bản xem trước ---------- */
/** Hình xem trước của mảnh kind ở chỗ s, đặt thẳng vào cảnh. */
export function preview(s, kind, m) {
  const g = new T3.Group(),
    F = s.F,
    a = F ? F.d.a : s.a,
    [x, y, z, ry] = anchor(s.k, s.r),
    o = new T3.Group();
  g.position.set(F ? F.d.x : s.x, F ? F.d.y + (s.lift || 0) : s.y, F ? F.d.z : s.z);
  g.rotation.y = a;
  g.add(o);
  if (kind == 'mai') {
    const { i, j, n } = parse(s.k),
      e = roofGeo([{ i, j, n, m, r: s.r }]);
    o.add(mk(e, vm, false));
    o.userData.own = e;
    return g;
  }
  o.position.set(x, y, z);
  o.rotation.y = ry + (/[hv]/.test(s.k[0]) ? outward(F.d.p, parse(s.k)) : 0);
  if (s.k[0] == 't') {
    const [c, e] = DIR[parse(s.k).n],
      n = max(1, steps(F, x, z, c, e));
    for (let q = 1; q <= n; q++) {
      const b = mk(pieceGeo('bac', m), vm, false);
      b.position.set(0, -(q + 1) * STEPH, (q - 0.5) * STEPD);
      o.add(b);
    }
  } else {
    o.add(mk(pieceGeo(kind, m), vm, false));
    if (kind == 'cua') {
      const b = mk(pieceGeo('canhcua', m), vm, false);
      b.position.set(0.05 - DW, 0.02, 0);
      o.add(b);
    }
  }
  return g;
}
