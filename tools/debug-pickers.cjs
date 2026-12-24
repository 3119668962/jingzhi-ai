// 学校 / 专业 检索下拉自检：联想、级联、面板几何
const { app, BrowserWindow } = require('electron');
const path = require('node:path');
const fs = require('node:fs');

const root = path.join(__dirname, '..');
const outDir = path.join(root, 'screenshots');

const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const js = (win, source) => win.webContents.executeJavaScript(source);

async function capture(win, name) {
  await js(win, 'new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(() => r(true))))').catch(() => {});
  await wait(380);
  const image = await win.webContents.capturePage();
  fs.writeFileSync(path.join(outDir, `${name}.png`), image.toPNG());
  console.log('saved', name);
}

const typeInto = (inputId, text) => `
  (() => {
    const el = document.querySelector(${JSON.stringify(inputId)});
    if (!el) return 'no-input';
    el.focus();
    const setter = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value').set;
    setter.call(el, ${JSON.stringify(text)});
    el.dispatchEvent(new Event('input', { bubbles: true }));
    return 'ok';
  })();
`;

const openCombo = (inputId) => `
  (() => {
    const el = document.querySelector(${JSON.stringify(inputId)});
    if (!el) return 'no-input';
    el.focus();
    el.click();
    return el.disabled ? 'disabled' : 'ok';
  })();
`;

const panelInfo = (inputId) => `
  (() => {
    const input = document.querySelector(${JSON.stringify(inputId)});
    const root = input ? input.closest('.combo') : null;
    if (!root) return { error: 'no-root' };
    const panel = root.querySelector('.combo-panel');
    const head = root.querySelector('.combo-panel-head');
    const opts = [...root.querySelectorAll('.combo-option')];
    const groups = [...root.querySelectorAll('.combo-group-head')].map((g) => g.textContent.trim().replace(/\\s+/g, ' '));
    const r = panel ? panel.getBoundingClientRect() : null;
    const pr = root.getBoundingClientRect();
    return {
      open: Boolean(panel),
      control: { x: Math.round(pr.x), y: Math.round(pr.y), w: Math.round(pr.width) },
      panel: r ? { x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.width), h: Math.round(r.height), bottom: Math.round(r.bottom) } : null,
      viewport: { w: window.innerWidth, h: window.innerHeight },
      head: head ? head.textContent.trim().replace(/\\s+/g, ' ') : '',
      count: opts.length,
      groups: groups.slice(0, 6),
      samples: opts.slice(0, 8).map((o) => o.textContent.trim().replace(/\\s+/g, ' ')),
    };
  })();
`;

const clickOption = (inputId, name) => `
  (() => {
    const input = document.querySelector(${JSON.stringify(inputId)});
    const root = input ? input.closest('.combo') : null;
    const btn = root && [...root.querySelectorAll('.combo-option')].find((b) => b.textContent.includes(${JSON.stringify(name)}));
    if (btn) btn.click();
    return Boolean(btn);
  })();
`;

const pickDegree = (label) => `
  (() => {
    const field = [...document.querySelectorAll('.field')].find((el) => el.textContent.includes('培养层次'));
    const btn = field ? [...field.querySelectorAll('.segmented button')].find((b) => b.textContent.trim() === ${JSON.stringify(label)}) : null;
    if (btn) btn.click();
    return Boolean(btn);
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

  // 1. 学校联想
  console.log('type-school', await js(win, typeInto('#onboarding-school', '南京邮电')));
  await wait(520);
  console.log('school-panel', JSON.stringify(await js(win, panelInfo('#onboarding-school'))));
  await capture(win, 'onb-05-school-search');
  console.log('pick-school', await js(win, clickOption('#onboarding-school', '南京邮电大学')));
  await wait(320);
  console.log('school-value', await js(win, "document.querySelector('#onboarding-school').value"));

  // 2. 未选学历：专业应禁用
  console.log('major-before-degree', JSON.stringify(await js(win, `
    (() => {
      const el = document.querySelector('#onboarding-major');
      return { disabled: el.disabled, placeholder: el.placeholder };
    })();
  `)));

  // 3. 本科目录
  console.log('pick-本科', await js(win, pickDegree('本科')));
  await wait(340);
  console.log('open-major', await js(win, openCombo('#onboarding-major')));
  await wait(340);
  console.log('major-panel-本科', JSON.stringify(await js(win, panelInfo('#onboarding-major'))));
  await capture(win, 'onb-06-major-benke');

  await js(win, typeInto('#onboarding-major', '计算机'));
  await wait(460);
  console.log('major-search-本科', JSON.stringify(await js(win, panelInfo('#onboarding-major'))));
  await capture(win, 'onb-07-major-benke-search');
  console.log('pick-major-本科', await js(win, clickOption('#onboarding-major', '计算机科学与技术')));
  await wait(300);
  console.log('major-value', await js(win, "document.querySelector('#onboarding-major').value"));

  // 4. 切到专科：专业清空 + 目录换成高职
  console.log('pick-专科', await js(win, pickDegree('专科（高职）')));
  await wait(380);
  console.log('major-value-after-degree', await js(win, "document.querySelector('#onboarding-major').value"));
  console.log('error-text', await js(win, "(document.querySelector('.form-error, .wizard-error, [role=alert]') || {}).textContent || null"));
  console.log('open-major-zk', await js(win, openCombo('#onboarding-major')));
  await wait(380);
  console.log('major-panel-专科', JSON.stringify(await js(win, panelInfo('#onboarding-major'))));
  await capture(win, 'onb-08-major-zhuanke');

  await js(win, typeInto('#onboarding-major', '网络'));
  await wait(460);
  console.log('major-search-专科', JSON.stringify(await js(win, panelInfo('#onboarding-major'))));
  await capture(win, 'onb-09-major-zhuanke-search');

  // 5. 收起看整体布局
  await js(win, "(document.activeElement && document.activeElement.blur()); true");
  await wait(260);
  console.log('panel-after-blur', await js(win, "Boolean(document.querySelector('#onboarding-major').closest('.combo').querySelector('.combo-panel'))"));
  await wait(340);
  await capture(win, 'onb-10-layout');

  app.quit();
});

app.on('window-all-closed', () => app.quit());

