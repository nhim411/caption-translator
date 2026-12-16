# CLAUDE.md — Caption Translator

Chrome MV3 extension (side panel) dịch họp live bằng Gemini Live. Chỉ 3 file chạy: `manifest.json`, `panel.html` (UI + CSS), `app.js` (~27k dòng: SDK @google/genai bundle + toàn bộ logic). Trả lời người dùng bằng **tiếng Việt**.

## Vòng làm việc
1. `npm run backup` trước thay đổi lớn (rollback: `git reset --hard <tag>` rồi Reload extension).
2. Khối thuần mới/sửa → viết test trong `tests/<tên>.mjs` trước (trích khối bằng regex, xem `tests/refine.mjs`).
3. Sửa `app.js` / `panel.html` bằng `scripts/patch.py` (dưới).
4. `npm test` — `node --check app.js` + mọi test offline (export, update, glossary, refine, voices, minutes; không gọi API).
5. Thử UI bằng Playwright MCP: `browser_run_code_unsafe({ filename: "tests/ui/open-panel.js" })` rồi thao tác.
6. Ghi `CHANGELOG.md` mục `## Chưa phát hành`, commit. Phát hành theo mục cuối.

## Sửa `app.js`
- Không có source `extension/` — sửa thẳng `app.js` (bundle esbuild, đã sửa tay nhiều). Code app bắt đầu từ `// extension/lib/gemini-live.js` (~dòng 20810); phần trước là SDK, đừng đụng.
- Tìm bằng Grep / `grep -n`, đọc vùng nhỏ bằng `sed -n a,bp` hoặc Read có offset.
- **Sửa nhiều chỗ**: `python scripts/patch.py app.js - <<'EOF'` với các khối `<<<<<<< SEARCH` / `=======` / `>>>>>>> REPLACE` (khớp nguyên văn đúng 1 lần, kể cả `\u....`; một khối sai → không ghi gì; tự `node --check`, lỗi → khôi phục). Một chỗ nhỏ: Edit tool là đủ. Không viết script tạm vào `/tmp` dùng chung tên (phiên khác có thể ghi đè).
- **i18n**: 3 dict vi/en/ja. `python scripts/patch.py app.js --i18n keys.json` với `{"khoa": ["vi","en","ja"]}` — chèn sau `"settings.keepTechTerms":` của mỗi dict, tự escape `\uXXXX`, từ chối khoá đã có.
- Module tự viết ở cuối file là các IIFE chỉ dùng DOM theo id: UI shell (cài đặt, onboarding), chế độ học (`learn-btn`), `orig-toggle`, biên bản.
- Truy cập chéo module qua `window.__ctCaptions()`, `window.__ctGlossaryText()`, `window.__ctSaveArtifact()`.
- Trang extension có CSP `script-src 'self'`: HTML mở bằng blob URL từ extension **không chạy script inline**. Tài liệu lưu trong Lịch sử mở qua `panel.html?view=<minutesHtml|studyHtml>&id=<phiên>` (`renderArtifactView`), script trang biên bản là hàm `minutesPageScript()` (nhúng vào file tải về, gọi trực tiếp trong trang xem).
- Cài đặt: `S` nạp từ `chrome.storage.local.get(DEFAULTS)` → khoá mới phải thêm vào `DEFAULTS`; ghi bằng `save(patch)`.

### Khối thuần (không DOM, test trích bằng regex)
| Khối | Test | Nội dung |
|---|---|---|
| `learn-core` | `test:learn` (cần key) | chú thích/từ vựng chế độ học |
| `voice-core` | `test:voices` | chấm điểm, xếp hạng giọng |
| `minutes-core` | `test:minutes` | biên bản 議事録 VI/JA |
| `export-core` | `test:export` | transcript TXT/MD/HTML/SRT/VTT/CSV; ngăn `#export-sheet` (footer + Lịch sử), lựa chọn ở `S.exportPrefs`. TXT/MD có ảnh → `.zip` (`zipStore`, `images/`); HTML nhúng data URL |
| `update-core` | `test:update` | so phiên bản, trạng thái "available"/"ready" |
| `glossary-core` | `test:glossary` | đọc bộ thuật ngữ `gốc = dịch \| ghi chú`/TSV/CSV, bộ IT Nhật có sẵn, chỉ dẫn 2 phần dự án → chung ≤ `GLOSSARY_MAX_CHARS` |
| `shot-core` (nằm trong `export-core`) | `test:shots` | ảnh chụp màn hình: kích thước, lọc data URL ảnh, prompt + đọc mô tả. Ảnh là mục riêng `{id:"shot-…", shots:[{id,ts,tsMs,url,note}]}` trong `captions`; track hình giữ lại ở `rawStream` (5 fps), `tabCapture` chỉ có tiếng |
| `refine-core` | `test:refine` | hậu kỳ AI trong `#export-sheet`: chia lô, prompt, kiểm kết quả rà soát theo thuật ngữ, gợi ý thuật ngữ |

- Bộ thuật ngữ: gửi vào Live `systemInstruction` (bỏ ở chế độ chép lời) và qua `window.__ctGlossaryText()` cho tóm tắt, biên bản, chế độ học. Tách 2 phần là có đo: trộn chung làm Live nghe sai từ dự án (検収 → 検証).
- Rà soát/gợi ý: `summarizer.generateJson` (3.5-flash-lite → 3.1-flash-lite; rà soát bỏ Gemma vì ~2 phút/lô); ghi lại qua `src.persist(caps, idx)` — chỉ các dòng đã sửa (phiên đang mở hoặc Lịch sử).
- gemini-3.5-* trả 400 với `thinkingBudget: 0`, SDK chặn `thinkingLevel` ở Developer API → dùng `_thinkOff(id)`.
- Giọng đọc: `GET /v1beta/voices?type=prebuilt` (snake_case, `next_page_token`), cache `voiceCatalog` 1 ngày. Giọng bản xứ (`vi-vn-…`) chỉ chạy TTS 3.8 + Live; 30 giọng cổ điển lưu tên hoa (`Achernar`). `__mirror__` = bỏ `speechConfig` (Live Translate nhại giọng người nói). Quota TTS miễn phí rất thấp → nghe thử luôn cache.

## `panel.html`
- Giữ nguyên mọi `id` mà `app.js` dùng (kiểm: `grep -o '\$("[a-z0-9-]*")' app.js`). Class do JS gắn: `.on`, `.err`, `.run`, `.entry`, `.partial`, `.sel`, `.active`, `.hidden`, `.silent`.
- PiP chuyển mọi con của `body` sang cửa sổ khác và chép CSS → đừng dựa vào class trên `<html>`/`<body>`; responsive bằng media query (≥900px = 2 cột). Ngoại lệ: `data-theme` trên `<html>` — `applyTheme()` và `openPip()` tự ghi sang PiP. `$()` không thấy phần tử đã sang PiP → module cần sống trong PiP phải giữ tham chiếu phần tử (xem `_gl`).
- Màu chỉ dùng token CSS (`--bg…`, `--tint`, `--err`, `--ok`, `--scrim`, `--sh-*`); token sáng khai báo 2 lần (media `prefers-color-scheme` + `[data-theme="light"]`) — sửa cả hai.
- Icon: sprite Lucide `<symbol id="i-…">` đầu `<body>`; JS dùng `ic("tên")`. Thêm icon: lấy SVG `https://unpkg.com/lucide-static@<ver>/icons/<tên>.svg` (không có gói local). Không dùng emoji làm icon.
- Thu tab: `getDisplayMedia` (suppressLocalAudioPlayback) → `chrome.tabCapture` → `desktopCapture` (không chỉnh được tiếng gốc). Chỉ khi tab bị tắt tiếng tại chỗ mới phát lại qua `_origGain`.

## Kiểm thử
- API key: `.env` (`GEMINI_API_KEY=`, gitignored); script Node đọc bằng `node --env-file=.env`. Không đưa key vào lệnh. Live API phải ghim `apiVersion: 'v1beta'` (SDK ≥3.8 mặc định v1 → 404).
- Test gọi API: `npm run test:learn` · `test:voices` (có key → tải thư viện giọng) · `test:minutes` (Claude nếu `.env` có `ANTHROPIC_API_KEY`, không thì Gemini) · `npm run test:live -- vi all ja-` (thêm `TAIL_SILENCE_MS=5000` để không cụt đuôi câu) · `npm run samples:ja`.
- Đo glossary với Live: `ONLY=ja-glossary npm run samples:ja` (`TTS_MODEL=gemini-2.5-flash-preview-tts` khi hết quota TTS) rồi `LIVE_SYS=… npm run test:live -- vi gemini-4-live-translate ja-glossary`.
- Thử prompt văn bản: viết script Node nhỏ trích khối thuần bằng regex rồi gọi REST `generateContent` với `node --env-file=.env` — nhanh hơn đi qua UI.
- UI không cần Chrome thật: `tests/ui/open-panel.js` mở `panel.html?popup=1&resume=1` với `window.chrome` giả, 5 caption mẫu (JA→VI, có lỗi nghe nhầm cố ý) và bộ thuật ngữ "Hayabusa"; storage giả ở `window.__store`. Thử chụp màn hình: chạy thêm `tests/ui/fake-display.js` (getDisplayMedia giả là slide canvas). MCP tạo context mới (mất init script) → chạy lại file. Ảnh chụp chỉ lưu được trong repo (`.playwright-mcp/`, gitignored); ảnh README ở `docs/screenshots/*.png`.

## Free tier (quan trọng)
- Text: `gemini-3.1-flash-lite` (~15 RPM / 500 RPD, dùng chung tóm tắt) và `gemini-3.5-flash-lite` (báo cáo, rà soát) → Gemma 4 (`gemma-4-31b-it`, quota lớn nhưng ~2 phút/lượt). Chế độ học có trần flash-lite 200/ngày, gom lô 6 câu/30s, cache theo câu.
- TTS 3.8 chỉ ~10 lượt/ngày.
- Hiện câu gốc không tốn thêm: Live trả cả input + output transcription.

## Git / phát hành
- Repo public `nhim411/caption-translator`. Commit bằng `nhim411 <27017970+nhim411@users.noreply.github.com>` (đã set local). Không đưa email/thông tin công ty vào repo. Push/release là thao tác ra ngoài → hỏi người dùng trước.
- **Phát hành** (2 bước, Git Bash): `npm run release -- X.Y.Z` chuẩn bị trong máy (kiểm main sạch, `gh` active = nhim411, có mục `## Chưa phát hành`; bump `manifest.json`, đổi tiêu đề CHANGELOG, `npm test`, commit, tag, zip 5 file, ký, kiểm zip) → người dùng đồng ý → `npm run release -- X.Y.Z --publish` (push main + tag, GitHub release kèm zip + `.sig`). Huỷ bước 1: `git tag -d vX.Y.Z && git reset --hard HEAD~1`.
- **Ký release** bắt buộc (không ký thì script cài từ chối): khoá riêng trong kho khoá Windows của máy phát hành (`CaptionTranslatorRelease`, không xuất được); `scripts/sign-release.ps1 -Zip <zip>`. Mất khoá: `-Init` tạo khoá mới, thay `$ReleasePublicKey` trong install.ps1, người dùng phải chạy lại lệnh cài.
- Cài cho người dùng: `scripts/install.ps1` (`irm …/main/scripts/install.ps1 | iex`) tải release mới nhất, kiểm `digest` SHA-256 **và chữ ký ECDSA**, zip đúng 5 file, giải nén vào `%LOCALAPPDATA%\CaptionTranslator\extension` (+ `install.json`, sao lưu `extension.bak`), lưu `update.ps1` (không tự thay khi chạy `-Update`) và task `CaptionTranslatorUpdate` 9:30. Trong app: `update-core`; "ready" = `manifest.json` trên đĩa mới hơn bản đang chạy → `chrome.runtime.reload()`.
