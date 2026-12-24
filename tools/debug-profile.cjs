// 调试：画像页能力行与雷达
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
      const out = [];
      const row = document.querySelector('.profile-skill-row');
      if (row) {
        const cs = getComputedStyle(row);
        out.push('row display=' + cs.display + ' cols=' + cs.gridTemplateColumns + ' w=' + Math.round(row.getBoundingClientRect().width));
        [...row.children].forEach((el, i) => {
          const r = el.getBoundingClientRect();
          out.push('  child' + i + ' <' + el.tagName + '.' + el.className + '> w=' + Math.round(r.width) + ' h=' + Math.round(r.height));
        });
      }
      const list = document.querySelector('.profile-skill-list');
      if (list) out.push('list cols=' + getComputedStyle(list).gridTemplateColumns);
      const radar = document.querySelector('.profile-radar');
      if (radar) {
        const r = radar.getBoundingClientRect();
        const svg = radar.querySelector('svg');
        out.push('radar w=' + Math.round(r.width) + ' h=' + Math.round(r.height) + ' alignContent=' + getComputedStyle(radar).alignContent);
        if (svg) {
          const s = svg.getBoundingClientRect();
          out.push('svg w=' + Math.round(s.width) + ' h=' + Math.round(s.height));
        }
      }
      return out.join('\\n');
    })();
  `);
  console.log(info);
  app.quit();
});
app.on('window-all-closed', () => app.quit());
