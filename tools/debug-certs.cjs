// 引导页第二步「证书 / 竞赛经历」布局自检
const { app, BrowserWindow } = require('electron');
const path = require('node:path');
const fs = require('node:fs');

const root = path.join(__dirname, '..');
const outDir = path.join(root, 'screenshots');
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const js = (win, s) => win.webContents.executeJavaScript(s);

async function capture(win, name) {
  await js(win, 'new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(() => r(true))))').catch(() => {});
  await wait(380);
  const img = await win.webContents.capturePage();
  fs.writeFileSync(path.join(outDir, `${name}.png`), img.toPNG());
  console.log('saved', name);
}

const type = (sel, text) => `
  (() => {
    const el = document.querySelector(${JSON.stringify(sel)});
    if (!el) return false;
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

  // 第一步：学校 + 层次 + 专业
  await js(win, type('#onboarding-school', '南京邮电'));
  await wait(350);
  await js(win, `(() => { const r = document.querySelector('#onboarding-school').closest('.combo'); [...r.querySelectorAll('.combo-option')].find((b) => b.textContent.includes('南京邮电大学'))?.click(); return true; })()`);
  await wait(280);
  await js(win, `(() => { const f = [...document.querySelectorAll('.field')].find((el) => el.textContent.includes('培养层次')); [...f.querySelectorAll('.segmented button')].find((b) => b.textContent.trim() === '本科')?.click(); return true; })()`);
  await wait(320);
  await js(win, type('#onboarding-major', '网络工程'));
  await wait(420);
  await js(win, `(() => { const r = document.querySelector('#onboarding-major').closest('.combo'); [...r.querySelectorAll('.combo-option')].find((b) => b.textContent.includes('网络工程'))?.click(); return true; })()`);
  await wait(300);
  await js(win, `(() => { const el = document.querySelector('#onboarding-major'); el.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true })); el.blur(); return true; })()`);
  await wait(250);
  await js(win, `(() => { const nameInput = [...document.querySelectorAll('.field input')].find((i) => i.placeholder && i.placeholder.includes('林知夏')); if (!nameInput) return false; const setter = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value').set; setter.call(nameInput, '林知夏'); nameInput.dispatchEvent(new Event('input', { bubbles: true })); return true; })()`);
  await wait(300);

  // 下一步
  console.log('next', await js(win, `(() => { const b = [...document.querySelectorAll('.wizard-footer-side button')].pop(); if (b) b.click(); return Boolean(b); })()`));
  await wait(800);

  // 证书 tab
  await js(win, `(() => { const b = [...document.querySelectorAll('.subtabs button')].find((x) => x.textContent.includes('证书')); if (b) b.click(); return Boolean(b); })()`);
  await wait(420);
  await js(win, `(() => { const chips = [...document.querySelectorAll('.quick-chip')]; ['CET-6', '华为 HCIA'].forEach((t) => { const c = chips.find((x) => x.textContent.trim().includes(t)); if (c) c.click(); }); return true; })()`);
  await wait(500);

  const geo = await js(win, `
    (() => {
      const box = (sel) => {
        const el = document.querySelector(sel);
        if (!el) return null;
        const r = el.getBoundingClientRect();
        return { x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.width), h: Math.round(r.height) };
      };
      const sf = document.querySelector('.subform');
      const cs = sf ? getComputedStyle(sf) : null;
      return {
        subform: box('.subform'),
        subformDisplay: cs ? cs.display + ' / ' + cs.gridTemplateColumns : null,
        chips: box('.quick-chip-list'),
        chipsFirst: box('.quick-chip'),
        inlineForm: box('.subform .inline-form'),
        fields: [...document.querySelectorAll('.subform .inline-form .field')].map((f) => {
          const r = f.getBoundingClientRect();
          return { w: Math.round(r.width), h: Math.round(r.height) };
        }),
        addButton: box('.add-square-button'),
        entryList: box('.subform .entry-list'),
        rows: [...document.querySelectorAll('.subform .entry-row')].map((r) => Math.round(r.getBoundingClientRect().width)),
      };
    })();
  `);
  console.log('GEO', JSON.stringify(geo));
  await capture(win, 'onb-17-certs');

  // 竞赛经历 tab
  await js(win, `(() => { const b = [...document.querySelectorAll('.subtabs button')].find((x) => x.textContent.includes('竞赛经历')); if (b) b.click(); return Boolean(b); })()`);
  await wait(420);
  console.log('EXP', JSON.stringify(await js(win, `
    (() => {
      const form = document.querySelector('.subform .inline-form');
      const r = form ? form.getBoundingClientRect() : null;
      return r ? { w: Math.round(r.width), cols: getComputedStyle(form).gridTemplateColumns, fields: form.querySelectorAll('.field').length } : null;
    })();
  `)));
  await capture(win, 'onb-18-exp');

  app.quit();
});

app.on('window-all-closed', () => app.quit());

