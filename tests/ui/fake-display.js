// Giả lập chia sẻ màn hình cho Playwright MCP: getDisplayMedia trả về "slide" vẽ trên canvas (5 fps) + track tiếng im lặng.
// Chạy SAU tests/ui/open-panel.js: browser_run_code_unsafe({ filename: "tests/ui/fake-display.js" }).
// Đặt nguồn = Tab rồi reload; sau đó bấm #start là có luồng hình để thử chụp màn hình (Alt+S).
async (page) => {
  await page.context().addInitScript(() => {
    if (window.__store) window.__store.source = "tab";
    navigator.mediaDevices.getDisplayMedia = async () => {
      const cv = document.createElement("canvas");
      cv.width = 1600;
      cv.height = 900;
      const g = cv.getContext("2d");
      const draw = () => {
        g.fillStyle = "#fff"; g.fillRect(0, 0, 1600, 900);
        g.fillStyle = "#1f4e79"; g.fillRect(0, 0, 1600, 140);
        g.fillStyle = "#fff"; g.font = "bold 64px sans-serif"; g.fillText("ハヤブサ 検収スケジュール", 60, 95);
        g.fillStyle = "#111"; g.font = "48px sans-serif";
        g.fillText("検収日: 2026/12/20 → 2027/01/08 に変更", 80, 300);
        g.fillText("結合テスト工数: 120h (残り 40h)", 80, 400);
        g.fillText("担当: Sasaki", 80, 500);
      };
      draw();
      setInterval(draw, 200);
      const video = cv.captureStream(5);
      const ac = new AudioContext();
      const osc = ac.createOscillator();
      const gain = ac.createGain();
      gain.gain.value = 0;
      const dst = ac.createMediaStreamDestination();
      osc.connect(gain).connect(dst);
      osc.start();
      return new MediaStream([...video.getVideoTracks(), ...dst.stream.getAudioTracks()]);
    };
  });
  await page.reload();
  await page.waitForTimeout(1500);
  return { source: await page.$eval("#source", (s) => s.value).catch(() => null) };
}
