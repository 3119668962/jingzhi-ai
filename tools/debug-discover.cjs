// 调试：智能推荐页卡片与评分环位置
const { app, BrowserWindow } = require('electron');
const path = require('node:path');
const root = path.join(__dirname, '..');
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

app.disableHardwareAcceleration();
app.whenReady().then(async () => {
  const win = new BrowserWindow({
    width: 1560, height: 1000, show: false,
    webPreferences: {
      preload: path.join(root, 'electron', 'preload.cjs'),
      contextIsolation: true, nodeIntegration: false, sandbox: false, backgroundThrottling: false,
    },
  });
  await win.loadFile(path.join(root, 'dist', 'index.html'));
  await wait(1500);
  await win.webContents.executeJavaScript(`
    (() => {
      const b = [...document.querySelectorAll('button')].find((i) => i.textContent.includes('载入示例画像'));
      if (b) b.click();
      return true;
    })();
  `);
  await wait(1400);
  await win.webContents.executeJavaScript(`
    (() => {
      const t = [...document.querySelectorAll('.nav-item')].find((i) => i.textContent.includes('智能推荐'));
      if (t) t.click();
      return true;
    })();
  `);
  await wait(1400);
  const info = await win.webContents.executeJavaScript(`
    (() => {
      const sel = ['.discover-layout', '.discover-main', '.discover-side', '.recommendation-list', '.recommendation-card', '.recommendation-main', '.recommendation-score', '.score-ring'];
      return sel.map((s) => {
        const el = document.querySelector(s);
        if (!el) return s + ' none';
        const r = el.getBoundingClientRect();
        const cs = getComputedStyle(el);
        return s + ' | l=' + Math.round(r.left) + ' t=' + Math.round(r.top) + ' w=' + Math.round(r.width) + ' h=' + Math.round(r.height) + ' | display=' + cs.display + ' cols=' + cs.gridTemplateColumns;
      }).join('\\n');
    })();
  `);
  console.log(info);
  app.quit();
});
app.on('window-all-closed', () => app.quit());
