// Việc dân làng nhờ: mỗi người có ba việc riêng, thân hơn mới nhờ việc sau; làm hết thì thỉnh thoảng lại nhờ việc nhỏ trong ngày.
// Đang nhận tối đa MAXJ việc, ghi ở G.job[id dân] = { i (việc thứ mấy), n (đã làm được) } hoặc { d: 1, k, q, c } (việc trong ngày: món, số, xu).
// Đã xong mấy việc riêng: G.vil[id].ask. Ngày đã làm hoặc từ chối việc nhỏ: G.vil[id].ad.
import { $, floor, min } from './kit.js';
import { seedIc, IC, VIL, MATS, FURN, SAPS, WEAR, CROPS, RNAME } from './data.js';

export const MAXJ = 3;
/** Cách mỗi người xưng hô: [tự xưng, gọi người chơi]. */
const XH = {
  tu: ['bà', 'cháu'], man: ['mình', 'bạn'], lua: ['anh', 'em'], bong: ['Bông', 'bạn'], truc: ['lão', 'cháu'], may: ['chị', 'em'], ven: ['chú', 'cháu'], suong: ['mình', 'bạn'],
  v_mai: ['chị', 'em'], v_gio: ['ta', 'cháu'], v_thong: ['chú', 'cháu'], v_na: ['Na', 'bạn'], v_ro: ['già', 'cháu'], v_truc: ['Trúc', 'bạn'], v_bach: ['cụ', 'cháu'], v_dao: ['chị', 'em'],
  v_sa: ['mình', 'bạn'], v_hien: ['bà', 'cháu'], v_ngu: ['ông', 'cháu'], v_van: ['cô', 'cháu'],
};
/* Mỗi việc: h (số tim cần), t (lời nhờ), ok (lời cảm ơn), r (quà: [xu, { món: số }]) và một trong ba kiểu:
 *   need { món: số }         mang đồ tới
 *   to 'id', w               cầm hộ món w tới cho một người khác
 *   ev 'việc', n, w          làm gì đó n lần ('việc' là tên trong bump() của main.js), w là câu tả việc */
const JOBS = {
  tu: [
    { h: 0, need: { go: 5 }, t: 'Lưng bà dạo này mỏi quá, mà củi đun bếp sắp hết. Cháu chặt giúp bà ít gỗ được không?', ok: 'Củi khô thế này đun cả tuần. Bà có gói hạt bí để dành, cháu cầm về trồng nhé.', r: [20, { 's:bi': 4 }] },
    { h: 1, to: 'v_bach', w: 'hũ dưa của bà Tư', t: 'Bà muối hũ dưa này cho ông Bách bên Làng Phong. Xa quá bà đi không nổi, cháu cầm sang hộ bà nhé.', ok: 'Dưa bà Tư muối đây mà! Ngày trẻ bà ấy nấu cỗ cho cả làng này đấy. Cảm ơn cháu đã mang sang.', r: [45, { 'm:go': 6 }] },
    { h: 3, need: { bi: 2, trung: 2, bot: 1 }, t: 'Mai cháu nội về chơi, bà muốn nướng mẻ bánh bí như hồi xưa. Cháu kiếm giúp bà hai quả bí, hai quả trứng với ít bột gạo nhé.', ok: 'Đủ cả rồi! Để bà nướng. Cái kệ này ông nhà bà đóng, bà cho cháu để sách.', r: [80, { f_ke: 1 }] },
  ],
  man: [
    { h: 0, ev: 'fish', n: 2, w: 'Câu 2 con cá', t: 'Bạn biết câu cá chưa? Ra ao câu thử hai con đi, xong quay lại mình thưởng mồi ngon cho!', ok: 'Giỏi ghê! Mồi đây, có mồi thì cá cắn nhanh hơn hẳn.', r: [20, { moi: 5 }] },
    { h: 1, to: 'v_van', w: 'cuộn chỉ lưới', t: 'Cô Vân ở Làng Chài đặt mình cuộn chỉ đan lưới. Bạn tiện đường ra Hồ Gương thì đưa giúp mình nha.', ok: 'Chỉ chắc quá, đan lưới khỏi lo đứt. Cháu cầm ít vỏ sò về chơi nhé!', r: [40, { so: 3 }] },
    { h: 3, need: { nhua: 2, 'm:tre': 4 }, t: 'Mình muốn treo thêm đèn quanh sạp cho tối đỡ buồn. Cần bốn cây tre với hai cục nhựa thông, bạn kiếm giúp nha.', ok: 'Tối nay sạp sáng trưng cho coi! Mình làm dư một cái đèn, tặng bạn đó.', r: [60, { f_den: 1 }] },
  ],
  lua: [
    { h: 0, need: { nam: 3 }, t: 'Anh thèm xôi nấm mà lười đi hái. Nhặt cho anh ba cây nấm đỏ dưới gốc phong nhé?', ok: 'Nấm tươi rói! Ngồi xuống đây, lửa đang đượm.', r: [40, { 'sap:maple': 1 }] },
    { h: 1, ev: 'chop', n: 4, w: 'Chặt 4 cây', t: 'Mùa đông sắp tới, anh phải trữ củi. Em chặt bốn cây, gỗ em cứ giữ, anh chỉ cần cành khô thôi.', ok: 'Cành khô chất đống thế này là yên tâm rồi. Nhựa thông đây, dán gì cũng chắc.', r: [45, { nhua: 3 }] },
    { h: 3, ev: 'tent', n: 1, w: 'Dựng lều ở một vùng xa', t: 'Em ngủ ngoài trời bao giờ chưa? Dựng thử một cái lều ở vùng xa đi, rồi về kể anh nghe.', ok: 'Nghe gió rừng cả đêm thích chứ hả? Em đúng là dân đi rừng rồi đấy.', r: [90, { 'm:tre': 6, soi: 6 }] },
  ],
  bong: [
    { h: 0, need: { hoa: 4 }, t: 'Bông muốn kết một vòng hoa thật to mà hái mãi chưa đủ. Bạn hái giúp Bông bốn bông hoa dại nha!', ok: 'A, đẹp quá! Bông cho bạn dâu rừng nè, ngọt lắm!', r: [20, { dau: 3 }] },
    { h: 1, to: 'suong', w: 'lá thư của Bông', t: 'Bông viết thư cho bạn Sương ở Núi Tuyết! Mà Bông sợ lạnh… Bạn đưa giúp Bông nha!', ok: 'Thư của Bông hả? Ấm lòng ghê! Nhắn Bông là mình cũng nhớ bạn ấy nha.', r: [60, { tuyet: 1 }] },
    { h: 3, need: { mutdau: 1, banhthong: 1 }, t: 'Bông tổ chức tiệc trà cho mấy bạn thỏ! Bạn mang giúp Bông một hũ mứt dâu với một cái bánh hạt thông được không?', ok: 'Các bạn thỏ thích lắm! Bông tặng bạn chậu cây Bông chăm từ bé đó.', r: [110, { f_cay: 1 }] },
  ],
  truc: [
    { h: 0, need: { mang: 2 }, t: 'Lão thèm đĩa măng xào mà cái chân đau, chẳng ra rừng được. Cháu nhặt giúp lão hai mụt măng nhé.', ok: 'Măng đầu mùa, ngọt lắm. Cầm mấy cây tre già này về mà dựng hàng rào.', r: [30, { 'm:tre': 6 }] },
    { h: 1, ev: 'trong', n: 2, w: 'Trồng 2 cây con', t: 'Rừng là của mọi người. Cháu đào gốc cây lấy cây con, trồng lại hai cây cho lão vui.', ok: 'Trồng cây hôm nay, mai sau có bóng mát. Lão quý cháu lắm.', r: [60, { 'sap:bamboo': 2 }] },
    { h: 3, to: 'v_ro', w: 'cây sáo trúc', t: 'Già Rơ bên Làng Tre là bạn vong niên của lão. Cháu đưa cây sáo này cho ông ấy, dặn là lão vẫn khỏe.', ok: 'Cây sáo của ông Trúc! Tiếng sáo này già nghe từ thời trai trẻ. Cháu nhắn ông ấy qua nhà rông chơi nhé.', r: [90, { 'm:tre': 10, phan: 4 }] },
  ],
  may: [
    { h: 0, need: { soi: 6 }, t: 'Chị đang dệt dở tấm chiếu thì hết cỏ sợi. Em cắt giúp chị sáu bó được không?', ok: 'Cỏ dài, đều, đẹp quá. Chị gửi em ít lúa giống nhà chị.', r: [25, { 's:lua': 6 }] },
    { h: 1, need: { hoa: 3, dau: 2 }, t: 'Chị muốn thử nhuộm vải màu hồng. Kiếm giúp chị ba bông hoa dại với hai quả dâu rừng nhé.', ok: 'Lên màu hồng phấn luôn! Để dành may áo cho bé Bông.', r: [50, { soi: 5 }] },
    { h: 3, need: { long: 3 }, t: 'Trời trở lạnh rồi. Ba túm lông cừu thôi là chị đan đủ khăn cho cả ruộng bậc thang này.', ok: 'Ấm rồi! Tấm thảm này chị dệt cho em, trải trong nhà cho êm chân.', r: [120, { f_tham: 1 }] },
  ],
  ven: [
    { h: 0, need: { ca: 2 }, t: 'Suỵt! Sáng giờ chú chưa được con nào. Cháu câu cho chú hai con, con gì cũng được, đừng kể ai nghe nha.', ok: 'Hà hà, tối nay có nồi canh chua rồi. Mồi đây, coi như hai chú cháu huề.', r: [35, { moi: 5 }] },
    { h: 1, ev: 'swim', n: 1, w: 'Bơi ra giữa Hồ Gương', t: 'Phao của chú trôi ra giữa Hồ Gương mất rồi. Cháu bơi ra giữa hồ xem giúp chú một cái.', ok: 'Nó mắc vào bè sen à? Thôi thế là yên tâm, chiều chú chèo thuyền ra lấy.', r: [50, { sen: 1 }] },
    { h: 3, need: { chep: 2, sen: 1 }, t: 'Giỗ ông cụ nhà chú phải có cá chép om với chè sen. Cháu lo giúp chú hai con cá chép, một bông sen nhé.', ok: 'Đầy đủ quá, ông cụ chắc vui lắm. Cái rương này đựng đồ câu được lắm đấy.', r: [100, { f_ruong: 1 }] },
  ],
  suong: [
    { h: 0, need: { go: 6, nhua: 1 }, t: 'Brrr! Mình nhóm lửa mãi không lên. Bạn cho mình sáu khúc gỗ với cục nhựa thông làm mồi lửa nha?', ok: 'Ấm quá trời! Hoa tuyết nè, pha trà uống cho ấm bụng.', r: [40, { tuyet: 1 }] },
    { h: 1, ev: 'mine', n: 4, w: 'Đập 4 tảng đá', t: 'Đá lăn chắn mất lối lên suối nước nóng rồi. Bạn đập giúp bốn tảng đá, chỗ nào cũng được, luyện tay luôn!', ok: 'Tay bạn khỏe thật đó. Mình nhặt được mấy cục quặng, bạn lấy đi.', r: [60, { quang: 3 }] },
    { h: 3, ev: 'cave', n: 1, w: 'Vào hang ở sườn Núi Tuyết', t: 'Đêm qua mình thấy ánh xanh hắt ra từ một cái hang ở Núi Tuyết. Mình sợ lắm, bạn vào xem giúp mình được không?', ok: 'Cả hang toàn pha lê á? Lần sau cho mình đi với nha!', r: [120, { mulen: 1, tuyet: 2 }] },
  ],
  v_mai: [
    { h: 0, ev: 'water', n: 5, w: 'Tưới 5 ô đất', t: 'Trồng hoa hay trồng rau cũng phải siêng tưới. Em tưới đủ năm ô đất ở vườn em đi, rồi chị cho hạt quý.', ok: 'Tay siêng thì cây tươi. Hạt đèn lồng đó, trồng khéo nha em.', r: [25, { 's:den': 2 }] },
    { h: 1, to: 'v_gio', w: 'bó hoa khô', t: 'Ông Gió hay ho mỗi khi trở trời. Em đem bó hoa khô này lên gò cối xay cho ông pha nước uống giúp chị.', ok: 'Con bé Mai chu đáo thật. Hô hô, uống vào là hết ho ngay! Bột mới xay đây, cháu cầm về.', r: [35, { bot: 3 }] },
    { h: 3, need: { trahoa: 1, banhdau: 1 }, t: 'Hội hoa sắp tới chị muốn đãi khách trà hoa tuyết với bánh dâu kem. Em làm giúp chị mỗi thứ một phần nhé?', ok: 'Vừa thơm vừa đẹp! Bình hoa này chị nặn, tặng em cắm hoa.', r: [160, { f_binh: 1 }] },
  ],
  v_gio: [
    { h: 0, need: { lua: 4 }, t: 'Cối quay không mà chẳng có gì để xay. Cháu mang cho ta bốn bó lúa nếp nào!', ok: 'Hô hô, nghe cối reo kìa! Bột đây, về nhà nướng bánh.', r: [50, { bot: 3 }] },
    { h: 1, need: { go: 8, nhua: 1 }, t: 'Cánh quạt nứt một thanh rồi. Tám khúc gỗ với cục nhựa thông là ta vá được.', ok: 'Vững như mới! Gió lớn cỡ nào cũng không sợ.', r: [60, { phan: 5 }] },
    { h: 3, need: { quang: 2, cat: 2 }, t: 'Cái đồng hồ quả lắc của ta chết máy. Cho ta hai cục quặng với hai nắm cát, ta đúc lại bánh răng.', ok: 'Tích tắc, tích tắc! Chạy rồi! Ta làm dư một cái, cháu mang về treo cho vui cửa vui nhà.', r: [80, { f_dongho: 1 }] },
  ],
  v_thong: [
    { h: 0, ev: 'till', n: 4, w: 'Cuốc 4 ô đất', t: 'Làm ruộng là phải quen tay cuốc. Cháu về cuốc thử bốn ô đất, rồi ra đây chú chỉ cách bón phân.', ok: 'Đường cuốc thẳng đấy! Phân chú ủ đây, bón vào lúa lên vù vù.', r: [25, { phan: 5 }] },
    { h: 1, need: { da: 6 }, t: 'Bờ ruộng bậc ba sắp sạt, phải kè đá. Sáu tảng đá là đủ, cháu giúp chú với.', ok: 'Bờ chắc rồi, mưa mấy cũng không sợ. Cháu cầm ít lúa về ăn.', r: [45, { lua: 4 }] },
    { h: 3, ev: 'harvest', n: 12, w: 'Hái 12 cây đã chín', t: 'Mùa gặt cả làng đổi công cho nhau. Cháu hái đủ mười hai cây chín ở vườn cháu, chú sang gánh giúp một tay!', ok: 'Được mùa rồi! Cái bàn này chú đóng, ngồi ăn cơm mới là nhất.', r: [110, { f_ban: 1 }] },
  ],
  v_na: [
    { h: 0, ev: 'vuot', n: 3, w: 'Vuốt ve 3 bạn thú', t: 'Bạn có thích động vật không? Vuốt ve ba bạn thú đi, rồi kể cho Na nghe bạn nào mềm nhất!', ok: 'Na biết mà, bạn nào cũng mềm hết! Trứng của gà mái mơ nè.', r: [20, { trung: 4 }] },
    { h: 1, need: { bi: 2 }, t: 'Đàn lợn nhà Na đòi ăn bí hoài. Bạn cho Na hai quả bí ngô nha?', ok: 'Tụi nó ăn ngon lành luôn kìa! Cảm ơn bạn nhiều nhiều!', r: [75, { 's:bi': 3 }] },
    { h: 3, need: { flan: 1 }, t: 'Mai sinh nhật Na đó! Na chỉ ước có một cái bánh flan thôi à…', ok: 'Bánh flan thiệt nè! Đây là sinh nhật vui nhất của Na. Cho bạn cái đèn Na tự dán!', r: [60, { f_sao: 1 }] },
  ],
  v_ro: [
    { h: 0, need: { 'm:tre': 8 }, t: 'Mái nhà rông cao thì gió lùa, phải lợp lại một góc. Cháu chặt cho già tám cây tre.', ok: 'Tre thẳng, già vừa đúng độ. Thần gió sẽ phù hộ cháu.', r: [45, { mang: 2 }] },
    { h: 1, ev: 'mat', n: 6, w: 'Nhặt 6 nguyên liệu tự nhiên', t: 'Người Làng Tre sống nhờ rừng. Cháu đi nhặt sáu món của rừng, cỏ, hoa, cát, gì cũng được, cho quen lối.', ok: 'Cháu biết nhìn rừng rồi đó. Giữ lấy mà dùng.', r: [50, { soi: 8 }] },
    { h: 3, to: 'truc', w: 'ống cơm lam', t: 'Ông bạn Trúc của già ở Rừng Tre thích cơm lam nhất. Cháu đưa giúp già ống này, còn nóng đấy.', ok: 'Cơm lam của Rơ! Thơm mùi ống nứa. Cháu ngồi xuống ăn với lão một miếng đã.', r: [100, { f_tho: 1 }] },
  ],
  v_truc: [
    { h: 0, need: { 'm:tre': 4, soi: 2 }, t: 'Trúc nhận đan ba cái rổ mà thiếu tre. Bạn giúp Trúc bốn cây tre, hai bó cỏ sợi nha.', ok: 'Đủ rồi nè! Trúc đan xong ghế này thấy hợp với bạn lắm.', r: [30, { f_ghe: 1 }] },
    { h: 1, to: 'v_na', w: 'cái lồng gà nhỏ', t: 'Bé Na bên Làng Lúa đặt Trúc cái lồng cho gà con. Bạn đưa sang giúp Trúc nha, nhẹ lắm!', ok: 'Lồng xinh quá! Gà con của Na có nhà mới rồi!', r: [60, { trung: 3 }] },
    { h: 3, need: { mangxao: 1, chesen: 1 }, t: 'Trúc đan liền ba ngày quên cả ăn. Bạn nấu giúp Trúc đĩa măng xào với bát chè sen được không?', ok: 'Ngon muốn khóc luôn á. Bạn lấy bộ ghế dài này đi, Trúc đan bằng tre ngâm, bền lắm.', r: [90, { f_sofa: 1 }] },
  ],
  v_bach: [
    { h: 0, need: { go: 10 }, t: 'Cụ phải thay cái xà cho nhà thờ họ. Cháu kiếm mười khúc gỗ, cụ phơi dần là vừa.', ok: 'Gỗ tốt, vân đẹp. Nhà bền là nhờ người chọn gỗ.', r: [50, { da: 6 }] },
    { h: 1, to: 'tu', w: 'hộp trầu gỗ', t: 'Bà Tư gửi dưa mấy lần mà cụ chưa đáp lễ. Cháu đưa giúp cụ cái hộp trầu này, cụ tiện tay tiện đấy.', ok: 'Ông Bách tiện cái hộp này à? Khéo tay như hồi trẻ. Cảm ơn cháu, bà quý lắm.', r: [60, { trung: 4 }] },
    { h: 3, ev: 'tuong', n: 4, w: 'Tự ghép nhà: dựng 4 mảnh tường', t: 'Cụ muốn xem tay nghề cháu. Về dựng thử bốn bức tường, kiểu ghép từng mảnh ấy, rồi cụ chấm.', ok: 'Tường đứng thẳng, mộng khít. Cháu theo nghề mộc được đấy! Cái tủ này cụ cho làm vốn.', r: [120, { f_tu: 1 }] },
  ],
  v_dao: [
    { h: 0, need: { soi: 5 }, t: 'Đàn bò nhà chị hết cỏ khô mất rồi. Em cắt giúp chị năm bó cỏ nhé?', ok: 'Bò nhà chị gửi em bình sữa, mới vắt đó!', r: [25, { sua: 2 }] },
    { h: 1, ev: 'crow', n: 2, w: 'Đuổi quạ 2 lần', t: 'Lũ quạ dạo này lộng hành quá! Em đuổi chúng hai bận cho chừa, ở vườn em cũng được.', ok: 'Quạ nghe tên em là bay mất rồi! Chị gửi em ít hạt bí.', r: [60, { 's:bi': 5 }] },
    { h: 3, need: { banhbi: 1, sua: 2 }, t: 'Trời lạnh mà có bánh bí nóng với sữa ấm thì tuyệt. Em mang cho chị một cái bánh, hai bình sữa nha.', ok: 'Ăn một miếng là ấm cả người. Bếp củi này nhà chị có hai cái, em lấy một đi.', r: [130, { f_bep: 1 }] },
  ],
  v_sa: [
    { h: 0, need: { xr: 2 }, t: 'Canh tháp cả ngày khát khô cổ. Bạn hái cho mình hai quả xương rồng được không, coi chừng gai nha!', ok: 'Mát lạnh! Mình có ít cát mịn, nấu kính đẹp lắm, bạn lấy đi.', r: [60, { cat: 6 }] },
    { h: 1, need: { da: 8, cat: 4 }, t: 'Gió cát mài mòn chân tháp rồi. Tám tảng đá với bốn nắm cát là mình trát lại được.', ok: 'Tháp đứng vững rồi! Từ trên này mình trông chừng cả đồi cát cho bạn.', r: [70, { quang: 3 }] },
    { h: 3, need: { 'm:pha': 2 }, t: 'Nghe nói trong hang Núi Tuyết có pha lê sáng xanh. Có hai viên gắn lên đỉnh tháp thì người đi lạc đêm nào cũng thấy đường.', ok: 'Nhìn kìa, sáng như sao vậy! Cả sa mạc cảm ơn bạn.', r: [150, { f_gom: 1 }] },
  ],
  v_hien: [
    { h: 0, need: { long: 1 }, t: 'Bà dệt dở tấm chăn thì hết len. Cháu có túm lông cừu nào không?', ok: 'Len mềm quá. Cháu ngoan, bà cho gói cỏ sợi đã chuốt này.', r: [55, { soi: 6 }] },
    { h: 1, to: 'may', w: 'cuộn len nhuộm', t: 'Cháu đưa giúp bà cuộn len này cho chị Mây trên Ruộng Bậc Thang. Con bé khéo tay, bà quý lắm.', ok: 'Len bà Hiền nhuộm đây mà! Màu chuẩn ghê. Cảm ơn em đi đường xa.', r: [80, { hoa: 5 }] },
    { h: 3, need: { banhsen: 1, sua: 1 }, t: 'Già rồi, bà chỉ thèm miếng bánh sen mềm với ngụm sữa. Cháu làm giúp bà nhé?', ok: 'Thơm mùi sen, y như ngày bà còn ở quê. Cầm lấy tấm thảm này, bà dệt cả tháng đấy.', r: [160, { f_tho: 1 }] },
  ],
  v_ngu: [
    { h: 0, need: { go: 4, nhua: 2 }, t: 'Thuyền ông rò nước chỗ mũi. Cháu kiếm cho ông bốn khúc gỗ, hai cục nhựa thông để trám.', ok: 'Kín rồi, nước không vào được giọt nào. Cá ông mới kéo, cháu cầm về kho.', r: [40, { ro: 3 }] },
    { h: 1, ev: 'fish', n: 5, w: 'Câu 5 con cá', t: 'Nghề câu là nghề kiên nhẫn. Cháu câu đủ năm con, ông chỉ cho cách làm mồi nhạy.', ok: 'Tay cháu mát đấy! Mồi gia truyền của ông đây.', r: [70, { moi: 8 }] },
    { h: 3, need: { hoi: 1, tom: 2 }, t: 'Ông muốn nấu nồi lẩu đãi cả làng chài. Thiếu con cá hồi suối với hai con tôm càng thôi, cháu kiếm giúp ông.', ok: 'Cả làng khen ngon! Con thuyền gỗ này ông đẽo lúc rảnh, cháu bày trong nhà nhé.', r: [130, { f_thuyen: 1 }] },
  ],
  v_van: [
    { h: 0, need: { soi: 4 }, t: 'Lưới cô thủng một lỗ to bằng con mèo! Cháu cho cô xin bốn bó cỏ sợi để vá với.', ok: 'Vá xong rồi, cá hết đường chạy. Cháu cầm mấy cái vỏ sò này.', r: [30, { so: 2 }] },
    { h: 1, need: { sen: 1, hoa: 2 }, t: 'Cô muốn cắm bình hoa trên nhà sàn. Cháu hái giúp cô một bông sen với hai bông hoa dại nhé.', ok: 'Gió hồ thổi vào thơm cả nhà!', r: [70, { tom: 2 }] },
    { h: 3, need: { vang: 1 }, t: 'Cô đi biển mấy đời mà chưa từng thấy cá chép vàng. Câu được một con cho cô ngắm, cô thả lại hồ ngay!', ok: 'Lấp lánh như vàng thật! Thôi, về với hồ nhé cá. Cảm ơn cháu nhiều lắm.', r: [260, { moi: 6 }] },
  ],
};

/** Tách khóa món: 'm:' nguyên liệu (tre vừa là cây tre vừa là cá trê), 's:' hạt giống, 'sap:' cây con. */
export const split = (k) => (k.includes(':') ? k.split(':') : [MATS[k] ? 'm' : FURN[k] ? 'f' : WEAR[k] ? 'w' : RNAME[k] ? 's' : 'g', k]);
export const itemIc = (k) => {
  const [t, q] = split(k);
  return t == 'sap' ? SAPS[q].ic : t == 's' && CROPS[q] ? seedIc(q) : t == 'w' ? IC.non : IC[q] || IC.qua;
};
const rnd = (a, b) => {
  const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453;
  return s - floor(s);
};

/** o: { G(), have(k), take(k, n), give(k, n), nameOf(k), hearts(id), say, toast, talkBox(v, câu), done(v): vừa xong một việc } */
export function makeFavors(o) {
  const byId = new Map(VIL.map((v) => [v.id, v])),
    vil = (id) => (o.G().vil[id] ||= { pts: 0, talk: 0, gift: 0 });
  /** Việc đang nhận của một người, viết đủ: { v, t, ok, r, need | to | ev, n, w, day } */
  function full(id) {
    const j = o.G().job[id];
    if (!j) return null;
    return j.d ? daily(id, j) : JOBS[id] && JOBS[id][j.i] ? { ...JOBS[id][j.i], got: j.n || 0 } : null;
  }
  const daily = (id, j) => ({ day: 1, need: { [j.k]: j.q }, r: [j.c, {}], t: `Hôm nay ${XH[id][0]} thèm ${o.nameOf(j.k)} quá. ${cap(XH[id][1])} có thì để lại cho ${XH[id][0]} ${j.q} phần nhé, ${XH[id][0]} trả giá cao!`, ok: `Đúng món ${XH[id][0]} đang mong! Cảm ơn ${XH[id][1]} nhé.` });
  const cap = (s) => s[0].toUpperCase() + s.slice(1);
  /** Việc người này đang muốn nhờ (chưa nhận), hoặc null. */
  function offer(id) {
    const G = o.G(),
      g = G.vil[id];
    if (!g || !g.met || G.job[id] || Object.keys(G.job).length >= MAXJ) return null;
    const i = g.ask || 0,
      q = JOBS[id] && JOBS[id][i];
    if (q) return o.hearts(id) >= q.h && g.ad != G.day ? { ...q, i } : null;
    // hết việc riêng: cứ khoảng ba ngày lại thèm một món trong danh sách thích
    const n = VIL.findIndex((v) => v.id == id);
    if (g.ad == G.day || rnd(n + 1, G.day) > 0.36) return null;
    const L = byId.get(id).likes.filter((k) => !['ca', 'quang'].includes(k)),
      k = L[floor(rnd(G.day, n + 7) * L.length)],
      big = o.price(k),
      c = { d: 1, k, q: big > 60 ? 1 : big > 25 ? 2 : 3 };
    c.c = Math.round((big * c.q * 1.8) / 5) * 5;
    return { ...daily(id, c), j: c };
  }
  const left = (q) => Object.entries(q.need).filter(([k, n]) => o.have(k) < n);
  /** Đã đủ để giao chưa. Việc đưa đồ thì giao cho người nhận, không giao ở đây. */
  const ready = (id) => {
    const q = full(id);
    return !!q && (q.need ? !left(q).length : q.ev ? q.got >= q.n : false);
  };
  /** Có ai nhờ đưa đồ tới người này không: trả về id người nhờ. */
  const parcel = (id) => Object.keys(o.G().job).find((k) => (full(k) || {}).to == id);
  /** 2: giao được rồi, 1: đang muốn nhờ, 0: không có gì. */
  const mark = (id) => (ready(id) || parcel(id) ? 2 : offer(id) ? 1 : 0);

  function finish(id, by) {
    const G = o.G(),
      q = full(id);
    if (q.need) for (const [k, n] of Object.entries(q.need)) o.take(k, n);
    const g = vil(id);
    if (q.day) g.ad = G.day;
    else g.ask = (g.ask || 0) + 1;
    g.pts += 3;
    if (by != id) vil(by).pts += 2;
    delete G.job[id];
    G.coin += q.r[0];
    for (const [k, n] of Object.entries(q.r[1])) o.give(k, n);
    const got = [q.r[0] + ' xu', ...Object.entries(q.r[1]).map(([k, n]) => (n > 1 ? n + ' ' : '') + o.label(k))];
    setTimeout(() => o.toast('Xong việc giúp ' + byId.get(id).n, '+' + got.join(', '), itemIc(Object.keys(q.r[1])[0] || 'qua')), 500);
    if (!q.day && JOBS[id][g.ask]) setTimeout(() => o.say(byId.get(id).n + ' thân với bạn hơn'), 1600);
    o.done(byId.get(id));
    draw();
    return q.ok;
  }
  /** Nói chuyện với v: giao đồ, nhờ việc, hoặc nhắc việc. Trả về câu nói, true nếu đã mở bảng nhờ việc, null nếu không có gì. */
  function meet(v) {
    const p = parcel(v.id);
    if (p) return finish(p, v.id);
    if (ready(v.id)) return finish(v.id, v.id);
    const q = offer(v.id);
    if (q) return ask(v, q), true;
    const c = full(v.id);
    if (c && Math.random() < 0.6) return c.to ? `${byId.get(c.to).n} ở ${o.place(c.to)} đó. ${cap(c.w)} nhớ cầm cẩn thận nha!` : `Việc ${XH[v.id][0]} nhờ tới đâu rồi? ${cap(task(c))} (${prog(c)}).`;
    return null;
  }
  const task = (q) => (q.need ? 'mang ' + Object.entries(q.need).map(([k, n]) => n + ' ' + o.nameOf(k)).join(', ') : q.to ? `đưa ${q.w} cho ${byId.get(q.to).n}` : q.w[0].toLowerCase() + q.w.slice(1));
  const prog = (q) => (q.need ? Object.entries(q.need).map(([k, n]) => min(o.have(k), n) + '/' + n).join(', ') : q.to ? o.place(q.to) : `${min(q.got || 0, q.n)}/${q.n}`);
  let cur = null;
  function ask(v, q) {
    cur = { id: v.id, q };
    $('#askH').textContent = v.n + ' nhờ bạn';
    const r = Object.entries(q.r[1]);
    $('#askL').innerHTML =
      `<p class="lead">${q.t}</p><div class="row">${itemIc(q.need ? Object.keys(q.need)[0] : 'thu')}<div>${cap(task(q))}<small>${q.to ? `${byId.get(q.to).n} ở ${o.place(q.to)}` : `Đang có ${prog(q)}`}</small></div></div>` +
      `<h3>Quà cảm ơn</h3><div class="row">${IC.xu}<div>${q.r[0]} xu${r.length ? ' và ' + r.map(([k, n]) => (n > 1 ? n + ' ' : '') + o.label(k)).join(', ') : ''}<small>Thân hơn với ${v.n}</small></div>${r.length ? itemIc(r[0][0]) : ''}</div>`;
    $('#ask').hidden = false;
  }
  $('#askOk').onclick = () => {
    if (!cur) return;
    const { id, q } = cur;
    o.G().job[id] = q.j || { i: q.i, n: 0 };
    $('#ask').hidden = true;
    o.talkBox(byId.get(id), q.to ? `Cảm ơn ${XH[id][1]} nhé! ${byId.get(q.to).n} ở ${o.place(q.to)}, mở bản đồ là thấy.` : `Cảm ơn ${XH[id][1]}! Xong thì ghé lại ${XH[id][0]} nhé.`);
    o.took();
    cur = null;
    draw();
  };
  $('#askNo').onclick = () => {
    if (cur) vil(cur.id).ad = o.G().day; // mai hãy nhờ lại
    cur = null;
    $('#ask').hidden = true;
  };
  /** Người chơi vừa làm việc e (gọi từ bump). */
  function event(e) {
    const J = o.G().job || {};
    for (const id in J) {
      const q = full(id);
      if (!q || q.ev != e || J[id].n >= q.n) continue;
      J[id].n++;
      if (J[id].n == q.n) setTimeout(() => o.toast('Xong việc rồi, về báo', byId.get(id).n, IC.thu), 700);
      draw();
    }
  }
  let shown = '';
  /** Danh sách việc đang nhận, ngay dưới ô Việc tiếp theo. */
  function draw() {
    const J = Object.keys(o.G().job || {}),
      h = J.map((id) => {
        const q = full(id);
        return q ? `<div class="${ready(id) ? 'ok' : ''}"><b>${byId.get(id).n}</b> ${ready(id) ? 'đang đợi bạn ở ' + o.place(id) : `${task(q)} (${prog(q)})`}</div>` : '';
      }).join('');
    if (h == shown) return;
    shown = h;
    $('#jobs').innerHTML = h;
    $('#jobs').hidden = !h;
  }
  /** Chỗ cần tới, để chấm lên bản đồ: id những người đang đợi. */
  const targets = () => Object.keys(o.G().job || {}).map((id) => ((full(id) || {}).to ? full(id).to : ready(id) ? id : null)).filter(Boolean);
  const cards = () =>
    Object.keys(o.G().job || {}).map((id) => {
      const q = full(id);
      return q ? `<div class="card job"><b>${byId.get(id).n}</b><small>${cap(task(q))} (${prog(q)})</small><button data-drop="${id}">Thôi</button></div>` : '';
    }).join('');
  function drop(id) {
    delete o.G().job[id];
    vil(id).ad = o.G().day;
    draw();
  }
  return { offer, ready, parcel, mark, meet, event, draw, targets, cards, drop, full, total: (id) => (JOBS[id] || []).length };
}
export { JOBS };
