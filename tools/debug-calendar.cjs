// 调试：输出周历网格的子元素顺序与列宽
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
  await wait(1200);
  await win.webContents.executeJavaScript(`
    (() => {
      const t = [...document.querySelectorAll('.nav-item')].find((i) => i.textContent.includes('时间冲突'));
      if (t) t.click();
      return true;
    })();
  `);
  await wait(1200);
  const info = await win.webContents.executeJavaScript(`
    (() => {
      const cal = document.querySelector('.week-calendar');
      if (!cal) return 'no calendar';
      const cs = getComputedStyle(cal);
      const kids = [...cal.children].map((el, i) => (i + 1) + ':' + el.className);
      const cols = [...cal.querySelectorAll('.calendar-day-column')].map((el) => Math.round(el.getBoundingClientRect().width) + '@' + Math.round(el.getBoundingClientRect().left));
      return {
        templateColumns: cs.gridTemplateColumns,
        templateRows: cs.gridTemplateRows,
        width: Math.round(cal.getBoundingClientRect().width),
        scrollWidth: cal.scrollWidth,
        kids,
        cols,
      };
    })();
  `);
  console.log(JSON.stringify(info, null, 2));
  app.quit();
});
app.on('window-all-closed', () => app.quit());
