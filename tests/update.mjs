// Kiểm tra khối // <update-core> trong app.js (thuần, không DOM): so phiên bản, đọc release GitHub, quyết định thông báo.
import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';

const src = readFileSync(new URL('../app.js', import.meta.url), 'utf8');
const m = src.match(/\/\/ <update-core>([\s\S]*?)\/\/ <\/update-core>/);
if (!m) { console.error('update-core block not found in app.js'); process.exit(1); }
const core = new Function(`${m[1]}; return { cmpVersion, parseRelease, updateState, UPDATE_INSTALL_CMD };`)();

// cmpVersion: so theo số, không theo chuỗi
assert.equal(core.cmpVersion('0.10.0', '0.9.1'), 1);
assert.equal(core.cmpVersion('0.11.0', '0.11.0'), 0);
assert.equal(core.cmpVersion('0.11', '0.11.0'), 0);
assert.equal(core.cmpVersion('v1.2.3', '1.2.4'), -1);
assert.equal(core.cmpVersion('', '0.1.0'), -1);

// parseRelease: bỏ draft/prerelease, cần tag hợp lệ
assert.deepEqual(core.parseRelease({ tag_name: 'v0.12.0', html_url: 'https://github.com/x/y/releases/tag/v0.12.0' }),
  { version: '0.12.0', url: 'https://github.com/x/y/releases/tag/v0.12.0' });
assert.equal(core.parseRelease({ tag_name: 'v0.12.0', prerelease: true }), null);
assert.equal(core.parseRelease({ tag_name: 'v0.12.0', draft: true }), null);
assert.equal(core.parseRelease({ tag_name: 'nightly' }), null);
assert.equal(core.parseRelease(null), null);
// url lạ (không phải github.com) không được dùng
assert.equal(core.parseRelease({ tag_name: 'v1.0.0', html_url: 'https://evil.example/x' }).url, '');

// updateState: file trên đĩa mới hơn bản đang chạy → "ready" (chỉ cần tải lại)
assert.equal(core.updateState({ running: '0.11.0', disk: '0.12.0', latest: '0.12.0' }), 'ready');
// có bản mới trên GitHub, chưa tải về → "available"
assert.equal(core.updateState({ running: '0.11.0', disk: '0.11.0', latest: '0.12.0' }), 'available');
// đã ẩn thông báo cho đúng bản đó → không hiện
assert.equal(core.updateState({ running: '0.11.0', disk: '0.11.0', latest: '0.12.0', dismissed: '0.12.0' }), null);
// ẩn bản cũ hơn không chặn bản mới hơn
assert.equal(core.updateState({ running: '0.11.0', latest: '0.13.0', dismissed: '0.12.0' }), 'available');
// "ready" không bị ẩn (file đã đổi, cần tải lại để khớp)
assert.equal(core.updateState({ running: '0.11.0', disk: '0.12.0', dismissed: '0.12.0' }), 'ready');
assert.equal(core.updateState({ running: '0.11.0', disk: null, latest: null }), null);
assert.equal(core.updateState({ running: '0.12.0', latest: '0.11.0' }), null);

assert.match(core.UPDATE_INSTALL_CMD, /^irm https:\/\/raw\.githubusercontent\.com\/nhim411\/caption-translator\/main\/scripts\/install\.ps1 \| iex$/);
console.log('update-core: all assertions passed');
