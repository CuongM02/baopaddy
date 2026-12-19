# Baopaddy

Game nông trại và khám phá 3D thư giãn chạy trên trình duyệt (phát triển từ bản Vườn Capy). Three.js r160, JavaScript thuần (ES modules), Vite. Chữ trong game là tiếng Việt. Người chơi mặc định là một bạn nhỏ (người, chibi) đội nón lá; trong tủ đồ đổi được sang capy và các loài thú khác.

Mục tiêu hình ảnh: chi tiết, ấm, gần các game cozy 3D trên PC, nhưng nhân vật và bối cảnh là thiết kế riêng (vùng cao Việt Nam). Không sao chép nhân vật, tên hay logo của game khác.

## Lệnh
- `npm install`, rồi `npm run dev`: chạy thử, tự tải lại khi sửa code
- `npm run build`: bản web nhiều file trong `dist/web/`
- `npm run single`: gộp thành một file `dist/baopaddy.html`, mở thẳng hoặc đăng lên web đều chạy
- `python3 scripts/test.py [cảnh...]`: chơi thử tự động, ảnh lưu ở `shots/`. Chạy `npm run single` trước. Cần `pip install playwright` và Google Chrome (tự tìm ở chỗ cài mặc định, không cần `playwright install`). Trên Windows chạy bằng `python` và đặt `PYTHONIOENCODING=utf-8` để in được tiếng Việt. Các cảnh: title play close buf wide pond fire spring folk ward inside houses bighouses village village2 village3 chop fall goc rock shatter ride winter ghep ghepin fp phone (phone chụp thêm `phone_ghep`, `phone_doc`)
- `python3 scripts/coop.py`: thử Chơi cùng với hai trình duyệt riêng (tạo phòng, vào bằng mã và link mời, đi, nhảy, cưỡi trâu, vào nhà, đổi đồ, ghé nhà tự ghép của nhau, rời phòng), ảnh `shots/coop_*.png`. Thêm `nha` thì chỉ thử phần nhà tự ghép (khoảng một phút). Tự bật máy chủ PeerJS trên máy (gói `peer`, cổng 9000, trang mở với `?peer=127.0.0.1:9000`). `--cloud` thì dùng máy chủ PeerJS công khai như bản đăng web.

- Đăng web: repo GitHub `CuongM02/baopaddy` (công khai). Đẩy lên nhánh `main` thì GitHub Actions (`.github/workflows/pages.yml`) tự `npm run build` và đăng `dist/web` lên https://cuongm02.github.io/baopaddy/ sau khoảng một phút. Vì vậy chỉ đẩy khi test đã qua. Git trong repo này ký tên bằng địa chỉ no-reply của GitHub, đừng đổi sang email thật. `_ref`, `dist`, `shots` không đưa lên.

Sau mỗi thay đổi về hình hoặc luật chơi: chạy `npm run single && python3 scripts/test.py`, đọc kết quả ("SAI" hoặc "LỖI" là hỏng) và MỞ ảnh ra xem.

## Bản đồ code
| File | Nội dung |
|---|---|
| `src/main.js` | Trạng thái `G`, ô đất, hành động (`ctx()`), câu cá, nấu ăn, chế độ xây (`startBuild`, `placeSpot`, `place`, `unbuild`), tủ đồ `ward`, dân làng (`talk`, `gift`, học công thức; lịch theo giờ `DAY`, `plan`, tìm đường A* `vGrid`/`route`, dáng làm việc `folkPose`), thú nuôi và thú cưng (`buddyAI`), quạ (`stepCrows`), bản đồ và sương mù (bản đồ lớn thu phóng được: `mapZoom`, `mz`, `mcx/mcz`; bản đồ nhỏ lăn chuột đổi `miniSpan`), thời tiết, vòng lặp `step(dt)` |
| `src/frame.js` | Nhà tự ghép từng mảnh, phần luật: khung nhà `frames` (lưu ở `G.st`), chỗ ghép `slots`, chỗ tựa `stable`, dựng lại `rebuild`, ghép `attach`, dỡ `detach`, nhà của bạn chơi cùng `setPal`/`unpack`/`ghosts`, mặt sàn `floorAt`, va chạm `pushFrames`, cửa tự mở và cắt mái `stepFrames`, bày đồ `itemSpot` |
| `src/pieces.js` | Nhà tự ghép, phần hình: `pieceGeo(mảnh, vật liệu)` (dựng khi cần, dùng chung), mái liền khối `roofGeo`, vật liệu cắt được để nhìn vào trong `cutM`/`wallM`, khối vát ít đỉnh `chunk` |
| `src/home.js` | Trong nhà: căn phòng `room(kiểu, rộng, sâu)` theo `ROOMSTYLE`, mô hình nội thất `furn(k)` |
| `src/terrain.js` | Bản đồ 720×720 m (`HALF` 360, `EDGE` 333): 10 vùng (`BIOMES`, `biomeAt`), độ cao `H(x,z)`, hồ, sông, đường mòn, mặt hồ lớn `lakeWater`, ảnh bản đồ `mapCanvas`; xuất lại `VILLAGES, villageAt, villageNear, villageCol` từ vplan |
| `src/vplan.js` | Bố cục 6 làng (Lúa, Hoa, Tre, Phong, Cát, Chài), chỉ có dữ liệu và toán: danh sách `items` theo toạ độ cục bộ (đổi sang toạ độ thế giới khi nạp), san nền `vTerrain`, vẽ đường làng `vDraw`, va chạm hàng rào `villageCol`, chỗ đứng dân làng `folk`, chỗ đến theo giờ `spots` (nha, lam, san), thú `ani`, đàn vịt `ducks` |
| `src/village.js` | Dựng mô hình cho các mục trong vplan: đình, cổng làng (5 kiểu, biển tên vẽ bằng canvas), cây đa, lũy tre, ao sen, ruộng nước, luống hoa, chuồng, cầu, cầu tàu, thuyền, nhà sàn trên nước; cây trồng nhẹ `fieldGeo`; ẩn làng ở xa `updateVillages` |
| `src/flora.js` | Cây cỏ theo vùng với LOD theo khoảng cách, cỏ và hoa quanh người chơi, va chạm `pushOut`/`nearSolid`, quà thiên nhiên `forage`; cây bị chặt: bản sao `treeProxy` (khoét vết rìu `carve`, đổ), gốc cây còn lại `L.S` |
| `src/stumps.js` | Đào gốc cây: bản sao gốc `digger(id)` có bộ rễ `rootGeo(loài)`, ụ đất quanh gốc `pitGeo` bám theo mặt đất, gốc bật lên lật nghiêng rồi chìm (`stepStumps`) |
| `src/rocks.js` | Đá bị đập: `cracker(hình, ma trận)` làm bản sao để khắc vết nứt theo từng nhát (`hit`), vỡ theo đúng vết nứt thành mảnh có mặt vỡ (`shatter`), mảnh rơi lăn rồi chìm (`stepShards`) |
| `src/world.js` | Trời, núi xa, ao, nhà, lửa trại, vật cản `col` trong vườn nhà |
| `src/folk.js` | Nhân vật chibi `chibi(look)` cho người chơi và dân làng (người và 8 loài thú `SPECIES`; nón, áo, phụ kiện, màu vải), thú nuôi `quad` (có lợn `lon`), quạ `crow`, mô hình công trình `building(k)` (cả 7 kiểu nhà mới; cánh cối xay ở `userData.spin`), hình mờ `ghostOf` |
| `src/hair.js` | Đầu người `humanHead`: 23 kiểu tóc nam nữ `HAIRS`, màu tóc `HAIRC`, màu da `SKIN`, mặt, lông mày |
| `src/characters.js` | Trâu, gà, vịt, thỏ, hươu; bộ dụng cụ cầm tay `toolSet` |
| `src/crops.js` | Cây trồng 4 giai đoạn, luống đất, đá, gỗ, gạch lát, đèn lồng |
| `src/materials.js` | Shader, bảng màu bốn mùa `PAL`, lông `fur()`, uniform chung `U` |
| `src/textures.js` | Texture vẽ bằng code: gỗ, đá, vải, rơm, vỏ cây, đất, lá |
| `src/post.js` | AO, bloom, chỉnh màu, khử răng cưa, bảng `QUALITY` |
| `src/kit.js` | Toán và cách dựng hình: `part`, `bake`, `blob`, `limbTube`, `leafBlade`, `box` |
| `src/data.js` | Icon SVG, giá, nhiệm vụ, quà rừng `FORAGE`, cá `FISH`, nguyên liệu `MATS`, công thức `RECIPES` (bếp lửa, lò nướng, bàn chế tạo), công trình `BUILD` (nhà có `house:1` và `room:[rộng, sâu]`), nội thất `FURN`, quần áo `WEAR`, thú nuôi `ANIMALS`, thú cưng `PETS`, dân làng `VIL`, tính cách thú `TRAITS` |
| `src/sound.js` | Âm thanh và nhạc tổng hợp |
| `src/net.js` | Chơi cùng, phần đường truyền: PeerJS (WebRTC), chủ phòng là đầu mối hình sao (`create`, `join`, `send`, `leave`), mã phòng 5 chữ, kiểu tin nhắn ghi ở đầu tệp, lọc tin từ máy khác (`cleanS`, `cleanL`, `cleanN`) |
| `src/mates.js` | Chơi cùng, phần trong game: capy của bạn bè (`chibi` + trâu riêng khi cưỡi), nội suy vị trí (`sample`, trễ `DELAY`), dáng `pose` chép theo capy trong `step()`, bảng tên `#tags`, chấm bản đồ `pins`, bảng `#coop` (phím P), link mời `?phong=MÃ`, nút Đến chỗ bạn (`warpTo` trong main.js) |

## Cách dựng hình
- `part(hình, màu, vị trí, xoay, tỉ lệ, loại)`; `bake([...])` gộp nhiều part thành một mesh; `mk([...])` trả về mesh có bóng đổ.
- Loại vật liệu tự suy ra từ MÃ MÀU theo bảng `reg(...)` trong `kit.js`. Màu mới mà không đăng ký sẽ thành nhựa trơn. Đăng ký thêm, hoặc truyền `CLS.wood`, `CLS.stone`... ở tham số cuối.
- `blob(khối elip)` nặn thân liền khối; bọc `fur(geo, dài, dày, mặt)` để có lông.
- Mặt trước của mọi nhân vật hướng về +z.

## Điều dễ sai
- Không có mảng `NaN`: kẹp giá trị trước khi `pow` hoặc `sqrt`. Một đỉnh NaN làm hỏng cả mesh.
- Màu phải để ở dạng tuyến tính tới `post.js`; chỉ `Grade` mới tone map và đổi sang sRGB.
- Cỏ và hoa nằm ở layer 1 để không vẽ vào mặt nước phản chiếu.
- Vật tĩnh phải gộp bằng `bake` hoặc `InstancedMesh`. Đừng tạo hàng trăm mesh lẻ.
- Số ngẫu nhiên lúc dựng cảnh dùng `R`/`rr` có hạt giống cố định. Thêm lời gọi ở giữa sẽ xê dịch vị trí cây cỏ phía sau.
- Bản lưu nằm trong localStorage, khóa `baopaddy1`. Thêm trường mới vào `fresh()` để bản lưu cũ vẫn mở được. Trường dạng object (`res`, `seed`) được trộn với mặc định trong `setup()`.
- Game tự lưu khi rời trang (`pagehide`), nên muốn thử một bản lưu khác thì phải chặn lần lưu đó trước khi tải lại.
- Công trình nhiều ô: ô gốc là `{t:'b', b:loại, r, w, d}`, các ô còn lại là `{t:'occ', at:ô gốc}`; dùng `buildAt(k)` để tìm ô gốc. `r` của công trình mới là số lần xoay 90 độ, lều trong bản lưu cũ ghi radian: luôn đọc qua `rAng(t)`.
- Thú nuôi và thú cưng nằm chung mảng `pets` với thú hoang để dùng lại vòng di chuyển; phân biệt bằng `p.farm`, `p.bud`.
- `obj.visible` phải là boolean: three.js so `=== false`, gán `0` thì vật vẫn hiện.
- Cây đã chặt lưu theo id trong `G.cut`; id do `flora.js` sinh theo thứ tự dựng, đổi thứ tự dựng cây sẽ làm lệch bản lưu cũ.
- Máy yếu tự hạ mức đồ họa trong `loop`. Thêm hiệu ứng nặng thì thêm cờ vào `QUALITY`.
- `n8ao` cần `postprocessing` đi kèm và giữ three ở r160; nâng three phải thử lại AO và Reflector.

- Phím: Space nhảy, E làm, F việc phụ, Tab gùi, B xây (trong nhà là bày nội thất), J sổ tay, C chế tạo (phải đứng cạnh bàn chế tạo `ban`), O tủ đồ, V đổi góc nhìn, M bản đồ, P chơi cùng, Esc đóng bảng đang mở, không có bảng nào thì mở Cài đặt (`settings()`: chơi cùng, trợ giúp, âm thanh, đồ họa, đổi mùa; các nút này không còn trên thanh nút). Trên máy tính không có nút Gùi, Xây dựng, Chế tạo, Góc nhìn (đã có phím); máy cảm ứng (`body.tc`) thì có, nằm trong Menu. Bấm lại phím để đóng hộp thoại (trừ khi đang gõ trong ô chữ).
- Chơi cùng: chỉ đồng bộ nhân vật (vị trí, hướng, tốc độ, cờ dáng `F` trong mates.js, dụng cụ, bộ đồ, tên) và nhà tự ghép, mỗi người vẫn một bản lưu, một vườn. Thêm dáng mới cho capy trong `step()` thì thêm cờ vào `F`, bật cờ trong `mine()` và vẽ trong `pose()` (độ cao khi cưỡi trâu cũng phải khớp: `RIDEY`). Đổi kiểu tin nhắn thì tăng `PROTO` trong net.js. Tin từ máy khác là dữ liệu lạ: tên chỉ gán bằng `textContent` (hoặc qua `esc` khi đưa vào `toast`), bộ đồ qua `cleanLook`. Bạn đang trong nhà thì ẩn (cờ `F.in`), mình trong nhà thì ẩn hết bạn; góc nhìn thứ nhất chỉ ẩn capy của mình, bạn bè vẫn hiện. Tên người chơi lưu ở khóa `baopaddy-name`, không nằm trong `G`. Chủ phòng thoát thì phòng tan, khách được báo.
- Vào nhà ngay tại chỗ, không có màn chuyển cảnh: đi qua cửa thì `enterHouse` dựng căn phòng trùng chỗ ngôi nhà, ẩn mái và tường ngoài (`houseShell` cho nhà chính), `setHole` cấm cỏ mọc trong phòng. Nhà sàn chính có bậc thang: người chơi đi lên sàn cao `DECK` (`me.up`, `me.fy`), không có nút E vào nhà.
- Trong nhà: biến `inside` (không lưu). Khi lưu, `G.p` là chỗ cửa ngoài. Đồ trong từng nhà ở `G.rooms['home' hoặc ô gốc]`, đồ chưa đặt ở `G.furn`. Dỡ nhà thì đồ về lại `G.furn`. Thêm logic ngoài trời mới thì nhớ bỏ qua khi `inside` (bơi, sương mù, thú cưng, mưa).
- Góc nhìn thứ nhất (`fpv`, phím V, không lưu): máy quay ở mắt capy (gốc + 1 m), nhìn theo hướng ngược `yaw` nên vòng di chuyển giữ nguyên; `fpPitch` dương là cúi xuống. `fpOn` là đang dùng thật (gùi, tủ đồ mở thì quay lại máy quay thường). Khi `fpOn`: ẩn capy, `me.ry` theo hướng nhìn (E làm đúng thứ đang nhìn), `U.pd = -1` để tắt khoét lá gần máy quay (`CLEAR` trong materials.js), trong nhà hiện đủ bốn tường và trần ván `ceiling()`. Test bật bằng `cam({fp: 1, fpPitch})`.
- Cưỡi trâu: lưng trâu ở chỗ ngồi cao 1,69 m, đáy thân capy cách gốc 0,16 m, nên gốc capy nâng 1,55 m. Đổi mô hình trâu hay capy thì đo lại (test kiểm độ cao 1,45–1,7).
- Nhân vật người (`sp: 'nguoi'`, mặc định trong `LOOK0`): đầu và tóc là MỘT khối `blob` trong `humanHead` (hair.js), mép tóc là chỗ khối tóc trồi ra khỏi khối đầu, màu ở mép được kéo gọn trong `post`. Tóc cạo sát (`shave`) gần trùng da đầu nên mép tóc vẽ theo `o.mask`. Mắt người lún sâu và dẹt hơn thú (`eyes(face, 1, -0.012, 0.3)`), không thì nhìn ngang mắt lồi ra như cái đĩa. Quai nón lá của người vòng dưới cằm (`hatParts(look, human)`).
- Kiểu tóc: mỗi kiểu một mục trong `HAIRS` (hair.js), `f(o)` ghép từ các hàm có sẵn của `kitOf`: khối nền `back`/`full`/`nape`/`shave`, mái `fringe`, phần rời `tail`, `long`, `braid`, `curls`, `tie`. Nam hay nữ do kiểu tóc quyết định (`nam: 1`), không có trường giới tính. Mũ ôm đầu làm tóc chọc thủng: xem `o.tight` (mũ len) và `o.cap` (mũ len, mũ rơm), thêm kiểu mới phải xem ảnh với cả mũ len, mũ rơm, nón lá rồi sửa số kiểu trong test.py. Khóa kiểu tóc tối đa 12 chữ (`cleanL` cắt).
- Bộ đồ có `hair`, `hc`, `sk`: thêm trường bộ đồ mới thì sửa cả `LOOKK` trong net.js, `cleanLook` trong mates.js và tăng `PROTO`. Bản lưu cũ chưa có `hair` mà là capy thì `fixLook` đổi thành người.
- Thanh dụng cụ 1–9: `sel` là ô đang cầm, `-1` là tay không. Người bấm số hoặc bấm ô thì gọi `choose(i)`: bấm lại đúng ô đang cầm là cất đi. Code thì gọi `pick(i)` (vượt hai đầu thì vòng lại), còn `pick(null)` là tay không. Trong `ctx()`, tay không cho `it = null`: vẫn nói chuyện, vuốt ve, nhặt, hái được, nhưng không múc nước.
- Gùi (Tab): nhân vật bên trái, đồ bên phải, 9 ô phím tắt 1–9 ở dưới cùng.
- Làng: sửa bố cục trong `vplan.js`. Nhà, ruộng, chuồng... có nền phẳng `pads`, độ cao `o.h`; ao và suối có mặt nước riêng thấp hơn nền làng 0,3 m (ao `o.ws`, suối lấy mẫu mỗi mét `o.sp`, nước tự chảy từ đầu cao xuống đầu thấp), vẽ bằng `waterMat` trong village.js; game hỏi mặt nước đó qua `pondAt(x, z)` (câu cá, múc nước, bản đồ). Đừng khoét xuống tận `WL`: làng ở cao sẽ thành hố sâu vài mét. Hàng rào chuồng chừa cổng rộng 2 m ở mặt trước (`rectSegs`) hoặc quanh góc `gate` (`roundSegs`), va chạm theo đúng các đoạn rào. Dân làng có `at:'v:<làng>'` đứng ở `V.folk` theo thứ tự trong `VIL`. Thú làng có `p.vil`, không đặt tên lại được.
- Lịch dân làng (chỉ dân `at:'v:'`): `DAY` chia ngày thành ngu, nha, lam, san, lam2, san2. Chỗ đến lấy từ `V.spots` mà vplan rút ra từ các mục (cửa nhà, ruộng, vườn, chuồng, cầu tàu, sân đình, gốc đa...), việc chính theo `v.job` trong `VIL`. Người chơi ở xa hơn 50 m thì dân đến nơi ngay, gần thì đi bộ theo đường A* trên lưới 0,5 m `vGrid` (dựng sẵn lúc tải). Thêm vật cản mới vào làng thì nhớ thêm vào `villageCol`, nếu không lưới tìm đường không biết. Test đóng băng dân bằng `f.w = 99`.
- Ruộng làng có hàng trăm khóm: dùng `fieldGeo` (vài trăm đỉnh), ĐỪNG dùng `cropGeo` (hàng chục nghìn đỉnh, chỉ dành cho ô ruộng nhà mình). Lần đầu dùng `cropGeo` cho ruộng làng ra 45 triệu đỉnh.
- Shader chèn thêm (`inj` trong `materials.js`) không được `normalize` vector có thể bằng 0: Chrome headless (SwiftShader) giữ NaN, bloom loang ra thành cả khung hình đen. GPU thật thường không lộ lỗi này, nên ảnh `test.py` bị đen là dấu hiệu.
- Chặt cây nhiều nhát (`chopTree`, `fell`, `stepTrees` trong main.js; số nhát `NEED`, tán `CROWN` quyết định đổ nghiêng tới đâu). Cây đang chặt dở nằm trong `held`: lớp chung không vẽ nó, bản sao `treeProxy` vẽ thay bằng InstancedMesh 1 bản, cùng ma trận với lớp để gió và màu lá khớp. Thuộc tính theo cây (`aP`) lấy từ kho `shareGeo`, hình dùng chung với lớp nên ĐỪNG `dispose`. Vết rìu là khoét thật: khúc thân quanh `CUTY` được chia nhỏ (`subdiv`) rồi `carve` đẩy đỉnh vào hình nêm chữ V. Nhát cuối: cây vào `cut`, gốc vẽ bằng `L.S` của lớp có `stump` (va chạm bán kính 0,3), thân ngọn đổ ra xa người chặt rồi chìm xuống đất. Giữ E thì chặt tiếp đúng cây đó. Test giữ bản sao khỏi tự liền bằng `chops.get(id).t = -9999`.
- Cây mọc lại và đào gốc (`regrow`, `digStump`, `stepDigs` trong main.js): `G.cut[id]` ghi ngày chặt, cây có phần lẻ theo giờ, đá là số nguyên; `-1` là đã đào cả gốc, không bao giờ mọc lại (`dug`). Để gốc thì sau `SPROUT` ngày nhú chồi, lớn dần tới `GROW` (4) ngày, cỡ hiện tại ở `young` (tính lại mỗi giờ trong game, flora.js thu nhỏ ma trận của lớp để vẽ). Dưới `TALL` (0,8) thì chưa chắn đường, chưa chặt được; từ đó trở lên `grown()` coi như cây thật. Muốn hỏi cây còn đứng không thì dùng `nearSolid` hoặc `solidsNear().cut`, đừng hỏi thẳng `cut.has`. Gốc còn trong đất thì ô đó không cuốc, không xây được (`nearStump` trong `free`), riêng nền nhà tự ghép thì đè lên được và cây bên dưới ngừng mọc. Đang đào dở cũng nằm trong `held`. Thử theo ngày thì đặt `G.day` đủ lớn trước, ngày chặt âm sẽ bị hiểu là đã đào gốc.
- Đập đá nhiều nhát (`smashRock`, `smashTile`, `stepSmash` trong main.js; Map `smash`, khóa là id tảng đá hoặc `'tile:i,j'` cho đá trong vườn). Số nhát `smashNeed(sc)`: đá vườn 3, tảng to tới 5. Tảng đá đang đập cũng nằm trong `held` như cây (lấy hình và ma trận qua `solidSrc(id)`), đá vườn thì ẩn nhóm của ô rồi vẽ bản sao. Vết nứt là dải tam giác bám theo chỗ mặt đá cắt một mặt phẳng uốn sóng qua điểm bổ, dài thêm mỗi nhát; nhát cuối cắt hình theo các mặt phẳng đó (`slab`: `clipPlane` + bịt mặt cắt) nên mảnh vỡ khớp đúng vết nứt. Gọi `shatter()` TRƯỚC `free()` (mảnh lấy chỗ của bản sao trong cảnh). Vân đá trên mặt cắt chiếu theo pháp tuyến từng tam giác, chiếu cố định theo trục sẽ thành sọc. Test chọn tảng đá phải kiểm `ctx().chop === id`: thú hoang đứng gần sẽ nhận nút E thay cho đá.
- Id cây (`flora.js`) là `seed*100000 + ô lưới`, không phụ thuộc thứ tự dựng, nhưng lưới tính từ `-EDGE` nên đổi kích thước bản đồ là đổi id. Khi đó tăng `idv` trong `fresh()` và điều kiện trong `setup` (hiện là 3): bản lưu cũ sẽ bị xoá `G.cut`, `G.fg`.
- Bố cục bản đồ giãn theo `SC` (1,5) trong `terrain.js`: tâm vùng `SEEDS`, `LABELS`, `LAKES`, `RIVER`, `TRAILS` (điểm xa vườn hơn 40 m) nhân `SC`; hằng số độ cao theo vị trí (vách núi, ruộng bậc thang, đầu sông) viết theo `z / SC`. Vườn nhà quanh gốc toạ độ không giãn. Toạ độ làng trong `vplan.js` là số tuyệt đối, dời làng xong phải xem lại nước và dốc quanh làng (Chài cần bờ hồ ở x ≈ +15, suối Làng Hoa phải chạm sông).
- Sương mù bản đồ có `FOGN` = 60 ô mỗi cạnh (mỗi ô 24 m). Đừng đổi `FOGN`, vì bản lưu ghi theo chỉ số ô.

- Nhà tự ghép (`ghep` trong main.js: bảng B → Nhà gỗ, đá, tre; phím 1–9 chọn mảnh, 0 dỡ, Q đổi vật liệu, R xoay): mỗi khung nhà trong `G.st` là `{x, z, a, y, p, f}`, mã mảnh ghi ở đầu `frame.js`. Một ô nhà `S` = 2,6 m (hai ô đất), một tầng `WH` = 2,6 m. Giá ở `PMATS`, tên ở `PIECES` (data.js). Thêm loại mảnh mới: thêm vào `PIECES`, `PMATS`, icon `g_<mã>`, hình trong `MAKE` (pieces.js), chỗ ghép trong `slots`, chỗ tựa trong `stable`, va chạm trong `rebuild`.
- Nhà tự ghép vẽ bằng InstancedMesh theo từng loại mảnh, `rebuild` dựng lại cả khung sau mỗi lần ghép; mái tốn công nhất nên giữ lại khi chữ ký `F.sig` không đổi. Hình mảnh nằm trong `cache`, ĐỪNG `dispose`. Hình chỉ được dựng lúc chơi, không dựng lúc nạp tệp (`bake` gọi `R()`, sẽ xê dịch cây cỏ). Trụ góc, chân móng, kè đá, bậc thềm trước cửa tầng trệt là tự mọc, không lưu.
- Độ cao người chơi: `me.base` là chỗ chân đứng (chưa kể nhảy `me.jy`), `me.on` là đang đứng trên nhà tự ghép; `standOn` lo bước bậc, cầu thang, rơi. Code ngoài trời mới mà lấy độ cao bằng `H(x, z)` thì nhớ xét `me.on`. Thú cưng có `p.gy`. Vật cản tròn khác (thú, dân làng) coi nền nhà là khối đặc.
- Đứng dưới mái (`under`): mái, tầng trên và tường phía máy quay bị `discard` trong shader (uniform `CUT`), bóng đổ vẫn còn. Khi đang ghép (`ghep`) hoặc góc nhìn thứ nhất thì không cắt. Cỏ, hoa, bụi, gốc cây, quà rừng không hiện trong nền nhà (`setFloors`, `bare` trong flora.js).
- Nhà tự ghép khi Chơi cùng: máy nào cũng gửi `G.st` của mình (`sendHomes` trong mates.js, căn nào đổi thì gửi lại cả căn, tin `n` chia phần vì PeerJS bỏ tin JSON quá 16 KB), chủ phòng giữ bản cuối (`homes` trong net.js) để gửi cho người vào sau. Bên nhận lọc qua `unpack` (mảnh mới trong `PIECES` thì sửa `fits`), rồi `setPal` đưa vào `frames` với `F.own = 'b' + số của bạn`. Vì nằm chung `frames` nên sàn, va chạm, cửa, cắt mái chạy y như nhà mình; code nào SỬA nhà (dỡ, ghép, bày đồ, lưu) phải bỏ qua `F.own`.
- Nhà của bạn trùng chỗ với nhà, luống đất, công trình của mình (`clash`) thì nằm ở `ghosts`: hiện mờ, không đứng lên được. Cây, đá (`away` trong flora.js), quà rừng (`q.mask`), cỏ dại gỗ đá trong vườn (`hushed`) nằm dưới nhà bạn thì tạm ẩn, không đụng tới bản lưu; bạn rời phòng thì `grounds()` cho hiện lại. Nội thất trong nhà bạn chỉ dùng nhờ (ngồi, ngủ, nấu).
- Công trình dựng sẵn (`BUILD`), ruộng vườn, nhà sàn chưa đồng bộ.

- Điện thoại chơi nằm ngang: cầm dọc thì `#turn` che cả game và nhắc xoay (chỉ khi `body.phone`, tức máy cảm ứng có cạnh ngắn dưới 600; máy tính bảng vẫn chơi dọc được). `landscape()` (bấm Vào chơi hoặc nút trong `#turn`) vào toàn màn hình rồi khóa hướng ngang; iPhone không cho khóa nên chỉ có màn nhắc. Bố cục ngang nằm gọn trong khối `@media (orientation: landscape) and (max-height: 520px)` ở cuối style.css: nút cần xoay bên trái, nút tròn bên phải, thanh dụng cụ ở giữa, `--sl`/`--sr` chừa tai thỏ. Thêm nút hay bảng mới thì xem thử ở 740×340 và 844×390. Câu nhắc có phím (E, R, Esc) phải có bản cho `touch`.

## Thay bằng mô hình .glb
1. Đặt file vào `public/models/`, ghi nguồn và giấy phép vào `public/models/CREDITS.md`. Chỉ dùng CC0 hoặc loại cho phép dùng trong game.
2. Nạp bằng `GLTFLoader` từ `three/addons/loaders/GLTFLoader.js`, bật `castShadow` và `receiveShadow`, chỉnh tỉ lệ (capy cao khoảng 1.8 m tính cả nón).
3. Nhân vật có xương: dùng `AnimationMixer`, nối các đoạn đứng, đi, chạy, cuốc vào phần "hero" trong `step()`; hàm dựng phải trả về cùng các khóa `root, body, head, aL, aR, lL, lR, hold` hoặc sửa `step()` cho khớp.
4. Lưu ý: `npm run single` hiện chỉ gộp JS và CSS. Có .glb thì dùng `npm run build`, hoặc nhúng base64.

## Việc nên làm tiếp
1. Dân làng: nhiệm vụ riêng theo mức tim, vào được nhà của dân trong làng, chợ phiên ở sân đình
2. Lai giống hoa (ghép màu hạt), thú nuôi có con kế thừa tính cách
3. Hang động ở núi tuyết, khu rừng ẩn có thú hiếm
4. Nội thất treo tường (tranh, kệ), đổi màu sàn và tường trong nhà
5. Thay capy và trâu bằng mô hình .glb có xương
6. Chơi cùng: chuyển chủ phòng khi chủ phòng thoát, thấy thú cưng đi theo bạn, chat nhanh hoặc biểu cảm, cùng xây chung một căn nhà, thấy công trình dựng sẵn và vườn của nhau, cùng một thế giới (vườn chung) thì cần máy chủ riêng
7. Nhà tự ghép: thêm kiểu mảnh (nửa tường, cửa sổ tròn, ống khói), sơn màu tường
