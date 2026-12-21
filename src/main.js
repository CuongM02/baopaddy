// Baopaddy: trạng thái, luật chơi, điều khiển và vòng lặp. Xem CLAUDE.md để biết bản đồ code.
import {
  T3,
  $,
  PI,
  sin,
  cos,
  hypot,
  min,
  max,
  floor,
  abs,
  atan2,
  clamp,
  lerp,
  sm,
  rng,
  rr,
  V,
  C,
  M4,
  Q,
  E,
  sph,
  cyl,
  box,
  limbTube,
  rock,
  part,
  bake,
  grp,
  CLS,
} from './kit.js';
import {
  IC,
  heart,
  CROPS,
  ITEMS,
  SEA,
  QUEST,
  FORAGE,
  FISH,
  DISHES,
  TRAITS,
  goods,
  RECIPES,
  RNAME,
  MATS,
  ORES,
  INGOTS,
  TIERS,
  SEAN,
  UPNEED,
  MSELL,
  GEAR,
  toolIc,
  BUILD,
  PIECES,
  PMATS,
  SAPS,
  ROOFR,
  WEAR,
  WEAR0,
  FABRIC,
  ANIMALS,
  PETS,
  VIL,
  FURN,
} from './data.js';
import { room, furn, WALLH } from './home.js';
import { chibi, quad, crow, building, ghostOf, SPECIES, LOOK0, SKIN, HAIRC, HAIRS } from './folk.js';
import { U, PAL, vm, glow, litterMat, mk, setFur } from './materials.js';
import { cropGeo, soilG, debris, pathG, lantern } from './crops.js';
import { buffalo, hen, duck, rabbit, deer, RIDEY, toolTiers } from './characters.js';
import { SFX, audio, audioState } from './sound.js';
import { makePost, QUALITY } from './post.js';
import {
  scene,
  cam,
  hemi,
  sun,
  touch,
  T,
  tk,
  POND,
  PR,
  FIRE,
  HOUSE,
  SHOP,
  col,
  lampPos,
  H,
  dirt,
  water,
  skyU,
  sky,
  moveHills,
  refreshEnv,
  flame,
  houseDoor,
  houseShell,
  DECK,
} from './world.js';
import { WL, EDGE, HALF, IN, biomeAt, BIOMES, B, mapCanvas, LABELS, LAKES, lakeWater, VILLAGES, villageCol, villageNear, pondAt, updateTerrain, moveWater, swell, seaDist, isSea } from './terrain.js';
import { buildWilds, updateWilds, oreOf, GIANTS } from './wilds.js';
import { buildVillages, updateVillages, villageSpin } from './village.js';
import {
  flora,
  updateFlora,
  floraDirty,
  cut,
  pushOut,
  nearSolid,
  markTile,
  setHole,
  setGrassDensity,
  ZERO,
  litter,
  forage,
  setForage,
  nearForage,
  spots,
  fordAt,
  treeProxy,
  held as treeHeld,
  CUTY,
  solidSrc,
  plantAt,
  nearStump,
  dug,
  young,
  sown,
  PID,
  BID,
  PALS,
  SPARE,
  setReach,
  solidsNear,
  addTree,
  dropTree,
  clearTrees,
  treeGeo,
} from './flora.js';
import { digger, stepStumps, clearStumps, stumpsOut } from './stumps.js';
import { cracker, stepShards, shardCount } from './rocks.js';
import { makeCoop } from './mates.js';
import { emote } from './emotes.js';
import { HOMER, packYard } from './yard.js';
import { makeFavors, split, JOBS } from './favor.js';
import { MOUTH, CY, DZ, LAKE, NODES, SAOLA, HANG, buildMouth, field, tint } from './cave.js';
import { makeMine } from './mines.js';
import { MINES, SPOTS, TRENCH, ISLES, isleAt, VOL, poolAt, lavaD, inCrater } from './lands.js';
import { buildPlaces, updatePlaces, deckAt, LOOT, DRUM } from './places.js';
import { buildSeafloor } from './seafloor.js';
import { makeTravel } from './travel.js';
import { ARMS, ARMK, ARMT, ARMNEED, HON, HONNEED, GIAP, GIAPK, GIAPT, giapNeed, giapDef, softOf, healOf, armIc, giapIc, armN, giapN, QUAI, KHI, TOC, TOCK, DAN } from './wardata.js';
import { armTiers, giapStr, warG, stepArms } from './arms.js';
import { makeFight } from './fight.js';
import { BAR0, fixBar, putBar, benchBar, dragSlots } from './hotbar.js';
import { makeNeeds, feedOf, drinkOf, cleanNeed, BAU } from './needs.js';
import { makeMobs, defOf } from './mobs.js';
import { buildCamps, campCol, makeCamps, CAMPS, ALTARS } from './camps.js';
import { makeSecret, chestsOf, HIDE } from './secret.js';
import { makeMarket, marketDay, marketSpot, blockStalls, MARKET, STALLS } from './market.js';
import { frames, stash, veil, grounds, WH, STEP, PMAX, floorAt, covers, pushFrames, stepFrames, slots as pieceSlots, parts as pieceParts, freshSpot, attach, detach, losing, loadFrames, preview, setFurn, itemSpot, itemAhead, addItem, dropItem, toW as frameW, ghosts, hushed, setHush, buried, setPal, unpack } from './frame.js';
setFurn(FURN);
setHush((L) => {
  for (const k of L) if (tiles.get(k)) tiles.get(k).visible = !hushed.has(k);
});
scene.add(flora);

if (touch) document.body.classList.add('tc');
const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
$('#coin').innerHTML =
  '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="11" fill="#d08a17"/><circle cx="12" cy="11" r="10" fill="#ffc94a"/><path d="M9 8h6v6H9z" fill="#b87612"/></svg><span></span>';

/* ---------- trạng thái lưu được ---------- */
const wmax = () => TIERS[G.tool.can].wat, // sức chứa bình tưới theo bậc
  KEY = 'baopaddy1',
  NT = 5, // số dụng cụ đứng đầu thanh đồ (không có số lượng)
  VK = ITEMS.findIndex((o) => o.k == 'vk'), // ô vũ khí, phím 0
  isSeed = (i) => i >= NT && i < VK;
const fresh = () => ({
  tiles: null,
  seed: { lua: 6, bi: 4, bao: 3, den: 2, path: 8, fence: 8, lamp: 2, fire: 1, tent: 0, moi: 0, phan: 0 },
  prod: {},
  coin: 40,
  day: 1,
  h: 8.5,
  sea: 2,
  q: 0,
  qn: 0,
  water: 20,
  known: {},
  p: [0, 5],
  egg: {},
  res: Object.fromEntries(Object.keys(MATS).map((k) => [k, 0])), // nguyên liệu thô
  look: { ...LOOK0 }, // loài, nón, áo, màu
  wear: [...WEAR0], // quần áo đã có
  know: {}, // công thức đã học (ngoài các món biết sẵn)
  farm: [], // thú nuôi: { id, k, n, b (ô gốc của chuồng), got (ngày thu), pet (ngày vuốt ve) }
  buddy: [], // thú cưng: { id, k, n, c, mode: 'theo' | 'trong' }
  adopt: 0, // đã nhận nuôi cún lạc chưa
  vil: {}, // dân làng: { pts (điểm thân), talk, gift (ngày) }
  furn: {}, // nội thất đã đóng, chưa đặt: mã -> số lượng
  rooms: {}, // đồ đặt trong từng nhà: 'home' hoặc ô gốc của nhà -> [{ k, x, z, r }]
  bench: 0, // đã tặng bàn chế tạo đầu game chưa
  st: [], // nhà tự ghép từng mảnh (cách ghi: đầu tệp frame.js)
  py: null, // độ cao bàn chân lúc lưu (đang đứng trên tầng mấy của nhà tự ghép)
  nid: 1,
  cut: {}, // id cây/đá đã lấy -> ngày lấy (cây có phần lẻ theo giờ); -1 là đã đào cả gốc, không mọc lại
  sap: {}, // cây con đang có, chưa trồng: loài -> số lượng
  tr: [], // cây tự trồng: { i (id), k (loài), x, z, s (dáng to nhỏ), r (góc), w: 1 khi còn là cây con chưa lớn đủ }; tuổi cây nằm trong cut
  idv: 3, // kiểu id cây (3: theo ô lưới trên bản đồ 720 m)
  fg: {}, // id quà đã nhặt -> ngày nhặt
  seen: {}, // vùng đã tới
  vseen: {}, // làng đã tới
  vis: '', // ô bản đồ đã đi qua
  ani: {}, // tên, chỗ ở, đã làm quen của từng bạn thú
  found: {}, // quà thiên nhiên đã tìm được
  fishN: {}, // cá đã câu
  job: {}, // việc đang nhận giúp dân làng: id dân -> { i, n } (xem favor.js)
  cave: {}, // hang pha lê: { seen, n: { số của mỏ: ngày lấy }, pet: ngày vuốt sao la, sao: 1 đã làm quen, ruong: 1 đã mở rương }
  mines: {}, // các hầm mỏ khác: khóa mỏ -> { seen, n, ruong } như cave
  tool: { hoe: 0, can: 0, axe: 0, pick: 0, rod: 0 }, // bậc của từng dụng cụ (TIERS trong data.js)
  gear: {}, // đồ đi biển đã làm: thuyền, mũ lặn
  boat: null, // thuyền của mình đậu ở đâu: { k, x, z, a }
  loot: {}, // rương báu đã mở
  lac: {}, // Chim Lạc: { on: 1 đã làm quen }
  tl: {}, // Thuồng Luồng: { seen, n (số ngọc đã tặng), day }
  ban: {}, // bạn dưới biển đã vuốt ve: khóa loài -> { n, day }
  mk: null, // đã mua bán gì ở phiên chợ hôm nay (xem market.js)
  dish: {}, // món đã nấu
  wx: 0, // thời tiết hôm nay: 0 nắng, 1 mưa
  // chiến đấu (số liệu ở wardata.js)
  hp: 100,
  arm: { kiem: 0, giao: -1, chuy: -1, cung: -1 }, // bậc từng món vũ khí, -1 là chưa có
  gp: { mu: -1, ao: -1, quan: -1, giay: -1 }, // bậc từng món giáp
  wk: 'kiem', // vũ khí đang dùng
  kham: {}, // tim nguyên tố khảm vào vũ khí: món -> lua, bang, sam, moc
  hg: 1, // có hiện áo giáp trên người không
  quai: 0, // quái vật: 0 bật, 1 hiền (chỉ đánh lại), 2 tắt
  mob: {}, // đã hạ mỗi loại bao nhiêu con; '@khóa' là số lần đánh tan trại bộ lạc
  camp: {}, // trại bộ lạc: { d: ngày đánh tan, o: đã mở rương tù trưởng, c: ngày lục từng thùng }
  boss: {}, // trùm triệu hồi đã hạ mấy lần; mỗi loại trùm thêm 10 máu tối đa
  dan: {}, // đàn tế đã dâng lễ ngày nào
  rg: {}, // rương bí mật: { d: ngày, o: các chỗ đã mở hôm đó, n: tổng số đã mở }
  dem: { d: 0, cay: 0, mo: 0, xong: {} }, // hôm nay đã chặt mấy cây, đập mấy tảng quặng, trùm nhỏ nào đã ra
  hq: 0, // đã chỉ cách đánh nhau chưa
  need: { an: 100, uong: 100, ben: 100 }, // thức ăn, nước uống, sức bền (needs.js)
  bau: BAU, // bầu nước mang theo còn mấy ngụm
  sinh: 0, // đói, khát, mệt: 0 bật, 1 tắt
  bar: [...BAR0], // thanh công cụ xếp thế nào: mỗi ô một khóa món, '' là ô trống (hotbar.js)
});
let fight = null, // máu, ra đòn (fight.js), mấy phần này dựng ở cuối tệp
  needs = null, // đói, khát, mệt (needs.js)
  mobs = null,
  camps = null,
  secret = null;
/** Sổ đếm của hôm nay, sang ngày mới thì về 0. */
const today = () => (G.dem.d == G.day ? G.dem : (G.dem = { d: G.day, cay: 0, mo: 0, xong: {} }));
let G = fresh();
let yard = null; // đang ghé vườn của bạn chơi cùng: { k (số của bạn), n (tên, đã esc), Y (vườn, xem yard.js) }
const load = () => {
  try {
    const s = JSON.parse(localStorage.getItem(KEY));
    return s && s.tiles ? s : null;
  } catch {
    return null;
  }
};
const save = () => {
  if (!playing) return;
  G.p = inside ? (inside.cave ? mouthAt(2.6) : inside.key == 'home' ? [HOUSE[0], HOUSE[1] + 6] : penFront(inside.key)) : [me.x, me.z];
  G.py = !inside && me.on && !(me.F && me.F.own) ? +me.base.toFixed(2) : null; // đứng trong nhà bạn chơi cùng: lần sau mở ra thì đứng dưới đất
  G.vis = vis.join('');
  try {
    localStorage.setItem(KEY, JSON.stringify(G));
  } catch {}
};
let playing = false;

let gl;
try {
  gl = new T3.WebGLRenderer({ canvas: $('#c'), antialias: false, powerPreference: 'high-performance' });
} catch (e) {
  $('#bPlay').textContent = 'Trình duyệt này không hỗ trợ 3D';
  throw e;
}
gl.shadowMap.enabled = true;
gl.shadowMap.type = T3.PCFSoftShadowMap;
gl.toneMapping = T3.NoToneMapping;
const post = makePost(gl, scene, cam);

/* ---------- đồ dựng được: lửa trại, lều ---------- */
const fireG = bake([
  ...Array.from({ length: 10 }, (_, i) =>
    part(rock(rr(0.13, 0.2), i + 40), i % 2 ? '#8d8880' : '#a59f94', [cos(i * 0.628) * 0.55, 0.06, sin(i * 0.628) * 0.55], [0, i, 0]),
  ),
  ...Array.from({ length: 5 }, (_, i) => {
    const a = i * 1.257;
    return part(
      limbTube(
        [
          [cos(a) * 0.42, 0.05, sin(a) * 0.42],
          [cos(a) * 0.15, 0.25, sin(a) * 0.15],
          [cos(a) * -0.04, 0.42, sin(a) * -0.04],
        ],
        0.07,
        0.05,
        8,
        8,
      ),
      '#3d261a',
      undefined,
      undefined,
      undefined,
      5,
    );
  }),
]);
const tentG = (() => {
  const prism = new T3.CylinderGeometry(1.15, 1.15, 2.3, 3, 1).rotateX(-PI / 2).translate(0, 0.575, 0),
    door = new T3.ShapeGeometry(new T3.Shape([new T3.Vector2(-0.45, 0), new T3.Vector2(0.45, 0), new T3.Vector2(0, 1.1)]));
  return bake([
    part(box(2.3, 0.04, 2.7, 0.01), '#e9c987', [0, 0.02, 0.1]),
    part(prism, '#e2502e', [0, 0.03, 0]),
    part(door, '#5e2416', [0, 0.04, 1.165]),
    part(cyl(0.035, 0.035, 2, 8), '#7c4a28', [0, 1, 1.2]),
    part(cyl(0.035, 0.035, 2, 8), '#7c4a28', [0, 1, -1.2]),
    part(cyl(0.012, 0.012, 2.5, 4), '#e9c987', [0, 1.75, 0], [PI / 2, 0, 0]),
    ...[-1, 1].flatMap((s) => [part(cyl(0.03, 0.02, 0.3, 6), '#8a5530', [s * 1.15, 0.12, 1.05]), part(cyl(0.03, 0.02, 0.3, 6), '#8a5530', [s * 1.15, 0.12, -1.05])]),
  ]);
})();
const fires = []; // lửa trại đã dựng: { x, z, f (ngọn lửa) }

/* ---------- ô đất ---------- */
const tiles = new Map(),
  tg = new T3.Group();
scene.add(tg);
const stage = (t) => (t.g >= 1 ? 3 : t.g > 0.5 ? 2 : t.g > 0.12 ? 1 : 0);
const spinners = new Set(); // cánh quạt cối xay gió đang quay
/** Các ô đang hiện: vườn mình, hoặc vườn của bạn đang ghé. Luật chơi (lớn lên, quạ, lưu) luôn dùng G.tiles. */
const land = () => (yard ? yard.Y.t : G.tiles);
/** Ô trong vườn mình vừa đổi: vẽ lại, trừ khi đang xem vườn của bạn. */
const drawMine = (k) => yard || draw(k);
function draw(k) {
  const o = tiles.get(k);
  if (o) {
    if (o.userData.spin) spinners.delete(o.userData.spin);
    tg.remove(o);
    tiles.delete(k);
    const fi = fires.findIndex((f) => f.k == k);
    if (fi >= 0) fires.splice(fi, 1);
  }
  const t = land()[k];
  markTile(k, !!t);
  if (!t) return;
  const [i, j] = k.split(',').map(Number),
    g = new T3.Group();
  g.position.set(i * T, H(i * T, j * T), j * T);
  if (t.t == 'occ') return; // ô phụ của công trình lớn: chỉ xóa cỏ
  if (t.t == 'b' || NEWB.includes(t.t)) {
    // công trình: đặt ở giữa chân đế, quay theo t.r (bội của 90 độ)
    const w = t.w || 1,
      d = t.d || 1,
      cx = (i + (w - 1) / 2) * T,
      cz = (j + (d - 1) / 2) * T;
    g.position.set(cx, footY(i, j, w, d), cz);
    const m = building(t.b || t.t);
    m.rotation.y = (t.r || 0) * (PI / 2);
    g.add(m);
    if (m.userData.spin) spinners.add((g.userData.spin = m.userData.spin));
    tg.add(g);
    tiles.set(k, g);
    return;
  }
  if (t.t == 'soil') {
    const s = mk(soilG[t.w > 0 ? 1 : 0], vm, false);
    s.position.y = 0.02;
    g.add(s);
    t.c && addCrop(g, t, i, j);
  } else if (t.t == 'path') g.add(mk(pathG, vm, false));
  else if (t.t == 'fence') {
    const L = [
      part(
        limbTube(
          [
            [0, 0, 0],
            [0.01, 0.5, 0.01],
            [0, 0.97, 0],
          ],
          0.105,
          0.085,
          8,
          14,
        ),
        '#b5763f',
      ),
      part(cyl(0.07, 0.09, 0.03, 14), '#d6a060', [0, 0.98, 0]),
    ];
    for (const [a, b] of [
      [1, 0],
      [0, 1],
      [-1, 0],
      [0, -1],
    ])
      if ((land()[i + a + ',' + (j + b)] || {}).t == 'fence')
        for (const y of [0.35, 0.7])
          L.push(part(a ? box(T / 2, 0.09, 0.06) : box(0.06, 0.09, T / 2), '#c98b50', [(a * T) / 4, y, (b * T) / 4]));
    g.add(mk(L));
  } else if (t.t == 'lamp') {
    g.add(
      mk([
        part(
          limbTube(
            [
              [0, 0, 0],
              [0.015, 1, 0.01],
              [0, 2.12, 0],
            ],
            0.085,
            0.06,
            10,
            12,
          ),
          '#8a5530',
        ),
        part(
          limbTube(
            [
              [-0.12, 2, 0],
              [0.2, 2.04, 0],
              [0.44, 2.08, 0],
            ],
            0.04,
            0.03,
            6,
            9,
          ),
          '#8a5530',
        ),
        part(
          limbTube(
            [
              [0.02, 1.65, 0],
              [0.12, 1.85, 0],
              [0.28, 2.03, 0],
            ],
            0.026,
            0.022,
            6,
            8,
          ),
          '#7c4a28',
        ),
        part(cyl(0.006, 0.006, 0.18, 5), '#5e3820', [0.4, 1.98, 0]),
        ...[0, 1, 2, 3, 4].map((q) => part(rock(0.12, q, 2), '#9a958c', [cos(q * 1.257) * 0.15, 0.03, sin(q * 1.257) * 0.15])),
      ]),
      mk(lantern(0.4, 1.68, 0, 1.15), glow),
    );
  } else if (t.t == 'fire') {
    g.add(mk(fireG));
    const f = flame.clone();
    f.position.set(0, 0.1, 0);
    f.scale.setScalar(0.8);
    g.add(f);
    fires.push({ k, x: i * T, z: j * T, y: g.position.y, f });
  } else if (t.t == 'tent') {
    const m = mk(tentG);
    m.rotation.y = rAng(t);
    g.add(m);
  } else {
    const m = mk(debris[t.t]);
    m.rotation.y = (i * 7 + j * 3) % 6;
    g.add(m);
  }
  tg.add(g);
  tiles.set(k, g);
}
function addCrop(g, t, i, j) {
  t.s = stage(t);
  const [a, b] = cropGeo(t.c, t.s),
    c = grp(mk(a));
  if (b) c.add(mk(b, glow));
  c.position.y = 0.08;
  c.rotation.y = (i * 2.3 + j * 1.7) % 6;
  c.userData.pop = 0;
  g.add(c);
  g.userData.crop = c;
}
const around = (k) => {
  const [i, j] = k.split(',').map(Number);
  return [k, i + 1 + ',' + j, i - 1 + ',' + j, i + ',' + (j + 1), i + ',' + (j - 1)];
};
const redraw = (k) => {
  for (const q of around(k)) if (q == k || (land()[q] || {}).t == 'fence') draw(q);
};
const SOLIDS = ['tree', 'bamboo', 'cactus', 'rock'];
/** Góc quay của đồ đặt trên ô: bản lưu cũ ghi radian, bản mới ghi số lần quay 90 độ. */
const rAng = (t) => (t.r > 3 || t.r % 1 ? t.r : (t.r || 0) * (PI / 2));
const NEWB = ['ghe', 'chau', 'bu', 'gieng', 'nhacho', 'lo', 'ban', 'loluyen']; // đồ 1 ô vẽ bằng building()
/** Độ cao chân đế: trung bình độ cao các ô dưới công trình. */
function footY(i, j, w, d) {
  let s = 0;
  for (let a = 0; a < w; a++) for (let b = 0; b < d; b++) s += H((i + a) * T, (j + b) * T);
  return s / (w * d);
}
/** Ô gốc và kích thước của công trình chiếm ô k (hoặc null). */
function buildAt(k) {
  let t = land()[k];
  if (!t) return null;
  if (t.t == 'occ') {
    k = t.at;
    t = land()[k];
  }
  if (!t) return null;
  if (t.t == 'b') return { k, t, b: t.b };
  if (BUILD[t.t]) return { k, t, b: t.t };
  return null;
}
/** Cây của bạn chơi cùng không cản mình cuốc, xây (chỗ mình làm thì cây đó ẩn đi). */
const mineS = (s) => (s && s.id < BID ? s : null);
/** Ô k có cuốc hoặc đặt đồ được không: đất bằng, không ngập, không vướng cây đá nhà cửa. */
const free = (k) => {
  const [i, j] = k.split(',').map(Number),
    x = i * T,
    z = j * T,
    h = H(x, z);
  if (max(abs(x), abs(z)) > EDGE - 6 || h < WL + 0.3 || covers(x, z, 0.5)) return false;
  for (const [a, b] of [
    [0.6, 0.6],
    [-0.6, 0.6],
    [0.6, -0.6],
    [-0.6, -0.6],
  ])
    if (abs(H(x + a, z + b) - h) > 0.3) return false;
  return (
    hypot(x - POND[0], z - POND[1]) > PR + 1.1 &&
    col.every((c) => hypot(c[0] - x, c[1] - z) > c[2] + 0.35) &&
    !mineS(nearSolid(x, z, 0.35, SOLIDS)) &&
    !mineS(nearStump(x, z, 0.35)) &&
    !fordAt(x, z)
  );
};
function seedWorld() {
  const r = rng(5),
    t = (G.tiles = {});
  for (let i = -2; i <= 3; i++)
    for (let j = -1; j <= 2; j++) {
      const k = i + ',' + j;
      if (j == -1) t[k] = { t: 'soil', w: i < 1 ? 30 : 0, c: 'lua', g: 1 };
      else if (j == 0) t[k] = { t: 'soil', w: 20, c: i < 1 ? 'bi' : 'bao', g: i < 1 ? 1 : i == 1 ? 1 : 0.6 };
      else if (j == 1) t[k] = { t: 'soil', w: i < 0 ? 25 : 0, c: i < 1 ? 'den' : 'lua', g: i == -2 ? 1 : i < 1 ? 0.55 : 0.3 };
      else if (i < 1) t[k] = { t: 'soil', w: 0 };
    }
  for (const k of ['-4,-2', '-4,-1', '5,-2', '5,-1']) t[k] = { t: 'fence' };
  t['-4,-3'] = { t: 'lamp' };
  t['5,-3'] = { t: 'lamp' };
  t['6,4'] = { t: 'lamp' };
  t['-7,5'] = { t: 'lamp' };
  giveBench();
  let n = 0;
  while (n < 30) {
    const i = floor(r() * 34 - 17),
      j = floor(r() * 34 - 17),
      k = i + ',' + j;
    if (t[k] || !free(k) || dirt(i * T, j * T) > 0.2 || (abs(i) < 6 && abs(j) < 5) || hypot(i * T, j * T - 5) < 3) continue;
    t[k] = { t: ['rock', 'log', 'weed'][n % 3] };
    n++;
  }
}

/* ---------- nhân vật và thú ---------- */
let hero = chibi(LOOK0);
scene.add(hero.root);
/** Dựng lại nhân vật chính theo G.look (đổi loài, quần áo, màu). */
function rebuildHero() {
  scene.remove(hero.root);
  hero.root.traverse((o) => o.geometry && !o.geometry.isInstancedBufferGeometry && o.geometry.dispose());
  hero = chibi(G.look);
  scene.add(hero.root);
  heroTools();
  pick(sel < 0 ? null : sel);
}
let travel = null; // thuyền, lặn, Chim Lạc (travel.js), dựng ở cuối tệp
const away = () => !!travel && travel.busy(); // đang trên thuyền, dưới nước hoặc trên lưng chim
// up: đang trên bậc thang, hiên nhà sàn. base: độ cao chỗ chân đứng; on: đang đứng trên nhà tự ghép
const me = { up: false, fy: 0, base: 0, on: false, x: 0, z: 5, y: 0, ry: PI, vx: 0, vz: 0, ph: 0, act: null, ride: false, sit: null, swim: false, fish: null, jy: 0, jv: 0, land: 0 };
const hashS = (s) => [...s].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7);
const mkA = (o) => {
  Object.assign(o, { w: rr(1, 4), tx: o.x, tz: o.z, ph: 0, happy: 0, flee: 0, ry: o.ry ?? rr(0, 6), tr: o.tr || TRAITS[hashS(o.id) % TRAITS.length] });
  scene.add(o.root);
  return o;
};
const bufA = mkA({ id: 'buf', n: 'Mộng', ...buffalo(), x: 7, z: -6.2, ry: -0.6, home: [8, -4.5], rad: 4, sp: 0.7, r: 0.95, kind: 'buf' });
const KINDN = { buf: 'trâu', trau: 'trâu', lon: 'lợn', hen: 'gà', rab: 'thỏ', deer: 'hươu', ga: 'gà', bo: 'bò', cuu: 'cừu', cho: 'cún', meo: 'mèo' };
const pets = [
  bufA,
  ...[
    ['Bông', '#fff4e0', -6, -4],
    ['Mơ', '#fff4e0', -9, -3],
    ['Nâu', '#c9793c', -7.5, -5.5],
  ].map(([n, c, x, z], i) => mkA({ id: 'hen' + i, n, ...hen(c), x, z, home: [-8, -3.5], rad: 3.6, sp: 0.9, r: 0.3, kind: 'hen' })),
];
// thú hoang: thỏ ở đồng hoa, hươu ở rừng phong và rừng thông. Thỉnh thoảng có con màu hiếm.
{
  const rn = rng(42),
    RN = ['Mochi', 'Bông Gòn', 'Đậu', 'Kem', 'Xôi', 'Mây', 'Nấm', 'Bơ', 'Sữa', 'Mít'],
    DN = ['Sao', 'Lộc', 'Mai', 'Gió', 'Nắng', 'Suối', 'Trăng', 'Sương'];
  const R1 = [...spots(B.meadow, 10, 3), ...spots(B.home, 2, 4), ...spots(B.rice, 3, 5)];
  R1.forEach(([x, z], i) => {
    const rare = rn() < 0.14;
    pets.push(
      mkA({
        id: 'r' + i,
        n: RN[i % RN.length],
        ...rabbit(rare ? '#f6f9ff' : ['#c8a27a', '#f2ece2', '#8a8580', '#d9b48c'][i % 4]),
        rare: rare && 'Thỏ tuyết',
        x,
        z,
        home: [x, z],
        rad: 7,
        sp: 1.1,
        r: 0.28,
        kind: 'rab',
        wild: 1,
      }),
    );
  });
  [...spots(B.maple, 6, 6), ...spots(B.pine, 6, 7)].forEach(([x, z], i) => {
    const rare = rn() < 0.15;
    pets.push(
      mkA({
        id: 'd' + i,
        n: DN[i % DN.length],
        ...deer(i % 2 == 0, rare ? '#efe9de' : '#b4723f'),
        rare: rare && 'Hươu bạch',
        x,
        z,
        home: [x, z],
        rad: 12,
        sp: 0.9,
        r: 0.6,
        kind: 'deer',
        wild: 1,
      }),
    );
  });
}
const ducks = [0, 1, 2].map((i) => {
  const m = duck(i > 0);
  scene.add(m);
  return m;
});
// vịt trời bơi theo đàn trên các hồ
const flocks = [
  [LAKES[0][0], LAKES[0][1], LAKES[0][2] * 0.3],
  [LAKES[1][0], LAKES[1][1], LAKES[1][2] * 0.3],
  [LAKES[2][0] + LAKES[2][2] * 0.15, LAKES[2][1] + LAKES[2][2] * 0.4, 6],
  ...VILLAGES.flatMap((V) => V.ducks),
].map(([x, z, r, y = WL]) => ({
  x,
  z,
  r,
  y, // ao làng có mặt nước riêng
  d: [0, 1, 2, 3].map((i) => {
    const m = duck(i > 0);
    scene.add(m);
    return m;
  }),
}));

/* ---------- các làng (vplan.js, village.js): thú trong chuồng và thả rông ---------- */
buildVillages(scene);
{
  const NM = {
      trau: ['Mực', 'Đen', 'Cò', 'Mốc'],
      bo: ['Bê', 'Vàng', 'Sữa', 'Đốm', 'Nâu'],
      lon: ['Ỉn', 'Mập', 'Hồng', 'Ủn', 'Tròn'],
      londen: ['Mun', 'Than', 'Nhọ', 'Đen Láy'],
      hen: ['Mái Mơ', 'Cục Tác', 'Vàng Anh', 'Lông Nâu', 'Chíp', 'Mào Đỏ', 'Trứng Vịt'],
      cuu: ['Bông', 'Mây', 'Kẹo Bông', 'Len', 'Xoăn'],
    },
    HEN = ['#fff4e0', '#c9793c', '#8a5a34', '#f4efe4'],
    BO = ['#f4efe4', '#c98a4e', '#5e3a22'];
  const model = (k, i) =>
    ({
      trau: () => [buffalo(), { sp: 0.55, r: 0.9 }],
      bo: () => [quad('bo', BO[i % 3], '#fff4e2', '#4a3228'), { sp: 0.6, r: 0.65 }],
      lon: () => [quad('lon', '#f2b2b6', '#f8d0d3', '#c97b86'), { sp: 0.7, r: 0.5 }],
      londen: () => [quad('lon', '#3e3434', '#5a4c4c', '#2a2222'), { sp: 0.75, r: 0.5 }],
      hen: () => [hen(HEN[i % 4]), { sp: 0.9, r: 0.3 }],
      cuu: () => [quad('cuu', '#fbf6ec', '#fffaf0', '#4a3228'), { sp: 0.6, r: 0.55 }],
    })[k]();
  VILLAGES.forEach((V, vi) =>
    V.ani.forEach((a, i) => {
      const [m, o] = model(a.k, i + vi),
        q = (i * 2.4 + vi) % 6.28,
        d = a.rad * 0.5;
      pets.push(
        mkA({
          id: `v${V.k}_${a.k}${i}`,
          n: NM[a.k][(i + vi) % NM[a.k].length],
          ...m,
          x: a.x + cos(q) * d,
          z: a.z + sin(q) * d,
          home: [a.x, a.z],
          rad: a.rad,
          ...o,
          kind: a.k == 'londen' ? 'lon' : a.k,
          vil: V.k,
        }),
      );
    }),
  );
}

/* ---------- dân làng ---------- */
/** Chỗ ở của dân làng: quanh vườn nhà, giữa một vùng, hoặc bờ Hồ Gương. */
function vilHome(v, i) {
  if (v.at == 'home') return [HOUSE[0] + v.dx, HOUSE[1] + v.dz + 12];
  if (v.at.startsWith('v:')) {
    // chỗ đứng định sẵn trong bố cục làng, theo thứ tự dân của làng đó
    const V = VILLAGES.find((q) => q.k == v.at.slice(2)),
      j = VIL.filter((q) => q.at == v.at).indexOf(v);
    return V.folk[j % V.folk.length];
  }
  if (v.at == 'shore') {
    let [x, z] = LAKES[0];
    while (WL - H(x, z) > -0.3 && x > 60) x -= 0.5;
    return [x - 1.5, z];
  }
  const p = spots(B[v.at], 1, 300 + i)[0];
  return p || [0, 0];
}
const folk = VIL.map((v, i) => {
  const vil = v.at.startsWith('v:'),
    m = chibi({ sp: v.sp, ...v.look }, { noTools: !vil, res: 30 }),
    [x, z] = vilHome(v, i);
  for (const t of m.hold.children) t.visible = false;
  scene.add(m.root);
  const f = { v, m, x, z, home: [x, z], tx: x, tz: z, w: rr(1, 4), ph: 0, ry: rr(0, 6), face: 0 };
  if (vil) dayPlan(f);
  return f;
});
/* ---------- lịch một ngày của dân làng ----------
 * Mỗi khung giờ một chỗ: ngu (đã vào nhà, ẩn), nha (trước hiên), lam/lam2 (việc sáng, chiều), san/san2 (nghỉ trưa, chiều tối).
 * Một giờ trong game là 10 giây thật, nên cả ngày chỉ chừng 4 phút. */
const DAY = [
  [0, 'ngu'],
  [5.5, 'nha'],
  [6.5, 'lam'],
  [11, 'san'],
  [13.5, 'lam2'],
  [17, 'san2'],
  [19.5, 'nha'],
  [21.5, 'ngu'],
];
/** Gán nhà, chỗ làm sáng và chiều cho dân làng theo nghề v.job và thứ tự trong làng. */
function dayPlan(f) {
  const v = f.v,
    V = VILLAGES.find((q) => q.k == v.at.slice(2)),
    mates = VIL.filter((q) => q.at == v.at),
    j = mates.indexOf(v),
    S = V.spots,
    job = S.lam.filter((q) => q.k == v.job),
    pool = job.length ? job : S.lam,
    am = pool[j % pool.length],
    other = S.lam.filter((q) => q !== am && q.k != am.k);
  f.V = V;
  f.j = j;
  f.off = ((VIL.indexOf(v) * 0.37) % 0.8) - 0.4; // lệch giờ mỗi người một chút, đỡ đi cùng lúc
  f.house = S.nha[floor(((j + 0.5) * S.nha.length) / mates.length) % S.nha.length]; // nhà rải đều trong làng
  f.lam = [am, pool.length > 1 ? pool[(j + 1) % pool.length] : other.length ? other[j % other.length] : am];
}
/** Khung giờ hiện tại và chỗ phải đến. Mưa, tuyết thì về nhà trú. */
function plan(f) {
  const h = (G.h + f.off + 24) % 24,
    m = f.mk && marketSpot(f.v.id, G.h);
  if (m) return market.live() ? ['cho', m] : ['ve', f.away];
  const S = f.V.spots;
  let slot = 'ngu';
  for (const [t, k] of DAY) if (h >= t) slot = k;
  if (G.wx && slot != 'ngu') slot = 'nha';
  if (slot == 'ngu' || slot == 'nha') return [slot, f.house];
  // cả làng nghỉ cùng một chỗ để gặp nhau tán chuyện
  if (slot[0] == 's') return [slot, S.san[(slot == 'san2' ? 1 : 0) % S.san.length]];
  return [slot, f.lam[slot == 'lam2' ? 1 : 0]];
}
/** Hai người cùng một chỗ thì đứng lệch sang hai bên. */
function goal(f, s) {
  if (s.one) return [s.x, s.z];
  const sd = f.j % 2 ? 0.8 : -0.8;
  return [s.x + cos(s.ry) * sd, s.z - sin(s.ry) * sd];
}
const PADDY = ['cấy lúa', 'làm cỏ lúa', 'gặt lúa', 'dọn ruộng'];
const actOf = (s) => (s.k == 'paddy' ? PADDY[G.sea] : s.act);
/** Ngày chợ phiên: người có sạp và người đi chơi chợ tới cổng Làng Lúa rồi đi bộ vào; tan chợ thì ra cổng, về làng mình. */
function toMarket(f) {
  const go = market.live() && marketSpot(f.v.id, G.h);
  if (go && !f.mk) {
    f.mk = 1;
    f.V0 = f.V;
    f.back = [f.x, f.z];
    if (f.V != MARKET.V) [f.x, f.z] = [MARKET.gate[0] + rr(-1.5, 1.5), MARKET.gate[1] + rr(-1.5, 1.5)];
    f.V = MARKET.V;
    f.away = { x: f.x, z: f.z, ry: PI, pose: 'idle', act: 'về', k: 'cho', one: 1 };
    f.s = null;
  } else if (f.mk && !go && f.slot == 've' && f.arr) {
    f.mk = 0;
    f.V = f.V0;
    f.s = f.slot = null;
    if (f.V != MARKET.V) [f.x, f.z] = f.back;
    [f.tx, f.tz] = [f.x, f.z];
  }
}
/** Đang làm gì, để hiện khi đứng cạnh và trên bản đồ. */
function doing(f) {
  if (!f.s) return '';
  if (f.slot == 've') return 'đang về nhà';
  if (!f.arr) return { cho: 'đang đi chợ', ngu: 'đang về nhà ngủ', nha: 'đang về nhà', san: 'đang ra ' + f.s.at, san2: 'đang ra ' + f.s.at }[f.slot] || 'đang đi làm';
  if (f.slot == 'nha' && G.wx) return 'đang trú mưa';
  return 'đang ' + actOf(f.s);
}
const hearts = (id) => min(10, floor(((G.vil[id] || {}).pts || 0) / 3));
const likes = (v, k) => v.likes.includes(k) || (FISH[k] && v.likes.includes('ca'));
const hates = (v, k) => v.hates.includes(k) || (FISH[k] && v.hates.includes('ca'));

/* ---------- thú nuôi và thú cưng ---------- */
const stock = []; // thú nuôi đang có trên cảnh (cũng nằm trong pets)
const buddies = []; // thú cưng
function farmModel(k, i) {
  if (k == 'ga') return hen(['#fff4e0', '#c9793c', '#f4efe4', '#8a5a34'][i % 4]);
  if (k == 'bo') return quad('bo', '#f4efe4', '#fff4e2', '#4a3228');
  return quad('cuu', '#fbf6ec', '#fffaf0', '#4a3228');
}
/** Chỗ thú nuôi ra vào: trước cửa chuồng. */
function penFront(bk) {
  const bt = land()[bk];
  if (!bt) return [HOUSE[0], HOUSE[1] + 8];
  const [i, j] = bk.split(',').map(Number),
    w = bt.w || 1,
    d = bt.d || 1,
    cx = (i + (w - 1) / 2) * T,
    cz = (j + (d - 1) / 2) * T,
    a = (bt.r || 0) * (PI / 2),
    off = (bt.r % 2 ? w : d) * T * 0.5 + 1.4;
  return [cx + sin(a) * off, cz + cos(a) * off];
}
function spawnFarm(f, i) {
  const m = farmModel(f.k, i),
    [x, z] = penFront(f.b);
  const a = mkA({ id: 'farm' + f.id, n: f.n, ...m, x: x + rr(-1, 1), z: z + rr(-1, 1), home: [x, z], rad: 3, sp: f.k == 'ga' ? 0.9 : 0.6, r: f.k == 'ga' ? 0.3 : 0.65, kind: f.k, farm: f });
  pets.push(a);
  stock.push(a);
}
function spawnBuddy(b) {
  const sp = PETS[b.k],
    col = sp.cols[b.c % sp.cols.length],
    m = quad(b.k, col, '#fff4e2', b.k == 'cho' ? '#8a5a34' : col);
  const a = mkA({ id: 'bud' + b.id, n: b.n, ...m, x: me.x + 1.5, z: me.z + 1.5, home: [HOUSE[0] + 3, HOUSE[1] + 8], rad: 6, sp: 1.4, r: 0.32, kind: b.k, bud: b });
  pets.push(a);
  buddies.push(a);
  return a;
}
// cún lạc ngồi gần nhà, chờ được nhận nuôi
const stray = mkA({ id: 'stray', n: 'Cún lạc', ...quad('cho', '#d9a066', '#fff4e2', '#8a5a34'), x: HOUSE[0] + 5, z: HOUSE[1] + 9, home: [HOUSE[0] + 5, HOUSE[1] + 9], rad: 1.5, sp: 0.8, r: 0.32, kind: 'stray' });
pets.push(stray);
function clearStock() {
  for (const a of [...stock, ...buddies]) {
    scene.remove(a.root);
    pets.splice(pets.indexOf(a), 1);
  }
  stock.length = buddies.length = 0;
}

/* ---------- quạ ---------- */
const crows = []; // { o, k, st: 'in' | 'peck' | 'out', t, x, y, z, sx, sy, sz }
let crowT = 20;
const crowPool = [0, 1, 2].map(() => {
  const c = crow();
  c.root.visible = false;
  scene.add(c.root);
  return c;
});

/* ô đang nhắm */
const cur = new T3.Mesh(
  (() => {
    const s = new T3.Shape(),
      h = new T3.Path(),
      rq = (p, w, r) => {
        p.moveTo(-w + r, -w);
        p.lineTo(w - r, -w);
        p.quadraticCurveTo(w, -w, w, -w + r);
        p.lineTo(w, w - r);
        p.quadraticCurveTo(w, w, w - r, w);
        p.lineTo(-w + r, w);
        p.quadraticCurveTo(-w, w, -w, w - r);
        p.lineTo(-w, -w + r);
        p.quadraticCurveTo(-w, -w, -w + r, -w);
      };
    rq(s, 0.63, 0.18);
    rq(h, 0.56, 0.13);
    s.holes.push(h);
    return new T3.ShapeGeometry(s).rotateX(-PI / 2);
  })(),
  new T3.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.75, depthWrite: false }),
);
scene.add(cur);
/* phao câu và dây */
const bob = mk([part(sph(0.07, 12, 8), '#e2502e', [0, 0.03, 0]), part(sph(0.072, 12, 8), '#fff6e6', [0, 0.08, 0], undefined, [1, 0.5, 1])], vm, false);
bob.visible = false;
scene.add(bob);
const lineG = new T3.BufferGeometry().setAttribute('position', new T3.BufferAttribute(new Float32Array(6), 3)),
  fline = new T3.Line(lineG, new T3.LineBasicMaterial({ color: 0xf3efe6 }));
fline.frustumCulled = false;
fline.visible = false;
scene.add(fline);
/* lá rơi, mảnh vụn, đom đóm, mưa */
const NF = touch ? 70 : 150,
  fall = new T3.InstancedMesh(new T3.PlaneGeometry(0.2, 0.2), litterMat, NF);
fall.frustumCulled = false;
scene.add(fall);
const fd = Array.from({ length: NF }, () => [rr(-18, 18), rr(0, 11), rr(-18, 18), rr(0, 6), rr(0.5, 1.1)]);
const NB = 90,
  bits = new T3.InstancedMesh(sph(0.045, 8, 6), new T3.MeshLambertMaterial(), NB);
bits.frustumCulled = false;
for (let i = 0; i < NB; i++) {
  bits.setMatrixAt(i, ZERO);
  bits.setColorAt(i, C('#fff'));
}
scene.add(bits);
const bd = Array.from({ length: NB }, () => ({ l: 0 }));
let bi = 0;
const burst = (x, y, z, c, n, up = 2.6, sp = 1.5) => {
  for (let i = 0; i < n; i++) {
    const a = Math.random() * 6.3,
      s = Math.random() * sp;
    Object.assign(bd[bi], {
      x,
      y,
      z,
      vx: cos(a) * s,
      vy: up * (0.5 + Math.random() * 0.7),
      vz: sin(a) * s,
      l: 0.7,
      s: 0.5 + Math.random(),
    });
    bits.setColorAt(bi, C(c[i % c.length]));
    bi = (bi + 1) % NB;
  }
  bits.instanceColor.needsUpdate = true;
};
const ffG = new T3.BufferGeometry(),
  ffP = new Float32Array(60 * 3),
  ffB = Array.from({ length: 60 }, () => [rr(-24, 24), rr(0.5, 2.2), rr(-24, 24), rr(0, 9)]);
ffG.setAttribute('position', new T3.BufferAttribute(ffP, 3));
const ffC = document.createElement('canvas');
ffC.width = ffC.height = 32;
{
  const g = ffC.getContext('2d'),
    q = g.createRadialGradient(16, 16, 0, 16, 16, 16);
  q.addColorStop(0, '#fff');
  q.addColorStop(0.25, '#fff6a8');
  q.addColorStop(1, '#ffd84000');
  g.fillStyle = q;
  g.fillRect(0, 0, 32, 32);
}
const ff = new T3.Points(
  ffG,
  new T3.PointsMaterial({
    size: 0.13,
    color: 0xd8e070,
    map: new T3.CanvasTexture(ffC),
    transparent: true,
    depthWrite: false,
    blending: 2,
  }),
);
ff.frustumCulled = false;
scene.add(ff);
const NR = touch ? 600 : 1400,
  rain = new T3.InstancedMesh(
    new T3.BoxGeometry(0.012, 0.55, 0.012),
    new T3.MeshBasicMaterial({ color: 0xb9d2e6, transparent: true, opacity: 0.42, depthWrite: false }),
    NR,
  );
rain.frustumCulled = false;
rain.visible = false;
scene.add(rain);
const rd = Array.from({ length: NR }, () => [rr(-16, 16), rr(0, 14), rr(-16, 16)]);
const PL = Array.from({ length: touch ? 3 : 5 }, () => {
  const l = new T3.PointLight(0xff9448, 0, 11, 1.6);
  scene.add(l);
  return l;
});

/* ---------- giao diện ---------- */
let sel = 0; // món đang cầm (số thứ tự trong ITEMS, không phải số ô trên thanh); -1 là tay không
$('#bar').innerHTML = ITEMS.map((o, i) => `<button data-i="${i}" title="${o.n}" aria-label="${o.n}">${o.ic}<s>${(i + 1) % 10}</s><u></u>${o.k == 'can' ? '<var title="Nước trong bình"><b></b></var>' : ''}</button>`).join('');
const slots = [...$('#bar').children], // nút của từng món, theo thứ tự ITEMS; món cất trong gùi thì nút nằm ngoài trang
  holes = slots.map((_, p) => {
    const b = document.createElement('button');
    b.className = 'trong';
    b.title = 'Ô trống';
    b.innerHTML = `<s>${(p + 1) % 10}</s>`;
    b.onclick = () => pick(null);
    return b;
  });
const itemOf = (k) => ITEMS.findIndex((o) => o.k == k);
/** Xếp các nút theo G.bar, đánh lại số phím. */
function layBar() {
  $('#bar').replaceChildren(
    ...G.bar.map((k, p) => {
      if (!k) return holes[p];
      const b = slots[itemOf(k)];
      b.querySelector('s').textContent = (p + 1) % 10;
      return b;
    }),
  );
}
/** Chữ chỉ phím của món k, theo chỗ nó đang nằm trên thanh. */
const phimOf = (k) => {
  const p = G.bar.indexOf(k);
  return p < 0 ? 'đang cất trong gùi' : touch ? `ô thứ ${p + 1}` : `phím ${(p + 1) % 10}`;
};
/** Câu có {khóa món} thì thay bằng phím của món đó. */
const phimIn = (s) => s.replace(/\{(\w+)\}/g, (_, k) => phimOf(k));
/** Hiện đúng món đang cầm: dụng cụ, hoặc vũ khí đang dùng. */
const showHold = () => {
  const k = sel < 0 ? '' : sel == VK ? G.wk : ITEMS[sel].k;
  for (const m of hero.hold.children) m.visible = m.name == k;
};
/** Cầm ô i (vượt hai đầu thì vòng lại); i = null là cất hết, tay không. */
const pick = (i) => {
  sel = i == null ? -1 : (i + ITEMS.length) % ITEMS.length;
  slots.forEach((b, j) => b.classList.toggle('on', j == sel));
  showHold();
  if (playing && sel >= 0) slots[sel].scrollIntoView({ block: 'nearest', inline: 'center' });
  if (me.fish && (sel < 0 || ITEMS[sel].k != 'rod')) stopFish();
};
/** Bấm số hoặc bấm ô: bấm lại đúng ô đang cầm thì cất đi thành tay không, bấm lần nữa thì cầm lại. */
const choose = (i) => pick(i == sel ? null : i);
/** Bấm số: ô p trên thanh; ô trống là tay không. */
const chooseAt = (p) => (G.bar[p] ? choose(itemOf(G.bar[p])) : pick(null));
/** Phím [ và ]: món liền trước, liền sau trên thanh, bỏ qua ô trống. */
function pickNext(d) {
  const n = G.bar.length;
  let p = sel < 0 ? -1 : G.bar.indexOf(ITEMS[sel].k);
  if (p < 0) p = d > 0 ? -1 : n;
  for (let i = 0; i < n; i++) {
    p = (p + d + n) % n;
    if (G.bar[p]) return pick(itemOf(G.bar[p]));
  }
}
/** Đổi cách xếp thanh công cụ. Cất đúng món đang cầm thì thành tay không. */
function setBar(b) {
  G.bar = b;
  layBar();
  if (sel >= 0 && !b.includes(ITEMS[sel].k)) pick(null);
  ui();
  SFX.pop();
}
slots.forEach((b, i) => (b.onclick = () => choose(i)));
const seenN = () => Object.keys(G.seen).length,
  kindsN = () => Object.keys(G.found).length,
  // việc tính theo những gì đã có trong bản lưu, làm trước khi tới lượt cũng được tính
  QHAVE = {
    seen: seenN,
    kinds: kindsN,
    tool: () => Object.values(G.tool).reduce((a, b) => a + b, 0),
    dong: () => Object.keys(G.gear).filter((k) => BOATK.includes(k) && G.gear[k]).length,
    ruong: () => Object.keys(G.loot).length,
    lac: () => (G.lac.on ? 1 : 0),
    tl: () => G.tl.n || 0,
    vukhi: () => ARMK.reduce((a, k) => a + G.arm[k] + 1, -1),
    giap: () => GIAPK.filter((k) => G.gp[k] >= 0).length,
    rbm: () => G.rg.n || 0,
    trai: () => TOCK.reduce((a, k) => a + (G.mob['@' + k] || 0), 0),
    trum: () => Object.values(G.boss).reduce((a, b) => a + b, 0),
  },
  qProg = (q) => (QHAVE[q[0]] ? QHAVE[q[0]]() : G.qn);
function ui() {
  $('#coin span').textContent = G.coin;
  $('#day').textContent = `Ngày ${G.day}, mùa ${SEA[G.sea]}${G.wx ? (G.sea == 3 ? ', tuyết rơi' : ', mưa') : ''}${marketDay(G.day) && G.h < 17 ? ', có chợ phiên' : ''}`;
  slots[itemOf('can')].querySelector('var b').style.width = min(1, G.water / wmax()) * 100 + '%';
  slots.forEach((b, i) => {
    const n = G.seed[ITEMS[i].k];
    if (isSeed(i)) {
      b.querySelector('u').textContent = n;
      b.classList.toggle('zero', !n);
    }
  });
  favor.draw();
  const q = QUEST[G.q];
  $('#quest').hidden = !q;
  if (q) $('#qt').textContent = `${phimIn(q[2])}${q[1] > 1 ? ` (${min(qProg(q), q[1])}/${q[1]})` : ''}`;
}
let toT;
const toast = (s, n, ic) => {
  $('#toast').innerHTML = ic + `<div><small>${s}</small>${n}</div>`;
  $('#toast').classList.add('on');
  clearTimeout(toT);
  toT = setTimeout(() => $('#toast').classList.remove('on'), 2600);
};
const pv = V();
const float = (x, y, z, h) => {
  pv.set(x, y, z).project(cam);
  if (pv.z > 1) return;
  const d = document.createElement('div');
  d.className = 'fl';
  d.innerHTML = h;
  d.style.left = (pv.x * 0.5 + 0.5) * innerWidth + 'px';
  d.style.top = (-pv.y * 0.5 + 0.5) * innerHeight + 'px';
  $('#fx').append(d);
  setTimeout(() => d.remove(), 1300);
};
const say = (h) => float(me.x, 1.7 + me.y, me.z, h);
function bump(e) {
  if (e == 'chop') today().cay++; // chặt nhiều cây, đập nhiều quặng trong ngày thì chủ rừng, chủ núi nổi giận (mobs.js)
  if (e == 'ore') today().mo++;
  favor.event(e);
  quest(e);
}
function quest(e) {
  const q = QUEST[G.q];
  if (q && q[0] == e) {
    if (!QHAVE[e]) G.qn++;
    if (qProg(q) >= q[1]) {
      G.q++;
      G.qn = 0;
      G.coin += 15;
      setTimeout(() => {
        SFX.big();
        say('+15 xu');
      }, 350);
      if (G.q == QUEST.length) setTimeout(() => toast('Xong hết việc!', 'Cả thung lũng là của bạn', IC.lamp), 900);
      const n = QUEST[G.q];
      if (n && QHAVE[n[0]]) setTimeout(() => quest(n[0]), 600);
      if (n && n[0] == 'adopt' && G.adopt) setTimeout(() => bump('adopt'), 600);
    }
  }
  ui();
}
const DLG = ['#set', '#shop', '#help', '#map', '#book', '#craft', '#name', '#cook', '#build', '#ward', '#bag', '#gift', '#furn', '#coop', '#ask', '#cho'];
const modal = () => DLG.some((d) => !$(d).hidden) || !!me.down; // me.down: đang xỉu

/* ---------- nguyên liệu và công thức ---------- */
const fishIn = () => Object.keys(FISH).filter((k) => G.prod[k] > 0).sort((a, b) => FISH[a].sell - FISH[b].sell);
/** Đang có bao nhiêu món k: nguyên liệu thô (G.res), cá bất kỳ, hoặc đồ trong gùi. */
const have = (k) => (MATS[k] ? G.res[k] || 0 : k == 'ca' ? fishIn().reduce((s, f) => s + G.prod[f], 0) : G.prod[k] || 0);
const nameOf = (k) => (k == 'ca' ? 'cá bất kỳ' : MATS[k] ? MATS[k].n.toLowerCase() : goods(k).n.toLowerCase());
const icOf = (k) => IC[k] || (FISH[k] ? IC.ca : DISHES[k] ? IC.mon : IC.qua);
const enough = (need) => Object.entries(need).every(([k, n]) => have(k) >= n);
function spend(need) {
  for (const [k, n] of Object.entries(need))
    for (let i = 0; i < n; i++) {
      if (MATS[k]) G.res[k]--;
      else G.prod[k == 'ca' ? fishIn()[0] : k]--;
    }
}
/* Món viết kèm kiểu (xem split trong favor.js): 'm:tre' cây tre, 's:bi' hạt bí, 'sap:maple' cây con. */
const haveX = (k) => {
  const [t, q] = split(k);
  return t == 's' ? G.seed[q] || 0 : t == 'sap' ? G.sap[q] || 0 : t == 'f' ? G.furn[q] || 0 : have(q);
};
const labelX = (k) => {
  const [t, q] = split(k);
  return t == 's' ? (CROPS[q] ? 'hạt ' + CROPS[q].n : RNAME[q]).toLowerCase() : t == 'sap' ? SAPS[q].n.toLowerCase() : t == 'f' ? FURN[q].n.toLowerCase() : t == 'w' ? WEAR[q].n.toLowerCase() : nameOf(q);
};
function giveX(k, n) {
  const [t, q] = split(k),
    box = { s: G.seed, sap: G.sap, f: G.furn, m: G.res, g: G.prod }[t];
  if (t == 'w') G.wear.includes(q) || G.wear.push(q);
  else box[q] = (box[q] || 0) + n;
}
const MPRICE = { go: 5, tre: 5, da: 4, soi: 4, set: 6, cat: 5, nhua: 10, quang: 16, hoa: 6, pha: 45 };
const priceX = (k) => (split(k)[0] == 'm' ? MPRICE[split(k)[1]] : goods(split(k)[1]).sell);
const favor = makeFavors({
  G: () => G,
  have: haveX,
  take: (k, n) => spend({ [split(k)[1]]: n }),
  give: giveX,
  label: labelX,
  nameOf: labelX,
  price: priceX,
  hearts: (id) => hearts(id),
  place: (id) => placeOf(VIL.find((v) => v.id == id)),
  say: (s) => say(s),
  toast: (...a) => toast(...a),
  talkBox: (v, t) => talkBox(v, t),
  took: () => SFX.pop(),
  done: (v) => {
    SFX.big();
    bump('favor');
    teach(v);
    const f = folk.find((q) => q.v == v);
    if (f) for (let i = 0; i < 3; i++) setTimeout(() => float(f.x + (i - 1) * 0.3, H(f.x, f.z) + 1.6, f.z, heart), i * 150);
  },
});
/** Người này sống ở đâu (hôm nay đi chợ phiên thì ở chợ). */
function placeOf(v) {
  const f = folk.find((q) => q.v == v);
  if (f && f.mk) return 'chợ phiên Làng Lúa';
  return v.at == 'home' ? 'gần vườn nhà' : v.at.startsWith('v:') ? VILLAGES.find((q) => q.k == v.at.slice(2)).n : v.at == 'shore' ? 'bờ Hồ Gương' : BIOMES[B[v.at]].n;
}
const market = makeMarket({
  scene,
  G: () => G,
  have: haveX,
  take: (k, n) => spend({ [split(k)[1]]: n }),
  give: (k, n) => (giveX(k, n), SFX.coin()),
  label: (k) => labelX(k)[0].toUpperCase() + labelX(k).slice(1),
  price: priceX,
  toast: (...a) => toast(...a),
  ui: () => ui(),
  sold: () => (SFX.coin(), bump('sell')),
  visited: () => (SFX.big(), bump('cho')),
});
const needTxt = (need) =>
  Object.entries(need)
    .map(([k, n]) => `<span class="${have(k) >= n ? '' : 'miss'}">${n} ${nameOf(k)} (${have(k)})</span>`)
    .join(' + ');
/** Công thức k đã biết chưa (món biết sẵn, đã học từ dân làng, hoặc đã mua). */
const known = (k) => {
  const r = RECIPES[k] || BUILD[k];
  return !!r && (r.learn == 'base' || !!G.know[k]);
};
const who = (id) => (VIL.find((v) => v.id == id) || {}).n;
const learnHint = (k) => {
  const L = (RECIPES[k] || BUILD[k]).learn;
  return typeof L == 'number' ? `Mua công thức ở sạp chợ (${L} xu)` : `${who(L)} sẽ dạy khi thân hơn`;
};
const outName = (k) => {
  const r = RECIPES[k];
  return r.kind == 'mat' ? MATS[k].n : r.kind == 'gear' ? GEAR[k].n : r.kind == 'wear' ? WEAR[k].n : r.kind == 'furn' ? FURN[k].n : r.kind == 'item' ? RNAME[r.out] : DISHES[r.out || k].n;
};
function learn(k, from) {
  if (known(k)) return false;
  G.know[k] = 1;
  const nm = RECIPES[k] ? outName(k) : BUILD[k].n;
  setTimeout(() => toast(from ? `${from} dạy bạn công thức mới` : 'Công thức mới!', nm, IC.book), 900);
  bump('learn');
  return true;
}

/* sạp chợ: hạt giống, thú nuôi, thú cưng, công thức */
const homes = (b) => Object.entries(G.tiles).filter(([, t]) => t.t == 'b' && t.b == b);
/** Chuồng còn chỗ cho loài k (hoặc null). */
function penFor(k) {
  const a = ANIMALS[k];
  for (const [bk] of homes(a.home)) if (G.farm.filter((f) => f.b == bk).length < BUILD[a.home].cap) return bk;
  return null;
}
const shopRows = () => {
  const seeds = ITEMS.slice(NT, VK).map(
    (o, i) =>
      `<div class="row">${o.ic}<div>Hạt ${o.n.toLowerCase()}<small>Bán được ${CROPS[o.k].sell} xu, đang có ${G.seed[o.k]}</small></div><button data-b="s${i + NT}" ${G.coin < o.p ? 'disabled' : ''}>${o.p} xu</button></div>`,
  );
  const ani = Object.entries(ANIMALS).map(([k, a]) => {
    const pen = penFor(k);
    return `<div class="row">${IC[k]}<div>${a.n}<small>${pen ? `Cho ${goods(a.prod).n.toLowerCase()} ${a.every > 1 ? a.every + ' ngày một lần' : 'mỗi ngày'}` : `Cần xây ${BUILD[a.home].n.toLowerCase()} còn chỗ trống`}</small></div><button data-b="a${k}" ${!pen || G.coin < a.price ? 'disabled' : ''}>${a.price} xu</button></div>`;
  });
  const pet = Object.entries(PETS).map(
    ([k, p]) =>
      `<div class="row">${IC[k]}<div>${p.n} con<small>Đi theo bạn hoặc trông vườn, đuổi quạ</small></div><button data-b="p${k}" ${G.coin < p.price || G.buddy.length >= 4 ? 'disabled' : ''}>${p.price} xu</button></div>`,
  );
  const rec = Object.keys({ ...RECIPES, ...BUILD })
    .filter((k) => typeof (RECIPES[k] || BUILD[k]).learn == 'number' && !known(k))
    .map((k) => {
      const L = (RECIPES[k] || BUILD[k]).learn;
      return `<div class="row">${IC.book}<div>Công thức ${RECIPES[k] ? outName(k).toLowerCase() : BUILD[k].n.toLowerCase()}<small>${RECIPES[k] ? (RECIPES[k].st == 'oven' ? 'Nướng ở lò nướng' : 'Nấu bên lửa trại') : 'Xây được'}</small></div><button data-b="r${k}" ${G.coin < L ? 'disabled' : ''}>${L} xu</button></div>`;
    });
  const ore = Object.keys(MSELL)
    .filter((k) => G.res[k] > 0)
    .map((k) => `<div class="row">${IC[k]}<div>${MATS[k].n}<small>Đang có ${G.res[k]}, ${MSELL[k]} xu một viên</small></div><button data-b="m${k}">Bán 1</button></div>`);
  return `${ore.length ? '<h3>Bán quặng, đá quý</h3>' + ore.join('') : ''}<h3>Hạt giống</h3>${seeds.join('')}<h3>Thú nuôi</h3>${ani.join('')}<h3>Thú cưng</h3>${pet.join('')}${rec.length ? '<h3>Công thức</h3>' + rec.join('') : ''}`;
};
function shop() {
  const n = Object.entries(G.prod).filter((e) => e[1] > 0),
    sum = n.reduce((s, [k, v]) => s + v * goods(k).sell, 0);
  $('#shopL').innerHTML = `<p class="lead">Bạn có ${G.coin} xu. ${n.length ? 'Trong gùi: ' + n.map(([k, v]) => v + ' ' + goods(k).n.toLowerCase()).join(', ') + '.' : 'Gùi đang trống.'}</p>` + shopRows();
  $('#bSell').disabled = !sum;
  $('#bSell').textContent = sum ? `Bán hết, nhận ${sum} xu` : 'Chưa có gì để bán';
  $('#bSell').onclick = () => {
    G.coin += sum;
    G.prod = {};
    SFX.coin();
    bump('sell');
    shop();
  };
  $('#shop').hidden = false;
}
$('#shopL').onclick = (e) => {
  const b = e.target.closest('[data-b]');
  if (!b || b.disabled) return;
  const id = b.dataset.b,
    c = id[0],
    k = id.slice(1);
  if (c == 's') {
    const o = ITEMS[+k];
    if (G.coin < o.p) return;
    G.coin -= o.p;
    G.seed[o.k]++;
  } else if (c == 'a') {
    const a = ANIMALS[k],
      pen = penFor(k);
    if (!pen || G.coin < a.price) return;
    G.coin -= a.price;
    const names = { ga: ['Mơ Mơ', 'Tép', 'Hạt Dẻ', 'Bánh Bò', 'Trứng Gà'], bo: ['Sữa', 'Đốm', 'Bơ', 'Mây Trắng'], cuu: ['Bông', 'Kẹo', 'Len', 'Bánh Gạo'] }[k];
    const f = { id: G.nid++, k, n: names[G.farm.filter((q) => q.k == k).length % names.length], b: pen, got: G.day, pet: 0 };
    G.farm.push(f);
    spawnFarm(f, G.farm.length);
    toast('Thú nuôi mới!', `${a.n} ${f.n} về chuồng`, IC[k]);
    bump('animal');
  } else if (c == 'p') {
    const p = PETS[k];
    if (G.coin < p.price) return;
    G.coin -= p.price;
    const bd = { id: G.nid++, k, n: k == 'cho' ? 'Mực' : 'Mướp', c: G.buddy.length + 1, mode: 'theo' };
    G.buddy.push(bd);
    const a = spawnBuddy(bd);
    $('#shop').hidden = true;
    rename(a);
  } else if (c == 'm') {
    if (!(G.res[k] > 0)) return;
    G.res[k]--;
    G.coin += MSELL[k];
  } else if (c == 'r') {
    const L = (RECIPES[k] || BUILD[k]).learn;
    if (G.coin < L) return;
    G.coin -= L;
    learn(k);
  }
  SFX.coin();
  ui();
  if ($('#shop').hidden) return;
  const y = $('#shop>div').scrollTop;
  shop();
  $('#shop>div').scrollTop = y;
};
document.querySelectorAll('.dlg').forEach(
  (d) =>
    (d.onclick = (e) => {
      if (e.target == d || e.target.closest('[data-x]')) d.hidden = true;
    }),
);
/* cài đặt (Esc): chơi cùng, trợ giúp, âm thanh, đồ họa, đổi mùa. Nút Chơi cùng và Trợ giúp có data-x nên tự đóng bảng này */
function settings() {
  const row = (h, k, names, at) => `<h3>${h}</h3><div class="chips">${names.map((n, i) => `<button data-s="${k}:${i}" class="${i == at ? 'on' : ''}" aria-pressed="${i == at}">${n}</button>`).join('')}</div>`;
  $('#setL').innerHTML =
    row('Âm thanh', 'snd', ['Bật', 'Tắt'], audioState.on ? 0 : 1) +
    row('Đồ họa', 'gfx', QUALITY.map((q) => q.n), ql) +
    row('Quái vật', 'qv', ['Bật', 'Hiền (chỉ đánh lại)', 'Tắt'], G.quai) +
    row('Đói, khát, mệt', 'sinh', ['Bật', 'Tắt'], G.sinh) +
    row('Đổi mùa', 'sea', SEA.map((s) => s[0].toUpperCase() + s.slice(1)), G.sea);
  $('#set').hidden = false;
}
$('#setL').onclick = (e) => {
  const b = e.target.closest('[data-s]');
  if (!b) return;
  const [k, v] = b.dataset.s.split(':');
  if (k == 'snd') audioState.on = v == 0;
  if (k == 'qv') G.quai = +v;
  if (k == 'sinh') G.sinh = +v;
  if (k == 'sea') {
    G.sea = +v;
    ui();
  }
  if (k == 'gfx') {
    autoQ = false; // tự chọn rồi thì game không tự hạ mức nữa
    setQuality(+v);
    try {
      localStorage.setItem('baopaddy-gfx', ql);
    } catch {}
  }
  settings();
};
$('#bSet').onclick = settings;
$('#bHelp').onclick = () => ($('#help').hidden = false);

/* bàn chế tạo: may quần áo, làm đồ dùng */
function recipeRow(k, btn, have) {
  const r = RECIPES[k],
    ok = known(k);
  if (!ok) return `<div class="row lock">${IC.book}<div>???<small>${learnHint(k)}</small></div><button disabled>Chưa biết</button></div>`;
  const icon = r.kind == 'wear' ? IC[WEAR[k].part == 'hat' ? 'non' : WEAR[k].part == 'top' ? 'ao' : 'phu'] : icOf(r.out || k);
  const done = (r.kind == 'wear' && G.wear.includes(k)) || (r.kind == 'gear' && G.gear[k]);
  return `<div class="row">${icon}<div>${outName(k)}${r.n > 1 ? ' ×' + r.n : ''}${have ? ` <em>(đang có ${have})</em>` : ''}<small>${r.kind == 'gear' ? GEAR[k].info + '<br>' : ''}${needTxt(r.need)}</small></div><button data-${btn}="${k}" ${done || !enough(r.need) ? 'disabled' : ''}>${done ? 'Đã có' : btn == 'r' ? 'Làm' : r.kind == 'mat' ? 'Luyện' : 'Nấu'}</button></div>`;
}
const TOOLN = { hoe: 'Cuốc', can: 'Bình tưới', axe: 'Rìu', pick: 'Cuốc chim', rod: 'Cần câu' };
const toolN = (k) => TOOLN[k] + ' ' + TIERS[G.tool[k]].n;
/** Nâng dụng cụ k được lợi gì ở bậc t. */
const upTxt = (k, t) => {
  const a = TIERS[t],
    b = TIERS[t - 1];
  return k == 'can'
    ? `Chứa ${a.wat} lần tưới, tưới ${a.area} ô một lượt`
    : k == 'hoe'
      ? `Cuốc ${a.area} ô một lượt, đào gốc nhanh hơn`
      : k == 'rod'
        ? `Cá cắn câu nhanh hơn ${Math.round((1 - a.fish) * 100)}%, dễ gặp cá hiếm`
        : `Nhanh gấp ${(1 / (a.hit * a.spd)).toFixed(1).replace('.', ',')} lần đồ gỗ${k == 'pick' ? hardTxt(t) : ', được thêm gỗ'}`;
};
const hardTxt = (t) => {
  const L = Object.values(ORES).filter((o) => o.lv == t);
  return L.length ? ', đập được ' + L.map((o) => o.n.toLowerCase().replace('quặng ', '')).join(', ') : ', được thêm quặng';
};
function toolRow(k) {
  const t = G.tool[k] + 1,
    N = UPNEED[t];
  if (!N) return `<div class="row">${toolIc(k, t - 1)}<div>${toolN(k)}<small>Bậc cao nhất rồi</small></div><button disabled>Xịn nhất</button></div>`;
  return `<div class="row">${toolIc(k, t)}<div>${TOOLN[k]} ${TIERS[t].n} <em>(đang dùng ${TIERS[t - 1].n})</em><small>${upTxt(k, t)}<br>${needTxt(N)}</small></div><button data-up="${k}" ${enough(N) ? '' : 'disabled'}>Nâng</button></div>`;
}
function upgrade(k) {
  const t = G.tool[k] + 1,
    N = UPNEED[t];
  if (!N || !enough(N)) return;
  spend(N);
  G.tool[k] = t;
  heroTools();
  SFX.big();
  toast('Dụng cụ mới!', toolN(k), toolIc(k, t));
  burst(me.x, me.y + 1.2, me.z, TIERS[t].c, 34, 2.6);
  bump('tool');
}
function gearMade(k) {
  toast(BOATK.includes(k) ? 'Đóng xong thuyền!' : 'Làm xong!', BOATK.includes(k) ? GEAR[k].n + ': ra sát mép nước sâu rồi bấm F để thả' : GEAR[k].n, IC[k]);
  if (travel) me.air = 1e3;
  bump('dong');
}
/** Đổi mô hình và icon dụng cụ theo bậc đang có. */
function heroTools() {
  toolTiers(hero.hold, G.tool);
  armTiers(hero.hold, G.arm, G.kham);
  slots.forEach((b, i) => {
    const k = ITEMS[i].k;
    if (i == VK) {
      b.querySelector('svg').outerHTML = armIc(G.wk, G.arm[G.wk]);
      b.title = armN(G.wk, G.arm[G.wk]);
      b.setAttribute('aria-label', b.title);
      b.style.setProperty('--tier', TIERS[G.arm[G.wk]].c[0]);
    }
    if (i >= NT) return;
    b.querySelector('svg').outerHTML = toolIc(k, G.tool[k]);
    b.title = toolN(k);
    b.setAttribute('aria-label', toolN(k));
    b.style.setProperty('--tier', G.tool[k] ? TIERS[G.tool[k]].c[0] : 'transparent');
  });
  showHold();
}
/** Vừa đổi vũ khí, giáp: mặc lại cho nhân vật. */
function gearLook() {
  const gi = G.hg ? giapStr(G.gp) : '';
  if ((G.look.gi || '') != gi) {
    G.look.gi = gi;
    rebuildHero();
  } else heroTools();
}
const armTxt = (k, t) => `Sát thương ${Math.round(ARMS[k].dmg * ARMT[t])}${t ? ` (đang ${Math.round(ARMS[k].dmg * ARMT[t - 1])})` : ''}. ${ARMS[k].info}`;
const pct = (g) => Math.round((1 - softOf(giapDef(g))) * 100);
/** Một dòng làm hoặc nâng vũ khí, áo giáp k. */
function warRow(k) {
  const arm = k in ARMS,
    [t, N] = fight.needOf(k),
    ic = arm ? armIc : giapIc,
    nm = arm ? armN : giapN;
  if (!N) return `<div class="row">${ic(k, t - 1)}<div>${nm(k, t - 1)}<small>Bậc cao nhất rồi</small></div><button disabled>Xịn nhất</button></div>`;
  return `<div class="row">${ic(k, t)}<div>${nm(k, t)} <em>(${t ? 'đang có ' + TIERS[t - 1].n : 'chưa có'})</em><small>${
    arm ? armTxt(k, t) : `Đỡ được ${pct({ ...G.gp, [k]: t })}% sát thương khi mặc cả bộ đang có (giờ là ${pct(G.gp)}%)`
  }<br>${needTxt(N)}</small></div><button data-war="${k}" ${enough(N) ? '' : 'disabled'}>${t ? 'Nâng' : 'Làm'}</button></div>`;
}
/** Khảm tim nguyên tố vào món đang dùng. */
function honRow(h) {
  const on = G.kham[G.wk] == h,
    N = HONNEED(h);
  return `<div class="row">${IC[HON[h].mat]}<div>${ARMS[G.wk].n} ${HON[h].n} <small>Đánh trúng thì ${HON[h].info}<br>${needTxt(N)}</small></div><button data-hon="${h}" ${on || !enough(N) ? 'disabled' : ''}>${on ? 'Đang khảm' : 'Khảm'}</button></div>`;
}
function warClick(b) {
  if (b.dataset.war) {
    const k = b.dataset.war,
      [t, N] = fight.needOf(k);
    if (!N || !enough(N)) return;
    spend(N);
    fight.raise(k, t);
  } else {
    const h = b.dataset.hon;
    if (G.kham[G.wk] == h || !enough(HONNEED(h))) return;
    spend(HONNEED(h));
    G.kham[G.wk] = h;
    heroTools();
    SFX.big();
    burst(me.x, me.y + 1.2, me.z, HON[h].c, 34, 2.6);
    toast('Khảm xong!', `${ARMS[G.wk].n} ${HON[h].n}`, IC[HON[h].mat]);
  }
  ui();
}
const BOATK = ['thung', 'buom'];
function craft() {
  const ks = Object.keys(RECIPES).filter((k) => RECIPES[k].st == 'craft');
  $('#craftL').innerHTML =
    '<p class="lead">Nguyên liệu lấy trong thiên nhiên: chặt cây, đập đá, nhặt cỏ sợi, hoa dại, cát, đất sét. Công thức mới học từ dân làng.</p>' +
    `<h3>Nâng dụng cụ</h3>${Object.keys(TOOLN)
      .map(toolRow)
      .join('')}<p class="lead">Thỏi kim loại nấu ở lò luyện (bấm B để xây lò). Quặng nằm trong các tảng đá có đốm màu và trong hầm mỏ.</p><h3>Vũ khí</h3>${ARMK.map(warRow).join('')}<p class="lead">Vũ khí: ${phimOf('vk')}, đổi món bằng phím R. Nanh, vỏ cứng, bụi hồn, tín vật rơi ra từ quái và trại bộ lạc (xem Sổ tay).</p><h3>Áo giáp</h3>${GIAPK.map(warRow).join('')}<h3>Khảm tim nguyên tố vào ${armN(G.wk, G.arm[G.wk])}</h3>${Object.keys(HON)
      .map(honRow)
      .join('')}<h3>Đi biển</h3>${ks
      .filter((k) => RECIPES[k].kind == 'gear')
      .map((k) => recipeRow(k, 'r'))
      .join('')}<h3>Quần áo</h3>${ks
      .filter((k) => RECIPES[k].kind == 'wear')
      .map((k) => recipeRow(k, 'r'))
      .join('')}<h3>Đồ dùng</h3>${ks
      .filter((k) => RECIPES[k].kind == 'item')
      .map((k) => recipeRow(k, 'r'))
      .join('')}<h3>Nội thất</h3>${ks
      .filter((k) => RECIPES[k].kind == 'furn')
      .map((k) => recipeRow(k, 'r', G.furn[k]))
      .join('')}<p class="lead">Nhà cửa, chuồng trại, lò nướng: dùng chế độ xây (phím B). Nội thất đặt trong nhà: vào nhà rồi bấm B.</p>`;
  $('#craft').hidden = false;
}
$('#craftL').onclick = (e) => {
  const up = e.target.closest('[data-up],[data-war],[data-hon]');
  if (up && !up.disabled) {
    up.dataset.up ? upgrade(up.dataset.up) : warClick(up);
    const y = $('#craft>div').scrollTop;
    craft();
    $('#craft>div').scrollTop = y;
    return;
  }
  const b = e.target.closest('[data-r]');
  if (!b) return;
  const k = b.dataset.r,
    r = RECIPES[k];
  if (!known(k) || !enough(r.need)) return;
  spend(r.need);
  if (r.kind == 'gear') {
    if (G.gear[k]) return;
    G.gear[k] = 1;
    gearMade(k);
  } else if (r.kind == 'wear') {
    G.wear.push(k);
    toast('May xong!', WEAR[k].n + ' (mặc ở Tủ đồ)', IC[WEAR[k].part == 'hat' ? 'non' : WEAR[k].part == 'top' ? 'ao' : 'phu']);
  } else if (r.kind == 'furn') {
    G.furn[k] = (G.furn[k] || 0) + 1;
    toast('Đóng xong!', FURN[k].n + ' (vào nhà, bấm B để đặt)', IC[k]);
  } else G.seed[r.out] = (G.seed[r.out] || 0) + (r.n || 1);
  SFX.chop();
  bump('craft');
  const y = $('#craft>div').scrollTop;
  craft();
  $('#craft>div').scrollTop = y;
};
$('#bCraft').onclick = craftHere;

/* bếp: lửa trại nấu, lò nướng nướng bánh */
let cookSt = 'fire';
function cook(st = 'fire') {
  cookSt = st;
  const ks = Object.keys(RECIPES).filter((k) => RECIPES[k].st == st);
  $('#cookH').textContent = st == 'smelt' ? 'Lò luyện' : st == 'oven' ? 'Lò nướng bánh' : 'Bếp lửa trại';
  $('#cookL').innerHTML =
    `<p class="lead">${st == 'smelt' ? 'Nấu quặng với than đá thành thỏi. Mang thỏi ra bàn chế tạo để nâng dụng cụ lên bậc cao hơn.' : st == 'oven' ? 'Nướng bánh từ bột gạo, trứng, sữa, trái cây. Bột gạo làm từ lúa ở bếp lửa.' : 'Ghép nông sản, quà rừng và cá thành món ngon. Muốn nướng bánh thì xây lò nướng.'}</p>` +
    ks.map((k) => recipeRow(k, 'c', st == 'smelt' && G.res[k])).join('');
  $('#cook').hidden = false;
}
$('#cookL').onclick = (e) => {
  const b = e.target.closest('[data-c]');
  if (!b) return;
  const k = b.dataset.c,
    r = RECIPES[k],
    out = r.out || k;
  if (!known(k) || !enough(r.need)) return;
  spend(r.need);
  if (r.kind == 'mat') {
    G.res[out] = (G.res[out] || 0) + 1;
    SFX.dig();
    bump('smelt');
    ui();
    const y = $('#cook>div').scrollTop;
    cook(cookSt);
    $('#cook>div').scrollTop = y;
    return;
  }
  G.prod[out] = (G.prod[out] || 0) + 1;
  if (!G.dish[out]) setTimeout(() => toast('Món mới!', DISHES[out].n, IC.mon), 200);
  G.dish[out] = (G.dish[out] || 0) + 1;
  SFX.big();
  bump('cook');
  const y = $('#cook>div').scrollTop;
  cook(cookSt);
  $('#cook>div').scrollTop = y;
};

/* chế độ xây */
let build = null; // { k, r }: đang chọn chỗ đặt công trình k
const ghostOK = new T3.MeshBasicMaterial({ color: 0x7ee08a, transparent: true, opacity: 0.45, depthWrite: false }),
  ghostBad = new T3.MeshBasicMaterial({ color: 0xff7a6a, transparent: true, opacity: 0.45, depthWrite: false });
let ghost = null;
const fpOf = (k, r) => {
  const b = BUILD[k];
  return r % 2 ? [b.d, b.w] : [b.w, b.d];
};
const bCost = (k) => (G.seed[k] > 0 ? {} : BUILD[k].need);
function buildMenu() {
  const kho = Object.entries(G.furn).filter((e) => e[1] > 0);
  $('#buildL').innerHTML =
    `<h3>Ghép nhà từng mảnh</h3><p class="lead">Đặt móng trước, rồi dựng cột, tường, cửa, cầu thang, sàn tầng, mái. Các mảnh tự hít khớp vào nhau. Chọn vật liệu để bắt đầu:</p><div class="chips ghep">${Object.entries(PMATS)
      .map(([m, o]) => `<button data-g="${m}">${IC[m]}Nhà ${o.n}</button>`)
      .join('')}</div>` +
    (me.on && !(me.F && me.F.own)
      ? `<h3>Bày nội thất trong nhà</h3>${
          kho.length
            ? kho.map(([k, n]) => `<div class="row">${IC[k]}<div>${FURN[k].n} <em>×${n}</em></div><button data-f="${k}">Đặt</button></div>`).join('')
            : '<p class="lead">Chưa có món nào trong kho. Đóng nội thất ở bàn chế tạo (cạnh nhà sàn).</p>'
        }`
      : '') +
    `<h3>Trồng cây</h3>${
      sapL().length
        ? sapL()
            .map(([k, n]) => `<div class="row">${SAPS[k].ic}<div>${SAPS[k].n} <em>×${n}</em></div><button data-c="${k}">Trồng</button></div>`)
            .join('')
        : '<p class="lead">Chưa có cây con. Chặt cây xong, cầm cuốc đào gốc lên là có một cây con để trồng.</p>'
    }` +
    '<h3>Công trình dựng sẵn</h3><p class="lead">Chọn công trình rồi đi tới chỗ muốn đặt. ' +
    (touch ? 'Bấm Làm để xây, Xoay để xoay, bấm dòng nhắc phía trên để thôi' : 'E hoặc bấm chuột để xây, R để xoay, Esc để thôi') +
    '. Dùng rìu để dỡ (được trả lại nguyên liệu).</p>' +
    Object.entries(BUILD)
      .map(([k, b]) => {
        if (!known(k)) return `<div class="row lock">${IC.book}<div>???<small>${learnHint(k)}</small></div><button disabled>Chưa biết</button></div>`;
        const stockN = G.seed[k] || 0;
        return `<div class="row">${IC[k] || IC.qua}<div>${b.n} <em>${b.w}×${b.d} ô</em><small>${stockN ? `Có sẵn ${stockN} cái` : needTxt(b.need)}${b.info ? '. ' + b.info : ''}${b.cap ? `. Nuôi được ${b.cap} con` : ''}</small></div><button data-k="${k}" ${stockN || enough(b.need) ? '' : 'disabled'}>Xây</button></div>`;
      })
      .join('');
  $('#build').hidden = false;
}
$('#buildL').onclick = (e) => {
  const b = e.target.closest('[data-k],[data-g],[data-f],[data-c]');
  if (!b) return;
  $('#build').hidden = true;
  if (b.dataset.c) startPlant(b.dataset.c);
  else if (b.dataset.g) startGhep(b.dataset.g);
  else if (b.dataset.f) startItem(b.dataset.f);
  else startBuild(b.dataset.k);
};
function startBuild(k) {
  stopFish();
  if (ghep) endBuild();
  build = { k, r: build && build.k == k ? build.r : 0 };
  if (ghost) scene.remove(ghost);
  ghost = building(k);
  if (!ghost.children.length) ghost = mk([part(box(T * 0.9, k == 'path' ? 0.1 : 0.9, T * 0.9, 0.05), '#ffffff', [0, k == 'path' ? 0.05 : 0.45, 0])]);
  ghostOf(ghost, ghostOK);
  scene.add(ghost);
  $('#buildTip').hidden = false;
  $('#buildTip').innerHTML = `Đang xây <b>${BUILD[k].n}</b>: ${touch ? 'bấm Làm để đặt, bấm vào đây để thôi' : 'E đặt, R xoay, Esc thôi'}`;
}
const sapL = () => Object.entries(G.sap).filter((e) => e[1] > 0 && SAPS[e[0]]),
  sapN = (k) => SAPS[k].n.toLowerCase();
/** Chọn chỗ trồng cây con loài k: dùng chung chế độ xây, hình mờ là cây non. */
function startPlant(k) {
  if (yard) return toast('Về vườn mình rồi hãy trồng', 'Đang ở vườn của ' + yard.n, SAPS[k].ic);
  if (inside) return toast('Ra ngoài trời mới trồng được', SAPS[k].n, SAPS[k].ic);
  stopFish();
  if (furnish) endFurn();
  endBuild();
  build = { k, r: 0, cay: 1 };
  ghost = new T3.Group();
  ghost.add(new T3.Mesh(treeGeo(k), ghostOK));
  ghost.scale.setScalar(0.3);
  ghostOf(ghost, ghostOK);
  scene.add(ghost);
  $('#buildTip').hidden = false;
  $('#buildTip').innerHTML = `Đang trồng <b>${SAPS[k].n}</b>: ${touch ? 'bấm Làm để trồng, bấm vào đây để thôi' : 'E trồng, Esc thôi'}`;
}
function endBuild() {
  if (ghep) endGhep();
  build = null;
  if (ghost) scene.remove(ghost);
  ghost = null;
  $('#buildTip').hidden = true;
  yardTip();
  lastCtx = '';
}
/* ---------- tự ghép nhà từng mảnh (luật ghép ở frame.js, mô hình ở pieces.js) ---------- */
let ghep = null, // { k: mảnh đang cầm ('do' là dỡ), m: vật liệu, a: góc của nhà mới, thang, mai: số lần xoay, g, id: hình xem trước }
  aim = null, // con trỏ trên màn hình [-1..1, -1..1]; null thì ngắm trước mặt nhân vật
  under = null, // đang đứng dưới mái nhà tự ghép
  aimC = null, // chỗ ngắm đã tính trong khung hình này
  slotC = null; // danh sách chỗ ghép, tính lại vài lần mỗi giây
const PK = [...Object.keys(PIECES), 'do'], // phím 1..9, 0
  REACH = 9, // với tới bao xa (mét)
  gOK = ghostOK.clone(),
  gBad = ghostBad.clone();
for (const m of [gOK, gBad]) Object.assign(m, { polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
const needOf = (k, m) => PMATS[m].need[k];
const pieceName = (k, m) => (k == 'mai' ? 'mái ' + (PMATS[m].roof || 'ván gỗ') : `${PIECES[k].n.toLowerCase()} ${PMATS[m].n}`);
const feet = () => ({ x: me.x, z: me.z, y: me.base, ry: me.ry });
function startGhep(m = 'go', k = 'mong') {
  if (!playing || inside) return;
  stopFish();
  hideGhost();
  if (build) endBuild();
  if (furnish) endFurn();
  ghep = { k, m, a: ghep ? ghep.a : 0, thang: 0, mai: 0, g: null, id: '' };
  $('#bot').classList.add('ghep');
  pbar();
}
function endGhep() {
  hideGhost();
  ghep = aimC = slotC = null;
  $('#bot').classList.remove('ghep');
  $('#buildTip').hidden = true;
  lastCtx = '';
}
function hideGhost() {
  if (!ghep || !ghep.g) return;
  scene.remove(ghep.g);
  ghep.g.traverse((o) => o.userData.own && o.userData.own.dispose());
  ghep.g = null;
  ghep.id = '';
}
/** Thanh chọn mảnh, vật liệu và dòng nhắc phía trên. */
function pbar() {
  const { k, m } = ghep;
  $('#pbar').innerHTML =
    `<div class="pm">${Object.entries(PMATS)
      .map(([q, o]) => `<button data-m="${q}" class="${q == m ? 'on' : ''}">${IC[q]}${o.n[0].toUpperCase() + o.n.slice(1)} <i>${G.res[q]}</i></button>`)
      .join('')}</div><div class="pk">${PK.map((q, i) => `<button data-p="${q}" class="${q == k ? 'on' : ''} ${q != 'do' && !enough(needOf(q, m)) ? 'zero' : ''}" title="${q == 'do' ? 'Dỡ' : PIECES[q].n}">${IC['g_' + q]}<s>${(i + 1) % 10}</s><em>${q == 'do' ? 'Dỡ' : (touch && { cua: 'Cửa', san: 'Sàn', thang: 'Thang' }[q]) || PIECES[q].n.replace('Tường cửa', 'Cửa')}</em></button>`).join('')}</div>`;
  const on = $('#pbar .pk .on');
  if (on) on.scrollIntoView({ block: 'nearest', inline: 'center' });
  const nm = k == 'do' ? 'Dỡ mảnh nhà' : pieceName(k, m)[0].toUpperCase() + pieceName(k, m).slice(1);
  $('#buildTip').hidden = false;
  $('#buildTip').innerHTML =
    `<b>${nm}</b>${k == 'mai' ? ', ' + ROOFR[ghep.mai] : ''}${k == 'do' ? ': trả lại đủ nguyên liệu' : ': ' + needTxt(needOf(k, m))}` +
    `<small>${touch ? 'Chạm vào chỗ muốn đặt rồi bấm Làm. Bấm vào đây để thôi' : `Trỏ chuột vào chỗ muốn ${k == 'do' ? 'dỡ' : 'đặt'}, bấm chuột hoặc E${k == 'mong' || k == 'thang' || k == 'mai' ? ' · R xoay' : ''} · Q đổi vật liệu · Esc thôi`}</small>`;
  aimC = slotC = null;
  lastCtx = '';
}
$('#pbar').onclick = (e) => {
  const b = e.target.closest('button');
  if (!b || !ghep) return;
  if (b.dataset.m) ghep.m = b.dataset.m;
  else ghep.k = b.dataset.p;
  pbar();
};
/** Phím trong lúc ghép nhà. Trả về true nếu đã dùng phím đó. */
function ghepKey(c) {
  const d = /^Digit(\d)$/.exec(c);
  if (d) ghep.k = PK[(+d[1] + 9) % 10];
  else if (c == 'KeyQ') {
    const L = Object.keys(PMATS);
    ghep.m = L[(L.indexOf(ghep.m) + 1) % L.length];
  } else return false;
  pbar();
  return true;
}
function rotG() {
  if (ghep.k == 'thang') ghep.thang = (ghep.thang + 1) % 4;
  else if (ghep.k == 'mai') ghep.mai = (ghep.mai + 1) % 3;
  else ghep.a = (ghep.a + PI / 12) % (PI * 2);
  pbar();
}
/** Điểm trên mặt đất mà con trỏ chỉ vào, không xa người chơi quá REACH. */
function groundAim(p) {
  cam.updateMatrixWorld();
  const o = cam.position,
    d = pv.set(p[0], p[1], 0.5).unproject(cam).sub(o).normalize();
  let x = o.x,
    z = o.z;
  for (let t = 0.5; t < 45; t += 0.3) {
    x = o.x + d.x * t;
    z = o.z + d.z * t;
    if (o.y + d.y * t < max(H(x, z), WL)) break;
  }
  const l = hypot(x - me.x, z - me.z),
    q = REACH - 2;
  return l > q ? [me.x + ((x - me.x) / l) * q, me.z + ((z - me.z) / l) * q] : [x, z];
}
/** Chỗ ghép (hoặc mảnh để dỡ) đang được ngắm: { F, k, r, ok, why, p... } hoặc null. */
function aimSpot() {
  if (aimC && aimC.t == tt) return aimC.s;
  const { k, m } = ghep,
    cur = fpOn ? [0, 0] : aim,
    fx = sin(me.ry),
    fz = cos(me.ry),
    near_ = frames.filter((F) => !F.own && hypot(me.x - F.d.x, me.z - F.d.z) < F.rad + REACH);
  if (!slotC || tt - slotC.t > 0.4) slotC = { t: tt, L: near_.flatMap((F) => (k == 'do' ? pieceParts(F) : pieceSlots(F, k, m, ghep[k] || 0))) };
  cam.updateMatrixWorld();
  // không có chuột: ngắm điểm trước mặt, sàn và mái thì ngắm cao hơn
  const px = me.x + fx * 1.9,
    py = me.base + (k == 'san' || k == 'mai' ? WH : k == 'mong' ? 0 : 1.2),
    pz = me.z + fz * 1.9;
  let best = null,
    bd = 1e9;
  for (const s of slotC.L) {
    const [x, y, z] = s.p,
      l = hypot(x - me.x, z - me.z);
    if (l > REACH || abs(y - me.base) > 8) continue;
    let d = ((s.pen || 0) + (s.old ? 0.05 : 0) + (s.ok === false ? 0.05 : 0)) * (cur ? 1 : 6);
    if (cur) {
      pv.set(x, y, z).project(cam);
      if (pv.z > 1) continue;
      d += hypot((pv.x - cur[0]) * cam.aspect, pv.y - cur[1]) + l * 0.004;
    } else d += hypot(x - px, (y - py) * 0.7, z - pz);
    if (d < bd) {
      bd = d;
      best = s;
    }
  }
  if (k == 'mong') {
    // trỏ ra xa nhà đang có thì đặt móng của một nhà mới
    const [x, z] = cur ? groundAim(cur) : [me.x + fx * 2.6, me.z + fz * 2.6];
    if (!best || (hypot(best.p[0] - x, best.p[2] - z) > 2.3 && !covers(x, z, 1.5))) best = freshSpot(x, z, ghep.a);
  }
  if (best && k != 'do') {
    best = { ...best };
    const need = { ...needOf(k, m) };
    for (const b of [best.old, best.drop && best.F.d.p[best.drop]]) if (b) for (const [q, n] of Object.entries(needOf(b[0], b[1]))) if (need[q]) need[q] = max(0, need[q] - n);
    if (best.ok && best.F && Object.keys(best.F.d.p).length >= PMAX) Object.assign(best, { ok: false, why: 'Nhà này to hết cỡ rồi' });
    if (best.ok && !enough(need)) {
      const [q, n] = Object.entries(need).find(([a, b]) => have(a) < b);
      Object.assign(best, { ok: false, why: `Thiếu ${n - have(q)} ${nameOf(q)}` });
    }
  }
  aimC = { t: tt, s: best };
  return best;
}
function ctxGhep() {
  const s = aimSpot(),
    { k, m } = ghep,
    alt = k == 'mong' || k == 'thang' || k == 'mai' ? { n: 'Xoay', f: rotG } : null;
  if (k == 'do') {
    if (!s) return { n: 'Trỏ vào mảnh nhà muốn dỡ', f: SFX.no };
    const [q, w] = s.F.d.p[s.k],
      n = losing(s.F, s.k).length - 1;
    return { n: 'Dỡ ' + pieceName(q, w) + (n ? ` (${n} mảnh tựa vào nó cũng rơi)` : ''), f: putPiece };
  }
  if (!s) return { n: { mong: 'Trỏ xuống đất để đặt móng', san: 'Cần tường hoặc cột để đỡ sàn', mai: 'Cần tường hoặc cột để đỡ mái' }[k] || (G.st.length ? 'Lại gần nền nhà để ghép' : 'Đặt móng trước đã (phím 1)'), f: SFX.no, alt };
  return { n: s.ok ? (s.old ? 'Thay bằng ' : 'Đặt ') + pieceName(k, m) : s.why, f: putPiece, alt };
}
const giveBack = (L) => {
  for (const [k, m] of L) for (const [q, n] of Object.entries(needOf(k, m))) G.res[q] += n;
};
function putPiece() {
  const s = aimSpot(),
    { k, m } = ghep;
  if (!s || s.ok === false) return SFX.no();
  const [x, y, z] = s.p;
  if (k == 'do') {
    const { back, furn: fu } = detach(s.F, s.k, G.st);
    giveBack(back);
    for (const f of fu) G.furn[f] = (G.furn[f] || 0) + 1;
    SFX.chop();
    burst(x, y + 0.2, z, ['#c98b50', '#a9a49b', '#ffffff'], 14, 2.2, 1.6);
    if (back.length > 1) say(`Dỡ ${back.length} mảnh`);
  } else {
    const on = floorAt(me.x, me.z, me.base + 0.3),
      { F, back } = attach(s, k, m, G.st);
    if (s.lift && on && on.F == F) me.base += s.lift; // cả nhà vừa được kê cao lên
    giveBack(back);
    spend(needOf(k, m));
    (m == 'da' && k != 'mai' ? SFX.stone : SFX.chop)();
    burst(x, y + 0.1, z, m == 'da' ? ['#b4aea2', '#ffffff'] : m == 'tre' ? ['#d8c27e', '#ffffff'] : ['#e0b075', '#c98b50', '#ffffff'], 12, 2.2, 1.6);
    if (k == 'mong') {
      // đang đứng ngay chỗ vừa đặt móng: đứng lên trên
      const f = floorAt(me.x, me.z, me.base + 3);
      if (f && f.y > me.base) {
        me.base = f.y;
        me.on = true;
      }
      for (const q of forage) if (q.on && covers(q.x, q.z, 0.25)) pickUp(q); // quà rừng nằm dưới nền: nhặt luôn
    }
    bump('build');
    bump(k == 'cua' || k == 'cuaso' ? 'tuong' : k);
  }
  floraDirty();
  ui();
  pbar();
}
/** Cập nhật hình xem trước. walk: đang đi, bỏ chỗ chạm trên điện thoại. */
function showGhep(walk) {
  if (walk && aim && aim.tap) aim = null;
  const s = aimSpot(),
    { k, m } = ghep,
    id = !s ? '' : [k, m, s.k, s.r, s.ok, s.F ? frames.indexOf(s.F) : s.x.toFixed(2) + s.z.toFixed(2) + s.a].join('/');
  if (id == ghep.id) return;
  hideGhost();
  ghep.id = id;
  if (!s) return;
  if (k == 'do') {
    ghep.g = new T3.Group();
    for (const q of losing(s.F, s.k).slice(0, 24)) {
      const [a, b, r] = s.F.d.p[q];
      ghep.g.add(preview({ F: s.F, k: q, r }, a, b));
    }
  } else ghep.g = preview(s, k, m);
  ghostOf(ghep.g, k != 'do' && s.ok ? gOK : gBad);
  scene.add(ghep.g);
}
/** Đứng trên nhà tự ghép: bước lên bậc thấp, đi cầu thang, hụt mép sàn thì rơi. Trả về false nếu đang ở trên đất thường. */
function standOn(dt) {
  me.F = null;
  if (inside || me.up || !frames.length) return (me.on = false);
  const g = H(me.x, me.z),
    ft = me.base + me.jy,
    f = me.ride ? null : floorAt(me.x, me.z, ft + STEP),
    F = f && f.F,
    on = !!f && f.y > g - 0.05 && f.y > WL - 0.66; // bậc thềm chìm dưới nước thì vẫn là bơi
  if (!on && !me.on) return false;
  const top = on ? f.y : WL - g > 0.85 ? WL - 0.62 : g; // rơi xuống nước sâu thì nổi
  if (me.jy > 0) {
    me.jy = max(ft - top, 1e-3);
    me.base = top;
  } else if (top < me.base - 0.55) {
    me.jy = me.base - top;
    me.jv = 0;
    me.base = top;
  } else me.base = lerp(me.base, top, 1 - Math.exp(-dt * 18));
  me.on = on;
  if (on) me.F = F; // khung nhà đang đứng
  me.fy = on ? 0 : me.base - g;
  me.y = me.base;
  return true;
}
/* nội thất trong nhà tự ghép */
function startItem(k) {
  if (build || ghep) endBuild();
  if (furnish) endFurn();
  const g = ghostOf(furn(k), ghostOK);
  scene.add(g);
  furnish = { k, r: 0, g };
  $('#buildTip').hidden = false;
  $('#buildTip').innerHTML = `Đang đặt <b>${FURN[k].n}</b>: ${touch ? 'bấm Làm để đặt, bấm vào đây để thôi' : 'E đặt, R xoay, Esc thôi'}`;
  lastCtx = '';
}
function showItem() {
  const p = itemSpot(feet(), furnish.k, furnish.r);
  furnish.g.visible = !!p;
  if (!p) return;
  const [x, z] = frameW(p.F, p.it.x, p.it.z);
  furnish.g.position.set(x, p.F.d.y + p.it.n * WH + 0.01, z);
  furnish.g.rotation.y = p.F.d.a + furnish.r * (PI / 2);
  ghostOf(furnish.g, p.ok ? ghostOK : ghostBad);
}
function placeItem() {
  const k = furnish.k,
    p = itemSpot(feet(), k, furnish.r);
  if (!p || !p.ok || !(G.furn[k] > 0)) return SFX.no();
  G.furn[k]--;
  addItem(p.F, p.it);
  SFX.chop();
  const [x, z] = frameW(p.F, p.it.x, p.it.z);
  burst(x, me.base + 0.4, z, ['#e0b075', '#ffffff'], 8);
  bump('furn');
  if (!G.furn[k]) endFurn();
  lastCtx = '';
}
/** Việc làm được với món đồ trước mặt trong nhà tự ghép (giống ctxIn). */
function ctxItem() {
  const a = itemAhead(feet());
  if (!a) return null;
  const { F, q, w } = a,
    k = q.it.k,
    U_ = FURN[k].use,
    nm = FURN[k].n.toLowerCase(),
    take_ = () => {
      dropItem(F, q);
      G.furn[k] = (G.furn[k] || 0) + 1;
      SFX.pop();
      lastCtx = '';
    },
    go = {
      sleep: ['Ngủ', () => sleep()],
      ward: ['Mở tủ quần áo', ward],
      cook: ['Nấu ăn', () => cook('fire')],
      sit: ['Ngồi', () => (me.sit = { chair: 1, x: w[0], z: w[1], ry: q.it.r * (PI / 2) + F.d.a, fx: 0, fz: 0, y: k == 'f_sofa' ? 0.28 : 0.42, by: F.d.y + q.it.n * WH, F, q })],
    }[U_];
  if (F.own) return go ? { n: go[0], f: go[1] } : null; // nhà của bạn chơi cùng: dùng nhờ được, không dời, không cất
  const own = go || [
      'Dời ' + nm,
      () => {
        const r = q.it.r;
        take_();
        startItem(k);
        furnish.r = r;
      },
    ];
  return { n: own[0], f: own[1], alt: { n: 'Cất ' + nm, f: take_ } };
}
/* ---------- bàn chế tạo ---------- */
/** Tặng một bàn chế tạo cạnh nhà ở đầu game (và cho bản lưu cũ chưa có). */
function giveBench() {
  G.bench = 1;
  if (Object.values(G.tiles).some((t) => t.t == 'ban')) return;
  const ci = Math.round((HOUSE[0] + 5) / T),
    cj = Math.round((HOUSE[1] + 7.5) / T);
  for (let r = 0; r < 8; r++)
    for (let a = -r; a <= r; a++)
      for (let b = -r; b <= r; b++) {
        if (max(abs(a), abs(b)) != r) continue;
        const k = ci + a + ',' + (cj + b);
        if (!G.tiles[k] && free(k) && WL - H((ci + a) * T, (cj + b) * T) < 0) {
          G.tiles[k] = { t: 'ban', r: 0 };
          return;
        }
      }
}
const nearBench = (r = 2.6) =>
  Object.keys(land()).some((k) => {
    if (land()[k].t != 'ban') return false;
    const [i, j] = k.split(',').map(Number);
    return hypot(i * T - me.x, j * T - me.z) < r;
  });
/** Phím C hoặc nút Chế tạo: chỉ mở được khi đứng cạnh bàn chế tạo. */
function craftHere() {
  if (!playing || modal()) return;
  if (nearBench()) return craft();
  SFX.no();
  toast('Cần bàn chế tạo', 'Ra đứng cạnh bàn chế tạo (cạnh nhà), hoặc xây thêm một cái ở Xây dựng (phím B)', IC.ban);
}
/** Phím B: ngoài trời là xây dựng, trong nhà là bày nội thất. */
function buildKey() {
  if (!playing || modal()) return;
  if (inside && inside.cave) return toast('Trong hang không xây được', 'Ra ngoài trời đã', IC.pha);
  if (inside) return furnish ? endFurn() : furnMenu();
  if (away() || me.swim) return toast('Lên bờ rồi hãy xây', 'Đứng trên đất khô mới xây được', IC.home || IC.qua);
  if (furnish) return endFurn();
  if (yard) return toast('Về vườn mình rồi hãy xây', 'Đang ở vườn của ' + yard.n, IC.home || IC.qua);
  build || ghep ? endBuild() : buildMenu();
}

/* ---------- vào trong nhà ---------- */
let inside = null, // { key, kind, w, d, R, items, out: [x, z, ry] }
  furnish = null; // { k, r, g }: đang chọn chỗ đặt món nội thất k
const roomL = new T3.PointLight(0xffc48a, 0, 16, 1.4);
scene.add(roomL);
/** Đồ có sẵn khi mới vào nhà lần đầu: nhà chính đủ đồ, nhà mới xây chỉ có giường. */
function defaultFurn(key, w, d) {
  if (key != 'home') return [{ k: 'f_giuong', x: -w / 2 + 0.85, z: -d / 2 + 1.15, r: 0 }];
  return [
    { k: 'f_giuong', x: -w / 2 + 0.85, z: -d / 2 + 1.15, r: 0 },
    { k: 'f_tu', x: w / 2 - 0.75, z: -d / 2 + 0.35, r: 0 },
    { k: 'f_tham', x: 0, z: 0.2, r: 0 },
    { k: 'f_ban', x: 1.6, z: 0.5, r: 0 },
    { k: 'f_ghe', x: 1.6, z: 1.2, r: 0 },
    { k: 'f_bep', x: -w / 2 + 0.6, z: d / 2 - 1.1, r: 1 },
    { k: 'f_cay', x: w / 2 - 0.45, z: d / 2 - 0.55, r: 0 },
  ];
}
/** Cỡ chân đế (mét) của món đồ sau khi xoay r lần 90 độ. */
const fpF = (k, r) => (r % 2 ? [FURN[k].d, FURN[k].w] : [FURN[k].w, FURN[k].d]);
function spawnFurn(it) {
  const o = furn(it.k);
  o.position.set(it.x, 0, it.z);
  o.rotation.y = it.r * (PI / 2);
  inside.R.g.add(o);
  return { it, o };
}
/** Chỗ đặt căn phòng của một ngôi nhà: tâm, góc xoay, cỡ (mét), độ cao sàn. */
function houseInfo(key) {
  if (key == 'home') return { kind: 'home', cx: HOUSE[0], cz: HOUSE[1], a: 0, w: 6.0, d: 4.0, y: H(HOUSE[0], HOUSE[1]) + DECK };
  const t = G.tiles[key],
    b = BUILD[t.b],
    [i, j] = key.split(',').map(Number);
  return { kind: t.b, cx: (i + (t.w - 1) / 2) * T, cz: (j + (t.d - 1) / 2) * T, a: rAng(t), w: b.w * T - 0.3, d: b.d * T - 0.3, y: footY(i, j, t.w, t.d) + 0.04 };
}
/** Đổi toạ độ thế giới sang toạ độ trong phòng (gốc ở tâm phòng, cửa ở +z) và ngược lại. */
const toL = (x, z) => {
  const dx = x - inside.cx,
    dz = z - inside.cz,
    c = cos(inside.a),
    s = sin(inside.a);
  return [dx * c - dz * s, dx * s + dz * c];
};
const toW = (lx, lz) => {
  const c = cos(inside.a),
    s = sin(inside.a);
  return [inside.cx + lx * c + lz * s, inside.cz - lx * s + lz * c];
};
/** Vỏ ngoài của ngôi nhà (mái, tường): ẩn khi ở trong để thấy phòng. */
function shellOf(key, show) {
  if (key == 'home') for (const o of [houseShell, ...houseDoor]) o.visible = show;
  else if (tiles.get(key)) tiles.get(key).visible = show;
}
/**
 * Vào nhà ngay tại chỗ: dựng căn phòng trùng chỗ ngôi nhà, ẩn mái và tường ngoài.
 * at: toạ độ trong phòng để đặt người chơi (bỏ trống thì giữ nguyên chỗ đang đứng).
 */
function enterHouse(key, at) {
  if (inside || !playing) return;
  const I = houseInfo(key);
  stopFish();
  if (build || ghep) endBuild();
  if (furnish) endFurn();
  const R = room(I.kind, I.w, I.d);
  R.g.position.set(I.cx, I.y, I.cz);
  R.g.rotation.y = I.a;
  scene.add(R.g);
  if (!G.rooms[key]) G.rooms[key] = defaultFurn(key, I.w, I.d);
  inside = { key, ...I, R, items: [] };
  // đồ trong bản lưu cũ (phòng to hơn) kéo vào trong tường
  for (const it of G.rooms[key]) {
    const [fw, fd] = fpF(it.k, it.r);
    it.x = clamp(it.x, -I.w / 2 + fw / 2, I.w / 2 - fw / 2);
    it.z = clamp(it.z, -I.d / 2 + fd / 2, I.d / 2 - fd / 2);
  }
  inside.items = G.rooms[key].map(spawnFurn);
  shellOf(key, false);
  if (key != 'home') setHole({ cx: I.cx, cz: I.cz, a: I.a, hw: I.w / 2, hd: I.d / 2 });
  if (at) [me.x, me.z] = toW(...at);
  me.up = key == 'home';
  me.fy = me.up ? DECK : 0;
  doorCD = 0.6;
  lastCtx = '';
  $('#where').textContent = key == 'home' ? 'Nhà của mình' : BUILD[I.kind].n;
  bump('enter');
}
/** Gỡ căn phòng, hiện lại vỏ nhà (không dời người chơi). */
function leaveRoom() {
  if (furnish) endFurn();
  if (inside.cave) {
    cav.o.g.visible = false;
    for (const l of PL) {
      l.color.set(0xff9448);
      l.distance = 11;
    }
  } else {
    inside.R.g.traverse((o) => o.isMesh && o.geometry.dispose());
    scene.remove(inside.R.g);
    shellOf(inside.key, true);
    setHole(null);
  }
  inside = null;
  roomL.intensity = 0;
  curB = -1;
  doorCD = 0.6;
  lastCtx = '';
}
/** Chỗ đứng ngay ngoài cửa (nhà sàn: trên hiên). */
function doorOut(key) {
  if (key == 'home') return [HOUSE[0], HOUSE[1] + 2.75, 0, 1];
  const [x, z] = penFront(key);
  return [x, z, rAng(G.tiles[key]), 0];
}
function exitHouse() {
  if (!inside) return;
  if (inside.cave) return leaveCave(true);
  const o = doorOut(inside.key);
  leaveRoom();
  [me.x, me.z, me.ry] = o;
  me.up = !!o[3];
  me.fy = o[3] ? DECK : 0;
}
/** Toạ độ người chơi trong phòng (tính từ tâm phòng). */
const inRoom = () => toL(me.x, me.z);
/** Hướng mặt người chơi tính trong phòng. */
const ryIn = () => me.ry - inside.a;
/** Món đồ ngay trước mặt (trong 1 m), bỏ qua thảm nếu có món khác. */
function furnAhead() {
  const [x, z] = inRoom(),
    px = x + sin(ryIn()) * 0.6,
    pz = z + cos(ryIn()) * 0.6;
  let best = null,
    bd = 0.75;
  for (const f of inside.items) {
    const [w, d] = fpF(f.it.k, f.it.r),
      dx = max(abs(px - f.it.x) - w / 2, 0),
      dz = max(abs(pz - f.it.z) - d / 2, 0),
      e = hypot(dx, dz) + (FURN[f.it.k].flat ? 0.5 : 0);
    if (e < bd) {
      bd = e;
      best = f;
    }
  }
  return best;
}
function ctxIn() {
  if (furnish) {
    const p = furnSpot();
    return { n: p.ok ? 'Đặt ' + FURN[furnish.k].n.toLowerCase() : 'Chỗ này không đặt được', f: placeFurn, alt: { n: 'Xoay', f: rotF } };
  }
  if (me.sit) return { n: 'Đứng dậy', f: standUp };
  const f = furnAhead();
  if (!f) return null;
  const F = FURN[f.it.k],
    nm = F.n.toLowerCase(),
    store = { n: 'Cất ' + nm, f: () => storeFurn(f) };
  const use =
    F.use == 'sleep'
      ? { n: 'Ngủ', f: () => sleep() }
      : F.use == 'ward'
        ? { n: 'Mở tủ quần áo', f: ward }
        : F.use == 'cook'
          ? { n: 'Nấu ăn', f: () => cook('fire') }
          : F.use == 'sit'
            ? { n: 'Ngồi', f: () => sitChair(f) }
            : { n: 'Dời ' + nm, f: () => moveFurn(f) };
  return { ...use, alt: store };
}
function sitChair(f) {
  const a = f.it.r * (PI / 2);
  const [x, z] = toW(f.it.x, f.it.z);
  me.sit = { chair: 1, x, z, ry: a + inside.a, fx: 0, fz: 0, y: f.it.k == 'f_sofa' ? 0.28 : 0.42 };
}
function storeFurn(f) {
  const L = G.rooms[inside.key];
  L.splice(L.indexOf(f.it), 1);
  inside.items.splice(inside.items.indexOf(f), 1);
  f.o.parent.remove(f.o);
  f.o.traverse((o) => o.isMesh && o.geometry.dispose());
  G.furn[f.it.k] = (G.furn[f.it.k] || 0) + 1;
  SFX.pop();
  lastCtx = '';
  return f.it.k;
}
/** Dời: cất vào kho rồi cầm lên chọn chỗ mới ngay. */
function moveFurn(f) {
  const r = f.it.r;
  startFurn(storeFurn(f));
  furnish.r = r;
}
function furnMenu() {
  const have = Object.entries(G.furn).filter((e) => e[1] > 0);
  $('#furnL').innerHTML =
    (have.length
      ? have.map(([k, n]) => `<div class="row">${IC[k]}<div>${FURN[k].n} <em>×${n}</em><small>${FURN[k].flat ? 'Trải dưới đồ khác được' : FURN[k].use ? { sleep: 'Ngủ được', ward: 'Mở tủ quần áo', cook: 'Nấu ăn được', sit: 'Ngồi được' }[FURN[k].use] : 'Trang trí'}</small></div><button data-f="${k}">Đặt</button></div>`).join('')
      : '<p class="lead">Chưa có món nào trong kho. Đóng nội thất ở bàn chế tạo (cạnh nhà).</p>') +
    `<p class="lead">Đồ đã đặt: ${G.rooms[inside.key].length} món. Đứng trước một món: E để dùng hoặc dời, F để cất vào kho.</p>`;
  $('#furn').hidden = false;
}
$('#furnL').onclick = (e) => {
  const b = e.target.closest('[data-f]');
  if (!b) return;
  $('#furn').hidden = true;
  startFurn(b.dataset.f);
};
function startFurn(k) {
  if (furnish) endFurn();
  const g = ghostOf(furn(k), ghostOK);
  inside.R.g.add(g);
  furnish = { k, r: 0, g };
  $('#buildTip').hidden = false;
  $('#buildTip').innerHTML = `Đang đặt <b>${FURN[k].n}</b>: ${touch ? 'bấm Làm để đặt, bấm vào đây để thôi' : 'E đặt, R xoay, Esc thôi'}`;
  lastCtx = '';
}
function endFurn() {
  if (!furnish) return;
  furnish.g.parent && furnish.g.parent.remove(furnish.g);
  furnish = null;
  $('#buildTip').hidden = true;
  lastCtx = '';
}
const rotF = () => {
  if (!furnish) return;
  furnish.r = (furnish.r + 1) % 4;
  lastCtx = '';
};
/** Chỗ đặt món đang cầm: trước mặt, bắt lưới 0.25 m, trong phòng, không đè đồ khác, không chắn cửa. */
function furnSpot() {
  const k = furnish.k,
    [w, d] = fpF(k, furnish.r),
    [x0, z0] = inRoom(),
    dist = 0.45 + max(w, d) / 2,
    snap = (v) => Math.round(v / 0.25) * 0.25,
    hw = inside.w / 2,
    hd = inside.d / 2,
    x = clamp(snap(x0 + sin(ryIn()) * dist), -hw + w / 2, hw - w / 2),
    z = clamp(snap(z0 + cos(ryIn()) * dist), -hd + d / 2, hd - d / 2);
  let ok = abs(x) + w / 2 <= hw + 0.01 && abs(z) + d / 2 <= hd + 0.01;
  const flat = FURN[k].flat;
  if (!flat) {
    for (const f of inside.items) {
      if (FURN[f.it.k].flat) continue;
      const [fw, fd] = fpF(f.it.k, f.it.r);
      if (abs(x - f.it.x) < (w + fw) / 2 - 0.02 && abs(z - f.it.z) < (d + fd) / 2 - 0.02) ok = false;
    }
    // chừa lối ra cửa
    const dr = inside.R.door;
    if (abs(x - dr[0]) < w / 2 + 0.55 && z + d / 2 > dr[1] - 0.45) ok = false;
    // không đặt đè lên chính mình
    if (abs(x0 - x) < w / 2 + 0.2 && abs(z0 - z) < d / 2 + 0.2) ok = false;
  }
  return { x, z, ok };
}
function placeFurn() {
  const p = furnSpot(),
    k = furnish.k;
  if (!p.ok || !(G.furn[k] > 0)) return SFX.no();
  G.furn[k]--;
  const it = { k, x: p.x, z: p.z, r: furnish.r };
  G.rooms[inside.key].push(it);
  inside.items.push(spawnFurn(it));
  SFX.chop();
  const [bx, bz] = toW(p.x, p.z);
  burst(bx, inside.y + 0.4, bz, ['#e0b075', '#ffffff'], 8);
  bump('furn');
  if (!G.furn[k]) endFurn();
  lastCtx = '';
}
/** Va chạm trong phòng: tường (chừa ô cửa) và đồ đạc (trừ thảm). */
function roomBump(x, z, r) {
  if (inside.cave) return toW(...cav.bump(...toL(x, z), r));
  const hw = inside.w / 2 - r,
    hd = inside.d / 2 - r;
  let [lx, lz] = toL(x, z);
  const gap = abs(lx) < 0.55 - r * 0.4; // đứng ngay ô cửa: được bước ra ngoài
  lx = clamp(lx, -hw, hw);
  lz = clamp(lz, -hd, gap ? hd + 1.2 : hd);
  for (const f of inside.items) {
    if (FURN[f.it.k].flat) continue;
    const [w, d] = fpF(f.it.k, f.it.r),
      nx = clamp(lx, f.it.x - w / 2, f.it.x + w / 2),
      nz = clamp(lz, f.it.z - d / 2, f.it.z + d / 2),
      e = hypot(lx - nx, lz - nz);
    if (e < r) {
      if (e > 0.001) {
        lx = nx + ((lx - nx) / e) * r;
        lz = nz + ((lz - nz) / e) * r;
      } else lz = f.it.z + d / 2 + r;
    }
  }
  return toW(clamp(lx, -hw, hw), lz);
}
/** Vị trí đặt công trình trước mặt: ô gốc, kích thước, có đặt được không và vì sao. */
function placeSpot() {
  if (build.cay) return plantSpot();
  const [w, d] = fpOf(build.k, build.r),
    dist = 1 + (max(w, d) * T) / 2,
    cx = me.x + sin(me.ry) * dist,
    cz = me.z + cos(me.ry) * dist,
    i0 = Math.round(cx / T - (w - 1) / 2),
    j0 = Math.round(cz / T - (d - 1) / 2);
  let ok = true,
    stump = null,
    lo = 99,
    hi = -99;
  for (let a = 0; a < w; a++)
    for (let b = 0; b < d; b++) {
      const k = i0 + a + ',' + (j0 + b),
        y = H((i0 + a) * T, (j0 + b) * T);
      lo = min(lo, y);
      hi = max(hi, y);
      if (G.tiles[k] || !free(k)) ok = false;
      stump ||= nearStump((i0 + a) * T, (j0 + b) * T, 0.35);
      if (hypot((i0 + a) * T - me.x, (j0 + b) * T - me.z) < 0.5) ok = false;
    }
  if (w * d > 1 && hi - lo > 0.7) ok = false;
  const afford = G.seed[build.k] > 0 || enough(BUILD[build.k].need);
  return { i0, j0, w, d, ok: ok && afford, afford, stump, cx: (i0 + (w - 1) / 2) * T, cz: (j0 + (d - 1) / 2) * T, y: (lo + hi) / 2 };
}
/** Vì sao không trồng cây ở (x, z) được; rỗng là trồng được. Chừa chỗ rộng hơn công trình vì cây sẽ lớn. */
function plantWhy(x, z) {
  const k = Math.round(x / T) + ',' + Math.round(z / T),
    st = nearStump(x, z, 1.3);
  if (G.tr.length >= SPARE) return `Đã đủ ${SPARE} cây tự trồng, đào bớt rồi trồng tiếp`;
  if (villageNear(x, z, 2)) return 'Đất của làng, không trồng được';
  if ((abs(x - HOUSE[0]) < 4.8 && z - HOUSE[1] > -4.2 && z - HOUSE[1] < 7) || covers(x, z, 1)) return 'Sát nhà quá';
  if (st) return st.sown ? 'Sát cây con khác quá' : 'Sát gốc cây quá, đào lên đã';
  if (nearSolid(x, z, 1.1, SOLIDS)) return 'Sát cây hoặc đá khác quá';
  if (hypot(x - SHOP[0], z - SHOP[1] - 1.5) < 2 || folk.some((f) => !f.V && hypot(f.x - x, f.z - z) < 1.6)) return 'Chừa lối đi cho mọi người';
  if (G.tiles[k] || !free(k) || col.some((c) => hypot(c[0] - x, c[1] - z) < c[2] + 0.8)) return 'Chỗ này không trồng được';
  return '';
}
function plantSpot() {
  const i0 = Math.round((me.x + sin(me.ry) * 1.6) / T),
    j0 = Math.round((me.z + cos(me.ry) * 1.6) / T),
    cx = i0 * T,
    cz = j0 * T,
    why = plantWhy(cx, cz);
  return { i0, j0, w: 1, d: 1, ok: !why, why, cx, cz, y: H(cx, cz) };
}
/** Trồng cây con trước mặt. Cây lớn dần như cây mọc lại từ gốc (regrow), chỉ khác là hiện ngay từ đầu. */
function plant() {
  const p = plantSpot(),
    k = build.k;
  if (!p.ok || !(G.sap[k] > 0)) return SFX.no();
  const t = { i: PID + G.nid++, k, x: p.cx, z: p.cz, s: Math.round((0.1 + Math.random() * 0.7) * 100) / 100, r: Math.round(Math.random() * 628) / 100, w: 1 };
  if (!addTree({ id: t.i, k, x: t.x, z: t.z, s: t.s, ry: t.r })) return SFX.no();
  G.sap[k]--;
  G.tr.push(t);
  G.cut[t.i] = clock();
  cut.add(t.i);
  sown.add(t.i);
  regrow();
  SFX.dig();
  burst(p.cx, p.y + 0.2, p.cz, [...SOIL, ...leafC(k)], 16, 1.8, 1.8);
  if (!(G.sap[k] > 0)) endBuild();
  if (G.tr.length == 1) toast('Đã trồng cây', 'Khoảng 4 ngày nữa là lớn', SAPS[k].ic);
  bump('trong');
  ui();
}
/** Cây tự trồng đã lớn hoặc bị chặt: từ đây coi như cây thường, chặt đi thì có gốc. */
function unsow(id) {
  if (!sown.delete(id)) return;
  const t = G.tr.find((q) => q.i == id);
  if (t) delete t.w;
}
/** Bỏ hẳn một cây tự trồng khỏi đất. */
function untree(id) {
  G.tr = G.tr.filter((q) => q.i != id);
  delete G.cut[id];
  cut.delete(id);
  young.delete(id);
  dropTree(id);
}
/** Nhổ cây con đã trồng, lấy lại vào gùi. */
function pullTree(s) {
  untree(s.id);
  G.sap[s.sp] = (G.sap[s.sp] || 0) + 1;
  SFX.dig();
  burst(s.x, H(s.x, s.z) + 0.2, s.z, SOIL, 14, 1.8, 1.6);
  float(s.x, H(s.x, s.z) + 1.3, s.z, `+1 ${sapN(s.sp)}`);
  ui();
}
function place() {
  if (build.cay) return plant();
  const p = placeSpot(),
    k = build.k,
    B0 = BUILD[k];
  if (!p.ok) return SFX.no();
  if (G.seed[k] > 0) G.seed[k]--;
  else spend(B0.need);
  const ak = p.i0 + ',' + p.j0;
  if (B0.w * B0.d > 1) {
    G.tiles[ak] = { t: 'b', b: k, r: build.r, w: p.w, d: p.d };
    for (let a = 0; a < p.w; a++) for (let b = 0; b < p.d; b++) if (a || b) G.tiles[p.i0 + a + ',' + (p.j0 + b)] = { t: 'occ', at: ak };
    for (let a = 0; a < p.w; a++) for (let b = 0; b < p.d; b++) draw(p.i0 + a + ',' + (p.j0 + b));
  } else {
    G.tiles[ak] = { t: k, r: build.r };
    redraw(ak);
  }
  SFX.chop();
  burst(p.cx, p.y + 0.3, p.cz, ['#e0b075', '#c98b50', '#ffffff'], 16, 2.4, 2);
  bump('build');
  if (k == 'tent' && hypot(p.cx, p.cz) > 60) bump('tent');
  if (B0.w * B0.d > 1) {
    toast('Xây xong!', B0.n, IC[k] || IC.qua);
    endBuild();
  } else if (!(G.seed[k] > 0 || enough(B0.need))) endBuild();
  ui();
}
/** Dỡ công trình ở ô k, trả lại nguyên liệu. */
function unbuild(bk) {
  const t = G.tiles[bk],
    k = t.t == 'b' ? t.b : t.t;
  if (G.farm.some((f) => f.b == bk)) return say('Còn thú trong chuồng');
  const [i, j] = bk.split(',').map(Number),
    w = t.w || 1,
    d = t.d || 1;
  for (let a = 0; a < w; a++)
    for (let b = 0; b < d; b++) {
      delete G.tiles[i + a + ',' + (j + b)];
      draw(i + a + ',' + (j + b));
    }
  redraw(bk);
  for (const [m, n] of Object.entries(BUILD[k].need)) G.res[m] += n;
  // đồ đạc trong nhà về lại kho nội thất
  for (const it of G.rooms[bk] || []) G.furn[it.k] = (G.furn[it.k] || 0) + 1;
  delete G.rooms[bk];
  SFX.chop();
  float(i * T, H(i * T, j * T) + 1.2, j * T, 'Trả lại nguyên liệu');
  ui();
}
$('#bBuild').onclick = buildKey;

/* tủ đồ */
function ward() {
  const L = G.look,
    nam = !!HAIRS[L.hair]?.nam,
    btn = (key, v, label, on) => `<button class="${on ? 'on' : ''}" data-w="${key}:${v}">${label}</button>`,
    sw = (key, P = FABRIC) => P.map((c, i) => `<button class="sw ${L[key] == i ? 'on' : ''}" style="background:${c}" data-w="${key}:${i}" aria-label="Màu ${i + 1}"></button>`).join(''),
    part_ = (p) =>
      Object.entries(WEAR)
        .filter(([, w]) => w.part == p)
        .map(([k, w]) => (G.wear.includes(k) ? btn(p, k, w.n, L[p] == k) : `<button disabled title="${w.cho ? 'Mua ở chợ phiên' : 'May ở bàn chế tạo'}">${w.n} 🔒</button>`))
        .join('');
  $('#wardL').innerHTML =
    `<h3>Loài</h3><div class="chips">${Object.entries(SPECIES)
      .map(([k, s]) => btn('sp', k, s.n, L.sp == k))
      .join('')}</div>` +
    (SPECIES[L.sp]?.human
      ? `<h3>Nam hay nữ</h3><div class="chips">${btn('hair', nam ? L.hair : 'gon', 'Nam', nam)}${btn('hair', nam ? 'ngan' : L.hair, 'Nữ', !nam)}</div>` +
        `<h3>Kiểu tóc</h3><div class="chips">${Object.entries(HAIRS)
          .filter(([, h]) => !!h.nam == nam)
          .map(([k, h]) => btn('hair', k, h.n, L.hair == k))
          .join('')}</div><h3>Màu tóc</h3><div class="chips">${sw('hc', HAIRC)}</div><h3>Màu da</h3><div class="chips">${sw('sk', SKIN)}</div>`
      : '') +
    `<h3>Nón</h3><div class="chips">${part_('hat')}</div><h3>Màu nón</h3><div class="chips">${sw('c3')}</div>` +
    `<h3>Áo</h3><div class="chips">${part_('top')}</div><h3>Màu áo</h3><div class="chips">${sw('c1')}</div>` +
    `<h3>Phụ kiện</h3><div class="chips">${part_('acc')}</div><h3>Màu viền, khăn</h3><div class="chips">${sw('c2')}</div>` +
    `<h3>Áo giáp</h3><div class="chips"><button class="${G.hg ? 'on' : ''}" data-w="gi:1">Hiện trên người</button><button class="${G.hg ? '' : 'on'}" data-w="gi:0">Ẩn đi (vẫn đỡ đòn)</button></div>` +
    '<p class="lead">Món có khóa thì may ở bàn chế tạo (phím C) bằng nguyên liệu tự nhiên.</p>';
  $('#ward').hidden = false;
}
$('#wardL').onclick = (e) => {
  const b = e.target.closest('[data-w]');
  if (!b) return;
  const [key, v] = b.dataset.w.split(':');
  if (key == 'gi') (G.hg = +v), (G.look.gi = G.hg ? giapStr(G.gp) : '');
  else G.look[key] = /^(c\d|hc|sk)$/.test(key) ? +v : v;
  rebuildHero();
  SFX.pet();
  const y = $('#ward>div').scrollTop;
  ward();
  $('#ward>div').scrollTop = y;
};
$('#bWard').onclick = ward;

/* gùi */
/* gùi đồ: lưới ô đồ theo nhóm, thông tin món đang chọn, thanh công cụ 1-9 */
let bagTab = 'all',
  bagSel = null;
/** Icon, tên của món thứ i trong ITEMS theo bậc đang có. */
const icItem = (i) => (i == VK ? armIc(G.wk, G.arm[G.wk]) : i < NT ? toolIc(ITEMS[i].k, G.tool[ITEMS[i].k]) : ITEMS[i].ic),
  nItem = (i) => (i == VK ? armN(G.wk, G.arm[G.wk]) : i < NT ? toolN(ITEMS[i].k) : 'Hạt ' + ITEMS[i].n.toLowerCase());
function bagItems() {
  const L = [];
  // dụng cụ, hạt giống, vũ khí đã cất khỏi thanh công cụ
  ITEMS.forEach((t, i) => {
    if (!G.bar.includes(t.k)) L.push({ g: 'tool', k: '@' + t.k, keo: t.k, ic: icItem(i), n: nItem(i), c: isSeed(i) ? G.seed[t.k] || 0 : '', info: touch ? 'Kéo xuống một ô trên thanh công cụ' : 'Kéo xuống thanh công cụ, hoặc bấm phím số của ô muốn đặt', use: `<button data-ra="${t.k}">Đưa ra thanh</button>` });
  });
  for (const [k, m] of Object.entries(MATS)) if (G.res[k] > 0) L.push({ g: 'mat', k, ic: IC[k], n: m.n, c: G.res[k], info: m.from });
  for (const [k, v] of Object.entries(G.prod)) if (v > 0) L.push({ g: 'food', k, ic: icOf(k), n: goods(k).n, c: v, info: `Bán ${goods(k).sell} xu một cái${healOf(k) ? `. Ăn vào: +${healOf(k)} máu${feedOf(k) ? `, +${feedOf(k)} thức ăn` : ''}${drinkOf(k) ? `, +${drinkOf(k)} nước` : ''}` : ''}`, use: healOf(k) ? `<button data-e="${k}">Ăn</button>` : '' });
  for (const k of ['moi', 'phan']) if (G.seed[k] > 0) L.push({ g: 'mat', k, ic: IC[k], n: RNAME[k], c: G.seed[k], info: k == 'moi' ? 'Tự dùng khi thả câu' : 'Tự bón khi gieo hạt' });
  for (const [k, n] of sapL()) L.push({ g: 'mat', k: 'cay:' + k, ic: SAPS[k].ic, n: SAPS[k].n, c: n, info: 'Trồng xuống đất, khoảng 4 ngày là lớn', use: `<button data-c="${k}">Trồng</button>` });
  for (const [k, n] of Object.entries(G.furn)) if (n > 0) L.push({ g: 'furn', k, ic: IC[k], n: FURN[k].n, c: n, info: 'Nội thất: vào nhà, bấm B để bày' });
  return L;
}
function bag() {
  const L = bagItems(),
    TABS = [
      ['all', 'Tất cả'],
      ...(L.some((o) => o.g == 'tool') ? [['tool', 'Dụng cụ']] : []),
      ['mat', 'Nguyên liệu'],
      ['food', 'Nông sản, món ăn'],
      ['furn', 'Nội thất'],
    ],
    show = L.filter((o) => bagTab == 'all' || !TABS.some((t) => t[0] == bagTab) || o.g == bagTab),
    n = max(24, Math.ceil(show.length / 6) * 6);
  $('#bagTabs').innerHTML = TABS.map(([k, t]) => `<button data-t="${k}" class="${k == bagTab ? 'on' : ''}">${t}</button>`).join('');
  $('#bagGrid').innerHTML = Array.from({ length: n }, (_, i) => {
    const o = show[i];
    return o ? `<button class="slot ${bagSel == o.k ? 'pick' : ''}" data-s="${o.k}" ${o.keo ? `data-keo="${o.keo}"` : ''} title="${o.n}">${o.ic}<i>${o.c}</i></button>` : '<button class="slot empty" tabindex="-1"></button>';
  }).join('');
  const o = L.find((q) => q.k == bagSel),
    bk = bagSel?.[0] == '@' && G.bar.includes(bagSel.slice(1)) ? bagSel.slice(1) : null, // đang chọn một món trên thanh
    bp = G.bar.indexOf(bk);
  $('#bagInfo').innerHTML = bk
    ? `<button data-cat="${bk}">Cất vào gùi</button><button data-doi="1" ${bp > 8 ? 'disabled' : ''} aria-label="Dời sang phải">›</button><button data-doi="-1" ${bp < 1 ? 'disabled' : ''} aria-label="Dời sang trái">‹</button><b>${nItem(itemOf(bk))}</b><br>Đang cầm, ${phimOf(bk)}`
    : o ? `${o.use || ''}<b>${o.n}</b>${o.c === '' ? '' : ` ×${o.c}`}<br>${o.info}` : L.length ? 'Chọn một ô để xem món đồ.' : 'Gùi đang trống. Chặt cây, đập đá, thu hoạch để có đồ.';
  $('#bagBar').innerHTML = G.bar.map((k, p) => {
    const s = `<s>${(p + 1) % 10}</s>`;
    if (!k) return `<button class="slot bar empty" data-b="${p}" title="Ô trống">${s}</button>`;
    const i = itemOf(k),
      c = isSeed(i) ? G.seed[k] || 0 : '';
    return `<button class="slot bar ${i == sel ? 'on' : ''} ${isSeed(i) && !c ? 'zero' : ''}" data-b="${p}" data-keo="${k}" title="${nItem(i)}">${icItem(i)}${s}${c !== '' ? `<i>${c}</i>` : ''}</button>`;
  }).join('');
  $('#barReset').hidden = G.bar.every((k, p) => k == BAR0[p]);
  const sp = SPECIES[G.look.sp] || SPECIES.capy;
  $('#bagMe').innerHTML = `${sp.human ? 'Bạn' : sp.n + ' của bạn'}<small>${G.coin} xu · ngày ${G.day} · ${Object.values(G.res).reduce((a, b) => a + b, 0)} nguyên liệu${G.sinh ? '' : ` · bầu ${G.bau}/${BAU}`}</small><small class="gear">${GIAPK.map((k) => `<i class="${G.gp[k] < 0 ? 'no' : ''}" title="${G.gp[k] < 0 ? 'Chưa có ' + GIAP[k].n.toLowerCase() : giapN(k, G.gp[k])}">${giapIc(k, G.gp[k])}</i>`).join('')}<b>${IC.mau}${Math.ceil(G.hp)}/${fight.maxHp()}</b><b>đỡ ${pct(G.gp)}%</b></small>`;
  $('#bag').hidden = false;
}
$('#bagTabs').onclick = (e) => {
  const b = e.target.closest('[data-t]');
  if (b) ((bagTab = b.dataset.t), bag());
};
$('#bagGrid').onclick = (e) => {
  const b = e.target.closest('[data-s]');
  if (b) ((bagSel = bagSel == b.dataset.s ? null : b.dataset.s), bag());
};
$('#bagInfo').onclick = (e) => {
  const an = e.target.closest('[data-e]');
  if (an) return fight.eat(an.dataset.e), bag();
  const t = e.target.closest('[data-ra],[data-cat],[data-doi]')?.dataset;
  if (t?.ra) return toBar(t.ra, G.bar.indexOf(''));
  if (t?.cat) return toBag(t.cat);
  if (t?.doi) return toBar(bagSel.slice(1), G.bar.indexOf(bagSel.slice(1)) + +t.doi);
  const b = e.target.closest('[data-c]');
  if (!b) return;
  $('#bag').hidden = true;
  startPlant(b.dataset.c);
};
$('#bagBar').onclick = (e) => {
  const b = e.target.closest('[data-b]');
  if (!b) return;
  const p = +b.dataset.b,
    k = G.bar[p],
    cu = bagSel?.[0] == '@' ? bagSel.slice(1) : null;
  // đang chọn một món cất trong gùi rồi bấm ô trống: đặt món đó vào
  if (!k && cu && !G.bar.includes(cu)) return toBar(cu, p);
  chooseAt(p);
  bagSel = k && sel == itemOf(k) ? '@' + k : null;
  bag();
};
/** Đặt món k vào ô p của thanh công cụ, hoặc cất vào gùi, rồi vẽ lại gùi với món đó đang được chọn. */
function toBar(k, p) {
  if (!(p >= 0 && p < G.bar.length)) return;
  setBar(putBar(G.bar, k, p));
  pick(itemOf(k));
  bagSel = '@' + k;
  bag();
}
function toBag(k) {
  setBar(benchBar(G.bar, k));
  bagTab = 'all';
  bagSel = '@' + k;
  bag();
}
// kéo: thả vào ô trên thanh thì đặt, đổi chỗ; kéo từ thanh lên phần gùi thì cất
const inBag = (k, el) => G.bar.includes(k) && el?.closest('.bagR') && !el.closest('#bagBar');
dragSlots(
  $('#bag'),
  (k, el) => el?.closest('[data-b]') || (inBag(k, el) && $('#bagGrid')),
  (k, el) => {
    const b = el.closest('[data-b]');
    if (b) toBar(k, +b.dataset.b);
    else if (inBag(k, el)) toBag(k);
  },
);
$('#barReset').onclick = () => {
  setBar([...BAR0]);
  bagSel = null;
  bag();
};
$('#bBag').onclick = bag;

/* dân làng: trò chuyện, tặng quà, dạy công thức */
let talkT;
function talkBox(v, txt) {
  const h = hearts(v.id);
  $('#talk').innerHTML = `<b>${v.n}</b><span class="hrt">${'♥'.repeat(h)}<i>${'♥'.repeat(max(0, 5 - h))}</i></span><p>${txt}</p>`;
  $('#talk').hidden = false;
  clearTimeout(talkT);
  talkT = setTimeout(() => ($('#talk').hidden = true), 6500);
}
/** Mỗi tim dạy một công thức trong danh sách teach của dân làng. */
function teach(v) {
  const h = hearts(v.id),
    k = v.teach.slice(0, h).find((q) => !known(q));
  if (k) learn(k, v.n);
}
function talk(f) {
  const v = f.v,
    g = (G.vil[v.id] ||= { pts: 0, talk: 0, gift: 0 });
  f.face = 4;
  const job = favor.meet(v);
  let txt;
  if (job) {
    g.met = 1;
    txt = job === true ? '' : job;
  } else if (!g.met) {
    g.met = 1;
    txt = v.hi;
  } else if (f.slot == 'cho' && f.arr) {
    const s = market.stallOf(v.id);
    txt = s ? s.hi : 'Chợ phiên đông vui ghê! Đi một vòng rồi hãy mua nha.';
  } else if (f.V && f.s && Math.random() < 0.35) {
    // câu nói theo việc đang làm trong ngày
    const S = f.V.spots,
      lam = actOf(f.lam[0]);
    txt = {
      lam: `Mình đang ${actOf(f.s)}. Trưa nào cũng ra ${S.san[0].at} nghỉ, ghé chơi nhé!`,
      lam2: `Chiều nay ${actOf(f.s)} cho xong, rồi ra ${S.san[1 % S.san.length].at} hóng gió.`,
      san: `Nghỉ tay chút thôi. Sáng nào mình cũng ${lam}.`,
      san2: `Xong việc rồi, ra ${f.s.at} ngồi chơi cho mát.`,
      nha: G.wx ? 'Mưa thế này ở nhà cho lành.' : G.h < 12 ? `Sáng rồi! Ăn xong là mình đi ${lam}.` : 'Tối rồi, mình ở nhà nấu cơm đây.',
    }[f.slot] || v.lines[0];
  } else {
    const r = Math.random(),
      fav = v.likes[floor(Math.random() * v.likes.length)];
    txt =
      r < 0.18
        ? `Mình mê ${nameOf(fav)} lắm đó.`
        : r < 0.3 && G.wx
          ? 'Trời mưa thế này, ở nhà uống trà là nhất.'
          : r < 0.38 && night > 0.5
            ? 'Khuya rồi, về ngủ sớm nhé.'
            : r > 0.72 && secret.hint()
              ? secret.hint()
            : v.lines[floor(Math.random() * v.lines.length)];
  }
  if (g.talk != G.day) {
    g.talk = G.day;
    g.pts++;
    bump('talk');
  }
  if (txt) talkBox(v, txt);
  SFX.pet();
  if (txt) teach(v);
}
let giftTo = null;
function gift(f) {
  const v = f.v,
    g = (G.vil[v.id] ||= { pts: 0, talk: 0, gift: 0 });
  if (g.gift == G.day) return talkBox(v, 'Hôm nay bạn tặng rồi mà, cảm ơn nha!');
  giftTo = f;
  const its = Object.entries(G.prod).filter((e) => e[1] > 0);
  $('#giftH').textContent = 'Tặng quà cho ' + v.n;
  $('#giftL').innerHTML = its.length
    ? `<div class="grid">${its.map(([k, n]) => `<button class="card" data-g="${k}">${icOf(k)}<b>${goods(k).n}</b><small>Có ${n}</small></button>`).join('')}</div>`
    : '<p class="lead">Gùi trống. Hái nông sản, nhặt quà rừng, câu cá hay nấu món ngon rồi quay lại nhé.</p>';
  $('#gift').hidden = false;
}
$('#giftL').onclick = (e) => {
  const b = e.target.closest('[data-g]');
  if (!b || !giftTo) return;
  const k = b.dataset.g,
    v = giftTo.v,
    g = G.vil[v.id];
  G.prod[k]--;
  g.gift = G.day;
  const lk = likes(v, k),
    ht = hates(v, k);
  g.pts += lk ? 3 : ht ? 0 : 1;
  $('#gift').hidden = true;
  talkBox(v, lk ? `Ôi! ${goods(k).n}! Đúng món mình thích nhất, cảm ơn nhiều nhé!` : ht ? 'Ừm... cảm ơn bạn. Mình không hợp món này lắm.' : 'Cảm ơn bạn nha, quý quá!');
  if (lk) for (let i = 0; i < 3; i++) setTimeout(() => float(giftTo.x + (i - 1) * 0.3, H(giftTo.x, giftTo.z) + 1.6, giftTo.z, heart), i * 150);
  SFX.pet();
  teach(v);
  ui();
};

/* đặt tên thú */
let renameA = null;
function rename(a) {
  renameA = a;
  $('#nameH').textContent = `Đặt tên cho bạn ${KINDN[a.kind] || 'thú'}`;
  $('#nameI').value = a.n;
  $('#name').hidden = false;
  setTimeout(() => $('#nameI').select(), 60);
}
const nameOk = () => {
  const v = $('#nameI').value.trim().slice(0, 16);
  if (v && renameA) {
    renameA.n = v;
    if (renameA.farm) renameA.farm.n = v;
    else if (renameA.bud) renameA.bud.n = v;
    else (G.ani[renameA.id] ||= {}).n = v;
    SFX.pet();
    float(renameA.x, renameA.y + 1.2, renameA.z, heart);
  }
  $('#name').hidden = true;
  lastCtx = '';
};
$('#nameOk').onclick = nameOk;
$('#nameI').onkeydown = (e) => {
  if (e.key == 'Enter') nameOk();
  e.stopPropagation();
};
/* sổ tay */
/** Sổ tay: quái vật, bộ lạc, đàn tế, rương bí mật. Chưa hạ lần nào thì chỉ ghi chỗ ở và lúc xuất hiện. */
function warBook(sec) {
  const K = Object.entries(QUAI),
    card = (on, n, s, ic = '') => `<div class="card ${on ? '' : 'no'}">${on ? ic : ''}<b>${on ? n : '???'}</b><small>${s}</small></div>`;
  return (
    sec(
      `Quái vật (đã gặp ${K.filter(([k, D]) => !D.boss && G.mob[k]).length}/${K.filter(([, D]) => !D.boss).length})`,
      K.filter(([, D]) => !D.boss)
        .map(([k, D]) => card(G.mob[k], D.n, `${D.khi ? `<i>${KHI[D.khi]}.</i> ` : ''}${D.o}.${G.mob[k] ? ` Hạ ${G.mob[k]} con. ${D.t}` : ''}`, IC.vk))
        .join(''),
    ) +
    sec(
      'Bộ lạc quái',
      Object.entries(TOC)
        .map(([k, T]) => card(G.vseen['@' + CAMPS.find((c) => c.k == k).n] || G.mob['@' + k], T.n, `Cấp ${T.lv}/5, ở ${T.o}.${G.mob['@' + k] ? ` Đánh tan ${G.mob['@' + k]} lần.` : ''} ${camps.active(k) ? `Hạ ${T.tt} để mở rương tù trưởng` : 'Trại đang vắng, vài hôm nữa họ về dựng lại'}`, IC.tinvat))
        .join(''),
    ) +
    sec(
      'Trùm gọi ở đàn tế',
      Object.entries(DAN)
        .map(([k, D]) => card(G.vseen['@' + D.n] || G.boss[k], QUAI[k].n, `${QUAI[k].o}${D.dem ? ', chỉ ban đêm' : ''}. Dâng ${needTxt(D.need)}.${G.boss[k] ? ` Đã hạ ${G.boss[k]} lần. ${QUAI[k].t}` : ' Hạ lần đầu thêm 10 máu tối đa'}`, IC.mau))
        .join(''),
    ) +
    sec('Rương bí mật', `<div class="card">${IC.ruongbm}<b>Đã mở ${G.rg.n || 0}</b><small>Mỗi ngày vài chỗ khuất có rương, không mở thì hôm sau biến mất. Có cái chỉ hiện lúc đêm, lúc mưa. Hỏi chuyện dân làng để biết hướng</small></div>`)
  );
}
function book() {
  const seen = (b) => G.seen[b],
    sec = (h, s) => `<h3>${h}</h3><div class="grid">${s}</div>`,
    nRec = Object.keys(RECIPES).filter(known).length;
  $('#bookL').innerHTML =
    `<p class="lead">Đã tới ${seenN()}/${BIOMES.length - 1} vùng, tìm được ${kindsN()}/${Object.keys(FORAGE).length} loại quà, câu được ${Object.keys(G.fishN).length}/${Object.keys(FISH).length} loại cá, biết ${nRec}/${Object.keys(RECIPES).length} công thức.</p>` +
    (Object.keys(G.job).length ? sec('Việc đang nhận giúp', favor.cards()) : '') +
    sec(
      'Dân làng',
      VIL.map((v) => {
        const g = G.vil[v.id];
        return `<div class="card ${g && g.met ? '' : 'no'}">${IC[v.sp] || IC.noi}<b>${g && g.met ? v.n : '???'}</b><small>${g && g.met ? `${'♥'.repeat(hearts(v.id)) || 'Mới quen'}. Thích ${v.likes.slice(0, 2).map(nameOf).join(', ')}` : 'Sống ở ' + (v.at == 'home' ? 'gần vườn nhà' : v.at == 'shore' ? 'bờ Hồ Gương' : v.at.startsWith('v:') ? VILLAGES.find((V) => V.k == v.at.slice(2)).n : BIOMES[B[v.at]].n)}</small></div>`;
      }).join(''),
    ) +
    sec(
      'Vùng đất',
      BIOMES.slice(1)
        .map((b, i) => `<div class="card ${seen(i + 1) ? '' : 'no'}"><b>${seen(i + 1) ? b.n : '???'}</b><small>${seen(i + 1) ? 'Đã đặt chân' : 'Chưa khám phá'}</small></div>`)
        .join(''),
    ) +
    sec(
      'Quà thiên nhiên',
      Object.entries(FORAGE)
        .map(
          ([k, f]) =>
            `<div class="card ${G.found[k] ? '' : 'no'}">${G.found[k] ? IC[k] : ''}<b>${G.found[k] ? f.n : '???'}</b><small>${G.found[k] ? `Nhặt ${G.found[k]} lần, ${f.sell} xu` : 'Mọc ở ' + (seen(f.b) ? BIOMES[f.b].n : 'một vùng chưa tới')}</small></div>`,
        )
        .join(''),
    ) +
    sec(
      'Quặng và đá quý',
      Object.entries(ORES)
        .map(([k, o]) => `<div class="card ${G.res[k] ? '' : 'no'}">${IC[k]}<b>${o.n}</b><small>${G.res[k] ? `Đang có ${G.res[k]}. ` : ''}${o.lv ? `Cần cuốc chim ${TIERS[o.lv].n}. ` : ''}${o.from}</small></div>`)
        .join(''),
    ) +
    warBook(sec) +
    sec(
      'Hang, hầm mỏ, rương báu',
      CAVEM.map((M) => `<div class="card ${cavS(M.k).seen ? '' : 'no'}">${cavS(M.k).seen ? IC.pha : ''}<b>${cavS(M.k).seen ? M.n : '???'}</b><small>${cavS(M.k).seen ? (cavS(M.k).ruong ? 'Đã mở rương' : 'Còn một cái rương') : 'Ở ' + (BIOMES[biomeAt(M.x, M.z)] || BIOMES[0]).n}</small></div>`).join('') +
        `<div class="card">${IC.kvang}<b>Rương báu</b><small>Đã mở ${Object.keys(G.loot).length}/${LOOT.length} rương giấu ngoài trời và dưới biển</small></div>`,
    ) +
    sec(
      'Bạn dưới biển',
      Object.entries(SEAN)
        .map(([k, [n, at]]) => {
          const on = k == 'tl' ? G.tl.n > 0 : !!G.ban[k];
          return `<div class="card ${on ? '' : 'no'}">${on ? (k == 'tl' ? IC.vaytl : IC.rua) : ''}<b>${on ? n : '???'}</b><small>${k == 'tl' && on ? (G.tl.n >= 3 ? 'Bạn thân của Vực Thẳm' : `Đã tặng ngọc ${G.tl.n}/3 lần`) : at}</small></div>`;
        })
        .join('') + (G.lac.on ? `<div class="card">${IC.lac}<b>Chim Lạc</b><small>Bấm G để gọi</small></div>` : `<div class="card no"><b>???</b><small>Ai đánh trống đồng ngoài đảo thì chim thần bay tới</small></div>`),
    ) +
    sec(
      'Cá',
      Object.entries(FISH)
        .map(([k, f]) => `<div class="card ${G.fishN[k] ? '' : 'no'}">${G.fishN[k] ? IC.ca : ''}<b>${G.fishN[k] ? f.n : '???'}</b><small>${G.fishN[k] ? `Câu ${G.fishN[k]} con, ${f.sell} xu` : f.w < 2 ? 'Rất hiếm' : 'Chưa câu được'}</small></div>`)
        .join(''),
    ) +
    sec(
      'Bạn thú',
      pets
        .filter((p) => (G.ani[p.id] || {}).f || p.farm || p.bud)
        .map((p) => `<div class="card">${IC[p.kind] || ''}<b>${p.n}</b><small>${p.rare || 'Bạn ' + KINDN[p.kind]}, ${p.tr}</small></div>`)
        .concat(G.cave.sao ? `<div class="card">${IC.deer || ''}<b>Sao la</b><small>Thú rất hiếm, sống trong Hang Pha Lê</small></div>` : [])
        .join('') || '<p>Vuốt ve một bạn thú để làm quen.</p>',
    );
  $('#book').hidden = false;
}
$('#bBook').onclick = book;
$('#bookL').onclick = (e) => {
  const b = e.target.closest('[data-drop]');
  if (!b) return;
  favor.drop(b.dataset.drop);
  book();
};

/* ---------- bản đồ: sương mù che chỗ chưa đi tới ---------- */
const FOGN = 66, // bản lưu cũ ghi 60 x 60 ô 12 m của thung lũng: đổi sang ở oldVis
  FC = (2 * HALF) / FOGN;
let vis = new Array(FOGN * FOGN).fill(0);
const fogC = document.createElement('canvas');
fogC.width = fogC.height = 2 * HALF;
const fgx = fogC.getContext('2d');
function hole(i) {
  const cx = ((i % FOGN) + 0.5) * FC,
    cz = (floor(i / FOGN) + 0.5) * FC,
    r = FC * 1.7,
    g = fgx.createRadialGradient(cx, cz, 0, cx, cz, r);
  g.addColorStop(0, '#000');
  g.addColorStop(0.55, '#000');
  g.addColorStop(1, '#0000');
  fgx.fillStyle = g;
  fgx.fillRect(cx - r, cz - r, 2 * r, 2 * r);
}
function fogReset() {
  fgx.globalCompositeOperation = 'source-over';
  fgx.fillStyle = '#1c2a40';
  fgx.fillRect(0, 0, 2 * HALF, 2 * HALF);
  fgx.globalCompositeOperation = 'destination-out';
  vis.forEach((v, i) => v && hole(i));
}
/** Bản lưu cũ: 60 x 60 ô 12 m của riêng thung lũng, đổi sang lưới 24 m của bản đồ rộng. */
function oldVis(s) {
  const v = new Array(FOGN * FOGN).fill(0),
    o = (HALF - IN) / FC;
  for (let j = 0; j < 60; j++) for (let i = 0; i < 60; i++) if (s[j * 60 + i] == '1') v[(o + (j >> 1)) * FOGN + o + (i >> 1)] = 1;
  return v;
}
function reveal(x, z) {
  const ci = floor((x + HALF) / FC),
    cj = floor((z + HALF) / FC);
  // ô sương rộng 2·HALF/FOGN (24 m): mở quanh người chơi chừng 60 m
  for (let a = -2; a <= 2; a++)
    for (let b = -2; b <= 2; b++) {
      const i = ci + a,
        j = cj + b;
      if (a * a + b * b > 5 || i < 0 || j < 0 || i >= FOGN || j >= FOGN) continue;
      const k = j * FOGN + i;
      if (!vis[k]) {
        vis[k] = 1;
        hole(k);
      }
    }
}
const mini = $('#mini'),
  mctx = mini.getContext('2d');
function arrow(g, x, y, s) {
  g.save();
  g.translate(x, y);
  g.rotate(atan2(-sin(me.ry), cos(me.ry)));
  g.beginPath();
  g.moveTo(0, s);
  g.lineTo(s * 0.7, -s * 0.7);
  g.lineTo(0, -s * 0.25);
  g.lineTo(-s * 0.7, -s * 0.7);
  g.closePath();
  g.fillStyle = '#f4662f';
  g.strokeStyle = '#fff';
  g.lineWidth = 2;
  g.fill();
  g.stroke();
  g.restore();
}
function pin(g, x, y, c, s = 5) {
  g.beginPath();
  g.arc(x, y, s, 0, 7);
  g.fillStyle = c;
  g.fill();
  g.lineWidth = 2;
  g.strokeStyle = '#fff';
  g.stroke();
}
/** Chỗ có tên riêng ngoài các vùng và làng: hiện trên nhãn khi tới gần (r) và trên bản đồ khi đã đi qua. */
const NAMED = [
  { n: 'Cầu tàu', x: SPOTS.cautau.x + 19, z: SPOTS.cautau.z, r: 24 },
  { n: 'Hải đăng', x: SPOTS.haidang.x, z: SPOTS.haidang.z, r: 14 },
  { n: 'Tháp cổ', x: SPOTS.thap.x, z: SPOTS.thap.z, r: 24 },
  ...ISLES.filter((I) => I.r > 12).map((I) => ({ n: I.n, x: I.x, z: I.z, r: I.r + 8 })),
  { n: 'Bộ xương khổng lồ', x: SPOTS.xuong.x, z: SPOTS.xuong.z, r: 18 },
  { n: 'Trại trên băng', x: SPOTS.trai.x, z: SPOTS.trai.z, r: 12 },
  { n: 'Tàu đắm', x: SPOTS.tau.x, z: SPOTS.tau.z, r: 20 },
  { n: 'Hố Xanh', x: SPOTS.thanh.x, z: SPOTS.thanh.z, r: 30 },
  { n: 'Cây Mẹ', x: -664, z: 72, r: 22 },
  ...CAMPS,
  ...ALTARS,
  { n: 'Vực Thẳm', x: TRENCH[2][0], z: TRENCH[2][1], r: 0, vuc: 1 },
];
const namedAt = (x, z) => NAMED.find((q) => hypot(x - q.x, z - q.z) < q.r) || (biomeAt(x, z) >= B.san && travel.trenchD(x, z) < 22 ? NAMED[NAMED.length - 1] : null);
const marks = () => [
  [HOUSE[0], HOUSE[1], '#e2502e'],
  [SHOP[0], SHOP[1], '#ffc94a'],
  ...Object.entries(land())
    .filter(([, t]) => t.t == 'tent' || t.t == 'fire')
    .map(([k, t]) => {
      const [i, j] = k.split(',');
      return [i * T, j * T, t.t == 'tent' ? '#fff3d9' : '#ff8a3c'];
    }),
  ...G.st.map((d) => [d.x, d.z, '#d08a4a']), // nhà tự ghép
  ...CAVEM.filter((M) => cavS(M.k).seen).map((M) => [M.x, M.z, '#48d0dc']), // hang, mỏ đã tìm ra
  ...CAMPS.filter((c) => G.vseen['@' + c.n] && camps.active(c.k) && G.quai != 2).map((c) => [c.x, c.z, '#c03028']), // trại bộ lạc còn quân
  ...(G.boat && !me.boat ? [[G.boat.x, G.boat.z, '#b5482e']] : []), // thuyền đang đậu
  ...(market.live() ? [[MARKET.x, MARKET.z, '#f07aa8']] : []), // chợ phiên đang họp
  ...favor.targets().map((id) => folk.find((f) => f.v.id == id)).map((f) => [f.x, f.z, '#4fae5a']), // người đang đợi mình
  ...coop.homes(), // nhà của bạn chơi cùng, màu áo của từng người
  ...coop.pins(), // bạn chơi cùng, màu áo của từng người
];
let miniSpan = 120; // bản đồ nhỏ thấy bao nhiêu mét (lăn chuột để đổi)
mini.addEventListener(
  'wheel',
  (e) => {
    e.preventDefault();
    miniSpan = clamp(miniSpan * (e.deltaY > 0 ? 1.2 : 1 / 1.2), 50, 320);
  },
  { passive: false },
);
function drawMini() {
  const S = mini.width,
    sp = miniSpan,
    sx = me.x + HALF - sp / 2,
    sz = me.z + HALF - sp / 2,
    k = S / sp;
  mctx.fillStyle = '#1c2a40';
  mctx.fillRect(0, 0, S, S);
  mctx.drawImage(mapCanvas, sx, sz, sp, sp, 0, 0, S, S);
  mctx.drawImage(fogC, sx, sz, sp, sp, 0, 0, S, S);
  for (const [x, z, c] of marks()) {
    const px = (x + HALF - sx) * k,
      pz = (z + HALF - sz) * k;
    if (px > 0 && pz > 0 && px < S && pz < S) pin(mctx, px, pz, c, S * 0.035);
  }
  arrow(mctx, S / 2, S / 2, S * 0.06);
}
const big = $('#mapC'),
  bctx = big.getContext('2d');
/** Bản đồ lớn: mz độ phóng (1 là cả thung lũng), mcx/mcz tâm khung nhìn (mét). */
let mz = 1,
  mcx = 0,
  mcz = 0;
const MZMAX = 10;
/** Giữ khung nhìn nằm trong bản đồ. */
function mapClamp() {
  mz = clamp(mz, 1, MZMAX);
  const h = HALF - HALF / mz;
  mcx = clamp(mcx, -h, h);
  mcz = clamp(mcz, -h, h);
}
/** Phóng to (f > 1) hoặc thu nhỏ quanh điểm (u, v) trên canvas, tính theo 0..1. */
function mapZoom(f, u = 0.5, v = 0.5) {
  const span = (2 * HALF) / mz,
    wx = mcx + (u - 0.5) * span,
    wz = mcz + (v - 0.5) * span;
  mz *= f;
  mapClamp();
  const ns = (2 * HALF) / mz;
  mcx = wx - (u - 0.5) * ns;
  mcz = wz - (v - 0.5) * ns;
  mapClamp();
  drawBig();
}
function drawBig() {
  const S = big.width,
    span = (2 * HALF) / mz,
    x0 = mcx - span / 2,
    z0 = mcz - span / 2,
    k = S / span,
    X = (x) => (x - x0) * k,
    Z = (z) => (z - z0) * k;
  bctx.fillStyle = '#1c2a40';
  bctx.fillRect(0, 0, S, S);
  bctx.imageSmoothingEnabled = mz < 4;
  bctx.drawImage(mapCanvas, x0 + HALF, z0 + HALF, span, span, 0, 0, S, S);
  bctx.imageSmoothingEnabled = true;
  bctx.drawImage(fogC, x0 + HALF, z0 + HALF, span, span, 0, 0, S, S);
  bctx.textAlign = 'center';
  // phóng gần: mái nhà, đình, chuồng, ruộng của các làng đã ghé
  if (mz >= 2.5)
    for (const V of VILLAGES) {
      if (!G.vseen[V.k] || V.box[1] < x0 || V.box[0] > x0 + span || V.box[3] < z0 || V.box[2] > z0 + span) continue;
      for (const o of V.items) {
        const sz = { h: [o.hw, o.hd, '#c4452c'], dinh: [5.2, 3.6, '#8f2f1f'], paddy: [o.w / 2, o.d / 2, '#7fb3c0'], field: [o.w / 2, o.d / 2, '#8a5a34'], flow: [o.w / 2, o.d / 2, '#f07aa8'], pen: o.shape == 'round' ? null : [o.w / 2, o.d / 2, '#d8b36a'] }[o.t];
        if (o.t == 'pen' && o.shape == 'round') {
          bctx.beginPath();
          bctx.arc(X(o.x), Z(o.z), o.r * k, 0, 7);
          bctx.fillStyle = '#d8b36a';
          bctx.fill();
          bctx.lineWidth = max(1.5, 0.35 * k);
          bctx.strokeStyle = '#7c4a28';
          bctx.stroke();
          continue;
        }
        if (!sz) continue;
        bctx.save();
        bctx.translate(X(o.x), Z(o.z));
        bctx.rotate(-(o.a || 0));
        bctx.fillStyle = sz[2];
        bctx.fillRect(-sz[0] * k, -sz[1] * k, 2 * sz[0] * k, 2 * sz[1] * k);
        bctx.restore();
      }
    }
  bctx.font = `800 ${S * 0.03}px 'Baloo 2',sans-serif`;
  for (const [b, x, z] of LABELS)
    if (G.seen[b] && mz < 5) {
      bctx.lineWidth = S * 0.008;
      bctx.strokeStyle = '#22334dcc';
      bctx.strokeText(BIOMES[b].n, X(x), Z(z));
      bctx.fillStyle = '#fff3d9';
      bctx.fillText(BIOMES[b].n, X(x), Z(z));
    }
  // làng: chấm mái nhà, tên hiện khi đã ghé
  bctx.font = `800 ${S * 0.024}px 'Baloo 2',sans-serif`;
  for (const V of VILLAGES) {
    const px = X(V.x),
      pz = Z(V.z),
      s = S * 0.012;
    if (mz < 2.5 || !G.vseen[V.k]) {
      bctx.fillStyle = '#c4452c';
      bctx.beginPath();
      bctx.moveTo(px - s, pz);
      bctx.lineTo(px, pz - s);
      bctx.lineTo(px + s, pz);
      bctx.fill();
      bctx.fillStyle = '#fff3d9';
      bctx.fillRect(px - s * 0.7, pz, s * 1.4, s * 0.8);
    }
    if (!G.vseen[V.k]) continue;
    const ty = mz < 2.5 ? pz + S * 0.035 : Z(V.box[2] + 10);
    bctx.lineWidth = S * 0.007;
    bctx.strokeStyle = '#22334dcc';
    bctx.strokeText(V.n, px, ty);
    bctx.fillStyle = '#ffe9a8';
    bctx.fillText(V.n, px, ty);
  }
  for (const [on, t, p, c] of [
    [market.live(), 'Chợ phiên', MARKET, '#ffd0e4'],
    ...CAVEM.map((M) => [cavS(M.k).seen, M.n, M, '#bdf6fa']),
    [G.boat && !me.boat, 'Thuyền', G.boat, '#ffd2c2'],
    ...NAMED.map((q) => [mz >= 1.4 && G.vseen['@' + q.n], q.n, q, '#fff3d9']),
  ])
    if (on) {
      bctx.lineWidth = S * 0.007;
      bctx.strokeStyle = '#22334dcc';
      bctx.strokeText(t, X(p.x), Z(p.z) - S * 0.018);
      bctx.fillStyle = c;
      bctx.fillText(t, X(p.x), Z(p.z) - S * 0.018);
    }
  // phóng gần: dân làng đang ở đâu (người đã vào nhà ngủ thì không hiện)
  if (mz >= 2.5)
    for (const f of folk)
      if (f.V && G.vseen[f.V.k] && !(f.slot == 'ngu' && f.arr)) pin(bctx, X(f.x), Z(f.z), '#4fa3b8', max(3, S * 0.007));
  for (const [x, z, c] of marks()) pin(bctx, X(x), Z(z), c, S * 0.011);
  arrow(bctx, X(me.x), Z(me.z), S * 0.02);
  $('#mzOut').disabled = mz <= 1;
  $('#mzIn').disabled = mz >= MZMAX;
}
const openMap = () => {
  $('#map').hidden = false;
  drawBig();
};
// lăn chuột: phóng quanh con trỏ; kéo: dời bản đồ; hai ngón: chụm để phóng
{
  const ptr = new Map();
  let pinch = 0;
  const uv = (e) => {
    const r = big.getBoundingClientRect();
    return [(e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height];
  };
  big.addEventListener(
    'wheel',
    (e) => {
      e.preventDefault();
      mapZoom(e.deltaY > 0 ? 1 / 1.25 : 1.25, ...uv(e));
    },
    { passive: false },
  );
  big.addEventListener('pointerdown', (e) => {
    big.setPointerCapture(e.pointerId);
    ptr.set(e.pointerId, [e.clientX, e.clientY]);
    pinch = 0;
  });
  big.addEventListener('pointermove', (e) => {
    const p = ptr.get(e.pointerId);
    if (!p) return;
    const r = big.getBoundingClientRect();
    if (ptr.size == 1) {
      const span = (2 * HALF) / mz;
      mcx -= ((e.clientX - p[0]) / r.width) * span;
      mcz -= ((e.clientY - p[1]) / r.height) * span;
      mapClamp();
      drawBig();
    }
    ptr.set(e.pointerId, [e.clientX, e.clientY]);
    if (ptr.size == 2) {
      const [a, b] = [...ptr.values()],
        d = hypot(a[0] - b[0], a[1] - b[1]);
      if (pinch) mapZoom(d / pinch, ((a[0] + b[0]) / 2 - r.left) / r.width, ((a[1] + b[1]) / 2 - r.top) / r.height);
      pinch = d;
    }
  });
  const up = (e) => {
    ptr.delete(e.pointerId);
    pinch = 0;
  };
  big.addEventListener('pointerup', up);
  big.addEventListener('pointercancel', up);
  $('#mzIn').onclick = () => mapZoom(1.6);
  $('#mzOut').onclick = () => mapZoom(1 / 1.6);
  $('#mzMe').onclick = () => {
    mz = max(mz, 3);
    mcx = me.x;
    mcz = me.z;
    mapClamp();
    drawBig();
  };
}
mini.onclick = openMap;

/* ---------- hành động ---------- */
const near = (x, z, r) => hypot(me.x - x, me.z - z) < r;
let target = null;
const tileNear = (type, r) => {
  let best = null,
    bd = r;
  for (const k in land())
    if (land()[k].t == type) {
      const [i, j] = k.split(',').map(Number),
        d = hypot(i * T - me.x, j * T - me.z);
      if (d < bd) {
        bd = d;
        best = { k, x: i * T, z: j * T, t: land()[k] };
      }
    }
  return best;
};
const nearFire = (r) => {
  if (near(...FIRE, r)) return { x: FIRE[0], z: FIRE[1], home: 1 };
  const f = fires.find((f) => near(f.x, f.z, r));
  return f && { x: f.x, z: f.z };
};
/** Mực nước ở (x, z): hồ trên cao có mực riêng, còn lại là WL. */
const wlAt = (x, z) => poolAt(x, z)?.ws ?? WL;
/** Độ sâu nước dưới chân ở (x, z); đứng trên cầu tàu, sàn đá thì không có nước. */
const depAt = (x, z) => (deckAt(x, z) != null ? -1 : wlAt(x, z) - H(x, z));
const inPond = (x, z) => hypot(x - POND[0], z - POND[1]) < PR - 0.4;
/** Chỗ thả phao: mặt nước trước mặt, cách 1.8 đến 3.2 m. */
function castSpot() {
  for (const d of [3.2, 2.6, 2]) {
    const x = me.x + sin(me.ry) * d,
      z = me.z + cos(me.ry) * d;
    if (inPond(x, z)) return { x, z, y: -0.27, area: -1 };
    if (WL - H(x, z) > 0.4) return { x, z, y: WL, area: biomeAt(x, z) };
    const lw = pondAt(x, z); // ao làng có mặt nước riêng
    if (lw != null && lw - H(x, z) > 0.4) return { x, z, y: lw, area: biomeAt(x, z) };
  }
  return null;
}
function ctx() {
  return ctxNuoc(inside || !travel ? ctx0() : travel.shore(ctx0()));
}
const WELLS = VILLAGES.flatMap((V) => (V.items || []).filter((q) => q.t == 'well'));
/** Nước trong tầm với: 1 nước ngọt uống được, -1 nước biển, 0 không có. */
function waterNear() {
  const fx = me.x + sin(me.ry) * 0.9,
    fz = me.z + cos(me.ry) * 0.9;
  if (inside) {
    if (!inside.cave || !cav.LAKE || cav.LAKE.lava) return 0;
    const [px, pz] = toL(me.x, me.z);
    return hypot(cav.LAKE.x - px, cav.LAKE.z - pz) < cav.LAKE.r + 1 ? 1 : 0;
  }
  if (away()) return travel.boat() && me.boat && isSea(me.x, me.z) ? -1 : 0;
  if (WELLS.some((q) => hypot(me.x - q.x, me.z - q.z) < 2.4)) return 1;
  const b = target && buildAt(target);
  if (b && b.b == 'gieng') return 1;
  if (me.on) return 0;
  if (hypot(me.x - POND[0], me.z - POND[1]) < PR + 1.9 || (pondAt(fx, fz) ?? -99) - H(fx, fz) > 0.12) return 1;
  return me.swim || WL - H(fx, fz) > 0.12 ? (isSea(fx, fz) ? -1 : 1) : 0;
}
/** Đứng cạnh nước ngọt mà đang khát thì thêm việc Uống nước: E khi rảnh, F khi E đã có việc khác. */
function ctxNuoc(c) {
  if (!needs || !needs.on() || build || ghep || furnish || held || me.fish || me.ride || (c && c.alt)) return c;
  const L = needs.lack('uong');
  if (L < (c && c.f != fillWater ? 40 : 6) || waterNear() != 1) return c;
  const u = { n: 'Uống nước', f: needs.drink };
  return !c || (c.f == fillWater && G.water >= wmax()) ? u : { ...c, alt: u };
}
function ctx0() {
  if (inside) return inside.cave ? ctxCave() : ctxIn();
  if (away()) return travel.ctx(sel >= 0 ? ITEMS[sel].k : null);
  if (me.up) return null; // trên hiên, bậc thang nhà sàn: không cuốc, không xây
  if (ghep) return ctxGhep();
  if (furnish) {
    const p = itemSpot(feet(), furnish.k, furnish.r);
    return { n: !p ? (me.F && me.F.own ? 'Đây là nhà của bạn bè, không đặt được' : 'Đứng lên sàn nhà để đặt') : p.ok ? 'Đặt ' + FURN[furnish.k].n.toLowerCase() : 'Chỗ này không đặt được', f: placeItem, alt: { n: 'Xoay', f: rotF } };
  }
  if (build) {
    const p = placeSpot();
    if (build.cay) return { n: p.ok ? 'Trồng ' + sapN(build.k) : p.why, f: place, build: 1, ok: p.ok };
    return { n: p.ok ? 'Xây ' + BUILD[build.k].n.toLowerCase() : !p.afford ? 'Thiếu nguyên liệu' : p.stump ? (p.stump.sown ? 'Vướng cây con, nhổ lên đã' : 'Vướng gốc cây, đào lên đã') : 'Chỗ này không xây được', f: place, alt: { n: 'Xoay', f: rotB }, build: 1 };
  }
  if (me.ride) return { n: 'Xuống trâu', f: dismount, alt: { n: 'Xuống trâu', f: dismount } };
  if (me.sit)
    return {
      n: 'Đứng dậy',
      f: standUp,
      alt: me.sit.chair ? null : { n: 'Nấu ăn', f: () => cook('fire') },
    };
  if (me.fish)
    return me.fish.ph == 'bite' ? { n: 'Giật cần!', f: reel } : { n: 'Thu cần', f: stopFish };
  if (held) return { n: 'Đặt ' + held.n + ' xuống', f: drop, alt: { n: 'Đặt xuống', f: drop } };
  const near1 = travel && travel.first();
  if (near1) return near1;
  if (me.swim) return null;

  // dân làng
  const vf = folk.filter((f) => f.m.root.visible && near(f.x, f.z, 1.6)).sort((a, b) => hypot(a.x - me.x, a.z - me.z) - hypot(b.x - me.x, b.z - me.z))[0];
  // chợ phiên: đang quay mặt về sạp nào thì xem sạp đó, dù có khách đứng sát bên
  const bs = market.isOpen() && folk.find((f) => f.slot == 'cho' && f.arr && market.stallOf(f.v.id) && near(f.x, f.z, 2.5) && cos(me.ry - atan2(f.x - me.x, f.z - me.z)) > 0.6);
  if (bs) {
    const wait = favor.mark(bs.v.id);
    return { n: 'Xem sạp của ' + bs.v.n, f: () => ((bs.face = 4), market.open(bs.v.id)), alt: { n: wait ? (wait == 2 ? 'Giao đồ' : 'Hỏi thăm (đang cần giúp)') : 'Trò chuyện', f: () => talk(bs) } };
  }
  if (vf && favor.mark(vf.v.id)) return { n: (favor.mark(vf.v.id) == 2 ? (favor.parcel(vf.v.id) ? 'Đưa đồ cho ' : 'Báo xong việc với ') : 'Hỏi thăm ') + vf.v.n + (favor.mark(vf.v.id) == 2 ? '' : ' (đang cần giúp)'), f: () => talk(vf), alt: { n: 'Tặng quà', f: () => gift(vf) } };
  if (vf) return { n: 'Trò chuyện với ' + vf.v.n + (vf.V && vf.arr ? ` (${doing(vf)})` : ''), f: () => talk(vf), alt: { n: 'Tặng quà', f: () => gift(vf) } };
  const tent = tileNear('tent', 1.9);
  if (tent) return { n: 'Ngủ trong lều', f: () => sleep(tent) };
  if (near(SHOP[0], SHOP[1] + 1.5, 1.9)) return { n: 'Mua bán', f: shop };
  const a = pets
    .filter((p) => !p.root.visible || near(p.x, p.z, p.r + 1.15))
    .filter((p) => p.root.visible && p.flee <= 0)
    .sort((a, b) => hypot(a.x - me.x, a.z - me.z) - hypot(b.x - me.x, b.z - me.z))[0];
  if (a && a.kind == 'stray') return { n: 'Nhận nuôi cún con', f: adopt };
  if (a) {
    let alt = null;
    if (a.kind == 'buf') alt = { n: 'Cưỡi trâu', f: ride };
    else if (a.kind == 'hen' || a.kind == 'rab') alt = { n: 'Bế ' + a.n, f: () => carry(a) };
    else if (a.farm && ready(a.farm)) alt = { n: { ga: 'Nhặt trứng', bo: 'Vắt sữa', cuu: 'Xén lông' }[a.kind], f: () => collect(a) };
    else if (a.bud) alt = a.bud.mode == 'theo' ? { n: 'Ở nhà trông vườn', f: () => setMode(a, 'trong') } : { n: 'Đi theo mình', f: () => setMode(a, 'theo') };
    return { n: 'Vuốt ve ' + a.n, f: () => pet(a), alt, ren: a.vil || a.pal ? null : a };
  }
  if (me.on) {
    const c = ctxItem();
    if (c) return c;
    if (me.base - H(me.x, me.z) > 1.4) return sel >= 0 && ITEMS[sel].k == 'rod' && castSpot() ? { n: 'Thả câu', f: () => castLine(castSpot()) } : null; // trên lầu: không với tới đất
  }
  const fire = nearFire(2.9);
  if (fire) return { n: 'Ngồi sưởi', f: () => sit(fire), alt: { n: 'Nấu ăn', f: () => cook('fire') } };
  const fx = me.x + sin(me.ry) * 0.9,
    fz = me.z + cos(me.ry) * 0.9,
    fo = nearForage(fx, fz, 1.1) || nearForage(me.x, me.z, 1.1);
  const it = sel >= 0 ? ITEMS[sel].k : null; // null: tay không (vẫn nói chuyện, vuốt ve, nhặt, hái được)
  if (fo && fo.mat) {
    const m = MATS[fo.k];
    if (m.tool && it != m.tool) return { n: `Cầm ${m.tool == 'hoe' ? 'cuốc' : 'cuốc chim'} (${phimOf(m.tool)}) để lấy ${m.n.toLowerCase()}`, f: SFX.no };
    return { n: (fo.k == 'set' ? 'Đào ' : fo.k == 'quang' ? 'Đập ' : fo.k == 'soi' ? 'Cắt ' : 'Lấy ') + m.n.toLowerCase(), f: () => gather(fo) };
  }
  if (fo) return { n: 'Nhặt ' + FORAGE[fo.k].n.toLowerCase(), f: () => gather(fo) };
  const wc = secret && (secret.ctx(fx, fz) || (!yard && camps.ctx(fx, fz)));
  if (wc) return wc;
  // công trình trước mặt
  const bt = target && buildAt(target);
  if (bt && it != 'axe') {
    if (bt.b == 'lo') return { n: 'Nướng bánh', f: () => cook('oven') };
    if (bt.b == 'gieng') return { n: G.water < wmax() ? 'Múc nước giếng' : 'Giếng nước', f: fillWater };
    if (bt.b == 'ban') return { n: 'Chế tạo', f: craft };
    if (bt.b == 'loluyen') return { n: 'Luyện quặng', f: () => cook('smelt') };
    if (bt.b == 'tent') return { n: 'Ngủ trong lều', f: () => sleep(tileNear('tent', 2.5)) };
    if (yard && (bt.b == 'chuong' || bt.b == 'trai')) return { n: BUILD[bt.b].n + ' của ' + yard.n, f: SFX.no };
    if (bt.b == 'chuong' || bt.b == 'trai') {
      const n = G.farm.filter((f) => f.b == bt.k).length;
      return { n: `${BUILD[bt.b].n}: ${n}/${BUILD[bt.b].cap} con${n < BUILD[bt.b].cap ? ', mua thêm ở sạp' : ''}`, f: SFX.no };
    }
    if (bt.b == 'fire') {
      const f = fires.find((q) => q.k == bt.k);
      if (f) return { n: 'Ngồi sưởi', f: () => sit(f), alt: { n: 'Nấu ăn', f: () => cook('fire') } };
    }
  }
  if (it == 'rod') {
    const s = castSpot();
    return s ? { n: 'Thả câu', f: () => castLine(s) } : { n: 'Đứng sát mép nước để câu', f: SFX.no };
  }
  if (G.water < wmax() && it && it != 'axe' && it != 'pick' && (hypot(me.x - POND[0], me.z - POND[1]) < PR + 1.9 || WL - H(fx, fz) > 0.12 || (pondAt(fx, fz) ?? -99) - H(fx, fz) > 0.12)) return { n: 'Múc nước', f: fillWater };
  const k = target,
    t = land()[k];
  if (!k || hushed.has(k)) return null;
  const [x, z] = k.split(',').map((v) => v * T),
    y = H(x, z);
  const ps = it && it != 'can' && (nearSolid(fx, fz, 0.8, SOLIDS) || nearStump(fx, fz, 0.8));
  if (ps && ps.id >= BID && (it == 'axe' || it == 'hoe')) return { n: 'Cây của ' + palName(ps.id) + ' trồng', f: SFX.no };
  if (yard && t) return ctxYard(k, t, it, x, y, z);
  if (t && t.c && t.g >= 1)
    return {
      n: 'Hái ' + CROPS[t.c].n.toLowerCase(),
      tile: 1,
      f: () =>
        swing(() => {
          const c = t.c;
          delete t.c;
          delete t.g;
          t.w = 0;
          draw(k);
          G.prod[c] = (G.prod[c] || 0) + 1;
          SFX.pop();
          burst(x, y + 0.7, z, ['#ffd257', '#f4662f', '#8fc653'], 10);
          float(x, y + 1.2, z, '+1 ' + CROPS[c].n);
          if (!G.known[c]) {
            G.known[c] = 1;
            toast('Nông sản mới!', CROPS[c].n, IC[c]);
            SFX.big();
          }
          bump('harvest');
        }),
    };
  if (it == 'can' && t && t.t == 'soil')
    return G.water > 0
      ? {
          n: 'Tưới nước',
          tile: 1,
          f: () =>
            swing(() => {
              for (const q of wideTiles(k, 'can')) {
                const o = land()[q];
                if (!o || o.t != 'soil' || G.water < 1 || (q != k && o.w > 30)) continue;
                const [a, b] = q.split(',').map((v) => v * T);
                G.water--;
                o.w = 45;
                draw(q);
                burst(a, H(a, b) + 0.8, b, ['#9edcf5', '#6cc4ea'], 14, 1.4, 1.2);
                bump('water');
              }
              SFX.water();
            }),
        }
      : { n: 'Hết nước, ra ao hay hồ múc', tile: 1, f: SFX.no };
  if (it == 'hoe') {
    const s = !t && nearStump(fx, fz, 0.8);
    if (s && s.sown) return { n: `Nhổ ${sapN(s.sp)} lên`, f: () => swing(() => pullTree(s)) };
    if (s) {
      const c = digs.get(s.id);
      return {
        n: (s.kind == 'bamboo' ? 'Đào gốc tre' : 'Đào gốc cây') + (c ? ` (${c.n}/${c.need})` : ''),
        chop: 'goc:' + s.id,
        f: () => {
          me.ry = atan2(s.x - me.x, s.z - me.z);
          swing(() => digStump(s));
          me.act.chop = 'goc:' + s.id; // giữ E thì đào tiếp gốc này
        },
      };
    }
    if (!t && yard) return null;
    if (!t && free(k))
      return {
        n: 'Cuốc đất',
        tile: 1,
        f: () =>
          swing(() => {
            for (const q of wideTiles(k, 'hoe')) {
              if (G.tiles[q] || !free(q)) continue;
              const [a, b] = q.split(',').map((v) => v * T);
              G.tiles[q] = { t: 'soil', w: G.wx && G.sea != 3 ? 20 : 0 };
              draw(q);
              burst(a, H(a, b) + 0.2, b, ['#7a4526', '#a5683a'], 12);
              bump('till');
            }
            SFX.dig();
          }),
      };
    if (t && t.t == 'soil') {
      // lấp luống: trả ô về đất trống
      const fill = {
        n: t.c ? 'Lấp cả luống' : 'Lấp đất',
        tile: 1,
        f: () =>
          swing(() => {
            if (t.c && t.g < 0.3) G.seed[t.c]++;
            delete G.tiles[k];
            redraw(k);
            SFX.dig();
            burst(x, y + 0.2, z, ['#7a4526', '#a5683a', '#8fc653'], 10);
            ui();
          }),
      };
      if (!t.c) return fill;
      // cây đang lớn: nhổ đi, còn non thì lấy lại hạt
      return {
        n: t.g < 0.3 ? 'Nhổ cây non (lấy lại hạt)' : 'Nhổ ' + CROPS[t.c].n.toLowerCase(),
        tile: 1,
        f: () =>
          swing(() => {
            if (t.g < 0.3) G.seed[t.c]++;
            delete t.c;
            delete t.g;
            delete t.f;
            draw(k);
            SFX.dig();
            burst(x, y + 0.3, z, ['#8fc653', '#7a4526'], 10);
            ui();
          }),
        alt: fill,
      };
    }
    return null;
  }
  if (it == 'axe') {
    if (t && t.t == 'rock') return { n: 'Đá phải dùng cuốc chim', tile: 1, f: SFX.no };
    const bb = buildAt(k);
    if (bb && G.farm.some((f) => f.b == bb.k)) return { n: 'Chuồng còn thú, chưa dỡ được', tile: 1, f: SFX.no };
    if (bb) return { n: 'Dỡ ' + BUILD[bb.b].n.toLowerCase(), tile: 1, f: () => swing(() => unbuild(bb.k)) };
    if (t && (t.t == 'log' || t.t == 'weed'))
      return {
        n: t.t == 'log' ? 'Dọn khúc gỗ' : 'Dọn bụi cỏ',
        tile: 1,
        f: () =>
          swing(() => {
            delete G.tiles[k];
            redraw(k);
            if (t.t == 'log') G.res.go += 2;
            else {
              G.seed.lua++;
              G.res.soi += 2;
            }
            SFX.chop();
            burst(x, y + 0.4, z, t.t == 'weed' ? ['#99c650'] : ['#c98b50', '#8a5530'], 12);
            float(x, y + 1, z, t.t == 'log' ? '+2 gỗ' : '+1 hạt lúa, +2 cỏ sợi');
            ui();
          }),
      };
    const s = nearSolid(fx, fz, 0.8, ['tree', 'bamboo']);
    if (s) {
      const c = chops.get(s.id);
      return {
        n: (s.kind == 'bamboo' ? 'Chặt khóm tre' : 'Chặt cây') + (c ? ` (${c.n}/${c.need})` : ''),
        chop: s.id,
        f: () => {
          me.ry = atan2(s.x - me.x, s.z - me.z);
          swing(() => chopTree(s));
          me.act.chop = s.id; // giữ E thì chặt tiếp cây này
        },
      };
    }
    const st = !t && nearStump(fx, fz, 0.8);
    if (st) return { n: st.sown ? 'Cây còn non, chờ lớn hãy chặt' : 'Đào gốc phải dùng cuốc', f: SFX.no };
    return null;
  }
  if (it == 'pick') {
    // đá nhỏ trong vườn và tảng đá ngoài hoang: đập nhiều nhát, nứt dần rồi vỡ
    const hitRock = (id, n, tile, f, px, pz) => {
      const c = smash.get(id);
      return {
        n: n + (c ? ` (${c.n}/${c.need})` : ''),
        tile,
        chop: id,
        f: () => {
          me.ry = atan2(px - me.x, pz - me.z);
          swing(f);
          me.act.chop = id; // giữ E thì đập tiếp hòn này
        },
      };
    };
    if (t && t.t == 'rock') return hitRock('tile:' + k, 'Đập đá', 1, () => smashTile(k), x, z);
    const s = nearSolid(fx, fz, 0.8, ['rock']);
    if (s) {
      const o = ORES[oreOf(s.sp)];
      if (o && G.tool.pick < o.lv) return tooSoft(o.n.toLowerCase(), o.lv);
      return hitRock(s.id, o ? 'Đập ' + o.n.toLowerCase() : 'Đập tảng đá', 0, () => smashRock(s), s.x, s.z);
    }
    return null;
  }
  if (CROPS[it]) {
    if (t && t.t == 'soil' && !t.c)
      return G.seed[it]
        ? {
            n: 'Gieo ' + CROPS[it].n.toLowerCase() + (G.seed.phan > 0 ? ' (bón phân)' : ''),
            tile: 1,
            f: () =>
              swing(() => {
                G.seed[it]--;
                t.c = it;
                t.g = 0;
                if (G.seed.phan > 0) {
                  G.seed.phan--;
                  t.f = 1;
                }
                draw(k);
                SFX.dig();
                bump('sow');
              }),
          }
        : { n: 'Hết hạt, ra sạp mua', tile: 1, f: SFX.no };
    return null;
  }
  return null;
}
/** Các ô một lần cuốc hoặc tưới phủ tới, tính từ ô k ra phía trước mặt, nhiều ít theo bậc dụng cụ. */
function wideTiles(k, tool) {
  const n = TIERS[G.tool[tool]].area,
    [i, j] = k.split(',').map(Number),
    fx = Math.round(sin(me.ry)),
    fz = fx ? 0 : cos(me.ry) < 0 ? -1 : 1, // hướng chính trước mặt
    at = (a, s) => i + fx * a + fz * s + ',' + (j + fz * a + fx * s);
  // [xa thêm, lệch ngang]: 1 ô; 2 ô dọc; 3 ô ngang; rồi 2 và 3 hàng
  return [[0, 0], [1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [2, 0], [2, 1], [2, -1]].filter((_, q) => (n == 3 ? q != 1 && q < 4 : q < n)).map(([a, s]) => at(a, s));
}
/** Trong vườn của bạn: xem, tưới giúp, không cuốc, không hái. */
function ctxYard(k, t, it, x, y, z) {
  if (t.t != 'soil') return null;
  if (!t.c) return { n: 'Luống đất của ' + yard.n, tile: 1, f: SFX.no };
  const c = CROPS[t.c].n.toLowerCase();
  if (t.g >= 1) return { n: `${CROPS[t.c].n} của ${yard.n} chín rồi`, tile: 1, f: SFX.no };
  if (t.w > 0) return { n: `${CROPS[t.c].n} của ${yard.n}, đã tưới`, tile: 1, f: SFX.no };
  if (it != 'can') return { n: `${CROPS[t.c].n} của ${yard.n}, đất khô: cầm bình tưới (${phimOf('can')}) để tưới giúp`, tile: 1, f: SFX.no };
  if (!(G.water > 0)) return { n: 'Hết nước, ra ao hay hồ múc', tile: 1, f: SFX.no };
  return {
    n: 'Tưới giúp ' + c,
    tile: 1,
    f: () =>
      swing(() => {
        G.water--;
        t.w = 45;
        draw(k);
        SFX.water();
        burst(x, y + 0.8, z, ['#9edcf5', '#6cc4ea'], 14, 1.4, 1.2);
        if (yard) coop.net.water(yard.k, k);
        bump('water');
      }),
  };
}
const rotB = () => {
  if (ghep) return rotG();
  if (!build || build.cay) return;
  build.r = (build.r + 1) % 4;
  lastCtx = '';
};
function fillWater() {
  if (G.water >= wmax()) return SFX.no();
  swing(() => {
    G.water = wmax();
    needs.refill();
    SFX.water();
    say('Đầy bình');
    ui();
  });
}
/* thú nuôi: sẵn sàng cho sản phẩm chưa, thu sản phẩm */
const ready = (f) => G.day - f.got >= ANIMALS[f.k].every;
function collect(a) {
  const f = a.farm,
    A = ANIMALS[f.k],
    n = f.pet == G.day || f.pet == G.day - 1 ? 2 : 1; // được vuốt ve thì vui, cho gấp đôi
  me.act = { t: 0, pet: 1, f() {} };
  f.got = G.day;
  G.prod[A.prod] = (G.prod[A.prod] || 0) + n;
  SFX.pop();
  burst(a.x, a.y + 0.6, a.z, f.k == 'cuu' ? ['#fbf6ec', '#ffffff'] : f.k == 'bo' ? ['#ffffff', '#5fb0d6'] : ['#ffe3c2', '#ffffff'], 12);
  say(`+${n} ${goods(A.prod).n.toLowerCase()}`);
  ui();
}
/* thú cưng */
function adopt() {
  if (G.adopt) return;
  G.adopt = 1;
  const b = { id: G.nid++, k: 'cho', n: 'Lu', c: 0, mode: 'theo' };
  G.buddy.push(b);
  const a = spawnBuddy(b);
  a.x = stray.x;
  a.z = stray.z;
  stray.root.visible = false;
  SFX.big();
  toast('Bạn có thú cưng!', 'Cún con về nhà', IC.cho);
  bump('adopt');
  rename(a);
}
function setMode(a, m) {
  a.bud.mode = m;
  a.happy = 1;
  SFX.pet();
  float(a.x, a.y + 0.9, a.z, m == 'theo' ? 'Đi nào!' : 'Gâu! Để em trông vườn');
  lastCtx = '';
}
/** Giờ trong game tính bằng ngày, hai số lẻ. */
const clock = () => Math.round((G.day + G.h / 24) * 100) / 100;
/** Chặt cây hoặc đập đá ngoài hoang dã: đá vài ngày sau có lại, cây mọc lại dần từ gốc. quiet: cây đổ đã có hiệu ứng riêng. */
function take(s, n, res, quiet) {
  const ore = ORES[res]; // đá, quặng: mọc lại sau vài ngày
  G.cut[s.id] = res == 'da' || ore ? G.day : clock();
  cut.add(s.id);
  young.delete(s.id);
  unsow(s.id);
  floraDirty();
  G.res[res] += n;
  if (!quiet) SFX.chop();
  const y = H(s.x, s.z),
    wood = res != 'da' && !ore;
  let extra = '';
  // đá ở núi tuyết và đồi cát đôi khi lẫn quặng sắt
  const b = biomeAt(s.x, s.z);
  if (!wood && !ore && (b == B.snow || b == B.desert) && Math.random() < 0.35) {
    G.res.quang++;
    extra = ', +1 quặng';
  }
  // trong tán đôi khi có hạt đã nảy mầm
  if (wood && SAPS[s.sp] && Math.random() < 0.25) extra = getSap(s.sp);
  if (!quiet) burst(s.x, y + (wood ? 1.6 : 0.6), s.z, res == 'tre' ? ['#8fb04a', '#6bae49'] : wood ? ['#c98b50', '#6bae49', '#8a5530'] : ['#a9a49b', '#8f8b86'], 16, 3);
  float(s.x, y + 1.6, s.z, `+${n} ${MATS[res].n.toLowerCase()}${extra}`);
  bump(wood ? 'chop' : 'mine');
  if (ore) {
    G.res.da++;
    bump('ore');
  }
  ui();
}

/** Được thêm một cây con loài k; trả về phần chữ nối vào dòng báo. */
function getSap(k) {
  const first = !G.tr.length && !sapL().length;
  G.sap[k] = (G.sap[k] || 0) + 1;
  if (first) toast(touch ? 'Cây con! Mở Xây dựng để trồng' : 'Cây con! Bấm B để trồng', SAPS[k].n, SAPS[k].ic);
  return `, +1 ${sapN(k)}`;
}

/* ---------- chặt cây: nhiều nhát, vết rìu lớn dần, cây đổ rồi chìm dần vào đất, còn lại gốc ---------- */
// số nhát theo loài: gỗ thân to chắc thì lâu, tre và cọ thân xốp thì nhanh
const NEED = { broad: 5, maple: 5, willow: 5, birch: 4, pine: 4, spine: 4, palm: 3, bamboo: 3, sao: 8 },
  // ngọn cây theo toạ độ gốc: [độ cao tâm tán, bán kính tán], để biết đổ nghiêng tới đâu thì tán chạm đất
  CROWN = { broad: [3.9, 1.5], maple: [3.9, 1.5], birch: [4.6, 0.95], willow: [3, 1.6], pine: [3.6, 1.9], spine: [3.6, 1.9], palm: [5.6, 1.4], bamboo: [7, 0.9], sao: [12.6, 2.9] };
const chops = new Map(), // id → cây đang chặt dở
  falls = [], // cây đang đổ, đang nằm, đang chìm
  AX = V();
/** Số nhát cần để hạ một cây loài sp, cỡ sc (0,8 tới 1,55). */
const chopNeed = (sp, sc) => (NEED[sp] || 4) + (sc > 1.3 ? 1 : 0);
const leafC = (sp) =>
  sp == 'bamboo'
    ? ['#7fae3f', '#5f9e3d']
    : sp == 'maple'
      ? ['#e2541c', '#f08a24']
      : sp == 'pine' || sp == 'spine'
        ? ['#3d5c36', '#4a6b3d']
        : G.sea == 3
          ? ['#eef3f8', '#dfe7ee']
          : G.sea == 2
            ? ['#e0a030', '#c8702a', '#d8b040']
            : ['#6bae49', '#89c657'];
function chopTree(s) {
  let c = chops.get(s.id);
  if (!c) {
    const p = treeProxy(s.id);
    if (!p) return take(s, 3, s.kind == 'bamboo' ? 'tre' : 'go');
    scene.add(p.root);
    treeHeld.add(s.id);
    floraDirty();
    // vết rìu khắc ở phía người chặt lần đầu, các nhát sau khoét sâu thêm chỗ đó
    c = { s, p, n: 0, need: hitsOf('axe', chopNeed(s.sp, p.p.sc)), a: atan2(me.x - s.x, me.z - s.z), t: 0, w: 0, wa: 0 };
    chops.set(s.id, c);
  }
  c.n++;
  c.t = 0;
  c.w = 1;
  c.wa = atan2(s.x - me.x, s.z - me.z);
  c.p.mark(c.a, c.n / c.need);
  SFX.chop();
  const q = c.p.p,
    y = q.y + CUTY * q.sc,
    r = (c.p.disc ? c.p.disc[2] : 0.25) * q.sc + 0.12;
  // dăm gỗ bắn ra ở vết chặt, lá trên tán rơi xuống
  burst(s.x + sin(c.a) * r, y + 0.05, s.z + cos(c.a) * r, ['#e0b075', '#d6a060', '#8a5530'], 7, 2, 1.3);
  if (CROWN[s.sp]) burst(s.x, q.y + CROWN[s.sp][0] * q.sc * 0.8, s.z, leafC(s.sp), 4, 0.4, 2);
  if (c.n >= c.need) fell(c);
}
/** Nhát cuối: tính gỗ, gốc ở lại (lớp vẽ gốc cây), thân ngọn đổ ra xa người chặt. */
function fell(c) {
  const { s, p } = c,
    q = p.p;
  chops.delete(s.id);
  p.fell();
  take(s, (s.sp == 'sao' ? 8 : 3) + plus('axe', 2), s.kind == 'bamboo' ? 'tre' : 'go', 1);
  treeHeld.delete(s.id);
  const a = atan2(s.x - me.x, s.z - me.z),
    [ch, cr] = CROWN[s.sp] || [4, 1.3],
    L = (ch - CUTY) * q.sc,
    rc = cr * q.sc * 0.75,
    y0 = p.root.position.y,
    hg = H(s.x + sin(a) * L, s.z + cos(a) * L) - y0;
  falls.push({ p, s, a, L, y0, ax: V(cos(a), 0, -sin(a)), th: 0.03, om: 0.2, max: Math.acos(clamp((hg + rc) / L, 0.03, 0.75)), hit: 0, t: 0, sink: (cr * 2 + 0.8) * q.sc, dust: 0 });
  SFX.creak();
}
/* ---------- cây mọc lại từ gốc, đào gốc lấy thêm gỗ ---------- */
const SPROUT = 0.5, // ngày, từ lúc chặt tới lúc nhú chồi
  GROW = 4; // ngày, từ lúc chặt tới lúc cây lớn như cũ
let grewAt = -1; // giờ đã tính lần cuối
/** Có ruộng, đường, công trình của mình trên ô này thì cây không mọc đè lên. */
const built = (x, z) => {
  const t = G.tiles[Math.round(x / T) + ',' + Math.round(z / T)];
  return !!t && t.t != 'weed' && t.t != 'log' && t.t != 'rock';
};
/** Tính lại cỡ các cây đang mọc, trả đá về chỗ cũ sau 3 ngày. Gọi mỗi giờ trong game và khi sang ngày. */
function regrow() {
  if (yard) return; // đang ghé vườn bạn, nhà của mình cất đi: về rồi tính
  const now = clock();
  let ch = false;
  grewAt = floor(G.h);
  for (const key in G.cut) {
    const id = +key,
      at = G.cut[key],
      p = plantAt(id);
    if (at < 0 || !p || treeHeld.has(id)) continue; // đã đào gốc, hoặc đang chặt, đang đào dở
    const age = now - at,
      rock = p.k == 'rock',
      t0 = sown.has(id) ? 0 : SPROUT; // cây con trồng xuống là thấy ngay, gốc cũ thì chờ nhú chồi
    if (age < (rock ? 3 : t0)) continue;
    const mine = built(p.x, p.z) || covers(p.x, p.z, 0.9, true);
    if (mine || covers(p.x, p.z, 0.9)) {
      // dưới nhà, ruộng của mình thì ngừng mọc, dỡ đi rồi mới tính lại từ đầu; nhà bạn chơi cùng thì chờ bạn đi
      if (mine && !rock) {
        G.cut[key] = now;
        young.delete(id);
      }
      continue;
    }
    ch = true;
    if (rock || age >= GROW) {
      delete G.cut[key];
      cut.delete(id);
      young.delete(id);
      unsow(id);
    } else young.set(id, lerp(t0 ? 0.2 : 0.24, 1, (age - t0) / (GROW - t0)));
  }
  if (ch) floraDirty();
}
const digs = new Map(), // id → gốc đang đào dở
  SOIL = ['#7a4526', '#6b3a1f', '#a5683a', '#4a2817'],
  puff = (x, y, z, n) => burst(x, y, z, SOIL, n, 1.6, 1.4);
/** Một nhát cuốc vào gốc cây: đất tơi ra, gốc nhô dần; đủ nhát thì bật cả rễ. */
function digStump(s) {
  let c = digs.get(s.id);
  if (!c) {
    const d = digger(s.id, scene);
    if (!d) return;
    treeHeld.add(s.id);
    floraDirty();
    c = { s, d, n: 0, need: hitsOf('hoe', s.kind == 'bamboo' ? 2 : d.p.sc > 1.3 ? 4 : 3), t: 0, w: 0, a: 0 };
    digs.set(s.id, c);
  }
  c.n++;
  c.t = 0;
  c.w = 1;
  c.a = atan2(s.x - me.x, s.z - me.z);
  c.d.hit(c.n / c.need);
  SFX.dig();
  const r = c.d.p.sc * 0.5;
  burst(s.x - sin(c.a) * r, H(s.x, s.z) + 0.15, s.z - cos(c.a) * r, SOIL, 12, 2.2, 1.5);
  if (c.n < c.need) return;
  // nhát cuối: cả gốc lẫn rễ bật lên, cây này hết mọc lại
  digs.delete(s.id);
  treeHeld.delete(s.id);
  if (s.id >= PID) untree(s.id);
  else {
    G.cut[s.id] = -1;
    dug.add(s.id);
    young.delete(s.id);
  }
  floraDirty();
  c.d.root.quaternion.identity();
  c.d.pop(c.a);
  SFX.uproot();
  puff(s.x, H(s.x, s.z) + 0.2, s.z, 22);
  const res = s.kind == 'bamboo' ? 'tre' : 'go',
    n = res == 'tre' ? 1 : 2;
  G.res[res] += n;
  float(s.x, H(s.x, s.z) + 1.5, s.z, `+${n} ${MATS[res].n.toLowerCase()}${getSap(s.sp)}`);
  ui();
}
function stepDigs(dt) {
  for (const [id, c] of digs) {
    c.t += dt;
    c.w = max(0, c.w - dt * 3);
    AX.set(cos(c.a), 0, -sin(c.a));
    c.d.root.quaternion.setFromAxisAngle(AX, 0.07 * c.w * c.w * sin(c.t * 30) + 0.05 * (c.n / c.need));
    // bỏ dở lâu hoặc đi xa thì gốc nằm lại như cũ
    if (c.t > 30 || hypot(me.x - c.s.x, me.z - c.s.z) > 40) {
      c.d.free();
      treeHeld.delete(id);
      digs.delete(id);
      floraDirty();
    }
  }
  stepStumps(dt, puff, (x, z, r) => covers(x, z, r) || [0, 1, 2, 3, 4].some((i) => built(x + (i && i < 3 ? (i * 2 - 3) * r * 0.7 : 0), z + (i > 2 ? (i * 2 - 7) * r * 0.7 : 0))));
}
/* ---------- đập đá: nhiều nhát, vết nứt toả ra từ chỗ cuốc bổ, nhát cuối vỡ thành mảnh rồi chìm ---------- */
const smash = new Map(); // id tảng đá, hoặc 'tile:i,j' cho đá trong vườn → hòn đang đập dở
const STONE = ['#a9a49b', '#8f8b86', '#d6d0c4'];
/** Số nhát để vỡ một hòn đá cỡ sc: đá nhỏ trong vườn 3 nhát, tảng lớn tới 5. */
const smashNeed = (sc) => (sc < 0.75 ? 3 : sc < 1.05 ? 4 : 5);
/** Một nhát cuốc vào hòn đá c: nứt thêm, đá rung, vụn đá bắn ra; đủ nhát thì vỡ, trả về true. */
function smashHit(c, O) {
  c.n++;
  c.t = 0;
  c.w = 1;
  const dir = V(c.x - me.x, 0, c.z - me.z).normalize();
  if (c.n < c.need) c.r.hit(dir, c.n, c.need);
  SFX.stone();
  const h = c.r.hitW;
  burst(h.x, h.y, h.z, O ? [...O.c, STONE[0]] : STONE, c.n < c.need ? 7 : 4, 1.8, 1.4);
  if (O && O.gem) SFX.chime(c.n);
  if (c.n < c.need) return false;
  smash.delete(c.id);
  c.r.shatter();
  c.r.free();
  SFX.crumble();
  burst(c.r.cw.x, c.r.cw.y, c.r.cw.z, ['#b5afa4', '#c9c2b4', '#9a958c'], 22, 2.4, 2.6);
  return true;
}
function smashRock(s) {
  let c = smash.get(s.id);
  if (!c) {
    const src = solidSrc(s.id);
    if (!src) return take(s, 3, 'da');
    c = { id: s.id, x: s.x, z: s.z, r: cracker(src.g, src.m), n: 0, need: hitsOf('pick', smashNeed(src.p.sc) + (oreOf(s.sp) ? 1 : 0)), t: 0, w: 0, heal: () => (treeHeld.delete(s.id), floraDirty()) };
    scene.add(c.r.root);
    treeHeld.add(s.id);
    floraDirty();
    smash.set(s.id, c);
  }
  if (smashHit(c, ORES[oreOf(s.sp)])) {
    const o = oreOf(s.sp);
    o ? take(s, (ORES[o].gem ? 1 : 2 + (Math.random() < 0.4 ? 1 : 0)) + plus('pick', 1), o, 1) : take(s, 3 + plus('pick', 2), 'da', 1);
    treeHeld.delete(s.id);
  }
}
function smashTile(k) {
  const id = 'tile:' + k;
  let c = smash.get(id);
  if (!c) {
    const g = tiles.get(k),
      m = g && g.children[0];
    if (!m || !m.geometry) return;
    g.updateMatrixWorld(true);
    c = { id, x: g.position.x, z: g.position.z, r: cracker(m.geometry, m.matrixWorld.clone()), n: 0, need: hitsOf('pick', 3), t: 0, w: 0, heal: () => tiles.get(k) === g && (g.visible = !hushed.has(k)) };
    scene.add(c.r.root);
    g.visible = false;
    smash.set(id, c);
  }
  if (smashHit(c)) {
    delete G.tiles[k];
    redraw(k);
    const n = 2 + plus('pick', 1);
    G.res.da += n;
    float(c.x, H(c.x, c.z) + 1, c.z, `+${n} đá`);
    bump('mine');
    ui();
  }
}
function stepSmash(dt) {
  for (const [id, c] of smash) {
    c.t += dt;
    c.w = max(0, c.w - dt * 4);
    // đá không lắc như cây: chỉ giật nhẹ tại chỗ sau mỗi nhát
    c.c0 ||= c.r.root.position.clone();
    const j = 0.03 * c.w * c.w * c.r.size;
    c.r.root.position.set(c.c0.x + sin(c.t * 61) * j, c.c0.y + sin(c.t * 47) * j * 0.5, c.c0.z + cos(c.t * 53) * j);
    // bỏ dở lâu hoặc đi xa thì hòn đá liền lại
    if (c.t > 30 || hypot(me.x - c.x, me.z - c.z) > 40) {
      c.r.free();
      c.heal();
      smash.delete(id);
    }
  }
  stepShards(dt);
}
function stepTrees(dt) {
  for (const [id, c] of chops) {
    c.t += dt;
    c.w = max(0, c.w - dt * 2.4);
    // rung sau mỗi nhát: nghiêng ra xa người chặt rồi lắc tắt dần
    AX.set(cos(c.wa), 0, -sin(c.wa));
    c.p.root.quaternion.setFromAxisAngle(AX, 0.05 * c.w * c.w * sin(c.t * 26));
    // bỏ dở lâu hoặc đi xa thì cây liền lại
    if (c.t > 30 || hypot(me.x - c.s.x, me.z - c.s.z) > 40) {
      c.p.free();
      treeHeld.delete(id);
      chops.delete(id);
      floraDirty();
    }
  }
  for (let i = falls.length - 1; i >= 0; i--) {
    const f = falls[i],
      r = f.p.root;
    f.t += dt;
    if (f.hit < 9) {
      // đổ như thanh gỗ quay quanh gốc: càng nghiêng càng nhanh, chạm đất nảy nhẹ rồi nằm yên
      f.om += ((11.8 / f.L) * sin(f.th) + 0.05) * dt;
      f.th += f.om * dt;
      if (f.th >= f.max) {
        f.th = f.max;
        if (!f.hit) {
          const d = f.L * sin(f.max),
            x = f.s.x + sin(f.a) * d,
            z = f.s.z + cos(f.a) * d,
            y = f.y0 + f.L * cos(f.max);
          SFX.thud();
          burst(x, y, z, leafC(f.s.sp), 18, 1.8, 2.6);
          burst(x, H(x, z) + 0.2, z, ['#b59a74', '#a08660', '#c9b08a'], 10, 1, 3);
        }
        f.hit++;
        f.om = f.om > 0.7 ? -f.om * 0.22 : 0;
        if (!f.om) {
          f.hit = 9;
          f.t = 0;
        }
      }
      r.quaternion.setFromAxisAngle(f.ax, f.th);
    } else if (f.t > 1.4) {
      // nằm một lúc rồi chìm dần vào đất, bụi đất bốc lên dọc thân
      const u = min(1, (f.t - 1.4) / 3.8);
      r.position.y = f.y0 - f.sink * u * u;
      f.dust -= dt;
      if (f.dust < 0 && u < 0.9) {
        f.dust = 0.3;
        const d = rr(0.3, 1) * f.L * sin(f.max),
          x = f.s.x + sin(f.a) * d,
          z = f.s.z + cos(f.a) * d;
        burst(x, H(x, z) + 0.1, z, ['#8a6a4a', '#a5683a', '#b59a74'], 3, 0.7, 0.8);
      }
      if (u >= 1) {
        f.p.free();
        falls.splice(i, 1);
      }
    }
  }
}
const gather = (f) => swing(() => pickUp(f));
function pickUp(f) {
  setForage(f, false);
  G.fg[f.id] = G.day;
  if (f.mat) {
    const n = f.k == 'quang' || f.k == 'nhua' ? 1 : 2;
    G.res[f.k] += n;
    SFX.pop();
    burst(f.x, f.y + 0.4, f.z, ['#fff3b0', '#ffffff'], 10);
    float(f.x, f.y + 1, f.z, `+${n} ${MATS[f.k].n.toLowerCase()}`);
    bump('mat');
    return;
  }
  G.prod[f.k] = (G.prod[f.k] || 0) + 1;
  const first = !G.found[f.k];
  G.found[f.k] = (G.found[f.k] || 0) + 1;
  SFX.pop();
  burst(f.x, f.y + 0.4, f.z, ['#fff3b0', '#ffd257', '#ffffff'], 12);
  float(f.x, f.y + 1, f.z, '+1 ' + FORAGE[f.k].n);
  if (first) {
    toast('Quà thiên nhiên mới!', FORAGE[f.k].n, IC[f.k]);
    SFX.big();
  }
  bump('forage');
  bump('kinds');
}
/* câu cá */
function castLine(s) {
  me.act = { t: 0, f() {} };
  const bait = G.seed.moi > 0;
  if (bait) G.seed.moi--;
  me.fish = { ph: 'cast', t: 0, ...s, wait: rr(2.2, 6.5) * (bait ? 0.5 : 1) * TIERS[G.tool.rod].fish, bait };
  SFX.water();
  if (bait) say('Móc mồi');
}
function stopFish() {
  me.fish = null;
  bob.visible = fline.visible = false;
}
/**
 * Độ dễ gặp của một loài cá lúc này. Số càng lớn càng hay cắn câu, 0 là không có.
 * k: mã cá ('ro', 'vang'...), v: dòng trong FISH, area: vùng nước (-1 là ao nhà).
 * TODO(bạn): thêm luật riêng, ví dụ cá chép vàng chỉ ra lúc hoàng hôn (G.h 17 đến 19),
 * cá trê ưa trời mưa (G.wx), cá băng chỉ có vào mùa đông (G.sea == 3).
 */
function fishWeight(k, v, area) {
  return v.at.includes(area) ? v.w : 0;
}
function reel() {
  const f = me.fish,
    L = Object.entries(FISH)
      .map(([q, v]) => [q, fishWeight(q, v, f.area) * (f.bait && v.w < 2 ? 3 : 1) * (v.w < 2 ? 1 + G.tool.rod * 0.4 : 1)])
      .filter(([, w]) => w > 0),
    tot = L.reduce((s, [, w]) => s + w, 0);
  let r = Math.random() * tot,
    k = 'ro';
  for (const [q, w] of L) if ((r -= w) < 0) {
    k = q;
    break;
  }
  stopFish();
  me.act = { t: 0, f() {} };
  G.prod[k] = (G.prod[k] || 0) + 1;
  const first = !G.fishN[k];
  G.fishN[k] = (G.fishN[k] || 0) + 1;
  SFX.pop();
  burst(f.x, f.y + 0.3, f.z, ['#9edcf5', '#ffffff'], 14, 2);
  say('+1 ' + FISH[k].n);
  if (first) setTimeout(() => toast(FISH[k].w < 2 ? 'Cá hiếm!' : 'Cá mới!', FISH[k].n, IC.ca), 300);
  bump('fish');
}
const swing = (f) => {
  const k = sel >= 0 && G.tool[ITEMS[sel].k];
  if (me.act) return;
  // cuốc, chặt, đập tốn chút sức; mệt thì vung chậm lại
  const nang = sel >= 0 && ['hoe', 'axe', 'pick'].includes(ITEMS[sel].k);
  me.act = { t: 0, f, spd: (k ? TIERS[k].spd : 1) * (nang && needs.tired() ? 1.5 : 1) };
  if (nang) needs.spend(1.6, 0.5);
};
/* ---------- bậc dụng cụ: gỗ, đồng, sắt, bạc, vàng, kim cương ---------- */
/** Số nhát cần khi dùng dụng cụ k cho việc vốn mất n nhát bằng đồ gỗ. */
const hitsOf = (k, n) => max(1, Math.ceil(n * TIERS[G.tool[k]].hit - 0.15));
/** Số đồ được thêm nhờ dụng cụ xịn: tối đa n. */
const plus = (k, n) => (Math.random() < TIERS[G.tool[k]].more ? n : 0);
const tooSoft = (nm, lv) => ({ n: `${nm[0].toUpperCase() + nm.slice(1)} cứng quá, cần cuốc chim ${TIERS[lv].n}`, f: () => SFX.no() });
/** Đồ trong rương: o = { coin, gift hoặc res, furn }. */
function prize(title, o) {
  const L = [];
  if (o.coin) (G.coin += o.coin), L.push(`+${o.coin} xu`);
  if (o.furn) (G.furn[o.furn] = (G.furn[o.furn] || 0) + 1), L.push('1 ' + FURN[o.furn].n.toLowerCase());
  const R0 = o.gift || o.res || {};
  for (const k in R0) (G.res[k] = (G.res[k] || 0) + R0[k]), L.push(`${R0[k]} ${MATS[k].n.toLowerCase()}`);
  if (o.gear) L.unshift(o.gear.n);
  SFX.big();
  toast(title, L.join(', '), o.gear ? o.gear.ic : IC.f_ruong);
  ui();
}
function pet(a) {
  me.act = { t: 0, pet: 1, f() {} };
  me.ry = atan2(a.x - me.x, a.z - me.z);
  a.happy = 1.6;
  a.w = 2.5;
  a.tx = a.x;
  a.tz = a.z;
  SFX.pet();
  for (let i = 0; i < 3; i++) setTimeout(() => float(a.x + (i - 1) * 0.35, a.y + (a.kind == 'buf' || a.kind == 'deer' ? 2.2 : 1), a.z, heart), i * 160);
  const g = a.pal ? { f: 1 } : (G.ani[a.id] ||= {});
  if (!g.f) {
    g.f = 1;
    setTimeout(() => toast(a.rare ? 'Bạn thú hiếm!' : 'Làm quen bạn mới', `${a.n}, ${a.rare || 'bạn ' + KINDN[a.kind]} ${a.tr}`, heart), 500);
  } else setTimeout(() => float(a.x, a.y + 1.6, a.z, a.n + ' rất ' + a.tr), 600);
  if (a.kind == 'hen' && G.egg[a.n] != G.day) {
    G.egg[a.n] = G.day;
    G.prod.trung = (G.prod.trung || 0) + 1;
    setTimeout(() => say('+1 trứng'), 500);
  }
  if (a.kind == 'buf') bump('pet');
  favor.event('vuot');
  if (a.farm) a.farm.pet = G.day;
}
/* bế thú nhỏ */
let held = null;
function carry(a) {
  held = a;
  a.held = 1;
  a.happy = 1;
  SFX.pet();
  bump('carry');
}
function drop() {
  const a = held;
  held = null;
  a.held = 0;
  a.x = me.x + sin(me.ry) * 0.8;
  a.z = me.z + cos(me.ry) * 0.8;
  a.tx = a.x;
  a.tz = a.z;
  a.home = [a.x, a.z];
  a.rad = a.kind == 'hen' ? 3.6 : 5;
  a.w = 2;
  Object.assign((G.ani[a.id] ||= {}), { x: a.x, z: a.z });
  SFX.pet();
}
function sit(f) {
  if (f.home) me.sit = { x: FIRE[0] + cos(0.4) * 2.1, z: FIRE[1] + sin(0.4) * 2.1, fx: FIRE[0], fz: FIRE[1], y: 0.2 };
  else {
    const a = atan2(me.z - f.z, me.x - f.x);
    me.sit = { x: f.x + cos(a) * 1.5, z: f.z + sin(a) * 1.5, fx: f.x, fz: f.z, y: 0 };
  }
  bump('sit');
}
function standUp() {
  const s = me.sit;
  me.sit = null;
  if (s.chair) {
    // ghế trong nhà: đứng dậy bước ra phía trước ghế, vướng tường thì sang bên hoặc ra sau
    if (s.by !== undefined)
      for (const a of [0, PI / 2, -PI / 2, PI]) {
        const go = (d, r) => {
          const x = s.x + sin(s.ry + a) * d,
            z = s.z + cos(s.ry + a) * d,
            q = pushFrames(x, z, r, s.by);
          return hypot(q[0] - x, q[1] - z) < 0.02 && [x, z];
        };
        const q = go(0.62, 0.05) && go(0.8, 0.2);
        if (q) return ([me.x, me.z] = q);
      }
    me.x = s.x + sin(s.ry) * 0.75;
    me.z = s.z + cos(s.ry) * 0.75;
    return;
  }
  const a = atan2(s.z - s.fz, s.x - s.fx);
  me.x = s.fx + cos(a) * 3.1;
  me.z = s.fz + sin(a) * 3.1;
}
function dismount() {
  me.ride = false;
  me.x += cos(me.ry) * 1.5;
  me.z -= sin(me.ry) * 1.5;
}
let sleeping = false;
function sleep(tent) {
  if (sleeping) return;
  sleeping = true;
  $('#fade').textContent = 'Chúc ngủ ngon…';
  $('#fade').style.opacity = 1;
  setTimeout(() => {
    G.h = 6.4;
    nextDay();
    fight.rest();
    needs.slept();
    for (const k in G.tiles) {
      const t = G.tiles[k];
      if (t.c && t.w > 0) {
        t.g = min(1, t.g + 0.55);
        t.w = 0;
      }
      if (G.wx && G.sea != 3 && t.t == 'soil') t.w = 45;
      if (t.t == 'soil') drawMine(k);
    }
    if (inside) {
      // ngủ trên giường trong nhà: thức dậy cạnh giường
    } else if (tent && tent.house) {
      [me.x, me.z] = penFront(tent.house.k);
      me.ry = (tent.house.t.r || 0) * (PI / 2);
    } else if (tent) {
      const r = rAng(tent.t);
      me.x = tent.x + sin(r) * 2;
      me.z = tent.z + cos(r) * 2;
      me.ry = r;
    } else me.ry = 0;
    bump('sleep');
    save();
    $('#fade').textContent = 'Ngày ' + G.day + (G.wx ? (G.sea == 3 ? ', tuyết rơi' : ', trời mưa') : '');
    setTimeout(() => {
      $('#fade').style.opacity = 0;
      sleeping = false;
      if (QUEST[G.q]) ui();
    }, 900);
  }, 1300);
}
function nextDay() {
  G.day++;
  if ((G.day - 1) % 3 == 0) G.sea = (G.sea + 1) % 4;
  G.wx = Math.random() < (G.sea == 1 ? 0.35 : 0.25) ? 1 : 0;
  // đá có lại sau 3 ngày, cây lớn dần trong 4 ngày, quà rừng sau 2 ngày
  regrow();
  floraDirty();
  for (const f of forage)
    if (!f.on && G.day - (G.fg[f.id] ?? -9) >= 2 && !covers(f.x, f.z, 0.3)) {
      setForage(f, true);
      delete G.fg[f.id];
    }
  if (G.wx && G.sea != 3) for (const k in G.tiles) if (G.tiles[k].t == 'soil') G.tiles[k].w = 45;
  // thú cưng trông vườn đôi khi tha quà về
  for (const b of G.buddy)
    if (b.mode == 'trong' && Math.random() < 0.6) {
      const k = ['dau', 'nam', 'thong', 'rau', 'mang'][floor(Math.random() * 5)];
      G.prod[k] = (G.prod[k] || 0) + 1;
      setTimeout(() => toast(`${b.n} tha quà về cho bạn`, FORAGE[k].n, IC[k]), 2400);
    }
  if (marketDay(G.day)) setTimeout(() => toast('Hôm nay có chợ phiên', 'Sân đình Làng Lúa, tới chiều mới tan', IC.cho_p), 3200);
  ui();
}
const act = () => {
  if (!playing || modal() || sleeping || (me.act && !me.fish)) return;
  if (foeFirst()) {
    if (sel != VK) pick(VK); // đang cầm dụng cụ mà quái tới sát trước mặt: tự rút vũ khí
    return fight.attack();
  }
  const c = ctx();
  if (c) c.f();
  else if (sel == VK) fight.attack();
};
/** Có quái đáng đánh ngay không: cầm vũ khí thì quái đang đuổi mình ở gần, cầm thứ khác thì quái đứng sát trước mặt. */
function foeFirst() {
  if (!fight || G.quai == 2 || away() || me.swim || build || ghep || furnish || held || yard || (inside && !inside.cave)) return false;
  return sel == VK ? fight.hot(G.wk == 'cung' ? 20 : 6.5) || fight.front(3.2) : fight.front(2.6, true);
}
/** Nhảy: chỉ khi đang đứng trên đất, không cưỡi, không ngồi, không bơi, không câu. */
function jump() {
  if (!playing || modal() || sleeping || me.roll || me.jy > 0 || me.ride || me.sit || me.swim || me.fish || held || away()) return;
  me.jv = 5.4;
  me.jy = 0.001;
  needs.spend(4);
  SFX.jump();
}
const ride = () => {
  if (!playing || modal() || me.act || me.sit || away()) return;
  if (me.ride) return dismount();
  if (near(bufA.x, bufA.z, 2.3)) {
    me.ride = true;
    me.x = bufA.x;
    me.z = bufA.z;
    me.ry = bufA.ry;
    SFX.pet();
    bump('ride');
  }
};
const alt = () => {
  if (!playing || modal() || sleeping || me.act) return;
  const c = ctx();
  if (c && c.alt) c.alt.f();
};
const ren = () => {
  if (!playing || modal() || sleeping) return;
  if (build || ghep) return rotB();
  if (furnish) return rotF();
  const c = foeFirst() ? null : ctx();
  if (c && c.ren) rename(c.ren);
  else if (sel == VK) fight.swap();
};

/* ---------- điều khiển ---------- */
const keys = {};
let yaw = 0.35,
  pitch = 0.36,
  dist = 8,
  joy = [0, 0],
  fpv = false, // góc nhìn thứ nhất (phím V); không lưu
  fpPitch = 0.3; // góc cúi đầu khi nhìn bằng mắt capy: dương là nhìn xuống
/** Phím V: đổi giữa máy quay sau lưng và góc nhìn thứ nhất (nhìn bằng mắt capy, kéo chuột để nhìn quanh). */
function toggleView() {
  fpv = !fpv;
  fpPitch = 0.3;
  toast(fpv ? 'Góc nhìn thứ nhất' : 'Góc nhìn sau lưng', 'Bấm V để đổi lại', '');
}
addEventListener('keydown', (e) => {
  if (!playing) return;
  if (e.target.id == 'emoT') {
    // đang gõ câu nhắn: phím nào cũng là chữ, Esc thì thôi
    if (e.code == 'Escape') coop.shut();
    return;
  }
  if (e.code == 'Escape') {
    // đang mở gì thì đóng cái đó; đang xây, bày đồ thì thôi; không có gì thì mở cài đặt
    if (e.repeat) return;
    if (modal() || !$('#talk').hidden) {
      document.querySelectorAll('.dlg').forEach((d) => (d.hidden = true));
      $('#talk').hidden = true;
    } else if (!$('#emo').hidden) coop.shut();
    else if (build || ghep || furnish) {
      if (build || ghep) endBuild();
      if (furnish) endFurn();
    } else settings();
    return;
  }
  if (e.code == 'KeyM' && !$('#map').hidden) {
    $('#map').hidden = true;
    return;
  }
  if (!$('#map').hidden && (e.code == 'Equal' || e.code == 'NumpadAdd' || e.code == 'Minus' || e.code == 'NumpadSubtract')) {
    mapZoom(e.code == 'Equal' || e.code == 'NumpadAdd' ? 1.6 : 1 / 1.6);
    return;
  }
  // bấm lại phím vừa mở hộp thoại thì đóng nó
  const shut = { Tab: '#bag', KeyI: '#bag', KeyB: inside ? '#furn' : '#build', KeyJ: '#book', KeyO: '#ward', KeyC: '#craft', KeyP: '#coop' }[e.code];
  if (shut && !$(shut).hidden && e.target.tagName != 'INPUT') {
    e.preventDefault();
    $(shut).hidden = true;
    return;
  }
  if (!$('#bag').hidden && bagSel?.[0] == '@' && /^Digit\d$/.test(e.code)) return toBar(bagSel.slice(1), (+e.code[5] + 9) % 10);
  if (modal()) {
    if (e.code == 'Tab') e.preventDefault();
    return;
  }
  if (!$('#emo').hidden && /^Digit[1-8]$/.test(e.code)) return coop.emo(+e.code[5] - 1);
  keys[e.code] = 1;
  if (e.repeat) return;
  if (e.code == 'KeyT') return $('#emo').hidden ? coop.panel() : coop.shut();
  if (e.code == 'Enter' || e.code == 'NumpadEnter') {
    e.preventDefault(); // không thì phím Enter này gửi luôn ô chữ vừa mở
    return coop.panel(1);
  }
  if (ghep && ghepKey(e.code)) return;
  if (e.code == 'KeyE') act();
  if (e.code == 'Space') {
    e.preventDefault();
    jump();
  }
  if (e.code == 'KeyF') alt();
  if (e.code == 'KeyR') ren();
  if (e.code == 'KeyM') openMap();
  if (e.code == 'KeyJ') book();
  if (e.code == 'KeyC') craftHere();
  if (e.code == 'KeyB' || e.code == 'KeyX') buildKey();
  if (e.code == 'KeyO') ward();
  if (e.code == 'KeyV') toggleView();
  if (e.code == 'KeyP') coop.open();
  if (e.code == 'KeyI' || e.code == 'Tab') {
    e.preventDefault();
    bag();
  }
  if (/^Digit\d$/.test(e.code)) chooseAt((+e.code[5] + 9) % 10);
  if (e.code == 'KeyH') fight.eat();
  if (e.code == 'KeyN') needs.drink();
  if (e.code == 'KeyQ' && (away() || me.swim)) return travel.canDive() && travel.dive(); // dưới nước, trên lưng chim: Q là xuống
  if (e.code == 'KeyG') travel.call();
  if (e.code == 'KeyQ') fight.roll(); // trên bờ: Q là né
  // [ ] chuyển ô trước, ô sau
  if (e.code == 'BracketLeft') pickNext(-1);
  if (e.code == 'BracketRight') pickNext(1);
  if (e.code.startsWith('Arrow')) e.preventDefault();
});
addEventListener('keyup', (e) => (keys[e.code] = 0));
addEventListener('blur', () => {
  for (const k in keys) keys[k] = 0;
});
const cv = $('#c');
const ptr = new Map();
let moved = 0;
cv.onpointerdown = (e) => {
  document.activeElement && document.activeElement.blur();
  coop.shut(); // bấm ra ngoài thì đóng bảng biểu cảm
  cv.setPointerCapture(e.pointerId);
  ptr.set(e.pointerId, [e.clientX, e.clientY]);
  moved = 0;
};
const aimAt = (e) => [(e.clientX / innerWidth) * 2 - 1, 1 - (e.clientY / innerHeight) * 2];
cv.onpointermove = (e) => {
  if (e.pointerType == 'mouse') aim = aimAt(e);
  const p = ptr.get(e.pointerId);
  if (!p) return;
  const dx = e.clientX - p[0],
    dy = e.clientY - p[1];
  if (ptr.size == 2) {
    const o = [...ptr].find((q) => q[0] != e.pointerId)[1],
      a = hypot(p[0] - o[0], p[1] - o[1]),
      b = hypot(e.clientX - o[0], e.clientY - o[1]);
    dist = clamp((dist * a) / max(b, 1), 4, 22);
  } else if (fpv) {
    yaw -= dx * 0.005;
    fpPitch = clamp(fpPitch + dy * 0.004, -1.2, 1.35);
  } else {
    yaw -= dx * 0.006;
    pitch = clamp(pitch + dy * 0.004, 0.08, 1.25);
  }
  moved += abs(dx) + abs(dy);
  p[0] = e.clientX;
  p[1] = e.clientY;
};
cv.onpointerup = (e) => {
  ptr.delete(e.pointerId);
  if (moved < 6 && e.pointerType == 'mouse') act();
  if (moved < 10 && e.pointerType != 'mouse' && ghep) aim = Object.assign(aimAt(e), { tap: 1 }); // điện thoại: chạm vào đâu thì ngắm chỗ đó
};
cv.onpointercancel = (e) => ptr.delete(e.pointerId);
cv.addEventListener(
  'wheel',
  (e) => {
    e.preventDefault();
    dist = clamp(dist * (1 + e.deltaY * 0.001), 4, 22);
  },
  { passive: false },
);
{
  const s = $('#stick'),
    n = s.firstChild;
  s.style.pointerEvents = 'auto';
  let id = null;
  const mv = (e) => {
    const r = s.getBoundingClientRect();
    let x = (e.clientX - r.left - r.width / 2) / 42,
      y = (e.clientY - r.top - r.height / 2) / 42;
    const l = hypot(x, y);
    if (l > 1) {
      x /= l;
      y /= l;
    }
    // kéo ngón tay hẳn ra ngoài vòng là chạy
    keys.Run = l > 1.75 ? 1 : 0;
    s.classList.toggle('run', !!keys.Run);
    joy = [x, y];
    n.style.transform = `translate(${x * 34}px,${y * 34}px)`;
  };
  s.onpointerdown = (e) => {
    id = e.pointerId;
    s.setPointerCapture(id);
    mv(e);
  };
  s.onpointermove = (e) => {
    if (e.pointerId === id) mv(e);
  };
  s.onpointerup = s.onpointercancel = () => {
    id = null;
    joy = [0, 0];
    keys.Run = 0;
    s.classList.remove('run');
    n.style.transform = '';
  };
}
// nút Làm: giữ thì đánh liên tục; đang đánh nhau thì ăn ngay lúc chạm, khỏi đợi nhấc tay
let hitNow = false;
$('#act').addEventListener('pointerdown', (e) => {
  $('#act').setPointerCapture(e.pointerId);
  keys.Act = 1;
  if ((hitNow = playing && !modal() && foeFirst())) act();
});
for (const t of ['pointerup', 'pointercancel']) $('#act').addEventListener(t, () => (keys.Act = 0));
$('#act').onclick = () => (hitNow ? (hitNow = false) : act());
const ifGo = (f) => () => playing && !modal() && !sleeping && f();
$('#ne').onclick = ifGo(() => fight.roll());
$('#an').onclick = ifGo(() => fight.eat());
$('#doi').onclick = ifGo(() => fight.swap());
// chạm thanh thức ăn để ăn, chạm thanh nước để uống
$('#v_an').onclick = ifGo(() => fight.eat());
$('#v_uong').onclick = ifGo(() => needs.drink());
$('#jump').onclick = jump;
// nút giữ: lên, xuống khi lặn và khi bay
for (const [id, k] of [['#jump', 'Up'], ['#down', 'Down']]) {
  const b = $(id);
  b.addEventListener('pointerdown', (e) => {
    b.setPointerCapture(e.pointerId);
    keys[k] = 1;
    if (k == 'Down' && travel.canDive()) travel.dive();
  });
  for (const t of ['pointerup', 'pointercancel']) b.addEventListener(t, () => (keys[k] = 0));
}
$('#bLac').onclick = () => travel.call();
$('#ride').onclick = alt;
$('#buildTip').onclick = () => (furnish ? endFurn() : build || ghep ? endBuild() : yard && visit(null));
// điện thoại: các nút gom vào một menu, bấm nút nào thì menu tự đóng
$('#bMenu').onclick = () => $('#bMenu').setAttribute('aria-expanded', $('#top').classList.toggle('open'));
$('#btns').addEventListener('click', () => {
  $('#top').classList.remove('open');
  $('#bMenu').setAttribute('aria-expanded', false);
});
$('#ren').onclick = ren;
$('#bView').onclick = toggleView;

/* ---------- giờ trong ngày ---------- */
const SKY = [
  [0, '#141c46', '#3a3f78', '#8fa4e8', 0.75, 0.85],
  [4.8, '#1d2654', '#5a5590', '#8fa4e8', 0.6, 0.85],
  [6, '#5f86c4', '#ffc9a0', '#ffb27a', 1.6, 1.25],
  [8, '#4f9fdc', '#d5ecf2', '#ffe3b8', 2.9, 1.6],
  [12, '#3f97dd', '#cbeaf5', '#fff2d8', 3.2, 1.75],
  [16, '#4b94d2', '#ffe3b5', '#ffd698', 3.1, 1.55],
  [17.8, '#6a6fb8', '#ffab66', '#ff9450', 2.5, 1.25],
  [19, '#3b3a7c', '#e8758a', '#ff7d5c', 1, 1],
  [20.2, '#1c2452', '#4d4a88', '#8fa4e8', 0.7, 0.9],
  [24, '#141c46', '#3a3f78', '#8fa4e8', 0.75, 0.85],
].map((a) => [a[0], C(a[1]), C(a[2]), C(a[3]), a[4], a[5]]);
let night = 0,
  wet = 0;
const sd = V(),
  grey = C('#7d8794'),
  greyT = C('#5d6878');
function daylight(h) {
  let i = 0;
  while (i < SKY.length - 2 && SKY[i + 1][0] <= h) i++;
  const a = SKY[i],
    b = SKY[i + 1],
    t = clamp((h - a[0]) / (b[0] - a[0]), 0, 1);
  skyU.a.value.lerpColors(a[1], b[1], t);
  skyU.b.value.lerpColors(a[2], b[2], t);
  sun.color.lerpColors(a[3], b[3], t);
  night = h < 12 ? 1 - sm(4.8, 6.6, h) : sm(17.6, 19.6, h);
  // trời mưa: xám lại, nắng yếu
  const dim = 1 - night * 0.7;
  skyU.a.value.lerp(greyT.clone().multiplyScalar(dim), wet * 0.7);
  skyU.b.value.lerp(grey.clone().multiplyScalar(dim), wet * 0.65);
  const mn = h > 19.5 || h < 5.2,
    u = mn ? ((h < 12 ? h + 24 : h) - 19.5) / 9.7 : (h - 5.2) / 14.3,
    an = u * PI,
    edge = sm(0, 0.07, u) * sm(0, 0.07, 1 - u);
  sd.set(cos(an) * 0.9, max(sin(an) * 0.95, 0.2), 0.48).normalize();
  sun.intensity = lerp(a[4], b[4], t) * edge * (1 - wet * 0.68);
  hemi.intensity = lerp(a[5], b[5], t) * 0.95 * (1 - wet * 0.15);
  hemi.color.copy(skyU.a.value).lerp(C('#ffffff'), 0.55 - night * 0.2);
  hemi.groundColor.copy(U.ga.value).lerp(C('#6a6480'), 0.45);
  sun.target.position.set(me.x, me.y, me.z);
  sun.position.copy(sun.target.position).addScaledVector(sd, 55);
  skyU.s.value.copy(sd);
  skyU.sc.value.copy(sun.color).multiplyScalar((0.35 + edge * 0.65) * (mn ? 0.35 : 1) * (1 - wet * 0.8));
  U.sd.value.copy(sd);
  U.sc.value.copy(sun.color).multiplyScalar(sun.intensity * 0.3);
  for (const w of [water.material.uniforms, lakeWater.material.uniforms]) {
    w.uT.value = U.t.value;
    w.uSD.value.copy(sd);
    w.uSC.value.copy(U.sc.value);
    w.uSky.value.copy(skyU.b.value);
    w.uAmb.value = lerp(1, 0.22, night);
    w.uSnow.value = U.snow.value;
  }
  lakeWater.material.uniforms.uTop.value.copy(skyU.a.value);
  post.grade.uniforms.night.value = night;
  post.grade.uniforms.t.value = U.t.value % 10;
  skyU.n.value = night * (1 - wet);
  scene.fog.color.copy(skyU.b.value);
  scene.fog.near = lerp(45, 18, wet);
  scene.fog.far = lerp(250, 150, wet);
  glow.emissiveIntensity = 0.12 + night * 2.2;
  ff.material.opacity = night * (G.sea == 3 || G.wx ? 0 : 1);
}
const tmpC = C(0);
function season(k) {
  const p = PAL[G.sea];
  for (const n of ['ga', 'gb', 'la', 'lb', 'lc', 'rice']) U[n].value.lerp(tmpC.set(p[n]), k);
  U.snow.value = lerp(U.snow.value, G.sea == 3 ? 1 : 0, k);
  litterMat.color.lerp(tmpC.set(p.fall), k);
  for (const m of litter) m.visible = G.sea != 1;
}

/* ---------- vòng lặp ---------- */
/** Đẩy một vật tròn ra khỏi nhà cửa, cây đá, đồ đặt trên ô đất và mép bản đồ. */
const LOW = ['fence', 'log', 'rock', 'ghe', 'chau', 'path'];
/** Đẩy vị trí (x, z) ra khỏi vật cản. hop: đang nhảy cao, bay qua được vật thấp. */
/*
 * Nhà sàn: thân nhà và bậc thang là vật cản khi đứng dưới đất. Bước vào chân cầu thang
 * thì me.up = true: đi được trên bậc thang và hiên, ra mép hiên thì bị lan can chặn.
 * Toạ độ tính theo HOUSE (cửa ở z 2.2, hiên tới z 3.0, bậc thang x ±0.8 từ z 3.2 tới 5.3).
 */
function stiltCol(x, z, r, pl) {
  let lx = x - HOUSE[0],
    lz = z - HOUSE[1];
  if (pl && me.up) {
    if (lz > 5.65) {
      me.up = false;
      return [x, z];
    }
    lx = clamp(lx, -3.0, 3.0);
    if (abs(lx) > 0.75) lz = min(lz, 3.0);
    lz = max(lz, abs(lx) < 0.5 ? 2.0 : 2.5); // ô cửa: bước vào trong nhà
    return [HOUSE[0] + lx, HOUSE[1] + lz];
  }
  // bước lên bậc dưới cùng từ phía trước
  if (pl && !me.ride && abs(lx) < 0.7 && lz < 5.5 && lz > 4.9) {
    me.up = true;
    return [x, z];
  }
  // đẩy ra khỏi khối nhà + bậc thang (hai hình chữ nhật)
  for (const [x0, x1, z0, z1] of [
    [-3.5, 3.5, -2.9, 3.45],
    [-1.0, 1.0, 3.45, 5.05],
  ]) {
    const nx = clamp(lx, x0, x1),
      nz = clamp(lz, z0, z1),
      e = hypot(lx - nx, lz - nz);
    if (e < r) {
      if (e > 1e-3) {
        lx = nx + ((lx - nx) / e) * r;
        lz = nz + ((lz - nz) / e) * r;
      } else {
        // đang ở trong khối: ra mép gần nhất
        const o = [lx - x0, x1 - lx, lz - z0, z1 - lz],
          m = o.indexOf(min(...o));
        if (m == 0) lx = x0 - r;
        else if (m == 1) lx = x1 + r;
        else if (m == 2) lz = z0 - r;
        else lz = z1 + r;
      }
    }
  }
  return [HOUSE[0] + lx, HOUSE[1] + lz];
}
/** Độ cao sàn nhà sàn dưới chân người chơi (0 nếu đứng dưới đất). */
function stiltY() {
  if (!me.up) return 0;
  const lz = me.z - HOUSE[1];
  if (lz < 3.55) return DECK;
  const i = min(5, floor((lz - 3.55) / 0.3) + 1);
  return max(0, DECK - i * 0.24);
}
/** by: { x, z, y } chỗ đứng cũ và độ cao bàn chân, cho ai lên được nhà tự ghép (người chơi đi bộ, thú cưng). */
let hotT = -9;
/** Chỗ dung nham: 0 là an toàn, càng lớn càng sát. Chỉ chặn bước đi vào, đang lỡ ở trong thì đi ra được. */
const hotAt = (x, z) => (inCrater(x, z) ? VOL.rim - hypot(x - VOL.x, z - VOL.z) : max(0, 3.2 - lavaD(x, z)));
const bump2 = (x, z, r, hop, pl, by) => {
  if (abs(x - HOUSE[0]) < 8 && abs(z - HOUSE[1]) < 9) [x, z] = stiltCol(x, z, r, pl);
  if (pl && me.up) return [x, z];
  for (const c of col) {
    const d = hypot(x - c[0], z - c[1]),
      q = c[2] + r;
    if (d < q && d > 0.001) {
      x = c[0] + ((x - c[0]) / d) * q;
      z = c[1] + ((z - c[1]) / d) * q;
    }
  }
  const d = hypot(x - POND[0], z - POND[1]),
    q = PR + 0.75 + r;
  if (d < q) {
    x = POND[0] + ((x - POND[0]) / d) * q;
    z = POND[1] + ((z - POND[1]) / d) * q;
  }
  [x, z] = pushOut(x, z, r);
  [x, z] = villageCol(x, z, r);
  [x, z] = campCol(x, z, r);
  if (frames.length) [x, z] = by ? pushFrames(x, z, r, by.y, by.x, by.z) : pushFrames(x, z, r, null);
  const i = floor(x / T + 0.5),
    j = floor(z / T + 0.5);
  for (let a = -1; a < 2; a++)
    for (let b = -1; b < 2; b++) {
      const t = land()[i + a + ',' + (j + b)];
      if (!t || hushed.has(i + a + ',' + (j + b)) || !SOLIDT.includes(t.t) || (hop && LOW.includes(t.t))) continue;
      const cx = (i + a) * T,
        cz = (j + b) * T,
        w = t.t == 'b' || t.t == 'occ' ? 0.66 : t.t == 'tent' ? 0.95 : t.t == 'fence' ? 0.45 : t.t == 'gieng' || t.t == 'lo' || t.t == 'loluyen' || t.t == 'nhacho' ? 0.5 : 0.3,
        nx = clamp(x, cx - w, cx + w),
        nz = clamp(z, cz - w, cz + w),
        e = hypot(x - nx, z - nz);
      if (e < r) {
        if (e > 0.001) {
          x = nx + ((x - nx) / e) * r;
          z = nz + ((z - nz) / e) * r;
        } else x = cx + w + r;
      }
    }
  return [clamp(x, -EDGE, EDGE), clamp(z, -EDGE, EDGE)];
};
const SOLIDT = ['fence', 'lamp', 'rock', 'log', 'fire', 'tent', 'b', 'occ', ...NEWB];
const turn = (a, b, k) => {
  let d = (b - a + PI) % (2 * PI);
  if (d < 0) d += 2 * PI;
  return a + (d - PI) * k;
};
let envH = -9,
  envS = -1,
  envW = 0;
const cp = V(),
  cl = V(0, 1, 0),
  tip = V();
let tt = 0,
  growT = 0,
  saveT = 0,
  lastCtx = '',
  camInit = false,
  slowT = 0,
  curW = '', // tên chỗ đang hiện trên nhãn
  curB = -1;
/* ---------- thú cưng, dân làng, quạ: cập nhật mỗi khung hình ---------- */
/** Chỗ thú cưng trông vườn: trước nhà thú cưng nếu đã xây, không thì sân nhà. */
function budHome() {
  const e = Object.entries(G.tiles).find(([, t]) => t.t == 'nhacho');
  if (!e) return [HOUSE[0] + 3, HOUSE[1] + 8];
  const [i, j] = e[0].split(',').map(Number),
    a = rAng(e[1]);
  return [i * T + sin(a) * 1.2, j * T + cos(a) * 1.2];
}
function buddyAI(p, dme) {
  p.run = 0;
  if (p.bud.mode == 'theo') {
    if (dme > 45 && !me.swim) {
      p.x = me.x - sin(me.ry) * 2;
      p.z = me.z - cos(me.ry) * 2;
    }
    const bx = me.x - sin(me.ry) * 1.6 + cos(me.ry) * 0.7,
      bz = me.z - cos(me.ry) * 1.6 - sin(me.ry) * 0.7,
      d = hypot(bx - p.x, bz - p.z);
    if (d > 1.1) {
      p.tx = bx;
      p.tz = bz;
      p.w = -1;
      p.run = min(7, 1.2 + d * 1.4);
    }
    return;
  }
  p.home = budHome();
  p.rad = 6;
  const c = crows.find((c) => c.st == 'peck' && hypot(c.x - p.home[0], c.z - p.home[1]) < 45);
  if (c) {
    p.tx = c.x;
    p.tz = c.z;
    p.w = -1;
    p.run = 4.5;
  } else if (hypot(p.x - p.home[0], p.z - p.home[1]) > 30) {
    p.x = p.home[0];
    p.z = p.home[1];
  }
}
/** Lưới đi lại của một làng, ô GS mét: 1 là vướng (nhà, rào, khóm tre, nước). Dựng một lần, lúc có người cần tìm đường.
 * Ô 0,5 m: hàng rào mảnh nào cũng chặn trúng tâm ô, còn khe cổng 2 m vẫn hở ít nhất hai ô. */
const GS = 0.5;
function vGrid(V) {
  if (V.grid) return V.grid;
  const [x0, x1, z0, z1] = V.box,
    W = Math.ceil((x1 - x0) / GS),
    D = Math.ceil((z1 - z0) / GS),
    b = new Uint8Array(W * D);
  for (let j = 0; j < D; j++)
    for (let i = 0; i < W; i++) {
      const x = x0 + (i + 0.5) * GS,
        z = z0 + (j + 0.5) * GS,
        [cx, cz] = villageCol(x, z, 0.3),
        [px, pz] = pushOut(x, z, 0.3);
      b[j * W + i] = WL - H(x, z) > 0.05 || hypot(cx - x, cz - z) > 0.01 || hypot(px - x, pz - z) > 0.01 ? 1 : 0;
    }
  return (V.grid = { x0, z0, W, D, b });
}
/** Tìm đường A* trên lưới làng từ (ax, az) tới (bx, bz); trả về các điểm rẽ, điểm cuối là đích. */
function route(V, ax, az, bx, bz) {
  const { x0, z0, W, D, b } = vGrid(V),
    cell = (x, z) => clamp(floor((z - z0) / GS), 0, D - 1) * W + clamp(floor((x - x0) / GS), 0, W - 1),
    s = cell(ax, az),
    t = cell(bx, bz),
    tx = t % W,
    tz = floor(t / W),
    hh = (k) => hypot((k % W) - tx, floor(k / W) - tz),
    g = new Float32Array(W * D).fill(1e9),
    from = new Int32Array(W * D).fill(-1),
    heap = [[hh(s), s]];
  g[s] = 0;
  // đống nhị phân nhỏ: lấy ô có f = g + h bé nhất
  const push = (n) => {
      heap.push(n);
      for (let i = heap.length - 1; i > 0; ) {
        const p = (i - 1) >> 1;
        if (heap[p][0] <= heap[i][0]) break;
        [heap[p], heap[i]] = [heap[i], heap[p]];
        i = p;
      }
    },
    pop = () => {
      const top = heap[0],
        last = heap.pop();
      if (heap.length) {
        heap[0] = last;
        for (let i = 0; ; ) {
          const l = 2 * i + 1,
            r = l + 1;
          let m = i;
          if (l < heap.length && heap[l][0] < heap[m][0]) m = l;
          if (r < heap.length && heap[r][0] < heap[m][0]) m = r;
          if (m == i) break;
          [heap[m], heap[i]] = [heap[i], heap[m]];
          i = m;
        }
      }
      return top;
    };
  let found = false;
  while (heap.length) {
    const [, k] = pop();
    if (k == t) {
      found = true;
      break;
    }
    const i = k % W,
      j = floor(k / W);
    for (let dj = -1; dj <= 1; dj++)
      for (let di = -1; di <= 1; di++) {
        const ni = i + di,
          nj = j + dj,
          n = nj * W + ni;
        if ((!di && !dj) || ni < 0 || nj < 0 || ni >= W || nj >= D) continue;
        if (b[n] && n != t) continue;
        if (di && dj && (b[j * W + ni] || b[nj * W + i])) continue; // không lách chéo qua góc
        const c = g[k] + (di && dj ? 1.414 : 1);
        if (c < g[n]) {
          g[n] = c;
          from[n] = k;
          push([c + hh(n), n]);
        }
      }
  }
  if (!found) return [[bx, bz]];
  const P = [];
  for (let k = t; k != s && k >= 0; k = from[k]) P.push(k);
  P.reverse();
  // kéo dây: bỏ điểm giữa khi nhìn thẳng thấy điểm sau
  const pt = (k) => [x0 + ((k % W) + 0.5) * GS, z0 + (floor(k / W) + 0.5) * GS],
    clear = (p, q) => {
      const L = hypot(q[0] - p[0], q[1] - p[1]);
      for (let u = 0.2; u < L; u += 0.2) if (b[cell(p[0] + ((q[0] - p[0]) * u) / L, p[1] + ((q[1] - p[1]) * u) / L)]) return false;
      return true;
    },
    out = [];
  let cur = [ax, az];
  for (let i = 0; i < P.length; i++) {
    const nx = i + 1 < P.length ? pt(P[i + 1]) : [bx, bz];
    if (!clear(cur, nx)) out.push((cur = pt(P[i])));
  }
  out.push([bx, bz]);
  return out;
}
/* Dấu trên đầu dân làng: 1 là "!" (muốn nhờ), 2 là "✓" (đồ, tin tức đã đủ để giao) */
const signM = [
  ['!', '#e86a00'],
  ['✓', '#1f8a3a'],
].map(([t, c]) => {
  const cv = document.createElement('canvas');
  cv.width = cv.height = 96;
  const g = cv.getContext('2d');
  g.beginPath();
  g.arc(48, 48, 40, 0, 7);
  g.fillStyle = c;
  g.fill();
  g.lineWidth = 7;
  g.strokeStyle = '#fff';
  g.stroke();
  g.fillStyle = '#fff';
  g.font = "900 58px 'Baloo 2','Segoe UI',sans-serif";
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillText(t, 48, 52);
  const tx = new T3.CanvasTexture(cv);
  tx.colorSpace = T3.SRGBColorSpace;
  return new T3.SpriteMaterial({ map: tx, depthWrite: false, transparent: true });
});
function sign(f, d) {
  if (!f.mark) {
    if (f.sg) f.sg.visible = false;
    return;
  }
  if (!f.sg) scene.add((f.sg = new T3.Sprite(signM[0])));
  f.sg.material = signM[f.mark - 1];
  f.sg.visible = true;
  f.sg.scale.setScalar(clamp(0.34 + d * 0.012, 0.36, 0.8));
  f.sg.position.set(f.x, f.m.root.position.y + 1.62 + sin(tt * 3 + f.home[0]) * 0.05 + f.sg.scale.y * 0.5, f.z);
}
/** Đi theo đường đã tìm tới (tx, tz), vướng thì lách; trả về tốc độ đã đi. */
function walkTo(f, dt, d) {
  const dd = hypot(f.tx - f.x, f.tz - f.z);
  if (dd < 0.25) {
    f.stuck = 0;
    return 0;
  }
  if (!f.path) ((f.path = route(f.V, f.x, f.z, f.tx, f.tz)), (f.pi = 0));
  let [wx, wz] = f.path[f.pi];
  if (f.pi < f.path.length - 1 && hypot(wx - f.x, wz - f.z) < 0.5) [wx, wz] = f.path[++f.pi];
  const ld = hypot(wx - f.x, wz - f.z),
    spd = dd > 8 ? 2.6 : dd > 3 ? 1.8 : 1.2, // xa thì rảo bước: một giờ trong game chỉ 10 giây
    want = atan2(wx - f.x, wz - f.z),
    step = min(spd * dt, ld),
    tryDir = (r) => {
      const [nx, nz] = bump2(f.x + sin(r) * step, f.z + cos(r) * step, 0.3);
      return WL - H(nx, nz) > 0.05 || hypot(nx - f.x, nz - f.z) < step * 0.5 ? null : [nx, nz];
    };
  let r = want,
    p = null;
  for (const o of [0, 0.6, -0.6, 1.2, -1.2])
    if ((p = tryDir(want + o))) {
      r = want + o;
      break;
    }
  // kẹt (hoặc đi mãi không gần thêm): người chơi không đứng gần thì đến nơi luôn
  if (p && dd < (f.best ?? 1e9) - 0.5) ((f.best = dd), (f.since = 0));
  else f.since = (f.since || 0) + dt;
  if (!p || f.since > 4) {
    f.stuck = (f.stuck || 0) + dt;
    if ((f.since > 4 && d > 14) || f.since > 10) {
      f.x = f.tx;
      f.z = f.tz;
      f.since = 0;
    }
    if (!p) return 0;
  }
  f.x = p[0];
  f.z = p[1];
  f.ry = turn(f.ry, r, 1 - Math.exp(-dt * 6));
  return spd;
}
// dựng sẵn lưới tìm đường lúc tải (vài chục ms mỗi làng) để vào làng không bị khựng
blockStalls(true); // dân làng luôn tránh chỗ bày sạp
for (const V of VILLAGES) vGrid(V);
blockStalls(false);
/** Dáng làm việc khi đã đến nơi; k từ 0 tới 1 để chuyển dáng êm. */
function folkPose(f, k, t) {
  const m = f.m,
    P = f.s && f.s.pose;
  m.body.rotation.x = 0;
  m.body.position.z = 0;
  m.aL.rotation.z = m.aR.rotation.z = 0;
  m.hold.rotation.x = 0.5;
  for (const c of m.hold.children) c.visible = k > 0.5 && c.name == (P == 'hoe' ? 'hoe' : P == 'fish' ? 'rod' : '');
  if (!P || k < 0.01) return 0;
  let fwd = 0;
  if (P == 'bend') {
    // cấy lúa: cúi người, hai tay thay nhau cắm mạ
    m.body.rotation.x = 0.6 * k;
    m.body.position.z = -0.1 * k;
    m.body.position.y -= 0.03 * k;
    m.lL.rotation.x = m.lR.rotation.x = -0.6 * k;
    m.aL.rotation.x = (-1 + sin(t * 2.6) * 0.4) * k;
    m.aR.rotation.x = (-1 - sin(t * 2.6) * 0.4) * k;
  } else if (P == 'hoe') {
    const u = (t * 0.9) % 1,
      a = u < 0.45 ? lerp(-0.2, -2.6, u / 0.45) : lerp(-2.6, -0.35, sm(0.45, 0.68, u));
    m.aR.rotation.x = a * k;
    m.aL.rotation.x = a * 0.6 * k;
    m.body.rotation.x = (u < 0.45 ? -0.1 : 0.25 * sin(min(1, (u - 0.45) / 0.55) * PI)) * k;
  } else if (P == 'crouch') {
    m.body.position.y -= 0.1 * k;
    m.body.rotation.x = 0.3 * k;
    m.lL.rotation.x = m.lR.rotation.x = -1 * k;
    m.aL.rotation.x = (-0.8 + sin(t * 2) * 0.2) * k;
    m.aR.rotation.x = (-0.8 - sin(t * 2) * 0.2) * k;
  } else if (P == 'feed') {
    m.aR.rotation.x = (-1.1 + sin(t * 5) * 0.3) * k;
    m.aR.rotation.z = -0.25 * k;
    m.aL.rotation.x = -0.5 * k;
  } else if (P == 'reach') {
    m.aL.rotation.x = (-2.5 + sin(t * 1.8) * 0.15) * k;
    m.aR.rotation.x = (-2.5 - sin(t * 1.8) * 0.15) * k;
    m.head.rotation.x -= 0.35 * k;
  } else if (P == 'fish' || P == 'sit') {
    // ngồi: thả chân ra trước; câu cá thì nhích ra mép cầu
    m.body.position.y -= 0.18 * k;
    m.lL.rotation.x = m.lR.rotation.x = -1.45 * k;
    if (P == 'fish') {
      m.aR.rotation.x = (-0.9 + sin(t * 0.9) * 0.04) * k;
      m.aL.rotation.x = -0.5 * k;
      fwd = 0.35 * k;
    } else m.aL.rotation.x = m.aR.rotation.x = -0.4 * k;
  } else if (P == 'chat') {
    m.aR.rotation.x = -(0.3 + 0.5 * max(0, sin(t * 1.7))) * k;
    m.head.rotation.x += sin(t * 3) * 0.06 * k;
  } else if (P == 'idle') m.head.rotation.y += sin(t * 0.4) * 0.5 * k;
  return fwd;
}
function stepFolk(dt, pv_) {
  const late = G.h < 6 || G.h > 21;
  market.step(me.x, me.z);
  for (const f of folk) {
    if (f.w < 50) toMarket(f);
    const d = hypot(me.x - f.x, me.z - f.z),
      m = f.m,
      sched = f.V && f.w < 50; // test có thể đóng băng dân làng bằng w = 99
    if (sched) {
      const [slot, s] = plan(f);
      if (s !== f.s) {
        f.s = s;
        [f.tx, f.tz] = goal(f, s);
        f.path = null; // tìm đường lại khi bắt đầu đi
        f.best = null;
        f.since = 0;
      }
      f.slot = slot;
      if (d > 50) ((f.x = f.tx), (f.z = f.tz)); // ở xa người chơi: đến nơi ngay, khỏi đi bộ
      f.arr = hypot(f.tx - f.x, f.tz - f.z) < 0.25;
    }
    m.root.visible = d < 90 && !(sched && f.slot == 'ngu' && f.arr);
    if (!m.root.visible) {
      if (f.sg) f.sg.visible = false;
      continue;
    }
    let spd = 0;
    f.face -= dt;
    const greet = f.face > 0 || (d < 2.4 && pv_ < 0.5 && !late && (!sched || f.arr)); // đang đi đường thì không dừng lại chào
    if (greet) f.ry = turn(f.ry, atan2(me.x - f.x, me.z - f.z), 1 - Math.exp(-dt * 6));
    else if (sched) {
      spd = walkTo(f, dt, d);
      // đến nơi: quay về hướng của chỗ làm, nói chuyện thì quay vào nhau
      if (!spd && f.arr) f.ry = turn(f.ry, f.s.pose == 'chat' ? atan2(f.s.x - f.x, f.s.z - f.z) : f.s.ry, 1 - Math.exp(-dt * 4));
    } else {
      f.w -= dt;
      const dx = f.tx - f.x,
        dz = f.tz - f.z,
        dd = hypot(dx, dz);
      if (dd > 0.2 && f.w < 0) {
        f.ry = turn(f.ry, atan2(dx, dz), 1 - Math.exp(-dt * 5));
        spd = 1.1;
        const [nx, nz] = bump2(f.x + sin(f.ry) * spd * dt, f.z + cos(f.ry) * spd * dt, 0.3);
        if (WL - H(nx, nz) > 0.05 || hypot(nx - f.x, nz - f.z) < spd * dt * 0.3) {
          f.w = 2;
          f.tx = f.x;
          f.tz = f.z;
          spd = 0;
        } else {
          f.x = nx;
          f.z = nz;
        }
      } else if (f.w < -0.5) {
        f.w = rr(2, 7);
        const a = rr(0, 6.3),
          q = late ? 0 : rr(0, 4.5);
        f.tx = f.home[0] + cos(a) * q;
        f.tz = f.home[1] + sin(a) * q;
      }
    }
    if (d < 0.65 && d > 0.01 && !me.ride && !me.sit) {
      me.x = f.x + ((me.x - f.x) / d) * 0.65;
      me.z = f.z + ((me.z - f.z) / d) * 0.65;
    }
    f.ph += dt * spd * 7;
    const w = min(1, spd),
      q = sin(f.ph);
    m.lL.rotation.x = q * 0.8 * w;
    m.lR.rotation.x = -q * 0.8 * w;
    m.aL.rotation.x = -q * 0.6 * w;
    m.aR.rotation.x = q * 0.6 * w;
    m.body.position.y = abs(cos(f.ph)) * 0.05 * w + sin(tt * 2 + f.home[0]) * 0.006;
    m.head.rotation.set(sin(tt * 1.3 + f.home[1]) * 0.04, f.face > 0 ? 0 : sin(tt * 0.5 + f.home[0]) * 0.18, 0);
    f.pw = lerp(f.pw || 0, sched && f.arr && !spd && !greet ? 1 : 0, 1 - Math.exp(-dt * 4));
    const fwd = folkPose(f, f.pw, tt + f.home[0]);
    if (f.face > 0 && f.face < 3.4) m.aR.rotation.z = -0.4 - abs(sin(tt * 6)) * 0.6; // vẫy tay chào
    m.tail.rotation.y = sin(tt * 3 + f.x) * 0.3;
    m.root.position.set(f.x + sin(f.ry) * fwd, H(f.x, f.z) + ((f.s && f.arr && f.s.up) || 0), f.z + cos(f.ry) * fwd);
    m.root.rotation.y = f.ry;
    // dấu trên đầu: ! đang muốn nhờ, vàng sáng là giao được rồi
    if (tt - (f.mt || -9) > 0.5) ((f.mt = tt), (f.mark = d < 45 && G.vil[f.v.id] ? favor.mark(f.v.id) : 0));
    sign(f, d);
  }
}
function stepCrows(dt, go) {
  crowT -= dt;
  if (go && crowT < 0) {
    crowT = rr(18, 40);
    if (G.h > 6.5 && G.h < 18 && crows.length < 3) {
      const bus = Object.keys(G.tiles)
        .filter((k) => G.tiles[k].t == 'bu')
        .map((k) => k.split(',').map((v) => v * T));
      const cand = Object.keys(G.tiles).filter((k) => {
        const t = G.tiles[k];
        if (!t.c || t.g < 0.15 || crows.some((c) => c.k == k)) return false;
        const [x, z] = k.split(',').map((v) => v * T);
        return hypot(x - me.x, z - me.z) < 70 && !bus.some((b) => hypot(b[0] - x, b[1] - z) < 8);
      });
      const o = crowPool.find((c) => !c.busy);
      if (cand.length && o) {
        const k = cand[floor(Math.random() * cand.length)],
          [x, z] = k.split(',').map((v) => v * T),
          y = H(x, z) + 0.12,
          a = rr(0, 6.3);
        o.busy = true;
        o.root.visible = true;
        crows.push({ o, k, st: 'in', t: 0, x, y, z, tx: x, ty: y, tz: z, sx: x + cos(a) * 26, sy: y + 14, sz: z + sin(a) * 26 });
      }
    }
  }
  for (let i = crows.length - 1; i >= 0; i--) {
    const c = crows[i],
      r = c.o.root;
    c.t += dt;
    let fly = true;
    if (c.st == 'in' || c.st == 'out') {
      const u = min(1, c.t / 2.6),
        e = c.st == 'in' ? sm(0, 1, u) : u * u;
      r.position.set(lerp(c.sx, c.tx, e), lerp(c.sy, c.ty, e) + sin(u * PI) * 1.5, lerp(c.sz, c.tz, e));
      r.rotation.set(0, atan2(c.tx - c.sx, c.tz - c.sz), 0);
      if (u >= 1) {
        if (c.st == 'in') {
          c.st = 'peck';
          c.t = 0;
        } else {
          c.o.busy = false;
          r.visible = false;
          crows.splice(i, 1);
          continue;
        }
      }
    } else {
      fly = false;
      r.position.set(c.x, c.y, c.z);
      r.rotation.x = max(0, sin(tt * 7 + i)) * 0.5;
      const t = G.tiles[c.k],
        guard = buddies.some((b) => b.bud.mode == 'trong' && b.root.visible && hypot(b.x - c.x, b.z - c.z) < 1.4),
        shoo = (!me.swim && hypot(me.x - c.x, me.z - c.z) < 2.8) || guard;
      const away = (msg) => {
        c.st = 'out';
        c.t = 0;
        [c.sx, c.sy, c.sz] = [c.x, c.y, c.z];
        const a = rr(0, 6.3);
        [c.tx, c.ty, c.tz] = [c.x + cos(a) * 30, c.y + 16, c.z + sin(a) * 30];
        if (msg) float(c.x, c.y + 0.8, c.z, msg);
      };
      if (!t || !t.c) away();
      else if (shoo) {
        away(guard ? 'Gâu gâu!' : 'Xùy!');
        SFX.pop();
        bump('crow');
      } else if (c.t > 22) {
        t.g = max(0, t.g - 0.35);
        draw(c.k);
        away(hypot(me.x - c.x, me.z - c.z) < 40 ? 'Quạ ăn mất...' : '');
      }
    }
    const fl = fly ? sin(tt * 28) * 0.9 : 0.1;
    c.o.wL.rotation.z = fl;
    c.o.wR.rotation.z = -fl;
  }
}
/*
 * Cửa: không có nút bấm. Nhà sàn: lên hiên tới gần thì hai cánh cửa tự mở, bước qua là vào.
 * Nhà tự xây: đi thẳng vào cửa trước. Trong nhà: đi ra ô cửa là ra ngoài.
 */
let doorOpen = 0,
  doorCD = 0;
const walking = (dx, dz) => hypot(me.vx, me.vz) > 0.6 && (me.vx * dx + me.vz * dz) / hypot(me.vx, me.vz) > 0.55;
function doors(dt) {
  doorCD -= dt;
  const lx = me.x - HOUSE[0],
    lz = me.z - HOUSE[1],
    want = !inside && !yard && me.up && abs(lx) < 1.6 && lz < 3.6 ? 1 : 0;
  if (want && doorOpen < 0.05 && doorCD < 0.5) SFX.door();
  doorOpen += (want - doorOpen) * (1 - Math.exp(-dt * 6));
  houseDoor[0].rotation.y = -doorOpen * 1.65;
  houseDoor[1].rotation.y = doorOpen * 1.65;
  if (doorCD > 0 || !playing || modal() || sleeping) return;
  if (inside && inside.cave) {
    if (inRoom()[1] > DZ + 0.3) leaveCave();
    return;
  }
  if (inside) {
    // bước qua ô cửa ra ngoài: tháo phòng, hiện lại mái, người chơi đứng ngay ngoài cửa
    if (inRoom()[1] > inside.d / 2 + 0.45) {
      const home = inside.key == 'home';
      leaveRoom();
      if (home) {
        me.up = true;
        me.fy = DECK;
      }
    }
    return;
  }
  if (!yard && me.up && doorOpen > 0.6 && abs(lx) < 0.5 && lz < 2.3) {
    enterHouse('home');
    return;
  }
  if (!yard)
    for (const M of CAVEM) {
      if (abs(me.x - M.x) > 3 || abs(me.z - M.z) > 3) continue;
      const [mx, mz] = mouthAt(0.8, M);
      if (hypot(me.x - mx, me.z - mz) > 0.95 || !walking(-sin(M.a), -cos(M.a))) continue;
      if (!me.ride && !held) return enterCave(0, null, M.k);
      doorCD = 4;
      toast(me.ride ? 'Trâu không chui vào hang được' : 'Đặt bạn thú xuống đã nhé', me.ride ? 'Xuống trâu rồi đi bộ vào' : 'Trong hang tối lắm', IC.pha);
    }
  if (me.up || me.ride || me.swim || yard) return; // nhà trong vườn bạn chỉ ngắm bên ngoài
  // nhà tự xây: cửa ở giữa mặt trước của chân đế
  const k0 = tk(me.x, me.z),
    [i0, j0] = k0.split(',').map(Number);
  for (let a = -3; a <= 3; a++)
    for (let b = -3; b <= 3; b++) {
      const bt = buildAt(i0 + a + ',' + (j0 + b));
      if (!bt || !BUILD[bt.b] || !BUILD[bt.b].house) continue;
      const t = bt.t,
        [i, j] = bt.k.split(',').map(Number),
        an = rAng(t),
        half = ((t.r % 2 ? t.w : t.d) * T) / 2,
        cx = (i + (t.w - 1) / 2) * T + sin(an) * half,
        cz = (j + (t.d - 1) / 2) * T + cos(an) * half;
      if (hypot(me.x - cx, me.z - cz) < 0.8 && walking(-sin(an), -cos(an))) {
        SFX.door();
        enterHouse(bt.k, [0, BUILD[t.b].d * T * 0.5 - 0.5]);
        return;
      }
    }
}
/* ---------- hang pha lê (cave.js) và các hầm mỏ (mines.js) ---------- */
const CAVEM = [{ ...MOUTH, k: 'hang', n: 'Hang Pha Lê' }, ...MINES], // mọi cửa hang
  cavs = { hang: HANG };
/** Hang theo khóa; tính chỗ các mỏ quặng ở lần đầu cần tới. */
const cavOf = (k) => (cavs[k] ||= makeMine(MINES.find((q) => q.k == k)));
let cav = null; // hang đang ở trong, cav.o là phần hình (dựng khi vào lần đầu)
/** Phần lưu của hang: mỏ nào lấy ngày nào, đã mở rương chưa. */
const cavS = (k = cav.key) => (k == 'hang' ? G.cave : (G.mines[k] ||= {}));
const CAVEBACK = 3; // sau chừng này ngày pha lê, nấm, quặng mọc lại
/** Điểm ngoài trời cách cửa hang d mét về phía trước. */
function mouthAt(d, M = cav.mouth) {
  return [M.x + sin(M.a) * d, M.z + cos(M.a) * d];
}
/** Màn hình tối đi, làm f, rồi sáng lại. now: làm luôn. */
function fadeTo(now, f) {
  if (now) return f();
  sleeping = true; // khóa phím trong lúc chuyển
  $('#fade').textContent = '';
  $('#fade').style.opacity = 1;
  SFX.door();
  setTimeout(() => {
    f();
    sleeping = false;
    $('#fade').style.opacity = 0;
  }, 650);
}
/** Vào hang. now: vào ngay, không chờ màn tối. at: chỗ đứng trong hang (bỏ trống thì ở cửa). */
function enterCave(now, at, key = 'hang') {
  if (inside || !playing || sleeping || yard) return;
  if (build || ghep) endBuild();
  if (furnish) endFurn();
  stopFish();
  fadeTo(now, () => {
    cav = cavOf(key);
    if (!cav.o) scene.add((cav.o = cav.build()).g);
    cav.o.g.visible = true;
    inside = { key: cav.key, cave: 1, cx: cav.CC.x, cz: cav.CC.z, a: cav.CA, y: CY, w: 40, d: DZ * 2, R: { g: cav.o.g, walls: [], door: [0, DZ] }, items: [] };
    const S = cavS();
    for (const n of cav.NODES) {
      n.on = n.k == 'ruong' ? !S.ruong : G.day - ((S.n ||= {})[n.id] ?? -9) >= CAVEBACK;
      n.hit = 0;
    }
    [me.x, me.z] = toW(...(at || [0, DZ - 1.8]));
    me.up = me.on = false;
    me.fy = me.jy = me.vx = me.vz = 0;
    me.ry = cav.CA + PI;
    yaw = cav.CA;
    pitch = 0.36;
    camInit = false;
    doorCD = 0.8;
    lastCtx = '';
    $('#where').textContent = cav.name;
    if (!S.seen) {
      S.seen = 1;
      setTimeout(() => toast('Tìm ra chỗ bí mật!', cav.name, IC.pha), 700);
      SFX.big();
    }
    bump('cave');
  });
}
/** Ra khỏi hang, đứng trước cửa. */
function leaveCave(now) {
  if (!inside || !inside.cave) return;
  stopFish();
  fadeTo(now, () => {
    leaveRoom();
    [me.x, me.z] = mouthAt(3.4);
    me.base = H(me.x, me.z);
    me.vx = me.vz = 0;
    me.ry = cav.mouth.a;
    yaw = cav.mouth.a + PI;
    pitch = 0.36;
    camInit = false;
  });
}
let snowKeep = null;
/** Ánh sáng trong hang: tắt nắng, trời mù tối, thắp đèn theo pha lê. Gọi cuối step(); đầu step() sau trả lại tuyết. */
function caveLight() {
  snowKeep = U.snow.value;
  U.snow.value = 0;
  U.sc.value.setScalar(0);
  sun.intensity = 0;
  hemi.intensity = cav.amb || 0.62;
  hemi.color.set(cav.sky);
  hemi.groundColor.set(cav.gnd);
  scene.fog.color.set(cav.fog);
  scene.fog.near = 16;
  scene.fog.far = 60;
  post.grade.uniforms.night.value = 0.25;
  const [px, pz] = inRoom(),
    L = [...cav.lamp].sort((a, b) => hypot(a[0] - px, a[2] - pz) - hypot(b[0] - px, b[2] - pz));
  PL.forEach((l, i) => {
    const q = L[i],
      [x, z] = toW(q[0], q[2]);
    l.color.set(q[3]);
    l.distance = 15;
    l.position.set(x, CY + q[1], z);
    l.intensity = (q[3] == 0xfff0cc ? 26 : 17) * (1 + sin(tt * 1.3 + i) * 0.06);
  });
  roomL.position.set(me.x + sin(yaw) * 1.2, me.y + 3.1, me.z + cos(yaw) * 1.2); // đèn đi theo mình, ấm và nhỏ; đặt cao kẻo nón bị cháy sáng
  roomL.intensity = 7;
}
/** Chỗ thả câu trong hồ ngầm, hoặc null. */
function caveCast() {
  const [x, z] = inRoom();
  for (const d of [3, 2.3, 1.7]) {
    const a = x + sin(ryIn()) * d,
      b = z + cos(ryIn()) * d;
    if (!cav.LAKE.lava && hypot(a - cav.LAKE.x, b - cav.LAKE.z) < cav.LAKE.r - 0.6) {
      const [wx, wz] = toW(a, b);
      return { x: wx, z: wz, y: CY - 0.1, area: -9 };
    }
  }
  return null;
}
function ctxCave() {
  if (me.fish) return me.fish.ph == 'bite' ? { n: 'Giật cần!', f: reel } : { n: 'Thu cần', f: stopFish };
  const [x, z] = inRoom(),
    px = x + sin(ryIn()) * 0.7,
    pz = z + cos(ryIn()) * 0.7,
    it = sel >= 0 ? ITEMS[sel].k : null;
  if (cav.key == 'hang' && hypot(SAOLA.x - x, SAOLA.z - z) < 2.3) return { n: 'Vuốt ve sao la', f: petSaola };
  const far = (q) => hypot(q.x - px, q.z - pz),
    n = cav.NODES.filter((q) => q.on && far(q) < (q.solid || 0.2) + 0.75).sort((a, b) => far(a) - far(b))[0];
  if (n) {
    if (n.k == 'nam') return { n: 'Hái nấm sáng', f: () => swing(() => gatherCave(n)) };
    if (n.k == 'ruong') return { n: 'Mở rương cổ', f: () => swing(() => gatherCave(n)) };
    const nm = n.k == 'pha' ? 'pha lê' : ORES[n.k].n.toLowerCase(),
      lv = cav.key == 'hang' || !ORES[n.k] ? 0 : ORES[n.k].lv,
      need = hitsOf('pick', 3);
    if (it != 'pick') return { n: `Cần cuốc chim (số 4) để đập ${nm}`, f: () => SFX.no() };
    if (G.tool.pick < lv) return tooSoft(nm, lv);
    return {
      n: 'Đập ' + nm + (n.hit ? ` (${n.hit}/${need})` : ''),
      chop: 'hang:' + n.id,
      f: () => {
        swing(() => hitNode(n));
        me.act.chop = 'hang:' + n.id; // giữ E thì đập tiếp
      },
    };
  }
  if (it == 'rod') {
    const s = caveCast();
    return s ? { n: 'Thả câu', f: () => castLine(s) } : null;
  }
  if (it == 'can' && !cav.LAKE.lava && G.water < wmax() && hypot(cav.LAKE.x - px, cav.LAKE.z - pz) < cav.LAKE.r + 0.5) return { n: 'Múc nước hồ ngầm', f: fillWater };
  return null;
}
function hitNode(n) {
  if (!n.on) return;
  n.hit++;
  n.w = 1;
  const [x, z] = toW(n.x, n.z),
    last = n.hit >= hitsOf('pick', 3);
  burst(x, CY + 0.6, z, n.k == 'pha' ? tint(n).slice(1) : [...ORES[n.k].c, '#8d8880'], last ? 30 : 10, last ? 2.8 : 1.6);
  n.k == 'pha' || ORES[n.k].gem ? SFX.chime(n.hit) : SFX.dig();
  if (!last) return;
  n.on = false;
  (cavS().n ||= {})[n.id] = G.day;
  const c = (Math.random() < (n.k == 'pha' ? 0.35 : ORES[n.k].gem ? 0.2 : 0.8) ? 2 : 1) + plus('pick', 1);
  G.res[n.k] = (G.res[n.k] || 0) + c;
  float(x, CY + 1.4, z, `+${c} ${MATS[n.k].n.toLowerCase()}`);
  bump('mine');
  if (ORES[n.k]) bump('ore');
  ui();
}
function gatherCave(n) {
  if (!n.on) return;
  n.on = false;
  const [x, z] = toW(n.x, n.z);
  if (n.k == 'ruong') {
    cavS().ruong = 1;
    burst(x, CY + 0.7, z, ['#f6bd3a', '#fff3d9'], 40, 3);
    prize('Rương cổ trong hang', cav);
  } else {
    (cavS().n ||= {})[n.id] = G.day;
    G.prod.namsang = (G.prod.namsang || 0) + 1;
    burst(x, CY + 0.4, z, ['#2fc7a4', '#eafff8'], 14, 1.6);
    SFX.pop();
    float(x, CY + 1, z, '+1 nấm sáng');
  }
  ui();
}
/** Sao la trong hang: mỗi ngày vuốt ve lần đầu được một viên pha lê. */
function petSaola() {
  me.act = { t: 0, pet: 1, f() {} };
  const [x, z] = toW(SAOLA.x, SAOLA.z);
  me.ry = atan2(x - me.x, z - me.z);
  SAOLA.happy = 2.2;
  SFX.pet();
  for (let i = 0; i < 4; i++) setTimeout(() => float(x + (i - 1.5) * 0.3, CY + 2.1, z, heart), i * 150);
  favor.event('vuot');
  if (!G.cave.sao) {
    G.cave.sao = 1;
    setTimeout(() => toast('Bạn thú hiếm nhất thung lũng!', 'Sao la', heart), 500);
  }
  if (G.cave.pet != G.day) {
    G.cave.pet = G.day;
    G.res.pha = (G.res.pha || 0) + 1;
    setTimeout(() => say('Sao la dụi đầu, để lại 1 viên pha lê'), 900);
    ui();
  }
}
/** Trong nhà: ẩn tường nào chắn giữa máy quay và phòng, thắp đèn phòng. */
let fpOn = false; // góc nhìn thứ nhất đang dùng thật (không mở gùi, tủ đồ)
/** Trần ván gỗ cho phòng rộng w, sâu d; chỉ cần ở góc nhìn thứ nhất (máy quay sau lưng nhìn từ trên xuống nên phòng để hở). */
function ceiling(w, d) {
  const W = w + 0.3,
    n = Math.ceil(W / 0.34),
    pw = W / n,
    L = [];
  for (let i = 0; i < n; i++) L.push(part(box(pw - 0.015, 0.05, d + 0.3), i % 2 ? '#8a5d39' : '#9a6b43', [-W / 2 + pw * (i + 0.5), 0, 0], undefined, undefined, CLS.wood));
  for (const z of [-d / 4, d / 4]) L.push(part(box(W, 0.14, 0.16), '#6e4527', [0, -0.09, z], undefined, undefined, CLS.wood));
  L.push(part(box(W, 0.03, d + 0.3), '#3e2716', [0, 0.04, 0], undefined, undefined, CLS.wood)); // tấm lót sẫm phía trên: khe giữa ván thành rãnh tối, không lọt trời
  const m = mk(L);
  m.position.y = WALLH + 0.03;
  return m;
}
function roomView() {
  if (inside.cave) return;
  const [vx, vz] = toL(cp.x, cp.z),
    l = hypot(vx, vz) || 1;
  for (const w of inside.R.walls) {
    const show = fpOn || (w.n[0] * vx + w.n[1] * vz) / l < 0.3;
    w.o.visible = show;
    if (w.glow) w.glow.visible = show;
  }
  if (fpOn && !inside.R.ceil) inside.R.g.add((inside.R.ceil = ceiling(inside.w, inside.d)));
  if (inside.R.ceil) inside.R.ceil.visible = fpOn;
  roomL.position.set(inside.cx, inside.y + WALLH + (fpOn ? -0.3 : 0.9), inside.cz); // có trần thì đèn treo dưới trần
  roomL.intensity = 4 + night * 16;
}
function step(dt) {
  tt += dt;
  U.t.value = tt;
  if (snowKeep != null) {
    U.snow.value = snowKeep;
    snowKeep = null;
  }
  season(min(1, dt * 2.2));
  wet = lerp(wet, G.wx ? 1 : 0, min(1, dt * 0.8));
  const go = playing && !modal() && !sleeping;
  if (go) {
    G.h += dt / 10;
    if (G.h >= 24) {
      G.h -= 24;
      nextDay();
    }
    if (floor(G.h) != grewAt) regrow();
  }
  /* capy */
  let ix = 0,
    iz = 0;
  if (go && !me.sit) {
    ix = (keys.KeyD || keys.ArrowRight ? 1 : 0) - (keys.KeyA || keys.ArrowLeft ? 1 : 0) + joy[0];
    iz = (keys.KeyS || keys.ArrowDown ? 1 : 0) - (keys.KeyW || keys.ArrowUp ? 1 : 0) + joy[1];
  }
  const il = hypot(ix, iz);
  if (il > 1) {
    ix /= il;
    iz /= il;
  }
  const fsp = fight ? (fight.step(dt, tt, go), fight.sp()) : 1; // đang đánh, đang né thì đi chậm lại
  if (fight) fight.hold(go && sel == VK && !!(keys.KeyE || keys.Act) && foeFirst());
  if (me.fish && il > 0.2) stopFish();
  if ((me.act && !me.act.pet && !me.act.di && !me.ride) || me.fish) ix = iz = 0;
  const run = (keys.ShiftLeft || keys.ShiftRight || keys.Run) && (me.ride || me.swim || away() || !needs || needs.canRun()), // hết sức thì chỉ đi bộ được
    dep = inside || me.on ? -1 : depAt(me.x, me.z),
    sp = (me.ride ? (run ? 8.5 : 6) : run ? 6.2 : 4.2) * (me.swim ? (needs && needs.tired() ? 0.32 : 0.5) : dep > 0.2 && !me.ride ? 0.75 : 1) * fsp,
    wx = (cos(yaw) * ix + sin(yaw) * iz) * sp,
    wz = (-sin(yaw) * ix + cos(yaw) * iz) * sp,
    k = 1 - Math.exp(-dt * 11);
  if (!away()) {
    me.vx += (wx - me.vx) * k;
    me.vz += (wz - me.vz) * k;
  }
  const v = hypot(me.vx, me.vz);
  if (needs) needs.step(dt, go, { run: run && il > 0.2 && !me.ride && !me.swim && !me.sit && !away(), swim: me.swim && il > 0.2, v: away() ? 0 : il > 0.05 ? v : 0, rest: !!me.sit });
  if (il > 0.05 && !away() && !me.atk && !me.roll) me.ry = turn(me.ry, atan2(wx, wz), 1 - Math.exp(-dt * 12));
  const aw = !inside && away();
  if (aw) {
    // chèo thuyền, lặn, bay: travel.js lo chỗ đứng và độ cao
    me.jy = me.jv = 0;
    travel.move(dt, cos(yaw) * ix + sin(yaw) * iz, -sin(yaw) * ix + cos(yaw) * iz, run, go);
  } else if (fpv && !me.roll) me.ry = yaw + PI;
  const [dx0, dz0] = fight && !aw && !me.sit && !me.ride ? fight.drift(dt) : [0, 0]; // lộn né, lao tới, bị đẩy lùi
  if (!me.sit && !aw) {
    const [nx, nz] = inside ? roomBump(me.x + (me.vx + dx0) * dt, me.z + (me.vz + dz0) * dt, 0.3) : bump2(me.x + (me.vx + dx0) * dt, me.z + (me.vz + dz0) * dt, me.ride ? 0.75 : 0.34, me.jy > 0.3, true, me.ride ? null : { x: me.x, z: me.z, y: me.base + me.jy });
    // trâu không lội chỗ sâu
    if (hotAt(nx, nz) > hotAt(me.x, me.z)) {
      // dung nham: nóng quá, lùi lại
      me.vx *= -0.6;
      me.vz *= -0.6;
      if (tt - hotT > 2.5) {
        hotT = tt;
        say('Nóng quá!');
        SFX.no();
      }
    } else if (!(me.ride && wlAt(nx, nz) - H(nx, nz) > 0.5)) {
      me.x = nx;
      me.z = nz;
    }
  }
  const depth = inside || me.on ? -1 : depAt(me.x, me.z);
  me.swim = !away() && !me.ride && !me.sit && depth > 0.85 && !fordAt(me.x, me.z) && !inPond(me.x, me.z);
  if (me.swim && depth > 1.5 && biomeAt(me.x, me.z) == B.lake) bump('swim');
  me.ph += dt * (v * 2.5 + 0.001);
  const w = min(1, v / 3.5),
    s = sin(me.ph),
    hr = hero;
  hr.lL.rotation.set(s * 0.9 * w, 0, 0);
  hr.lR.rotation.set(-s * 0.9 * w, 0, 0);
  hr.aL.rotation.set(-s * 0.75 * w, 0, 0);
  hr.aR.rotation.set(s * 0.5 * w - 0.15, 0, 0);
  hr.body.position.y = abs(cos(me.ph)) * 0.07 * w + sin(tt * 2.2) * 0.008;
  hr.body.rotation.set(w * 0.1, 0, s * 0.035 * w);
  hr.head.rotation.set(sin(tt * 1.4) * 0.025 - w * 0.04, sin(tt * 0.6) * 0.1 * (1 - w), 0);
  hr.hold.visible = !me.ride && !me.sit && !me.swim && !held;
  hr.hold.rotation.x = 0.5;
  if (me.act) {
    const a = me.act;
    a.t += dt;
    const u = a.t / (0.46 * (a.spd || 1));
    if (a.pet) hr.aR.rotation.x = -1.9 + sin(tt * 14) * 0.25;
    else if (a.uong) {
      needs.pose(hr, a, min(1, u));
      if (u > 0.55 && !a.d) {
        a.d = 1;
        a.f();
      }
    } else {
      hr.aR.rotation.x = u < 0.45 ? lerp(-0.2, -2.7, u / 0.45) : lerp(-2.7, -0.35, sm(0.45, 0.68, u));
      hr.aL.rotation.x = hr.aR.rotation.x * 0.6;
      hr.body.rotation.x = u < 0.45 ? -0.12 : 0.28 * sin(min(1, (u - 0.45) / 0.55) * PI) + 0.02;
      if (u > 0.62 && !a.d) {
        a.d = 1;
        a.f();
      }
    }
    if (u >= (a.pet ? 1.9 : 1)) {
      me.act = null;
      needs.putBack(a);
      // giữ E khi chặt: vung tiếp vào đúng cây đó, cây đổ rồi thì dừng
      if (a.chop && keys.KeyE && !modal()) {
        const c = ctx();
        if (c && c.chop === a.chop) c.f();
      }
    }
  }
  // trên bậc thang, hiên nhà sàn: độ cao đi êm theo từng bậc
  if (!away() && !standOn(dt)) {
    const dk = inside ? null : deckAt(me.x, me.z);
    me.fy = lerp(me.fy || 0, inside ? 0 : dk != null ? dk - H(me.x, me.z) : stiltY(), 1 - Math.exp(-dt * 16));
    me.y = inside ? inside.y : H(me.x, me.z) + me.fy;
    if (!inside && fordAt(me.x, me.z)) me.y = max(me.y, WL + 0.08);
    me.base = me.y;
  }
  if (!away()) doors(dt);
  for (const s of spinners) s.rotation.z -= dt * (0.6 + G.wx * 0.8);
  for (const s of villageSpin) s.rotation.z -= dt * (0.6 + G.wx * 0.8);
  if (me.swim) {
    me.y = me.base = wlAt(me.x, me.z) - 0.62 + sin(tt * 2.2) * 0.03 + swell(me.x, me.z, tt);
    hr.aL.rotation.set(-1.4 + sin(tt * 4) * 0.6, 0, 0.3);
    hr.aR.rotation.set(-1.4 - sin(tt * 4) * 0.6, 0, -0.3);
    hr.lL.rotation.x = sin(tt * 5) * 0.5;
    hr.lR.rotation.x = -sin(tt * 5) * 0.5;
    hr.body.rotation.x = 0.35;
  }
  if (held) {
    hr.aL.rotation.set(-1.25, 0, 0.25);
    hr.aR.rotation.set(-1.25, 0, -0.25);
  }
  if (me.fish) {
    const f = me.fish;
    f.t += dt;
    hr.aR.rotation.x = -0.9 + (f.ph == 'bite' ? sin(tt * 30) * 0.08 : 0);
    if (f.ph == 'cast' && f.t > 0.5) {
      f.ph = 'wait';
      f.t = 0;
    } else if (f.ph == 'wait' && f.t > f.wait) {
      f.ph = 'bite';
      f.t = 0;
      SFX.pop();
      say('!');
    } else if (f.ph == 'bite' && f.t > 1.1) {
      f.ph = 'wait';
      f.t = 0;
      f.wait = rr(2, 5.5) * TIERS[G.tool.rod].fish;
      say('Cá chạy mất…');
      SFX.no();
    }
    bob.visible = fline.visible = f.ph != 'cast';
    bob.position.set(f.x, f.y + (f.ph == 'bite' ? -0.1 + sin(tt * 25) * 0.04 : sin(tt * 2.5) * 0.02), f.z);
  }
  if (me.ride) {
    // ngồi hẳn trên lưng trâu (RIDEY trong characters.js)
    me.y += RIDEY + abs(sin(me.ph * 0.5)) * 0.06 * w;
    // chân dạng sang hai bên ôm lấy lưng trâu (không duỗi ra trước như ngồi ghế)
    for (const [l, q] of [
      [hr.lL, -1],
      [hr.lR, 1],
    ])
      l.rotation.set(-0.35, 0, q * 1.2);
    hr.aL.rotation.set(-0.7, 0, 0);
    hr.aR.rotation.set(-0.7, 0, 0);
  }
  if (me.sit) {
    me.x = me.sit.x;
    me.z = me.sit.z;
    me.ry = me.sit.chair ? me.sit.ry : atan2(me.sit.fx - me.x, me.sit.fz - me.z);
    me.y = (me.sit.by ?? (inside ? inside.y : H(me.x, me.z))) + me.sit.y;
    hr.lL.rotation.x = hr.lR.rotation.x = -1.35;
    hr.aL.rotation.x = hr.aR.rotation.x = -1.15 + sin(tt * 1.7) * 0.05;
  }
  /* nhảy */
  if (me.jy > 0) {
    if (me.sit || me.ride || me.swim) me.jy = me.jv = 0;
    else {
      me.jv -= 17 * dt;
      me.jy += me.jv * dt;
      if (me.jy <= 0) {
        me.jy = me.jv = 0;
        me.land = 0.16;
        SFX.land();
      } else {
        // trên không: giơ tay, co chân
        const up = me.jv > 0 ? 1 : 0.6;
        hr.aL.rotation.set(-2.3 * up, 0, 0.35);
        hr.aR.rotation.set(-2.3 * up, 0, -0.35);
        hr.lL.rotation.set(-0.7, 0, 0);
        hr.lR.rotation.set(0.35, 0, 0);
        hr.body.rotation.x = -0.08;
      }
    }
  }
  if (me.atk || me.roll || me.down) me.em = null;
  if (me.em && !emote(hr, me.em, dt, v, !!(me.act || me.swim || me.fish || held || me.jy > 0), !!(me.ride || me.sit || away()))) me.em = null;
  if (!inside && away()) travel.pose(dt, tt);
  else if (hr.root.rotation.x || hr.root.rotation.z) travel.clear();
  hr.body.position.z = 0; // lộn né xong thì trả thân về giữa
  if (fight) fight.pose(hr, dt);
  me.y += me.jy;
  me.land = max(0, me.land - dt);
  const sq = me.land > 0 ? sin((me.land / 0.16) * PI) * 0.14 : 0;
  hr.root.scale.set(1 + sq * 0.6, 1 - sq, 1 + sq * 0.6);
  hr.root.position.set(me.x, me.y, me.z);
  hr.root.rotation.y = me.ry;
  U.pl.value.set(me.x, me.y, me.z);
  if (me.fish && bob.visible) {
    hr.root.updateMatrixWorld(true);
    const rod = hr.hold.getObjectByName('rod');
    tip.set(0, 1.6, 0.7);
    rod.localToWorld(tip);
    const p = lineG.attributes.position.array;
    p.set([tip.x, tip.y, tip.z, bob.position.x, bob.position.y + 0.06, bob.position.z]);
    lineG.attributes.position.needsUpdate = true;
  }
  /* thú */
  for (const p of pets) {
    const dme = hypot(me.x - p.x, me.z - p.z);
    p.root.visible = (dme < 95 || !!p.held) && !(p == stray && G.adopt) && !(yard && (p.farm || (p.bud && p.bud.mode != 'theo')));
    if (!p.root.visible) continue;
    let spd = 0;
    if (p == bufA && me.ride) {
      p.x = me.x;
      p.z = me.z;
      p.ry = me.ry;
      spd = v;
    } else if (p.held) {
      p.x = me.x + sin(me.ry) * 0.3;
      p.z = me.z + cos(me.ry) * 0.3;
      p.ry = me.ry + PI / 2;
    } else {
      p.w -= dt;
      p.flee -= dt;
      if (p.wild && (run || me.ride) && dme < (p.kind == 'deer' ? 8 : 4.5) && p.happy <= 0 && p.flee <= 0) {
        const a = atan2(p.x - me.x, p.z - me.z);
        p.tx = p.x + sin(a) * 9;
        p.tz = p.z + cos(a) * 9;
        p.w = 0;
        p.flee = 1.6;
      }
      if (p.bud) buddyAI(p, dme);
      const dx = p.tx - p.x,
        dz = p.tz - p.z,
        d = hypot(dx, dz);
      if (d > 0.15 && p.w < 0) {
        const r = turn(p.ry, atan2(dx, dz), 1 - Math.exp(-dt * (p.flee > 0 || p.run ? 9 : 4)));
        p.ry = r;
        spd = p.run || p.sp * (p.flee > 0 ? 3.4 : 1);
        const ox = p.x,
          oz = p.z;
        let [nx, nz] = bump2(p.x + sin(r) * spd * dt, p.z + cos(r) * spd * dt, p.r * 0.8, false, false, p.bud && { x: p.x, z: p.z, y: p.gy ?? H(p.x, p.z) });
        if (WL - H(nx, nz) > 0.05 && !(p.bud && floorAt(nx, nz, (p.gy ?? -99) + STEP))) [nx, nz] = [ox, oz];
        p.x = nx;
        p.z = nz;
        if (hypot(p.x - ox, p.z - oz) < spd * dt * 0.3 || p.w < -9) {
          p.w = 2;
          p.tx = p.x;
          p.tz = p.z;
          p.flee = 0;
        }
      } else if (p.w < -0.5) {
        p.w = rr(1, 5);
        const a = rr(0, 6.3),
          q = rr(0, p.rad);
        p.tx = p.home[0] + cos(a) * q;
        p.tz = p.home[1] + sin(a) * q;
      }
      if (!me.ride && !me.swim && !p.bud) {
        const m = p.r * 0.8 + 0.34;
        if (dme < m && dme > 0.01) {
          me.x = p.x + ((me.x - p.x) / dme) * m;
          me.z = p.z + ((me.z - p.z) / dme) * m;
        }
      }
    }
    p.ph += dt * (spd * (p.kind == 'buf' || p.kind == 'trau' || p.kind == 'deer' || p.kind == 'bo' || p.kind == 'cuu' || p.kind == 'lon' ? 2.6 : p.kind == 'rab' ? 5 : 9));
    if (p.tail) p.tail.rotation.y = sin(tt * (p.bud || p.kind == 'stray' ? 12 : 3) + p.x) * (p.bud || p.happy ? 0.6 : 0.25);
    p.happy = max(0, p.happy - dt);
    p.legs.forEach((l, i) => (l.rotation.x = sin(p.ph + (i == 0 || i == 3 ? 0 : PI)) * 0.5 * min(1, spd)));
    let gy = H(p.x, p.z);
    if (p.bud && frames.length) {
      // thú cưng theo chủ lên nhà tự ghép, leo được cầu thang
      const f = floorAt(p.x, p.z, (p.gy ?? gy) + STEP);
      if (f) gy = max(gy, f.y);
      p.gy = gy = lerp(p.gy ?? gy, gy, min(1, dt * 14));
      if (p.bud.mode == 'theo' && me.on && dme < 12 && abs(me.base - gy) > 1.6) {
        if ((p.lost = (p.lost || 0) + dt) > 3) [p.x, p.z, p.gy, p.lost] = [me.x - sin(me.ry) * 0.7, me.z - cos(me.ry) * 0.7, me.base, 0];
      } else p.lost = 0;
    } else p.gy = undefined;
    p.y = p.held
      ? me.y + (p.kind == 'rab' ? 0.5 : 0.45)
      : gy +
        (p.kind == 'hen'
          ? abs(sin(p.ph)) * 0.05 + (p.happy ? abs(sin(tt * 9)) * 0.12 : 0)
          : p.kind == 'rab'
            ? abs(sin(p.ph)) * 0.16 * min(1, spd) + (p.happy ? abs(sin(tt * 8)) * 0.1 : 0)
            : abs(sin(p.ph)) * (p.bud ? 0.07 : 0.03));
    p.root.position.set(p.x, p.y, p.z);
    p.root.rotation.y = p.ry;
    p.head.rotation.x = p.happy
      ? -0.25 + sin(tt * 7) * 0.1
      : spd
        ? 0
        : p.kind == 'hen' || p.kind == 'ga'
          ? max(0, sin(tt * 2 + p.home[1] + p.x)) * 1.1
          : p.bud || p.kind == 'stray'
            ? sin(tt * 1.3 + p.x) * 0.12
            : 0.35 + sin(tt * 1.1 + p.x) * 0.22;
    p.head.rotation.z = p.happy ? sin(tt * 6) * 0.15 : 0;
  }
  stepFolk(dt, v);
  if (mobs) {
    stepArms(dt, tt);
    if (go || coop.net.on) camps.rise(dt);
    mobs.step(dt, tt, go);
    secret.step(dt, tt, !!inside || !!yard);
    warHint(dt);
  }
  if (!yard) stepCrows(dt, go);
  stepTrees(dt);
  stepDigs(dt);
  stepSmash(dt);
  ducks.forEach((d, i) => {
    const a = tt * 0.16 - i * 0.24,
      r = 2.6 + sin(tt * 0.2) * 0.6;
    d.position.set(POND[0] + cos(a) * r, -0.27 + sin(tt * 2 + i) * 0.015, POND[1] + sin(a) * r);
    d.rotation.y = -a;
  });
  for (const f of flocks) {
    const on = hypot(f.x - me.x, f.z - me.z) < 130;
    f.d.forEach((d, i) => {
      d.visible = on;
      if (!on) return;
      const a = tt * 0.05 - i * 0.07,
        r = f.r + sin(tt * 0.13 + f.x) * min(2, f.r * 0.4);
      d.position.set(f.x + cos(a) * r, f.y + sin(tt * 2 + i) * 0.015, f.z + sin(a) * r);
      d.rotation.y = -a;
    });
  }
  /* cây trồng */
  if (go) {
    growT += dt;
    if (growT > 0.5) {
      for (const k in G.tiles) {
        const t = G.tiles[k];
        if (t.t != 'soil') continue;
        if (G.wx && G.sea != 3 && !(t.w > 0)) {
          t.w = 45;
          drawMine(k);
        }
        if (!(t.w > 0)) continue;
        t.w -= growT;
        if (t.c && t.g < 1) t.g = min(1, t.g + (growT / CROPS[t.c].t) * (t.f ? 1.5 : 1));
        if (t.w <= 0 || (t.c && stage(t) != t.s)) drawMine(k);
      }
      growT = 0;
    }
    saveT += dt;
    if (saveT > 5) {
      saveT = 0;
      save();
    }
  }
  for (const g of tiles.values()) {
    const c = g.userData.crop;
    if (c && c.userData.pop < 1) {
      const u = (c.userData.pop = min(1, c.userData.pop + dt * 2.6));
      c.scale.setScalar(u >= 1 ? 1 : 1 + sin(u * PI * 2.5) * (1 - u) * 0.35 - (1 - u) ** 3 * 0.5);
    }
  }
  /* khám phá: mỗi 0.25 giây */
  slowT += dt;
  if (playing && slowT > 0.25) {
    slowT = 0;
    if (yard && hypot(me.x, me.z) > 115) {
      const n = yard.n;
      visit(null, true);
      toast('Đã rời vườn của', n, IC.home || IC.qua);
    }
    reveal(me.x, me.z);
    updateVillages(me.x, me.z, tt, 110 + travel.high() * 190);
    const vl = villageNear(me.x, me.z, -3),
      b = vl ? 100 + VILLAGES.indexOf(vl) : biomeAt(me.x, me.z);
    if (vl && !G.vseen[vl.k]) {
      G.vseen[vl.k] = 1;
      G.coin += 20;
      toast('Làng mới! +20 xu', vl.n, IC.home || IC.book);
      SFX.big();
    }
    const nm = inside || vl || me.fly ? null : namedAt(me.x, me.z),
      here = inside ? '' : vl ? vl.n : (nm || BIOMES[b]).n;
    // chỗ có tên riêng: lần đầu tới được thưởng, ghi chung với các làng đã ghé
    if (nm && !G.vseen['@' + nm.n]) {
      G.vseen['@' + nm.n] = 1;
      G.coin += 10;
      toast('Tìm ra chỗ mới! +10 xu', nm.n, IC.book);
      SFX.big();
    }
    if ((b != curB || here != curW) && !inside) {
      curB = b;
      curW = here;
      $('#where').textContent = here;
      $('#where').classList.remove('pop');
      void $('#where').offsetWidth;
      $('#where').classList.add('pop');
    }
    if (!vl && b && !G.seen[b] && (b >= B.bien || !isleAt(me.x, me.z))) {
      G.seen[b] = 1;
      G.coin += 20;
      toast('Vùng đất mới! +20 xu', BIOMES[b].n, IC.book);
      SFX.big();
      bump('seen');
    }
    drawMini();
  }
  if (!$('#map').hidden) drawBig();
  setReach(travel.high());
  updateFlora(me.x, me.z, tt);
  updateTerrain(me.x, me.z, 1);
  updateWilds(me.x, me.z);
  if (!inside) updatePlaces(dt, tt, night, me.x, me.z);
  travel.step(dt, tt, night, !!inside);
  const wetCam = travel.under(); // máy quay đang ở dưới mặt nước
  moveWater(cam.position.x, cam.position.z);
  /* hạt bay */
  const snowy = G.sea == 3,
    fallN = snowy && G.wx ? 1 : 0.7,
    bare = curB == B.snow || curB == B.desert || (curB > 9 && curB < 100 && curB != 12 && curB != 14 && curB != 15); // vùng không có cây lá rụng
  for (let i = 0; i < NF; i++) {
    const f = fd[i];
    f[1] -= dt * f[4] * (snowy ? 1.1 : 0.8);
    f[0] += dt * (0.5 + sin(tt + f[3]) * 0.7);
    f[2] += dt * cos(tt * 0.8 + f[3]) * 0.4;
    if (f[1] < 0) {
      f[1] = 11;
      f[0] = rr(-18, 18);
      f[2] = rr(-18, 18);
    }
    const wrap = (a, c) => ((((a - c + 18) % 36) + 36) % 36) - 18 + c;
    E.set(tt * f[4] * 2 + f[3], f[3], tt * f[4]);
    pv.set(wrap(f[0], me.x), f[1] + me.y, wrap(f[2], me.z));
    const q = (under || (G.sea == 1 && i % 4) ? 0 : snowy ? fallN : bare ? 0 : 1) * sm(1.5, 3.5, pv.distanceTo(cam.position));
    fall.setMatrixAt(i, M4.compose(pv, Q.setFromEuler(E), cp.set(q, q, q)));
  }
  fall.visible = !(inside && inside.cave) && !wetCam; // trong hang, dưới nước không có lá rơi, tuyết rơi
  fall.instanceMatrix.needsUpdate = true;
  rain.visible = wet > 0.05 && !snowy && !inside && !under && !wetCam;
  if (rain.visible) {
    const wrap = (a, c) => ((((a - c + 16) % 32) + 32) % 32) - 16 + c;
    rain.material.opacity = 0.42 * wet;
    for (let i = 0; i < NR; i++) {
      const r = rd[i];
      r[1] -= dt * 16;
      if (r[1] < -2) r[1] += 16;
      M4.makeRotationZ(0.12).setPosition(wrap(r[0] + tt * 1.8, cam.position.x), cam.position.y + r[1] - 6, wrap(r[2], cam.position.z));
      rain.setMatrixAt(i, M4);
    }
    rain.instanceMatrix.needsUpdate = true;
  }
  for (let i = 0; i < NB; i++) {
    const b = bd[i];
    if (b.l <= 0) continue;
    b.l -= dt;
    b.vy -= 9 * dt;
    b.x += b.vx * dt;
    b.y += b.vy * dt;
    b.z += b.vz * dt;
    const q = max(0, b.l / 0.7) * b.s;
    M4.makeScale(q, q, q).setPosition(b.x, b.y, b.z);
    bits.setMatrixAt(i, b.l <= 0 ? ZERO : M4);
  }
  bits.instanceMatrix.needsUpdate = true;
  if (night > 0) {
    const wrap = (a, c) => ((((a - c + 24) % 48) + 48) % 48) - 24 + c;
    ffB.forEach((f, i) => {
      const x = wrap(f[0], me.x) + sin(tt * 0.5 + f[3]) * 1.3,
        z = wrap(f[2], me.z) + cos(tt * 0.4 + f[3]) * 1.3;
      ffP[i * 3] = x;
      ffP[i * 3 + 1] = H(x, z) + f[1] + sin(tt * 0.9 + f[3] * 2) * 0.4;
      ffP[i * 3 + 2] = z;
    });
    ffG.attributes.position.needsUpdate = true;
  }
  ff.visible = night > 0.02 && !inside && !wetCam;
  flame.rotation.y = atan2(cam.position.x - FIRE[0], cam.position.z - FIRE[1]);
  flame.scale.setScalar(1 + sin(tt * 9) * 0.04);
  for (const f of fires) f.f.rotation.y = atan2(cam.position.x - f.x, cam.position.z - f.z);
  daylight(G.h);
  if (abs(G.h - envH) > 0.7 || abs(wet - envW) > 0.25 || (envS != G.sea && abs(U.snow.value - (G.sea == 3 ? 1 : 0)) < 0.1)) {
    envH = G.h;
    envS = G.sea;
    envW = wet;
    refreshEnv(gl);
  }
  {
    const L = [...lampPos];
    for (const k in land()) {
      const t = land()[k];
      if (t.t == 'lamp' || (t.c == 'den' && t.g >= 1)) {
        const [i, j] = k.split(',').map(Number),
          y = H(i * T, j * T);
        L.push([i * T + (t.t == 'lamp' ? 0.4 : 0), y + (t.t == 'lamp' ? 1.7 : 1.3), j * T]);
      }
    }
    L.sort((a, b) => hypot(a[0] - me.x, a[2] - me.z) - hypot(b[0] - me.x, b[2] - me.z));
    let F = [FIRE[0], 1, FIRE[1]],
      fd2 = hypot(FIRE[0] - me.x, FIRE[1] - me.z);
    for (const f of fires) {
      const d = hypot(f.x - me.x, f.z - me.z);
      if (d < fd2) {
        fd2 = d;
        F = [f.x, f.y + 0.9, f.z];
      }
    }
    PL[0].position.set(...F);
    PL[0].intensity = (5 + night * 22) * (1 + sin(tt * 11) * 0.07 + sin(tt * 17) * 0.05);
    for (let i = 1; i < PL.length; i++) {
      const l = L[i - 1];
      PL[i].intensity = l ? night * 13 : 0;
      if (l) PL[i].position.set(...l);
    }
  }
  /* ô nhắm và lời nhắc */
  if (playing) {
    target = me.ride || me.sit || me.swim || me.fish || held || away() ? null : tk(me.x + sin(me.ry) * 1.05, me.z + cos(me.ry) * 1.05);
    const hit = go && foeFirst(),
      c = !go ? null : hit ? { n: sel != VK ? 'Rút vũ khí đánh' : G.wk == 'cung' ? 'Bắn' : G.wk == 'chuy' ? 'Nện' : G.wk == 'giao' ? 'Đâm' : 'Chém' } : ctx(),
      war = sel == VK && !me.ride && !me.sit && !away() && !me.swim,
      id = (c ? c.n + (c.alt ? c.alt.n : '') + (c.ren ? c.ren.n : '') : '-') + (war ? 'w' : '');
    cur.visible = !!(c && (c.tile || c.build));
    cur.material.color.set(build ? (c && (c.ok || c.n.startsWith('Xây')) ? 0x7ee08a : 0xff7a6a) : 0xffffff);
    if (furnish && !inside) showItem();
    else if (furnish) {
      const p = furnSpot();
      furnish.g.position.set(p.x, 0.01, p.z);
      furnish.g.rotation.y = furnish.r * (PI / 2);
      ghostOf(furnish.g, p.ok ? ghostOK : ghostBad);
    }
    if (ghep) showGhep(il > 0.2);
    if (build && ghost) {
      const p = placeSpot();
      ghost.position.set(p.cx, p.y, p.cz);
      ghost.rotation.y = build.r * (PI / 2);
      ghostOf(ghost, p.ok ? ghostOK : ghostBad);
      cur.position.set(p.cx, p.y + 0.12, p.cz);
      cur.scale.set(p.w, 1, p.d);
      U.cur.value.set(999, 0);
    } else if (!cur.visible) U.cur.value.set(999, 0);
    if (cur.visible && !build) {
      const [i, j] = target.split(',');
      cur.position.set(i * T, H(i * T, j * T) + 0.17, j * T);
      U.cur.value.set(i * T, j * T);
      cur.scale.setScalar(1 + sin(tt * 5) * 0.025);
      cur.scale.y = 1;
    }
    if (id != lastCtx) {
      lastCtx = id;
      $('#prompt').innerHTML = c
        ? `<span><b>E</b>${c.n}</span>${c.alt && c.alt.n != c.n ? `<span><b>F</b>${c.alt.n}</span>` : ''}${c.ren ? '<span><b>R</b>Đặt tên</span>' : ''}`
        : '';
      if (war && !touch && !(c && c.alt)) $('#prompt').innerHTML += `<span><b>Q</b>Né</span><span><b>H</b>Ăn</span>${c && c.ren ? '' : '<span><b>R</b>Đổi vũ khí</span>'}`;
      document.body.classList.toggle('war', war);
      $('#ride').hidden = !(c && c.alt);
      if (c && c.alt) $('#ride').textContent = c.alt.n.split(' ')[0];
      $('#ren').hidden = !(c && c.ren);
    }
    const m = floor(G.h * 6) * 10;
    $('#clock').textContent = String(floor(m / 60)).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0');
  } else cur.visible = false;
  /* máy quay */
  const port = innerWidth < innerHeight;
  if (!playing) {
    const a = calm ? 0.5 : 0.5 + sin(tt * 0.12) * 0.28;
    cp.set(me.x + sin(a) * (port ? 6.2 : 5.2), me.y + 1.75, me.z + cos(a) * (port ? 6.2 : 5.2));
    pv.set(me.x - (port ? 0 : cos(a) * 1.45), me.y + (port ? 0.55 : 1.2), me.z + (port ? 0 : sin(a) * 1.45));
  } else {
    fpOn = fpv && $('#bag').hidden && $('#ward').hidden;
    if (me.sit && !ptr.size && !calm && !inside && !fpOn) yaw += dt * 0.06;
    if (inside) pitch = max(pitch, inside.cave ? 0.22 : 0.5);
    if (fpOn) {
      // mắt capy cao 1 m trên gốc; yaw là hướng máy quay sau lưng nên nhìn về phía ngược lại
      const fx = -sin(yaw),
        fz = -cos(yaw),
        ey = me.y + 1;
      cp.set(me.x + fx * 0.12, ey, me.z + fz * 0.12);
      pv.set(cp.x + fx * cos(fpPitch), ey - sin(fpPitch), cp.z + fz * cos(fpPitch));
    } else {
      const d = inside ? min(dist, inside.cave ? 8 : 6.5) * (port ? 1.2 : 1) : dist * (port ? 1.12 : 1) * (me.sit ? 0.75 : 1) * (ghep ? 1.25 : 1) + (me.ride ? 1.5 : 0) + travel.zoom(),
        up = !ghep ? 0.85 : ghep.k == 'mai' || ghep.k == 'san' ? 2.5 : 1.5; // đang ghép nhà: lùi ra, ngước lên cho thấy tường và mái
      cp.set(me.x + sin(yaw) * cos(pitch) * d, up + me.y + sin(pitch) * d, me.z + cos(yaw) * cos(pitch) * d);
      pv.set(me.x, me.y + up, me.z);
      if (inside && inside.cave) {
        // trong hang: máy quay không lùi quá vách, chỉ khi sát quá mới để vách tự khoét lỗ
        const c = cos(inside.a),
          s = sin(inside.a);
        let u = min(1, 2.9 / d);
        for (; u < 1; u += 0.3 / d) {
          const X = lerp(pv.x, cp.x, u) - inside.cx,
            Z = lerp(pv.z, cp.z, u) - inside.cz;
          if (cav.field(X * c - Z * s, lerp(pv.y, cp.y, u) - CY, X * s + Z * c) > -0.55) break;
        }
        cp.lerpVectors(pv, cp, min(1, u));
      }
    }
    if (!$('#bag').hidden) {
      // gùi đồ: nhân vật đứng bên trái màn hình (điện thoại dọc: phía trên)
      const r = me.ry,
        wd = port ? 5.6 : 3.9;
      cp.set(me.x + sin(r) * wd, me.y + (port ? 0.75 : 1.05), me.z + cos(r) * wd);
      const q = $('#bagMe').getBoundingClientRect(),
        // đẩy điểm nhìn sang bên sao cho nhân vật nằm giữa cột trái, cột này hẹp hay rộng tùy màn hình
        sh = port ? 0 : clamp(1 - (q.left + q.right) / innerWidth, 0.4, 0.85) * wd * Math.tan((cam.fov * PI) / 360) * cam.aspect;
      pv.set(me.x + cos(r) * sh, me.y + (port ? -0.9 : 0.62), me.z - sin(r) * sh);
    }
    if (!$('#ward').hidden) {
      // tủ đồ: máy quay đứng trước mặt, nhân vật lệch sang phải màn hình
      const r = me.ry;
      const wd = port ? 5.2 : 3.6;
      cp.set(me.x + sin(r) * wd, me.y + (port ? 0.7 : 1.05), me.z + cos(r) * wd);
      pv.set(me.x - cos(r) * (port ? 0 : 1.7), me.y + (port ? -0.05 : 0.62), me.z + sin(r) * (port ? 0 : 1.7));
    }
  }
  // đồi dốc chắn giữa máy quay và nhân vật: nâng máy quay lên cho thấy capy
  if (inside) roomView();
  else if ($('#bag').hidden && !fpOn) for (let i = 1; i <= 5; i++) {
    const u = i / 5,
      gx = lerp(pv.x, cp.x, u),
      gz = lerp(pv.z, cp.z, u),
      need = H(gx, gz) + 0.6 - lerp(pv.y, cp.y, u);
    if (need > 0) cp.y += need / u;
  }
  if (!inside) {
    // đang lặn: máy quay ở dưới nước cùng người, không nằm lưng chừng mặt nước
    const wl = wlAt(cp.x, cp.z);
    cp.y = max(cp.y, H(cp.x, cp.z) + 0.7, me.dive ? -99 : wl + 0.4);
    if (me.dive && me.y < wl - 1.6) cp.y = min(cp.y, wl - 0.35);
    else if (me.dive) cp.y = max(cp.y, wl + 0.35);
  }
  // góc nhìn thứ nhất bám sát mắt (chậm sẽ thấy trễ khi quay đầu)
  const kk = camInit ? 1 - Math.exp(-dt * (playing && !fpOn ? 9 : 30)) : 1;
  hr.root.visible = !(playing && fpOn);
  if ($('#cross').hidden == (playing && fpOn)) $('#cross').hidden = !(playing && fpOn);
  camInit = true;
  cam.position.lerp(cp, kk);
  cl.lerp(pv, kk);
  cam.lookAt(cl);
  const shk = fight && !calm ? fight.shake() : 0; // rung nhẹ khi trúng đòn, nện búa
  if (shk) cam.position.x += (Math.random() - 0.5) * shk * 0.5, (cam.position.y += (Math.random() - 0.5) * shk * 0.5);
  U.pd.value = playing && fpOn ? -1 : cam.position.distanceTo(hr.root.position); // âm: tắt khoét lá (materials CLEAR)
  under = stepFrames(dt, { x: me.x, z: me.z, y: me.base }, { fp: fpOn, build: !!ghep || !playing, cam: cp, door: SFX.door, pals: coop.feet() });
  if (!inside) {
    // đèn trong nhà tự ghép
    if (under) roomL.position.set(me.x, me.base + 2.35, me.z);
    roomL.intensity = lerp(roomL.intensity, under ? 2 + night * 6 : 0, 1 - Math.exp(-dt * 6));
  }
  sky.position.copy(cam.position);
  moveHills(cam.position.x, cam.position.z, !travel.under());
  if (inside && inside.cave) {
    cav.o.step(dt, tt, ...inRoom());
    caveLight();
  }
  travel.view(cam, { inside, night, wet, sky, sun, hemi, lamp: PL[PL.length - 1] });
  coop.step(dt, tt);
}
let ql = touch ? 2 : 1,
  autoQ = true;
try {
  const s = localStorage.getItem('baopaddy-gfx');
  if (s !== null && QUALITY[+s]) {
    ql = +s;
    autoQ = false;
  }
} catch {}
function size() {
  const w = innerWidth,
    h = innerHeight,
    pr = min(devicePixelRatio || 1, QUALITY[ql].pr);
  gl.setPixelRatio(pr);
  gl.setSize(w, h, false);
  post.size(w, h, pr);
  U.res.value.set(w * pr, h * pr);
  cam.aspect = w / h;
  cam.fov = w < h ? 56 : 48;
  cam.updateProjectionMatrix();
  const md = min(devicePixelRatio || 1, 2);
  mini.width = mini.height = floor(mini.clientWidth * md) || 150;
  big.width = big.height = floor(min(innerWidth * 0.84, innerHeight * (innerHeight < 520 ? 0.9 : 0.64), 700) * md);
}
function setQuality(i) {
  ql = i;
  const q = QUALITY[i];
  post.set(q);
  setGrassDensity(q.grass);
  setFur(q.fur);
  water.material.uniforms.uMir.value = q.mirror;
  const s = min(q.shadow, gl.capabilities.maxTextureSize);
  if (sun.shadow.mapSize.x != s) {
    sun.shadow.mapSize.set(s, s);
    if (sun.shadow.map) {
      sun.shadow.map.dispose();
      sun.shadow.map = null;
    }
  }
  size();
}
addEventListener('resize', size);
let last = 0,
  stop = false,
  qa = 0,
  qn = 0;
const loop = (t) => {
  if (stop) return;
  requestAnimationFrame(loop);
  const raw = (t - last) / 1000 || 0,
    dt = min(0.05, raw);
  last = t;
  if (autoQ && raw < 0.5 && ql < QUALITY.length - 1) {
    qa += raw;
    if (++qn >= 60) {
      if (qa / qn > 1 / 38) setQuality(ql + 1);
      qa = qn = 0;
    }
  }
  step(dt);
  post.render();
};
/** Đến cạnh một bạn chơi cùng (nút "Đến chỗ bạn"). Không đi được khi đang ngồi, câu, bế thú, trong nhà. */
function warpTo(x, z, y = -99) {
  if (!playing || (inside && !inside.cave) || sleeping || me.sit || me.fish || held || me.act) return false;
  if (build || ghep) endBuild();
  travel.quit();
  me.ride = me.on = false;
  if (inside) leaveCave(true);
  if (y > CY - 5 && y < CY + 25) {
    // bạn đang ở trong một cái hang nào đó: hang có lòng bao quanh chỗ bạn đứng
    if (yard) visit(null, true);
    for (const M of CAVEM) {
      if (hypot(x - M.x, z - M.z) > 60) continue;
      const q = cavOf(M.k),
        dx = x - q.CC.x,
        dz = z - q.CC.z,
        c = cos(q.CA),
        s = sin(q.CA),
        lx = dx * c - dz * s,
        lz = dx * s + dz * c;
      if (q.field(lx, 0.6, lz) > 0.5) continue;
      enterCave(true, q.bump(lx, lz + 1.1, 0.3), M.k);
      return !!inside;
    }
    return false;
  }
  // bạn đang ở trên sàn nhà tự ghép: tới đứng cạnh, cùng tầng
  const f = floorAt(x, z, y + 0.3),
    fy = f && f.y > H(x, z) - 0.05 && y - f.y < 1.5 ? f.y : null;
  let q = null;
  if (fy != null)
    for (let i = 0; i < 9 && !q; i++) {
      const px = i < 8 ? x + sin((i * PI) / 4) * 0.8 : x,
        pz = i < 8 ? z + cos((i * PI) / 4) * 0.8 : z,
        g = floorAt(px, pz, fy + 0.3),
        w = pushFrames(px, pz, 0.34, fy);
      if (i == 8 || (g && abs(g.y - fy) < 0.2 && hypot(w[0] - px, w[1] - pz) < 0.02)) q = [px, pz];
    }
  [me.x, me.z] = q || bump2(x + 1.2, z + 1.2, 0.34, false, true);
  if (q) {
    me.base = fy;
    me.on = true;
  }
  me.vx = me.vz = me.jy = me.jv = 0;
  reveal(me.x, me.z);
  camInit = false; // máy quay tới thẳng chỗ mới, không lướt qua nửa bản đồ
  return true;
}
const coop = makeCoop({
  scene,
  cam,
  st: () => ({ G, me, hero, sel, inside: inside && !inside.cave, cave: !!inside && !!inside.cave, held, playing, yard: yard && yard.k, cut: under && !fpOn && !ghep ? { F: under.F, y: under.F.d.y + under.top * WH } : null }),
  warp: warpTo,
  toast: (s, n, ic) => toast(s, n, ic),
  homes: () => (palGrove(), palsMoved()),
  rows: () => packYard(G, stage, young),
  yard: yardMoved,
  visit,
  aid,
  mobs: (k, r) => mobs && (r ? mobs.recv(k, r) : mobs.drop(k)),
  hit: (m) => mobs && mobs.hitBy(m.id, m.d, m.kx, m.kz, m.e),
});
/* ---------- ghé vườn của bạn chơi cùng (yard.js) ---------- */
const guests = []; // thú nuôi trong vườn bạn đang ghé
/** Vào vườn của bạn số k, null là về vườn mình. stay: đổi vườn mà không dời chỗ đứng. Trả về false nếu đang bận. */
function visit(k, stay) {
  const m = k == null ? null : coop.mates.get(k);
  if (k != null && !m) return false;
  if (!stay && !warpTo(-0.8, 5.8)) return false; // đứng ở mép dưới vườn, nhìn lên thấy luống rau và ngôi nhà
  const old = Object.keys(land());
  if (build || ghep) endBuild();
  if (!yard && m)
    for (const c of crows.splice(0)) {
      c.o.busy = false;
      c.o.root.visible = false;
    }
  const back = yard && !m;
  yard = m ? { k, n: coop.esc(m.n), Y: m.Y } : null;
  if (m) stash(true);
  else if (back) stash(false);
  const L = land();
  for (const q of old) if (!L[q]) draw(q);
  for (const q in L) draw(q);
  yardAnimals();
  palGrove();
  veilYard();
  if (back) regrow();
  floraDirty();
  yardTip();
  lastCtx = '';
  if (!stay) {
    me.ry = PI;
    yaw = -0.4;
  }
  if (m) toast('Ghé thăm', 'Vườn của ' + yard.n, IC.home || IC.qua);
  else if (!stay) toast('Đã về', 'Vườn của mình', IC.home || IC.qua);
  SFX.door();
  return true;
}
function yardTip() {
  if (build || ghep || furnish) return;
  $('#buildTip').hidden = !yard;
  if (!yard) return;
  $('#buildTip').innerHTML = `Vườn của <b>${yard.n}</b>: tưới giúp được. Bấm vào đây để về vườn mình`;
}
/** Cây, đá có sẵn mà bạn đã chặt hoặc đã xây lên, cây mình tự trồng quanh nhà: ẩn khi đang ở vườn bạn. */
function veilYard() {
  veil.clear();
  if (yard) {
    const { t, cut: C } = yard.Y,
      on = (x, z) => {
        const q = t[Math.round(x / T) + ',' + Math.round(z / T)];
        return q && !['rock', 'log', 'weed'].includes(q.t);
      };
    for (const s of solidsNear(0, 0, HOMER)) if (s.id < BID && (s.id >= PID || C.has(s.id) || on(s.x, s.z))) veil.add(s.id);
    for (const k in t) {
      const [i, j] = k.split(',');
      if (hypot(i * T, j * T) >= HOMER) for (const s of solidsNear(i * T, j * T, 0.9)) if (s.id < BID) veil.add(s.id);
    }
  }
  grounds();
}
const grove = new Map(); // 'số/khóa' -> { id, q }: cây của bạn bè đang hiện
let groveN = 0;
const palName = (id) => {
  for (const [key, e] of grove) if (e.id == id) return coop.esc((coop.mates.get(+key.split('/')[0]) || {}).n || 'bạn');
  return 'bạn';
};
/** Cây bạn bè tự trồng: ngoài đất hoang thì luôn hiện, quanh nhà thì chỉ hiện khi ghé vườn bạn đó. Chỗ mình đã có gì rồi thì thôi. */
function palGrove(all) {
  const want = new Map(),
    here = (m) => (yard && yard.k == m.k ? 1 : 0);
  // cả phòng hiện nhiều nhất PALS cây, kẻo chiếm mất chỗ của cây mình trồng; đang ghé vườn ai thì cây người đó được xếp trước
  for (const m of coop ? [...coop.mates.values()].sort((a, b) => here(b) - here(a)) : [])
    for (const [key, q] of m.Y.tr) if (want.size < PALS && (hypot(q.x, q.z) > HOMER || (yard && yard.k == m.k)) && !(yard ? 0 : built(q.x, q.z)) && !covers(q.x, q.z, 0.5)) want.set(m.k + '/' + key, q);
  for (const [key, e] of grove)
    if (all || want.get(key) !== e.q) {
      grove.delete(key);
      dropTree(e.id);
      cut.delete(e.id);
      young.delete(e.id);
    }
  for (const [key, q] of want) {
    if (grove.has(key) || nearSolid(q.x, q.z, 0.4, SOLIDS)) continue;
    const id = BID + groveN++;
    if (!addTree({ id, ...q })) continue;
    if (q.g < 1) cut.add(id);
    if (q.g > 0 && q.g < 1) young.set(id, q.g);
    if (q.w) sown.add(id);
    grove.set(key, { id, q });
  }
}
function yardAnimals() {
  for (const a of guests.splice(0)) {
    scene.remove(a.root);
    pets.splice(pets.indexOf(a), 1);
  }
  if (!yard) return;
  let i = 0;
  for (const f of yard.Y.ani.values()) {
    const [x, z] = penFront(f.b),
      a = mkA({ id: 'pal' + f.id, n: f.n, ...farmModel(f.k, i++), x: x + rr(-1, 1), z: z + rr(-1, 1), home: [x, z], rad: 3, sp: f.k == 'ga' ? 0.9 : 0.6, r: f.k == 'ga' ? 0.3 : 0.65, kind: f.k, pal: 1 });
    pets.push(a);
    guests.push(a);
  }
}
/** Vườn của bạn số k vừa đổi (ch: những gì đổi), null là bạn rời phòng. */
function yardMoved(k, ch) {
  const here = yard && yard.k == k;
  if (!ch) {
    if (here) visit(null, true);
    return palGrove();
  }
  if (here) {
    for (const q of ch.t) draw(q);
    if (ch.ani) yardAnimals();
    if (ch.cut || ch.t.size) veilYard();
  }
  if (ch.tr) palGrove();
}
let aidT = -9;
/** Bạn n vừa tưới giúp ô k trong vườn mình. */
function aid(n, k) {
  const t = Object.prototype.hasOwnProperty.call(G.tiles, k) ? G.tiles[k] : null;
  if (!t || t.t != 'soil' || !t.c || t.w > 0) return;
  t.w = 45;
  drawMine(k);
  const [x, z] = k.split(',').map((v) => v * T);
  if (!yard && near(x, z, 40)) burst(x, H(x, z) + 0.8, z, ['#9edcf5', '#6cc4ea'], 14, 1.4, 1.2);
  if (tt - aidT > 10) toast('Tưới giúp vườn bạn', coop.esc(n), IC.can || IC.qua);
  aidT = tt;
}
/** Nhà của bạn chơi cùng vừa mọc lên, đổi hoặc biến mất ngay chỗ mình đứng, ngồi. */
function palsMoved() {
  const s = me.sit;
  if (s && s.F && s.F.own && !(frames.includes(s.F) && s.F.items.includes(s.q))) standUp();
  if (inside || me.up || me.ride || !playing) return;
  const y = buried(me.x, me.z, me.base);
  if (y != null) {
    me.base = y;
    me.on = true;
  }
}
/** Bộ đồ đọc từ bản lưu: thêm trường mới. Bản lưu từ trước khi có nhân vật người (chưa có kiểu tóc): capy mặc định thành người, loài khác giữ nguyên. */
function fixLook(l) {
  const o = { ...LOOK0, ...l };
  if (l && !('hair' in l) && o.sp == 'capy') o.sp = 'nguoi';
  return o;
}
function setup(s) {
  if (yard) visit(null, true);
  palGrove(true);
  const f = fresh(); // bộ mặc định riêng: Object.assign bên dưới sẽ ghi đè lên G, không đụng tới f
  G = Object.assign(fresh(), s || {});
  G.seed = { ...f.seed, ...G.seed };
  G.res = { ...f.res, ...G.res };
  G.look = fixLook(G.look);
  for (const w of WEAR0) if (!G.wear.includes(w)) G.wear.push(w);
  for (const id in (G.job = { ...G.job })) if (!favor.full(id)) delete G.job[id];
  if (build || ghep) endBuild();
  if (furnish) endFurn();
  if (inside) leaveRoom();
  G.cave = { ...G.cave, n: { ...(G.cave || {}).n } };
  G.tool = { ...fresh().tool, ...G.tool };
  for (const k in G.tool) G.tool[k] = clamp(G.tool[k] | 0, 0, TIERS.length - 1);
  for (const [k, K] of [['arm', ARMK], ['gp', GIAPK]]) G[k] = Object.fromEntries(K.map((q) => [q, clamp((G[k] || {})[q] ?? f[k][q], -1, TIERS.length - 1) | 0]));
  if (!ARMK.some((k) => G.arm[k] >= 0)) G.arm.kiem = 0;
  if (!(G.arm[G.wk] >= 0)) G.wk = ARMK.find((k) => G.arm[k] >= 0);
  for (const k of ['kham', 'mob', 'camp', 'boss', 'dan', 'rg']) G[k] = { ...G[k] };
  G.dem = { ...f.dem, ...G.dem };
  G.need = cleanNeed(G.need);
  G.bar = fixBar(G.bar);
  G.bau = clamp(Number.isFinite(G.bau) ? G.bau | 0 : BAU, 0, BAU);
  G.sinh = G.sinh ? 1 : 0;
  G.hp = clamp(+G.hp || 100, 1, 100 + 10 * Object.keys(G.boss).length);
  G.look.gi = G.hg ? giapStr(G.gp) : '';
  if (mobs) mobs.clear();
  Object.assign(me, { atk: null, roll: null, down: null, inv: 0, kx: 0, kz: 0 });
  G.furn = { ...G.furn };
  G.rooms = { ...G.rooms };
  if (G.tiles && !G.bench) giveBench();
  rebuildHero();
  if (!G.tiles) seedWorld();
  for (const k of [...tiles.keys()]) if (!G.tiles[k]) draw(k);
  for (const k in G.tiles) draw(k);
  G.st = (G.st || []).filter((d) => d && d.p && Object.keys(d.p).length);
  for (const d of G.st) d.f = d.f || [];
  [me.x, me.z] = G.p;
  me.ride = false;
  me.on = false;
  me.base = G.py ?? H(me.x, me.z);
  if (travel) travel.load();
  for (const q of LOOT) q.open = !!G.loot[q.id];
  document.body.classList.toggle('lac', !!G.lac.on);
  me.jy = me.jv = 0;
  me.sit = null;
  me.fish = null;
  held = null;
  // cây đã chặt, quà đã nhặt. Bản lưu trước khi có các làng đánh id cây kiểu cũ: bỏ đi (cây mọc lại)
  if (s && (s.idv || 0) < 3) {
    G.cut = {};
    G.fg = {};
    G.idv = 3;
  }
  cut.clear();
  dug.clear();
  young.clear();
  for (const c of digs.values()) c.d.free();
  for (const id of digs.keys()) treeHeld.delete(id);
  digs.clear();
  clearStumps();
  clearTrees();
  G.sap = { ...G.sap };
  G.tr = (G.tr || []).filter((t) => t && SAPS[t.k] && addTree({ id: t.i, k: t.k, x: t.x, z: t.z, s: t.s, ry: t.r }));
  for (const t of G.tr) t.w && G.cut[t.i] && sown.add(t.i);
  for (const id in G.cut) cut.add(+id), G.cut[id] < 0 && dug.add(+id);
  for (const f of forage) setForage(f, !(f.id in G.fg)), (f.mask = false);
  loadFrames(scene, G.st, land);
  regrow();
  floraDirty();
  // bạn thú: tên và chỗ ở đã đổi
  for (const p of pets) {
    p.held = 0;
    const a = G.ani[p.id];
    if (a && a.n) p.n = a.n;
    if (a && a.x != null) {
      p.x = p.tx = a.x;
      p.z = p.tz = a.z;
      p.home = [a.x, a.z];
    }
  }
  // thú nuôi, thú cưng, quạ
  clearStock();
  G.farm.forEach((f, i) => spawnFarm(f, i));
  for (const b of G.buddy) spawnBuddy(b);
  for (const c of crows) {
    c.o.busy = false;
    c.o.root.visible = false;
  }
  crows.length = 0;
  vis = G.vis && G.vis.length == FOGN * FOGN ? [...G.vis].map(Number) : G.vis && G.vis.length == 3600 ? oldVis(G.vis) : new Array(FOGN * FOGN).fill(0);
  fogReset();
  reveal(0, 0);
  reveal(me.x, me.z);
  curB = -1;
  season(1);
  ui();
  layBar();
  {
    const k = G.bar.find((q) => q);
    pick(k ? itemOf(k) : null); // cầm sẵn món đầu tiên trên thanh
  }
}
/** Điện thoại chơi nằm ngang. Android: vào toàn màn hình rồi khóa hướng ngang; iPhone không cho khóa nên chỉ có màn nhắc #turn (style.css). */
const phone = touch && min(screen.width, screen.height) < 600;
const canLock = phone && !!document.documentElement.requestFullscreen && !!(screen.orientation && screen.orientation.lock);
async function landscape() {
  if (!canLock) return;
  try {
    if (!document.fullscreenElement) await document.documentElement.requestFullscreen({ navigationUI: 'hide' });
    await screen.orientation.lock('landscape');
  } catch {}
}
if (phone) document.body.classList.add('phone');
$('#bTurn').hidden = !canLock;
$('#bTurn').onclick = landscape;
function play() {
  landscape();
  audio();
  playing = audioState.playing = true;
  $('#title').style.opacity = 0;
  setTimeout(() => ($('#title').hidden = true), 600);
  $('#hud').style.opacity = 1;
  me.ry = PI;
  yaw = 0.35;
  save();
  bar.scrollLeft = 0;
  size();
  coop.auto(); // mở bằng link mời ?phong=MÃ
}
const bar = $('#bar');
$('#bPlay').onclick = play;
$('#bNew').onclick = () => {
  setup(null);
  me.ry = 0.5;
  play();
};
addEventListener('pagehide', () => {
  save();
  coop.leave(); // báo cả phòng là mình đã đi, khỏi đợi hết giờ
});
document.addEventListener('visibilitychange', () => document.hidden && save());
function boot(d) {
  const s = (d && d.tiles ? d : null) || load();
  setup(s);
  me.ry = 0.5;
  setQuality(ql);
  requestAnimationFrame(loop);
  const b = $('#bPlay');
  b.disabled = false;
  b.textContent = s ? 'Chơi tiếp' : 'Vào thung lũng';
  $('#bNew').hidden = !s;
}
const hot = window.claude && window.claude.hot;
if (hot && hot.snapshot) hot.snapshot(() => JSON.parse(JSON.stringify({ ...G, p: [me.x, me.z], vis: vis.join('') })));
hot && hot.ready ? hot.ready(boot) : boot(hot && hot.data);
// Cửa sau cho kiểm thử tự động (scripts/test.py) và để nghịch trong console.
buildMouth(scene, col); // dựng sau cùng: bake() gọi R(), dựng sớm hơn sẽ xê dịch cây cỏ
buildWilds();
buildCamps();
buildPlaces(scene, col);
buildSeafloor();
travel = makeTravel({
  G: () => G,
  hero: () => hero,
  me,
  scene,
  keys,
  H,
  depAt,
  wlAt,
  hot: (x, z) => hotAt(x, z) > 0,
  // dưới nước mà bơi cao hơn tàu đắm, thành cổ thì lướt qua được bên trên
  solid: (x, z, r, y) => (y != null && y - H(x, z) > 5 ? [clamp(x, -EDGE, EDGE), clamp(z, -EDGE, EDGE)] : bump2(x, z, r, false, false)),
  turn,
  burst,
  toast,
  say,
  float,
  ui,
  bump,
  SFX,
  IC,
  MATS,
  prize,
  swing,
  heart,
  castSpot,
  castLine,
  reel,
  stopFish,
  anyFish: () => fishIn()[0],
  held: () => held,
  inside: () => inside,
  yard: () => yard,
  playing: () => playing,
});
travel.load();
/* ---------- chiến đấu, quái vật, bộ lạc, rương bí mật ---------- */
scene.add(warG);
/** Đứng ở (x, z) được không: khô ráo, không dốc quá, không phải dung nham. */
const dryAt = (x, z) => {
  if (max(abs(x), abs(z)) > EDGE - 12 || depAt(x, z) > 0.12 || hotAt(x, z) > 0 || pondAt(x, z) != null) return false;
  const h = H(x, z);
  return abs(H(x + 1, z) - h) < 1.1 && abs(H(x, z + 1) - h) < 1.1;
};
const inCav = () => !!inside && !!inside.cave;
needs = makeNeeds({
  G: () => G,
  me,
  hero: () => hero,
  SFX,
  burst,
  say,
  float,
  toast,
  bump,
  touch,
  water: waterNear,
  /** Sa mạc, núi lửa, trưa hè: mau khát. Đồng băng, núi tuyết, mùa đông: mau đói. */
  heat: () => (inside ? 1 : [B.desert, B.do, B.lua].includes(biomeAt(me.x, me.z)) ? (G.h > 8 && G.h < 17 ? 1.9 : 1.3) : G.sea == 1 && G.h > 10 && G.h < 16 ? 1.25 : 1),
  cold: () => (inside ? 1 : [B.snow, B.bang].includes(biomeAt(me.x, me.z)) ? 1.4 : G.sea == 3 ? 1.15 : 1),
  free: () => !me.ride && !me.sit && !me.swim && !me.fish && !held && !away() && !me.atk && !fight.hot(8),
  maxHp: () => fight.maxHp(),
});
fight = makeFight({
  needs,
  G: () => G,
  me,
  hero: () => hero,
  SFX,
  burst,
  float,
  toast,
  ui,
  bump,
  mobs: () => mobs,
  gy: (x, z) => (inside ? inside.y : H(x, z)),
  wall: (x, y, z) => wallAt(x, y, z),
  yaw: () => yaw,
  fp: () => fpOn,
  pitch: () => fpPitch,
  input() {
    const ix = (keys.KeyD || keys.ArrowRight ? 1 : 0) - (keys.KeyA || keys.ArrowLeft ? 1 : 0) + joy[0],
      iz = (keys.KeyS || keys.ArrowDown ? 1 : 0) - (keys.KeyW || keys.ArrowUp ? 1 : 0) + joy[1];
    return [cos(yaw) * ix + sin(yaw) * iz, -sin(yaw) * ix + cos(yaw) * iz];
  },
  go: () => playing && !sleeping && !(modal() && !coop.net.on),
  busy: () => !!held || away() || !!build || !!ghep || !!furnish || sleeping || (!!inside && !inside.cave),
  /** Trúng đòn thì bỏ việc đang làm. */
  off() {
    if (me.ride) dismount();
    if (me.sit) standUp();
    if (me.fish) stopFish();
    if (held) drop();
    if (me.act) needs.putBack(me.act);
    me.act = null;
  },
  /** Xỉu: về đứng trước nhà. */
  home() {
    if (inside) leaveCave(true);
    me.x = 0;
    me.z = 5;
    me.up = me.on = false;
    me.fy = me.vx = me.vz = me.jy = me.jv = 0;
    me.base = me.y = H(0, 5);
    me.ry = PI;
    yaw = 0.35;
    camInit = false;
    save();
  },
  fire: () => !!me.sit || (!inside && !!nearFire(4)),
  goods,
  armed: () => sel == VK,
  look: gearLook,
});
/** Vật chắn tên, đạn: vách hang, thân cây, tảng đá, nhà. */
function wallAt(x, y, z) {
  if (inCav()) {
    const [X, Z] = toL(x, z);
    return cav.field(X, y - CY, Z) > 0;
  }
  if (y - H(x, z) < 2.2 && nearSolid(x, z, 0.12, SOLIDS)) return true;
  for (const c of col) if (abs(x - c[0]) < c[2] && abs(z - c[1]) < c[2] && y - H(x, z) < 2.4 && hypot(x - c[0], z - c[1]) < c[2]) return true;
  return false;
}
mobs = makeMobs({
  G: () => G,
  me,
  fight,
  scene,
  SFX,
  burst,
  float,
  toast,
  bump,
  ui,
  goods,
  icOf,
  today,
  H,
  biome: biomeAt,
  wet: depAt,
  hot: hotAt,
  solid: (x, z, r) => bump2(x, z, r, false, false),
  cbump: (x, z, r) => roomBump(x, z, r),
  dry: dryAt,
  /** Chỗ quái không bén mảng: quanh vườn nhà, trong làng, trong nhà tự ghép. */
  safe: (x, z) => hypot(x, z) < 78 || !!villageNear(x, z, 16) || (frames.length > 0 && covers(x, z, 4)),
  wall: wallAt,
  inside: () => inside,
  cav: () => cav,
  toW,
  away,
  low: () => ql > 1,
  yard: () => yard,
  playing: () => playing && !sleeping,
  mates: () => coop.foes(),
  net: {
    on: () => coop.net.on,
    my: () => coop.net.my,
    hit: (...a) => coop.net.hit(...a),
    mobs: (r) => coop.net.mobs(r),
  },
  camps: () => camps,
});
camps = makeCamps({ G: () => G, me, mobs, fight, SFX, burst, float, toast, prize, ui, bump, swing, goods, enough, spend, inside: () => inside });
secret = makeSecret({ G: () => G, me, scene, SFX, burst, prize, gear: fight.gear, bump, swing });
/** Lần đầu bị quái để ý thì chỉ cách đánh. */
function warHint(dt) {
  if (G.hq || !fight.hot(12)) return;
  G.hq = 1;
  toast(touch ? 'Bấm ô Vũ khí rồi bấm Làm để đánh' : phimIn('Vũ khí: {vk}. E đánh, Q né, H ăn'), 'Quái vật!', IC.vk);
}
window.baopaddy = window.vuon = {
  get G() {
    return G;
  },
  get sel() {
    return sel;
  },
  needs,
  setBar,
  settings,
  feedOf,
  drinkOf,
  WELLS,
  waterNear,
  me,
  pets,
  VILLAGES,
  villageCol,
  step,
  ctx,
  act,
  alt,
  ride,
  pick,
  draw,
  bufA,
  nearSolid,
  solidsNear,
  solidSrc,
  fight,
  mobs,
  camps,
  secret,
  chestsOf,
  HIDE,
  ARMNEED,
  giapNeed,
  HONNEED,
  defOf,
  ARMS,
  GIAP,
  QUAI,
  TOC,
  DAN,
  gearLook,
  foeFirst,
  today,
  dryAt,
  campCol,
  VK,
  ORES,
  TIERS,
  QUEST,
  UPNEED,
  MINES,
  oreOf,
  nearStump,
  young,
  sown,
  get yard() {
    return yard;
  },
  land,
  visit,
  fall,
  enterCave,
  leaveCave,
  MOUTH,
  NODES,
  SAOLA,
  LAKE,
  caveField: field,
  favor,
  JOBS,
  market,
  STALLS,
  haveX,
  giveX,
  wilds: updateWilds,
  places: (x, z) => updatePlaces(0, tt, night, x, z, 1),
  cavOf,
  LOOT,
  SPOTS,
  heroTools,
  travel,
  hotAt,
  upgrade,
  GIANTS,
  terrain: updateTerrain, // dựng các ô đất quanh một chỗ: terrain(x, z, số ô)
  /** Máy quay tự do để chụp ảnh thử: đứng ở a nhìn về b, sương xa far mét. */
  eye(a, b, far) {
    cam.position.set(...a);
    cam.lookAt(...b);
    moveWater(a[0], a[2]);
    sky.position.copy(cam.position);
    daylight(G.h);
    travel.view(cam, { inside, night, wet, sky, sun, hemi, lamp: PL[PL.length - 1] });
    moveHills(cam.position.x, cam.position.z, !travel.under());
    if (far) {
      scene.fog.near = far * 0.4;
      scene.fog.far = far;
    }
    U.pd.value = -1;
    post.render();
  },
  map: mapCanvas,
  grove: (up) => (up && palGrove(), [...grove]),
  packYard: () => packYard(G, stage, young),
  startPlant,
  dug,
  digs,
  stumpsOut,
  regrow,
  chops,
  falls,
  smash,
  shardCount,
  cut,
  forage,
  folk,
  shop,
  buddies,
  stock,
  crows,
  talk,
  gift,
  ward,
  craft,
  cook,
  bag,
  buildMenu,
  startBuild,
  endBuild,
  placeSpot,
  place,
  adopt,
  stray,
  learn,
  known,
  rebuildHero,
  get hero() {
    return hero;
  },
  fixLook,
  HAIRS,
  coop,
  get build() {
    return build;
  },
  get inside() {
    return inside;
  },
  get furnish() {
    return furnish;
  },
  frames,
  ghosts,
  hushed,
  setPal,
  unpack,
  startGhep,
  aimSpot,
  pieceSlots,
  save,
  reFrames: () => loadFrames(scene, (G.st = JSON.parse(JSON.stringify(G.st))), land),
  freshSpot,
  attach,
  detach,
  losing,
  floorAt,
  covers,
  putPiece,
  startItem,
  get ghep() {
    return ghep;
  },
  get under() {
    return under;
  },
  aim: (p) => (aim = p), // con trỏ chuột giả, toạ độ -1..1; null là ngắm trước mặt
  enterHouse,
  exitHouse,
  startFurn,
  placeFurn,
  furnSpot,
  endFurn,
  furnMenu,
  craftHere,
  buildKey,
  jump,
  get room() {
    return inside && { cx: inside.cx, cz: inside.cz, a: inside.a, y: inside.y, w: inside.w, d: inside.d, door: inside.R.door };
  },
  toW: (x, z) => toW(x, z),
  H,
  T,
  setup,
  WL,
  biomeAt,
  sleep,
  setQuality,
  gl,
  scene,
  cam: (o) => {
    yaw = o.yaw ?? yaw;
    pitch = o.pitch ?? pitch;
    dist = o.dist ?? dist;
    if (o.fp !== undefined) fpv = !!o.fp;
    fpPitch = o.fpPitch ?? fpPitch;
  },
  camera: cam,
  cl,
  halt() {
    stop = true;
  },
  shot() {
    post.render();
    return gl.domElement.toDataURL('image/jpeg', 0.92);
  },
};
