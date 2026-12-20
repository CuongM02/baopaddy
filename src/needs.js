// Đói, khát, mệt: ba thanh thức ăn, nước uống, sức bền cạnh thanh máu (hàng #vit phía trên thanh dụng cụ) và bầu nước mang theo.
// Số lưu ở G.need { an, uong, ben } từ 0 tới 100, số ngụm trong bầu ở G.bau; G.sinh = 1 là tắt hẳn (Cài đặt).
// Game thư giãn nên đói khát không làm xỉu: chỉ rút máu từ từ tới một phần năm rồi thôi. Mọi thời gian tính bằng dt của game.
import { min, max, sin, clamp, lerp, sm, part, blob, $ } from './kit.js';
import { DISHES } from './data.js';
import { mk } from './materials.js';
import { IC } from './data.js';

/** Bầu nước đựng được mấy ngụm, mỗi ngụm đỡ khát bao nhiêu. */
export const BAU = 5,
  NGUM = 25;
const KEEP = 24; // đánh nhau mấy cũng chừa lại chừng này sức để né
const LOW = 25; // dưới mức này thì hồi máu, hồi sức chậm lại
// ăn no tới đâu: đồ sống theo bảng, món nấu tính theo giá
const NO = { dau: 12, rau: 10, xr: 14, bi: 24, bao: 28, mang: 12, trung: 14, sua: 14, nam: 8, sen: 10, thuoc: 0, bot: 0, botgao: 0, trahoa: 12 },
  // món có nước thì đỡ khát thêm
  KHAT = { dau: 10, xr: 30, bi: 8, sua: 35, sen: 4, trahoa: 55, canhbi: 30, canhca: 30, supnam: 30, chesen: 25, thuoc: 10 };
export const feedOf = (k) => NO[k] ?? (DISHES[k] ? Math.round(26 + DISHES[k].sell * 0.35) : 0);
export const drinkOf = (k) => KHAT[k] || 0;
/** Số đọc từ bản lưu: thiếu hoặc hỏng thì coi như đầy. */
export const cleanNeed = (n) => Object.fromEntries(['an', 'uong', 'ben'].map((k) => [k, Number.isFinite(n?.[k]) ? clamp(n[k], 0, 100) : 100]));

let bauG = null;
/** Quả bầu khô đựng nước, dựng lúc uống lần đầu (bake gọi R(), dựng lúc nạp tệp sẽ xê dịch cây cỏ). */
const gourd = () =>
  (bauG ||= mk([
    part(
      blob([
        [[0, 0, 0], [0.13, 0.135, 0.13], '#d99a4a'],
        [[0, 0.19, 0], [0.08, 0.085, 0.08], '#e4ad60'],
      ]),
      null,
    ),
    part(blob([[[0, 0.29, 0], [0.028, 0.05, 0.028], '#7a4a2a']]), null),
    part(blob([[[0, 0.1, 0], [0.098, 0.022, 0.098], '#b8402c']]), null),
  ]));

/**
 * o: { G, me, hero, SFX, burst, say, float, toast, water() (1 nước ngọt, -1 nước mặn, 0 không có), heat() (khát nhanh mấy lần),
 *      cold() (đói nhanh mấy lần), free() (rảnh tay để diễn động tác), touch, maxHp(), bump }
 */
export function makeNeeds(o) {
  const { me, SFX } = o,
    el = $('#vit'),
    bar = Object.fromEntries(['an', 'uong', 'ben'].map((k) => [k, $('#v_' + k)])),
    warned = { an: 0, uong: 0 };
  let lag = 0, // vừa dùng sức: chờ chút mới hồi
    tired = false, // cạn sức: hồi tới 25 mới chạy, né lại được
    lose = 0,
    shown = '';
  const on = () => !o.G().sinh,
    weak = () => on() && min(o.G().need.an, o.G().need.uong) < LOW;

  /* ---------- sức bền ---------- */
  function spend(v, wait = 0.7) {
    if (!on()) return;
    const N = o.G().need;
    N.ben = max(0, N.ben - v);
    lag = max(lag, wait);
    if (N.ben <= 0 && !tired) {
      tired = true;
      o.say('Mệt quá, nghỉ chút đã');
      SFX.no();
    }
  }
  /** Ra đòn: tốn v nhưng luôn chừa lại một ít để còn né. Trả về true khi đã đuối, đánh chậm lại. */
  function blow(v) {
    if (!on()) return false;
    const b = o.G().need.ben;
    if (b > KEEP) spend(min(v, b - KEEP), 0.5);
    return b <= KEEP + 1;
  }
  /** Việc cần nhiều sức (lộn né): còn sức thì trừ v và trả về true. */
  function use(v) {
    if (!on()) return true;
    if (tired || o.G().need.ben < v * 0.6) {
      o.say('Hết sức rồi!');
      SFX.no();
      return false;
    }
    spend(v);
    return true;
  }

  /* ---------- uống nước ---------- */
  function fill(v) {
    const N = o.G().need;
    N.uong = min(100, N.uong + v);
  }
  /** Động tác uống: kieu 1 vốc nước dưới chân, 2 tu bầu nước (đi lại được). Đang bận tay thì uống luôn. */
  function sip(kieu, f) {
    if (!o.free()) return f();
    me.act = { t: 0, f, spd: kieu == 1 ? 2.4 : 2, uong: kieu, di: kieu == 2 };
    if (kieu == 2) {
      const h = o.hero().hold,
        g = gourd();
      me.act.old = h.children.filter((m) => m.visible);
      for (const m of me.act.old) m.visible = false;
      g.visible = true;
      g.position.set(0, 0.02, 0.1);
      g.rotation.set(2.1, 0, 0);
      h.add(g);
    }
  }
  /** Xong động tác: cất bầu, cầm lại món cũ. */
  function putBack(a) {
    if (!a.old) return;
    bauG.parent?.remove(bauG);
    for (const m of a.old) m.visible = true;
  }
  /** Dáng uống, u từ 0 tới 1. */
  function pose(h, a, u) {
    const k = sm(0, 0.25, u) * (1 - sm(0.8, 1, u));
    if (a.uong == 1) {
      // cúi xuống, hai tay vốc nước đưa lên miệng
      const len = sm(0.35, 0.6, u);
      h.body.rotation.x = lerp(0, lerp(0.75, 0.3, len), k);
      h.aL.rotation.set(lerp(0, lerp(-0.9, -2.1, len), k), 0, 0.35 * k);
      h.aR.rotation.set(lerp(0, lerp(-0.9, -2.1, len), k), 0, -0.35 * k);
      h.hold.visible = false;
    } else {
      h.head.rotation.x = -0.28 * k;
      h.aR.rotation.set(lerp(-0.15, -2.15 + sin(u * 40) * 0.04, k), 0, -0.42 * k);
      h.hold.visible = true;
    }
  }
  /** Phím N, nút Uống, chạm thanh nước. */
  function drink() {
    const G = o.G(),
      N = G.need;
    if (!on() || me.act || me.down || me.roll) return false;
    const w = me.dive ? 0 : o.water();
    if (w == 1) {
      if (N.uong > 97 && G.bau >= BAU) return o.say('Đang no nước'), false;
      sip(1, () => {
        const day = G.bau < BAU;
        fill(100);
        G.bau = BAU;
        SFX.water();
        o.float(me.x, me.y + 1.8, me.z, `<b class="nu">Mát quá!</b>${day ? ' Bầu nước cũng đầy rồi' : ''}`);
        o.burst(me.x + sin(me.ry) * 0.4, me.y + 0.8, me.z + Math.cos(me.ry) * 0.4, ['#bfe6f5', '#ffffff', '#8ccbe8'], 9, 1.4, 0.9);
        o.bump('uong');
      });
      return true;
    }
    if (N.uong > 97) return o.say('Đang no nước'), false;
    if (me.dive) return o.say('Lên khỏi mặt nước đã'), false;
    if (!(G.bau > 0)) {
      SFX.no();
      o.toast(w < 0 ? 'Nước biển mặn lắm, không uống được' : 'Bầu nước cạn rồi', 'Tới ao, hồ, suối hay giếng để uống', IC.nuoc);
      return false;
    }
    G.bau--;
    sip(2, () => {
      fill(NGUM);
      SFX.water();
      o.float(me.x, me.y + 1.9, me.z, `<b class="nu">+${NGUM} nước</b> <small>(bầu còn ${G.bau} ngụm)</small>`);
    });
    return true;
  }
  /** Múc nước vào bình tưới thì bầu cũng đầy theo. */
  const refill = () => (o.G().bau = BAU);

  /* ---------- mỗi khung hình ---------- */
  /** s: { run: đang chạy bộ, swim: đang bơi, v: tốc độ, rest: đang ngồi } */
  function step(dt, go, s) {
    const G = o.G(),
      N = G.need;
    if (!on()) {
      tired = false;
      return hud(G);
    }
    if (go && !me.down) {
      lag = max(0, lag - dt);
      if (s.run) spend(dt * 6);
      else if (s.swim) spend(dt * 2.5);
      else if (lag <= 0) N.ben = min(100, N.ben + dt * (s.v < 0.4 ? 24 : 15) * (weak() ? 0.5 : 1));
      if (tired && N.ben >= 25) tired = false;
      // một ngày trong game là 240 giây: thức ăn hết khoảng 38, nước khoảng 52
      const eff = s.rest ? 0.5 : s.run || s.swim ? 1.5 : 1;
      N.an = max(0, N.an - dt * 0.16 * eff * o.cold());
      N.uong = max(0, N.uong - dt * 0.22 * eff * o.heat());
      warn('an', N.an);
      warn('uong', N.uong);
      // lả đi vì đói, khát: rút máu từ từ, không bao giờ làm xỉu
      const z = (N.an <= 0) + (N.uong <= 0),
        mx = o.maxHp();
      if (z && G.hp > mx * 0.2) {
        lose += dt * 0.45 * z;
        if (lose >= 1) {
          lose = 0;
          G.hp = max(mx * 0.2, G.hp - 1);
        }
      }
    }
    hud(G);
  }
  function warn(k, v) {
    const m = v <= 0 ? 2 : v < LOW ? 1 : 0;
    if (v > LOW + 10) warned[k] = 0;
    if (m <= warned[k]) return;
    warned[k] = m;
    const an = k == 'an',
      how = o.touch ? (an ? 'Chạm thanh thức ăn để ăn' : 'Chạm thanh nước để uống') : an ? 'Phím H để ăn' : 'Phím N để uống';
    o.toast(how, an ? (m == 2 ? 'Đói lả rồi!' : 'Hơi đói bụng') : m == 2 ? 'Khát khô cổ rồi!' : 'Hơi khát nước', an ? IC.com : IC.nuoc);
  }
  /** Hệ số hồi máu tự nhiên: no nê thì nhanh hơn, đói khát thì chậm, lả thì không hồi. */
  function vigor() {
    if (!on()) return 1;
    const m = min(o.G().need.an, o.G().need.uong);
    return m <= 0 ? 0 : m < LOW ? 0.4 : m > 70 ? 1.5 : 1;
  }
  /** Ngủ dậy: khỏe lại, nhưng bụng đói hơn chút. */
  function slept() {
    const N = o.G().need;
    if (!on()) return;
    N.ben = 100;
    tired = false;
    N.an = max(12, N.an - 15);
    N.uong = max(12, N.uong - 20);
  }
  /** Xỉu rồi tỉnh ở nhà: dân làng đã cho ăn uống chút ít. */
  function revive() {
    const N = o.G().need;
    N.an = max(50, N.an);
    N.uong = max(50, N.uong);
    N.ben = 100;
    tired = false;
  }

  function hud(G) {
    const N = G.need,
      s = on() ? [Math.ceil(N.an), Math.ceil(N.uong), Math.ceil(N.ben), G.bau, tired ? 1 : 0].join() : 'x';
    if (s == shown) return;
    shown = s;
    el.classList.toggle('off', !on());
    if (!on()) return;
    for (const k in bar) {
      const b = bar[k];
      b.querySelector('b').style.width = N[k] + '%';
      b.querySelector('em').textContent = Math.ceil(N[k]);
      b.classList.toggle('low', k == 'ben' ? tired : N[k] < LOW);
    }
    bar.uong.title = `Nước uống (phím N). Bầu còn ${G.bau} trên ${BAU} ngụm`;
    [...bar.uong.querySelectorAll('u i')].forEach((d, i) => d.classList.toggle('on', i < G.bau));
  }
  return {
    on,
    spend,
    blow,
    use,
    drink,
    fill,
    refill,
    step,
    pose,
    putBack,
    vigor,
    slept,
    revive,
    /** Đủ sức để chạy không. */
    canRun: () => !on() || !tired,
    tired: () => on() && tired,
    /** Còn thiếu bao nhiêu thức ăn, nước uống. */
    lack: (k) => (on() ? 100 - o.G().need[k] : 0),
    feed: (v) => (o.G().need.an = min(100, o.G().need.an + v)),
  };
}
