// 引导页最终形态截图（选择完成、面板收起）
const { app, BrowserWindow } = require('electron');
const path = require('node:path');
const fs = require('node:fs');
const root = path.join(__dirname, '..');
const outDir = path.join(root, 'screenshots');
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const js = (win, s) => win.webContents.executeJavaScript(s);

const type = (id, text) => `
  (() => {
    const el = document.querySelector(${JSON.stringify(id)});
    el.focus();
    const setter = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value').set;
    setter.call(el, ${JSON.stringify(text)});
    el.dispatchEvent(new Event('input', { bubbles: true }));
    return true;
  })();
`;

app.disableHardwareAcceleration();
app.whenReady().then(async () => {
  fs.mkdirSync(outDir, { recursive: true });
  const win = new BrowserWindow({ width: 1560, height: 1000, show: false, backgroundColor: '#fff',
    webPreferences: { preload: path.join(root, 'electron', 'preload.cjs'), contextIsolation: true, nodeIntegration: false, sandbox: false, backgroundThrottling: false } });
  await win.loadFile(path.join(root, 'dist', 'index.html'));
  await wait(1300);

  await js(win, type('#onboarding-school', '南京邮电'));
  await wait(400);
  await js(win, `(() => { const r = document.querySelector('#onboarding-school').closest('.combo'); [...r.querySelectorAll('.combo-option')].find((b) => b.textContent.includes('南京邮电大学'))?.click(); return true; })()`);
  await wait(300);

  await js(win, `(() => { const f = [...document.querySelectorAll('.field')].find((el) => el.textContent.includes('培养层次')); [...f.querySelectorAll('.segmented button')].find((b) => b.textContent.trim() === '本科')?.click(); return true; })()`);
  await wait(350);
  await js(win, type('#onboarding-major', '网络工程'));
  await wait(450);
  await js(win, `(() => { const r = document.querySelector('#onboarding-major').closest('.combo'); [...r.querySelectorAll('.combo-option')].find((b) => b.textContent.includes('网络工程'))?.click(); return true; })()`);
  await wait(350);
  await js(win, `(() => { const el = document.querySelector('#onboarding-major'); el.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true })); el.blur(); return true; })()`);
  await wait(700);
  console.log('value-before-capture', await js(win, "document.querySelector('#onboarding-major').value"));
  await wait(300);

  const img = await win.webContents.capturePage();
  fs.writeFileSync(path.join(outDir, 'onb-11-filled.png'), img.toPNG());
  console.log('saved onb-11-filled', await js(win, "document.querySelector('#onboarding-major').value + ' / ' + Boolean(document.querySelector('#onboarding-major').closest('.combo').querySelector('.combo-panel'))"));
  app.quit();
});
app.on('window-all-closed', () => app.quit());

