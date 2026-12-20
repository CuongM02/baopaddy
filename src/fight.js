// Chiến đấu, phần người chơi: máu, ra đòn, mũi tên, né, ăn hồi máu, xỉu; thanh máu #hp và thanh máu trùm #boss.
// Quái nằm ở mobs.js, số liệu ở wardata.js, hình vũ khí và dáng đánh ở arms.js. Mọi thời gian tính bằng dt của game.
import { PI, sin, cos, min, max, abs, hypot, atan2, lerp, clamp, $ } from './kit.js';
import { IC, TIERS, MATS, DISHES } from './data.js';
import { ARMS, ARMK, ARMT, ARMNEED, HON, HONNEED, GIAP, GIAPK, giapNeed, giapDef, softOf, healOf, armIc, giapIc, armN, giapN, scrap } from './wardata.js';
import { armPose, armRest, rollPose, downPose, HITU, trail, ring, warG } from './arms.js';
import { shotMesh } from './foes.js';
import { feedOf, drinkOf } from './needs.js';

const rand = (a, b) => a + Math.random() * (b - a);
/** Chênh lệch hai góc, trong khoảng -π..π. */
export const dAng = (a, b) => {
  const d = (((a - b) % (2 * PI)) + 3 * PI) % (2 * PI);
  return d - PI;
};

/**
 * o: { G, me, hero, scene, SFX, burst, float, toast, ui, bump, mobs(), gy(x, z), wall(x, y, z), yaw(), fp(), input(), go(), busy(), off(),
 *      home(), fire(), goods(k), pickArm(), armed(), look(), needs (needs.js) }
 */
export function makeFight(o) {
  const { me, SFX, burst, float, toast, needs } = o,
    arrows = [],
    SUC = { kiem: 1.8, giao: 2.4, chuy: 4, cung: 2.6 }; // mỗi nhát tốn bao nhiêu sức bền
  let n = 0, // nhát thứ mấy trong chuỗi
    nt = 0, // còn nối chuỗi được bao lâu
    calm = 99, // bao lâu rồi không đánh nhau
    doc = null, // đang trúng độc: { t, d, k }
    rollCD = 0,
    eatCD = 0,
    healing = 0, // máu đang hồi dần
    acc = 0, // phần lẻ của máu tự hồi
    held = false, // đang giữ nút đánh
    shown = '',
    bossK = '',
    red = 0,
    shake = 0;
  Object.assign(me, { atk: null, roll: null, down: null, inv: 0, kx: 0, kz: 0 });

  const maxHp = () => 100 + 10 * Object.keys(o.G().boss).length;
  const owned = () => ARMK.filter((k) => o.G().arm[k] >= 0);
  const free = () => !me.atk && !me.roll && !me.down && !me.act && !me.ride && !me.sit && !me.swim && !me.fish && !o.busy();

  /* ---------- ra đòn ---------- */
  /** Con quái nên nhắm vào, tính từ chỗ đứng và hướng nhìn. */
  function aim(A, bow) {
    let best = null,
      bs = 1e9;
    for (const m of o.mobs().list()) {
      const d = hypot(m.x - me.x, m.z - me.z) - m.r,
        b = atan2(m.x - me.x, m.z - me.z),
        // cung ngắm theo cả hướng người lẫn hướng máy quay
        a = min(abs(dAng(b, me.ry)), bow && !o.fp() ? abs(dAng(b, o.yaw() + PI)) : 9);
      if (d > A.reach + (bow ? 0 : 1.1) || a > (bow && o.fp() ? 0.14 : d < (bow ? 4 : 1.8) ? PI : bow ? 0.8 : 1.7)) continue; // con sát bên thì tự quay lại đánh
      const s = bow ? d * 0.12 + a * 9 : d + a * 0.9;
      if (s < bs) (bs = s), (best = m);
    }
    return best;
  }
  function attack() {
    if (!o.armed()) return false;
    if (me.atk) {
      if (me.atk.q > 0.55) me.atk.next = 1; // bấm sớm một chút: nhớ lại, xong nhát này là đánh tiếp
      return true;
    }
    if (!free()) return false;
    const G = o.G();
    if (!(G.arm[G.wk] >= 0)) G.wk = owned()[0] || 'kiem';
    const k = G.wk,
      A = ARMS[k],
      f = aim(A, k == 'cung');
    if (f && !o.fp()) me.ry = atan2(f.x - me.x, f.z - me.z);
    n = nt > 0 && k != 'cung' ? (n + 1) % (k == 'kiem' ? 3 : 2) : 0;
    const duoi = needs.blow(SUC[k]);
    me.atk = { k, n, q: 0, t: A.t * (1 - G.arm[k] * 0.025) * (n == 2 && k == 'kiem' ? 1.25 : 1) * (duoi ? 1.3 : 1), // đuối sức thì đánh chậm lại
      f, hit: 0, tr: 0, stop: 0 };
    if (k != 'cung') {
      const far = f ? clamp(hypot(f.x - me.x, f.z - me.z) - f.r - 0.9, 0, 1.6) : 0.35;
      me.kx += sin(me.ry) * far * 5;
      me.kz += cos(me.ry) * far * 5;
    } else SFX.keo();
    return true;
  }
  const col = (k) => {
    const G = o.G(),
      h = HON[G.kham[k]];
    return h ? h.c[0] : G.arm[k] ? TIERS[G.arm[k]].c[1] : '#fff0d0';
  };
  function dmgOf(k, mul = 1) {
    const G = o.G(),
      crit = Math.random() < 0.1;
    return { d: ARMS[k].dmg * ARMT[G.arm[k]] * mul * rand(0.92, 1.08) * (crit ? 1.6 : 1), crit, k, el: G.kham[k] || '' };
  }
  function land(a) {
    const A = ARMS[a.k],
      third = a.k == 'kiem' && a.n == 2,
      reach = A.reach + (third ? 0.3 : 0);
    if (a.k == 'cung') return shoot(a);
    let hits = 0;
    for (const m of [...o.mobs().list()]) {
      const dx = m.x - me.x,
        dz = m.z - me.z,
        d = hypot(dx, dz);
      if (d - m.r > reach || abs(m.y - me.y) > 2.4) continue;
      if (a.k != 'chuy' && d > m.r + 0.5 && abs(dAng(atan2(dx, dz), me.ry)) > A.arc * (third ? 0.6 : 1) + Math.asin(min(1, m.r / max(d, 0.1)))) continue;
      const h = dmgOf(a.k, third ? 1.5 : 1),
        kb = A.kb * (third ? 1.6 : 1);
      o.mobs().hurt(m, h, (dx / (d || 1)) * kb, (dz / (d || 1)) * kb);
      hits++;
    }
    if (a.k == 'chuy') {
      const x = me.x + sin(me.ry) * 1.2,
        z = me.z + cos(me.ry) * 1.2;
      ring(x, z, 2.5, 0.38, col('chuy'), o.gy, 1);
      burst(x, o.gy(x, z) + 0.1, z, ['#d9c7a4', '#a98d68', '#ffffff'], 16, 2.4, 2.6);
      SFX.thud();
      shake = max(shake, 0.22);
    }
    if (hits) {
      a.stop = a.k == 'chuy' ? 0.09 : 0.045; // khựng lại một chút cho thấy nhát đánh có lực
      shake = max(shake, third ? 0.16 : 0.08);
      calm = 0;
    }
  }
  function shoot(a) {
    const m = shotMesh('ten'),
      x = me.x + sin(me.ry) * 0.5,
      z = me.z + cos(me.ry) * 0.5,
      y = me.y + 0.95,
      f = a.f && a.f.hp > 0 ? a.f : null,
      v = 27;
    let vx = sin(me.ry),
      vz = cos(me.ry),
      vy = o.fp() ? -Math.tan(o.pitch()) : 0.05;
    if (f) {
      const D = hypot(f.x - x, f.z - z) || 1,
        T = D / v;
      vx = (f.x + (f.vx || 0) * T * 0.8 - x) / D;
      vz = (f.z + (f.vz || 0) * T * 0.8 - z) / D;
      vy = (f.y + f.h * 0.5 - y + 0.5 * 5 * T * T) / D;
    }
    warG.add(m);
    arrows.push({ m, x, y, z, vx: vx * v, vy: vy * v, vz: vz * v, t: 0, h: dmgOf('cung') });
    SFX.ban();
  }
  function stepArrows(dt) {
    for (let i = arrows.length - 1; i >= 0; i--) {
      const a = arrows[i];
      a.t += dt;
      if (a.stuck) {
        if (a.t > 1.6) a.m.parent.remove(a.m), arrows.splice(i, 1);
        continue;
      }
      a.vy -= 5 * dt;
      for (let s = 0; s < 2 && !a.stuck; s++) {
        a.x += (a.vx * dt) / 2;
        a.y += (a.vy * dt) / 2;
        a.z += (a.vz * dt) / 2;
        const m = o.mobs().list().find((q) => hypot(q.x - a.x, q.z - a.z) < q.r + 0.22 && a.y > q.y - 0.2 && a.y < q.y + q.h + 0.25);
        if (m) {
          const l = hypot(a.vx, a.vz) || 1;
          o.mobs().hurt(m, a.h, (a.vx / l) * ARMS.cung.kb, (a.vz / l) * ARMS.cung.kb);
          calm = 0;
          a.t = 9;
          a.stuck = 1;
        } else if (a.t > 1.6) (a.t = 9), (a.stuck = 1);
        else if (a.y < o.gy(a.x, a.z) || o.wall(a.x, a.y, a.z)) (a.t = 0), (a.stuck = 1), SFX.cam();
      }
      a.m.position.set(a.x, a.y, a.z);
      a.m.rotation.set(-atan2(a.vy, hypot(a.vx, a.vz)), atan2(a.vx, a.vz), 0, 'YXZ');
    }
  }

  /* ---------- né, ăn, đổi vũ khí ---------- */
  function roll() {
    if (me.roll || me.down || rollCD > 0 || me.ride || me.sit || me.swim || me.fish || me.jy > 0.2 || o.busy()) return false;
    if (!needs.use(8)) return false;
    const [x, z] = o.input(),
      l = hypot(x, z);
    me.atk = null;
    armRest(o.hero());
    const dx = l > 0.15 ? x / l : sin(me.ry),
      dz = l > 0.15 ? z / l : cos(me.ry);
    me.roll = { t: 0, dx, dz };
    if (!o.fp()) me.ry = atan2(dx, dz);
    rollCD = 0.78;
    SFX.ne();
    return true;
  }
  /** Món nên ăn: vừa đủ phần còn thiếu, đỡ phí nhất. Thiếu máu thì tính theo máu, không thì tính theo bụng đói. */
  function bite() {
    const G = o.G(),
      hp = maxHp() - G.hp,
      byHp = hp > maxHp() * 0.12 || needs.lack('an') < 6,
      need = byHp ? hp : needs.lack('an'),
      val = byHp ? healOf : feedOf;
    return Object.keys(G.prod)
      .filter((k) => G.prod[k] > 0 && val(k) > 0)
      .map((k) => [k, (val(k) >= need ? val(k) - need : (need - val(k)) * 1.3) + (DISHES[k] && k != 'thuoc' ? DISHES[k].sell * 0.15 : 0)])
      .sort((a, b) => a[1] - b[1])[0]?.[0];
  }
  /** Ăn món k; không nói món nào thì tự chọn. */
  function eat(k) {
    const G = o.G();
    if (eatCD > 0 || me.down || me.roll) return false;
    const hp = maxHp() - G.hp,
      an = needs.lack('an'),
      uong = needs.lack('uong');
    if (typeof k != 'string') k = null;
    if (hp < 1 && an < 4 && !(k && drinkOf(k) && uong > 4)) return float(me.x, me.y + 1.7, me.z, needs.on() ? 'Đang no và khỏe' : 'Đang đầy máu'), false;
    k = k && G.prod[k] > 0 && healOf(k) > 0 ? k : bite();
    if (!k) {
      SFX.no();
      toast('Không có gì để ăn', 'Nấu món ở bếp lửa, hoặc hái quả dâu, quả rừng', IC.thuoc);
      return false;
    }
    G.prod[k]--;
    if (hp >= 1) heal(healOf(k), 1);
    if (needs.on()) needs.feed(feedOf(k)), needs.fill(drinkOf(k));
    eatCD = 1;
    SFX.an();
    burst(me.x, me.y + 1, me.z, ['#ff8a8a', '#ffd0d0', '#ffffff'], 12, 1.8, 0.8);
    const L = [
      hp >= 1 && `<b class="hl">+${healOf(k)} máu</b>`,
      needs.on() && an >= 1 && feedOf(k) && `<b class="no">+${feedOf(k)} no</b>`,
      needs.on() && uong >= 1 && drinkOf(k) && `<b class="nu">+${drinkOf(k)} nước</b>`,
    ].filter(Boolean);
    float(me.x, me.y + 1.9, me.z, `${L.join(' ')} ${o.goods(k).n.toLowerCase()} <small>(còn ${G.prod[k]})</small>`);
    if (k == 'thuoc') doc = null;
    o.ui();
    return true;
  }
  /** Hồi máu; slow: hồi dần trong nửa giây. */
  function heal(v, slow) {
    if (slow) healing += v;
    else o.G().hp = min(maxHp(), o.G().hp + v);
  }
  function swap() {
    const G = o.G(),
      L = owned();
    if (me.atk) return true;
    G.wk = L[(L.indexOf(G.wk) + 1) % L.length] || 'kiem';
    SFX.pop();
    o.look();
    if (L.length < 2) toast('Mới có một món vũ khí', 'Làm thêm giáo, búa, cung ở bàn chế tạo (phím C)', armIc(G.wk, G.arm[G.wk]));
    else float(me.x, me.y + 1.8, me.z, armN(G.wk, G.arm[G.wk]));
    return true;
  }

  /* ---------- trúng đòn ---------- */
  /** Quái đánh trúng. Trả về true nếu mất máu. */
  function hurt(d, x, z, h = {}) {
    const G = o.G();
    if (!o.go() || me.down || G.quai == 2) return false;
    if (me.roll) {
      if (!me.roll.ok) (me.roll.ok = 1), float(me.x, me.y + 1.8, me.z, '<b class="ne">Né!</b>'), SFX.chime(4);
      return false;
    }
    if (me.inv > 0) return false;
    const v = max(1, Math.round(d * softOf(giapDef(G.gp)) * rand(0.9, 1.1))),
      l = hypot(me.x - x, me.z - z) || 1,
      kb = h.kb ?? 5;
    o.off();
    G.hp -= v;
    me.inv = 0.5;
    calm = 0;
    healing = 0;
    me.kx += ((me.x - x) / l) * kb;
    me.kz += ((me.z - z) / l) * kb;
    red = 1;
    shake = max(shake, min(0.4, 0.12 + v * 0.008));
    if (h.doc) doc = { t: 5, d: max(1, v * 0.12), k: 0 };
    SFX.dau();
    float(me.x, me.y + 1.75, me.z, `<b class="hr">-${v}</b>`);
    if (G.hp <= 0) faint();
    return true;
  }
  function faint() {
    const G = o.G();
    G.hp = 0;
    doc = null;
    me.atk = me.roll = null;
    armRest(o.hero());
    me.down = { t: 0 };
    me.vx = me.vz = 0;
    SFX.xiu();
  }
  function wake() {
    const G = o.G(),
      lose = min(100, Math.floor(G.coin * 0.1));
    G.coin -= lose;
    G.hp = Math.round(maxHp() * 0.5);
    me.down = null;
    me.inv = 2;
    me.kx = me.kz = 0;
    calm = 99;
    needs.revive();
    o.home();
    o.mobs().forget();
    $('#fade').style.opacity = 0;
    toast('Bạn xỉu mất rồi', 'Dân làng cõng về nhà' + (lose ? `, rơi mất ${lose} xu` : ''), IC.mau);
    o.ui();
  }

  /* ---------- làm, nâng vũ khí và giáp; đồ lấy từ rương ---------- */
  const needOf = (k) => {
    const G = o.G(),
      t = (k in ARMS ? G.arm[k] : G.gp[k]) + 1;
    return [t, t > 5 ? null : k in ARMS ? ARMNEED[t] : giapNeed(k, t)];
  };
  /** Nâng món k (vũ khí hoặc giáp) lên một bậc, đã trả đủ nguyên liệu. */
  function raise(k, t) {
    const G = o.G(),
      arm = k in ARMS;
    (arm ? G.arm : G.gp)[k] = t;
    if (arm && !(G.arm[G.wk] >= 0)) G.wk = k;
    o.look();
    SFX.big();
    burst(me.x, me.y + 1.2, me.z, TIERS[t].c, 34, 2.6);
    toast(arm ? 'Vũ khí mới!' : 'Giáp mới!', arm ? armN(k, t) : giapN(k, t), arm ? armIc(k, t) : giapIc(k, t));
    o.bump(arm ? 'vukhi' : 'giap');
  }
  /** Rương cho một món bậc t: ưu tiên món đang thiếu hoặc kém hơn; không còn gì kém hơn thì nấu chảy lấy nguyên liệu. */
  function gear(t) {
    const G = o.G(),
      L = [...ARMK.filter((k) => k != 'kiem' || G.arm[k] < t), ...GIAPK].filter((k) => (k in ARMS ? G.arm[k] : G.gp[k]) < t),
      arm = (k) => k in ARMS;
    if (!L.length) {
      const s = scrap(t);
      for (const k in s) G.res[k] = (G.res[k] || 0) + s[k];
      return { n: `đồ ${TIERS[t].n} thừa, nấu ra ${Object.entries(s).map(([k, v]) => v + ' ' + MATS[k].n.toLowerCase())}`, ic: IC[Object.keys(s)[0]] };
    }
    const k = L[Math.floor(Math.random() * L.length)];
    (arm(k) ? G.arm : G.gp)[k] = t;
    o.look();
    o.bump(arm(k) ? 'vukhi' : 'giap');
    return { n: arm(k) ? armN(k, t) : giapN(k, t), ic: arm(k) ? armIc(k, t) : giapIc(k, t), k };
  }

  /* ---------- mỗi khung hình ---------- */
  /** Hệ số tốc độ đi lúc này. */
  const sp = () => (me.down ? 0 : me.roll ? 0 : me.atk ? (me.atk.k == 'cung' ? 0.45 : 0.3) : 1);
  /** Phần di chuyển cộng thêm (lộn, lao tới, bị đẩy lùi); gọi trước khi tính va chạm. */
  function drift(dt) {
    if (me.roll) {
      const q = me.roll.t / 0.42,
        v = lerp(9.6, 4.2, q);
      me.kx = me.roll.dx * v;
      me.kz = me.roll.dz * v;
    }
    const x = me.kx,
      z = me.kz,
      k = Math.exp(-dt * 9);
    me.kx *= k;
    me.kz *= k;
    if (abs(me.kx) + abs(me.kz) < 0.05) me.kx = me.kz = 0;
    return [x, z];
  }
  function step(dt, t, go) {
    const G = o.G(),
      mx = maxHp();
    me.inv = max(0, me.inv - dt);
    rollCD -= dt;
    eatCD -= dt;
    nt -= dt;
    calm += go ? dt : 0;
    red = max(0, red - dt * 2.4);
    shake = max(0, shake - dt * 0.9);
    stepArrows(dt);
    const a = me.atk;
    if (a) {
      if (a.stop > 0) a.stop -= dt;
      else a.q += dt / a.t;
      if (!a.tr && a.k != 'cung' && a.q > HITU[a.k] - 0.16) {
        a.tr = 1;
        const heavy = a.k == 'chuy' || a.n == 2;
        trail(me.x, me.y + (heavy ? 0.35 : 0.85), me.z, me.ry, a.k == 'giao' ? 'dam' : heavy ? 'bo' : 'ngang', ARMS[a.k].reach + 0.2, col(a.k), a.n == 1 ? -1 : 1, 0.2);
        SFX.chem(a.k == 'chuy' ? 0 : a.n + 1);
      }
      if (!a.hit && a.q >= HITU[a.k]) (a.hit = 1), land(a);
      if (a.q >= 1) {
        me.atk = null;
        nt = 0.5;
        armRest(o.hero());
        if (go && (a.next || (held && a.k != 'cung') || (held && a.k == 'cung'))) attack();
      }
    } else if (held && go && o.armed()) attack();
    if (me.roll && (me.roll.t += dt) > 0.42) {
      me.roll = null;
      armRest(o.hero());
      me.vx = me.kx * 0.6;
      me.vz = me.kz * 0.6;
      me.kx = me.kz = 0;
    }
    if (me.down) {
      const d = me.down;
      d.t += dt;
      if (d.t > 1.5) ($('#fade').textContent = ''), ($('#fade').style.opacity = 1);
      if (d.t > 2.5) wake();
    } else if (go) {
      if (healing > 0) {
        const v = min(healing, dt * 120);
        healing -= v;
        G.hp = min(mx, G.hp + v);
      }
      if (doc) {
        doc.t -= dt;
        doc.k += dt;
        if (doc.k > 1) {
          doc.k = 0;
          const v = Math.round(doc.d);
          G.hp = max(1, G.hp - v); // độc không làm xỉu
          calm = min(calm, 2);
          float(me.x, me.y + 1.7, me.z, `<b class="dc">-${v}</b>`);
          burst(me.x, me.y + 0.9, me.z, ['#9ad84a', '#d8ff9a'], 5, 1.4, 0.6);
        }
        if (doc.t <= 0) doc = null;
      }
      // rảnh tay sáu giây thì tự hồi, ngồi bên lửa hồi nhanh hơn
      if (calm > 6 && G.hp < mx) {
        acc += dt * mx * (o.fire() ? 0.07 : 0.022) * needs.vigor();
        if (acc >= 1) (G.hp = min(mx, G.hp + Math.floor(acc))), (acc %= 1);
      }
    }
    if (G.hp > mx) G.hp = mx;
    hud(G, mx);
  }
  function pose(h, dt) {
    if (me.down) return downPose(h, min(1, me.down.t / 0.6));
    if (me.roll) return rollPose(h, min(1, me.roll.t / 0.42));
    if (me.atk) {
      h.hold.visible = true;
      armPose(h, me.atk.k, me.atk.n, min(1, me.atk.q));
    }
    if (me.inv > 0 && me.inv < 1.9 && !me.atk) h.body.rotation.x -= me.inv * 0.5; // giật mình khi trúng đòn
  }

  /* ---------- thanh máu ---------- */
  const el = $('#hp'),
    bo = $('#boss');
  function hud(G, mx) {
    const on = needs.on() || (G.quai != 2 && (G.hp < mx || calm < 8 || o.armed() || !!me.down)),
      s = on ? [Math.ceil(G.hp), mx, doc ? 1 : 0].join() : '';
    if (s != shown) {
      shown = s;
      el.hidden = !on;
      if (on) {
        el.querySelector('b').style.width = (G.hp / mx) * 100 + '%';
        el.querySelector('em').textContent = `${Math.ceil(G.hp)}/${mx}`;
        el.classList.toggle('doc', !!doc);
        el.classList.toggle('low', G.hp < mx * 0.3);
      }
    }
    $('#hurt').style.opacity = me.down ? 0.8 : red * 0.7 + (G.hp < mx * 0.25 && on ? 0.25 : 0);
    const B = o.mobs().big(),
      k = B ? [B.n, Math.ceil((B.hp / B.hm) * 200)].join() : '';
    if (k != bossK) {
      bossK = k;
      bo.hidden = !B;
      if (B) (bo.querySelector('b').textContent = B.n), (bo.querySelector('i').style.width = (B.hp / B.hm) * 100 + '%');
    }
  }
  return {
    attack,
    roll,
    eat,
    swap,
    hurt,
    heal,
    gear,
    raise,
    needOf,
    maxHp,
    sp,
    drift,
    step,
    pose,
    faint,
    hold: (v) => (held = v),
    hot: (r = 6.5) => o.mobs().list().some((m) => m.ang && hypot(m.x - me.x, m.z - me.z) < r + m.r),
    /** Quái trước mặt trong r mét; ang: chỉ tính con đang nổi giận. */
    front: (r, ang) => o.mobs().list().some((m) => (!ang || m.ang) && abs(m.y - me.y) < 2.5 && hypot(m.x - me.x, m.z - me.z) < r + m.r && abs(dAng(atan2(m.x - me.x, m.z - me.z), me.ry)) < 1.4),
    shake: () => shake,
    fighting: () => calm < 5,
    /** Ngủ dậy, vào phòng mới: đầy máu, hết độc. */
    rest() {
      o.G().hp = maxHp();
      doc = null;
    },
    get arrows() {
      return arrows;
    },
    HONNEED,
    GIAP,
  };
}

