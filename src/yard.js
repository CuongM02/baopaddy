// Vườn của bạn chơi cùng: ô đất, công trình, cây tự trồng, thú nuôi.
// Vườn ai cũng nằm quanh nhà sàn nên trùng chỗ nhau: mỗi lúc chỉ hiện một vườn, bấm "Ghé vườn" trong bảng Chơi cùng để đổi (visit trong main.js).
// Tệp này chỉ đổi qua lại giữa bản lưu G và các dòng gửi đi; đường truyền ở net.js.
//
// Mỗi dòng: [khóa, ...], chỉ có khóa là đã bỏ.
//   'i,j'  ô đất: [k,'soil',ướt?,cây,giai đoạn] | [k,'b',công trình,xoay] | [k,loại,xoay]. Ô phụ của công trình tự suy ra.
//   't..'  cây tự trồng: [k, loài, x, z, dáng, góc, cỡ 0..1, còn là cây con?]
//   'c..'  cây, đá có sẵn quanh nhà đã bị chặt, đập
//   'a..'  thú nuôi: [k, loài, ô gốc của chuồng, tên]
import { hypot, max, abs, min } from './kit.js';
import { T, EDGE } from './terrain.js';
import { BUILD, CROPS, SAPS, ANIMALS } from './data.js';
import { plantAt } from './flora.js';

export const HOMER = 46; // trong khoảng này quanh nhà sàn là đất vườn: cây của bạn ở đây chỉ hiện khi ghé vườn bạn
const MAXT = 3000, // số ô nhiều nhất nhận của một người
  MAXC = 400,
  GROWN = [0.05, 0.3, 0.7, 1], // giai đoạn lớn -> mức lớn của cây trồng
  FLAT = new Set(['path', 'fence', 'lamp', 'fire', 'tent', 'rock', 'log', 'weed', 'ghe', 'chau', 'bu', 'gieng', 'nhacho', 'lo', 'ban', 'loluyen']);
const own = (o, k) => typeof k == 'string' && Object.prototype.hasOwnProperty.call(o, k),
  num = (v, a, b) => min(b, max(a, Number.isFinite(v) ? v : 0)),
  r2 = (v) => Math.round(v * 100) / 100;

const nearHome = new Map(); // id cây có sẵn -> có ở quanh nhà không
function byHome(id) {
  if (!nearHome.has(id)) {
    const p = plantAt(+id);
    nearHome.set(id, !!p && hypot(p.x, p.z) < HOMER);
  }
  return nearHome.get(id);
}
/** Vườn trong bản lưu G viết thành các dòng: Map khóa -> dòng. stage(t): giai đoạn của ô có cây; young: cỡ cây đang mọc. */
export function packYard(G, stage, young) {
  const M = new Map(),
    add = (...q) => M.set(q[0], q);
  for (const k in G.tiles) {
    const t = G.tiles[k];
    if (t.t == 'occ') continue;
    if (t.t == 'soil') t.c ? add(k, 'soil', t.w > 0 ? 1 : 0, t.c, stage(t)) : add(k, 'soil', t.w > 0 ? 1 : 0);
    else if (t.t == 'b') add(k, 'b', t.b, t.r || 0);
    else add(k, t.t, r2(t.r || 0));
  }
  for (const t of G.tr) add('t' + t.i, t.k, r2(t.x), r2(t.z), t.s, t.r, t.i in G.cut ? Math.round((young.get(t.i) || 0) * 10) / 10 : 1, t.w ? 1 : 0);
  for (const id in G.cut) if (+id < 1e9 && byHome(id)) add('c' + id, 1);
  for (const f of G.farm) add('a' + f.id, f.k, f.b, f.n);
  return M;
}

export const newYard = () => ({ t: {}, tr: new Map(), cut: new Set(), ani: new Map() });
const KEY = /^(-?\d{1,3}),(-?\d{1,3})$/;
function tileOf(q) {
  if (q[1] == 'soil') {
    const t = { t: 'soil', w: q[2] ? 30 : 0 };
    if (own(CROPS, q[3])) Object.assign(t, { c: q[3], g: GROWN[num(q[4], 0, 3) | 0] });
    return t;
  }
  if (q[1] == 'b') {
    if (!own(BUILD, q[2]) || BUILD[q[2]].w * BUILD[q[2]].d < 2) return null;
    const r = num(q[3], 0, 3) | 0,
      { w, d } = BUILD[q[2]];
    return { t: 'b', b: q[2], r, w: r % 2 ? d : w, d: r % 2 ? w : d };
  }
  return FLAT.has(q[1]) ? { t: q[1], r: num(q[2], 0, 7) } : null;
}
/** Nhận các dòng từ máy khác vào vườn Y (chỉ giữ thứ có thật). Trả về { t: các ô vừa đổi, tr, cut, ani: loại nào có đổi }. */
export function applyYard(Y, rows) {
  const ch = { t: new Set(), tr: false, cut: false, ani: false };
  for (const q of rows) {
    const k = String(q[0]),
      off = q.length < 2,
      m = KEY.exec(k);
    if (m) {
      const i = +m[1],
        j = +m[2],
        old = Y.t[k];
      if (max(abs(i), abs(j)) * T > EDGE) continue;
      const foot = (t, f) => {
        for (let a = 0; a < t.w; a++) for (let b = 0; b < t.d; b++) if (a || b) f(i + a + ',' + (j + b));
      };
      if (old && old.t == 'b')
        foot(old, (c) => {
          if (Y.t[c] && Y.t[c].at == k) delete Y.t[c], ch.t.add(c);
        });
      if (!old || old.t != 'occ') delete Y.t[k];
      ch.t.add(k);
      const t = off ? null : tileOf(q);
      if (!t) continue;
      Y.t[k] = t;
      if (t.t == 'b') foot(t, (c) => ((Y.t[c] = { t: 'occ', at: k }), ch.t.add(c)));
    } else if (k[0] == 't') {
      ch.tr = true;
      if (off || !own(SAPS, q[1]) || max(abs(q[2]), abs(q[3])) > EDGE || Y.tr.size > 220) Y.tr.delete(k);
      else Y.tr.set(k, { k: q[1], x: num(q[2], -EDGE, EDGE), z: num(q[3], -EDGE, EDGE), s: num(q[4], 0, 1), ry: num(q[5], 0, 7), g: num(q[6], 0, 1), w: !!q[7] });
    } else if (k[0] == 'c') {
      const id = +k.slice(1);
      ch.cut = true;
      if (off) Y.cut.delete(id);
      else if (id > 0 && Y.cut.size < MAXC) Y.cut.add(id);
    } else if (k[0] == 'a') {
      ch.ani = true;
      if (off || !own(ANIMALS, q[1]) || !KEY.test(q[2]) || Y.ani.size > 60) Y.ani.delete(k);
      else Y.ani.set(k, { id: k, k: q[1], b: q[2], n: String(q[3] || '').replace(/[<>&"'`]/g, '').slice(0, 14) || 'Bạn thú' });
    }
  }
  if (Object.keys(Y.t).length > MAXT) Y.t = {};
  return ch;
}
