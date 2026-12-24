// 捕获渲染进程错误
const { app, BrowserWindow } = require('electron');
const path = require('node:path');

const root = path.join(__dirname, '..');
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

app.disableHardwareAcceleration();

app.whenReady().then(async () => {
  const win = new BrowserWindow({
    width: 1560,
    height: 1000,
    show: false,
    webPreferences: {
      preload: path.join(root, 'electron', 'preload.cjs'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: false,
    },
  });
  win.webContents.on('console-message', (event, level, message, line, sourceId) => {
    console.log('[console]', level, message, `${sourceId}:${line}`);
  });
  win.webContents.on('did-fail-load', (e, code, desc) => console.log('[fail-load]', code, desc));
  await win.loadFile(path.join(root, 'dist', 'index.html'));
  await wait(1500);
  console.log('[root-html]', (await win.webContents.executeJavaScript('document.getElementById("root") ? document.getElementById("root").innerHTML.length : -1')));
  console.log('[body-text]', (await win.webContents.executeJavaScript('document.body.innerText.slice(0, 300)')));
  app.quit();
});
app.on('window-all-closed', () => app.quit());
