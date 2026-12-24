// 调试：画像页列宽链路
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
      const t = [...document.querySelectorAll('.nav-item')].find((i) => i.textContent.includes('我的画像'));
      if (t) t.click();
      return true;
    })();
  `);
  await wait(1400);
  const info = await win.webContents.executeJavaScript(`
    (() => {
      const sel = ['.app-content', '.profile-page', '.profile-layout', '.profile-main', '.profile-section', '.profile-skills-layout', '.profile-radar', '.profile-skill-groups', '.profile-skill-list'];
      return sel.map((s) => {
        const el = document.querySelector(s);
        if (!el) return s + ' none';
        const r = el.getBoundingClientRect();
        const cs = getComputedStyle(el);
        return s + ' | w=' + Math.round(r.width) + ' left=' + Math.round(r.left) + ' | cols=' + cs.gridTemplateColumns + ' | display=' + cs.display;
      }).join('\\n');
    })();
  `);
  console.log(info);
  app.quit();
});
app.on('window-all-closed', () => app.quit());
