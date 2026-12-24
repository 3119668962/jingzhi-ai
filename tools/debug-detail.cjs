// 调试：详情页各容器宽度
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
      const card = document.querySelector('.recommendation-card');
      if (card) card.click();
      return Boolean(card);
    })();
  `);
  await wait(1400);
  const info = await win.webContents.executeJavaScript(`
    (() => {
      const sel = ['.app-main', '.app-content', '.detail-page', '.detail-hero', '.detail-hero-main', '.detail-identity', '.detail-meta-grid', '.detail-layout', '.detail-main', '.detail-side', '.detail-toolbar'];
      return sel.map((s) => {
        const el = document.querySelector(s);
        if (!el) return s + ' = none';
        const r = el.getBoundingClientRect();
        const cs = getComputedStyle(el);
        return s + ' | left ' + Math.round(r.left) + ' w ' + Math.round(r.width) + ' | scrollW ' + el.scrollWidth + ' | display ' + cs.display + ' | minW ' + cs.minWidth;
      });
    })();
  `);
  console.log(info.join('\n'));
  app.quit();
});
app.on('window-all-closed', () => app.quit());
