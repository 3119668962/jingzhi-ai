// 智能推荐页「专业方向」下拉自检
const { app, BrowserWindow } = require('electron');
const path = require('node:path');
const fs = require('node:fs');

const root = path.join(__dirname, '..');
const outDir = path.join(root, 'screenshots');
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const js = (win, s) => win.webContents.executeJavaScript(s);

app.disableHardwareAcceleration();

app.whenReady().then(async () => {
  fs.mkdirSync(outDir, { recursive: true });
  const win = new BrowserWindow({
    width: 1560,
    height: 1000,
    show: false,
    backgroundColor: '#f4f7fc',
    webPreferences: {
      preload: path.join(root, 'electron', 'preload.cjs'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: false,
      backgroundThrottling: false,
    },
  });

  await win.loadFile(path.join(root, 'dist', 'index.html'));
  await wait(1200);
  await js(win, `
    (() => {
      const b = [...document.querySelectorAll('button')].find((i) => i.textContent.includes('载入示例画像'));
      if (b) b.click();
      return Boolean(b);
    })();
  `);
  await wait(1400);
  await js(win, `
    (() => {
      const t = [...document.querySelectorAll('.nav-item')].find((i) => i.textContent.includes('智能推荐'));
      if (t) t.click();
      return Boolean(t);
    })();
  `);
  await wait(1000);

  console.log('input', JSON.stringify(await js(win, `
    (() => {
      const el = document.querySelector('#discover-major');
      return el ? { value: el.value, placeholder: el.placeholder } : 'missing';
    })();
  `)));

  await js(win, "document.querySelector('#discover-major').focus(); document.querySelector('#discover-major').click(); true");
  await wait(500);
  console.log('panel', JSON.stringify(await js(win, `
    (() => {
      const el = document.querySelector('#discover-major');
      const root = el.closest('.combo');
      const panel = root.querySelector('.combo-panel');
      if (!panel) return { open: false };
      const r = panel.getBoundingClientRect();
      const c = root.getBoundingClientRect();
      const clip = [];
      let p = root.parentElement;
      while (p && p !== document.body) {
        const s = getComputedStyle(p);
        if (s.overflow !== 'visible' || s.overflowY !== 'visible') {
          clip.push(p.className + ':' + s.overflow + '/' + s.overflowY);
        }
        p = p.parentElement;
      }
      return {
        open: true,
        control: { x: Math.round(c.x), y: Math.round(c.y), w: Math.round(c.width) },
        panel: { x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.width), h: Math.round(r.height), bottom: Math.round(r.bottom) },
        viewport: { w: innerWidth, h: innerHeight },
        clipAncestors: clip,
      };
    })();
  `)));
  const img = await win.webContents.capturePage();
  fs.writeFileSync(path.join(outDir, '06b-discover-major.png'), img.toPNG());
  console.log('saved 06b-discover-major');
  app.quit();
});
app.on('window-all-closed', () => app.quit());
