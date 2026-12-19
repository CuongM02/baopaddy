// Âm thanh tổng hợp bằng WebAudio, không dùng file nhạc.
import { clamp, floor } from './kit.js';
export const audioState = { on: true, playing: false };
/* ---------- sound ---------- */
let AC, master, echo;
const tone = (f, d, v, type = 'triangle', to, t0 = 0) => {
  if (!AC || !audioState.on) return;
  const t = AC.currentTime + t0,
    o = AC.createOscillator(),
    g = AC.createGain();
  o.type = type;
  o.frequency.setValueAtTime(f, t);
  if (to) o.frequency.exponentialRampToValueAtTime(to, t + d);
  g.gain.setValueAtTime(0, t);
  g.gain.linearRampToValueAtTime(v, t + 0.008);
  g.gain.exponentialRampToValueAtTime(0.0001, t + d);
  o.connect(g);
  g.connect(master);
  if (v < 0.07) g.connect(echo);
  o.start(t);
  o.stop(t + d + 0.05);
};
export const noise = (d, v, f) => {
  if (!AC || !audioState.on) return;
  const n = (AC.sampleRate * d) | 0,
    b = AC.createBuffer(1, n, AC.sampleRate),
    a = b.getChannelData(0);
  for (let i = 0; i < n; i++) a[i] = (Math.random() * 2 - 1) * (1 - i / n) ** 2;
  const s = AC.createBufferSource(),
    q = AC.createBiquadFilter(),
    g = AC.createGain();
  q.type = 'bandpass';
  q.frequency.value = f;
  g.gain.value = v;
  s.buffer = b;
  s.connect(q);
  q.connect(g);
  g.connect(master);
  s.start();
};
export const SFX = {
  dig() {
    noise(0.18, 0.7, 500);
    tone(130, 0.14, 0.2, 'sine', 60);
  },
  water() {
    noise(0.5, 0.35, 2200);
  },
  /** Tiếng pha lê ngân, n càng lớn càng cao. */
  chime(n = 1) {
    const f = 1180 * 1.19 ** n;
    tone(f, 0.5, 0.12, 'sine');
    tone(f * 1.5, 0.7, 0.07, 'sine', 0, 0.05);
    tone(f * 2.02, 0.9, 0.04, 'sine', 0, 0.1);
  },
  pop() {
    tone(420, 0.12, 0.18, 'sine', 840);
    tone(660, 0.2, 0.12, 'sine', 990, 0.07);
  },
  coin() {
    tone(988, 0.1, 0.12, 'square');
    tone(1319, 0.25, 0.12, 'square', 0, 0.08);
  },
  pet() {
    tone(520, 0.15, 0.14, 'sine', 700);
    tone(700, 0.25, 0.12, 'sine', 880, 0.12);
  },
  chop() {
    noise(0.12, 0.8, 900);
    tone(200, 0.1, 0.2, 'square', 90);
  },
  stone() {
    // cuốc chim bổ vào đá: tiếng keng ngắn và vụn đá
    tone(1250, 0.09, 0.08, 'square', 820);
    tone(1880, 0.14, 0.04, 'sine', 1500);
    noise(0.1, 0.6, 3000);
  },
  crumble() {
    // đá vỡ: tiếng rắc rồi đá vụn lăn lạo xạo
    noise(0.18, 0.9, 1600);
    tone(95, 0.35, 0.22, 'sine', 50);
    [0.12, 0.25, 0.4, 0.58].forEach((t, i) => setTimeout(() => noise(0.07, 0.45 - i * 0.07, 2400 - i * 300), t * 1000));
  },
  creak() {
    // thớ gỗ gãy: tiếng kẹt trầm kéo dài, vài tiếng răng rắc
    tone(150, 0.9, 0.05, 'sawtooth', 95);
    [0.1, 0.32, 0.55].forEach((t) => setTimeout(() => noise(0.06, 0.5, 1400), t * 1000));
  },
  uproot() {
    // rễ đứt phựt rồi gốc cây bật khỏi đất
    [0, 0.07, 0.16].forEach((t) => setTimeout(() => noise(0.05, 0.6, 1100), t * 1000));
    tone(110, 0.3, 0.26, 'sine', 48);
    noise(0.35, 0.7, 420);
  },
  thud() {
    // thân cây chạm đất: tiếng ầm trầm và lá xào xạc
    tone(75, 0.55, 0.32, 'sine', 38);
    noise(0.45, 0.9, 220);
    noise(0.7, 0.3, 2600);
  },
  msg() {
    tone(880, 0.09, 0.1, 'sine');
    tone(1175, 0.16, 0.09, 'sine', 0, 0.08);
  },
  /** Tiếng của từng biểu cảm, theo thứ tự trong EMOTES (emotes.js). */
  emo(k) {
    const run = (L, d = 0.14, v = 0.1) => L.forEach(([f, t, to]) => tone(f, d, v, 'sine', to, t));
    if (k == 0) run([[660, 0, 880], [880, 0.16, 1100]]);
    else if (k == 1) run([[520, 0, 780], [520, 0.3, 780]]);
    else if (k == 2) run([[700, 0, 560], [760, 0.13, 600], [700, 0.26, 560], [640, 0.39, 500]], 0.1);
    else if (k == 3) run([[784, 0], [988, 0.1], [1319, 0.2]], 0.3, 0.08);
    else if (k == 4) for (let i = 0; i < 7; i++) setTimeout(() => noise(0.05, 0.5, 1900), i * 314);
    else if (k == 5) run([523, 659, 784, 659, 587, 698, 880, 698].map((f, i) => [f, i * 0.24]), 0.2, 0.09);
    else if (k == 6) run([[440, 0, 400], [370, 0.32, 300]], 0.36, 0.09);
    else run([[587, 0, 700], [784, 0.12, 900]]);
  },
  no() {
    tone(200, 0.12, 0.1, 'sine', 150);
  },
  jump() {
    tone(300, 0.16, 0.1, 'sine', 620);
  },
  land() {
    noise(0.08, 0.35, 380);
  },
  door() {
    // cửa gỗ: tiếng kẹt trầm rồi tiếng cạch
    tone(140, 0.28, 0.05, 'sawtooth', 210);
    noise(0.05, 0.25, 900);
  },
  big() {
    [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.35, 0.12, 'triangle', 0, i * 0.09));
  },
};
export function audio() {
  if (AC) {
    AC.resume();
    return;
  }
  try {
    AC = new (window.AudioContext || webkitAudioContext)();
    master = AC.createGain();
    master.gain.value = 0.55;
    master.connect(AC.destination);
    echo = AC.createDelay(1);
    echo.delayTime.value = 0.38;
    const fb = AC.createGain();
    fb.gain.value = 0.38;
    echo.connect(fb);
    fb.connect(echo);
    fb.connect(master);
  } catch {
    AC = null;
    return;
  }
  const sc = [0, 2, 4, 7, 9],
    base = 220;
  let pos = 5,
    beat = 0;
  const step = () => {
    if (audioState.on && audioState.playing && !document.hidden) {
      const f = (i) => base * 2 ** ((sc[((i % 5) + 5) % 5] + 12 * floor(i / 5)) / 12);
      if (beat % 8 == 0) tone(f([0, 3, -2, 1][(beat / 8) % 4]) / 2, 2.6, 0.06, 'sine');
      if (Math.random() < (beat % 2 ? 0.35 : 0.72)) {
        pos = clamp(pos + floor(Math.random() * 5) - 2, 2, 11);
        const n = f(pos);
        tone(n, 1.5, 0.05);
        if (Math.random() < 0.18) tone(f(pos + 1), 0.9, 0.035, 'triangle', 0, 0.1);
      }
    }
    beat++;
    setTimeout(step, 330);
  };
  step();
}
