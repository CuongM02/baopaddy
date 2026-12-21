// Thanh công cụ xếp được: G.bar ghi mười ô, mỗi ô là khóa món trong ITEMS (data.js) hoặc '' là ô trống.
// Món không nằm trong ô nào là đang cất trong gùi. Tệp này chỉ có luật xếp và phần kéo thả; vẽ thanh và gùi ở main.js.
import { hypot } from './kit.js';
import { ITEMS } from './data.js';

/** Cách xếp ban đầu, món thứ i ở ô thứ i. */
export const BAR0 = ITEMS.map((o) => o.k);
/** Đọc từ bản lưu: bỏ món lạ, món lặp; bản lưu cũ chưa có thì xếp như ban đầu. */
export function fixBar(b) {
  if (!Array.isArray(b)) return [...BAR0];
  const o = [];
  for (let i = 0; i < BAR0.length; i++) o.push(BAR0.includes(b[i]) && !o.includes(b[i]) ? b[i] : '');
  return o;
}
/** Đặt món k vào ô p. Món k đang ở ô khác thì hai món đổi chỗ, lấy từ gùi ra thì món đang ở ô p về gùi. */
export function putBar(bar, k, p) {
  const o = [...bar],
    a = o.indexOf(k);
  if (a >= 0) o[a] = o[p];
  o[p] = k;
  return o;
}
/** Cất món k vào gùi, để lại ô trống. */
export const benchBar = (bar, k) => bar.map((q) => (q == k ? '' : q));

/**
 * Kéo thả trong khung root bằng chuột hoặc ngón tay. Món kéo được có data-keo="khóa".
 * over(khóa, phần tử bên dưới) trả về phần tử nên sáng lên; drop(khóa, phần tử bên dưới) khi thả.
 */
export function dragSlots(root, over, drop) {
  let d = null;
  const at = (e) => document.elementFromPoint(e.clientX, e.clientY);
  const light = (el) => {
    if (d.lit == el) return;
    d.lit?.classList.remove('toi');
    (d.lit = el)?.classList.add('toi');
  };
  function stop() {
    if (d?.g) {
      light(null);
      d.g.remove();
      d.el.classList.remove('di');
    }
    d = null;
  }
  root.addEventListener('pointerdown', (e) => {
    const el = e.target.closest('[data-keo]');
    if (!el || e.button || d) return;
    d = { k: el.dataset.keo, el, id: e.pointerId, x: e.clientX, y: e.clientY, g: null, lit: null };
  });
  addEventListener('pointermove', (e) => {
    if (!d || e.pointerId != d.id) return;
    if (root.hidden) return stop();
    if (!d.g) {
      if (hypot(e.clientX - d.x, e.clientY - d.y) < 7) return; // nhích nhẹ thì vẫn là bấm
      const r = d.el.getBoundingClientRect();
      d.g = d.el.cloneNode(true);
      d.g.classList.add('keoG');
      d.g.classList.remove('on', 'pick');
      d.g.style.width = d.g.style.height = r.width + 'px';
      root.append(d.g);
      d.el.classList.add('di');
    }
    d.g.style.left = e.clientX + 'px';
    d.g.style.top = e.clientY + 'px';
    light(over(d.k, at(e)) || null);
  });
  addEventListener('pointerup', (e) => {
    if (!d || e.pointerId != d.id) return;
    const k = d.g && !root.hidden ? d.k : null,
      to = k && at(e);
    stop();
    if (!k) return;
    // thả chuột xong trình duyệt còn bắn thêm một lần bấm, có khi trúng nền và đóng luôn gùi: bỏ lần đó
    const no = (ev) => (ev.stopPropagation(), ev.preventDefault());
    addEventListener('click', no, { capture: true, once: true });
    setTimeout(() => removeEventListener('click', no, true), 60);
    if (to) drop(k, to);
  });
  addEventListener('pointercancel', (e) => d && e.pointerId == d.id && stop());
  addEventListener('blur', stop);
}
