// 顶栏右上角安全区测量
const { app, BrowserWindow } = require('electron');
const path = require('node:path');

const root = path.join(__dirname, '..');
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const js = (win, s) => win.webContents.executeJavaScript(s);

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
      backgroundThrottling: false,
    },
  });
  await win.loadFile(path.join(root, 'dist', 'index.html'));
  await wait(1200);
  await js(win, `
    (() => {
      const b = [...document.querySelectorAll('button')].find((i) => i.textContent.includes('载入示例画像'));
      if (b) b.click();
      return true;
    })();
  `);
  await wait(1800);

  const info = await js(win, `
    (() => {
      const r = (el) => { if (!el) return null; const b = el.getBoundingClientRect(); return { x: Math.round(b.x), right: Math.round(b.right), y: Math.round(b.y), h: Math.round(b.height) }; };
      const topbar = document.querySelector('.topbar');
      const trigger = document.querySelector('.profile-trigger');
      const search = document.querySelector('.topbar-search');
      const cs = topbar ? getComputedStyle(topbar) : null;
      return {
        w: window.innerWidth,
        h: window.innerHeight,
        shellClass: document.querySelector('.app-shell')?.className,
        isDesktop: Boolean(window.jingzhi && window.jingzhi.isDesktop),
        topbarPaddingRight: cs && cs.paddingRight,
        topbarHeight: r(topbar),
        search: r(search),
        trigger: r(trigger),
        lastRight: Math.max(...[...document.querySelectorAll('.topbar-actions > *')].map((el) => el.getBoundingClientRect().right)),
        gapToEdge: window.innerWidth - Math.max(...[...document.querySelectorAll('.topbar-actions > *')].map((el) => el.getBoundingClientRect().right)),
      };
    })();
  `);
  console.log(JSON.stringify(info, null, 1));
  app.quit();
});

app.on('window-all-closed', () => app.quit());
