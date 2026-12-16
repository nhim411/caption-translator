// Kiểm tra khối // <export-core> trong app.js (thuần, không DOM): dựng transcript theo nội dung + định dạng.
import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';

const src = readFileSync(new URL('../app.js', import.meta.url), 'utf8');
const m = src.match(/\/\/ <export-core>([\s\S]*?)\/\/ <\/export-core>/);
if (!m) { console.error('export-core block not found in app.js'); process.exit(1); }
const core = new Function(`${m[1]}; return { buildTranscript, timeline, clockToSec, fmtCueTime, EXPORT_FORMATS, exportShotFiles, exportFileName, zipStore, crc32 };`)();

const caps = [
  { o: '来週の定例会議で相談させてください。', t: 'Cho phép tôi thảo luận ở cuộc họp định kỳ tuần sau.', ts: '10:02:11' },
  { o: '', t: 'Vâng, tôi hiểu rồi.', ts: '10:02:15' },
  { o: 'バグは三つです,「重要」', t: 'Có ba lỗi, "quan trọng"', ts: '10:02:30' },
];
const labels = { orig: 'Gốc', trans: 'Dịch', time: 'Thời gian', summary: 'Tóm tắt' };
const base = { title: 'Transcript — 2026-12-14 10:02', labels };
const build = (o) => core.buildTranscript(caps, { ...base, ...o });

// clockToSec / fmtCueTime
assert.equal(core.clockToSec('10:02:11'), 36131);
assert.equal(core.clockToSec('10:02'), 36120);
assert.equal(core.clockToSec(''), null);
assert.equal(core.fmtCueTime(3723.5, ','), '01:02:03,500');
assert.equal(core.fmtCueTime(0, '.'), '00:00:00.000');

// timeline: tương đối so với câu đầu, end ≤ start câu sau, end > start
const tl = core.timeline(caps);
assert.equal(tl[0].start, 0);
assert.equal(tl[1].start, 4);
assert.equal(tl[2].start, 19);
assert.ok(tl[0].end <= tl[1].start && tl[0].end > tl[0].start);
assert.ok(tl[2].end > tl[2].start);
// qua nửa đêm
const night = core.timeline([{ o: '', t: 'a', ts: '23:59:58' }, { o: '', t: 'b', ts: '00:00:03' }]);
assert.equal(night[1].start, 5);

// nhiều câu cùng một giây: dàn đều, không chồng nhau, tăng dần
const same = core.timeline([{ t: 'a', ts: '10:00:05' }, { t: 'b', ts: '10:00:05' }, { t: 'c', ts: '10:00:05' }, { t: 'd', ts: '10:00:20' }]);
for (let i = 1; i < same.length; i++) {
  assert.ok(same[i].start > same[i - 1].start, `start tăng dần ở ${i}`);
  assert.ok(same[i - 1].end <= same[i].start, `không chồng ở ${i}`);
}
// câu thiếu giờ không làm thứ tự đảo ngược
const gap = core.timeline([{ t: 'x'.repeat(200), ts: '10:00:00' }, { t: 'y', ts: '' }, { t: 'z', ts: '10:00:02' }]);
assert.ok(gap[2].start >= gap[1].start);
// lọc "chỉ gốc": câu bị bỏ không cắt cụt thời lượng câu trước
const filt = core.buildTranscript([{ o: 'あ'.repeat(40), t: 'a', ts: '10:00:00' }, { o: '', t: 'b', ts: '10:00:01' }, { o: 'い', t: 'c', ts: '10:00:09' }], { ...base, format: 'srt', content: 'orig' });
assert.match(filt, /^1\n00:00:00,000 --> 00:00:0[2-9],/);

// TXT: 3 kiểu nội dung
const both = build({ format: 'txt', content: 'both', timestamps: true });
assert.ok(both.startsWith('Transcript — 2026-12-14 10:02'));
assert.ok(both.includes('[10:02:11]'));
assert.ok(both.includes('来週の定例会議で相談させてください。') && both.includes('Cho phép tôi thảo luận'));
const trans = build({ format: 'txt', content: 'trans', timestamps: false });
assert.ok(!trans.includes('来週') && trans.includes('Vâng, tôi hiểu rồi.') && !trans.includes('[10:'));
const orig = build({ format: 'txt', content: 'orig', timestamps: true });
assert.ok(orig.includes('来週') && !orig.includes('Cho phép'));
assert.ok(!orig.includes('[10:02:15]'), 'câu không có gốc bị bỏ khi chỉ xuất gốc');

// tóm tắt chỉ kèm khi có
const withSum = build({ format: 'txt', content: 'trans', summaryMd: '## Quyết định\n- Họp lại tuần sau' });
assert.ok(withSum.includes('Tóm tắt') && withSum.includes('Họp lại tuần sau'));
assert.ok(!build({ format: 'txt', content: 'trans' }).includes('Tóm tắt'));

// Markdown
const md = build({ format: 'md', content: 'both', timestamps: true });
assert.ok(md.startsWith('# Transcript'));
assert.ok(md.includes('`10:02:11`'));

// HTML: tài liệu đầy đủ, escape ký tự đặc biệt
const html = core.buildTranscript([{ o: '<b>x</b> & y', t: 'a "b"', ts: '10:00:00' }], { ...base, format: 'html', content: 'both', timestamps: true, css: 'body{}' });
assert.ok(html.startsWith('<!doctype html>'));
assert.ok(html.includes('&lt;b&gt;x&lt;/b&gt; &amp; y'));
assert.ok(!html.includes('<b>x</b>'));
assert.ok(html.includes('body{}'));

// SRT
const srt = build({ format: 'srt', content: 'both' });
const blocks = srt.trim().split(/\n\n/);
assert.equal(blocks.length, 3);
assert.match(blocks[0], /^1\n00:00:00,000 --> 00:00:0\d,\d{3}\n来週/);
assert.ok(blocks[0].includes('\nCho phép tôi'));
assert.match(blocks[2], /^3\n00:00:19,000 --> /);

// VTT
const vtt = build({ format: 'vtt', content: 'trans' });
assert.ok(vtt.startsWith('WEBVTT\n\n'));
assert.match(vtt, /00:00:04\.000 --> /);

// CSV: BOM cho Excel, cột theo nội dung, quote đúng chuẩn
const csv = build({ format: 'csv', content: 'both', timestamps: true });
assert.ok(csv.startsWith('﻿'));
const rows = csv.slice(1).trim().split('\r\n');
assert.equal(rows[0], 'Thời gian,Gốc,Dịch');
assert.equal(rows[3], '10:02:30,"バグは三つです,「重要」","Có ba lỗi, ""quan trọng"""');
assert.equal(build({ format: 'csv', content: 'trans', timestamps: false }).slice(1).split('\r\n')[0], 'Dịch');

// định dạng khai báo đủ phần mở rộng + mime
for (const f of ['txt', 'md', 'html', 'srt', 'vtt', 'csv']) {
  assert.ok(core.EXPORT_FORMATS[f] && core.EXPORT_FORMATS[f].ext && core.EXPORT_FORMATS[f].mime, f);
}
// Ảnh chụp màn hình: mục chỉ có ảnh (không chữ) vẫn có trong TXT/MD/HTML, không có trong CSV/SRT/VTT
const IMG = 'data:image/jpeg;base64,/9j/AAQ=';
const sc = [
  { o: '検収は来週です', t: 'Nghiệm thu tuần sau', ts: '10:05:00' },
  { o: '', t: '', ts: '10:05:10', shots: [{ ts: '10:05:10', url: IMG, note: 'Slide: Lịch nghiệm thu 12/20' }, { ts: '10:05:12', url: 'javascript:alert(1)', note: 'xấu' }] },
];
const sb = (o) => core.buildTranscript(sc, { ...base, labels: { ...labels, shot: 'Ảnh' }, ...o });
const txtS = sb({ format: 'txt' });
assert.match(txtS, /\[10:05:10\] \[Ảnh 10:05:10\] Slide: Lịch nghiệm thu 12\/20/);
assert.ok(!txtS.includes('xấu'), 'ảnh URL không hợp lệ bị bỏ');
const mdS = sb({ format: 'md' });
assert.ok(!mdS.includes('base64'), 'MD không nhúng base64 (Notion/GitHub/VS Code không hiện)');
assert.match(mdS, /\[Ảnh 10:05:10\].*Slide: Lịch nghiệm thu 12\/20/);
// shotFiles: TXT/MD trỏ tới file trong images/, trùng tên với exportShotFiles
const files = core.exportShotFiles(sc);
assert.deepEqual(files, [{ name: 'images/01-100510.jpg', url: IMG }]);
assert.ok(sb({ format: 'md', shotFiles: true }).includes('![Ảnh 10:05:10](images/01-100510.jpg)'));
assert.match(sb({ format: 'md', shotFiles: true }), /\*Slide: Lịch nghiệm thu 12\/20\*/);
assert.match(sb({ format: 'txt', shotFiles: true }), /\[Ảnh 10:05:10: images\/01-100510\.jpg\] Slide/);
assert.equal(core.exportFileName('S', 'both', 'md', true), 'transcript-S-song-ngu.zip');
assert.equal(core.exportFileName('S', 'both', 'md'), 'transcript-S-song-ngu.md');
// zipStore: CRC chuẩn, chữ ký local/central/end đúng chỗ
assert.equal(core.crc32(new TextEncoder().encode('123456789')), 0xcbf43926);
const enc = new TextEncoder();
const zip = core.zipStore([{ name: 'biên-bản.md', data: enc.encode('xin chào') }, { name: 'images/01.jpg', data: new Uint8Array([255, 216, 0, 1]) }], new Date(2026, 11, 16, 10, 5, 10));
const dv = new DataView(zip.buffer);
assert.equal(dv.getUint32(0, true), 0x04034b50);
const end = zip.length - 22;
assert.equal(dv.getUint32(end, true), 0x06054b50);
assert.equal(dv.getUint16(end + 10, true), 2);
assert.equal(dv.getUint32(dv.getUint32(end + 16, true), true), 0x02014b50);
const htmlS = sb({ format: 'html' });
assert.ok(htmlS.includes(`<img src="${IMG}"`));
assert.match(htmlS, /<figcaption>[^<]*10:05:10[^<]*Slide: Lịch nghiệm thu/);
assert.ok(!htmlS.includes('javascript:'));
// shots:false → bỏ ảnh; mục chỉ có ảnh cũng biến mất
assert.ok(!sb({ format: 'html', shots: false }).includes('<img'));
assert.ok(!sb({ format: 'txt', shots: false }).includes('10:05:10'));
// CSV / SRT không có mục ảnh
assert.equal(sb({ format: 'csv' }).trim().split('\r\n').length, 2);
assert.equal((sb({ format: 'srt' }).match(/-->/g) || []).length, 1);
// mô tả ảnh có ký tự HTML được escape
assert.ok(core.buildTranscript([{ o: '', t: '', ts: '1', shots: [{ ts: '1', url: IMG, note: '<b>x</b>' }] }], { ...base, format: 'html' }).includes('&lt;b&gt;x'));

console.log('export-core: all assertions passed');
