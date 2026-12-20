// Số liệu phần chiến đấu: vũ khí, giáp, nguyên liệu rơi từ quái, các loại quái, bộ lạc, trùm triệu hồi, rương bí mật.
// Chỉ có số liệu và icon, không dựng hình (hình ở arms.js, foes.js), không có luật chơi (fight.js, mobs.js).
import { sv, IC, MATS, MSELL, DISHES, RECIPES, TIERS, ITEMS } from './data.js';

/* ---------- vũ khí ---------- */
// dmg: sát thương bậc gỗ, t: giây một nhát, reach: tầm với, arc: nửa góc quét (radian), kb: đẩy lùi, vo: hệ số với con có vỏ cứng
export const ARMS = {
  kiem: { n: 'Kiếm', dmg: 10, t: 0.4, reach: 2.2, arc: 1.15, kb: 3.2, vo: 0.75, info: 'Chém nhanh, trúng mấy con đứng cạnh nhau' },
  giao: { n: 'Giáo', dmg: 11, t: 0.52, reach: 3.5, arc: 0.42, kb: 4.2, vo: 0.8, info: 'Đâm xa, quái chưa với tới mình đã trúng đòn' },
  chuy: { n: 'Búa chiến', dmg: 21, t: 0.86, reach: 2.3, arc: 1.9, kb: 8, vo: 1.5, info: 'Chậm mà nặng: nện văng cả đám, phá được vỏ cứng' },
  cung: { n: 'Cung', dmg: 10, t: 0.62, reach: 24, arc: 0, kb: 2, vo: 0.7, info: 'Bắn từ xa, tên dùng hoài không hết' },
};
export const ARMK = Object.keys(ARMS);
/** Sát thương nhân theo bậc: gỗ, đồng, sắt, bạc, vàng, kim cương. */
export const ARMT = [1, 1.45, 2, 2.7, 3.6, 4.8];
/** Nguyên liệu làm vũ khí bậc t (phải có bậc trước đó rồi). */
export const ARMNEED = [
  { go: 6, soi: 3 },
  { tdong: 3, go: 4 },
  { tsat: 3, go: 4, nanh: 2 },
  { tbac: 3, nanh: 4, buihon: 1 },
  { tvang: 3, vocung: 4, tinvat: 3 },
  { kim: 2, tvang: 2, tinvat: 5 },
];
/** Tim nguyên tố khảm vào vũ khí (mỗi món khảm được một loại). */
export const HON = {
  lua: { n: 'Lửa', mat: 'timlua', c: ['#ff8a2a', '#ffd25a'], info: 'đốt thêm máu trong 3 giây' },
  bang: { n: 'Băng', mat: 'timbang', c: ['#7fd4f4', '#eafaff'], info: 'làm quái chậm lại' },
  sam: { n: 'Sấm', mat: 'timsam', c: ['#b98cff', '#f6ecff'], info: 'giật lan sang con đứng gần' },
  moc: { n: 'Rừng', mat: 'timmoc', c: ['#7ccf5a', '#eaffc8'], info: 'đánh trúng thì hồi máu cho mình' },
};
export const HONNEED = (k) => ({ [HON[k].mat]: 1, buihon: 3 });

/* ---------- áo giáp: bốn món, sáu bậc ---------- */
export const GIAP = {
  mu: { n: 'Mũ giáp', w: 0.22, f: 1 },
  ao: { n: 'Áo giáp', w: 0.38, f: 1.7 },
  quan: { n: 'Quần giáp', w: 0.25, f: 1.3 },
  giay: { n: 'Giày giáp', w: 0.15, f: 0.8 },
};
export const GIAPK = Object.keys(GIAP);
/** Độ chắc của cả bộ theo bậc; mỗi món góp phần w. */
export const GIAPT = [12, 22, 34, 48, 66, 90];
const GNEED = [{ go: 4, soi: 2 }, { tdong: 2, datu: 1 }, { tsat: 2, datu: 2 }, { tbac: 2, datu: 2, buihon: 1 }, { tvang: 2, vocung: 3, tinvat: 2 }, { kim: 1, tvang: 1, tinvat: 3 }];
export const giapNeed = (k, t) => GNEED[t] && Object.fromEntries(Object.entries(GNEED[t]).map(([m, n]) => [m, Math.max(1, Math.round(n * GIAP[k].f))]));
/** Tổng độ chắc của bộ giáp g = { mu, ao, quan, giay } (bậc, -1 là chưa có). */
export const giapDef = (g) => GIAPK.reduce((s, k) => s + (g[k] >= 0 ? GIAPT[g[k]] * GIAP[k].w : 0), 0);
/** Còn chịu bao nhiêu phần sát thương. */
export const softOf = (def) => 100 / (100 + 1.9 * def);

/* ---------- nguyên liệu rơi từ quái ---------- */
Object.assign(MATS, {
  nhot: { n: 'Chất nhờn', from: 'Thạch Nhảy, Cóc Sấm, Hoa Cắn, Tộc Cóc Đầm' },
  nanh: { n: 'Nanh thú', from: 'Heo Rừng, Sói, Dơi Hang, Bọ Cạp' },
  datu: { n: 'Da thú', from: 'Heo Rừng, Sói, Dơi Hang, Tộc Sói Tuyết' },
  vocung: { n: 'Vỏ cứng', from: 'Cua Đá, Bọ Đá trong mỏ, Bọ Cạp sa mạc' },
  buihon: { n: 'Bụi hồn', from: 'Ma Trơi ban đêm ở Đầm Lầy, Bù Nhìn Ma, Tí Lửa' },
  tinvat: { n: 'Tín vật bộ lạc', from: 'Các trại của bộ lạc quái' },
  timlua: { n: 'Tim Lửa', from: 'Hồ Ly đêm trăng tròn, Vua Dung Nham; Tí Lửa hiếm khi rơi' },
  timbang: { n: 'Tim Băng', from: 'Người Tuyết, Voi Băng; Băng Tinh hiếm khi rơi' },
  timsam: { n: 'Tim Sấm', from: 'Cóc Sấm ngày mưa, Bọ Cạp Chúa' },
  timmoc: { n: 'Tim Rừng', from: 'Mộc Tinh, Chằn Tinh' },
});
Object.assign(MSELL, { nhot: 5, nanh: 9, datu: 10, vocung: 12, buihon: 16, tinvat: 24, timlua: 120, timbang: 120, timsam: 120, timmoc: 120 });
DISHES.thuoc = { n: 'Thuốc lá rừng', sell: 22 };
RECIPES.thuoc = { st: 'fire', need: { hoa: 2, nhot: 1 }, kind: 'dish', learn: 'base' };
/** Ăn món k hồi bao nhiêu máu; 0 là không ăn được. */
const RAW = { dau: 10, rau: 8, xr: 12, bi: 12, bao: 22, mang: 8, trung: 10, sua: 16, nam: 6, sen: 8, thuoc: 60, bot: 0, botgao: 0 };
export const healOf = (k) => RAW[k] ?? (DISHES[k] ? Math.round(22 + DISHES[k].sell * 0.36) : 0);

/* ---------- icon ---------- */
const heart2 = (a, b, x) =>
  sv(`<path d="M20 36Q4 24 5 13q2-8 9-7 4 1 6 5 2-4 6-5 7-1 9 7 1 11-15 23z" fill="${a}"/><path d="M20 36Q4 24 5 13q2-8 9-7 4 1 6 5z" fill="${b}" opacity=".45"/>${x}`);
Object.assign(IC, {
  nhot: sv('<path d="M6 30q-1-14 14-20 15 6 14 20-3 6-14 6T6 30z" fill="#8fd86a"/><path d="M10 28q0-9 8-13" stroke="#e6ffd0" stroke-width="3" fill="none" stroke-linecap="round"/><circle cx="26" cy="26" r="3" fill="#c8f5a4"/><circle cx="20" cy="31" r="1.8" fill="#c8f5a4"/>'),
  nanh: sv('<path d="M8 6q2 16 12 28Q32 24 30 6q-5 5-11 4T8 6z" fill="#f4ead2"/><path d="M8 6q2 16 12 28-2-14-1-24T8 6z" fill="#fffaf0"/><path d="M8 6q5 5 11 4t11-4q0 5-5 7t-12 0-5-7z" fill="#c9a77c"/>'),
  datu: sv('<path d="M12 4q8 5 16 0l2 7 7-1q-2 9 0 17l-7 1-2 8q-8-4-16 0l-2-8-7-1q2-8 0-17l7 1z" fill="#a9713f"/><path d="M14 9q6 4 12 0l1 6 5 0q-1 5 0 9l-5 1-1 6q-6-3-12 0l-1-6-5-1q1-4 0-9h5z" fill="#c98f58"/><path d="M17 16l2 3M24 15l-1 4M19 24l3 1" stroke="#8a5530" stroke-width="1.6" stroke-linecap="round"/>'),
  vocung: sv('<path d="M4 28Q4 8 20 6q16 2 16 22-16 8-32 0z" fill="#7a5a6e"/><path d="M4 28Q4 8 20 6v25.500Q10 31 4 28z" fill="#9a7688"/><path d="M8 24q12 5 24 0M10 17q10 5 20 0M14 11q6 3 12 0" stroke="#5a3f50" stroke-width="1.6" fill="none"/><path d="M12 13q2-3 5-4" stroke="#e6cdd8" stroke-width="2" stroke-linecap="round"/>'),
  buihon: sv('<path d="M20 4q9 9 7 18-1 12-9 14-9-2-8-12 0-5 4-8 0 5 3 6Q15 12 20 4z" fill="#7fe0d8"/><path d="M19 16q5 5 3 11-2 5-5 5-4-2-3-6 3-3 5-10z" fill="#eafffb"/><circle cx="31" cy="12" r="2" fill="#b8f4ee"/><circle cx="8" cy="16" r="1.6" fill="#b8f4ee"/><circle cx="33" cy="27" r="1.500" fill="#b8f4ee"/>'),
  tinvat: sv('<path d="M13 3 20 12 27 3" stroke="#a0392c" stroke-width="3" fill="none"/><circle cx="20" cy="22" r="13" fill="#b9772f"/><circle cx="20" cy="22" r="9.500" fill="#e0a552"/><path d="M14 20q2-3 4 0M22 20q2-3 4 0M14 26q6 5 12 0" stroke="#5e3820" stroke-width="2" fill="none" stroke-linecap="round"/><path d="M20 9v4M20 31v4M7 22h4M29 22h4" stroke="#7a4a20" stroke-width="2"/>'),
  timlua: heart2('#e2502e', '#ffb04a', '<path d="M20 13q6 6 4 11-1 5-5 6-5-1-4-7 2-1 3-3 0-4 2-7z" fill="#ffe07a"/>'),
  timbang: heart2('#4fa8d8', '#d4f2ff', '<path d="M20 12v18M12 16l16 10M28 16 12 26" stroke="#f4fcff" stroke-width="2.4" stroke-linecap="round"/>'),
  timsam: heart2('#7a4fc0', '#d9c0ff', '<path d="M23 10 14 22h5l-3 9 10-12h-5z" fill="#ffe46a"/>'),
  timmoc: heart2('#3f8a3f', '#b6e68a', '<path d="M20 31V19M20 24q-7 0-7-7 7 0 7 7zM20 21q0-7 7-8 0 8-7 8z" fill="#e2ffc0" stroke="#e2ffc0" stroke-width="1.6"/>'),
  thuoc: sv('<path d="M14 5h12v6q8 5 8 14 0 11-14 11T6 25q0-9 8-14z" fill="#e7d9b8"/><path d="M8 23q12-5 24 0 1 11-12 11T8 23z" fill="#6bae49"/><path d="M13 3h14v5H13z" fill="#8a5530"/><path d="M20 24v7M16.5 27.500h7" stroke="#fff" stroke-width="2.600" stroke-linecap="round"/>'),
  vk: sv('<path d="M7 33 27 9l6-3-2 7L12 36z" fill="#b9c6d3"/><path d="M33 33 13 9 7 6l2 7 19 23z" fill="#dfe7ec"/><path d="M6 25l10 9M34 25l-10 9" stroke="#7a4a2e" stroke-width="3.500"/>'),
  mau: sv('<path d="M20 35Q4 24 5 13q2-8 9-7 4 1 6 5 2-4 6-5 7-1 9 7 1 11-15 22z" fill="#e2502e"/><path d="M11 11q-2 3-1 7" stroke="#ffc2b0" stroke-width="3" fill="none" stroke-linecap="round"/>'),
  com: sv('<path d="M7 19q2-13 13-13t13 13z" fill="#fffaf0"/><path d="M12 13l2 2M19 10l2 2M25 14l2-2" stroke="#dccfae" stroke-width="2" stroke-linecap="round"/><path d="M4 18h32q0 12-9 16H13Q4 30 4 18z" fill="#e08a2e"/><path d="M4 18h32v4H5z" fill="#ffc46a"/><path d="M13 34h14v3H13z" fill="#b86a1c"/>'),
  nuoc: sv('<path d="M20 3q13 15 13 23a13 12 0 0 1-26 0Q7 18 20 3z" fill="#3f9fd8"/><path d="M13 23q0 8 7 10" stroke="#d4f2ff" stroke-width="3.4" fill="none" stroke-linecap="round"/>'),
  ruongbm: sv('<path d="M5 17q0-9 8-9h14q8 0 8 9v4H5z" fill="#8a5530"/><path d="M5 21h30v13H5z" fill="#7c4a28"/><path d="M5 19h30v4H5zM10 8v26h-3V10zM33 10v24h-3V8z" fill="#f0c24a"/><path d="M17 18h6v8h-6z" fill="#ffe9a0"/><path d="M20 2v4M30 4l-2 3M10 4l2 3" stroke="#ffd25a" stroke-width="2" stroke-linecap="round"/>'),
});
// icon theo bậc: @0 màu chính, @1 sáng, @2 tối (TIERS[t].c)
const SVG_ARM = {
  kiem: '<path d="M11 29 30 6l5-2-1 6-20 22z" fill="@0"/><path d="M11 29 30 6l5-2-22 27z" fill="@1"/><path d="M7 23l12 11" stroke="@2" stroke-width="4" stroke-linecap="round"/><path d="M11 30l-6 6" stroke="#8a5530" stroke-width="4.500" stroke-linecap="round"/><circle cx="5" cy="36" r="2.400" fill="@2"/>',
  giao: '<path d="M5 35 25 15" stroke="#9a6235" stroke-width="4" stroke-linecap="round"/><path d="M6 33 24 15" stroke="#c98b50" stroke-width="1.400"/><path d="M22 18l2-9L36 4l-5 12-9 2z" fill="@0"/><path d="M22 18 36 4l-12 5z" fill="@1"/><path d="M19 15l6 6" stroke="@2" stroke-width="3.400" stroke-linecap="round"/><path d="M20 21q-1 5 2 8M18 22q-3 4-1 8" stroke="#c8402e" stroke-width="2" fill="none" stroke-linecap="round"/>',
  chuy: '<path d="M8 35 23 17" stroke="#9a6235" stroke-width="5" stroke-linecap="round"/><path d="M9 33 22 17" stroke="#c98b50" stroke-width="1.600"/><path d="M13 12 25 3l12 14-11 10z" fill="@0"/><path d="M13 12 25 3l3 3-12 10z" fill="@1"/><path d="M22 22 34 13l3 4-11 10z" fill="@2"/>',
  cung: '<path d="M8 6q22 2 26 26" stroke="@0" stroke-width="5" fill="none" stroke-linecap="round"/><path d="M9 6q20 2 24 24" stroke="@1" stroke-width="1.500" fill="none"/><path d="M8 6 34 32" stroke="#efe6d0" stroke-width="1.300"/><path d="M6 34 27 13" stroke="#c98b50" stroke-width="2.600"/><path d="M32 8l-8 2 6 6z" fill="@2"/><path d="M6 34l1-6M6 34l6-1" stroke="#c8402e" stroke-width="2.400" stroke-linecap="round"/>',
};
const SVG_GIAP = {
  mu: '<path d="M5 24Q5 6 20 5q15 1 15 19l-3 8h-5l-1-8H14l-1 8H8z" fill="@0"/><path d="M8 22Q9 9 19 8" stroke="@1" stroke-width="3" fill="none" stroke-linecap="round"/><path d="M5 22h30v4H5z" fill="@2"/><path d="M18 3h4v21h-4z" fill="@2"/><circle cx="20" cy="4" r="3" fill="@1"/>',
  ao: '<path d="M12 5q8 6 16 0l9 5-3 10-5-1v16H11V19l-5 1-3-10z" fill="@0"/><path d="M12 5q8 6 16 0l2 1q-9 9-20 0z" fill="@2"/><path d="M20 12v22M11 21h18M12 28h16" stroke="@2" stroke-width="1.700"/><path d="M14 15q-1 8 0 17" stroke="@1" stroke-width="2.600" fill="none" stroke-linecap="round"/>',
  quan: '<path d="M8 5h24l2 30H23l-3-17-3 17H6z" fill="@0"/><path d="M8 5h24v5H8z" fill="@2"/><path d="M11 14 9 31M28 14l2 17" stroke="@1" stroke-width="2.400" stroke-linecap="round"/><path d="M7 24h10M23 24h10" stroke="@2" stroke-width="2.400"/><path d="M18 5h4v5h-4z" fill="@1"/>',
  giay: '<path d="M6 8h10v15q8 1 8 10H5z" fill="@0"/><path d="M22 5h10v15q7 1 7 10H21z" fill="@0" transform="translate(-1 2)"/><path d="M5 30h19v4H5zM20 29h19v4H20z" fill="@2"/><path d="M6 8h10v4H6zM21 7h10v4H21z" fill="@2"/><path d="M9 14v10M25 13v10" stroke="@1" stroke-width="2.400" stroke-linecap="round"/>',
};
const tint = (s, t) => sv([0, 1, 2].reduce((a, i) => a.replaceAll('@' + i, TIERS[t].c[i]), s));
export const armIc = (k, t) => tint(SVG_ARM[k], Math.max(0, t));
export const giapIc = (k, t) => tint(SVG_GIAP[k], Math.max(0, t));
export const armN = (k, t) => `${ARMS[k].n} ${TIERS[t].n}`;
export const giapN = (k, t) => `${GIAP[k].n} ${TIERS[t].n}`;
/** Nấu chảy món giáp, vũ khí thừa (trong rương ra món kém hơn đồ đang có) được gì. */
export const scrap = (t) => [{ go: 4 }, { tdong: 2 }, { tsat: 2 }, { tbac: 2 }, { tvang: 2 }, { kim: 1 }][t];

/* ---------- các loại quái ----------
 * hp, d (sát thương), r (bán kính thân), v (tốc độ đuổi), see (tầm nhìn), xu: [ít, nhiều], roi: món rơi -> tỉ lệ (lớn hơn 1 là số lượng),
 * b: vùng sống, mo: hầm mỏ có, w: độ hay gặp, khi: điều kiện (mobs.js), vo: vỏ cứng, fly: bay, big: trùm nhỏ, boss: trùm triệu hồi
 * o: chỗ gặp (sổ tay), t: mẹo
 */
export const QUAI = {
  thach: { n: 'Thạch Nhảy', hp: 24, d: 6, r: 0.42, v: 3, see: 8, xu: [1, 3], roi: { nhot: 0.9 }, b: [1, 8, 5, 14, 7], w: 10, o: 'Đồng Hoa, Rừng Tre, ruộng, Đồi Chè', t: 'Con to bị hạ thì tách thành hai con nhỏ.' },
  nam: { n: 'Nấm Quậy', hp: 34, d: 8, r: 0.4, v: 2.7, see: 8, xu: [1, 4], roi: { '+nam': 0.6, nhot: 0.3 }, b: [2, 3, 12], w: 9, o: 'Rừng Phong, Rừng Thông, Đại Ngàn', t: 'Đứng im giả làm cây nấm, lại gần mới bật dậy.' },
  heo: { n: 'Heo Rừng', hp: 62, d: 14, r: 0.6, v: 3.4, see: 9, xu: [3, 6], roi: { datu: 0.9, nanh: 0.6 }, b: [2, 3, 5, 12], w: 5, o: 'Rừng Phong, Rừng Thông, Rừng Tre, Đại Ngàn', t: 'Cào đất xong là húc thẳng. Né sang bên rồi đánh lại.' },
  soi: { n: 'Sói Xám', hp: 50, d: 12, r: 0.5, v: 4.6, see: 12, xu: [3, 6], roi: { datu: 0.8, nanh: 0.7 }, b: [4, 10], w: 7, dan: 2, o: 'Núi Tuyết, Đồng Băng Giá', t: 'Đi theo đàn. Quay lưng lại với tảng đá cho khỏi bị vây.' },
  cua: { n: 'Cua Đá', hp: 72, d: 12, r: 0.62, v: 2.6, see: 7, xu: [3, 7], roi: { vocung: 0.9, da: 1 }, b: [16, 15, 6], w: 7, vo: 1, o: 'Bãi Biển, Núi Đá Vôi, bờ Hồ Gương', t: 'Vỏ cứng: dùng búa chiến cho nhanh.' },
  bocap: { n: 'Bọ Cạp', hp: 56, d: 13, r: 0.55, v: 3.6, see: 8, xu: [3, 7], roi: { vocung: 0.6, nanh: 0.4 }, b: [9, 13], w: 8, vo: 1, doc: 1, o: 'Đồi Cát, Sa Mạc Đỏ', t: 'Đuôi có độc. Thấy đuôi giương lên thì né.' },
  hoacan: { n: 'Hoa Cắn', hp: 54, d: 11, r: 0.5, v: 0, see: 11, xu: [2, 5], roi: { nhot: 0.7, hoa: 2 }, b: [7, 12, 15], w: 6, doc: 1, o: 'Đầm Lầy, Đại Ngàn, Núi Đá Vôi', t: 'Mọc yên một chỗ, phun hạt độc từ xa. Chạy zích zắc lại gần mà chém.' },
  tilua: { n: 'Tí Lửa', hp: 80, d: 17, r: 0.45, v: 3.2, see: 12, xu: [5, 10], roi: { than: 2, buihon: 0.4, timlua: 0.05 }, b: [11], mo: ['dungnham'], w: 8, o: 'Núi Lửa, Động Dung Nham', t: 'Ném cầu lửa. Vũ khí băng đánh đau gấp rưỡi.' },
  bangtinh: { n: 'Băng Tinh', hp: 78, d: 16, r: 0.5, v: 2.4, see: 12, xu: [5, 10], roi: { pha: 0.6, timbang: 0.05 }, b: [10], mo: ['bang'], w: 7, fly: 1, o: 'Đồng Băng Giá, Hang Băng', t: 'Bắn gai băng ba hướng. Vũ khí lửa đánh đau gấp rưỡi.' },
  doi: { n: 'Dơi Hang', hp: 24, d: 7, r: 0.35, v: 4.4, see: 9, xu: [1, 3], roi: { datu: 0.4, nanh: 0.3 }, mo: ['dongcu', 'bang', 'vang', 'dungnham', 'thachnhu'], w: 8, fly: 1, dan: 2, o: 'Trong các hầm mỏ', t: 'Bay vòng rồi bổ nhào. Cung bắn rất trúng.' },
  boda: { n: 'Bọ Đá', hp: 84, d: 14, r: 0.6, v: 2.8, see: 8, xu: [4, 8], roi: { vocung: 0.8, quang: 0.6, than: 1 }, mo: ['dongcu', 'vang', 'thachnhu'], b: [15], w: 6, vo: 1, o: 'Hầm mỏ, Núi Đá Vôi', t: 'Cuộn tròn lăn tới. Để nó đâm vào vách là choáng.' },
  // có điều kiện mới ra
  matroi: { n: 'Ma Trơi', hp: 32, d: 10, r: 0.35, v: 3, see: 12, xu: [2, 5], roi: { buihon: 0.9 }, b: [7, 12, 8], w: 12, fly: 1, khi: 'dem', o: 'Đầm Lầy, Đại Ngàn, ruộng', t: 'Chỉ hiện ban đêm, trời sáng là tan.' },
  cocsam: { n: 'Cóc Sấm', hp: 150, d: 20, r: 0.85, v: 3, see: 11, xu: [10, 18], roi: { nhot: 3, timsam: 0.35 }, b: [7, 8, 6, 1, 5], w: 6, khi: 'mua', one: 1, o: 'Đầm Lầy, ruộng, Hồ Gương, Đồng Hoa', t: 'Trời mưa mới lên kêu. Nhảy dậm và gọi sét, thấy vòng sáng dưới chân thì chạy.' },
  bunhin: { n: 'Bù Nhìn Ma', hp: 100, d: 16, r: 0.5, v: 3.2, see: 10, xu: [6, 12], roi: { buihon: 0.8, soi: 3, '+lua': 2 }, b: [8, 1], w: 6, khi: 'khuya', o: 'Ruộng Bậc Thang, Đồng Hoa', t: 'Sau 22 giờ đêm bù nhìn mới cựa mình. Gà gáy là đứng im lại.' },
  nguoituyet: { n: 'Người Tuyết', hp: 170, d: 20, r: 0.85, v: 2.6, see: 10, xu: [10, 18], roi: { timbang: 0.3, datu: 2 }, b: [4, 10, 3, 1, 2], w: 5, khi: 'tuyet', one: 1, o: 'Mọi nơi vào mùa đông; Núi Tuyết, Đồng Băng Giá khi tuyết rơi', t: 'Nặn cầu tuyết ném từ xa, lại gần thì nện hai tay.' },
  holy: { n: 'Hồ Ly Chín Đuôi', hp: 460, d: 22, r: 0.7, v: 4.4, see: 15, xu: [40, 70], roi: { buihon: 4, timlua: 1 }, b: [2], w: 30, khi: 'ram', one: 1, big: 1, o: 'Rừng Phong Đỏ', t: 'Đêm trăng tròn, bảy ngày một lần (ngày 7, 14, 21...).' },
  moctinh: { n: 'Mộc Tinh', hp: 520, d: 24, r: 1, v: 2.2, see: 14, xu: [40, 70], roi: { timmoc: 1, go: 14, nhua: 4 }, b: [2, 3, 5, 12], w: 40, khi: 'chat', one: 1, big: 1, o: 'Khu rừng vừa bị chặt nhiều cây', t: 'Chặt 8 cây trong một ngày là rừng nổi giận.' },
  thachnhan: { n: 'Thạch Nhân', hp: 580, d: 26, r: 1.05, v: 2, see: 12, xu: [50, 80], roi: { da: 12, luc: 1, hong: 0.6, kim: 0.4 }, b: [4, 9, 11, 13, 15], mo: ['dongcu', 'bang', 'vang', 'dungnham', 'thachnhu'], w: 40, khi: 'dao', one: 1, big: 1, vo: 1, o: 'Chỗ vừa đào nhiều quặng', t: 'Đập 12 tảng quặng trong một ngày thì đá thức giấc. Phải dùng búa.' },
  // trùm triệu hồi ở đàn tế
  chantinh: { n: 'Chằn Tinh', hp: 1500, d: 28, r: 1.3, v: 3.6, see: 40, xu: [160, 220], roi: { timmoc: 2, nanh: 8, datu: 6 }, boss: 1, bac: 3, o: 'Đàn tế trong Đại Ngàn', t: 'Chỉ gọi được ban đêm. Phun độc thành vũng, quật đuôi quanh mình.' },
  bocapchua: { n: 'Bọ Cạp Chúa', hp: 1700, d: 30, r: 1.5, v: 3.8, see: 40, xu: [180, 240], roi: { timsam: 2, vocung: 10, tvang: 3 }, boss: 1, bac: 3, vo: 1, doc: 1, o: 'Đàn tế trong Sa Mạc Đỏ', t: 'Chui xuống cát rồi trồi lên dưới chân mình.' },
  voibang: { n: 'Voi Băng Ngàn Năm', hp: 2100, d: 34, r: 1.9, v: 3, see: 40, xu: [200, 280], roi: { timbang: 3, tbac: 5, datu: 10 }, boss: 1, bac: 4, o: 'Đàn tế trên Đồng Băng Giá', t: 'Húc rất xa. Né xong nó trượt đà, đó là lúc đánh.' },
  vualua: { n: 'Vua Dung Nham', hp: 2600, d: 38, r: 1.7, v: 2.6, see: 40, xu: [260, 360], roi: { timlua: 3, tvang: 5, kim: 1 }, boss: 1, bac: 5, vo: 1, o: 'Đàn tế dưới chân Núi Lửa', t: 'Mưa đá lửa từ trên trời. Nhìn vòng đỏ dưới đất mà chạy.' },
};
/** Điều kiện xuất hiện, viết cho sổ tay. */
export const KHI = {
  dem: 'Chỉ ban đêm',
  khuya: 'Chỉ từ 22 giờ tới 4 giờ sáng',
  mua: 'Chỉ khi trời mưa',
  tuyet: 'Mùa đông hoặc khi tuyết rơi',
  ram: 'Đêm trăng tròn, bảy ngày một lần',
  chat: 'Sau khi chặt 8 cây trong một ngày',
  dao: 'Sau khi đập 12 tảng quặng trong một ngày',
};

/* ---------- bộ lạc ----------
 * x, z, a: chỗ đóng trại và hướng cổng; lv: cấp (1 dễ nhất); R: bán kính trại; q: quân số [lính, ném đá, thầy mo]
 * c: màu [thân, bụng, vải, sơn]; roi: món riêng rơi ra; bac: bậc đồ trong rương tù trưởng
 */
export const TOC = {
  chuot: { n: 'Tộc Chuột Đồng', tt: 'Trưởng Chuột Vểnh Râu', x: -233, z: -230, a: 0.8, lv: 1, R: 12.5, q: [4, 1, 0], c: ['#a08468', '#e6d2b8', '#c9a04a', '#b5432a'], roi: { '+lua': 1, soi: 1 }, bac: 1, o: 'Đồng Hoa, phía tây bắc thung lũng' },
  coc: { n: 'Tộc Cóc Đầm', tt: 'Trưởng Cóc Cụ', x: 176, z: 314, a: -2.6, lv: 2, R: 13, q: [4, 2, 1], c: ['#7c9a4c', '#e2dca0', '#5a7a5a', '#e0a83a'], roi: { nhot: 1, '+sen': 0.4 }, bac: 2, o: 'Đầm Lầy' },
  ngan: { n: 'Tộc Mặt Nạ', tt: 'Trưởng Mặt Nạ Gỗ Lim', x: -510, z: 150, a: 1.2, lv: 3, R: 14, q: [4, 2, 1], c: ['#6f8a46', '#4f6a34', '#8a5530', '#e2502e'], roi: { buihon: 0.5, go: 2 }, bac: 3, o: 'Đại Ngàn' },
  khi: { n: 'Tộc Khỉ Đá', tt: 'Trưởng Khỉ Lông Bạc', x: 150, z: 450, a: -2.4, lv: 3, R: 14, q: [5, 2, 1], c: ['#8d7a6c', '#e8c4a4', '#6f8f86', '#4fa3b8'], roi: { da: 2, luc: 0.12 }, bac: 3, o: 'Núi Đá Vôi' },
  cat: { n: 'Tộc Kỳ Nhông Cát', tt: 'Trưởng Kỳ Nhông Gai', x: -430, z: 570, a: 2.6, lv: 4, R: 15, q: [5, 2, 1], c: ['#d08a4a', '#f2d8a4', '#8a3f6a', '#3f8f9a'], roi: { kvang: 0.4, vocung: 0.5 }, bac: 4, o: 'Sa Mạc Đỏ' },
  bang: { n: 'Tộc Sói Tuyết', tt: 'Trưởng Sói Bờm Trắng', x: -80, z: -590, a: 0.3, lv: 4, R: 15, q: [5, 2, 1], c: ['#a9b6c6', '#f4f8fc', '#3f5f9a', '#e2502e'], roi: { datu: 1, bac: 0.5 }, bac: 4, o: 'Đồng Băng Giá' },
  lua: { n: 'Tộc Than Hồng', tt: 'Trưởng Than Đỏ Rực', x: -480, z: -230, a: 1.6, lv: 5, R: 15, q: [6, 3, 1], c: ['#4a3a38', '#ff8a3a', '#7a2a22', '#ffd25a'], roi: { than: 2, hong: 0.15, buihon: 0.3 }, bac: 5, o: 'Chân Núi Lửa' },
};
export const TOCK = Object.keys(TOC);
/** Vai trong bộ lạc: nhân máu, nhân sát thương. */
export const VAI = {
  linh: { n: 'Lính', hp: 1, d: 1, r: 0.42, v: 3.5 },
  nem: { n: 'Tay ném đá', hp: 0.75, d: 0.9, r: 0.4, v: 3 },
  thay: { n: 'Thầy mo', hp: 0.9, d: 0.8, r: 0.42, v: 2.6 },
  truong: { n: 'Tù trưởng', hp: 6, d: 1.55, r: 0.8, v: 3.1 },
};
export const tocHp = (lv) => 26 + 24 * lv;
export const tocD = (lv) => 5 + 4 * lv;
/** Mấy ngày thì bộ lạc dựng lại trại sau khi bị đánh tan. */
export const TOCBACK = 2;

/* ---------- đàn tế gọi trùm ---------- */
export const DAN = {
  chantinh: { x: -530, z: -70, a: 0.4, need: { tinvat: 3, nanh: 6 }, dem: 1, n: 'Đàn tế Chằn Tinh' },
  bocapchua: { x: -510, z: 640, a: -0.6, need: { tinvat: 3, vocung: 6 }, n: 'Đàn tế Bọ Cạp Chúa' },
  voibang: { x: 90, z: -550, a: 0.2, need: { tinvat: 4, datu: 8, timbang: 1 }, n: 'Đàn tế Voi Băng' },
  vualua: { x: -560, z: -680, a: 1.1, need: { tinvat: 5, than: 12, timlua: 1 }, n: 'Đàn tế Vua Dung Nham' },
};

/* ---------- rương bí mật ----------
 * Mỗi ngày chỉ vài chỗ có rương (secret.js chọn theo ngày), không mở thì hôm sau biến mất.
 */
export const RUONG = [
  { n: 'Rương gỗ phủ rêu', w: 60, coin: [25, 60], bac: [0, 2], gear: 0.35, res: 2 },
  { n: 'Rương bạc chạm hoa', w: 30, coin: [70, 130], bac: [1, 3], gear: 0.65, res: 3 },
  { n: 'Rương vàng cổ', w: 10, coin: [160, 280], bac: [3, 4], gear: 1, res: 4 },
];
/** Nguyên liệu hay có trong rương theo hạng. */
export const RUONGRES = [
  ['go', 'soi', 'hoa', 'tdong', 'dong', 'nhot', 'datu'],
  ['tdong', 'tsat', 'nanh', 'vocung', 'pha', 'buihon', 'luc'],
  ['tbac', 'tvang', 'hong', 'lam', 'tinvat', 'kim', 'timsam', 'timmoc', 'timlua', 'timbang'],
];
ITEMS.find((o) => o.k == 'vk').ic = IC.vk;
