// 本科双目录（普通本科 / 职业本科）自检
const { app, BrowserWindow } = require('electron');
const path = require('node:path');
const fs = require('node:fs');

const root = path.join(__dirname, '..');
const outDir = path.join(root, 'screenshots');
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const js = (win, s) => win.webContents.executeJavaScript(s);

async function capture(win, name) {
  await js(win, 'new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(() => r(true))))').catch(() => {});
  await wait(360);
  const img = await win.webContents.capturePage();
  fs.writeFileSync(path.join(outDir, `${name}.png`), img.toPNG());
  console.log('saved', name);
}

const panel = `
  (() => {
    const root = document.querySelector('#onboarding-major').closest('.combo');
    const p = root.querySelector('.combo-panel');
    if (!p) return { open: false };
    const tabs = [...p.querySelectorAll('.combo-tab')].map((b) => b.textContent.trim().replace(/\\s+/g, ' '));
    const on = p.querySelector('.combo-tab.is-on');
    const head = p.querySelector('.combo-panel-head').textContent.trim().replace(/\\s+/g, ' ');
    const opts = [...p.querySelectorAll('.combo-option')];
    return {
      open: true,
      tabs,
      activeTab: on ? on.textContent.trim().replace(/\\s+/g, ' ') : null,
      head,
      count: opts.length,
      samples: opts.slice(0, 5).map((o) => o.textContent.trim().replace(/\\s+/g, ' ')),
    };
  })();
`;

app.disableHardwareAcceleration();

app.whenReady().then(async () => {
  fs.mkdirSync(outDir, { recursive: true });
  const win = new BrowserWindow({
    width: 1560,
    height: 1000,
    show: false,
    backgroundColor: '#ffffff',
    webPreferences: {
      preload: path.join(root, 'electron', 'preload.cjs'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: false,
      backgroundThrottling: false,
    },
  });

  await win.loadFile(path.join(root, 'dist', 'index.html'));
  await wait(1300);

  const pickDegree = (label) => js(win, `
    (() => {
      const f = [...document.querySelectorAll('.field')].find((el) => el.textContent.includes('培养层次'));
      const b = f ? [...f.querySelectorAll('.segmented button')].find((x) => x.textContent.trim() === ${JSON.stringify(label)}) : null;
      if (b) b.click();
      return Boolean(b);
    })();
  `);

  await pickDegree('本科');
  await wait(350);
  await js(win, "document.querySelector('#onboarding-major').focus(); document.querySelector('#onboarding-major').click(); true");
  await wait(400);
  console.log('本科默认', JSON.stringify(await js(win, panel)));
  await capture(win, 'onb-12-benke-tabs');

  await js(win, `(() => { const t = [...document.querySelectorAll('.combo-tab')].find((b) => b.textContent.includes('职业本科')); if (t) t.click(); return Boolean(t); })()`);
  await wait(420);
  console.log('职业本科', JSON.stringify(await js(win, panel)));
  await capture(win, 'onb-13-zhiben-list');

  await js(win, `
    (() => {
      const el = document.querySelector('#onboarding-major');
      el.focus();
      const setter = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value').set;
      setter.call(el, '网络');
      el.dispatchEvent(new Event('input', { bubbles: true }));
      return true;
    })();
  `);
  await wait(480);
  console.log('职业本科检索', JSON.stringify(await js(win, panel)));
  await capture(win, 'onb-14-zhiben-search');

  await js(win, `(() => {
    const root = document.querySelector('#onboarding-major').closest('.combo');
    const b = [...root.querySelectorAll('.combo-option')].find((x) => x.textContent.includes('网络工程技术'));
    if (b) b.click();
    return Boolean(b);
  })()`);
  await wait(400);
  console.log('选中值', await js(win, "document.querySelector('#onboarding-major').value"));

  // 重新打开：应自动停在职业本科目录
  await js(win, "document.querySelector('#onboarding-major').focus(); document.querySelector('#onboarding-major').click(); true");
  await wait(450);
  console.log('重开', JSON.stringify(await js(win, panel)));
  await capture(win, 'onb-15-zhiben-reopen');

  // 专科无 tab
  await js(win, "(document.activeElement && document.activeElement.blur()); true");
  await wait(250);
  await pickDegree('专科（高职）');
  await wait(400);
  console.log('切专科后值', await js(win, "document.querySelector('#onboarding-major').value"));
  await js(win, "document.querySelector('#onboarding-major').focus(); document.querySelector('#onboarding-major').click(); true");
  await wait(420);
  console.log('专科', JSON.stringify(await js(win, panel)));
  await capture(win, 'onb-16-zhuanke-no-tabs');

  app.quit();
});

app.on('window-all-closed', () => app.quit());
