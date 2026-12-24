// 抓取教育部「全国高等学校名单」并生成 src/data/universities.json
const fs = require('node:fs');
const path = require('node:path');

const SOURCE = 'http://m.bendibao.com/show1006204.html';
const OUT = path.join(__dirname, '..', 'src', 'data', 'universities.json');

const decode = (text) =>
  text
    .replace(/<[^>]+>/g, '')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#(\d+);/g, (_, code) => String.fromCharCode(Number(code)))
    .replace(/\s+/g, ' ')
    .trim();

async function main() {
  const response = await fetch(SOURCE, { headers: { 'User-Agent': 'Mozilla/5.0' } });
  if (!response.ok) throw new Error(`HTTP ${response.status}`);
  const html = await response.text();

  const rows = html.split(/<tr[\s>]/i).slice(1);
  const provinces = [];
  let current = null;
  let started = false;

  for (const row of rows) {
    const cells = [...row.matchAll(/<td[^>]*>([\s\S]*?)<\/td>/gi)].map((m) => decode(m[1]));
    if (!cells.length) continue;

    if (cells.length === 1) {
      const head = cells[0];
      if (/^[^（）]{2,10}（\d+所）$/.test(head)) {
        current = { name: head.replace(/（\d+所）$/, ''), schools: [] };
        provinces.push(current);
        started = true;
      } else if (started && /成人高等学校/.test(head)) {
        break; // 成人高校名单不需要
      }
      continue;
    }

    if (!current || cells.length < 6) continue;
    const [, name, code, authority, city, level, note = ''] = cells;
    if (!/^\d{4,}$/.test(code)) continue;
    if (level !== '本科' && level !== '专科') continue;
    current.schools.push({
      n: name,
      l: level,
      c: city,
      a: authority,
      ...(note ? { m: note } : {}),
    });
  }

  const total = provinces.reduce((sum, item) => sum + item.schools.length, 0);
  const payload = {
    asOf: '2026-06-17',
    source: '教育部《全国高等学校名单》（普通高等学校部分）',
    sourceUrl: 'http://www.moe.gov.cn/jyb_xxgk/s5743/s5744/202606/t20260618_1441074.html',
    total,
    provinces: provinces.map((item) => ({ n: item.name, s: item.schools })),
  };
  fs.writeFileSync(OUT, JSON.stringify(payload), 'utf8');
  console.log('provinces', provinces.length, 'schools', total, 'bytes', fs.statSync(OUT).size);
  console.log(provinces.map((p) => `${p.name}:${p.schools.length}`).join(' '));
}

main().catch((error) => {
  console.error('failed', error.message);
  process.exit(1);
});
