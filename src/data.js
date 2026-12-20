// Hình biểu tượng SVG và bảng số liệu: giá, thời gian lớn, nhiệm vụ.
/* ---------- icons ---------- */
export const sv = (b) => `<svg viewBox="0 0 40 40" aria-hidden="true">${b}</svg>`;
export const han =
  '<path d="M9 34 27 12" stroke="#9a6235" stroke-width="5" stroke-linecap="round"/><path d="M10 32 26 13" stroke="#c98b50" stroke-width="1.8" stroke-linecap="round"/>';
export const bag = (c, in_) =>
  `<path d="M9 13q11-5 22 0l3 19q-14 7-28 0z" fill="#e0b075"/><path d="M28 12l3 1 3 19q-4 2-8 3z" fill="#c08d54"/><path d="M11 13q-1-6 3-8 6 3 12 0 4 2 3 8-9 4-18 0z" fill="${c}"/>${in_}`;
export const CR = {
  lua: '<path d="M20 34Q18 18 26 8" stroke="#7a9a3a" stroke-width="2.5" fill="none"/><g fill="#f3b732"><ellipse cx="27" cy="8" rx="3" ry="5" transform="rotate(40 27 8)"/><ellipse cx="20" cy="12" rx="3" ry="5" transform="rotate(-30 20 12)"/><ellipse cx="27" cy="16" rx="3" ry="5" transform="rotate(50 27 16)"/><ellipse cx="17" cy="20" rx="3" ry="5" transform="rotate(-35 17 20)"/><ellipse cx="25" cy="24" rx="3" ry="5" transform="rotate(50 25 24)"/></g>',
  bi: '<path d="M19 12q-1-6 5-7" stroke="#5c8a3a" stroke-width="4" fill="none" stroke-linecap="round"/><ellipse cx="12" cy="23" rx="8" ry="10" fill="#e07a1f"/><ellipse cx="28" cy="23" rx="8" ry="10" fill="#cf6415"/><ellipse cx="20" cy="23" rx="8" ry="11" fill="#f7962e"/><ellipse cx="17" cy="19" rx="2" ry="5" fill="#ffc06b"/>',
  bao: '<path d="M5 25q0-15 15-15t15 15q0 9-15 9T5 25z" fill="#fff6e6"/><path d="M5 25q0 9 15 9t15-9q-4 5-15 5T5 25z" fill="#e6cfa8"/><path d="M20 10q-1 6-6 8m6-8q0 6 0 9m0-9q1 6 6 8" stroke="#d8b98a" stroke-width="2" fill="none" stroke-linecap="round"/><circle cx="20" cy="10" r="2.5" fill="#f4662f"/><path d="M8 34q-4-6 3-9 5 4-3 9z" fill="#69a544"/>',
  den: '<path d="M20 2v6m0 24v6" stroke="#c98a1c" stroke-width="2.5"/><ellipse cx="20" cy="20" rx="14" ry="12" fill="#e23d2e"/><ellipse cx="20" cy="20" rx="8" ry="12" fill="#ff6a45"/><ellipse cx="20" cy="20" rx="2.5" ry="12" fill="#ffb07a"/><rect x="13" y="6" width="14" height="4" rx="2" fill="#f6bd3a"/><rect x="13" y="30" width="14" height="4" rx="2" fill="#f6bd3a"/>',
  trung:
    '<path d="M20 5q12 12 10 21a10 9 0 0 1-20 0Q8 17 20 5z" fill="#ffe3c2"/><path d="M28 18q4 14-8 17 9-5 8-17z" fill="#e8bd8f"/>',
};
export const IC = {
  // mảnh nhà tự ghép
  g_mong: sv('<path d="M4 18 20 11l16 7-16 8z" fill="#d6a060"/><path d="M4 18v6l16 8v-6zM36 18v6l-16 8v-6z" fill="#8a5530"/><path d="M12 14.5l16 8M20 11l16 7M9 20.5l16-8" stroke="#a5683a" stroke-width="1.2" fill="none"/>'),
  g_cot: sv('<path d="M15 5h10v4H15zM14 32h12v4H14z" fill="#9a958c"/><path d="M16 9h8v23h-8z" fill="#b5763f"/><path d="M18.5 9v23M21.5 9v23" stroke="#8a5530" stroke-width="1"/>'),
  g_tuong: sv('<path d="M5 7h30v26H5z" fill="#c98b50"/><path d="M5 13.5h30M5 20h30M5 26.5h30" stroke="#8a5530" stroke-width="1.6"/><path d="M4 5h32v4H4zM4 5h4v29H4zM32 5h4v29h-4z" fill="#7c4a28"/>'),
  g_cuaso: sv('<path d="M5 7h30v26H5z" fill="#c98b50"/><path d="M5 13.5h30M5 20h30M5 26.5h30" stroke="#8a5530" stroke-width="1.6"/><path d="M4 5h32v4H4zM4 5h4v29H4zM32 5h4v29h-4z" fill="#7c4a28"/><path d="M13 13h14v13H13z" fill="#bfe3ee"/><path d="M12 12h16v15H12zm2.5 2.5v10h11v-10z" fill="#5e3820"/><path d="M20 13v13M13 19.5h14" stroke="#5e3820" stroke-width="1.6"/>'),
  g_cua: sv('<path d="M5 7h30v26H5z" fill="#c98b50"/><path d="M5 13.5h30M5 20h30M5 26.5h30" stroke="#8a5530" stroke-width="1.6"/><path d="M4 5h32v4H4zM4 5h4v29H4zM32 5h4v29h-4z" fill="#7c4a28"/><path d="M12.5 11h15v23h-15z" fill="#5e3820"/><path d="M14.5 13h11v21h-11z" fill="#a5683a"/><circle cx="23" cy="24" r="1.4" fill="#ffd36a"/>'),
  g_san: sv('<path d="M3 17 20 10l17 7-17 8z" fill="#d6a060"/><path d="M3 17v3l17 8v-3zM37 17v3l-17 8v-3z" fill="#8a5530"/><path d="M8.7 14.7l17 8M14.3 12.3l17 8" stroke="#a5683a" stroke-width="1.2"/><path d="M8 23v9M20 28v8M32 23v9" stroke="#7c4a28" stroke-width="2.5"/>'),
  g_thang: sv('<path d="M6 34v-7h7v-6h7v-6h7V9h7v25z" fill="#c98b50"/><path d="M5 25.5h8v2.5H5zM12 19.5h8V22h-8zM19 13.5h8V16h-8zM26 7.5h9V10h-9z" fill="#7c4a28"/>'),
  g_mai: sv('<path d="M3 27 20 8l17 19z" fill="#c4563c"/><path d="M8 21.5h24M12.5 16.5h15M16.5 12h7" stroke="#8f3a28" stroke-width="1.6"/><path d="M2 26h36v4H2z" fill="#7c4a28"/>'),
  g_lancan: sv('<path d="M4 12h32v4H4zM4 28h32v3H4z" fill="#8a5530"/><path d="M6 10h4v24H6zM30 10h4v24h-4z" fill="#7c4a28"/><path d="M14 16v12M20 16v12M26 16v12" stroke="#c98b50" stroke-width="2.6"/>'),
  g_do: sv('<path d="M10 31 24 14l3.5 3L13.5 34z" fill="#8a5530"/><path d="M18 8l14 11-3.5 4.5L14.5 12.5z" fill="#8f8b86"/><path d="M6 8l6 6M12 8l-6 6" stroke="#f4662f" stroke-width="3" stroke-linecap="round"/>'),
  ...Object.fromEntries(Object.entries(CR).map(([k, v]) => [k, sv(v)])),
  hoe: sv(
    han +
      '<path d="M22 10 28 5l5 4-5 6z" fill="#6f8598"/><path d="M27 7l9 10-3 11-9-12z" fill="#8fa3b5"/><path d="M36 17l-3 11-3-4 3-9z" fill="#e2ebf1"/>',
  ),
  can: sv(
    '<path d="M28 16q9-2 8 6t-9 7" stroke="#3f86ad" stroke-width="3.5" fill="none"/><path d="M11 15h18l2 19H10z" fill="#5fb0d6"/><path d="M24 15h5l2 19h-6z" fill="#3f86ad"/><path d="M11 24 3 12l5-2 5 8z" fill="#5fb0d6"/><path d="M1 13l8-6 2 3-8 6z" fill="#f6bd3a"/><ellipse cx="20" cy="15" rx="9" ry="3" fill="#2d6485"/>',
  ),
  axe: sv(
    '<path d="M30 35 14 8" stroke="#b5432a" stroke-width="5" stroke-linecap="round"/><path d="M30 33 16 9" stroke="#e2704a" stroke-width="1.8" stroke-linecap="round"/><path d="M12 7l8-4 7 12-8 4Q9 18 4 25 1 13 12 7z" fill="#8fa3b5"/><path d="M4 25Q1 13 11 7q-5 8-3 14z" fill="#eef4f8"/>',
  ),
  path: sv(
    '<rect x="4" y="5" width="15" height="13" rx="4" fill="#a8a49c"/><rect x="21" y="4" width="15" height="17" rx="5" fill="#c0bbb0"/><rect x="4" y="20" width="15" height="16" rx="5" fill="#c0bbb0"/><rect x="21" y="23" width="15" height="13" rx="4" fill="#a8a49c"/>',
  ),
  fence: sv(
    '<path d="M2 16h36v4H2zm0 10h36v4H2z" fill="#b9793f"/><path d="M7 8q3-5 6 0v28H7zm20 0q3-5 6 0v28h-6z" fill="#d89a5a"/><path d="M11 8h2v28h-2zm20 0h2v28h-2z" fill="#9a6235"/>',
  ),
  pick: sv(
    han +
      '<path d="M13 9Q27 1 38 15l-3 2Q27 8 15 12z" fill="#8fa3b5"/><path d="M14 9Q27 2 37 14" stroke="#e2ebf1" stroke-width="1.4" fill="none"/>',
  ),
  fire: sv(
    '<path d="M6 34 34 27M6 27l28 7" stroke="#7c4a28" stroke-width="5" stroke-linecap="round"/><path d="M20 3q11 10 7 21-7 5-14 0-4-11 7-21z" fill="#f4662f"/><path d="M20 12q6 6 3 12-3 2-6 0-2-6 3-12z" fill="#ffc94a"/>',
  ),
  tent: sv(
    '<path d="M20 4 2 35h36z" fill="#e2502e"/><path d="M20 4 2 35h10z" fill="#b8391f"/><path d="M20 15l-6 20h12z" fill="#5e2416"/><path d="M20 2v5" stroke="#7c4a28" stroke-width="2.5"/>',
  ),
  go: sv(
    '<rect x="3" y="13" width="30" height="15" rx="7.5" fill="#9a6235"/><ellipse cx="32" cy="20.5" rx="6" ry="7.5" fill="#e0b075"/><ellipse cx="32" cy="20.5" rx="3" ry="3.8" fill="#c98b50"/><path d="M8 17h14M10 23h16" stroke="#7c4a28" stroke-width="1.5"/>',
  ),
  da: sv('<path d="M5 31 9 15l13-7 12 8 2 15z" fill="#9a958c"/><path d="M9 15l13-7 12 8-12 3z" fill="#c3bdb0"/><path d="M22 19v12" stroke="#837f7a" stroke-width="1.5"/>'),
  book: sv(
    '<path d="M4 8q8-3 16 1v26q-8-4-16-1z" fill="#e2502e"/><path d="M36 8q-8-3-16 1v26q8-4 16-1z" fill="#c3440f"/><path d="M7 12q6-2 11 1M7 17q6-2 11 1M23 13q5-3 10-1M23 18q5-3 10-1" stroke="#ffd8a8" stroke-width="1.5" fill="none"/>',
  ),
  dau: sv(
    '<ellipse cx="20" cy="27" rx="15" ry="9" fill="#4f8a3a"/><circle cx="13" cy="21" r="5" fill="#d8243a"/><circle cx="23" cy="18" r="5" fill="#e03a4a"/><circle cx="28" cy="25" r="5" fill="#b81c30"/><circle cx="18" cy="27" r="4.5" fill="#d8243a"/><circle cx="12" cy="19" r="1.4" fill="#fff8"/><circle cx="22" cy="16" r="1.4" fill="#fff8"/>',
  ),
  nam: sv(
    '<path d="M16 22h8l2 13h-12z" fill="#f3e6cc"/><path d="M3 23Q5 6 20 6t17 17z" fill="#cf3a25"/><circle cx="13" cy="15" r="2.5" fill="#fff6e6"/><circle cx="24" cy="11" r="2" fill="#fff6e6"/><circle cx="29" cy="18" r="2.2" fill="#fff6e6"/>',
  ),
  thong: sv(
    '<ellipse cx="20" cy="21" rx="10" ry="15" fill="#6b4029"/><path d="M11 13q9 4 18 0M10 20q10 5 20 0M11 27q9 5 18 0M14 33q6 3 12 0" stroke="#c98b50" stroke-width="2.5" fill="none"/><path d="M20 6V2" stroke="#5c8a3a" stroke-width="3"/>',
  ),
  tuyet: sv(
    '<g fill="#fff" stroke="#c9d6df" stroke-width="1">' +
      [0, 40, 80, 120, 160, 200, 240, 280, 320].map((a) => `<ellipse cx="20" cy="10" rx="3.5" ry="8" transform="rotate(${a} 20 20)"/>`).join('') +
      '</g><circle cx="20" cy="20" r="4.5" fill="#f3c23a"/>',
  ),
  mang: sv(
    '<path d="M20 3 9 36h22z" fill="#a88a4a"/><path d="M20 3l-6 18 6 3 6-3z" fill="#7a8a3a"/><path d="M12 28q8 3 16 0M14 20q6 3 12 0" stroke="#7a5a2a" stroke-width="2" fill="none"/>',
  ),
  so: sv(
    '<path d="M20 34 4 14q16-12 32 0z" fill="#f3cbb8"/><path d="M20 34 9 9M20 34V5M20 34 31 9M20 34 4 14M20 34l16-20" stroke="#d99a86" stroke-width="1.6"/><ellipse cx="20" cy="34" rx="5" ry="2.5" fill="#e8a894"/>',
  ),
  sen: sv(
    '<ellipse cx="20" cy="31" rx="17" ry="5" fill="#4f8f4a"/><path d="M20 4q8 10 0 24-8-14 0-24z" fill="#f3a0c0"/><path d="M8 12q12 4 12 16Q8 26 8 12zM32 12q-12 4-12 16 12-2 12-16z" fill="#f07aa8"/>',
  ),
  rau: sv(
    '<g fill="#6aa84f" stroke="#4f8a3a" stroke-width="1.2"><circle cx="13" cy="15" r="8"/><circle cx="27" cy="15" r="8"/><circle cx="20" cy="26" r="9"/></g><path d="M20 26V38M13 15l7 11M27 15l-7 11" stroke="#3d6b2c" stroke-width="1.5"/>',
  ),
  xr: sv(
    '<ellipse cx="17" cy="25" rx="10" ry="12" fill="#5c9248"/><ellipse cx="27" cy="12" rx="6" ry="8" fill="#c8264e"/><ellipse cx="11" cy="11" rx="5" ry="7" fill="#e03a62"/><circle cx="14" cy="22" r="1" fill="#e9f5d0"/><circle cx="20" cy="28" r="1" fill="#e9f5d0"/>',
  ),
  rod: sv(
    '<path d="M6 36 30 4" stroke="#9a6235" stroke-width="3.5" stroke-linecap="round"/><path d="M30 4q6 14 4 24" stroke="#e8eef4" stroke-width="1.2" fill="none"/><circle cx="34" cy="30" r="3.2" fill="#e2502e"/><circle cx="12" cy="28" r="4" fill="#5e3820"/>',
  ),
  ca: sv(
    '<path d="M5 20q12-12 24 0-12 12-24 0z" fill="#7fb3c9"/><path d="M28 20l9-7v14z" fill="#5f93ad"/><path d="M8 20q10-5 20 0" stroke="#bfe0ea" stroke-width="2" fill="none"/><circle cx="11" cy="18" r="1.8" fill="#22334d"/>',
  ),
  mon: sv(
    '<ellipse cx="20" cy="27" rx="17" ry="7" fill="#e8dcc8"/><ellipse cx="20" cy="25" rx="14" ry="5" fill="#fff8ec"/><path d="M10 24q4-9 10-6 7-5 11 5" fill="#e0902f"/><path d="M15 13q-2-4 1-7M21 12q-2-4 1-7M27 13q-2-4 1-7" stroke="#fff" stroke-width="1.8" fill="none" opacity=".8"/>',
  ),
  lamp: sv(
    '<path d="M9 38V6h17" stroke="#9a6235" stroke-width="4" fill="none" stroke-linecap="round"/><g transform="translate(13 5) scale(.66)">' +
      CR.den +
      '</g>',
  ),
};

// Biểu tượng cho nguyên liệu, công trình, thú nuôi, quần áo
Object.assign(IC, {
  ban: sv('<path d="M5 16h30v5H5z" fill="#c98b50"/><path d="M8 21h4v13H8zM28 21h4v13h-4z" fill="#8a5530"/><path d="M11 9l7 5-2 2-7-5z" fill="#9a958c"/><path d="M22 10h9v4h-9z" fill="#5e3820"/>'),
  nhatre: sv('<path d="M8 22h24v8H8z" fill="#c9b26a"/><path d="M10 30v6M30 30v6M20 30v6" stroke="#8a6a35" stroke-width="2.5"/><path d="M3 23 20 8l17 15z" fill="#d8b36a"/><path d="M17 24h6v6h-6z" fill="#6b4a25"/>'),
  nhada: sv('<path d="M7 18h26v17H7z" fill="#a9a49b"/><path d="M7 24h26M7 30h26M14 18v6M24 24v6M18 30v5" stroke="#7f7a72" stroke-width="1.4"/><path d="M3 20 20 6l17 14z" fill="#6f8f9f"/><path d="M17 26h6v9h-6z" fill="#5e3820"/>'),
  nhachua: sv('<path d="M20 4 3 36h34z" fill="#8a5530"/><path d="M20 10 9 34h22z" fill="#c98b50"/><path d="M17 26h6v8h-6z" fill="#5e3820"/><circle cx="20" cy="19" r="3" fill="#ffd36a"/>'),
  nhanam: sv('<path d="M10 22h20v14H10z" fill="#f3e3c3"/><path d="M3 23q2-17 17-17t17 17z" fill="#e2502e"/><circle cx="12" cy="15" r="2.6" fill="#fff"/><circle cx="24" cy="11" r="2" fill="#fff"/><circle cx="30" cy="18" r="2.2" fill="#fff"/><path d="M17 27h6v9h-6z" fill="#8a5530"/>'),
  nhatron: sv('<path d="M9 21h22v15H9z" fill="#d9c39a"/><path d="M3 23 20 3l17 20z" fill="#d8b36a"/><path d="M17 27h6v9h-6z" fill="#5e3820"/><circle cx="12.5" cy="27" r="2.2" fill="#ffd36a"/><circle cx="27.5" cy="27" r="2.2" fill="#ffd36a"/>'),
  nhaL: sv('<path d="M3 20h22v16H3z" fill="#e8d6b0"/><path d="M22 14h15v22H22z" fill="#d8c49c"/><path d="M1 21 14 10l13 11z" fill="#4f7a5a"/><path d="M20 15 29.5 5 39 15z" fill="#3f6a4c"/><path d="M11 27h6v9h-6z" fill="#6b3a1e"/><path d="M27 20h5v5h-5z" fill="#ffd36a"/>'),
  nhathap: sv('<path d="M12 20h16v16H12z" fill="#a39e95"/><path d="M13 11h14v10H13z" fill="#c98b50"/><path d="M10 12 20 0l10 12z" fill="#3f6e8f"/><path d="M17 28h6v8h-6z" fill="#5e3820"/><path d="M18 14h4v4h-4z" fill="#ffd36a"/><path d="M9 20h22" stroke="#6b4226" stroke-width="2"/>'),
  nhacoi: sv('<path d="M14 15h12l3 21H11z" fill="#efe3c8"/><path d="M12 16 20 7l8 9z" fill="#8a3a24"/><path d="M20 13 6 4M20 13l14-9M20 13 8 26M20 13l12 13" stroke="#8a5530" stroke-width="2.5"/><circle cx="20" cy="13" r="2.4" fill="#5e3820"/><path d="M17 29h6v7h-6z" fill="#5e3820"/>'),
  nharong: sv('<path d="M8 25h24v4H8z" fill="#a5823f"/><path d="M11 20h18v6H11z" fill="#d0b874"/><path d="M5 22 20 1l15 21z" fill="#b48a4a"/><path d="M14 12h12M12 16h16" stroke="#6b4a25" stroke-width="1.5"/><path d="M10 29v7M30 29v7M17 29l-2 7M23 29l2 7" stroke="#6b4a25" stroke-width="2"/>'),
  nha2tang: sv('<path d="M7 24h26v12H7z" fill="#c9b59a"/><path d="M6 13h28v11H6z" fill="#b5763f"/><path d="M3 14 20 3l17 11z" fill="#5a6f8f"/><path d="M17 28h6v8h-6z" fill="#6b3a1e"/><path d="M10 16h5v5h-5zM25 16h5v5h-5zM10 27h5v5h-5zM25 27h5v5h-5z" fill="#ffd36a"/><path d="M13 24h14" stroke="#6b4226" stroke-width="2"/>'),
  nhaba: sv('<path d="M3 35h34v2H3z" fill="#a39e95"/><path d="M6 21h28v14H6z" fill="#6b3a22"/><path d="M8 24h7v10H8zM16.5 24h7v10h-7zM25 24h7v10h-7z" fill="#ffd9a0"/><path d="M1 21q4 1 6-3l13-9 13 9q2 4 6 3l-1 2H2z" fill="#a8392a"/><circle cx="20" cy="8" r="2" fill="#f6bd3a"/>'),
  nhangoi: sv('<path d="M6 19h28v17H6z" fill="#efe3c8"/><path d="M2 21 20 6l18 15z" fill="#c4452c"/><path d="M5 21h30" stroke="#8f2f1f" stroke-width="2"/><path d="M17 27h6v9h-6z" fill="#5e3820"/><path d="M9 24h5v5H9zM26 24h5v5h-5z" fill="#ffd36a"/>'),
  f_giuong: sv('<path d="M5 20h30v10H5z" fill="#c98b50"/><path d="M5 13h6v21H5zM29 20h6v14h-6z" fill="#8a5530"/><path d="M11 16h24v6H11z" fill="#f2f0ea"/><path d="M17 18h18v6H17z" fill="#6cb0e0"/>'),
  f_ban: sv('<path d="M4 15h32v5H4z" fill="#c98b50"/><path d="M7 20h4v14H7zM29 20h4v14h-4z" fill="#8a5530"/>'),
  f_ghe: sv('<path d="M10 17h20v5H10z" fill="#c98b50"/><path d="M12 22h4v12h-4zM24 22h4v12h-4z" fill="#8a5530"/>'),
  f_tu: sv('<path d="M9 5h22v31H9z" fill="#a5683a"/><path d="M20 7v27" stroke="#5e3820" stroke-width="1.5"/><circle cx="18" cy="20" r="1.4" fill="#f6bd3a"/><circle cx="22" cy="20" r="1.4" fill="#f6bd3a"/>'),
  f_ke: sv('<path d="M6 5h28v31H6z" fill="#8a5530"/><path d="M8 7h24v8H8zM8 17h24v8H8zM8 27h24v7H8z" fill="#5e3820"/><path d="M10 8h3v7h-3zM14 9h3v6h-3zM18 18h3v7h-3zM24 28h3v6h-3z" fill="#e2502e"/><path d="M22 8h3v7h-3zM12 18h3v7h-3zM10 28h4v6h-4z" fill="#4f9fd0"/>'),
  f_tham: sv('<ellipse cx="20" cy="24" rx="17" ry="10" fill="#e8945a"/><ellipse cx="20" cy="24" rx="11" ry="6" fill="#f6d28a"/><ellipse cx="20" cy="24" rx="5" ry="2.6" fill="#c4452c"/>'),
  f_cay: sv('<path d="M13 25h14l-2 11H15z" fill="#b8735a"/><path d="M20 25C10 18 8 9 12 6c3 6 6 10 8 19zM20 25c10-7 12-16 8-19-3 6-6 10-8 19z" fill="#5fae4a"/><path d="M20 25c0-9 1-15 0-21" stroke="#3f7d33" stroke-width="2"/>'),
  f_den: sv('<path d="M19 22h2v14h-2z" fill="#5e3820"/><ellipse cx="20" cy="14" rx="8" ry="9" fill="#f4662f"/><ellipse cx="20" cy="14" rx="4" ry="6" fill="#ffd36a"/><path d="M14 33h12v3H14z" fill="#5e3820"/>'),
  f_sofa: sv('<path d="M4 18h32v12H4z" fill="#6cb0e0"/><path d="M7 12h26v8H7z" fill="#8cc6ea"/><path d="M3 17h6v14H3zM31 17h6v14h-6z" fill="#4f8fbf"/><path d="M6 31h3v4H6zM31 31h3v4h-3z" fill="#5e3820"/>'),
  f_bep: sv('<path d="M5 16h30v19H5z" fill="#a9a49b"/><path d="M13 23h14v12H13z" fill="#3b2115"/><path d="M17 33q3-8 6 0z" fill="#ffb03a"/><ellipse cx="20" cy="13" rx="8" ry="4" fill="#3a3a46"/>'),
  f_binh: sv('<path d="M15 24q-4 12 5 12t5-12z" fill="#4f9fd0"/><circle cx="14" cy="12" r="4" fill="#f07aa8"/><circle cx="22" cy="9" r="4" fill="#ffd257"/><circle cx="27" cy="15" r="3.5" fill="#e2502e"/><path d="M20 24V12M17 24l-3-10M23 24l4-8" stroke="#5fae4a" stroke-width="2"/>'),
  f_dongho: sv('<path d="M13 4h14v32H13z" fill="#8a5530"/><circle cx="20" cy="12" r="5" fill="#f6f1e4"/><path d="M20 12V9M20 12h2" stroke="#3b2115" stroke-width="1.4"/><path d="M20 19v10" stroke="#f6bd3a" stroke-width="1.5"/><circle cx="20" cy="30" r="2.4" fill="#f6bd3a"/>'),
  f_ruong: sv('<path d="M6 18h28v16H6z" fill="#a5683a"/><path d="M6 18q14-14 28 0z" fill="#c98b50"/><path d="M6 18h28M19 14h2v10h-2z" stroke="#5e3820" stroke-width="2"/><path d="M18 21h4v4h-4z" fill="#f6bd3a"/>'),
  trung: sv(CR.trung),
  lua: sv(CR.lua),
  bi: sv(CR.bi),
  bao: sv(CR.bao),
  den: sv(CR.den),
  tre: sv('<g stroke-linecap="round"><path d="M12 36V4" stroke="#7a9a3a" stroke-width="6"/><path d="M24 36V8" stroke="#8fb04a" stroke-width="6"/><path d="M9 14h6M9 25h6M21 17h6M21 28h6" stroke="#5c7a2a" stroke-width="2"/></g><path d="M24 8q8-3 10 2-6 2-10-2z" fill="#6bae49"/>'),
  soi: sv('<g stroke="#9ab84a" stroke-width="2.6" stroke-linecap="round" fill="none"><path d="M20 36Q18 18 10 6"/><path d="M20 36Q21 16 20 4"/><path d="M20 36Q23 18 31 7"/><path d="M20 36Q16 24 6 18"/><path d="M20 36Q25 24 35 19"/></g><path d="M13 30h14" stroke="#d6a659" stroke-width="4" stroke-linecap="round"/>'),
  set: sv('<path d="M5 30q2-12 15-13 13 1 15 13-15 6-30 0z" fill="#b8735a"/><path d="M9 26q5-6 11-6" stroke="#d99a7e" stroke-width="2.5" fill="none" stroke-linecap="round"/>'),
  cat: sv('<path d="M3 32q8-16 17-17 9 1 17 17z" fill="#ecc98a"/><g fill="#c9a060"><circle cx="15" cy="26" r="1.2"/><circle cx="22" cy="22" r="1.2"/><circle cx="26" cy="28" r="1.2"/></g>'),
  nhua: sv('<path d="M20 4q11 14 10 22a10 10 0 0 1-20 0Q9 18 20 4z" fill="#e8a23a"/><path d="M16 18q-2 6 1 10" stroke="#ffd98a" stroke-width="3" fill="none" stroke-linecap="round"/>'),
  quang: sv('<path d="M5 30 10 13l12-6 12 9 1 15z" fill="#7d7974"/><path d="M13 20l5-3 2 5-5 2z M24 15l4 2-1 4-4-1z M22 25l5 1-1 4z" fill="#c8693a"/><circle cx="29" cy="12" r="1.5" fill="#fff"/>'),
  hoa: sv('<path d="M20 36V20" stroke="#5c8a3a" stroke-width="2.5"/><g fill="#f07aa8"><circle cx="20" cy="10" r="5"/><circle cx="13" cy="15" r="5"/><circle cx="27" cy="15" r="5"/><circle cx="16" cy="22" r="5"/><circle cx="24" cy="22" r="5"/></g><circle cx="20" cy="17" r="4" fill="#f6bd3a"/>'),
  sua: sv('<path d="M13 9h14l2 6v19H11V15z" fill="#f4f6fb"/><path d="M13 9h14v-4H13z" fill="#5fb0d6"/><path d="M11 19h18v8H11z" fill="#5fb0d6"/><circle cx="20" cy="23" r="2.5" fill="#fff"/>'),
  long: sv('<g fill="#f7f1e4"><circle cx="13" cy="22" r="8"/><circle cx="22" cy="16" r="9"/><circle cx="27" cy="25" r="8"/><circle cx="18" cy="28" r="7"/></g><path d="M16 18q4-3 8 0" stroke="#e2d6c0" stroke-width="2" fill="none"/>'),
  bot: sv(bag('#f4efe4', '<path d="M14 24h12" stroke="#c9a060" stroke-width="2"/>')),
  moi: sv('<path d="M8 28q6-14 18-12 8 2 6 8-12 0-24 4z" fill="#e88aa8"/><circle cx="27" cy="19" r="1.6" fill="#3b2115"/>'),
  phan: sv(bag('#7a4526', '<path d="M13 24q7 4 14 0" stroke="#6fae5a" stroke-width="3" fill="none"/>')),
  ghe: sv('<path d="M8 20h24v4H8z" fill="#c98b50"/><path d="M10 24v10M30 24v10M10 8v12M30 8v12" stroke="#8a5530" stroke-width="3"/><path d="M9 9h22v5H9z" fill="#b5763f"/>'),
  chau: sv('<path d="M11 22h18l-3 13H14z" fill="#c8693a"/><path d="M10 20h20v4H10z" fill="#a85530"/><g fill="#f07aa8"><circle cx="15" cy="13" r="4"/><circle cx="25" cy="13" r="4"/><circle cx="20" cy="8" r="4"/></g><circle cx="20" cy="13" r="3" fill="#f6bd3a"/>'),
  bu: sv('<path d="M20 12v24M8 18h24" stroke="#8a5530" stroke-width="3"/><path d="M12 16h16l-2 12H14z" fill="#2f5583"/><circle cx="20" cy="10" r="5" fill="#e0b075"/><path d="M9 9l11-6 11 6z" fill="#efd08c"/>'),
  gieng: sv('<path d="M8 22h24v12H8z" fill="#9a958c"/><path d="M8 22h24" stroke="#c3bdb0" stroke-width="3"/><path d="M11 22V8M29 22V8" stroke="#8a5530" stroke-width="3"/><path d="M6 10l14-6 14 6z" fill="#b5763f"/><path d="M20 10v6" stroke="#5e3820" stroke-width="1.5"/><path d="M17 16h6v4h-6z" fill="#5fb0d6"/>'),
  nhacho: sv('<path d="M7 18 20 7l13 11v16H7z" fill="#c98b50"/><path d="M4 19 20 5l16 14" stroke="#e2502e" stroke-width="4" fill="none" stroke-linecap="round"/><path d="M15 34v-8a5 5 0 0 1 10 0v8z" fill="#3b2115"/>'),
  lo: sv('<path d="M6 34q0-24 14-24t14 24z" fill="#b8735a"/><path d="M13 34q0-12 7-12t7 12z" fill="#3b2115"/><path d="M16 34q0-6 4-7 4 1 4 7z" fill="#ff8a3c"/><path d="M24 12V5h5v9" fill="#9a958c"/>'),
  chuong: sv('<path d="M6 18 20 7l14 11v16H6z" fill="#e0b075"/><path d="M3 19 20 5l17 14" stroke="#c8693a" stroke-width="4" fill="none" stroke-linecap="round"/><path d="M15 34v-9h10v9z" fill="#5e3820"/><path d="M15 25l-5 9h20l-5-9" fill="none" stroke="#8a5530" stroke-width="1.5"/>'),
  trai: sv('<path d="M4 16l8-8h16l8 8v18H4z" fill="#c8483a"/><path d="M4 16l8-8h16l8 8" stroke="#f4efe4" stroke-width="2.5" fill="none"/><path d="M13 34V21h14v13z" fill="#f4efe4"/><path d="M13 21l14 13M27 21 13 34" stroke="#c8483a" stroke-width="2"/>'),
  nha: sv('<path d="M7 18h26v16H7z" fill="#b5763f"/><path d="M3 20 20 5l17 15z" fill="#efd08c"/><path d="M17 34v-9h6v9z" fill="#5e3820"/><path d="M10 23h5v5h-5zM25 23h5v5h-5z" fill="#ffd36a"/><path d="M27 10V4h4v9" fill="#9a958c"/>'),
  ga: sv('<ellipse cx="20" cy="24" rx="11" ry="9" fill="#fff4e0"/><circle cx="27" cy="13" r="6" fill="#fff4e0"/><path d="M33 13l5 2-5 2z" fill="#f6bd3a"/><path d="M25 7q2-4 4 0 2-3 3 1" fill="#e2502e"/><circle cx="28" cy="12" r="1.3" fill="#23160f"/>'),
  bo: sv('<ellipse cx="20" cy="22" rx="14" ry="11" fill="#f4efe4"/><ellipse cx="13" cy="19" rx="5" ry="4" fill="#5e3820"/><ellipse cx="20" cy="29" rx="8" ry="5" fill="#f2b6b0"/><circle cx="15" cy="22" r="2" fill="#23160f"/><circle cx="25" cy="22" r="2" fill="#23160f"/><path d="M8 12q-4-4 0-6M32 12q4-4 0-6" stroke="#e9c987" stroke-width="3" fill="none"/>'),
  cuu: sv('<g fill="#fbf6ec"><circle cx="11" cy="20" r="7"/><circle cx="20" cy="14" r="8"/><circle cx="29" cy="20" r="7"/><circle cx="20" cy="26" r="8"/></g><ellipse cx="20" cy="23" rx="6" ry="7" fill="#6b4a3a"/><circle cx="17.5" cy="22" r="1.5" fill="#fff"/><circle cx="22.5" cy="22" r="1.5" fill="#fff"/>'),
  cho: sv('<ellipse cx="20" cy="22" rx="12" ry="11" fill="#d9a066"/><ellipse cx="9" cy="16" rx="4" ry="8" fill="#8a5a34" transform="rotate(20 9 16)"/><ellipse cx="31" cy="16" rx="4" ry="8" fill="#8a5a34" transform="rotate(-20 31 16)"/><ellipse cx="20" cy="27" rx="6" ry="5" fill="#fff4e2"/><circle cx="15" cy="20" r="2" fill="#23160f"/><circle cx="25" cy="20" r="2" fill="#23160f"/><ellipse cx="20" cy="25" rx="2.5" ry="1.8" fill="#23160f"/>'),
  meo: sv('<path d="M8 8l7 8M32 8l-7 8" stroke="#f0a25a" stroke-width="7" stroke-linecap="round"/><ellipse cx="20" cy="23" rx="13" ry="11" fill="#f0a25a"/><ellipse cx="20" cy="27" rx="6" ry="4" fill="#fff1dc"/><circle cx="15" cy="21" r="2" fill="#23160f"/><circle cx="25" cy="21" r="2" fill="#23160f"/><path d="M18 25l2 1.5 2-1.5" stroke="#c46e2e" stroke-width="1.5" fill="#f2a0a0"/>'),
  ao: sv('<path d="M13 6l-9 6 4 7 4-2v17h16V17l4 2 4-7-9-6q-3 4-7 4t-7-4z" fill="#2f5583"/><path d="M20 10v24" stroke="#e9c987" stroke-width="1.5"/>'),
  non: sv('<path d="M3 26 20 8l17 18z" fill="#efd08c"/><path d="M3 26h34" stroke="#b98a48" stroke-width="2.5"/><path d="M12 26q8 10 16 0" stroke="#c43d63" stroke-width="1.5" fill="none"/>'),
  phu: sv('<path d="M8 12q12 10 24 0" stroke="#e2502e" stroke-width="7" fill="none" stroke-linecap="round"/><path d="M26 16l3 16-6-2z" fill="#e2502e"/>'),
  noi: sv('<path d="M5 18q15-14 30 0-15 14-30 0z" fill="#fff3d9"/><path d="M14 28l-4 8 10-6z" fill="#fff3d9"/><circle cx="13" cy="18" r="2" fill="#22334d"/><circle cx="20" cy="18" r="2" fill="#22334d"/><circle cx="27" cy="18" r="2" fill="#22334d"/>'),
  qua: sv('<path d="M7 17h26v17H7z" fill="#e2502e"/><path d="M5 12h30v6H5z" fill="#f4662f"/><path d="M18 12h4v22h-4z" fill="#f6bd3a"/><path d="M20 12q-8-10-10-4t10 4q8-10 10-4t-10 4z" fill="#f6bd3a"/>'),
  so: IC.so,
  xu: sv('<circle cx="20" cy="20" r="16" fill="#f6bd3a"/><circle cx="20" cy="20" r="12" fill="none" stroke="#d9952a" stroke-width="2"/><path d="M15 15h10v10H15z" fill="#b87512"/>'),
  thu: sv('<path d="M4 9h32v23H4z" fill="#e0b075"/><path d="M4 9h32L20 23z" fill="#f2cf96"/><path d="M4 9l16 14L36 9" stroke="#a5683a" stroke-width="2.2" fill="none"/><circle cx="20" cy="22" r="4.8" fill="#e2502e"/>'),
  cho_p: sv('<path d="M4 17h32l-3-11H7z" fill="#e2502e"/><path d="M11 6h5l-1 11H9.5zM23 6h5l2.5 11H25z" fill="#fff3d9"/><path d="M7 17v18M33 17v18" stroke="#b99a5a" stroke-width="3"/><path d="M6 24h28v5H6z" fill="#b5763f"/><g fill="#f6bd3a"><circle cx="14" cy="22" r="2.6"/><circle cx="20" cy="22" r="2.6"/><circle cx="26" cy="22" r="2.6"/></g>'),
  f_sao: sv('<path d="M20 3l4.6 10.4 11.4 1-8.6 7.5 2.6 11.100L20 27l-10 6 2.6-11.100L4 14.400l11.4-1z" fill="#ff5a4a" stroke="#f6bd3a" stroke-width="1.8"/><circle cx="20" cy="18.5" r="5" fill="#ffd257"/><path d="M17 33v5M20 33v6M23 33v5" stroke="#f6bd3a" stroke-width="1.6"/>'),
  f_tho: sv('<path d="M5 10h30v21H5z" fill="#b8321f"/><path d="M5 15h30M5 26h30" stroke="#2f3445" stroke-width="3"/><path d="M8 20.500l4-3.5 4 3.5-4 3.500zM16 20.500l4-3.5 4 3.5-4 3.500zM24 20.500l4-3.5 4 3.5-4 3.500z" fill="#f6bd3a"/><path d="M7 31v4M12 31v4M17 31v4M23 31v4M28 31v4M33 31v4M7 10V6M12 10V6M17 10V6M23 10V6M28 10V6M33 10V6" stroke="#f6f1e4" stroke-width="1.6"/>'),
  f_trong: sv('<path d="M7 12q-3 8 0 17h26q3-9 0-17z" fill="#b03425"/><ellipse cx="20" cy="12" rx="13" ry="5" fill="#f3e3c3"/><path d="M7 29q13 7 26 0" stroke="#f6bd3a" stroke-width="2" fill="none" stroke-dasharray="1.5 3"/><path d="M27 4L18 12M33 7l-11 6" stroke="#8a5530" stroke-width="2.6" stroke-linecap="round"/>'),
  f_gom: sv('<path d="M14 5h12l-2 6q10 5 8 15-2 9-12 9T8 26Q6 16 16 11z" fill="#b8633c"/><path d="M8.5 21q11.5 4 23 0" stroke="#f3e3c3" stroke-width="2" fill="none" stroke-dasharray="1.5 2.5"/><path d="M13 16q-3 4-2 9" stroke="#e0976a" stroke-width="2.5" fill="none" stroke-linecap="round"/>'),
  f_thuyen: sv('<path d="M3 24q17 5 34 0-3 10-9 10H12q-6 0-9-10z" fill="#8a5530"/><path d="M19 4h2v21h-2z" fill="#5e3820"/><path d="M21 5q14 7 11 17l-11 1z" fill="#b0532f"/><path d="M21 11l10 2M21 17l11 1" stroke="#6b4226" stroke-width="1.4"/>'),
  f_phale: sv('<path d="M11 33h18v3H11z" fill="#5e3820"/><path d="M14 33l-4-14 5-6 3 20zM26 33l5-11-4-6-4 17z" fill="#5fc9d8"/><path d="M17 33l-2-20 5-9 5 9-2 20z" fill="#8fe6ee"/><path d="M20 4v29" stroke="#e8ffff" stroke-width="1.6"/>'),
  pha: sv('<path d="M8 34l-3-13 5-6 5 19zM32 34l3-10-4-6-5 16z" fill="#4fb3c8"/><path d="M14 34l-2-21 8-11 8 11-2 21z" fill="#7fdde8"/><path d="M20 2l-2 14 2 18M12 13l6 3 10-3" stroke="#e8ffff" stroke-width="1.6" fill="none"/>'),
  namsang: sv('<path d="M17 20h6l2 15H15z" fill="#d8f0e8"/><path d="M5 21Q7 6 20 6t15 15q-15 5-30 0z" fill="#3fc9a8"/><circle cx="14" cy="14" r="2.4" fill="#d8fff0"/><circle cx="24" cy="11" r="2" fill="#d8fff0"/><circle cx="28" cy="18" r="1.8" fill="#d8fff0"/>'),
  quas: sv('<path d="M6 24q10-14 22-6l6-2-3 6q-2 8-14 8-8 0-11-6z" fill="#2a2a33"/><circle cx="26" cy="19" r="1.6" fill="#fff"/><path d="M33 17l5 1-5 2z" fill="#f6bd3a"/>'),
});

export const seedIc = (k) =>
  sv(
    bag(
      { lua: '#f3b732', bi: '#f7962e', bao: '#fff6e6', den: '#e23d2e' }[k],
      `<g transform="translate(10 16) scale(.5)">${CR[k]}</g>`,
    ),
  );
export const heart =
  '<svg viewBox="0 0 40 40"><path d="M20 35Q4 24 4 14a8 8 0 0 1 16-3 8 8 0 0 1 16 3q0 10-16 21z" fill="#f2415a"/><path d="M9 14q0-4 4-4" stroke="#ffb3be" stroke-width="3" fill="none" stroke-linecap="round"/></svg>';
/* ---------- data ---------- */
export const CROPS = {
  lua: { n: 'Lúa nếp', buy: 5, sell: 12, t: 30 },
  bi: { n: 'Bí ngô', buy: 10, sell: 27, t: 50 },
  bao: { n: 'Cây bánh bao', buy: 18, sell: 50, t: 70 },
  den: { n: 'Cây đèn lồng', buy: 30, sell: 85, t: 90 },
};
export const ITEMS = [
  ['hoe', 'Cuốc'],
  ['can', 'Bình tưới'],
  ['axe', 'Rìu'],
  ['pick', 'Cuốc chim'],
  ['rod', 'Cần câu'],
  ['lua'],
  ['bi'],
  ['bao'],
  ['den'],
  ['vk', 'Vũ khí'], // ô phím 0: món vũ khí đang dùng (icon đặt trong wardata.js)
].map(([k, n, p]) => ({ k, n: n || CROPS[k].n, p: p || (CROPS[k] && CROPS[k].buy), ic: CROPS[k] ? seedIc(k) : IC[k] }));
export const SEA = ['xuân', 'hạ', 'thu', 'đông'];
export const QUEST = [
  ['till', 2, 'Cuốc 2 ô đất trống'],
  ['sow', 2, 'Gieo 2 hạt giống'],
  ['water', 3, 'Tưới 3 ô đất'],
  ['harvest', 3, 'Hái 3 cây đã chín'],
  ['pet', 1, 'Vuốt ve trâu Mộng'],
  ['sell', 1, 'Bán nông sản ở sạp chợ'],
  ['ride', 1, 'Cưỡi trâu (phím F)'],
  ['sit', 1, 'Ngồi sưởi bên lửa trại'],
  ['sleep', 1, 'Về nhà sàn ngủ một giấc'],
  ['chop', 2, 'Chặt 2 cây bằng rìu (phím 3)'],
  ['mine', 2, 'Đập 2 tảng đá bằng cuốc chim (phím 4)'],
  ['seen', 2, 'Khám phá 2 vùng đất mới (phím M xem bản đồ)'],
  ['forage', 4, 'Nhặt 4 món quà thiên nhiên lấp lánh'],
  ['craft', 1, 'May một món đồ ở bàn chế tạo cạnh nhà (phím E)'],
  ['talk', 2, 'Trò chuyện với 2 người dân làng'],
  ['build', 1, 'Xây một công trình (phím B)'],
  ['adopt', 1, 'Nhận nuôi cún con đang lang thang gần nhà'],
  ['mat', 3, 'Nhặt 3 nguyên liệu tự nhiên (cỏ sợi, hoa dại, cát...)'],
  ['carry', 1, 'Bế một bạn thỏ hoặc gà (phím F)'],
  ['tent', 1, 'Dựng lều trại ở một vùng xa'],
  ['swim', 1, 'Bơi ra giữa Hồ Gương'],
  ['fish', 2, 'Câu 2 con cá (chọn cần câu, đứng sát mép nước)'],
  ['cook', 1, 'Nấu một món bên lửa trại (phím F khi đứng gần lửa)'],
  ['learn', 1, 'Học một công thức từ dân làng (làm thân bằng trò chuyện, tặng quà)'],
  ['animal', 1, 'Nuôi một con gà trong chuồng (mua ở sạp)'],
  ['crow', 1, 'Đuổi quạ khỏi ruộng (hoặc để thú cưng trông vườn)'],
  ['kinds', 5, 'Tìm đủ 5 loại quà thiên nhiên khác nhau'],
  ['seen', 9, 'Đặt chân tới 9 vùng đất khác nhau'],
  ['enter', 1, 'Vào trong nhà: đi lên bậc thang rồi bước qua cửa'],
  ['furn', 1, 'Bày một món nội thất trong nhà (phím B khi ở trong nhà)'],
  ['mong', 4, 'Tự ghép nhà: đặt 4 ô móng (phím B, chọn Ghép nhà)'],
  ['tuong', 6, 'Tự ghép nhà: dựng 6 mảnh tường, cửa'],
  ['mai', 4, 'Tự ghép nhà: lợp 4 ô mái'],
  ['trong', 1, 'Trồng một cây con (đào gốc cây bằng cuốc để lấy, rồi bấm B)'],
  ['favor', 2, 'Làm xong 2 việc dân làng nhờ (ai cần giúp thì có dấu ! trên đầu)'],
  ['cho', 1, 'Đi chợ phiên ở sân đình Làng Lúa (ba ngày họp một lần)'],
  ['cave', 1, 'Tìm vào hang pha lê ở sườn Núi Tuyết'],
  ['ore', 6, 'Đập 6 tảng quặng: than đen, đồng đốm cam ở Rừng Phong, Rừng Thông'],
  ['smelt', 3, 'Xây lò luyện rồi nấu 3 thỏi kim loại'],
  ['tool', 1, 'Nâng một dụng cụ lên bậc đồng ở bàn chế tạo'],
  ['dong', 1, 'Đóng một chiếc thuyền ở bàn chế tạo'],
  ['boat', 1, 'Ra cầu tàu bờ biển phía đông, thả thuyền rồi chèo ra khơi'],
  ['dive', 1, 'Đang bơi ngoài biển thì lặn xuống xem san hô'],
  ['ngoc', 1, 'Lấy một viên ngọc trai trong con trai khổng lồ dưới đáy biển'],
  ['ruong', 3, 'Mở 3 rương báu ngoài trời hoặc dưới đáy biển'],
  ['lac', 1, 'Đánh trống đồng trên Đảo Hải Âu giữa biển, tặng lam ngọc cho Chim Lạc'],
  ['tl', 3, 'Kết bạn với Thuồng Luồng ở Vực Thẳm: tặng ngọc trai trong 3 ngày'],
  ['seen', 18, 'Đặt chân tới đủ 18 vùng đất và biển'],
  ['ha', 4, 'Hạ 4 con quái (phím 0 cầm vũ khí, E đánh, Q né, H ăn hồi máu)'],
  ['vukhi', 1, 'Làm thêm một món vũ khí, hoặc nâng kiếm lên bậc đồng (bàn chế tạo)'],
  ['giap', 2, 'Làm 2 món áo giáp ở bàn chế tạo (da thú rơi từ heo rừng, sói)'],
  ['rbm', 1, 'Tìm một rương bí mật: mỗi ngày hiện ở chỗ khác, hỏi dân làng xem ở đâu'],
  ['trai', 1, 'Đánh tan trại Tộc Chuột Đồng ở phía tây bắc Đồng Hoa'],
  ['trum', 1, 'Dâng lễ ở một đàn tế để gọi trùm, rồi hạ nó'],
];
/** Bạn dưới biển trong sổ tay: tên, sống ở đâu (khóa là k trong sealife.js, bản lưu ghi ở G.ban, G.tl). */
export const SEAN = {
  rua: ['Rùa biển', 'Biển Nông, quanh rạn san hô'],
  duoi: ['Cá đuối', 'Biển Nông, chỗ nước sâu hơn'],
  heo: ['Cá heo', 'Hay bơi đua với thuyền buồm'],
  cau: ['Hải cẩu', 'Phơi nắng trên bãi đá'],
  bach: ['Bạch tuộc khổng lồ', 'Cạnh con tàu đắm, thích ăn cá'],
  voi: ['Cá voi', 'Biển Khơi'],
  den: ['Cá đèn', 'Đáy Vực Thẳm tối om'],
  curua: ['Cụ Rùa', 'Trên thành cổ dưới đáy Hố Xanh'],
  tl: ['Thuồng Luồng', 'Vực Thẳm. Nhút nhát, thích ngọc trai'],
};
// Quà thiên nhiên: tên, giá bán, vùng mọc (chỉ số trong BIOMES của terrain.js)
export const FORAGE = {
  dau: { n: 'Dâu rừng', sell: 14, b: 1 },
  nam: { n: 'Nấm đỏ', sell: 18, b: 2 },
  thong: { n: 'Quả thông', sell: 12, b: 3 },
  tuyet: { n: 'Hoa tuyết', sell: 40, b: 4 },
  mang: { n: 'Măng tre', sell: 16, b: 5 },
  so: { n: 'Vỏ sò', sell: 20, b: 6 },
  sen: { n: 'Hoa sen', sell: 30, b: 7 },
  rau: { n: 'Rau má', sell: 10, b: 8 },
  xr: { n: 'Quả xương rồng', sell: 28, b: 9 },
};
/** Giá bán và tên của một món trong gùi. */
export const goods = (k) =>
  FARM[k]
    ? FARM[k]
    : CROPS[k]
      ? { n: CROPS[k].n, sell: CROPS[k].sell }
      : FORAGE[k] || FISH[k] || DISHES[k] || { n: k, sell: 0 };
// Sản phẩm từ thú nuôi và đồ sơ chế
export const FARM = {
  trung: { n: 'Trứng', sell: 8 },
  sua: { n: 'Sữa bò', sell: 25 },
  long: { n: 'Lông cừu', sell: 35 },
  bot: { n: 'Bột gạo', sell: 20 },
  namsang: { n: 'Nấm sáng', sell: 45 }, // hái trong hang pha lê
};
// Nguyên liệu thô lấy trong tự nhiên (lưu trong G.res). tool: dụng cụ cần để lấy.
/**
 * Quặng và đá quý, lấy bằng cuốc chim. c: [màu thân, màu sáng]; lv: cuốc chim phải từ bậc này (TIERS) mới đập được;
 * gem: dạng tinh thể; sell: giá bán ở sạp; from: gặp ở đâu.
 */
export const ORES = {
  than: { n: 'Than đá', c: ['#26272d', '#44474f'], lv: 0, sell: 3, from: 'Tảng than đen ở Đồng Hoa, Rừng Phong, Núi Lửa, Mỏ Đồng Cũ' },
  dong: { n: 'Quặng đồng', c: ['#c8693a', '#efa266'], lv: 0, sell: 5, from: 'Tảng đá đốm cam ở Rừng Phong, Rừng Thông, Mỏ Đồng Cũ' },
  quang: { n: 'Quặng sắt', c: ['#9a5a48', '#d3a08a'], lv: 1, sell: 8, from: 'Núi Tuyết, Đồi Cát, Mỏ Đồng Cũ, Hang Pha Lê' },
  bac: { n: 'Quặng bạc', c: ['#cdd7e2', '#f5f9fc'], lv: 2, sell: 16, from: 'Núi Tuyết, Đồng Băng, Hang Băng' },
  kvang: { n: 'Quặng vàng', c: ['#e09a12', '#f7bf30'], lv: 3, sell: 30, from: 'Sa Mạc Đỏ, Mỏ Vàng Hẻm Đỏ' },
  lam: { n: 'Lam ngọc', c: ['#2f6fd8', '#86b8ff'], lv: 3, gem: 1, sell: 60, from: 'Đồng Băng, Hang Băng, bãi biển' },
  hong: { n: 'Hồng ngọc', c: ['#c81e3c', '#ff7088'], lv: 3, gem: 1, sell: 60, from: 'Núi Lửa, Động Dung Nham, Sa Mạc Đỏ' },
  luc: { n: 'Lục bảo', c: ['#1f9a5a', '#74e4a6'], lv: 3, gem: 1, sell: 60, from: 'Đại Ngàn, Núi Đá Vôi, Động Thạch Nhũ' },
  hac: { n: 'Hắc diện thạch', c: ['#211d2c', '#56506e'], lv: 2, gem: 1, sell: 24, from: 'Núi Lửa, Động Dung Nham' },
  kim: { n: 'Kim cương', c: ['#c4eefa', '#ffffff'], lv: 4, gem: 1, sell: 150, from: 'Động Dung Nham, hiếm khi ở sườn Núi Lửa' },
};
/** Thỏi kim loại đúc ở lò luyện: c như ORES. */
export const INGOTS = {
  tdong: { n: 'Thỏi đồng', c: ['#c8693a', '#f4ab74'] },
  tsat: { n: 'Thỏi sắt', c: ['#8b96a1', '#cfd8df'] },
  tbac: { n: 'Thỏi bạc', c: ['#b9c6d3', '#f6fafd'] },
  tvang: { n: 'Thỏi vàng', c: ['#e09a12', '#ffd65a'] },
};
export const MATS = {
  go: { n: 'Gỗ', from: 'Chặt cây bằng rìu' },
  tre: { n: 'Tre', from: 'Chặt khóm tre ở Rừng Tre' },
  da: { n: 'Đá', from: 'Đập đá tảng bằng cuốc chim' },
  soi: { n: 'Cỏ sợi', from: 'Bụi cỏ cao ở Đồng Hoa, Đầm Lầy, Ruộng Bậc Thang' },
  set: { n: 'Đất sét', from: 'Mép nước ở Đầm Lầy và Hồ Gương (dùng cuốc)', tool: 'hoe' },
  cat: { n: 'Cát', from: 'Đồi Cát và bãi cát ven hồ' },
  nhua: { n: 'Nhựa thông', from: 'Gốc thông ở Rừng Thông, Núi Tuyết' },
  quang: { n: 'Quặng sắt', from: 'Mỏ quặng ở Núi Tuyết, Đồi Cát, Hang Pha Lê (dùng cuốc chim)', tool: 'pick' },
  hoa: { n: 'Hoa dại', from: 'Khóm hoa ở Đồng Hoa và quanh vườn' },
  pha: { n: 'Pha lê', from: 'Hang pha lê ở sườn Núi Tuyết (dùng cuốc chim)' },
  ngoc: { n: 'Ngọc trai', from: 'Trong con trai khổng lồ dưới đáy biển' },
  sanho: { n: 'Cành san hô', from: 'Nhánh san hô gãy dưới rạn biển' },
  rong: { n: 'Rong biển', from: 'Đám tảo bẹ dưới biển' },
  vaytl: { n: 'Vảy Thuồng Luồng', from: 'Thuồng Luồng ở Vực Thẳm tặng khi đã quen' },
};
for (const k in ORES) MATS[k] ||= { n: ORES[k].n, from: ORES[k].from + ' (dùng cuốc chim)' };
for (const k in INGOTS) MATS[k] = { n: INGOTS[k].n, from: 'Nấu quặng với than ở lò luyện' };
/**
 * Sáu bậc dụng cụ. hit: số nhát còn lại so với bậc gỗ, spd: thời gian mỗi nhát, more: cơ hội được thêm đồ,
 * area: số ô cuốc/tưới một lần, wat: sức chứa bình tưới, fish: thời gian chờ cá. c: [màu lưỡi, màu cạnh sáng, màu khâu].
 */
export const TIERS = [
  { n: 'gỗ', c: ['#a9764a', '#dcb684', '#7a5636'], hit: 1, spd: 1, more: 0, area: 1, wat: 20, fish: 1 },
  { n: 'đồng', c: ['#c8693a', '#f4ab74', '#7a3f24'], hit: 0.8, spd: 0.92, more: 0.15, area: 2, wat: 26, fish: 0.88 },
  { n: 'sắt', c: ['#8b96a1', '#dfe7ec', '#4d565e'], hit: 0.65, spd: 0.85, more: 0.3, area: 3, wat: 34, fish: 0.75 },
  { n: 'bạc', c: ['#b9c6d3', '#ffffff', '#5f7fa8'], hit: 0.5, spd: 0.78, more: 0.5, area: 4, wat: 44, fish: 0.62 },
  { n: 'vàng', c: ['#eaa91c', '#fff0a0', '#a3452a'], hit: 0.38, spd: 0.7, more: 0.75, area: 6, wat: 56, fish: 0.5 },
  { n: 'kim cương', c: ['#58d4ea', '#eafdff', '#f0c24a'], hit: 0.25, spd: 0.6, more: 1, area: 9, wat: 80, fish: 0.35 },
];
/** Nguyên liệu nâng dụng cụ lên bậc t. */
export const UPNEED = [null, { go: 3, tdong: 3 }, { go: 4, tsat: 3 }, { go: 5, tbac: 3 }, { go: 6, tvang: 3 }, { tvang: 2, kim: 2 }];
/** Giá bán nguyên liệu quý ở sạp. */
export const MSELL = { ...Object.fromEntries(Object.entries(ORES).map(([k, o]) => [k, o.sell])), tdong: 18, tsat: 26, tbac: 46, tvang: 80, pha: 20, ngoc: 45, sanho: 12 };
/*
 * Công thức. st: nơi làm (craft = bàn chế tạo phím C, fire = lửa trại, oven = lò nướng).
 * need: nguyên liệu (khóa trong MATS lấy từ G.res, còn lại lấy từ gùi G.prod; 'ca' là cá bất kỳ).
 * learn: 'base' biết sẵn, mã dân làng (dạy khi đủ thân), hoặc số xu (mua ở sạp).
 * out: món làm ra. kind: dish (vào gùi), wear (quần áo), item (vào G.seed).
 */
export const RECIPES = {
  // bếp lửa
  botgao: { st: 'fire', need: { lua: 2 }, out: 'botgao', kind: 'dish', learn: 'base' },
  canuong: { st: 'fire', need: { ca: 1 }, kind: 'dish', learn: 'base' },
  xoinam: { st: 'fire', need: { lua: 1, nam: 1 }, kind: 'dish', learn: 'base' },
  mangxao: { st: 'fire', need: { mang: 1, nam: 1 }, kind: 'dish', learn: 'truc' },
  canhbi: { st: 'fire', need: { bi: 1, rau: 1 }, kind: 'dish', learn: 'tu' },
  canhca: { st: 'fire', need: { ca: 1, xr: 1 }, kind: 'dish', learn: 'ven' },
  mutdau: { st: 'fire', need: { dau: 2 }, kind: 'dish', learn: 'bong' },
  chesen: { st: 'fire', need: { sen: 1, lua: 1 }, kind: 'dish', learn: 'ven' },
  trahoa: { st: 'fire', need: { tuyet: 1 }, kind: 'dish', learn: 'suong' },
  supnam: { st: 'fire', need: { namsang: 1, rau: 1, sua: 1 }, kind: 'dish', learn: 'base' },
  // lò nướng
  flan: { st: 'oven', need: { trung: 2, sua: 1 }, kind: 'dish', learn: 'base' },
  banhbi: { st: 'oven', need: { bot: 1, bi: 1, trung: 1 }, kind: 'dish', learn: 'tu' },
  banhdau: { st: 'oven', need: { bot: 1, dau: 2, sua: 1 }, kind: 'dish', learn: 'bong' },
  banhthong: { st: 'oven', need: { bot: 1, thong: 2 }, kind: 'dish', learn: 'lua' },
  baonuong: { st: 'oven', need: { bao: 1, trung: 1 }, kind: 'dish', learn: 120 },
  banhsen: { st: 'oven', need: { bot: 1, sen: 1, sua: 1 }, kind: 'dish', learn: 160 },
  // lò luyện: quặng + than thành thỏi
  tdong: { st: 'smelt', need: { dong: 2, than: 1 }, kind: 'mat', learn: 'base' },
  tsat: { st: 'smelt', need: { quang: 2, than: 1 }, kind: 'mat', learn: 'base' },
  tbac: { st: 'smelt', need: { bac: 2, than: 1 }, kind: 'mat', learn: 'base' },
  tvang: { st: 'smelt', need: { kvang: 2, than: 1 }, kind: 'mat', learn: 'base' },
  // bàn chế tạo: đồ đi biển (làm một lần, dùng mãi)
  thung: { st: 'craft', need: { tre: 10, nhua: 2, soi: 6 }, kind: 'gear', learn: 'base' },
  buom: { st: 'craft', need: { go: 24, soi: 14, nhua: 4, tsat: 3 }, kind: 'gear', learn: 'base' },
  mulan: { st: 'craft', need: { tdong: 3, pha: 1, soi: 4 }, kind: 'gear', learn: 'base' },
  bua: { st: 'craft', need: { vaytl: 4, ngoc: 2, tvang: 1 }, kind: 'gear', learn: 'base' },
  // bàn chế tạo: quần áo
  rom: { st: 'craft', need: { soi: 4 }, kind: 'wear', learn: 'base' },
  khan: { st: 'craft', need: { soi: 2, hoa: 1 }, kind: 'wear', learn: 'base' },
  yem: { st: 'craft', need: { soi: 5, hoa: 1 }, kind: 'wear', learn: 'base' },
  no: { st: 'craft', need: { soi: 2, hoa: 2 }, kind: 'wear', learn: 'bong' },
  vonghoa: { st: 'craft', need: { hoa: 5 }, kind: 'wear', learn: 'bong' },
  aolen: { st: 'craft', need: { long: 3 }, kind: 'wear', learn: 'may' },
  mulen: { st: 'craft', need: { long: 2 }, kind: 'wear', learn: 'suong' },
  vay: { st: 'craft', need: { soi: 4, hoa: 3 }, kind: 'wear', learn: 'may' },
  khoac: { st: 'craft', need: { long: 2, soi: 4, nhua: 1 }, kind: 'wear', learn: 'lua' },
  tui: { st: 'craft', need: { soi: 3, go: 1 }, kind: 'wear', learn: 'man' },
  kinh: { st: 'craft', need: { cat: 2, quang: 1 }, kind: 'wear', learn: 'tu' },
  // bàn chế tạo: đồ dùng
  moi: { st: 'craft', need: { soi: 1, nam: 1 }, out: 'moi', kind: 'item', n: 3, learn: 'ven' },
  phan: { st: 'craft', need: { soi: 2, set: 1 }, out: 'phan', kind: 'item', n: 4, learn: 'truc' },
  // nội thất: đóng ở bàn chế tạo, đặt trong nhà
  f_giuong: { st: 'craft', need: { go: 8, soi: 6 }, kind: 'furn', learn: 'base' },
  f_ban: { st: 'craft', need: { go: 5 }, kind: 'furn', learn: 'base' },
  f_ghe: { st: 'craft', need: { go: 2 }, kind: 'furn', learn: 'base' },
  f_tu: { st: 'craft', need: { go: 8, quang: 1 }, kind: 'furn', learn: 'base' },
  f_tham: { st: 'craft', need: { soi: 8, hoa: 2 }, kind: 'furn', learn: 'base' },
  f_cay: { st: 'craft', need: { set: 2, hoa: 1, soi: 1 }, kind: 'furn', learn: 'base' },
  f_bep: { st: 'craft', need: { da: 6, set: 4 }, kind: 'furn', learn: 'base' },
  f_ke: { st: 'craft', need: { go: 6, tre: 2 }, kind: 'furn', learn: 'tu' },
  f_den: { st: 'craft', need: { tre: 2, soi: 2, nhua: 1 }, kind: 'furn', learn: 'man' },
  f_binh: { st: 'craft', need: { set: 2, cat: 1, hoa: 3 }, kind: 'furn', learn: 'man' },
  f_sofa: { st: 'craft', need: { go: 6, soi: 10 }, kind: 'furn', learn: 'may' },
  f_ruong: { st: 'craft', need: { go: 6, quang: 1 }, kind: 'furn', learn: 'ven' },
  f_phale: { st: 'craft', need: { pha: 3, go: 2 }, kind: 'furn', learn: 'base' },
  f_dongho: { st: 'craft', need: { go: 6, quang: 2, cat: 1 }, kind: 'furn', learn: 150 },
};
// Tên món làm ra (khi không phải món ăn)
// Cây con: đào gốc cây bằng cuốc để lấy, trồng được ở đâu cũng được. Khóa là loài cây trong flora.js
const sapIc = (b) => sv(`<path d="M7 33q13-10 26 0-13 6-26 0z" fill="#7a4526"/>${b}`),
  sapStem = (c) => `<path d="M20 32V15M20 24l-5-5M20 21l5-4" stroke="${c}" stroke-width="2.4" fill="none" stroke-linecap="round"/>`,
  sapLeaf = (c, e) => `<ellipse cx="13" cy="17" rx="5.5" ry="4" transform="rotate(35 13 17)" fill="${c}"/><ellipse cx="27" cy="15" rx="5.5" ry="4" transform="rotate(-35 27 15)" fill="${e}"/><ellipse cx="20" cy="9" rx="4.6" ry="6.5" fill="${c}"/>`,
  sapPine = (c, e) => `<path d="M18.5 26h3v7h-3z" fill="#6b4a33"/><path d="M20 4l7 10h-4l6 8h-4l5 7H10l5-7h-4l6-8h-4z" fill="${c}"/>${e}`;
export const SAPS = {
  broad: { n: 'Cây sồi con', ic: sapIc(sapStem('#7b4a33') + sapLeaf('#4f9a3c', '#6bae49')) },
  maple: { n: 'Cây phong con', ic: sapIc(sapStem('#5e3a2c') + sapLeaf('#d9431c', '#f08a24')) },
  birch: { n: 'Cây bạch dương con', ic: sapIc(sapStem('#e9e4d8') + sapLeaf('#8fc04f', '#b5d66a')) },
  willow: {
    n: 'Cây liễu con',
    ic: sapIc('<path d="M20 33V12" stroke="#5a4636" stroke-width="2.6"/><path d="M20 10Q8 8 8 25M20 10Q13 12 14 27M20 10Q32 8 32 25M20 10Q27 12 26 27" stroke="#6fa544" stroke-width="3" fill="none" stroke-linecap="round"/>'),
  },
  pine: { n: 'Cây thông con', ic: sapIc(sapPine('#3f6b3c', '')) },
  spine: { n: 'Cây thông tuyết con', ic: sapIc(sapPine('#4a6b5c', '<path d="M20 4l4.2 6-4.2-1.5L15.8 10zM13.5 20l6.5-2.5 6.5 2.5-2-4h-9z" fill="#f3f8fc"/>')) },
  palm: {
    n: 'Cây cọ con',
    ic: sapIc('<path d="M20 33q-1.5-8 0-17" stroke="#8a6a48" stroke-width="3.2" fill="none"/><path d="M20 16Q10 8 5 18M20 16Q14 4 8 8M20 16Q20 4 22 3M20 16Q28 4 33 9M20 16Q31 9 35 19" stroke="#4f9a4a" stroke-width="3" fill="none" stroke-linecap="round"/>'),
  },
  bamboo: {
    n: 'Măng tre',
    ic: sapIc('<path d="M13 33Q12 15 20 5q8 10 7 28z" fill="#b99a5a"/><path d="M14 27q6-1 10-9M13.5 33q8-2 12.5-12" stroke="#7a5a2a" stroke-width="1.6" fill="none"/><path d="M20 5q-3 4-4 8 5-1 4-8z" fill="#7fae3f"/>'),
  },
};
/** Đồ đi biển: n tên, info công dụng. */
export const GEAR = {
  thung: { n: 'Thuyền thúng', info: 'Thuyền tròn đan tre, chèo chậm, đi được cả hồ lẫn biển' },
  buom: { n: 'Thuyền buồm', info: 'Nhanh gấp ba, ra khơi xa, chở được thú cưng' },
  mulan: { n: 'Mũ lặn đồng', info: 'Lặn lâu gấp bốn lần, có đèn soi đáy biển' },
  bua: { n: 'Bùa vảy nước', info: 'Thở được dưới nước, bơi lặn nhanh hơn. Vảy do Thuồng Luồng tặng' },
};
export const RNAME = { moi: 'Mồi câu', phan: 'Phân bón' };
/*
 * Công trình đặt bằng chế độ xây (phím X). w, d: số ô. need: nguyên liệu.
 * cap: số thú nuôi chứa được (kind: loại thú). Đồ 1 ô thì solid cho biết có chắn đường không.
 */
export const BUILD = {
  path: { n: 'Gạch lát', w: 1, d: 1, need: { da: 1 }, learn: 'base', flat: 1 },
  fence: { n: 'Hàng rào', w: 1, d: 1, need: { go: 1 }, learn: 'base', solid: 1 },
  fire: { n: 'Lửa trại', w: 1, d: 1, need: { go: 3, da: 4 }, learn: 'base', solid: 1 },
  lamp: { n: 'Cột đèn lồng', w: 1, d: 1, need: { go: 2, da: 1, nhua: 1 }, learn: 'man', solid: 1 },
  tent: { n: 'Lều trại', w: 1, d: 1, need: { go: 4, tre: 4, soi: 6 }, learn: 'lua', solid: 1 },
  ghe: { n: 'Ghế gỗ', w: 1, d: 1, need: { go: 3 }, learn: 'base', solid: 1 },
  chau: { n: 'Chậu hoa', w: 1, d: 1, need: { set: 2, hoa: 2 }, learn: 'base', solid: 1 },
  bu: { n: 'Bù nhìn', w: 1, d: 1, need: { tre: 3, soi: 5 }, learn: 'base', solid: 1, info: 'Quạ không dám đậu trong vòng 8 m' },
  gieng: { n: 'Giếng nước', w: 1, d: 1, need: { go: 4, da: 12 }, learn: 'base', solid: 1, info: 'Múc nước ngay trong vườn' },
  nhacho: { n: 'Nhà thú cưng', w: 1, d: 1, need: { go: 6, soi: 2 }, learn: 'base', solid: 1, info: 'Thú cưng trông vườn sẽ ngủ ở đây' },
  lo: { n: 'Lò nướng đất', w: 1, d: 1, need: { da: 8, set: 6, cat: 3 }, learn: 'base', solid: 1, info: 'Nướng bánh' },
  chuong: { n: 'Chuồng gà', w: 2, d: 2, need: { go: 10, tre: 6, soi: 6 }, learn: 'base', cap: 4, kind: 'ga' },
  trai: { n: 'Chuồng bò cừu', w: 3, d: 2, need: { go: 22, da: 10, quang: 2 }, learn: 'truc', cap: 4, kind: 'lon' },
  loluyen: { n: 'Lò luyện', w: 1, d: 1, need: { da: 14, set: 8, than: 4 }, learn: 'base', solid: 1, info: 'Nấu quặng với than thành thỏi để nâng dụng cụ' },
  ban: { n: 'Bàn chế tạo', w: 1, d: 1, need: { go: 6, da: 2 }, learn: 'base', solid: 1, info: 'May quần áo, làm đồ dùng, đóng nội thất' },
  // nhà: vào trong được, room = cỡ phòng [rộng, sâu] tính bằng mét
  nhatre: { n: 'Nhà sàn tre', w: 3, d: 3, need: { tre: 24, go: 8, soi: 12 }, learn: 'base', house: 1, room: [5.5, 4.5], info: 'Vào trong ở và trang trí' },
  nha: { n: 'Nhà gỗ nhỏ', w: 3, d: 3, need: { go: 30, da: 14, set: 8 }, learn: 'tu', house: 1, room: [6, 5], info: 'Vào trong ở và trang trí' },
  nhada: { n: 'Nhà đá', w: 3, d: 3, need: { da: 32, go: 10, set: 6 }, learn: 'suong', house: 1, room: [6, 5], info: 'Ấm áp giữa núi tuyết' },
  nhachua: { n: 'Nhà chữ A', w: 3, d: 3, need: { go: 28, nhua: 4, da: 6 }, learn: 'lua', house: 1, room: [5.5, 5], info: 'Mái dốc kiểu nhà rừng thông' },
  nhanam: { n: 'Nhà nấm', w: 3, d: 3, need: { set: 14, hoa: 10, go: 8 }, learn: 'bong', house: 1, room: [5, 5], info: 'Nhà tròn mái nấm đốm' },
  nhangoi: { n: 'Nhà ngói đỏ', w: 4, d: 4, need: { go: 40, da: 20, set: 16, quang: 4 }, learn: 220, house: 1, room: [8, 6], info: 'Nhà lớn, nhiều chỗ trang trí' },
  // kiểu nhà dáng lạ: học ở các làng
  nhatron: { n: 'Nhà tròn mái tranh', w: 3, d: 3, need: { go: 16, soi: 24, set: 10 }, learn: 'v_mai', house: 1, info: 'Nhà tròn, mái nón tranh cao' },
  nhaL: { n: 'Nhà chữ L', w: 4, d: 4, need: { go: 36, da: 16, set: 10 }, learn: 'v_thong', house: 1, info: 'Hai dãy nhà nối thành chữ L' },
  nhathap: { n: 'Nhà tháp', w: 3, d: 3, need: { da: 30, go: 20, quang: 6 }, learn: 'v_sa', house: 1, info: 'Tháp đá hai tầng có ban công tròn' },
  nhacoi: { n: 'Nhà cối xay gió', w: 3, d: 3, need: { go: 26, da: 14, soi: 12 }, learn: 'v_gio', house: 1, info: 'Cánh quạt quay theo gió' },
  // nhà thật to
  nharong: { n: 'Nhà rông', w: 5, d: 5, need: { go: 70, tre: 60, soi: 40 }, learn: 'v_ro', house: 1, big: 1, info: 'Nhà sàn cộng đồng, mái cao gần 10 m' },
  nha2tang: { n: 'Nhà hai tầng', w: 5, d: 4, need: { go: 80, da: 40, set: 30, quang: 8 }, learn: 600, house: 1, big: 1, info: 'Tầng đá, tầng gỗ, ban công trước' },
  nhaba: { n: 'Nhà ba gian mái cong', w: 6, d: 5, need: { go: 100, da: 60, set: 40, nhua: 10 }, learn: 'v_bach', house: 1, big: 1, info: 'Nhà lớn nhất: hiên cột, mái ngói đầu đao cong' },
};
/*
 * Nhà tự ghép từng mảnh (frame.js lo ghép, pieces.js lo mô hình). Mỗi mảnh một phím số khi đang ghép.
 * e: 'o' chiếm cả ô, 'canh' nằm trên cạnh ô, 'goc' ở góc ô. need theo vật liệu: lấy từ G.res.
 */
export const PIECES = {
  mong: { n: 'Móng', e: 'o' },
  cot: { n: 'Cột', e: 'goc' },
  tuong: { n: 'Tường', e: 'canh' },
  cuaso: { n: 'Tường cửa sổ', e: 'canh' },
  cua: { n: 'Cửa chính', e: 'canh' },
  san: { n: 'Sàn tầng', e: 'o' },
  thang: { n: 'Cầu thang', e: 'o', rot: 4 },
  mai: { n: 'Mái', e: 'o', rot: 3 },
  lancan: { n: 'Lan can', e: 'canh' },
};
export const PMATS = {
  go: {
    n: 'gỗ',
    need: { mong: { go: 2, da: 1 }, cot: { go: 1 }, tuong: { go: 2 }, cuaso: { go: 2 }, cua: { go: 3 }, san: { go: 2 }, thang: { go: 3 }, mai: { go: 2 }, lancan: { go: 1 } },
  },
  da: {
    n: 'đá',
    roof: 'ngói đỏ',
    need: { mong: { da: 3 }, cot: { da: 2 }, tuong: { da: 3 }, cuaso: { da: 3 }, cua: { da: 3, go: 1 }, san: { da: 1, go: 2 }, thang: { da: 4 }, mai: { set: 2, go: 1 }, lancan: { da: 1 } },
  },
  tre: {
    n: 'tre',
    roof: 'tranh',
    need: { mong: { tre: 2, da: 1 }, cot: { tre: 1 }, tuong: { tre: 2 }, cuaso: { tre: 2 }, cua: { tre: 3 }, san: { tre: 2 }, thang: { tre: 3 }, mai: { soi: 2, tre: 1 }, lancan: { tre: 1 } },
  },
};
export const ROOFR = ['bốn phía', 'hai mái, nóc ngang', 'hai mái, nóc dọc']; // kiểu mái theo r
/**
 * Nội thất đặt trong nhà. w, d: cỡ chân đế (mét). flat: thảm, đi lên được.
 * use: việc làm khi bấm E: 'sleep' ngủ, 'ward' tủ đồ, 'cook' nấu ăn, 'sit' ngồi.
 */
export const FURN = {
  f_giuong: { n: 'Giường gỗ', w: 1.3, d: 2.1, use: 'sleep' },
  f_ban: { n: 'Bàn gỗ', w: 1.2, d: 0.8 },
  f_ghe: { n: 'Ghế đẩu', w: 0.5, d: 0.5, use: 'sit' },
  f_tu: { n: 'Tủ quần áo', w: 1.1, d: 0.55, use: 'ward' },
  f_ke: { n: 'Kệ sách', w: 1.2, d: 0.4 },
  f_tham: { n: 'Thảm tròn', w: 2, d: 2, flat: 1 },
  f_cay: { n: 'Chậu cây lớn', w: 0.55, d: 0.55 },
  f_den: { n: 'Đèn lồng đứng', w: 0.45, d: 0.45, glow: 1 },
  f_sofa: { n: 'Ghế dài nệm', w: 1.7, d: 0.75, use: 'sit' },
  f_bep: { n: 'Bếp củi', w: 1, d: 0.65, use: 'cook', glow: 1 },
  f_binh: { n: 'Bình hoa', w: 0.4, d: 0.4 },
  f_dongho: { n: 'Đồng hồ quả lắc', w: 0.55, d: 0.35 },
  f_ruong: { n: 'Rương gỗ', w: 0.9, d: 0.5 },
  // chỉ có ở chợ phiên hoặc được dân làng tặng
  f_sao: { n: 'Đèn ông sao', w: 0.6, d: 0.45, glow: 1 },
  f_tho: { n: 'Thảm thổ cẩm', w: 2.2, d: 1.4, flat: 1 },
  f_trong: { n: 'Trống làng', w: 0.8, d: 0.8 },
  f_gom: { n: 'Bình gốm nung rơm', w: 0.5, d: 0.5 },
  f_thuyen: { n: 'Thuyền gỗ nhỏ', w: 0.9, d: 0.45 },
  f_phale: { n: 'Đèn pha lê', w: 0.5, d: 0.5, glow: 1 },
};
// Quần áo. part: chỗ mặc. Món có trong RECIPES thì phải may mới có.
export const WEAR = {
  // nón
  none: { n: 'Không đội', part: 'hat' },
  nonla: { n: 'Nón lá', part: 'hat' },
  rom: { n: 'Mũ rơm', part: 'hat' },
  mulen: { n: 'Mũ len', part: 'hat' },
  no: { n: 'Nơ lớn', part: 'hat' },
  vonghoa: { n: 'Vòng hoa', part: 'hat' },
  quai: { n: 'Nón quai thao', part: 'hat', cho: 1 },
  // áo
  baba: { n: 'Áo bà ba', part: 'top' },
  yem: { n: 'Yếm vải', part: 'top' },
  aolen: { n: 'Áo len sọc', part: 'top' },
  vay: { n: 'Váy xòe', part: 'top' },
  khoac: { n: 'Áo khoác', part: 'top' },
  // phụ kiện
  trong: { n: 'Không đeo', part: 'acc' },
  khan: { n: 'Khăn quàng', part: 'acc' },
  tui: { n: 'Túi đeo', part: 'acc' },
  kinh: { n: 'Kính tròn', part: 'acc' },
};
export const WEAR0 = ['none', 'nonla', 'baba', 'trong']; // có sẵn từ đầu
// Màu vải
export const FABRIC = ['#2f5583', '#e2502e', '#f6bd3a', '#6fae5a', '#e88aa8', '#8f6cc9', '#f4efe4', '#4fa3b8', '#8a5a34', '#3b3f4a'];
// Thú nuôi mua ở sạp. home: công trình cần có. prod: sản phẩm, every: mấy ngày một lần.
export const ANIMALS = {
  ga: { n: 'Gà mái', price: 60, home: 'chuong', prod: 'trung', every: 1 },
  bo: { n: 'Bò sữa', price: 320, home: 'trai', prod: 'sua', every: 1 },
  cuu: { n: 'Cừu', price: 240, home: 'trai', prod: 'long', every: 2 },
};
// Thú cưng: trông vườn đuổi quạ hoặc đi theo bạn
export const PETS = {
  cho: { n: 'Cún', price: 150, cols: ['#d9a066', '#f4efe4', '#3b3f4a', '#b5652e'] },
  meo: { n: 'Mèo', price: 150, cols: ['#f0a25a', '#f4efe4', '#8a8580', '#3b3f4a'] },
};
// Cá: tên, giá, nơi có (danh sách vùng; -1 là ao trong vườn), độ hiếm (càng lớn càng hay gặp)
export const FISH = {
  ro: { n: 'Cá rô', sell: 12, w: 10, at: [-1, 0, 6, 8, 7] },
  chep: { n: 'Cá chép', sell: 22, w: 7, at: [-1, 6, 7] },
  tre: { n: 'Cá trê', sell: 20, w: 7, at: [7, 8] },
  hoi: { n: 'Cá hồi suối', sell: 35, w: 5, at: [3, 4, 5, 1] },
  tom: { n: 'Tôm càng', sell: 26, w: 5, at: [6, 8, 7] },
  vang: { n: 'Cá chép vàng', sell: 120, w: 1, at: [-1, 6] },
  bang: { n: 'Cá băng', sell: 90, w: 1, at: [4, 3] },
  mu: { n: 'Cá hang mắt trắng', sell: 48, w: 8, at: [-9] }, // -9: hồ ngầm trong hang pha lê
  phac: { n: 'Cá pha lê', sell: 170, w: 1, at: [-9] },
  trich: { n: 'Cá trích', sell: 16, w: 9, at: [16, 17, 18] },
  thu: { n: 'Cá thu', sell: 42, w: 6, at: [17, 18] },
  muc: { n: 'Mực ống', sell: 48, w: 5, at: [17, 18] },
  cua: { n: 'Cua biển', sell: 38, w: 5, at: [16, 17] },
  ngu: { n: 'Cá ngừ', sell: 85, w: 3, at: [18] },
  kiem: { n: 'Cá kiếm', sell: 220, w: 1, at: [18] },
  duong: { n: 'Cá dương đỏ', sell: 95, w: 2, at: [11, 13] },
  chach: { n: 'Cá chạch suối', sell: 24, w: 7, at: [12, 13, 14, 15] },
  lanh: { n: 'Cá trắng hồ băng', sell: 55, w: 5, at: [10] },
};
// Món ăn: tên và giá bán (công thức nằm trong RECIPES)
export const DISHES = {
  bot: { n: 'Bột gạo', sell: 20 },
  canuong: { n: 'Cá nướng lá chuối', sell: 45 },
  xoinam: { n: 'Xôi nấm đỏ', sell: 60 },
  canhbi: { n: 'Canh bí rau má', sell: 70 },
  mangxao: { n: 'Măng xào nấm', sell: 62 },
  mutdau: { n: 'Mứt dâu rừng', sell: 48 },
  chesen: { n: 'Chè hạt sen', sell: 85 },
  trahoa: { n: 'Trà hoa tuyết', sell: 95 },
  canhca: { n: 'Canh chua cá', sell: 90 },
  flan: { n: 'Bánh flan', sell: 75 },
  banhbi: { n: 'Bánh bí nướng', sell: 120 },
  banhdau: { n: 'Bánh dâu kem', sell: 140 },
  banhthong: { n: 'Bánh hạt thông', sell: 105 },
  baonuong: { n: 'Bánh bao nướng trứng', sell: 110 },
  banhsen: { n: 'Bánh sen sữa', sell: 150 },
  supnam: { n: 'Súp nấm sáng', sell: 130 },
};
// Tính cách của thú: mỗi bạn có một nét riêng, hiện khi vuốt ve
const ORE_SVG = (c, gem) =>
    sv(
      gem
        ? `<path d="M5 34 9 22l22-1 5 13z" fill="#7d7974"/><path d="M12 25 9 14l5-6 5 6-1 12zM22 27l-1-16 5-8 6 8-2 16z" fill="${c[0]}"/><path d="M14 8l1 17M26 3l0 23M32 11l-6 3-5-3" stroke="${c[1]}" stroke-width="1.6" fill="none"/><path d="M14 8l5 6-4 1zM26 3l6 8-6 3z" fill="${c[1]}"/>`
        : `<path d="M4 31 9 14l12-7 13 9 2 15z" fill="#7d7974"/><path d="M9 14l12-7 3 8-9 6z" fill="#97928b"/><path d="M13 19l6-3 2 6-6 2zM25 14l5 2-1 5-5-1zM21 26l7 1-1 4-6-1z" fill="${c[0]}"/><path d="M13 19l6-3 .6 2-6 3zM25 14l5 2-.3 1.6-5-1.6zM21 26l7 1-.3 1.4-7-1z" fill="${c[1]}"/>`,
    ),
  ING_SVG = (c) => sv(`<path d="M3 29 9 17h14l-4 12z" fill="${c[0]}"/><path d="M19 29l4-12 14 2-3 11z" fill="${c[0]}" opacity=".8"/><path d="M9 17l4-5h14l-4 5z" fill="${c[1]}"/><path d="M23 17l4-5 12 2-2 5z" fill="${c[1]}" opacity=".8"/><path d="M8 24h8" stroke="${c[1]}" stroke-width="1.6"/>`);
for (const k in ORES) if (k != 'quang') IC[k] = ORE_SVG(ORES[k].c, ORES[k].gem);
for (const k in INGOTS) IC[k] = ING_SVG(INGOTS[k].c);
Object.assign(IC, {
  ngoc: sv('<path d="M3 24q17 16 34 0-4 12-17 12T3 24z" fill="#b99bb0"/><path d="M3 22Q8 4 20 4t17 18q-17 12-34 0z" fill="#d8c0d0"/><path d="M20 5v18M12 8l5 15M28 8l-5 15" stroke="#b99bb0" stroke-width="1.5"/><circle cx="20" cy="26" r="6.5" fill="#fdf6f0"/><circle cx="18" cy="24" r="2" fill="#fff"/>'),
  sanho: sv('<path d="M20 36V20M20 28q-9-1-9-12M11 20q-5-1-5-7M20 24q9-2 9-13M28 17q6-1 6-7M20 20V6" stroke="#f0707a" stroke-width="4.4" fill="none" stroke-linecap="round"/><g fill="#ffc2c0"><circle cx="20" cy="6" r="1.5"/><circle cx="6" cy="13" r="1.4"/><circle cx="34" cy="10" r="1.4"/></g>'),
  rong: sv('<path d="M13 37q-6-9 0-17t-1-16M21 37q6-10 0-18t2-16M29 37q-5-8 0-15t-1-12" stroke="#3f8a4a" stroke-width="5" fill="none" stroke-linecap="round"/><path d="M13 35q-5-8 0-15M21 35q5-9 0-16" stroke="#7cc268" stroke-width="1.5" fill="none"/>'),
  vaytl: sv('<path d="M20 3q16 8 14 20-3 10-14 14Q9 33 6 23 4 11 20 3z" fill="#2f8f8a"/><path d="M20 3q16 8 14 20-3 10-14 14z" fill="#1f6f74"/><path d="M11 13q9 7 18 0M9 21q11 9 22 0M12 29q8 6 16 0" stroke="#8ff0d8" stroke-width="1.7" fill="none"/>'),
  loluyen: sv('<path d="M8 36V17l5-9h14l5 9v19z" fill="#7d7974"/><path d="M13 8l3-6h8l3 6z" fill="#5f5b57"/><path d="M8 17h24M8 26h24M16 17v9M25 8v9M13 26v10M27 26v10" stroke="#5f5b57" stroke-width="1.3"/><path d="M14 36q0-13 6-13t6 13z" fill="#2b1a14"/><path d="M16 36q0-7 4-9 4 2 4 9z" fill="#ff7a2a"/><path d="M18 36q0-4 2-5 2 1 2 5z" fill="#ffd25a"/>'),
  thung: sv('<path d="M3 18q17-9 34 0-2 14-17 14T3 18z" fill="#a9783e"/><ellipse cx="20" cy="18" rx="17" ry="6" fill="#6e4a24"/><path d="M4 21q16 8 32 0M7 26q13 7 26 0M12 24l3 7M20 25v7M28 24l-3 7" stroke="#7c5426" stroke-width="1.3" fill="none"/><path d="M33 4 18 20" stroke="#8a5530" stroke-width="2.6"/><path d="M16 18l5 4-6 5z" fill="#c98b50"/>'),
  buom: sv('<path d="M3 27h34q-3 9-9 9H11q-6 0-8-9z" fill="#96592f"/><path d="M3 27h34l-1 3H4z" fill="#c98b50"/><path d="M19 27V3" stroke="#6e4527" stroke-width="2.4"/><path d="M21 4q12 8 13 20H21z" fill="#e2704a"/><path d="M17 7Q8 14 6 24h11z" fill="#f4e6c8"/><path d="M21 11h7M21 17h11" stroke="#b5432a" stroke-width="1.3"/>'),
  bua: sv('<path d="M20 2v7" stroke="#c8402e" stroke-width="2.4"/><circle cx="20" cy="20" r="12" fill="#f0c24a"/><circle cx="20" cy="20" r="9" fill="#2f8f8a"/><path d="M13 17q7 6 14 0M12 22q8 7 16 0" stroke="#8ff0d8" stroke-width="1.8" fill="none"/><circle cx="20" cy="18" r="3.4" fill="#fff4f2"/><path d="M14 31l-2 8M20 32v7M26 31l2 8" stroke="#c8402e" stroke-width="2.2"/>'),
  lac: sv('<path d="M4 22q8-3 12 0 2-9 9-13 1 6-2 11 7-1 12 4-7 1-12 4-6 4-12 2-5-2-7-8z" fill="#2f8f86"/><path d="M16 22q2-9 9-13 1 6-2 11z" fill="#e8b84a"/><path d="M16 23 2 21l9-3z" fill="#e8b84a"/><path d="M23 27l15 8-11-4M22 28l11 10" stroke="#e2603a" stroke-width="2" fill="none"/><circle cx="12" cy="20.5" r="1.4" fill="#1c1c1c"/><path d="M13 18q2-7 8-9" stroke="#e2603a" stroke-width="1.8" fill="none"/>'),
  rua: sv('<ellipse cx="18" cy="20" rx="12" ry="9.5" fill="#7a5a34"/><path d="M9 15l9-3 9 3 1 8-10 4-10-4z" fill="#b98a4a"/><path d="M18 12v15M9 15l19 8M28 15 8 23" stroke="#7a5a34" stroke-width="1.3"/><circle cx="33" cy="17" r="4.6" fill="#8fae6a"/><circle cx="34.5" cy="16" r="1.1" fill="#222"/><path d="M24 28q4 6 9 5-2-5-6-8zM10 27q-2 6-7 6 0-6 4-9z" fill="#5f8a4a"/>'),
  mulan: sv('<circle cx="20" cy="18" r="14" fill="#c8793a"/><path d="M7 28h26l3 8H4z" fill="#a35a28"/><circle cx="20" cy="18" r="8.5" fill="#7a4020"/><circle cx="20" cy="18" r="6.6" fill="#9fd8ea"/><path d="M15 16q3-4 7-3" stroke="#fff" stroke-width="1.8" fill="none"/><path d="M7 31h26" stroke="#e0a060" stroke-width="1.4" stroke-dasharray="1.5 3"/><path d="M20 4v-3h5" stroke="#a35a28" stroke-width="3" fill="none"/>'),
});
/** Icon dụng cụ k theo bậc t: thay màu phần kim loại. */
export function toolIc(k, t) {
  const c = TIERS[t].c,
    s = IC[k];
  if (k == 'can') return s.replaceAll('#5fb0d6', c[0]).replaceAll('#3f86ad', c[2]).replaceAll('#2d6485', c[2]);
  if (k == 'rod') return s.replaceAll('#9a6235', t ? c[0] : '#9a6235').replaceAll('#5e3820', c[2]);
  return s.replaceAll('#8fa3b5', c[0]).replaceAll('#e2ebf1', c[1]).replaceAll('#eef4f8', c[1]).replaceAll('#6f8598', c[2]);
}
export const TRAITS = ['hiếu động', 'ham ngủ', 'tò mò', 'nhút nhát', 'tham ăn', 'điệu đà', 'hay hát', 'gan dạ'];

/*
 * Dân làng. at: vùng sống ('home' quanh vườn nhà, còn lại là tên vùng trong B), dx/dz: lệch so với nhà mình.
 * likes: món thích (tặng được nhiều điểm thân). teach: công thức dạy dần, mỗi tim một món.
 */
export const VIL = [
  {
    id: 'tu',
    n: 'Bà Tư',
    sp: 'gau',
    look: { top: 'yem', c1: 8, c2: 6, hat: 'none', acc: 'kinh', c3: 6 },
    at: 'home',
    dx: -17,
    dz: 2,
    likes: ['bi', 'canhbi', 'banhbi', 'trung', 'sua'],
    hates: ['xr'],
    teach: ['canhbi', 'kinh', 'banhbi', 'nha', 'f_ke'],
    hi: 'Ồ, cháu mới về vườn hả? Bà là bà Tư, sống ngay cạnh đây. Có gì cứ ghé bà nhé.',
    lines: [
      'Bí ngô năm nay ngọt lắm, cháu trồng thử đi.',
      'Hồi trẻ bà nướng bánh cho cả làng ăn đấy.',
      'Nhà gỗ mà có cửa sổ trồng hoa thì xinh phải biết.',
      'Đất có phân bón thì cây lớn nhanh gấp rưỡi.',
    ],
  },
  {
    id: 'man',
    n: 'Cô Mận',
    sp: 'meo',
    look: { top: 'aolen', c1: 4, c2: 6, hat: 'no', acc: 'trong', c3: 1 },
    at: 'home',
    dx: 4.5,
    dz: -6.5,
    likes: ['ro', 'chep', 'hoi', 'canuong', 'so', 'tom'],
    hates: ['rau'],
    teach: ['lamp', 'f_den', 'tui', 'f_binh'],
    hi: 'Chào bạn mới! Mình là Mận, trông sạp chợ. Cá tươi là món mình mê nhất đó nha.',
    lines: [
      'Hôm nay sạp có hạt giống mới, ghé xem nha.',
      'Cá chép vàng hiếm lắm, câu được thì cho mình xem với!',
      'Đèn lồng thắp quanh vườn ban đêm đẹp mê ly.',
      'Bột gạo làm từ lúa, có bột mới nướng bánh được.',
    ],
  },
  {
    id: 'lua',
    n: 'Anh Lửa',
    sp: 'cao',
    look: { top: 'khoac', c1: 3, c2: 2, hat: 'rom', acc: 'khan', c3: 2 },
    at: 'maple',
    likes: ['nam', 'xoinam', 'banhthong', 'thong', 'canuong'],
    hates: ['sen'],
    teach: ['tent', 'khoac', 'nhachua', 'banhthong'],
    hi: 'Ê, khách lạ! Anh là Lửa, dựng lều giữa rừng phong để ngắm lá đỏ. Ngồi chơi đi.',
    lines: [
      'Gỗ phong cháy thơm lắm, đốt lửa trại là nhất.',
      'Nấm đỏ mọc dưới gốc phong, nhìn kỹ là thấy lấp lánh.',
      'Ngủ lều giữa rừng nghe gió thổi lá xào xạc, đã lắm.',
      'Nhựa thông dán gì cũng chắc, ở Rừng Thông có nhiều.',
    ],
  },
  {
    id: 'bong',
    n: 'Bé Bông',
    sp: 'tho',
    look: { top: 'vay', c1: 4, c2: 6, hat: 'vonghoa', acc: 'trong', c3: 4 },
    at: 'meadow',
    likes: ['dau', 'mutdau', 'banhdau', 'trung'],
    hates: ['xr', 'tre'],
    teach: ['mutdau', 'no', 'nhanam', 'vonghoa', 'banhdau'],
    hi: 'A! Bạn có thích hoa không? Bông thích hoa với dâu rừng nhất trên đời!',
    lines: [
      'Hoa dại ở đây kết vòng đội đầu xinh lắm.',
      'Dâu rừng chín đỏ ở Đồng Hoa, mình hái hoài không hết.',
      'Bông muốn có một chậu hoa trước cửa nhà.',
      'Nơ to đội lên trông như bướm ấy!',
    ],
  },
  {
    id: 'truc',
    n: 'Ông Trúc',
    sp: 'panda',
    look: { top: 'baba', c1: 3, c2: 2, hat: 'nonla', acc: 'trong', c3: 2 },
    at: 'bamboo',
    likes: ['mang', 'mangxao', 'trahoa', 'chesen'],
    hates: ['ca'],
    teach: ['mangxao', 'phan', 'trai'],
    hi: 'Chà chà, có khách. Lão là Trúc, sống với rừng tre đã sáu mươi năm.',
    lines: [
      'Tre dẻo mà bền, dựng chuồng gà là hợp nhất.',
      'Măng mọc sau mưa, nhớ đi nhặt sớm.',
      'Bù nhìn đội nón lá, quạ thấy là chạy mất dép.',
      'Chuồng bò cừu cần quặng sắt làm bản lề, tìm ở Núi Tuyết.',
    ],
  },
  {
    id: 'may',
    n: 'Chị Mây',
    sp: 'cuu',
    look: { top: 'aolen', c1: 5, c2: 6, hat: 'none', acc: 'tui', c3: 5 },
    at: 'rice',
    likes: ['rau', 'lua', 'chesen', 'xoinam', 'long'],
    hates: ['nam'],
    teach: ['aolen', 'f_sofa', 'vay'],
    hi: 'Chào em! Chị là Mây, thợ may trên ruộng bậc thang. Áo em mặc dễ thương ghê.',
    lines: [
      'Lông cừu xe thành len, đan áo ấm lắm.',
      'Cỏ sợi phơi khô bện được mũ rơm.',
      'Mùa lúa chín vàng cả sườn đồi, đẹp như tranh.',
      'Hoa dại giã ra nhuộm vải được nhiều màu lắm.',
    ],
  },
  {
    id: 'ven',
    n: 'Chú Vện',
    sp: 'cho',
    look: { top: 'yem', c1: 0, c2: 2, hat: 'rom', acc: 'trong', c3: 2 },
    at: 'shore',
    likes: ['canhca', 'chesen', 'so', 'tom', 'chep'],
    hates: ['dau'],
    teach: ['moi', 'canhca', 'f_ruong', 'chesen'],
    hi: 'Suỵt, nhẹ chân thôi kẻo cá chạy! Chú là Vện, ngày nào cũng ngồi câu ở hồ này.',
    lines: [
      'Có mồi câu thì cá cắn nhanh, lại hay gặp cá hiếm.',
      'Cá chép vàng chỉ có ở Hồ Gương với ao nhà cháu.',
      'Cá băng sống ở suối lạnh trên núi tuyết.',
      'Hạt sen hồ này nấu chè ngon nhất vùng.',
    ],
  },
  {
    id: 'suong',
    n: 'Bạn Sương',
    sp: 'capy',
    look: { top: 'aolen', c1: 1, c2: 6, hat: 'mulen', acc: 'khan', c3: 6 },
    at: 'snow',
    likes: ['tuyet', 'trahoa', 'sua', 'flan', 'banhsen'],
    hates: ['xr'],
    teach: ['trahoa', 'nhada', 'mulen'],
    hi: 'Brrr, lạnh ghê! Mình là Sương, một bạn capy sợ lạnh nè. Lên tới tận đây là giỏi lắm đó.',
    lines: [
      'Hoa tuyết nở giữa băng, pha trà thơm lạ lắm.',
      'Mũ len đội lên là hết lạnh tai.',
      'Mỏ quặng đỏ đỏ dưới chân núi, cầm cuốc chim mà đập.',
      'Tắm suối nước nóng xong uống sữa là nhất.',
    ],
  },
  // ---- dân các làng (at: 'v:<làng>', dx/dz lệch so với giữa làng) ----
  {
    id: 'v_mai',
    job: 'flow', // việc chính theo giờ làm (loại chỗ trong V.spots.lam)
    n: 'Chị Mai',
    sp: 'tho',
    look: { top: 'vay', c1: 4, c2: 6, hat: 'vonghoa', acc: 'none', c3: 3 },
    at: 'v:hoa',
    dx: 3,
    dz: 4,
    likes: ['hoa', 'dau', 'mutdau', 'trahoa', 'banhdau'],
    hates: ['tre'],
    teach: ['nhatron', 'f_cay', 'f_binh'],
    hi: 'Chào mừng tới Làng Hoa! Chị là Mai, trồng hoa quanh năm. Nhà tròn mái tranh ở đây là chị dựng đó.',
    lines: ['Mùa xuân cả làng ngập hoa, đẹp lắm em ạ.', 'Mái tranh dày thì mùa đông ấm, mùa hè mát.', 'Dâu rừng mà làm mứt thì chị mê nhất.'],
  },
  {
    id: 'v_gio',
    job: 'hive',
    n: 'Ông Gió',
    sp: 'cuu',
    look: { top: 'khoac', c1: 8, c2: 2, hat: 'mulen', acc: 'kinh', c3: 6 },
    at: 'v:hoa',
    dx: -4,
    dz: -2,
    likes: ['lua', 'botgao', 'banhbi', 'baonuong'],
    hates: ['xr'],
    teach: ['nhacoi', 'f_dongho'],
    hi: 'Hô hô, khách lạ! Ta là ông Gió, giữ cối xay của làng. Gió thổi là cánh quạt quay, lúa thành bột.',
    lines: ['Cối xay gió mà dựng trên đồi thì quay suốt ngày.', 'Bột gạo xay mịn thì bánh mới ngon.', 'Mưa to là cánh quạt quay nhanh lắm đấy.'],
  },
  {
    id: 'v_thong',
    job: 'paddy',
    n: 'Chú Thông',
    sp: 'gau',
    look: { top: 'baba', c1: 0, c2: 2, hat: 'nonla', acc: 'khan', c3: 1 },
    at: 'v:lua',
    dx: 4,
    dz: -3,
    likes: ['lua', 'botgao', 'canhca', 'ro'],
    hates: ['xr'],
    teach: ['nhaL', 'f_ban', 'f_ruong'],
    hi: 'Chào cháu! Chú là Thông, làm ruộng ở Làng Lúa. Nhà chú hai dãy nối chữ L, có góc vườn sau nhà.',
    lines: ['Lúa chín vàng cả triền đồi, cháu ra mà xem.', 'Ruộng bậc thang phải đắp bờ kỹ mới giữ nước.', 'Nhà chữ L thì một dãy ở, một dãy làm kho.'],
  },
  {
    id: 'v_na',
    job: 'pen',
    n: 'Bé Na',
    sp: 'meo',
    look: { top: 'yem', c1: 1, c2: 2, hat: 'rom', acc: 'none', c3: 4 },
    at: 'v:lua',
    dx: -3,
    dz: 3,
    likes: ['trung', 'flan', 'banhsen', 'sen'],
    hates: ['rau'],
    teach: ['f_tham', 'f_den'],
    hi: 'A, bạn mới! Na chăn vịt với đàn lợn của làng nè. Bạn có thích bánh flan không?',
    lines: ['Đàn lợn nhà Na ăn khoẻ lắm.', 'Gà mái mơ đẻ trứng to nhất làng.', 'Hạt sen nấu chè thì ngọt ơi là ngọt.'],
  },
  {
    id: 'v_ro',
    job: 'field',
    n: 'Già Rơ',
    sp: 'gau',
    look: { top: 'aolen', c1: 9, c2: 1, hat: 'none', acc: 'khan', c3: 1 },
    at: 'v:tre',
    dx: 2,
    dz: 4,
    likes: ['mang', 'mangxao', 'hoi', 'nam'],
    hates: ['flan'],
    teach: ['nharong', 'f_ke'],
    hi: 'Chào người từ xa tới. Già là Rơ, giữ nhà rông của Làng Tre. Mái nhà rông cao để thần gió nhìn thấy.',
    lines: ['Nhà rông là nơi cả làng tụ họp.', 'Măng tre mùa mưa là ngon nhất.', 'Muốn dựng nhà rông phải có thật nhiều tre và cỏ sợi.'],
  },
  {
    id: 'v_truc',
    job: 'field',
    n: 'Cô Trúc',
    sp: 'panda',
    look: { top: 'vay', c1: 3, c2: 6, hat: 'no', acc: 'tui', c3: 2 },
    at: 'v:tre',
    dx: -4,
    dz: -3,
    likes: ['mang', 'trahoa', 'chesen', 'so'],
    hates: ['xr'],
    teach: ['f_ghe', 'f_sofa'],
    hi: 'Xin chào! Trúc đan đồ tre bán cho cả thung lũng. Ghế tre của Trúc ngồi êm lắm đó.',
    lines: ['Tre già thì đan rổ, tre non thì làm măng.', 'Gió qua rừng tre nghe như tiếng sáo.', 'Trà hoa tuyết uống chiều mưa thì hết ý.'],
  },
  {
    id: 'v_bach',
    job: 'pen',
    n: 'Cụ Bách',
    sp: 'cao',
    look: { top: 'khoac', c1: 5, c2: 2, hat: 'none', acc: 'kinh', c3: 2 },
    at: 'v:phong',
    dx: 3,
    dz: -4,
    likes: ['banhthong', 'thong', 'trahoa', 'canhca'],
    hates: ['rau'],
    teach: ['nhaba', 'f_dongho', 'f_tu'],
    hi: 'Chào cháu. Cụ là Bách, thợ cả của Làng Phong. Nhà ba gian mái cong kia là cụ dựng từ thời còn trẻ.',
    lines: ['Đầu đao cong vút lên là để đón gió, tiễn mưa.', 'Gỗ phải phơi đủ một mùa thì nhà mới bền.', 'Lá phong đỏ rụng đầy sân, quét mãi không hết.'],
  },
  {
    id: 'v_dao',
    job: 'field',
    n: 'Chị Đào',
    sp: 'cho',
    look: { top: 'aolen', c1: 1, c2: 6, hat: 'rom', acc: 'none', c3: 3 },
    at: 'v:phong',
    dx: -3,
    dz: 3,
    likes: ['bi', 'banhbi', 'sua', 'trung'],
    hates: ['xr'],
    teach: ['f_bep', 'f_binh'],
    hi: 'Ơ, khách tới làng! Chị Đào nuôi bò với gà ở đây. Sữa bò sáng nay còn ấm đấy.',
    lines: ['Bò nhà chị hiền lắm, em vuốt ve thử đi.', 'Lợn mà được ăn bí thì mau lớn.', 'Mùa thu ở Làng Phong đỏ rực cả trời.'],
  },
  {
    id: 'v_sa',
    job: 'pen',
    n: 'Anh Sa',
    sp: 'cao',
    look: { top: 'baba', c1: 2, c2: 8, hat: 'mulen', acc: 'khan', c3: 8 },
    at: 'v:cat',
    dx: 4,
    dz: 2,
    likes: ['xr', 'quang', 'canuong', 'banhthong'],
    hates: ['sen'],
    teach: ['nhathap', 'f_den'],
    hi: 'Chào bạn! Mình là Sa, canh tháp ở Làng Cát. Đứng trên ban công tháp nhìn được cả đồi cát.',
    lines: ['Bão cát tới thì tháp đá vẫn vững.', 'Quả xương rồng ngọt hơn bạn tưởng đấy.', 'Đêm ở đồi cát nhiều sao lắm.'],
  },
  {
    id: 'v_hien',
    job: 'field',
    n: 'Bà Hiền',
    sp: 'cuu',
    look: { top: 'yem', c1: 7, c2: 2, hat: 'nonla', acc: 'kinh', c3: 6 },
    at: 'v:cat',
    dx: -4,
    dz: -3,
    likes: ['sua', 'long', 'chesen', 'banhsen'],
    hates: ['tom'],
    teach: ['f_sofa', 'f_tham'],
    hi: 'Chào cháu ngoan. Bà Hiền dệt vải bằng lông cừu. Ở xứ cát này, cái gì cũng phải bền.',
    lines: ['Lông cừu dệt chăn thì ấm cả mùa đông.', 'Giếng làng sâu lắm, nước mát quanh năm.', 'Cháu ghé chơi thường xuyên nhé.'],
  },
  {
    id: 'v_ngu',
    job: 'pier',
    n: 'Ông Ngư',
    sp: 'gau',
    look: { top: 'aolen', c1: 7, c2: 2, hat: 'nonla', acc: 'khan', c3: 7 },
    at: 'v:chai',
    likes: ['ro', 'chep', 'canuong', 'canhca'],
    hates: ['xr'],
    teach: ['canuong', 'f_ruong'],
    hi: 'Chào cháu! Ông là Ngư, cả đời đi thuyền trên Hồ Gương. Cầu tàu này ông với cả làng đóng đấy.',
    lines: ['Sáng sớm mặt hồ phẳng như gương, cá cắn câu nhiều nhất.', 'Cá phơi một nắng là ngon nhất.', 'Thuyền nan phải trét dầu rái mới không thấm nước.'],
  },
  {
    id: 'v_van',
    job: 'rack',
    n: 'Cô Vân',
    sp: 'meo',
    look: { top: 'vay', c1: 7, c2: 6, hat: 'rom', acc: 'tui', c3: 4 },
    at: 'v:chai',
    likes: ['chep', 'sen', 'chesen', 'trahoa'],
    hates: ['mang'],
    teach: ['f_den', 'f_cay'],
    hi: 'Ơ, khách tới làng chài à? Cô là Vân, đan lưới với phơi cá. Mèo như cô ở làng này sướng lắm nha.',
    lines: ['Chiều nào cũng có cá tươi.', 'Nhà sàn trên mặt nước mát rượi cả mùa hè.', 'Đêm trăng ra cầu tàu ngồi là đẹp nhất.'],
  },
];
