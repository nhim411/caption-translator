# Changelog

## 0.15.1 — 2026-12-16
- Sửa: tải transcript kèm ảnh không thấy ảnh. **TXT / Markdown** có ảnh giờ tải về file `.zip` gồm transcript và thư mục `images/` (trước đây TXT chỉ có dòng nhãn, Markdown nhúng base64 nên nhiều app không hiện). **HTML** vẫn là một file có sẵn ảnh.
- Xem trước HTML hiện trang thật kèm ảnh thay vì mã nguồn; chân ngăn ghi số ảnh. Sao chép ở định dạng HTML giờ chép dạng trang, dán vào Word / mail có cả ảnh. Phiên chỉ có ảnh cũng tải được.
- Định dạng tải transcript mặc định là **HTML** (trước là TXT); ai đã chọn định dạng khác thì giữ lựa chọn đó.

## 0.15.0 — 2026-12-16
- **Chụp màn hình vào transcript** (nút camera ở thanh dưới hoặc **Alt+S**, khi đang thu Màn hình hoặc Tab có hình): ảnh thành một mục riêng đúng thời điểm trong transcript, bấm để xem lớn, xoá được. Bật "Đọc nội dung ảnh chụp bằng AI" trong Cài đặt (mặc định tắt) để Gemini tự **đọc nội dung ảnh** (tiêu đề slide, ngày, con số, người phụ trách) thành chú thích, hoặc bấm "Đọc nội dung bằng AI" khi xem ảnh; chú thích được dùng trong tóm tắt và biên bản. Tối đa 80 ảnh/phiên, ảnh lưu cùng phiên trong Lịch sử, bấm ảnh trong Lịch sử để xem lớn.
- Tải transcript **HTML / Markdown kèm ảnh** và chú thích; TXT ghi dòng `[Ảnh 10:05] chú thích`; bật/tắt bằng "Kèm ảnh chụp". Phụ lục biên bản có ảnh.

## 0.14.1 — 2026-12-16
- Sửa: biên bản mở từ Lịch sử — các nút trên thanh đầu trang (日本語 / Tiếng Việt / Sao chép / In) không hoạt động vì trang mở bằng blob URL của extension bị chặn script. Biên bản và tài liệu học giờ mở trong trang xem riêng của extension, mọi nút chạy bình thường; file biên bản tải về vẫn như cũ.

## 0.14.0 — 2026-12-14
- **Rà soát transcript theo thuật ngữ** (ngăn Tải transcript → Hậu kỳ bằng AI): Gemini đọc lại transcript theo bộ thuật ngữ đang bật, đề xuất sửa từ bị nghe nhầm (隼 → ハヤブサ) và chỗ dịch lệch thuật ngữ (triển khai → chia sẻ, công số → effort). Hiện từng chỗ sửa (gạch bỏ / tô đậm), bỏ chọn chỗ không đúng rồi Áp dụng; có Hoàn tác. Sửa được cả phiên đang mở lẫn phiên trong Lịch sử. App tự loại các đề xuất viết lại câu, dài bất thường hoặc xoá mất thuật ngữ đã nghe đúng.
- **Gợi ý thuật ngữ**: tìm tên dự án/sản phẩm, viết tắt, thuật ngữ riêng của buổi họp chưa có trong bộ, kèm cách dịch đề xuất; sửa trực tiếp rồi thêm vào bộ đang dùng hoặc bộ mới. Có thêm nút "Gợi ý từ transcript" trong Cài đặt → Bộ thuật ngữ.
- Sửa: báo cáo tổng thể luôn bị rơi về model dự phòng vì gemini-3.5-flash-lite từ chối tham số `thinkingBudget: 0`.

## 0.13.0 — 2026-12-14
- **Bộ thuật ngữ (glossary)** trong Cài đặt → Dịch: tạo nhiều bộ theo dự án, mỗi dòng `từ gốc = cách dịch | ghi chú` (dán được bảng từ Excel), nhập/xuất CSV; báo dòng sai dạng. Kèm **bộ thuật ngữ họp IT Nhật có sẵn** (37 từ hay bị dịch sai: 展開 = chia sẻ, 工数, 検収, 結合テスト, ブリッジSE, 再来週…), tắt được. Glossary gửi vào phiên dịch live thành hai phần, thuật ngữ dự án được ưu tiên và đặt trước bộ chung (đổi giữa buổi thì tự kết nối lại, chỉ khi nội dung thật sự đổi); dùng chung cho tóm tắt, biên bản, chế độ học. Nhập CSV đọc được cả file Shift_JIS từ Excel tiếng Nhật. Đo trên mẫu họp IT: sửa "triển khai" → "chia sẻ", "Brute SE" → "BrSE", "buổi training" → "nghiệm thu", đồng thời câu gốc nghe đúng hơn (使用書 → 仕様書); độ trễ không đổi.
- Ô "Ngữ cảnh cuộc họp" giờ dành cho chủ đề và người tham dự.

## 0.12.0 — 2026-12-14
- **Cài bằng một lệnh, tự cập nhật** (Windows): `irm https://raw.githubusercontent.com/nhim411/caption-translator/main/scripts/install.ps1 | iex` tải bản release mới nhất (kiểm mã SHA-256 và chữ ký ECDSA của tác giả, khoá ký không nằm trên GitHub), cài vào `%LOCALAPPDATA%\CaptionTranslator\extension` và đặt lịch tự cập nhật mỗi ngày (không cần quyền admin). Vẫn cần bật Developer mode và Load unpacked một lần.
- **Thông báo phiên bản mới** trong app: "Có bản mới" (bấm Cập nhật để chép lệnh, xem thay đổi) hoặc "Đã tải bản …" (bấm Tải lại, lưu phiên trước khi tải lại). Bản cài tay được nhắc xuất Lịch sử trước khi chuyển sang bản cài bằng script.

## 0.11.0 — 2026-12-14
- **Tải transcript nhiều tuỳ chọn**: ngăn mới (nút lưu ở thanh dưới, hoặc nút tải ở Lịch sử) cho chọn nội dung **Gốc + dịch / Chỉ bản dịch / Chỉ câu gốc** và định dạng **TXT, Markdown, HTML, SRT, VTT, CSV**; bật/tắt mốc thời gian, kèm tóm tắt (TXT/MD/HTML); xem trước trước khi tải; sao chép vào clipboard; nhớ lựa chọn lần sau. SRT/VTT dùng mốc thời gian từng câu (thời lượng ước tính) để làm phụ đề video; CSV có BOM để Excel đọc đúng tiếng Nhật/Việt.
- Sửa: nút chính dạng nhỏ (Biên bản, Tạo tài liệu học) bị mất màu nhấn.

## 0.10.0 — 2026-12-14
- **Giọng đọc bản xứ**: dùng thư viện giọng mới của Gemini (40 giọng tiếng Việt, 115 tiếng Nhật, 187 tiếng Anh, 117 tiếng Hàn + 30 giọng đa ngôn ngữ). Ngăn **Chọn giọng đọc** lọc theo ngôn ngữ (ưu tiên Tiếng Việt → Tiếng Nhật) và giới tính; mỗi giọng ghi rõ ngôn ngữ phù hợp, giới tính, cao độ, mô tả; nhãn **Gợi ý** cho 3 giọng hợp đọc bản dịch họp nhất (app tự xếp theo mô tả của Google, luôn có cả nam lẫn nữ). Cảnh báo khi giọng lệch ngôn ngữ bản dịch.
- **Nghe thử giọng** (nút ▶ cạnh mỗi giọng): đọc 1 câu mẫu bằng Gemini TTS 3.8, lưu cache nên mỗi giọng chỉ tốn 1 lượt; báo rõ khi hết lượt miễn phí.
- **Giữ giọng người nói**: Gemini 4 Live Translate đọc bản dịch bằng giọng mô phỏng chính người đang nói.
- Nhớ giọng theo từng ngôn ngữ đích; đổi ngôn ngữ tự chọn giọng bản xứ được gợi ý. Giọng mặc định cũ (Achernar) chuyển sang giọng bản xứ của ngôn ngữ đích.
- **Âm lượng**: thanh âm lượng giọng đọc và âm lượng tiếng gốc của tab, tự giảm tiếng gốc khi đang đọc bản dịch (không ảnh hưởng tiếng gửi đi dịch). Thu tab thử lần lượt `getDisplayMedia` → `chrome.tabCapture` → `desktopCapture`; thêm quyền `tabCapture`.
- **Giao diện sáng / tối** (Cài đặt → Hiển thị): theo hệ thống, sáng hoặc tối; áp dụng cả cửa sổ PiP.
- **Bộ icon Lucide** đồng bộ thay cho emoji; ô chọn nguồn có icon và nhãn ngắn; thanh tóm tắt luôn một dòng; nút xem tóm tắt đổi thành "Dạng trang / Dạng văn bản"; thông báo thiếu API key dễ hiểu hơn.
- **Ngữ cảnh / thuật ngữ cuộc họp** (Cài đặt → Dịch): đưa tên người, dự án, thuật ngữ vào chỉ dẫn dịch.
- **Lịch sử**: tự lưu mỗi 30 giây và khi đóng panel; lưu cả biên bản họp và tài liệu học để mở lại; thêm quyền `unlimitedStorage`.
- Sửa: auto-scroll tự tắt khi nội dung dài thêm; menu giọng đọc tràn ra ngoài khung.
- `npm run test:voices`.

## 0.9.1 — 2026-12-10
- Biên bản theo mẫu **議事録** chuẩn Nhật: ô dấu 承認/確認/作成, bảng 会議名・日時・場所・出席者（敬称略）・作成者 (ô 場所/作成者 gõ trực tiếp), mục đánh số 議題 → 決定事項 → 討議内容 (kèm 結論) → 宿題事項 → 課題・保留事項 → 次回予定 → 備考, kết thúc 「以上」, transcript ở 別紙; khổ A4, nút In/PDF.
- Email sao chép theo văn phong công việc Nhật (関係者各位…以上、よろしくお願いいたします).
- Sửa: Claude Haiku 5.5 không nhận `temperature` (trước đây luôn rơi về Gemini); dấu tiếng Việt bị tách do font Nhật.

## 0.9.0 — 2026-12-10
- **📝 Biên bản họp** (khung Tóm tắt): file HTML song ngữ VI/JA (nút chuyển ngôn ngữ), gồm thông tin chung, tóm tắt, quyết định, việc cần làm (phụ trách/hạn/ưu tiên), vấn đề còn mở. Mỗi ý kèm mốc giờ bấm được để đối chiếu transcript; nút "Sao chép dạng email".
- Tuỳ chọn **Claude API key** (mặc định `claude-haiku-5-5`) trong Cài đặt → viết biên bản bằng Claude; không có key hoặc Claude lỗi → tự dùng Gemini.
- `npm run test:minutes`.

## 0.8.0 — 2026-12-09
- **Tạo tài liệu học** (trong 📒 Sổ từ): xuất file HTML in được gồm bảng từ vựng theo JLPT (cách đọc, nghĩa, câu ví dụ), mẫu ngữ pháp kèm giải thích và ví dụ từ buổi họp, transcript song ngữ có furigana. Dùng lại cache, chỉ ~2–9 lượt gọi model.
- Thêm `CLAUDE.md` hướng dẫn phát triển.

## 0.7.1 — 2026-12-09
- Nút **原 Gốc** bật/tắt câu gốc ngay khi đang dịch (không gọi API). Bật 学 Học khi đang "chỉ dịch" sẽ tự hiện câu gốc.

## 0.7.0 — 2026-12-09
- Chế độ học tiếng Nhật: furigana, bấm từ xem nghĩa/JLPT, từ vựng nổi bật, sổ từ + xuất CSV cho Anki.
- Tối ưu free tier: gom lô 6 câu/30 giây, cache theo câu, flash-lite trần 200 lượt/ngày rồi chuyển Gemma 4.

## 0.6.0 — 2026-12-09
- Làm lại giao diện: nút Bắt đầu lớn, chọn nguồn âm thanh ngay màn hình chính, hướng dẫn 3 bước lần đầu, cài đặt dạng ngăn trượt chia nhóm, bố cục 2 cột khi mở tab riêng.

## 0.5.0 — 2026-12-09
- Bỏ khoảng trắng thừa trong transcript tiếng Nhật của Gemini 4.
- Tuỳ chọn giữ thuật ngữ IT bằng tiếng Anh (タイムアウト → timeout), mặc định bật.
- Ghim Live API về `v1beta` (SDK mới mặc định `v1` → lỗi 404).

## 0.4.0 — 2026-12-09
- Port từ app desktop: `NO_INTERRUPTION` (không cắt giọng dịch), `echoTargetLanguage: false` (giảm vọng loa→mic), chỉ chuyển model dự phòng sau 2 lần lỗi, tóm tắt tổng thể ưu tiên `gemini-3.5-flash-lite`.

## 0.3.0 — 2026-12-09
- Thêm `gemini-4-live-translate` làm model mặc định, dự phòng theo chuỗi 3.8 → 4 → 3.5.
- Script đo chất lượng dịch, sao lưu (git tag + zip), `.env` cho API key khi phát triển.

## 0.2.0
- Bản gốc 3 file (manifest + panel.html + app.js) từ trituenguyen97/teams-caption-translator.
