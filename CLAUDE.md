# CLAUDE.md — Caption Translator

Chrome MV3 extension (side panel) dịch họp live bằng Gemini Live. Chỉ 3 file chạy: `manifest.json`, `panel.html` (UI + CSS), `app.js` (~24k dòng: SDK @google/genai bundle + toàn bộ logic). Trả lời người dùng bằng **tiếng Việt**.

## Sửa `app.js`
- Không có source `extension/` ở đây — sửa trực tiếp `app.js` (bundle esbuild từ upstream, đã sửa tay nhiều). Code app bắt đầu từ `// extension/lib/gemini-live.js` (~dòng 20810); phần trước là SDK, đừng đụng.
- Tìm bằng `grep -n`, đọc vùng nhỏ bằng `sed -n a,bp`. Sửa nhiều chỗ bằng script Python ghi ra file (`cat > /tmp/x.py <<'PYEOF'`) với `assert s.count(old)==1` rồi `s.replace`. Dấu `\` trong heredoc dễ bị nuốt → dùng `chr(92)` khi cần khớp chuỗi `\u....` trong bundle.
- Chuỗi i18n: 3 dict vi/en/ja; chèn key mới ngay sau dòng `"settings.keepTechTerms":` (lặp đúng 3 lần, theo thứ tự vi, en, ja).
- Module tự viết nằm cuối file, mỗi cái là một IIFE chỉ dùng DOM theo id: UI shell (ngăn cài đặt, onboarding), chế độ học (`learn-btn`), nút `orig-toggle`.
- Khối `// <learn-core>` … `// </learn-core>` phải **thuần** (không DOM): `tests/learn-annotate.mjs` trích nó bằng regex để test. Tương tự `// <voice-core>` (chấm điểm/xếp hạng giọng) → `tests/voices.mjs`. `// <glossary-core>` (đọc bộ thuật ngữ `gốc = dịch | ghi chú`/TSV/CSV, bộ IT Nhật có sẵn, dựng chỉ dẫn 2 phần dự án → chung ≤ `GLOSSARY_MAX_CHARS`; trộn chung một danh sách làm Live nghe sai từ của dự án) → `tests/glossary.mjs`; chỉ dẫn gửi vào Live `systemInstruction` (bỏ qua ở chế độ chép lời) và qua `window.__ctGlossaryText()` cho tóm tắt, biên bản, chế độ học. Đo chất lượng: `ONLY=ja-glossary npm run samples:ja` (thêm `TTS_MODEL=gemini-2.5-flash-preview-tts` khi hết quota) rồi `LIVE_SYS=… npm run test:live -- vi gemini-4-live-translate ja-glossary`. `// <export-core>` (dựng transcript TXT/MD/HTML/SRT/VTT/CSV theo nội dung gốc/dịch) → `tests/export.mjs`; ngăn `#export-sheet` dùng nó cho cả footer lẫn Lịch sử, lựa chọn lưu ở `S.exportPrefs`. `// <refine-core>` (hậu kỳ AI trong ngăn đó: chia lô + prompt + kiểm kết quả rà soát theo thuật ngữ, gợi ý thuật ngữ) → `tests/refine.mjs`; gọi qua `summarizer.generateJson` (3.5-flash-lite → 3.1-flash-lite, rà soát bỏ Gemma vì ~2 phút/lô); ghi lại qua `src.persist(caps, idx)` (phiên đang mở hoặc Lịch sử). gemini-3.5-* trả 400 với `thinkingBudget: 0` → dùng `_thinkOff(id)`.
- Giọng đọc: thư viện `GET /v1beta/voices?type=prebuilt` (snake_case, `next_page_token`), cache `voiceCatalog` 1 ngày. Giọng bản xứ (`vi-vn-…`) chỉ chạy TTS 3.8 + Live; 30 giọng cổ điển lưu bằng tên hoa (`Achernar`). `__mirror__` = bỏ `speechConfig` (Live Translate tự nhại giọng người nói). Quota TTS miễn phí rất thấp → nghe thử luôn cache.
- Luôn `node --check app.js` sau khi sửa.

## `panel.html`
- Giữ nguyên mọi `id` mà `app.js` dùng (kiểm: `grep -o '\$("[a-z0-9-]*")' app.js`). Class do JS gắn: `.on`, `.err`, `.run`, `.entry`, `.partial`, `.sel`, `.active`, `.hidden`, `.silent`.
- PiP chuyển mọi con của `body` sang cửa sổ khác và chép CSS → đừng dựa vào class trên `<html>`/`<body>`; responsive bằng media query (≥900px = 2 cột). Ngoại lệ duy nhất: `data-theme` trên `<html>` (sáng/tối) — `applyTheme()` và `openPip()` tự ghi sang cửa sổ PiP.
- Màu chỉ dùng token CSS (`--bg…`, `--tint`, `--scrim`, `--sh-*`); token sáng khai báo 2 lần (media `prefers-color-scheme` + `[data-theme="light"]`) — sửa cả hai.
- Icon: sprite Lucide `<symbol id="i-…">` đầu `<body>`; JS dùng `ic("tên")`. Thêm icon = chép nội dung SVG từ gói `lucide-static`. Không dùng emoji làm icon.
- Thu tab: `getDisplayMedia` (suppressLocalAudioPlayback) → `chrome.tabCapture` (tab đang mở) → `desktopCapture` (không chỉnh được tiếng gốc). Chỉ khi tab bị tắt tiếng tại chỗ mới phát lại qua `_origGain`.

## Kiểm thử
- API key: `.env` (`GEMINI_API_KEY=`, gitignored). Live API phải ghim `apiVersion: 'v1beta'` (SDK ≥3.8 mặc định v1 → 404).
- `npm run test:live -- vi all ja-` (thêm `TAIL_SILENCE_MS=5000` để không cụt đuôi câu) · `npm run samples:ja` · `npm run test:learn` · `npm run test:voices` · `npm run test:export` · `npm run test:update` · `npm run test:glossary` · `npm run test:refine` · `npm run test:minutes` (Claude nếu `.env` có `ANTHROPIC_API_KEY`, không thì Gemini). Khối `// <minutes-core>` cũng phải thuần.
- UI không cần Chrome thật: Playwright mở `file:///…/panel.html`, `addInitScript` giả `window.chrome` (storage.local get/set/remove, runtime, tabs, windows). Nạp caption mẫu qua `store.handoff = {caps:[{author,original,translated,lines:null,ts}], ts: Date.now()}` và URL `?popup=1&resume=1`. Đọc key trong trình duyệt bằng cách mở `file:///…/.env` (MCP Playwright không có `require`) — không đưa key vào lệnh.
- Ảnh README: `docs/screenshots/*.png` chụp theo cách trên.

## Free tier (quan trọng)
- Text: `gemini-3.1-flash-lite` (~15 RPM / 500 RPD, dùng chung tóm tắt) → Gemma 4 (`gemma-4-31b-it`, quota lớn nhưng ~2 phút/lô). Chế độ học có trần flash-lite 200/ngày, gom lô 6 câu/30s, cache theo câu.
- Hiện câu gốc không tốn thêm: Live trả cả input + output transcription.

## Git / phát hành
- Cài cho người dùng: `scripts/install.ps1` (`irm …/main/scripts/install.ps1 | iex`) tải release mới nhất, kiểm `digest` SHA-256 **và chữ ký ECDSA** (`<zip>.sig`, khoá công khai nhúng trong script), zip phải đúng 5 file, giải nén vào `%LOCALAPPDATA%\CaptionTranslator\extension` (+ `install.json`, sao lưu `extension.bak`), lưu `update.ps1` (không bao giờ tự thay khi chạy `-Update`) và task `CaptionTranslatorUpdate` 9:30. Thông báo trong app: khối thuần `// <update-core>` (`tests/update.mjs`); "ready" = `manifest.json` trên đĩa mới hơn bản đang chạy → `chrome.runtime.reload()`.
- **Ký release** (bắt buộc, không ký thì script từ chối cài): khoá riêng nằm trong kho khoá Windows của máy phát hành (`CaptionTranslatorRelease`, không xuất được). `git archive --format=zip -o caption-translator-vX.Y.Z.zip vX.Y.Z manifest.json panel.html app.js LICENSE NOTICE` → `powershell -File scripts/sign-release.ps1 -Zip <zip>` → `gh release create vX.Y.Z <zip> <zip>.sig`. Mất khoá: `-Init` tạo khoá mới, thay `$ReleasePublicKey` trong install.ps1, người dùng phải chạy lại lệnh cài.
- Repo public `nhim411/caption-translator`. Commit bằng `nhim411 <27017970+nhim411@users.noreply.github.com>` (đã set local); trước khi push kiểm `gh auth status` active = nhim411. Không đưa email/thông tin công ty vào repo.
- Mỗi phiên bản: bump `manifest.json` version, ghi `CHANGELOG.md`, tag `vX.Y.Z`, release kèm zip 5 file (manifest, panel.html, app.js, LICENSE, NOTICE) **và file `.sig`** (xem dòng ký release).
- `npm run backup` trước thay đổi lớn; rollback `git reset --hard <tag>` rồi Reload extension.
