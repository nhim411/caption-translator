// Mở panel.html trong Playwright (MCP) với window.chrome giả + caption mẫu, không cần Chrome thật.
// Dùng: browser_run_code_unsafe({ filename: "tests/ui/open-panel.js" }), rồi các lệnh tiếp theo chỉ cần thao tác UI.
// - API key đọc từ file:///…/.env ngay trong trình duyệt (không đưa key vào lệnh).
// - Trạng thái storage giả nằm ở window.__store (đọc để kiểm tra; ghi rồi reload để đổi cài đặt).
// - Init script gắn vào context → còn hiệu lực khi reload; nếu MCP tạo context mới thì chạy lại file này.
async (page) => {
  const root = "file:///C:/Users/LE%20HOAI%20NAM/extensions/caption-translator/";
  const VIEWPORT = { width: 420, height: 820 };
  const SETTLE_MS = 1500;
  await page.goto(root + ".env");
  const env = await page.evaluate(() => document.body.innerText);
  const apiKey = (env.match(/GEMINI_API_KEY=(\S+)/) || [])[1] || "";
  const caps = [
    ["佐々木さん、隼案件の結合テストですが", "Anh Sasaki, về kiểm thử tích hợp của dự án Chim cắt"],
    ["工数が足りないので、検証は再来週にずらしてもよろしいでしょうか", "Vì thiếu công số, việc kiểm chứng dời sang tuần sau nữa được không ạ"],
    ["仕様書の差分はオフショア側のブリッジSEに展開済みです", "Phần khác biệt của tài liệu đặc tả đã được triển khai cho BrSE phía offshore"],
    ["はい、承知しました", "Vâng, tôi đã hiểu"],
    ["ゲートウェイAPIのレートリミットはまだ未定です", "Giới hạn tốc độ của Gateway API vẫn chưa quyết định"],
  ].map(([original, translated], k) => ({ author: "Tanaka", original, translated, lines: null, ts: "10:0" + k }));
  const store = {
    apiKey, onboarded: true, onboardDone: true, layout: "stacked", langCode: "vi", uiLang: "vi",
    glossaries: [{ id: "g1", name: "Hayabusa", text: "ハヤブサ = dự án Hayabusa\n佐々木 = Sasaki" }], glossaryActive: "g1",
    handoff: { caps, ts: 0 },
  };
  await page.context().addInitScript((st) => {
    const data = JSON.parse(JSON.stringify(st));
    data.handoff.ts = Date.now();
    const get = (k) => {
      if (k == null) return { ...data };
      if (typeof k === "string") return k in data ? { [k]: data[k] } : {};
      if (Array.isArray(k)) return Object.fromEntries(k.filter((x) => x in data).map((x) => [x, data[x]]));
      return Object.fromEntries(Object.keys(k).map((x) => [x, x in data ? data[x] : k[x]]));
    };
    const ev = { addListener() {}, removeListener() {} };
    window.chrome = {
      storage: { local: { get: async (k) => get(k), set: async (o) => Object.assign(data, o), remove: async (k) => { [].concat(k).forEach((x) => delete data[x]); } }, onChanged: ev },
      runtime: { getURL: (p) => p, id: "x", onMessage: ev, sendMessage: async () => {}, getManifest: () => ({ version: "0.0.0-test" }) },
      tabs: { query: async () => [], onActivated: ev, onUpdated: ev },
      windows: { getCurrent: async () => ({}), onFocusChanged: ev },
    };
    window.__store = data;
  }, store);
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.setViewportSize(VIEWPORT);
  await page.goto(root + "panel.html?popup=1&resume=1");
  await page.waitForTimeout(SETTLE_MS);
  const entries = await page.$$eval("#list .entry", (xs) => xs.length);
  return { entries, hasKey: !!apiKey, errors };
}
