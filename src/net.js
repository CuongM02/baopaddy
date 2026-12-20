// Chơi cùng: nối thẳng giữa các trình duyệt (WebRTC) qua PeerJS, không cần máy chủ riêng.
// Người tạo phòng là chủ phòng. Ai vào cũng nối tới chủ phòng, chủ phòng chuyển tin cho những người còn lại (hình sao).
// Máy chủ PeerJS công khai (0.peerjs.com) chỉ giúp các máy tìm thấy nhau. Tin nhắn đi thẳng giữa các máy,
// hoặc qua máy TURN miễn phí của PeerJS khi mạng chặn nối thẳng.
// Tệp này chỉ lo đường truyền; nhân vật, bảng "Chơi cùng" ở mates.js.
//
// Tin nhắn (JSON):
//   hi  { v, n, l }        khách -> chủ: xin vào, kèm tên và bộ đồ (look)
//   all { you, m: [...] }  chủ -> khách mới: số của khách, danh sách người đang có (kèm vị trí cuối)
//   hi  { i, n, l }        chủ -> mọi người: có người mới
//   s   { i, ts, x, y, z, r, v, f, k, q, g }  vị trí, hướng, tốc độ, cờ dáng (xem mates.js), dụng cụ, bậc dụng cụ, đang ghé vườn của ai (-1 là vườn mình)
//   l   { i, n, l }        đổi tên hoặc bộ đồ
//   n   { i, id, c, of, x, z, a, y, r }  một căn nhà tự ghép, chia thành of phần (phần thứ c), r: các dòng của pack() trong frame.js.
//                          of = 0: căn nhà đó không còn. Chủ phòng giữ lại để gửi cho người vào sau.
//   v   { i, r }           vườn: các dòng vừa đổi của packYard() trong yard.js. Chủ phòng giữ lại để gửi cho người vào sau.
//   w   { i, to, k }       tưới giúp ô k trong vườn của bạn số to
//   e   { i, k, m }        biểu cảm số k trong EMOTES (emotes.js), hoặc k = -1 và câu nhắn m
//   m   { i, r }           quái vật do máy số i điều khiển, mỗi con một dòng (pack() trong mobs.js), gửi khoảng 6 lần một giây
//   h   { i, to, id, d, kx, kz, e }  người số i đánh trúng con quái id của người số to: mất d máu, bị đẩy lùi, nguyên tố e
//   p   {}                 còn sống (2 giây một lần)
//   bye { i }              có người rời phòng
//   full, ver              phòng đã đủ người / khác phiên bản
import { Peer } from 'peerjs';

export const PROTO = 7, // đổi khi đổi kiểu tin nhắn: bản cũ được báo tải lại trang
  MAXP = 8; // tối đa người trong một phòng, kể cả chủ phòng
export const MAXH = 30; // mỗi người gửi tối đa chừng này căn nhà
const PARTS = 4,
  YROWS = 5000; // số dòng vườn nhiều nhất giữ cho mỗi người
export const ROWS = 250; // số dòng mỗi phần: PeerJS không nhận tin JSON dài quá 16 KB
const PRE = 'capyvalley-', // tiền tố mã phòng trên máy chủ PeerJS dùng chung
  ABC = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789', // bỏ chữ dễ nhầm: I L O 0 1
  QUIET = 20000; // im lặng quá 20 giây thì coi như đã rời

export const newCode = () => Array.from({ length: 5 }, () => ABC[(Math.random() * ABC.length) | 0]).join('');
export const cleanCode = (s) =>
  String(s || '')
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, '')
    .slice(0, 5);

// ?peer=127.0.0.1:9000 để dùng máy chủ PeerJS chạy trên máy (scripts/coop.py).
// Chỉ nhận máy của chính mình: link mời lạ không được dắt người chơi sang máy chủ ghép phòng của người khác.
export function localPeer() {
  const m = /^(127\.0\.0\.1|localhost):(\d{2,5})$/.exec(new URLSearchParams(location.search).get('peer') || '');
  return m ? { host: m[1], port: +m[2] } : null;
}
function server() {
  const l = localPeer();
  return l ? { ...l, path: '/', secure: false } : {};
}

// Chỉ chép những trường biết trước: tin từ máy khác có thể là bất cứ gì
const num = (v) => (Number.isFinite(+v) ? +v : 0);
const cleanS = (d) => ({ t: 's', ts: num(d.ts), x: num(d.x), y: num(d.y), z: num(d.z), r: num(d.r), v: num(d.v), f: num(d.f) | 0, k: num(d.k) | 0, q: Math.min(119, Math.max(0, num(d.q) | 0)), g: Number.isInteger(d.g) ? d.g : -1 });
const LOOKK = ['sp', 'hat', 'top', 'acc', 'c1', 'c2', 'c3', 'hair', 'hc', 'sk', 'gi'];
const cleanL = (l) => Object.fromEntries(LOOKK.filter((k) => l && (typeof l[k] == 'string' || typeof l[k] == 'number')).map((k) => [k, String(l[k]).slice(0, 12)]));
const cleanR = (q) => (Array.isArray(q) ? q.slice(0, 5).map((v) => (typeof v == 'string' ? v.slice(0, 14) : num(v))) : []);
const cleanH = (d, i) => ({
  t: 'n',
  i,
  id: num(d.id) | 0,
  c: num(d.c) | 0,
  of: Math.min(PARTS, Math.max(0, num(d.of) | 0)),
  x: num(d.x),
  z: num(d.z),
  a: num(d.a),
  y: num(d.y),
  r: Array.isArray(d.r) ? d.r.slice(0, ROWS).map(cleanR) : [],
});
const cleanY = (d, i) => ({
  t: 'v',
  i,
  r: (Array.isArray(d.r) ? d.r : [])
    .slice(0, ROWS)
    .filter((q) => Array.isArray(q) && typeof q[0] == 'string')
    .map((q) => q.slice(0, 8).map((v) => (typeof v == 'string' ? v.slice(0, 16) : num(v)))),
});
const MROWS = 24,
  lim = (v, m) => Math.min(m, Math.max(-m, num(v)));
/** Các dòng quái: 13 số và khóa trại. */
const cleanB = (d, i) => ({
  t: 'm',
  i,
  r: (Array.isArray(d.r) ? d.r : [])
    .slice(0, MROWS)
    .filter(Array.isArray)
    .map((q) => [...Array.from({ length: 13 }, (_, j) => lim(q[j], 1e6)), typeof q[13] == 'string' ? q[13].slice(0, 8) : '']),
});
const cleanT = (d, i) => ({ t: 'h', i, id: num(d.id) | 0, d: Math.min(400, Math.max(1, num(d.d) | 0)), kx: lim(d.kx, 14), kz: lim(d.kz, 14), e: typeof d.e == 'string' ? d.e.slice(0, 4) : '' });
const cleanE = (d, i) => ({ t: 'e', i, k: Number.isInteger(d.k) && d.k >= 0 && d.k < 50 ? d.k : -1, m: cleanM(d.m) });
export const MAXM = 80; // câu nhắn dài tối đa
/** Câu nhắn: bỏ chữ điều khiển, chữ đảo chiều; dấu chồng quá dày (làm chữ tràn cả màn hình) thì bớt. */
export const cleanM = (m) =>
  (typeof m == 'string' ? m : '')
    .slice(0, 400)
    .normalize('NFC')
    .replace(/[\u0000-\u001f\u007f-\u009f\u200b-\u200f\u2028-\u202e\u2060-\u206f\ufeff]/g, ' ')
    .replace(/(\p{M}{2})\p{M}+/gu, '$1')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, MAXM)
    .replace(/[\ud800-\udbff]$/, ''); // đừng cắt đôi một biểu tượng
/** Chặn gửi dồn dập: q[box] giữ giờ các tin gần đây, quá most tin trong 5 giây thì trả về false. */
export function calm(q, box = 'said', most = 6) {
  const now = Date.now();
  q[box] = (q[box] || []).filter((t) => now - t < 5000);
  return q[box].length < most && !!q[box].push(now);
}
export const cleanN = (n) =>
  String(n || '')
    .replace(/[\u0000-\u001f]/g, '')
    .trim()
    .slice(0, 16);

function why(e) {
  const t = e && e.type;
  if (t == 'browser-incompatible') return 'Trình duyệt này không hỗ trợ chơi cùng (WebRTC). Thử Chrome, Edge, Firefox hoặc Safari mới.';
  if (t == 'network' || t == 'server-error' || t == 'socket-error' || t == 'socket-closed') return 'Không nối được máy chủ ghép phòng. Kiểm tra mạng rồi thử lại.';
  if (t == 'unavailable-id') return 'Mã phòng bị trùng. Thử tạo phòng lại.';
  return 'Lỗi mạng (' + (t || 'không rõ') + '). Thử lại sau.';
}

/**
 * on: { status(chữ, hỏng), open(mã, số của mình, chủ phòng?), hi(số, {n, l}, có từ trước?), state(số, s), look(số, {n, l}),
 *   home(số, mã nhà, nhà hoặc null), yard(số, các dòng), aid(số, ô vừa được tưới giúp), mobs(số, các dòng quái), hit(số, { id, d, kx, kz, e }), emo(số, { k, m }), bye(số), close() }
 * Số của chủ phòng là 0, khách được đánh 1, 2, 3... theo thứ tự vào.
 */
export function makeNet(on) {
  let peer = null,
    up = null, // khách: đường nối tới chủ phòng
    code = '',
    host = false,
    my = -1,
    nextK = 1,
    heard = 0, // khách: lần cuối nghe chủ phòng
    tick = 0,
    last = null; // chủ phòng: vị trí mới nhất của mình, đưa cho người mới vào
  const kids = new Map(), // chủ phòng: số -> { c, k, n, l, s, seen }
    homes = new Map(), // số -> Map(mã nhà -> [tin từng phần])
    yards = new Map(), // chủ phòng: số -> Map(khóa -> dòng) của vườn
    info = { n: '', l: {} };
  const send1 = (c, m) => {
    try {
      if (c && c.open) c.send(m);
    } catch {}
  };
  const toAll = (m, skip) => {
    for (const q of kids.values()) if (q !== skip) send1(q.c, m);
  };
  /** Cất một phần của căn nhà (đã lọc). Đủ các phần thì báo cho game. */
  function keep(i, m, mine) {
    const L = homes.get(i) || homes.set(i, new Map()).get(i);
    if (!m.of) {
      if (L.delete(m.id) && !mine) on.home(i, m.id, null);
      return;
    }
    if (!m.c) {
      if (!L.has(m.id) && L.size >= MAXH) return;
      L.set(m.id, []);
    }
    const P = L.get(m.id);
    if (!P || P.length != m.c) return;
    P.push(m);
    if (P.length == m.of && !mine) on.home(i, m.id, { x: m.x, z: m.z, a: m.a, y: m.y, rows: P.flatMap((q) => q.r) });
  }
  /** Chủ phòng cất các dòng vườn của người số i. */
  function keepYard(i, rows) {
    const M = yards.get(i) || yards.set(i, new Map()).get(i);
    for (const q of rows)
      if (q.length < 2) M.delete(q[0]);
      else if (M.has(q[0]) || M.size < YROWS) M.set(q[0], q);
  }
  /** Tưới giúp: chuyển tới đúng người có vườn. */
  function aid(i, d) {
    const k = typeof d.k == 'string' ? d.k.slice(0, 9) : '',
      to = num(d.to) | 0;
    if (to == 0) on.aid(i, k);
    else if (kids.has(to)) send1(kids.get(to).c, { t: 'w', i, k });
  }
  /** Đánh trúng quái: chuyển tới máy đang điều khiển con đó. */
  function smite(i, d) {
    const to = num(d.to) | 0,
      m = cleanT(d, i);
    if (to == 0) on.hit(i, m);
    else if (kids.has(to)) send1(kids.get(to).c, m);
  }
  function reset() {
    clearInterval(tick);
    const p = peer;
    peer = up = last = null;
    kids.clear();
    homes.clear();
    yards.clear();
    host = false;
    my = -1;
    code = '';
    nextK = 1;
    if (p)
      try {
        p.destroy();
      } catch {}
  }
  function fail(msg) {
    reset();
    on.close();
    on.status(msg, true);
  }
  function beat() {
    const now = Date.now();
    if (host) {
      toAll({ t: 'p' });
      for (const q of [...kids.values()]) if (now - q.seen > QUIET) q.c.close(), drop(q);
    } else {
      send1(up, { t: 'p' });
      if (now - heard > QUIET) fail('Mất kết nối với chủ phòng.');
    }
  }
  function drop(q) {
    if (!q || kids.get(q.k) !== q) return;
    kids.delete(q.k);
    homes.delete(q.k);
    yards.delete(q.k);
    toAll({ t: 'bye', i: q.k });
    on.bye(q.k);
  }

  /* ---------- chủ phòng ---------- */
  function admit(cn) {
    let q = null;
    const t0 = setTimeout(() => !q && cn.close(), 15000);
    cn.on('data', (d) => {
      if (!d || typeof d != 'object' || !host) return;
      if (!q) {
        if (d.t != 'hi') return;
        clearTimeout(t0);
        const no = (m) => (send1(cn, { t: m }), setTimeout(() => cn.close(), 600));
        if (d.v != PROTO) return no('ver');
        if (kids.size + 1 >= MAXP) return no('full');
        q = { c: cn, k: nextK++, n: cleanN(d.n), l: cleanL(d.l), s: null, seen: Date.now() };
        const m = [{ i: 0, n: info.n, l: info.l, s: last }, ...[...kids.values()].map((o) => ({ i: o.k, n: o.n, l: o.l, s: o.s }))];
        kids.set(q.k, q);
        send1(cn, { t: 'all', you: q.k, m });
        for (const L of homes.values()) for (const P of L.values()) for (const h of P) send1(cn, h);
        for (const [i, M] of yards) {
          const r = [...M.values()];
          for (let a = 0; a < r.length; a += ROWS) send1(cn, { t: 'v', i, r: r.slice(a, a + ROWS) });
        }
        toAll({ t: 'hi', i: q.k, n: q.n, l: q.l }, q);
        on.hi(q.k, q);
        return;
      }
      q.seen = Date.now();
      if (d.t == 's') {
        const s = cleanS(d);
        s.i = q.k;
        q.s = s;
        toAll(s, q);
        on.state(q.k, s);
      } else if (d.t == 'l') {
        q.n = cleanN(d.n) || q.n;
        q.l = cleanL(d.l);
        const m = { t: 'l', i: q.k, n: q.n, l: q.l };
        toAll(m, q);
        on.look(q.k, m);
      } else if (d.t == 'n') {
        const m = cleanH(d, q.k);
        toAll(m, q);
        keep(q.k, m);
      } else if (d.t == 'v') {
        const m = cleanY(d, q.k);
        toAll(m, q);
        keepYard(q.k, m.r);
        on.yard(q.k, m.r);
      } else if (d.t == 'w') {
        if (calm(q, 'aids', 25)) aid(q.k, d);
      } else if (d.t == 'm') {
        if (!calm(q, 'mobs', 60)) return;
        const m = cleanB(d, q.k);
        toAll(m, q);
        on.mobs(q.k, m.r);
      } else if (d.t == 'h') {
        if (calm(q, 'hits', 90)) smite(q.k, d);
      } else if (d.t == 'e') {
        const m = cleanE(d, q.k);
        if ((m.k < 0 && !m.m) || !calm(q)) return;
        toAll(m, q);
        on.emo(q.k, m);
      }
    });
    const gone = () => (clearTimeout(t0), drop(q));
    cn.on('close', gone);
    cn.on('error', gone);
  }
  function create(n, l, tries = 0) {
    reset();
    on.close();
    Object.assign(info, { n: cleanN(n), l: cleanL(l) });
    const c = newCode(),
      p = (peer = new Peer(PRE + c, { ...server(), debug: 0 }));
    on.status('Đang tạo phòng…');
    p.on('open', () => {
      if (peer !== p) return;
      host = true;
      my = 0;
      code = c;
      tick = setInterval(beat, 2000);
      on.open(code, my, true);
    });
    p.on('connection', (cn) => peer === p && admit(cn));
    p.on('disconnected', () => {
      // mất nối máy chủ ghép phòng: người đang chơi vẫn thấy nhau, chỉ người mới chưa vào được
      if (peer === p && my >= 0)
        setTimeout(() => {
          try {
            if (peer === p && p.disconnected && !p.destroyed) p.reconnect();
          } catch {}
        }, 3000);
    });
    p.on('error', (e) => {
      if (peer !== p) return;
      if (e.type == 'unavailable-id' && tries < 3) return create(n, l, tries + 1);
      if (my < 0) return fail(why(e));
      on.status('Mạng chập chờn, đang nối lại…', true);
    });
  }

  /* ---------- khách ---------- */
  function join(c, n, l) {
    reset();
    on.close();
    Object.assign(info, { n: cleanN(n), l: cleanL(l) });
    c = cleanCode(c);
    const p = (peer = new Peer({ ...server(), debug: 0 }));
    on.status('Đang tìm phòng ' + c + '…');
    const t0 = setTimeout(() => peer === p && my < 0 && fail('Không nối được tới phòng ' + c + '. Mạng có thể đang chặn: thử lại, hoặc đổi sang mạng khác.'), 25000);
    p.on('open', () => {
      if (peer !== p) return;
      const cn = (up = p.connect(PRE + c, { serialization: 'json', reliable: true }));
      cn.on('open', () => send1(cn, { t: 'hi', v: PROTO, n: info.n, l: info.l }));
      cn.on('data', (d) => {
        if (peer !== p || !d || typeof d != 'object') return;
        heard = Date.now();
        if (d.t == 'all') {
          clearTimeout(t0);
          my = num(d.you);
          code = c;
          tick = setInterval(beat, 2000);
          on.open(code, my, false);
          for (const q of Array.isArray(d.m) ? d.m : []) {
            on.hi(num(q.i), { n: cleanN(q.n), l: cleanL(q.l) }, true); // true: đã ở trong phòng từ trước
            if (q.s) on.state(num(q.i), cleanS(q.s));
          }
        } else if (my < 0) {
          if (d.t == 'full') fail('Phòng ' + c + ' đã đủ ' + MAXP + ' người.');
          if (d.t == 'ver') fail('Chủ phòng đang chơi bản khác. Cả hai tải lại trang rồi thử lại.');
        } else if (d.t == 'hi') on.hi(num(d.i), { n: cleanN(d.n), l: cleanL(d.l) });
        else if (d.t == 's') on.state(num(d.i), cleanS(d));
        else if (d.t == 'l') on.look(num(d.i), { n: cleanN(d.n), l: cleanL(d.l) });
        else if (d.t == 'n') keep(num(d.i), cleanH(d, num(d.i)));
        else if (d.t == 'v') on.yard(num(d.i), cleanY(d).r);
        else if (d.t == 'w') on.aid(num(d.i), typeof d.k == 'string' ? d.k : '');
        else if (d.t == 'm') on.mobs(num(d.i), cleanB(d).r);
        else if (d.t == 'h') on.hit(num(d.i), cleanT(d));
        else if (d.t == 'e') on.emo(num(d.i), cleanE(d, num(d.i)));
        else if (d.t == 'bye') homes.delete(num(d.i)), on.bye(num(d.i));
      });
      const gone = () => peer === p && (clearTimeout(t0), fail(my >= 0 ? 'Chủ phòng đã rời đi. Tạo phòng mới để chơi tiếp.' : 'Không vào được phòng ' + c + '.'));
      cn.on('close', gone);
      cn.on('error', gone);
    });
    p.on('error', (e) => {
      if (peer !== p) return;
      clearTimeout(t0);
      // sau khi đã vào phòng, máy chủ ghép phòng rớt cũng không sao: đường nối tới chủ phòng vẫn chạy
      if (my >= 0 && e.type != 'peer-unavailable') return;
      fail(e.type == 'peer-unavailable' ? 'Không có phòng nào mã ' + c + '. Xem lại mã, hoặc chủ phòng đã thoát.' : why(e));
    });
  }

  /** Gửi vị trí ({t:'s'}), tên và bộ đồ ({t:'l'}) hoặc biểu cảm, câu nhắn ({t:'e'}) cho cả phòng. */
  function send(m) {
    if (!peer || my < 0) return;
    if (m.t == 'l') Object.assign(info, { n: cleanN(m.n) || info.n, l: cleanL(m.l) });
    if (!host) return send1(up, m);
    m.i = 0;
    if (m.t == 's') last = m;
    toAll(m);
  }
  /** Gửi một căn nhà của mình (q là kết quả của pack()), null là đã dỡ hết. */
  function home(id, q) {
    if (!peer || my < 0) return;
    const of = q ? Math.min(PARTS, Math.ceil(q.rows.length / ROWS)) : 0;
    for (let c = 0; c < (of || 1); c++) {
      const m = cleanH(q ? { ...q, id, c, of, r: q.rows.slice(c * ROWS, (c + 1) * ROWS) } : { id }, host ? 0 : my);
      if (host) toAll(m), keep(0, m, true);
      else send1(up, m);
    }
  }
  /** Gửi các dòng vườn vừa đổi (nhiều nhất ROWS dòng một lần). */
  function yard(r) {
    if (!peer || my < 0) return;
    const m = cleanY({ r }, host ? 0 : my);
    if (host) toAll(m), keepYard(0, m.r);
    else send1(up, m);
  }
  /** Tưới giúp ô k trong vườn của bạn số to. */
  function water(to, k) {
    if (!peer || my < 0) return;
    if (host) aid(0, { to, k });
    else send1(up, { t: 'w', to, k });
  }
  let hush = true; // lần trước không có con quái nào: khỏi gửi tin trống hoài
  /** Gửi quái của mình cho cả phòng. */
  function mobs(r) {
    if (!peer || my < 0 || (hush && !r.length)) return;
    hush = !r.length;
    const m = cleanB({ r }, host ? 0 : my);
    if (host) toAll(m);
    else send1(up, m);
  }
  /** Mình đánh trúng con quái id của người số to. */
  function hit(to, id, d, kx, kz, e) {
    if (!peer || my < 0) return;
    const m = { t: 'h', to, id, d, kx, kz, e };
    if (host) smite(0, m);
    else send1(up, m);
  }
  function leave() {
    const was = !!peer;
    reset();
    if (was) on.close();
  }
  return {
    create,
    join,
    send,
    home,
    yard,
    water,
    mobs,
    hit,
    leave,
    get code() {
      return code;
    },
    get host() {
      return host;
    },
    get my() {
      return my;
    },
    get busy() {
      return !!peer && my < 0;
    },
    get on() {
      return my >= 0;
    },
  };
}
