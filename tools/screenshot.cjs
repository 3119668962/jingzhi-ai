// 3.0 界面自检截图脚本：用 Electron 以桌面尺寸渲染 dist，输出各页面截图
const { app, BrowserWindow } = require('electron');
const path = require('node:path');
const fs = require('node:fs');

const root = path.join(__dirname, '..');
const outDir = path.join(root, 'screenshots');

const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function js(win, source) {
  return win.webContents.executeJavaScript(source);
}

async function capture(win, name) {
  await js(win, 'new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(() => r(true))))').catch(() => {});
  await wait(450);
  const image = await win.webContents.capturePage();
  fs.writeFileSync(path.join(outDir, `${name}.png`), image.toPNG());
  console.log('saved', name);
}

async function waitFor(win, expression, timeout = 10000) {
  const start = Date.now();
  while (Date.now() - start < timeout) {
    const ok = await js(win, `Boolean(${expression})`).catch(() => false);
    if (ok) return true;
    await wait(200);
  }
  console.warn('timeout waiting for', expression);
  return false;
}

async function clickNav(win, label) {
  await js(win, `
    (() => {
      const scroller = document.scrollingElement;
      scroller.scrollLeft = 0;
      scroller.scrollTop = 0;
      const target = [...document.querySelectorAll('.nav-item')].find((item) => item.textContent.includes(${JSON.stringify(label)}));
      if (target) target.click();
      return Boolean(target);
    })();
  `);
  await wait(800);
  await js(win, 'document.scrollingElement.scrollTop = 0; true');
}

async function scrollTo(win, selector) {
  await js(win, `
    (() => {
      const el = document.querySelector(${JSON.stringify(selector)});
      if (el) el.scrollIntoView({ block: 'center' });
      return Boolean(el);
    })();
  `);
  await wait(700);
}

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
  await waitFor(win, 'document.querySelector(".onboarding-shell, .page")');
  await wait(600);
  await js(win, `
    (() => {
      const button = [...document.querySelectorAll('button')].find((item) => item.textContent.includes('载入示例画像'));
      if (button) button.click();
      return Boolean(button);
    })();
  `);
  await waitFor(win, 'document.querySelector("#workbench-search-input")');
  await wait(1100);
  await capture(win, '01-dashboard-top');

  await js(win, 'window.scrollTo(0, document.body.scrollHeight); true');
  await wait(700);
  await capture(win, '02-dashboard-bottom');

  await js(win, "window.scrollTo(0, 0); document.querySelector('.workbench-search').scrollIntoView({ block: 'center' }); true");
  await wait(700);
  await capture(win, '03-search-idle');

  await js(win, "document.querySelector('#workbench-search-input').focus(); true");
  win.webContents.insertText('数学');
  await waitFor(win, 'document.querySelector(".search-hit-list")');
  await wait(500);
  await capture(win, '04-search-results');

  await clickNav(win, '竞赛库');
  await capture(win, '05-directory');

  await clickNav(win, '智能推荐');
  await capture(win, '06-discover');

  await clickNav(win, '备赛计划');
  await capture(win, '07-plan');
  await scrollTo(win, '.weekly-plan-section');
  await capture(win, '07b-plan-weekly');

  await clickNav(win, '时间冲突');
  await capture(win, '08-schedule');

  await clickNav(win, '我的画像');
  await capture(win, '09-profile');
  await scrollTo(win, '.profile-skills-layout');
  await capture(win, '09b-profile-skills');
  await scrollTo(win, '.profile-two-column');
  await capture(win, '09c-profile-columns');

  await clickNav(win, '工作台');
  await js(win, "document.querySelector('.recommendation-card').click(); true");
  await waitFor(win, 'document.querySelector(".detail-layout, .detail-page")');
  await wait(700);
  await js(win, 'document.scrollingElement.scrollTop = 0; true');
  await wait(400);
  await capture(win, '10-detail');
  await scrollTo(win, '.info-grid');
  await capture(win, '10b-detail-info');

  await js(win, `
    (() => {
      const target = [...document.querySelectorAll('.nav-item, button')].find((item) => item.textContent.trim() === '设置');
      if (target) target.click();
      return Boolean(target);
    })();
  `);
  await wait(900);
  await capture(win, '11-settings');

  app.quit();
});

app.on('window-all-closed', () => app.quit());
