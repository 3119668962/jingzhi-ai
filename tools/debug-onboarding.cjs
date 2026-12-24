// 引导页自检：学历-年级联动 + 右上角标题栏安全区
const { app, BrowserWindow } = require('electron');
const path = require('node:path');
const fs = require('node:fs');

const root = path.join(__dirname, '..');
const outDir = path.join(root, 'screenshots');

const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const js = (win, source) => win.webContents.executeJavaScript(source);

async function capture(win, name) {
  await js(win, 'new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(() => r(true))))').catch(() => {});
  await wait(420);
  const image = await win.webContents.capturePage();
  fs.writeFileSync(path.join(outDir, `${name}.png`), image.toPNG());
  console.log('saved', name);
}

const gradesOf = `
  (() => {
    const field = [...document.querySelectorAll('.field')].find((el) => el.textContent.includes('当前年级'));
    if (!field) return null;
    return [...field.querySelectorAll('.chip-select button')].map((b) => b.textContent.trim());
  })();
`;

const geometry = `
  (() => {
    const rect = (el) => {
      if (!el) return null;
      const r = el.getBoundingClientRect();
      return { x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.width), h: Math.round(r.height) };
    };
    const demo = document.querySelector('.demo-button');
    return {
      viewport: { w: window.innerWidth, h: window.innerHeight },
      toolbar: rect(document.querySelector('.onboarding-toolbar')),
      demo: rect(demo),
      wizard: rect(document.querySelector('.wizard')),
      mainScroll: (() => {
        const el = document.querySelector('.onboarding-main');
        return el ? { scrollH: el.scrollHeight, clientH: el.clientHeight, overflowY: getComputedStyle(el).overflowY } : null;
      })(),
      docScroll: document.scrollingElement.scrollHeight,
      // 系统标题栏按钮保留区（右上角 44 x 158）是否被交互元素侵入
      captionZoneHit: (() => {
        const hit = [];
        document.querySelectorAll('button, input, a, select, textarea').forEach((el) => {
          const r = el.getBoundingClientRect();
          if (r.width === 0 || r.height === 0) return;
          const inX = r.right > window.innerWidth - 158 && r.left < window.innerWidth;
          const inY = r.top < 44 && r.bottom > 0;
          if (inX && inY) hit.push(el.tagName + '.' + String(el.className).slice(0, 40));
        });
        return hit;
      })(),
    };
  })();
`;

const pickDegree = (label) => `
  (() => {
    const field = [...document.querySelectorAll('.field')].find((el) => el.textContent.includes('培养层次'));
    const btn = field ? [...field.querySelectorAll('button')].find((b) => b.textContent.trim() === ${JSON.stringify(label)}) : null;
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
  await wait(1200);

  console.log('grades@本科', await js(win, gradesOf));
  console.log('geom', JSON.stringify(await js(win, geometry), null, 1));
  await capture(win, 'onb-01-default');

  await js(win, pickDegree('硕士'));
  await wait(350);
  console.log('grades@硕士', await js(win, gradesOf));
  await capture(win, 'onb-02-master');

  await js(win, pickDegree('博士'));
  await wait(350);
  console.log('grades@博士', await js(win, gradesOf));
  await capture(win, 'onb-03-phd');

  await js(win, pickDegree('专科（高职）'));
  await wait(350);
  console.log('grades@专科', await js(win, gradesOf));

  await js(win, pickDegree('本科'));
  await wait(300);
  console.log('grades@本科-again', await js(win, gradesOf));

  await js(win, "document.querySelector('.onboarding-main').scrollTop = 520; true");
  await wait(500);
  console.log('geom-scrolled', JSON.stringify(await js(win, geometry), null, 1));
  await capture(win, 'onb-04-scrolled');

  app.quit();
});

app.on('window-all-closed', () => app.quit());
