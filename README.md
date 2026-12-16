# Caption Translator

Tiện ích Chrome dịch cuộc họp **trực tiếp ngay khi người khác đang nói**: hiện câu gốc và bản dịch theo từng câu, đọc to bản dịch, tóm tắt cuộc họp — và giúp bạn **học tiếng Nhật** ngay trong lúc nghe.

Dùng Google Gemini Live (Gemini 4 Live Translate). Tối ưu cho người Việt dự họp tiếng Nhật trong môi trường IT.

<p align="center">
  <img src="docs/screenshots/02-live-bilingual.png" width="300" alt="Dịch live: câu gốc tiếng Nhật và bản dịch tiếng Việt" />
  &nbsp;
  <img src="docs/screenshots/03-learn-mode.png" width="300" alt="Chế độ học: furigana và thẻ nghĩa của từ" />
</p>

## Làm được gì

- **Dịch live trong ~2 giây**: nghe từ micro, một tab (Teams/Meet/Zoom trên web) hoặc âm thanh hệ thống.
- **Hiện câu gốc + bản dịch**: bật/tắt bằng nút **原 Gốc** bất cứ lúc nào, không tốn thêm lượt API.
- **Giữ thuật ngữ IT bằng tiếng Anh**: タイムアウト → *timeout*, デプロイ → *deploy* thay vì dịch gượng.
- **Bộ thuật ngữ (glossary)**: bộ họp IT Nhật có sẵn (展開 → *chia sẻ* chứ không phải "triển khai", 工数 → *effort*, 検収 → *nghiệm thu*, ブリッジSE → *BrSE*…) cộng các bộ riêng theo dự án (`gốc = dịch | ghi chú`, nhập/xuất CSV từ Excel). Gemini vừa dịch đúng vừa **nghe đúng** các từ này hơn; dùng chung cho tóm tắt, biên bản và chế độ học.
- **Đọc to bản dịch** bằng giọng bản xứ của Gemini (40 giọng tiếng Việt, 115 giọng tiếng Nhật…): lọc theo ngôn ngữ và giới tính, **nghe thử** từng giọng, nhãn **Gợi ý** cho giọng hợp đọc họp; hoặc chế độ **giữ giọng người nói**. Chọn được loa riêng.
- **Âm lượng riêng** cho giọng đọc và tiếng gốc của tab; tự hạ tiếng gốc khi đang đọc bản dịch (không ảnh hưởng chất lượng dịch).
- **Tóm tắt cuộc họp** tự cập nhật, xuất Markdown/HTML, tạo báo cáo tổng thể.
- **Biên bản họp song ngữ VI/JA** theo mẫu 議事録: quyết định, việc cần làm, vấn đề còn mở; mỗi ý dẫn về câu gốc; sao chép dạng email. Dùng Claude Haiku nếu bạn nhập Claude API key (tuỳ chọn, tính phí), không thì Gemini.
- **Chế độ học tiếng Nhật 学**: furigana trên chữ Hán, bấm từ xem nghĩa và cấp JLPT, gợi ý từ vựng đáng học, lưu sổ từ, xuất sang Anki và tạo tài liệu học HTML.
- **Tải transcript**: chọn **Gốc + dịch / Chỉ bản dịch / Chỉ câu gốc**, định dạng **TXT, Markdown, HTML, SRT, VTT** (phụ đề video) hoặc **CSV** (Excel); kèm mốc thời gian và tóm tắt; xem trước rồi tải hoặc sao chép.
- **Chụp màn hình** (Alt+S) khi đang thu màn hình/tab: ảnh nằm đúng thời điểm trong transcript, Gemini đọc nội dung slide thành chú thích dùng cho tóm tắt, biên bản; tải HTML/Markdown kèm ảnh.
- **Hậu kỳ bằng AI** (trong ngăn Tải transcript): **rà soát theo thuật ngữ** — Gemini đề xuất sửa từ bị nghe nhầm và chỗ dịch lệch thuật ngữ, bạn duyệt từng chỗ rồi áp dụng (có hoàn tác); **gợi ý thuật ngữ** — tìm tên dự án, viết tắt, từ riêng của buổi họp để thêm vào bộ thuật ngữ cho lần sau.
- **Lịch sử phiên**: tự lưu mỗi 30 giây; xem lại transcript, tóm tắt, biên bản, tài liệu học; xuất/nhập toàn bộ để chuyển máy.
- **Giao diện sáng / tối** (theo hệ thống hoặc chọn tay), áp dụng cả cửa sổ nổi.
- **Báo phiên bản mới** và tự cập nhật khi cài bằng script (xem [Cài đặt](#cài-đặt)).

<p align="center">
  <img src="docs/screenshots/04-wide-summary.png" width="760" alt="Mở trong tab riêng: caption bên trái, tóm tắt bên phải" />
  <br /><sub>Mở trong tab riêng: caption bên trái, tóm tắt bên phải.</sub>
</p>

<p align="center">
  <img src="docs/screenshots/05-voices.png" width="300" alt="Chọn giọng đọc bản xứ, nghe thử, giao diện sáng" />
  &nbsp;
  <img src="docs/screenshots/06-export.png" width="300" alt="Tải transcript: chọn nội dung, định dạng, xem trước" />
  <br /><sub>Chọn giọng đọc bản xứ và nghe thử (giao diện sáng) · Tải transcript nhiều định dạng.</sub>
</p>

## Cài đặt

Bạn cần Chrome 116 trở lên và một **Gemini API key** (miễn phí tại [aistudio.google.com/apikey](https://aistudio.google.com/apikey)).

### Cách 1 — script, tự cập nhật (Windows, khuyên dùng)

1. Mở **PowerShell** (không cần quyền admin) và chạy:
   ```powershell
   irm https://raw.githubusercontent.com/nhim411/caption-translator/main/scripts/install.ps1 | iex
   ```
   Script tải bản release mới nhất, kiểm tra mã SHA-256 do GitHub công bố và **chữ ký số của tác giả** (khoá ký không nằm trên GitHub; sai chữ ký là không cài), giải nén vào `%LOCALAPPDATA%\CaptionTranslator\extension` và đặt lịch tự cập nhật mỗi ngày lúc 9:30 (Task Scheduler, tài khoản hiện tại). Đường dẫn thư mục được chép sẵn vào clipboard.
2. Mở `chrome://extensions`, bật **Developer mode** (góc phải).
3. Bấm **Load unpacked**, dán đường dẫn vừa chép và chọn thư mục đó. Chỉ làm một lần.

Khi có bản mới, máy tự tải về; extension hiện thông báo **Đã tải bản …** → bấm **Tải lại**. Muốn cập nhật ngay thì chạy lại lệnh trên. Gỡ: `& ([scriptblock]::Create((irm https://raw.githubusercontent.com/nhim411/caption-translator/main/scripts/install.ps1))) -Uninstall` (xoá thư mục và tác vụ `CaptionTranslatorUpdate`), rồi Remove extension trong Chrome.

> Đang dùng bản cài tay ở thư mục khác? Chrome đặt ID extension theo thư mục, nên bản cài bằng script là một extension mới. Trước khi chuyển: **Lịch sử → Xuất toàn bộ**; cài xong thì **Nhập**, dán lại API key và gỡ bản cũ.

### Cách 2 — cài tay

1. Tải `caption-translator-vX.Y.Z.zip` ở [Releases](https://github.com/nhim411/caption-translator/releases/latest) rồi giải nén (hoặc `git clone`).
2. Mở `chrome://extensions`, bật **Developer mode** (góc phải).
3. Bấm **Load unpacked** và chọn thư mục vừa giải nén.

Bản cài tay cũng được báo khi có phiên bản mới, nhưng phải tự tải và giải nén đè lên rồi bấm Reload.

Ghim biểu tượng extension lên thanh công cụ để mở nhanh.

## Cách dùng

<img src="docs/screenshots/01-start.png" width="260" align="right" alt="Màn hình bắt đầu với hướng dẫn 3 bước" />

1. **Chuột phải** biểu tượng extension → **Open side panel**.
2. Bấm **Mở cài đặt**, dán API key. Chỉ làm một lần.
3. Chọn **ngôn ngữ đích** (lá cờ) và **nơi nghe tiếng**:
   - **Micro**: họp trực tiếp trong phòng.
   - **Tab trình duyệt** hoặc **Âm thanh hệ thống**: họp online; khi Chrome hỏi, tick **"Chia sẻ âm thanh"**.
4. Bấm **Bắt đầu**. Thanh xanh dưới nút cho biết đang thu được tiếng.

**Mẹo**

- Nút **mở tab riêng** ở góc trên cho màn hình rộng hơn; nút **cửa sổ nổi** (PiP) luôn hiện trên các app khác.
- Bấm biểu tượng **loa** để bật đọc bản dịch, chỉnh âm lượng và chọn giọng.
- Bật **学 Học** khi muốn học từ vựng; tắt đi khi chỉ cần dịch.
- Trong **Cài đặt** có thể đổi kiểu hiển thị (xếp chồng, 2 cột, 2 luồng), cỡ chữ và giao diện sáng/tối.

<br clear="right" />

## Chế độ học tiếng Nhật

Bấm **学 Học**, mỗi câu tiếng Nhật đã nói xong sẽ có:

| Tính năng | Mô tả |
|---|---|
| **Furigana** | Cách đọc hiện nhỏ trên chữ Hán: ご<ruby>報告<rt>ほうこく</rt></ruby>します |
| **Bấm vào từ** | Thẻ nghĩa: cách đọc, nghĩa tiếng Việt theo ngữ cảnh, cấp JLPT, nút *Lưu vào sổ từ* |
| **Từ đáng học** | 1–3 từ hoặc mẫu câu mỗi câu, ưu tiên N3 trở lên và kính ngữ |
| **Sổ từ** | Xem lại sau buổi họp, xuất CSV để nhập vào Anki (kèm câu ví dụ gốc); bấm **Tạo tài liệu học** để tải file HTML gồm từ vựng theo JLPT, ngữ pháp và transcript có furigana |

## Chi phí và giới hạn miễn phí

Dùng được hoàn toàn với gói miễn phí của Google AI Studio.

| Phần | Model | Ghi chú |
|---|---|---|
| Dịch live | `gemini-4-live-translate` | Tự chuyển sang 3.5 nếu lỗi kết nối 2 lần liền |
| Biên bản họp | `claude-haiku-5-5` (nếu có key) → `gemini-3.5-flash-lite` → `gemini-3.1-flash-lite` | Claude lỗi/không có key → Gemini |
| Tóm tắt | `gemini-3.5-flash-lite` → `gemini-3.1-flash-lite` → Gemma 4 | Tự lùi khi hết quota |
| Chế độ học | `gemini-3.1-flash-lite` → `gemma-4-31b-it` | Gom 6 câu/lần gọi, tối đa 200 lượt/ngày cho flash-lite, cache theo câu |

Hiện câu gốc **không** tốn thêm: Gemini Live trả cả câu gốc lẫn bản dịch trong cùng một phiên.

## Quyền riêng tư

- API key chỉ lưu trong bộ nhớ của extension trên máy bạn.
- Âm thanh được gửi thẳng tới Google Gemini để dịch; extension không có máy chủ riêng.
- Lịch sử phiên và sổ từ lưu cục bộ, chỉ rời máy khi bạn tự xuất file.
- Bản cài unpacked hỏi `api.github.com` tối đa 2 lần/ngày để biết có phiên bản mới không (không gửi dữ liệu nào của bạn).

## Giới hạn đã biết

- Phải mở side panel thủ công (chuột phải biểu tượng) vì bản này không có service worker.
- Lần đầu dùng micro có thể cần cấp quyền trong cài đặt trang của Chrome.
- Chọn "cửa sổ một ứng dụng" khi chia sẻ có thể không kèm âm thanh — hãy chọn Tab trình duyệt hoặc Âm thanh hệ thống.
- Đóng side panel là dừng dịch.

## Dành cho nhà phát triển

```
manifest.json   cấu hình extension (MV3)
panel.html      giao diện + CSS
app.js          toàn bộ logic, đã nhúng sẵn SDK @google/genai
tests/          đo chất lượng dịch và chế độ học với API thật
scripts/        sao lưu
```

```bash
npm install
cp .env.example .env              # điền GEMINI_API_KEY (file .env không được commit)
npm run samples:ja                # tạo audio họp tiếng Nhật mẫu bằng Gemini TTS
npm run test:live -- vi all ja-   # so sánh các model dịch: độ trễ + bản dịch
npm run test:learn                # kiểm tra furigana / nghĩa từ của chế độ học
npm run test:voices               # xếp hạng giọng đọc (khối voice-core)
npm run test:export               # dựng transcript TXT/MD/HTML/SRT/VTT/CSV
npm run test:update               # so phiên bản / thông báo cập nhật
npm run backup                    # commit + tag + zip trước khi sửa lớn
```

Rollback về một phiên bản: `git reset --hard v0.6.0` rồi bấm **Reload** extension. Lịch sử thay đổi: [CHANGELOG.md](CHANGELOG.md).

## Nguồn gốc

Phát triển tiếp từ bản extension trong [trituenguyen97/teams-caption-translator](https://github.com/trituenguyen97/teams-caption-translator). Cảm ơn tác giả gốc.

Có nhúng [Google Gen AI SDK for JavaScript](https://github.com/googleapis/js-genai) (Apache-2.0).

## License

[MIT](LICENSE) cho phần phát triển trong repo này (từ v0.3.0). Phần code gốc thuộc về tác giả repo upstream, và SDK Google nhúng trong `app.js` theo Apache-2.0 — chi tiết trong [NOTICE](NOTICE).
