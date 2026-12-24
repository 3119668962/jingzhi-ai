import catalog from './major-catalog.json';

// 教育部专业目录：
// 本科按「学科门类 → 专业类 → 专业」，高职专科 / 职业本科按「专业大类 → 专业类 → 专业」
const BENKE_TREE = catalog.benke.map((item) => ({
  code: item.code,
  name: item.name,
  kind: '学科门类',
  categories: item.categories,
}));

const ZHUANKE_TREE = catalog.zhuanke.map((item) => ({
  code: item.code,
  name: item.name,
  kind: '专业大类',
  categories: item.categories,
}));

// 本科层次职业教育（职业本科）：与普通本科同属本科层次，但走职教目录
const ZHIBEN_TREE = catalog.zhiben.map((item) => ({
  code: item.code,
  name: item.name,
  kind: '专业大类',
  categories: item.categories,
}));

export const MAJOR_CATALOG_SOURCE = catalog.sources;

export const MAJOR_TRACKS = {
  benke: { id: 'benke', label: '普通本科', groupLabel: '学科门类' },
  zhiben: { id: 'zhiben', label: '职业本科', groupLabel: '专业大类' },
};

export const DEFAULT_TRACK = 'benke';

export const DEGREE_MAJOR_HINT = {
  本科: '普通本科按《普通高等学校本科专业目录（2025 年）》检索，职业本科按《职业教育专业目录》本科部分检索',
  '专科（高职）': '按《职业教育专业目录》高等职业教育专科的 19 个专业大类检索',
  硕士: '研究生阶段多按一级学科招生，这里沿用本科专业名，便于和竞赛门槛对齐',
  博士: '研究生阶段多按一级学科招生，这里沿用本科专业名，便于和竞赛门槛对齐',
};

const TREE_CACHE = new Map();
const LIST_CACHE = new Map();

/** 本科层次（含职业本科）才有两条目录可切换 */
export function tracksOf(degree) {
  return degree === '本科' ? ['benke', 'zhiben'] : [];
}

export function getMajorTree(degree, track = DEFAULT_TRACK) {
  if (degree === '专科（高职）') return ZHUANKE_TREE;
  if (track === 'zhiben') return ZHIBEN_TREE;
  return BENKE_TREE;
}

function flatten(degree, track = DEFAULT_TRACK) {
  const key = `${degree}::${track}`;
  if (LIST_CACHE.has(key)) return LIST_CACHE.get(key);
  const list = [];
  getMajorTree(degree, track).forEach((group) => {
    group.categories.forEach((category) => {
      category.majors.forEach((major) => {
        list.push({
          name: major.name,
          code: major.code,
          note: major.note || '',
          group: group.name,
          category: category.name,
          degree,
          track,
        });
      });
    });
  });
  LIST_CACHE.set(key, list);
  return list;
}

export function listMajors(degree, track = DEFAULT_TRACK) {
  return flatten(degree, track);
}

export function majorCount(degree, track = DEFAULT_TRACK) {
  return flatten(degree, track).length;
}

export function findMajor(degree, name, track = DEFAULT_TRACK) {
  const text = String(name || '').trim();
  if (!text) return null;
  return flatten(degree, track).find((item) => item.name === text) || null;
}

/** 本科跨两条目录查：普通本科没命中时再查职业本科 */
export function findMajorAnyTrack(degree, name) {
  return findMajor(degree, name) || (tracksOf(degree).length ? findMajor(degree, name, 'zhiben') : null);
}

/** 关键词检索：专业名 > 专业代码 > 专业类 > 门类，命中越靠前分越高 */
export function searchMajors(degree, keyword, limit = 60, track = DEFAULT_TRACK) {
  const list = flatten(degree, track);
  const text = String(keyword || '').trim().toLowerCase();
  if (!text) return list.slice(0, limit);

  const scored = [];
  for (const item of list) {
    const name = item.name.toLowerCase();
    let score = 0;
    if (name.startsWith(text)) score = 120;
    else if (name.includes(text)) score = 96;
    else if (item.code.startsWith(text)) score = 88;
    else if (item.category.toLowerCase().includes(text)) score = 62;
    else if (item.group.toLowerCase().includes(text)) score = 48;
    else if (item.note.toLowerCase().includes(text)) score = 30;
    if (score > 0) scored.push({ item, score });
  }
  scored.sort((a, b) => b.score - a.score || a.item.name.localeCompare(b.item.name, 'zh-CN'));
  return scored.slice(0, limit).map((entry) => entry.item);
}

/** 把检索结果按门类 / 专业类分组，供下拉面板分区展示 */
export function groupMajors(degree, items, track = DEFAULT_TRACK) {
  const tree = getMajorTree(degree, track);
  const buckets = [];
  items.forEach((item) => {
    const group = tree.find((entry) => entry.name === item.group);
    const category = group?.categories.find((entry) => entry.name === item.category);
    const key = `${group?.code}-${category?.code}`;
    let bucket = buckets.find((entry) => entry.key === key);
    if (!bucket) {
      bucket = {
        key,
        groupName: group?.name || item.group,
        categoryName: category?.name || item.category,
        majors: [],
      };
      buckets.push(bucket);
    }
    bucket.majors.push(item);
  });
  return buckets;
}

export function describeMajor(degree, name, track = DEFAULT_TRACK) {
  const hit = findMajor(degree, name, track);
  if (!hit) return '';
  return `${hit.group} · ${hit.category}`;
}

export function degreeCatalogMeta(degree, track = DEFAULT_TRACK) {
  const tree = getMajorTree(degree, track);
  const categories = tree.reduce((sum, group) => sum + group.categories.length, 0);
  return {
    track,
    tracks: tracksOf(degree).map((id) => ({
      id,
      label: MAJOR_TRACKS[id].label,
      count: flatten(degree, id).length,
    })),
    groups: tree.length,
    groupLabel: tree === ZHUANKE_TREE || tree === ZHIBEN_TREE ? '专业大类' : '学科门类',
    categories,
    majors: flatten(degree, track).length,
    totalMajors: tracksOf(degree).length
      ? tracksOf(degree).reduce((sum, id) => sum + flatten(degree, id).length, 0)
      : flatten(degree, track).length,
    sources: catalog.sources,
  };
}

export const MAJOR_TREE_CACHE = TREE_CACHE;
