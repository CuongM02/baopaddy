// Biểu cảm (phím T) và câu nhắn nhanh. Dáng viết một lần ở đây, dùng chung cho nhân vật của mình (step trong main.js)
// và của bạn chơi cùng (pose trong mates.js). Thứ tự trong EMOTES là số gửi qua mạng: thêm biểu cảm mới thì thêm vào cuối.
import { sin, cos, abs, min, max, lerp } from './kit.js';
import { sv, heart } from './data.js';

const face = (b) => sv(`<circle cx="20" cy="20" r="16" fill="#ffc94a"/><circle cx="20" cy="20" r="16" fill="none" stroke="#d08a17" stroke-width="2"/>${b}`),
  INK = 'stroke="#5e3820" stroke-width="2.6" fill="none" stroke-linecap="round"';

/** Xoay khớp o về (x, y, z) theo phần trăm w. */
const to = (o, w, x, y = 0, z = 0) => o.rotation.set(lerp(o.rotation.x, x, w), lerp(o.rotation.y, y, w), lerp(o.rotation.z, z, w));

/*
 * d: dài mấy giây, walk: 1 là vừa đi vừa làm được (chỉ dùng tay), p(a, u, w, low): tạo dáng ở giây thứ u, w: độ đậm 0 tới 1,
 * low: đang ngồi hoặc cưỡi trâu nên không đụng tới chân và thân. Tay: x âm là giơ ra trước rồi lên cao; z dang ra hai bên
 * (tay phải dương, tay trái âm), quá 1,6 là giơ lên qua vai. Tay ngắn hơn vành nón nên giơ thẳng lên thì bị đầu che.
 */
export const EMOTES = [
  {
    n: 'Vẫy chào',
    ic: sv('<path d="M13 22V11a2.5 2.5 0 0 1 5 0v7-10a2.5 2.5 0 0 1 5 0v10-8a2.5 2.5 0 0 1 5 0v15q0 10-9 10-6 0-9-6l-5-8q2-3 5-1z" fill="#ffd9a8" stroke="#c98b50" stroke-width="1.6"/><path d="M33 8q3 4 2 9M7 8q-3 3-3 7" stroke="#f4662f" stroke-width="2.6" fill="none" stroke-linecap="round"/>'),
    d: 2.4,
    walk: 1,
    p(a, u, w, low) {
      to(a.aR, w, -0.35, 0, 2.15 + sin(u * 12) * 0.38);
      a.head.rotation.z = 0.1 * w;
      if (!low) a.body.rotation.z += 0.05 * w;
    },
  },
  {
    n: 'Lại đây',
    ic: sv('<path d="M20 37Q8 24 8 15a12 12 0 0 1 24 0q0 9-12 22z" fill="#f4662f"/><circle cx="20" cy="15" r="5" fill="#fff3d9"/>'),
    d: 2.6,
    walk: 1,
    p(a, u, w) {
      const b = max(0, sin(u * 8));
      to(a.aR, w, -1.35 - b * 1.1, 0, 0.25);
      a.head.rotation.x -= 0.08 * w;
    },
  },
  {
    n: 'Cười to',
    ic: face(`<path d="M10 17q3-4 6 0M24 17q3-4 6 0" ${INK}/><path d="M11 22h18q-1 9-9 9t-9-9z" fill="#8f2f1f"/><path d="M15 28.500q5-3 10 0-2 2.5-5 2.500t-5-2.500z" fill="#f2415a"/>`),
    d: 2.4,
    p(a, u, w, low) {
      const b = abs(sin(u * 10));
      to(a.aL, w, -0.85, 0, 0.5);
      to(a.aR, w, -0.85, 0, -0.5);
      a.head.rotation.x = lerp(a.head.rotation.x, -0.24 + b * 0.1, w);
      if (low) return;
      a.body.rotation.x = lerp(a.body.rotation.x, -0.12 + b * 0.07, w);
      a.body.position.y += b * 0.035 * w;
    },
  },
  {
    n: 'Thả tim',
    ic: heart,
    d: 2.6,
    walk: 1,
    p(a, u, w, low) {
      to(a.aL, w, -1.45 - sin(u * 5) * 0.12, 0, 0.5);
      to(a.aR, w, -1.45 - sin(u * 5) * 0.12, 0, -0.5);
      a.head.rotation.z = sin(u * 3.4) * 0.14 * w;
      if (!low) a.body.rotation.z += sin(u * 3.4) * 0.06 * w;
    },
  },
  {
    n: 'Vỗ tay',
    ic: sv('<path d="M8 30 18 12q2-3 4 0l5 13q1 8-7 10-9 1-12-5z" fill="#ffd9a8" stroke="#c98b50" stroke-width="1.6"/><path d="M14 33 24 14q3-2 4 1l4 12q0 7-7 9-8 1-11-3z" fill="#ffe7c6" stroke="#c98b50" stroke-width="1.6"/><path d="M12 9 9 4M20 7V2M29 9l3-5" stroke="#f4662f" stroke-width="2.6" stroke-linecap="round"/>'),
    d: 2.6,
    walk: 1,
    p(a, u, w, low) {
      const b = abs(cos(u * 10));
      to(a.aL, w, -1.35, 0, 0.55 - 0.75 * b);
      to(a.aR, w, -1.35, 0, 0.75 * b - 0.55);
      if (!low) a.body.position.y += (1 - b) * 0.03 * w;
    },
  },
  {
    n: 'Nhảy múa',
    ic: sv('<path d="M15 30V9l17-4v21" stroke="#8f6cc9" stroke-width="3" fill="none"/><path d="M15 13 32 9" stroke="#8f6cc9" stroke-width="5"/><ellipse cx="11" cy="31" rx="5.5" ry="4" fill="#6b4aa8"/><ellipse cx="28" cy="27" rx="5.5" ry="4" fill="#6b4aa8"/>'),
    d: 9,
    p(a, u, w, low) {
      const s = sin(u * 6.6),
        c = sin(u * 3.3);
      to(a.aL, w, -0.5, 0, -1.5 + s * 0.8);
      to(a.aR, w, -0.5, 0, 1.5 + s * 0.8);
      a.head.rotation.z = s * 0.12 * w;
      if (low) return;
      a.body.rotation.y = lerp(0, c * 0.75, w);
      a.body.rotation.z = s * 0.1 * w;
      a.body.position.y += abs(s) * 0.11 * w;
      to(a.lL, w, -0.75 * max(0, s), 0, 0.1);
      to(a.lR, w, -0.75 * max(0, -s), 0, -0.1);
    },
  },
  {
    n: 'Buồn',
    ic: face(`<path d="M10 17l5-3M30 17l-5-3" ${INK}/><circle cx="14" cy="20" r="2" fill="#5e3820"/><circle cx="26" cy="20" r="2" fill="#5e3820"/><path d="M14 30q6-6 12 0" ${INK}/><path d="M28 22q4 5 0 7-4-2 0-7z" fill="#5fb0d6"/>`),
    d: 3.2,
    p(a, u, w, low) {
      a.head.rotation.x = lerp(a.head.rotation.x, 0.2 + sin(u * 2) * 0.03, w);
      a.head.rotation.y = lerp(a.head.rotation.y, sin(u * 3.2) * 0.12, w);
      to(a.aL, w, -0.12, 0, 0.12);
      to(a.aR, w, -0.12, 0, -0.12);
      if (!low) a.body.rotation.x = lerp(a.body.rotation.x, 0.13, w);
    },
  },
  {
    n: 'Đồng ý',
    ic: sv('<circle cx="20" cy="20" r="16" fill="#6fae5a"/><path d="m12 21 6 6 11-13" stroke="#fff" stroke-width="4.5" fill="none" stroke-linecap="round" stroke-linejoin="round"/>'),
    d: 1.8,
    walk: 1,
    p(a, u, w) {
      a.head.rotation.x = lerp(a.head.rotation.x, max(0, sin(u * 8.5)) * 0.34, w);
    },
  },
];

/** Câu nhắn nhanh, bấm là gửi. */
export const PHRASES = ['Ra đây nè!', 'Đợi mình với', 'Đẹp quá!', 'Đi câu không?', 'Về nhà mình chơi', 'Cảm ơn nha'];

/**
 * Một khung hình của biểu cảm q = { k, t } trên nhân vật a, gọi sau khi đã tạo dáng thường. v: tốc độ đi,
 * busy: đang làm việc khác (vung cuốc, bơi, câu, bế thú, nhảy), low: ngồi hoặc cưỡi. Trả về false khi đã xong.
 */
export function emote(a, q, dt, v, busy, low) {
  const e = EMOTES[q.k];
  if (!e) return false;
  q.t += dt;
  if (q.t >= e.d || (!e.walk && v > 0.6 && !low)) return false;
  if (busy) return true; // biểu tượng trên đầu vẫn còn, chỉ không tạo dáng
  a.hold.visible = false;
  e.p(a, q.t, min(1, q.t / 0.18, (e.d - q.t) / 0.25), low);
  return true;
}
