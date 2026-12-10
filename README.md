# Caption Translator

Tiện ích Chrome dịch cuộc họp **trực tiếp ngay khi người khác đang nói**: hiện câu gốc và bản dịch theo từng câu, đọc to bản dịch, tóm tắt cuộc họp — và giúp bạn **học tiếng Nhật** ngay trong lúc nghe.

Dùng Google Gemini Live (Gemini 4 Live Translate). Tối ưu cho người Việt dự họp tiếng Nhật trong môi trường IT.

<p align="center">
  <img src="docs/screenshots/02-live-bilingual.png" width="300" alt="Dịch live: câu gốc tiếng Nhật và bản dịch tiếng Việt" />
  &nbsp;
  <img src="docs/screenshots/03-learn-mode.png" width="300" alt="Chế độ học: furigana và thẻ nghĩa của từ" />
</p>

## Làm được gì

- **Dịch live trong ~2 giây** — nghe từ micro, một tab (Teams/Meet/Zoom trên web) hoặc toàn màn hình.
- **Hiện câu gốc + bản dịch** — bật/tắt bằng nút **原 Gốc** bất cứ lúc nào, không tốn thêm lượt API.
- **Giữ thuật ngữ IT bằng tiếng Anh** — タイムアウト → *timeout*, デプロイ → *deploy* thay vì dịch gượng.
- **Đọc to bản dịch** bằng giọng Gemini, chọn được loa riêng.
- **Tóm tắt cuộc họp** tự cập nhật, xuất Markdown/HTML, tạo báo cáo tổng thể.
- **📝 Biên bản họp song ngữ VI/JA** — quyết định, việc cần làm, vấn đề còn mở; mỗi ý dẫn về câu gốc; sao chép dạng email. Dùng Claude Haiku nếu bạn nhập Claude API key (tuỳ chọn, tính phí), không thì Gemini.
- **Chế độ học tiếng Nhật 学** — furigana trên chữ Hán, bấm từ xem nghĩa và cấp JLPT, gợi ý từ vựng đáng học, lưu sổ từ và xuất sang Anki.
- **Lịch sử phiên** — xem lại, xuất `.txt`/`.md`.

<p align="center">
  <img src="docs/screenshots/04-wide-summary.png" width="760" alt="Mở trong tab riêng: caption bên trái, tóm tắt bên phải" />
  <br /><sub>Mở trong tab riêng: caption bên trái, tóm tắt bên phải.</sub>
</p>

## Cài đặt

Bạn cần Chrome 116 trở lên và một **Gemini API key** (miễn phí tại [aistudio.google.com/apikey](https://aistudio.google.com/apikey)).

1. Tải repo về: **Code → Download ZIP** rồi giải nén (hoặc `git clone`).
2. Mở `chrome://extensions`, bật **Developer mode** (góc phải).
3. Bấm **Load unpacked** và chọn thư mục vừa giải nén.

Ghim biểu tượng extension lên thanh công cụ để mở nhanh.

## Cách dùng

<img src="docs/screenshots/01-start.png" width="260" align="right" alt="Màn hình bắt đầu với hướng dẫn 3 bước" />

1. **Chuột phải** biểu tượng extension → **Open side panel**.
2. Bấm **Mở cài đặt**, dán API key. Chỉ làm một lần.
3. Chọn **ngôn ngữ đích** (lá cờ) và **nơi nghe tiếng**:
   - **Micro** — họp trực tiếp trong phòng.
   - **Tab** hoặc **Toàn màn hình** — họp online; khi Chrome hỏi, tick **"Chia sẻ âm thanh"**.
4. Bấm **Bắt đầu**. Thanh xanh dưới nút cho biết đang thu được tiếng.

**Mẹo**

- Nút ⧉ ở góc trên mở tab riêng rộng hơn; nút 📌 mở cửa sổ nổi luôn hiện trên các app khác.
- Bật **学 Học** khi muốn học từ vựng; tắt đi khi chỉ cần dịch.
- Trong ⚙️ Cài đặt có thể đổi kiểu hiển thị (xếp chồng, 2 cột, 2 luồng) và cỡ chữ.

<br clear="right" />

## Chế độ học tiếng Nhật

Bấm **学 Học**, mỗi câu tiếng Nhật đã nói xong sẽ có:

| Tính năng | Mô tả |
|---|---|
| **Furigana** | Cách đọc hiện nhỏ trên chữ Hán: ご<ruby>報告<rt>ほうこく</rt></ruby>します |
| **Bấm vào từ** | Thẻ nghĩa: cách đọc, nghĩa tiếng Việt theo ngữ cảnh, cấp JLPT, nút *Lưu vào sổ từ* |
| **Từ đáng học** | 1–3 từ hoặc mẫu câu mỗi câu, ưu tiên N3 trở lên và kính ngữ |
| **📒 Sổ từ** | Xem lại sau buổi họp, xuất CSV để nhập vào Anki (kèm câu ví dụ gốc); bấm **Tạo tài liệu học** để tải file HTML gồm từ vựng theo JLPT, ngữ pháp và transcript có furigana |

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

## Giới hạn đã biết

- Phải mở side panel thủ công (chuột phải biểu tượng) vì bản này không có service worker.
- Lần đầu dùng micro có thể cần cấp quyền trong cài đặt trang của Chrome.
- Chọn "cửa sổ một ứng dụng" khi chia sẻ có thể không kèm âm thanh — hãy chọn Tab hoặc Toàn màn hình.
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
npm run backup                    # commit + tag + zip trước khi sửa lớn
```

Rollback về một phiên bản: `git reset --hard v0.6.0` rồi bấm **Reload** extension. Lịch sử thay đổi: [CHANGELOG.md](CHANGELOG.md).

## Nguồn gốc

Phát triển tiếp từ bản extension trong [trituenguyen97/teams-caption-translator](https://github.com/trituenguyen97/teams-caption-translator). Cảm ơn tác giả gốc.

Có nhúng [Google Gen AI SDK for JavaScript](https://github.com/googleapis/js-genai) (Apache-2.0).

## License

[MIT](LICENSE) cho phần phát triển trong repo này (từ v0.3.0). Phần code gốc thuộc về tác giả repo upstream, và SDK Google nhúng trong `app.js` theo Apache-2.0 — chi tiết trong [NOTICE](NOTICE).
