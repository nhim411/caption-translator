# Caption Translator — bản gộn tối giản (3 file)

Phiên bản extension **ít file nhất có thể**. Một extension Chrome **không thể chỉ 1 file** (Chrome bắt buộc `manifest.json` riêng, và MV3 cấm script inline trong HTML), nên tối thiểu là **3 file**:

```
manifest.json   # bắt buộc tách riêng
panel.html      # UI (CSS đã nhúng trong <style>)
app.js          # GỘP TẤT CẢ: SDK @google/genai (bundle, kèm p-retry) + toàn bộ code app (~885KB)
```

Khác bản `extension/` (nhiều file): toàn bộ JS + SDK nén vào **một `app.js`**, CSS nhúng vào HTML, và **bỏ service worker** (capture dùng `getDisplayMedia`/`getUserMedia` ngay trong panel).

## Nguồn gốc & build

> Nguồn upstream: repo `trituenguyen97/teams-caption-translator` (thư mục `extension/` → build ra `extension-single/`). **Bản này đã sửa trực tiếp `app.js`** (Gemini 4, fallback chuỗi, các port từ app v1.x) — nếu rebuild từ upstream phải port lại các thay đổi này (xem `git log`).

### (upstream) BUILD ARTIFACT

`app.js` và `panel.html` được **sinh tự động** từ thư mục `extension/` (nguồn duy nhất) bằng esbuild:

```bash
npm i -D esbuild
node extension/build-single.mjs      # esbuild bundle extension/app.js → app.js; nhúng css → panel.html
```

Muốn đổi tính năng → sửa trong `extension/` rồi chạy lại lệnh trên.

## Cài & dùng

1. `chrome://extensions` → bật **Developer mode** → **Load unpacked** → chọn `extension-single/`.
2. **Chuột phải** icon extension → **Open side panel** (bản này không có service worker nên không tự mở khi bấm icon).
3. ⚙️ (góc phải) dán **Gemini API key** → chọn nguồn → ngôn ngữ → **▶ Bắt đầu**.

**Nguồn âm thanh:** 🎤 Micro, hoặc 🔊 Âm thanh → khi bấm Bắt đầu hiện **popup chọn của trình duyệt** (Tab / Cửa sổ app / Toàn màn hình). Chọn Tab hoặc Toàn màn hình + tick “Chia sẻ âm thanh” để có tiếng.

Chức năng giống bản nhiều file: 5 ngôn ngữ + 📝 Chép lời · TTS gapless (trần độ trễ) · tóm tắt cuốn chiếu + 📊 tổng thể · panel tóm tắt **kéo chỉnh chiều cao** · xuất `.txt`/`.md`.

## Hạn chế

- **Mở panel thủ công** (chuột phải icon). Muốn bấm-icon-mở-panel thì thêm 1 file service worker (`background.js`) gọi `setPanelBehavior` → khi đó là 4 file. (Bản `extension/` đã có sẵn.)
- `getDisplayMedia` chỉ desktop; cửa sổ một app có thể không kèm audio; đóng panel = dừng dịch; cần Internet + API key. Xem thêm `extension/README.md`.

## Model dịch (v0.3.0)

| Model | Cách dịch | Ghi chú |
|---|---|---|
| `gemini-4-live-translate` | `translationConfig` native | **Mặc định**, stable, 70+ ngôn ngữ, độ trễ ~½ bản 3.5 |
| `gemini-3.8-live` | prompt (`systemInstruction`) | |
| `gemini-3.5-live-translate-preview` | `translationConfig` native | preview, dự phòng cuối |

Dự phòng tự động theo chuỗi khi model lỗi lúc kết nối: `3.8 → 4 → 3.5`, `4 → 3.5` (không dự phòng với lỗi API key / quota).

## Test chất lượng

```bash
npm i
npm run samples                                 # tạo audio mẫu bằng Windows TTS → tests/samples/
cp .env.example .env                            # rồi điền GEMINI_API_KEY (file .env đã gitignore, không commit)
npm run test:live -- vi                         # so sánh các model, ghi tests/results/*.json
```

## Backup & rollback

Thư mục đã là git repo (tag `v0.2.0` = bản gốc trước khi thêm Gemini 4).

```bash
npm run backup                 # commit + tag backup-<thời gian> + zip vào ../backups/
git log --oneline; git tag     # xem các mốc
git reset --hard v0.2.0        # rollback toàn bộ về một mốc (sau đó Reload extension)
git checkout <tag> -- app.js   # chỉ khôi phục 1 file
```

## Port từ app desktop (v0.4.0)

Từ nhánh `feat/gemini-live-translate` của app (v1.1–v1.10), chỉ lấy phần chạy được trong extension:

- `realtimeInputConfig.activityHandling = NO_INTERRUPTION` — giọng dịch không bị cắt khi người nói tiếp tục (app 1.3.1)
- `echoTargetLanguage: false` — giảm vọng loa→mic; nói trùng ngôn ngữ đích vẫn hiện ở cột dịch (app 1.1.1)
- Dự phòng model chỉ sau **2 lần lỗi liên tiếp** (tránh rớt về 3.5 vì lỗi mạng thoáng qua) (app 1.6)
- Tóm tắt tổng thể / báo cáo ưu tiên `gemini-3.5-flash-lite`, hết quota tự rơi về chain cũ (app 1.8)

Không port (phụ thuộc Electron/Python): VieNeu-TTS sidecar, cắt cụm đọc TTS (chỉ cần với TTS cục bộ), auto-updater, Artifact/Slide.

## Tối ưu dịch tiếng Nhật (v0.5.0)

- **Bỏ khoảng trắng thừa** trong transcript tiếng Nhật của Gemini 4 (`会議 で 話す` → `会議で話す`) — chỉ xoá khoảng trắng kề chữ Hán/kana, không ảnh hưởng tiếng Việt/Anh.
- **⚙️ Giữ thuật ngữ IT bằng tiếng Anh** (mặc định bật): katakana mượn tiếng Anh giữ nguyên (`タイムアウト→timeout`, `デプロイ→deploy`, `キャッシュ→cache`), tên người giữ romaji, chỉ dịch chức danh. Gửi `systemInstruction` kèm `translationConfig` (Gemini 4 tuân thủ, không tăng độ trễ).

Test tiếng Nhật (mẫu tạo bằng Gemini TTS):

```bash
npm run samples:ja                                        # tests/samples/ja-*.wav
TAIL_SILENCE_MS=5000 npm run test:live -- vi all ja-      # so sánh model trên mẫu tiếng Nhật
LIVE_SYS="..." npm run test:live -- vi gemini-4-live-translate ja-   # thử câu lệnh thuật ngữ khác
```

## Giao diện (v0.6.0)

- Màn hình chính chỉ còn 3 việc: **dịch sang** (cờ) · **nghe từ đâu** (Micro/Tab/Màn hình) · nút **Bắt đầu** lớn; khi đang dịch nút đổi thành dải "Dừng" có chấm đỏ nhịp + thanh mức âm.
- Lần đầu mở: hướng dẫn 3 bước, bước "API key" tự đánh dấu ✓ khi đã có key.
- Cài đặt là ngăn trượt (đóng bằng ✕ / bấm ra ngoài / Esc), chia nhóm Kết nối · Âm thanh · Dịch · Hiển thị.
- Tab riêng (rộng ≥ 900px): caption bên trái, tóm tắt bên phải. Side panel / PiP: một cột.

## Chế độ học tiếng Nhật (v0.7.0)

Bấm **学 Học** cạnh nút Bắt đầu. Với mỗi câu gốc tiếng Nhật đã chốt:

- **Furigana** trên chữ Hán (chỉ phần kanji: ご<ruby>報告<rt>ほうこく</rt></ruby>します).
- **Bấm một từ** → thẻ nghĩa (cách đọc, nghĩa tiếng Việt theo ngữ cảnh, cấp JLPT) + "Lưu vào sổ từ".
- **Từ vựng nổi bật** 1–3 từ/ngữ pháp đáng học mỗi câu (ưu tiên N3+, kính ngữ).
- **📒 Sổ từ** ở thanh dưới: xem lại, xoá, **Xuất CSV cho Anki** (Front = từ, Back = cách đọc + nghĩa + câu ví dụ).

Tối ưu free tier AI Studio:

- Gom câu thành lô (6 câu hoặc 30 giây; lô đầu tiên sau khi bật gửi sau 3 giây) → 1 lần gọi trả về cả furigana, nghĩa từng từ và từ vựng nổi bật; bấm từ **không** gọi thêm API.
- Cache theo câu (lưu 600 câu gần nhất) → câu lặp lại không tốn lượt.
- `gemini-3.1-flash-lite` (~3s/lô) có trần riêng **200 lượt/ngày** để chừa quota cho tóm tắt; hết trần hoặc 429 → `gemma-4-31b-it` (quota lớn, ~2 phút/lô). Số lượt hôm nay xem ở tooltip nút 学.
- Tắt chế độ học = không gọi API.

Test prompt: `npm run test:learn` (dùng đúng hàm trong khối `<learn-core>` của `app.js`).

## Bật/tắt câu gốc khi đang dịch (v0.7.1)

Nút **原 Gốc** ở thanh dưới: bật = hiện câu gốc + bản dịch (theo kiểu song ngữ dùng gần nhất: xếp chồng / 2 cột / 2 luồng), tắt = chỉ bản dịch. Đổi được ngay giữa lúc dịch live.

**Không tốn thêm token, không gọi model khác:** phiên Gemini Live luôn trả cả transcript gốc (`inputAudioTranscription`) lẫn bản dịch (`outputAudioTranscription`) trong cùng một phiên; nút này chỉ đổi cách hiển thị. (Khác với **学 Học** — furigana/nghĩa từ cần gọi thêm model text.) Bật Học khi đang "chỉ dịch" sẽ tự hiện câu gốc.
