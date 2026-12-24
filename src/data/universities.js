import data from './universities.json';

export const UNIVERSITY_META = {
  asOf: data.asOf,
  source: data.source,
  sourceUrl: data.sourceUrl,
  total: data.total,
  provinceCount: data.provinces.length,
};

function decode(entry, province) {
  return {
    name: entry.n,
    level: entry.l,
    city: entry.c,
    province,
    authority: entry.a || '',
    note: entry.m || '',
  };
}

export const UNIVERSITIES = data.provinces.flatMap((item) =>
  item.s.map((entry) => decode(entry, item.n)),
);

const BY_PROVINCE = data.provinces.map((item) => ({
  province: item.n,
  schools: item.s.map((entry) => decode(entry, item.n)),
}));

export const UNIVERSITIES_BY_PROVINCE = BY_PROVINCE;

/** 输入部分校名即匹配：前缀命中优先，其次包含命中，同分按省份、校名排序 */
export function searchUniversities(keyword, limit = 40) {
  const text = String(keyword || '').trim().toLowerCase();
  if (!text) {
    return UNIVERSITIES.slice(0, limit);
  }
  const scored = [];
  for (const school of UNIVERSITIES) {
    const name = school.name.toLowerCase();
    let score = 0;
    if (name.startsWith(text)) score = 120;
    else if (name.includes(text)) score = 92;
    else if (school.province.includes(text) || school.city.includes(text)) score = 40;
    if (score > 0) scored.push({ school, score });
  }
  scored.sort(
    (a, b) =>
      b.score - a.score ||
      (a.school.level === b.school.level ? 0 : a.school.level === '本科' ? -1 : 1) ||
      a.school.name.localeCompare(b.school.name, 'zh-CN'),
  );
  return scored.slice(0, limit).map((entry) => entry.school);
}

/** 把结果按省份分组，下拉面板里按省份分区展示 */
export function groupUniversities(items) {
  const buckets = [];
  const index = new Map();
  items.forEach((item) => {
    let bucket = index.get(item.province);
    if (!bucket) {
      bucket = { province: item.province, schools: [] };
      index.set(item.province, bucket);
      buckets.push(bucket);
    }
    bucket.schools.push(item);
  });
  return buckets;
}

export function findUniversity(name) {
  const text = String(name || '').trim();
  if (!text) return null;
  return UNIVERSITIES.find((item) => item.name === text) || null;
}
