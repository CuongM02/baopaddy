// Bạn chơi cùng: capy của người khác trong phòng, bảng tên trên đầu, chấm trên bản đồ, bảng "Chơi cùng" (phím P).
// Mỗi người giữ vườn và bản lưu riêng. Ở đây chỉ vẽ lại nhân vật của bạn bè theo vị trí họ gửi tới (10 lần mỗi giây),
// vẽ trễ một chút (DELAY) để luôn có hai mốc mà nội suy cho mượt. Đường truyền ở net.js.
// Biểu cảm và câu nhắn (phím T, Enter) cũng ở đây, dáng của từng biểu cảm nằm trong emotes.js.
// Vườn của bạn bè (yard.js): máy nào cũng gửi vườn của mình (sendYard), mỗi người bạn giữ một vườn m.Y; ghé vườn ai thì main.js vẽ vườn đó.
// Nhà tự ghép của bạn bè cũng hiện ở đây: máy nào cũng gửi G.st của mình (sendHomes), luật nằm ở cuối frame.js.
import { $, PI, sin, cos, abs, min, max, hypot, clamp, lerp, sm, V } from './kit.js';
import { ITEMS, WEAR, FABRIC, IC } from './data.js';
import { chibi, SPECIES, LOOK0, SKIN, HAIRC, HAIRS } from './folk.js';
import { buffalo, RIDEY, toolTiers } from './characters.js';
import { BOATS, boatMesh, floatBoat, boatPose, divePose, flyPose, helmet } from './boats.js';
import { lacBird } from './birds.js';
import { MINES } from './lands.js';
import { MOUTH } from './cave.js';
import { biomeAt, BIOMES, villageNear } from './terrain.js';
import { makeNet, cleanCode, cleanN, cleanM, calm, MAXP, MAXH, MAXM, ROWS, localPeer } from './net.js';
import { newYard, applyYard } from './yard.js';
import { EMOTES, PHRASES, emote } from './emotes.js';
import { SFX } from './sound.js';
import { ARMS, ARMK, HON } from './wardata.js';
import { armTiers, armPose, armRest, rollPose, downPose } from './arms.js';
import { frames, ghosts, pack, unpack, setPal, palGone, checkPals, ghostAt, floorAt } from './frame.js';

// Cờ dáng trong tin 's'
export const F = { ride: 1, sit: 2, swim: 4, air: 8, rise: 16, act: 32, pet: 64, fish: 128, held: 256, in: 512, thung: 1024, buom: 2048, dive: 4096, fly: 8192, mu: 16384, atk: 32768, roll: 65536, down: 131072 };
// vũ khí đang cầm gói trong một số: món * 6 + bậc, cộng 24 cho mỗi loại tim nguyên tố
const HONK = ['', ...Object.keys(HON)],
  packArm = (G) => ARMK.indexOf(G.wk) * 6 + G.arm[G.wk] + 24 * HONK.indexOf(G.kham[G.wk] || ''),
  openArm = (q) => ({ k: ARMK[((q % 24) / 6) | 0], t: q % 6, h: HONK[(q / 24) | 0] });
const DELAY = 130, // ms vẽ trễ so với tin mới nhất
  SEND = 100, // ms giữa hai lần gửi vị trí
  HOMES = 400, // ms giữa hai lần xem nhà mình có gì đổi để gửi
  YARD = 700, // ms giữa hai lần xem vườn mình có gì đổi để gửi
  FAR = 160, // xa hơn thì không vẽ
  TAGFAR = 75, // bảng tên mờ dần rồi tắt ở khoảng cách này
  TAGY = 1.62, // bảng tên ngay trên chóp nón
  SAYT = 6500, // ms câu nhắn hiện trên đầu
  LOGT = 12000, // ms câu nhắn nằm lại ở góc trái
  DEEP = -70, // thấp hơn thế này là đang ở trong hang, hầm mỏ (lòng hang nằm ở -90)
  HEAR = 30, // biểu cảm của bạn ở trong khoảng này (mét) thì nghe tiếng
  NAMEKEY = 'baopaddy-name';
const r2 = (v) => Math.round(v * 100) / 100;
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => '&#' + c.charCodeAt(0) + ';');
const wrapA = (d) => {
  d = (d + PI) % (2 * PI);
  return (d < 0 ? d + 2 * PI : d) - PI;
};

/** Bộ đồ nhận từ máy khác: chỉ giữ giá trị có thật trong game, còn lại lấy mặc định.
 * Dùng Object.hasOwn: 'constructor' hay '__proto__' cũng "có" trong mọi object và làm hỏng chibi(). */
const own = Object.hasOwn || ((o, k) => Object.prototype.hasOwnProperty.call(o, k));
export function cleanLook(l) {
  const o = { ...LOOK0 };
  if (!l) return o;
  if (own(SPECIES, l.sp)) o.sp = l.sp;
  for (const p of ['hat', 'top', 'acc']) if (own(WEAR, l[p]) && WEAR[l[p]].part == p) o[p] = l[p];
  for (const [c, P] of [['c1', FABRIC], ['c2', FABRIC], ['c3', FABRIC], ['hc', HAIRC], ['sk', SKIN]]) {
    const v = +l[c];
    if (Number.isInteger(v) && v >= 0 && v < P.length) o[c] = v;
  }
  if (own(HAIRS, l.hair)) o.hair = l.hair;
  if (/^[0-5-]{4}$/.test(l.gi)) o.gi = l.gi; // áo giáp: bậc của mũ, áo, quần, giày
  return o;
}

/**
 * o: { scene, cam, st() -> { G, me, hero, sel, inside, held, playing }, warp(x, z, y) -> đã tới chưa, toast(chữ nhỏ, chữ lớn, icon),
 *   homes(): nhà của bạn bè vừa đổi, rows(): vườn mình viết thành các dòng, yard(số, có gì đổi): vườn của bạn vừa đổi,
 *   visit(số hoặc null) -> đã tới chưa, aid(số, ô): bạn vừa tưới giúp,
 *   mobs(số, các dòng quái hoặc null), hit(đòn bạn đánh vào quái của mình) }. st().cut: { F, y } khung nhà và độ cao đang bị cắt trần (stepFrames)
 */
export function makeCoop(o) {
  const { scene, cam } = o,
    mates = new Map(), // số -> bạn
    tags = document.createElement('div');
  tags.id = 'tags';
  // đặt đầu tiên trong #hud: khung giờ, xu, nút, bản đồ nhỏ vẽ sau nên che lên bảng tên, không bị tên đè
  $('#hud').prepend(tags);
  let msg = '',
    bad = false,
    sentT = 0,
    lookT = 0,
    lookJ = '',
    listT = 0,
    rows = new Map(), // dòng trong danh sách: 'me' hoặc số -> phần tử
    homeT = 0,
    yardT = 0,
    grown = new Map(), // vườn mình đã gửi: khóa -> dòng
    palT = 0,
    nid = 1,
    seen = new WeakSet(); // nhà của bạn mà mình đã ghé, để chỉ báo một lần
  const self = { bub: null }, // bong bóng trên đầu mình
    ids = new WeakMap(), // căn nhà của mình -> mã
    sent = new Map(), // mã -> bản đã gửi
    pend = new Map(); // nhà của bạn vừa tới, dựng dần mỗi khung hình một căn

  const myName = () => cleanN($('#coopName').value);
  const say = (s, n) => $('#coop').hidden && o.toast(s, esc(n), IC.non);

  /* ---------- nhân vật của bạn ---------- */
  function dress(m) {
    if (m.av) {
      scene.remove(m.av.root);
      m.av.root.traverse((q) => q.geometry && !q.geometry.isInstancedBufferGeometry && q.geometry.dispose());
    }
    m.av = chibi(m.l, { res: 30 });
    m.av.root.visible = false;
    scene.add(m.av.root);
    m.tool = -1;
    m.helm = null;
    m.col = FABRIC[m.l.c1] || FABRIC[0];
    m.tag.firstChild.style.background = m.col;
  }
  function add(k, q, old) {
    if (k == net.my) return;
    let m = mates.get(k);
    if (!m) {
      const tag = document.createElement('div');
      tag.className = 'tag';
      tag.hidden = true;
      tag.append(document.createElement('i'), document.createElement('span'));
      tags.append(tag);
      m = { k, n: '', l: null, av: null, buf: null, boats: {}, helm: null, lac: null, lph: 0, vy: 0, yy: null, tag, bub: null, em: null, Y: newYard(), g: -1, snaps: [], off: null, ph: 0, bph: 0, sw: 0, tool: -1, s: null };
      mates.set(k, m);
      if (!old) say('Bạn mới vào phòng', q.n || 'Một bạn mới');
    }
    relook(k, q);
    ui();
  }
  function relook(k, q) {
    const m = mates.get(k);
    if (!m) return;
    m.n = q.n || m.n || 'Bạn ẩn danh';
    m.tag.lastChild.textContent = m.n;
    const l = cleanLook(q.l);
    if (!m.av || JSON.stringify(l) != JSON.stringify(m.l)) {
      m.l = l;
      dress(m);
    }
  }
  function drop(k) {
    const m = mates.get(k);
    if (!m) return;
    mates.delete(k);
    o.mobs(k, null);
    for (const [key, q] of pend) if (q[0] == k) pend.delete(key);
    palGone(who(k));
    o.yard(k, null);
    o.homes();
    scene.remove(m.av.root);
    m.av.root.traverse((q) => q.geometry && !q.geometry.isInstancedBufferGeometry && q.geometry.dispose());
    if (m.buf) scene.remove(m.buf.root);
    if (m.lac) scene.remove(m.lac);
    for (const q in m.boats) scene.remove(m.boats[q]);
    m.tag.remove();
    pop(m);
    const r = rows.get(k);
    if (r) r.li.remove(), rows.delete(k);
  }
  /* ---------- nhà tự ghép ---------- */
  const who = (k) => 'b' + k; // chủ phòng là số 0, nên đổi ra chữ cho khác rỗng
  /** Nhà nào của mình mới hoặc vừa đổi thì gửi cho cả phòng. */
  function sendHomes(G) {
    const live = new Set();
    let n = 0;
    for (const d of G.st.slice(0, MAXH)) {
      if (!ids.has(d)) ids.set(d, nid++);
      const id = ids.get(d);
      live.add(id);
      if (n >= 4) continue;
      const j = JSON.stringify(d);
      if (sent.get(id) == j) continue;
      sent.set(id, j);
      net.home(id, pack(d));
      n++;
    }
    for (const id of sent.keys()) if (!live.has(id)) sent.delete(id), net.home(id, null);
  }
  /** Ô đất, cây, thú nào trong vườn mình vừa đổi thì gửi cho cả phòng. */
  function sendYard() {
    const M = o.rows(),
      out = [];
    for (const k of grown.keys()) if (!M.has(k) && out.length < ROWS) grown.delete(k), out.push([k]); // bỏ đi gửi trước, mới có gửi sau
    for (const [k, q] of M) {
      if (out.length >= ROWS) break;
      const j = JSON.stringify(q);
      if (grown.get(k) == j) continue;
      grown.set(k, j);
      out.push(q);
    }
    if (out.length) net.yard(out);
  }
  /** Dựng nhà của bạn vừa nhận được; báo khi ghé vào. */
  function stepHomes(st, now) {
    let ch = false;
    for (const [key, [k, id, q]] of pend) {
      pend.delete(key);
      setPal(who(k), id, q && unpack(q));
      ch = true;
      if (q) break;
    }
    if (now - palT > 2000) {
      palT = now;
      checkPals();
      ch = true;
    }
    if (ch) o.homes();
    if (!st.playing || st.inside) return;
    const F = (st.me.on && st.me.F) || ghostAt(st.me.x, st.me.z);
    if (!F || !F.own || seen.has(F)) return;
    const m = mates.get(+F.own.slice(1));
    if (!m) return;
    seen.add(F);
    if (F.ghost) say('Trùng chỗ với đồ trong vườn bạn nên chỉ hiện mờ', 'Nhà của ' + m.n);
    else say('Ghé thăm', 'Nhà của ' + m.n);
  }
  function push(k, s) {
    const m = mates.get(k);
    if (!m) return;
    const S = m.snaps,
      now = performance.now(),
      off = now - s.ts;
    if (S.length && s.ts <= S[S.length - 1].ts) return; // tin cũ tới muộn
    // độ lệch đồng hồ + đường truyền: lấy mức thấp, tăng dần nếu mạng chậm đi
    m.off = m.off == null || off < m.off ? off : m.off + (off - m.off) * 0.02;
    S.push(s);
    if (S.length > 40) S.shift();
    if (s.g != m.g) {
      m.g = s.g;
      if (s.g == net.my) say('Ghé thăm vườn của bạn', m.n);
    }
  }
  /** Vị trí của bạn tại thời điểm hiện tại trừ DELAY, nội suy giữa hai mốc. */
  function sample(m, now) {
    const S = m.snaps;
    if (!S.length) return null;
    const rt = now - m.off - DELAY;
    while (S.length > 2 && S[1].ts <= rt) S.shift();
    const a = S[0],
      b = S[1];
    if (!b || rt <= a.ts) return a;
    if (rt >= b.ts || hypot(b.x - a.x, b.z - a.z) > 20) return b; // dịch chuyển xa thì nhảy thẳng tới
    const u = (rt - a.ts) / (b.ts - a.ts),
      n = u < 0.5 ? a : b;
    return { x: lerp(a.x, b.x, u), y: lerp(a.y, b.y, u), z: lerp(a.z, b.z, u), r: a.r + wrapA(b.r - a.r) * u, v: lerp(a.v, b.v, u), f: n.f, k: n.k, q: n.q };
  }
  /** Dáng giống capy của mình trong step() ở main.js: đi, chạy, vung dụng cụ, bơi, bế thú, câu, cưỡi, ngồi, nhảy. */
  function pose(m, s, dt, t) {
    const a = m.av,
      f = s.f,
      w = min(1, s.v / 3.5);
    m.ph += dt * (s.v * 2.5 + 0.001);
    const q = sin(m.ph);
    a.lL.rotation.set(q * 0.9 * w, 0, 0);
    a.lR.rotation.set(-q * 0.9 * w, 0, 0);
    a.aL.rotation.set(-q * 0.75 * w, 0, 0);
    a.aR.rotation.set(q * 0.5 * w - 0.15, 0, 0);
    a.body.position.y = abs(cos(m.ph)) * 0.07 * w + sin(t * 2.2) * 0.008;
    a.body.rotation.set(w * 0.1, 0, q * 0.035 * w);
    a.head.rotation.set(sin(t * 1.4) * 0.025 - w * 0.04, sin(t * 0.6) * 0.1 * (1 - w), 0);
    a.hold.visible = !(f & (F.ride | F.sit | F.swim | F.held | F.dive | F.fly)) && (!(f & (F.thung | F.buom)) || !!(f & F.fish));
    a.hold.rotation.x = 0.5;
    if (s.k != m.tool || s.q != m.q) {
      m.tool = s.k;
      m.q = s.q;
      const it = ITEMS[s.k],
        w = (m.wp = it && it.k == 'vk' ? openArm(s.q) : null),
        k = w ? w.k : it && it.k;
      for (const c of a.hold.children) c.visible = !!k && c.name == k;
      if (w) armTiers(a.hold, { [w.k]: w.t }, w.h ? { [w.k]: w.h } : {});
      else if (it) toolTiers(a.hold, { [it.k]: min(5, s.q) });
    }
    a.body.position.z = 0;
    if (f & F.pet) a.aR.rotation.x = -1.9 + sin(t * 14) * 0.25;
    else if (f & F.act) {
      // giữ E thì cờ bật liên tục: vung lặp lại mỗi 0,46 giây như nhân vật thật
      m.sw += dt;
      const u = (m.sw / 0.46) % 1;
      a.aR.rotation.x = u < 0.45 ? lerp(-0.2, -2.7, u / 0.45) : lerp(-2.7, -0.35, sm(0.45, 0.68, u));
      a.aL.rotation.x = a.aR.rotation.x * 0.6;
      a.body.rotation.x = u < 0.45 ? -0.12 : 0.28 * sin(min(1, (u - 0.45) / 0.55) * PI) + 0.02;
    }
    if (!(f & F.act)) m.sw = 0;
    if (f & F.swim) {
      a.aL.rotation.set(-1.4 + sin(t * 4) * 0.6, 0, 0.3);
      a.aR.rotation.set(-1.4 - sin(t * 4) * 0.6, 0, -0.3);
      a.lL.rotation.x = sin(t * 5) * 0.5;
      a.lR.rotation.x = -sin(t * 5) * 0.5;
      a.body.rotation.x = 0.35;
    }
    if (f & F.held) {
      a.aL.rotation.set(-1.25, 0, 0.25);
      a.aR.rotation.set(-1.25, 0, -0.25);
    }
    if (f & F.fish) a.aR.rotation.x = -0.9;
    // đánh, lộn né, xỉu: cùng dáng với nhân vật của mình (arms.js)
    if (f & F.atk && m.wp) {
      m.at = (m.at || 0) + dt;
      const u = m.at / ARMS[m.wp.k].t;
      armPose(a, m.wp.k, (u | 0) % 2, u % 1);
    } else if (m.at) (m.at = 0), armRest(a);
    if (f & F.roll) rollPose(a, min(1, (m.rl = (m.rl || 0) + dt) / 0.42));
    else m.rl = 0;
    if (f & F.down) downPose(a, min(1, (m.dn = (m.dn || 0) + dt) / 0.6));
    else m.dn = 0;
    if (f & F.ride) {
      // chân dạng sang hai bên ôm lưng trâu
      a.lL.rotation.set(-0.35, 0, -1.2);
      a.lR.rotation.set(-0.35, 0, 1.2);
      a.aL.rotation.set(-0.7, 0, 0);
      a.aR.rotation.set(-0.7, 0, 0);
    }
    if (f & F.sit) {
      a.lL.rotation.x = a.lR.rotation.x = -1.35;
      a.aL.rotation.x = a.aR.rotation.x = -1.15 + sin(t * 1.7) * 0.05;
    }
    if (f & F.air) {
      const up = f & F.rise ? 1 : 0.6;
      a.aL.rotation.set(-2.3 * up, 0, 0.35);
      a.aR.rotation.set(-2.3 * up, 0, -0.35);
      a.lL.rotation.set(-0.7, 0, 0);
      a.lR.rotation.set(0.35, 0, 0);
      a.body.rotation.x = -0.08;
    }
    if (m.em && !emote(a, m.em, dt, s.v, !!(f & (F.act | F.pet | F.swim | F.fish | F.held | F.air)), !!(f & (F.ride | F.sit)))) m.em = null;
    a.root.position.set(s.x, s.y, s.z);
    a.root.rotation.set(0, s.r, 0, 'YXZ');
    // lên cao, xuống thấp nhanh chậm ra sao thì tự tính, khỏi phải gửi
    m.vy = lerp(m.vy, clamp((s.y - (m.yy ?? s.y)) / max(dt, 0.004), -12, 12), min(1, dt * 5));
    m.yy = s.y;
    if (f & F.dive) divePose(a, t, hypot(s.v, m.vy) * 0.8, clamp(m.vy * 0.22, -0.8, 0.6));
    if (f & F.dive && f & F.mu && !m.helm) a.head.add((m.helm = helmet()));
    if (m.helm) m.helm.visible = !!(f & F.dive);
    onBoat(m, s, t, dt);
    onBird(m, s, t, dt);
    // cưỡi trâu: con trâu riêng của bạn, dựng khi cần
    if (f & F.ride) {
      if (!m.buf) scene.add((m.buf = buffalo()).root);
      m.bph += dt * s.v * 2.6;
      const b = m.buf;
      b.root.visible = true;
      b.root.position.set(s.x, s.y - RIDEY - 0.02 + abs(sin(m.bph)) * 0.03, s.z);
      b.root.rotation.y = s.r;
      b.legs.forEach((l, i) => (l.rotation.x = sin(m.bph + (i == 0 || i == 3 ? 0 : PI)) * 0.5 * min(1, s.v)));
    } else if (m.buf) m.buf.root.visible = false;
  }
  /** Thuyền của bạn: chỉ hiện khi bạn đang ngồi trên đó. Sóng tính tại máy mình nên thuyền và người luôn khớp mặt nước. */
  function onBoat(m, s, t, dt) {
    const k = s.f & F.thung ? 'thung' : s.f & F.buom ? 'buom' : '';
    for (const q in m.boats) m.boats[q].visible = q == k;
    if (!k) return;
    const g = (m.boats[k] ||= boatMesh(k)),
      D = BOATS[k],
      a = m.av;
    if (!g.parent) scene.add(g);
    g.visible = true;
    const y = floatBoat(g, { k, x: s.x - sin(s.r) * D.sz, z: s.z - cos(s.r) * D.sz, a: s.r, v: s.v }, t, dt),
      ar = a.aR.rotation.x;
    boatPose(a, k, t, s.v, g.userData.oar);
    if (s.f & (F.fish | F.act | F.pet)) a.aR.rotation.set(ar, 0, 0);
    a.root.position.y = y + D.sy - (k == 'thung' ? 0.1 : 0.44) - D.sz * sin(g.rotation.x);
    a.root.rotation.x = g.rotation.x;
    a.root.rotation.z = g.rotation.z;
  }
  /** Chim Lạc của bạn: vỗ mạnh khi bay lên hoặc đứng tại chỗ, còn lại lúc vỗ lúc lượn. */
  function onBird(m, s, t, dt) {
    const on = !!(s.f & F.fly);
    if (m.lac) m.lac.visible = on;
    if (!on) return;
    if (!m.lac) scene.add((m.lac = lacBird()));
    const up = m.vy > 1 || s.v < 4,
      amp = (m.amp = lerp(m.amp ?? 1, up ? 1 : sin(t * 0.5 + m.k) > 0.1 ? 0.6 : 0.12, min(1, dt * 3))),
      tilt = -clamp(m.vy * 0.04, -0.4, 0.3);
    m.lph += dt * (up ? 5.4 : 4);
    m.lac.visible = true;
    m.lac.userData.F.set(amp, m.lph, 0);
    m.lac.position.set(s.x, s.y - 0.5 + sin(m.lph + 2) * 0.12 * amp, s.z);
    m.lac.rotation.set(tilt, s.r, 0, 'YXZ');
    flyPose(m.av, t);
    m.av.root.rotation.x = tilt;
  }
  /** Giấu nhân vật và mọi thứ bạn đang cưỡi, đang lái. */
  function veil(m) {
    if (m.av) m.av.root.visible = false;
    if (m.buf) m.buf.root.visible = false;
    if (m.lac) m.lac.visible = false;
    for (const q in m.boats) m.boats[q].visible = false;
    m.yy = null;
  }
  const tv = V();
  function tagAt(m, s) {
    tv.set(s.x, s.y + TAGY, s.z);
    const d = tv.distanceTo(cam.position);
    tv.project(cam);
    const off = tv.z > 1 || d > TAGFAR || abs(tv.x) > 1.1 || abs(tv.y) > 1.1;
    m.tag.hidden = off;
    if (off) return;
    const at = `translate(${((tv.x * 0.5 + 0.5) * innerWidth) | 0}px,${((-tv.y * 0.5 + 0.5) * innerHeight) | 0}px) translate(-50%,-100%)`;
    m.tag.style.transform = at;
    m.tag.style.opacity = (1 - sm(TAGFAR - 25, TAGFAR, d)).toFixed(2);
    if (m.bub) m.bub.el.style.transform = at + ' translateY(-30px)';
  }

  /* ---------- biểu cảm, câu nhắn: bong bóng trên đầu, dòng chữ ở góc trái, bảng chọn #emo (phím T) ---------- */
  function pop(q) {
    if (q.bub) q.bub.el.remove();
    q.bub = null;
  }
  /** Bong bóng trên đầu q (self hoặc một người bạn): biểu cảm số k hoặc câu nhắn m. */
  function bubble(q, k, m) {
    pop(q);
    const el = document.createElement('div');
    el.className = 'bub' + (k < 0 ? '' : ' ic');
    el.hidden = true; // step() đặt đúng chỗ rồi mới hiện
    if (k < 0) el.textContent = m;
    else el.innerHTML = EMOTES[k].ic;
    tags.append(el);
    q.bub = { el, end: performance.now() + (k < 0 ? SAYT : EMOTES[k].d * 1000) };
  }
  function stepBubs(st, now) {
    for (const q of [self, ...mates.values()]) if (q.bub && now > q.bub.end) pop(q);
    for (const m of mates.values()) if (m.bub) m.bub.el.hidden = m.tag.hidden;
    if (!self.bub) return;
    const p = st.hero.root.position;
    cam.updateMatrixWorld();
    tv.set(p.x, p.y + TAGY, p.z).project(cam);
    self.bub.el.hidden = !st.playing || !st.hero.root.visible || tv.z > 1;
    self.bub.el.style.transform = `translate(${((tv.x * 0.5 + 0.5) * innerWidth) | 0}px,${((-tv.y * 0.5 + 0.5) * innerHeight) | 0}px) translate(-50%,-100%)`;
  }
  /** Thêm một dòng vào khung chữ ở góc trái (bạn ở xa vẫn đọc được). */
  function log(n, col, m) {
    const d = document.createElement('div'),
      b = document.createElement('b');
    b.textContent = n;
    b.style.color = col;
    d.append(b, ' ' + m);
    $('#chat').append(d);
    while ($('#chat').children.length > 5) $('#chat').firstChild.remove();
    setTimeout(() => d.remove(), LOGT);
  }
  // màu áo tối (chàm, than) chìm vào nền khung chữ: pha sáng lên
  const ink = (c) => `color-mix(in srgb, ${c} 55%, #fff3d9)`;
  /** Bạn số i vừa gửi biểu cảm hoặc câu nhắn. */
  function heard(i, { k, m }) {
    const q = mates.get(i);
    if (!q || (k >= 0 ? !EMOTES[k] : !m) || !calm(q)) return;
    bubble(q, k, m);
    if (k < 0) {
      log(q.n, ink(q.col), m);
      SFX.msg();
      return;
    }
    q.em = { k, t: 0 };
    const { me } = o.st();
    if (q.s && hypot(q.s.x - me.x, q.s.z - me.z) < HEAR) SFX.emo(k);
  }
  /** Mình làm biểu cảm số k. Chơi một mình cũng được. */
  function emo(k) {
    const st = o.st();
    shut();
    if (!EMOTES[k] || !st.playing || !calm(self)) return;
    st.me.em = { k, t: 0 };
    bubble(self, k);
    SFX.emo(k);
    net.send({ t: 'e', k });
  }
  /** Mình nhắn một câu cho cả phòng. */
  function chat(m) {
    m = cleanM(m);
    shut();
    if (!m || !net.on || !calm(self)) return;
    bubble(self, -1, m);
    log('Bạn', ink(FABRIC[o.st().G.look.c1] || FABRIC[0]), m);
    net.send({ t: 'e', k: -1, m });
  }
  const shut = () => {
    $('#emoT').blur();
    $('#emo').hidden = true;
  };
  /** Mở bảng biểu cảm; type: đặt sẵn con trỏ vào ô nhắn. */
  function panel(type) {
    $('#emo').hidden = false;
    $('#emoIn').hidden = !net.on;
    $('#emoTip').hidden = net.on;
    $('#emoT').value = '';
    if (type && net.on) $('#emoT').focus();
  }
  $('#emoL').innerHTML = EMOTES.map((e, i) => `<button data-e="${i}" title="${e.n}">${e.ic}<s>${i + 1}</s><em>${e.n}</em></button>`).join('');
  $('#emoP').innerHTML = PHRASES.map((s) => `<button type="button">${s}</button>`).join('');
  $('#emoT').maxLength = MAXM;
  $('#emoL').onclick = (e) => {
    const b = e.target.closest('[data-e]');
    if (b) emo(+b.dataset.e);
  };
  $('#emoP').onclick = (e) => e.target.tagName == 'BUTTON' && chat(e.target.textContent);
  $('#emoIn').onsubmit = (e) => {
    e.preventDefault();
    chat($('#emoT').value);
  };
  $('#bEmo').onclick = $('#bChat').onclick = () => ($('#emo').hidden ? panel() : shut());

  /* ---------- vị trí của mình ---------- */
  function mine(st, now) {
    const { me, hero } = st,
      p = hero.root.position;
    let f = 0;
    if (me.ride) f |= F.ride;
    if (me.sit) f |= F.sit;
    if (me.swim) f |= F.swim;
    if (me.jy > 0) f |= F.air | (me.jv > 0 ? F.rise : 0);
    if (me.act) f |= me.act.pet ? F.pet : F.act;
    if (me.fish) f |= F.fish;
    if (st.held) f |= F.held;
    if (st.inside) f |= F.in;
    if (me.boat) f |= F[me.boat.k] || 0;
    if (me.dive) f |= F.dive | (st.G.gear.mulan ? F.mu : 0);
    if (me.fly) f |= F.fly;
    if (me.atk) f |= F.atk;
    if (me.roll) f |= F.roll;
    if (me.down) f |= F.down;
    return { t: 's', ts: Math.round(now), x: r2(p.x), y: r2(p.y), z: r2(p.z), r: r2(hero.root.rotation.y), v: r2(hypot(me.vx, me.vz)), f, k: st.sel, q: !ITEMS[st.sel] ? 0 : ITEMS[st.sel].k == 'vk' ? packArm(st.G) : st.G.tool[ITEMS[st.sel].k] || 0, g: st.yard ?? -1 };
  }
  function step(dt, t) {
    const st = o.st(),
      now = performance.now();
    if (net.on && st.playing) {
      if (now - sentT >= SEND) {
        sentT = now;
        net.send(mine(st, now));
      }
      if (now - lookT > 1000) {
        lookT = now;
        const j = JSON.stringify([myName(), st.G.look]);
        if (j != lookJ) {
          lookJ = j;
          net.send({ t: 'l', n: myName(), l: st.G.look });
        }
      }
      if (now - homeT > HOMES) {
        homeT = now;
        sendHomes(st.G);
      }
      if (now - yardT > YARD) {
        yardT = now;
        sendYard();
      }
    }
    if (mates.size) stepHomes(st, now);
    // mình trong nhà thì không thấy ngoài trời; bạn trong nhà thì ẩn (căn phòng chỉ có ở máy bạn)
    const hide = !st.playing || !!st.inside;
    let mat = false;
    for (const m of mates.values()) {
      const s = sample(m, now);
      m.s = s;
      const show = !hide && !!s && !(s.f & F.in) && hypot(s.x - st.me.x, s.z - st.me.z) < FAR && s.y < DEEP == st.me.y < DEEP; // người trong hang và người ở ngoài không thấy nhau
      m.av.root.visible = show;
      if (!show) {
        veil(m);
        m.tag.hidden = true;
        continue;
      }
      if (!mat) cam.updateMatrixWorld(), (mat = true);
      pose(m, s, dt, t);
      // trần nhà đang cắt để nhìn vào phòng mình: bạn ở tầng trên cũng ẩn theo, không thì trông như lơ lửng (bảng tên vẫn còn)
      if (st.cut && s.y > st.cut.y - 0.4) {
        const f = floorAt(s.x, s.z, s.y + 0.3);
        if (f && f.F == st.cut.F) m.av.root.visible = false;
      }
      tagAt(m, s);
    }
    stepBubs(st, now);
    if (!$('#coop').hidden && now - listT > 500) list();
  }

  /* ---------- bảng Chơi cùng ---------- */
  const where = (x, z) => {
    const v = villageNear(x, z, -3);
    return v ? v.n : (BIOMES[biomeAt(x, z)] || {}).n || '';
  };
  function doing(s, d) {
    if (!s) return 'đang vào…';
    if (s.f & F.in) return 'đang ở trong nhà';
    if (s.y < DEEP) {
      const M = [{ ...MOUTH, n: 'Hang Pha Lê' }, ...MINES].sort((a, b) => hypot(a.x - s.x, a.z - s.z) - hypot(b.x - s.x, b.z - s.z))[0];
      return 'đang ở trong ' + M.n;
    }
    const a = s.f & F.atk ? 'đang đánh quái' : s.f & F.fly ? 'đang cưỡi Chim Lạc' : s.f & F.dive ? 'đang lặn' : s.f & F.fish ? 'đang câu cá' : s.f & F.buom ? 'đang lái thuyền buồm' : s.f & F.thung ? 'đang chèo thuyền thúng' : s.f & F.ride ? 'đang cưỡi trâu' : s.f & F.swim ? 'đang bơi' : s.f & F.sit ? 'đang ngồi nghỉ' : '',
      m = s.g >= 0 && mates.get(s.g),
      w = s.g == net.my ? 'vườn của bạn' : m ? 'vườn của ' + m.n : where(s.x, s.z);
    return [a, w && 'ở ' + w, d != null && 'cách ' + Math.round(d) + ' m'].filter(Boolean).join(', ');
  }
  function row(k) {
    let r = rows.get(k);
    if (r) return r;
    const li = document.createElement('li'),
      i = document.createElement('i'),
      tx = document.createElement('span'),
      b = document.createElement('b'),
      s = document.createElement('small');
    tx.append(b, s);
    li.append(i, tx);
    r = { li, i, b, s, go: null };
    if (k != 'me') {
      r.go = document.createElement('button');
      r.go.textContent = 'Đến chỗ bạn';
      r.go.dataset.go = k;
      r.yd = document.createElement('button');
      r.yd.dataset.yard = k;
      const bs = document.createElement('div');
      bs.append(r.yd, r.go);
      li.append(bs);
    }
    rows.set(k, r);
    $('#coopL').append(li);
    return r;
  }
  function list() {
    listT = performance.now();
    const st = o.st(),
      r = row('me');
    r.i.style.background = FABRIC[st.G.look.c1] || FABRIC[0];
    r.b.textContent = (myName() || 'Bạn') + (net.host ? ' (bạn, chủ phòng)' : ' (bạn)');
    r.s.textContent = st.inside ? 'đang ở trong nhà' : doing(mine(st, 0));
    for (const m of mates.values()) {
      const q = row(m.k),
        s = m.snaps[m.snaps.length - 1];
      q.i.style.background = m.col;
      q.b.textContent = m.n + (m.k == 0 ? ' (chủ phòng)' : '');
      q.s.textContent = doing(s, s && hypot(s.x - st.me.x, s.z - st.me.z));
      q.go.disabled = !s || !!(s.f & F.in) || !!st.inside;
      q.yd.textContent = st.yard == m.k ? 'Về vườn mình' : 'Ghé vườn';
      q.yd.disabled = !!st.inside || !Object.keys(m.Y.t).length;
    }
  }
  const link = () => {
    const lp = localPeer(); // chỉ khi thử trên máy (scripts/coop.py)
    return location.href.split(/[?#]/)[0] + '?phong=' + net.code + (lp ? '&peer=' + lp.host + ':' + lp.port : '');
  };
  function ui() {
    const on = net.on;
    $('#coopOff').hidden = on;
    $('#coopOn').hidden = $('#coopLeave').hidden = !on;
    $('#coopNew').disabled = $('#coopJoin').disabled = net.busy;
    $('#coopC').textContent = net.code;
    $('#coopLink').value = on ? link() : '';
    $('#coopMsg').textContent = msg;
    $('#coopMsg').classList.toggle('bad', bad);
    document.body.classList.toggle('room', on);
    if (!on && !$('#emoIn').hidden) shut();
    $('#bCoop').textContent = on ? `Chơi cùng (${mates.size + 1})` : 'Chơi cùng';
    if (on) list();
  }
  function status(s, b = false) {
    msg = s;
    bad = b;
    ui();
  }
  const net = makeNet({
    status: (s, b) => {
      status(s, b);
      if (b) say('Chơi cùng', s);
    },
    open: (code, my, host) => {
      lookJ = '';
      sent.clear();
      grown.clear();
      status(host ? 'Đã tạo phòng. Gửi mã hoặc link mời cho bạn bè (tối đa ' + MAXP + ' người).' : 'Đã vào phòng ' + code + '.');
      if (!document.body.classList.contains('tc')) log('Mẹo:', '#ffc94a', 'bấm T để làm biểu cảm, Enter để nhắn cho cả phòng');
    },
    hi: add,
    state: push,
    look: (k, q) => (relook(k, q), ui()),
    emo: heard,
    yard: (k, r) => mates.has(k) && o.yard(k, applyYard(mates.get(k).Y, r)),
    mobs: (k, r) => mates.has(k) && o.mobs(k, r),
    hit: (k, q) => mates.has(k) && o.hit(q),
    aid: (k, at) => mates.has(k) && o.aid(mates.get(k).n, at),
    home: (k, id, q) => mates.has(k) && pend.set(k + '/' + id, [k, id, q]),
    bye: (k) => {
      const m = mates.get(k);
      if (m) say('Đã rời phòng', m.n);
      drop(k);
      ui();
    },
    close: () => {
      for (const k of [...mates.keys()]) drop(k);
      for (const r of rows.values()) r.li.remove();
      rows.clear();
      ui();
    },
  });
  function named() {
    let n = myName();
    if (!n) {
      const st = o.st();
      n = (SPECIES[st.G.look.sp]?.human ? 'Bạn' : (SPECIES[st.G.look.sp] || SPECIES.capy).n) + ' ' + (10 + Math.floor(Math.random() * 90));
      $('#coopName').value = n;
    }
    try {
      localStorage.setItem(NAMEKEY, n);
    } catch {}
    return n;
  }
  const create = (n) => (n != null && ($('#coopName').value = n), net.create(named(), o.st().G.look));
  function join(c, n) {
    if (n != null) $('#coopName').value = n;
    c = cleanCode(c ?? $('#coopCode').value);
    if (c.length != 5) return status('Mã phòng có 5 chữ, ví dụ K7QXM.', true);
    $('#coopCode').value = c;
    net.join(c, named(), o.st().G.look);
  }
  function open() {
    $('#coop').hidden = false;
    ui();
  }
  /** Mở bằng link mời ?phong=MÃ: đã có tên thì vào thẳng, chưa có thì mở bảng để nhập tên. */
  function auto() {
    const c = cleanCode(new URLSearchParams(location.search).get('phong'));
    if (c.length != 5 || net.on || net.busy) return;
    $('#coopCode').value = c;
    open();
    if (myName()) join(c);
    else {
      status('Nhập tên của bạn rồi bấm Vào phòng.');
      $('#coopName').focus();
    }
  }
  function go(k) {
    const m = mates.get(k),
      s = m && m.snaps[m.snaps.length - 1];
    if (!s || s.f & F.in) return;
    if (o.warp(s.x, s.z, s.y)) {
      $('#coop').hidden = true;
      o.toast('Đã tới chỗ', esc(m.n), IC.non);
    } else status('Đang bận (ngồi, câu cá, bế thú, trong nhà…), làm xong rồi đến nhé.', true);
  }
  try {
    $('#coopName').value = localStorage.getItem(NAMEKEY) || '';
  } catch {}
  $('#bCoop').onclick = open;
  $('#coopNew').onclick = () => create();
  $('#coopJoin').onclick = () => join();
  $('#coopCode').onkeydown = (e) => e.key == 'Enter' && join();
  $('#coopName').onchange = () => named();
  $('#coopLeave').onclick = () => (net.leave(), status('Đã rời phòng.'));
  $('#coopL').onclick = (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    if (b.dataset.go) return go(+b.dataset.go);
    const k = +b.dataset.yard;
    if (o.visit(o.st().yard == k ? null : k)) $('#coop').hidden = true;
    else status('Đang bận (ngồi, câu cá, bế thú, trong nhà…), làm xong rồi ghé nhé.', true);
  };
  $('#coopCopy').onclick = () => {
    const t = link(),
      done = () => status('Đã chép link mời. Dán cho bạn bè để vào thẳng phòng.');
    const old = () => {
      $('#coopLink').select();
      try {
        document.execCommand('copy');
        done();
      } catch {
        status('Chưa chép được, hãy chép link ở ô bên dưới.', true);
      }
    };
    navigator.clipboard && navigator.clipboard.writeText ? navigator.clipboard.writeText(t).then(done, old) : old();
  };
  ui();
  return {
    step,
    open,
    auto,
    create,
    join,
    leave: () => net.leave(),
    emo,
    chat,
    panel,
    shut,
    net,
    mates,
    esc,
    F,
    /** Bạn bè cho quái nhắm: ok là đang đi bộ, đánh được; vẫn kể cả người đang bay, đang ở nhà để biết họ ở ngoài trời hay trong hang. */
    foes: () => [...mates.values()].filter((m) => m.s).map((m) => ({ k: m.k, x: m.s.x, y: m.s.y, z: m.s.z, ok: !(m.s.f & (F.in | F.thung | F.buom | F.dive | F.fly | F.down | F.swim)) && !(m.g >= 0) })),
    /** Chỗ đứng của bạn bè ngoài trời, để cửa nhà tự mở cho họ. */
    feet: () => [...mates.values()].filter((m) => m.s && !(m.s.f & F.in)).map((m) => m.s),
    /** Nhà của bạn bè trên bản đồ: [x, z, màu áo]. */
    homes: () => [...frames, ...ghosts].filter((h) => h.own).map((h) => [h.d.x, h.d.z, (mates.get(+h.own.slice(1)) || {}).col || '#d08a4a']),
    /** Chấm trên bản đồ: [x, z, màu áo] của bạn bè đang ở ngoài trời. */
    pins: () =>
      [...mates.values()]
        .map((m) => [m.snaps[m.snaps.length - 1], m.col])
        .filter(([s]) => s && !(s.f & F.in))
        .map(([s, c]) => [s.x, s.z, c]),
  };
}
