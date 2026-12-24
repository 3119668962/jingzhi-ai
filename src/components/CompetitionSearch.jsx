import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  CornerDownLeft,
  Library,
  Search,
  Sparkles,
  TrendingUp,
  X,
} from 'lucide-react';
import { CategoryIcon } from './ui';
import { CATEGORY_META } from '../data/competitions';

const HOT_KEYWORDS = ['数学建模', '蓝桥杯', '电子设计', '互联网+', '机器人', '创新创业', '人工智能'];
const RESULT_LIMIT = 8;

const CATEGORY_LIST = Object.entries(CATEGORY_META).map(([id, meta]) => ({ id, ...meta }));

function normalize(value) {
  return String(value ?? '').toLowerCase();
}

function buildIndex(item) {
  return {
    name: normalize(item.name),
    short: normalize(item.short || item.abbr),
    tags: normalize((item.tags || []).join(' ')),
    organizer: normalize(item.organizer),
    category: normalize(item.categoryMeta?.label),
    fields: normalize(item.fieldsText),
    intro: normalize(`${item.intro || ''} ${item.description || ''}`),
    season: normalize(item.season),
  };
}

function scoreItem(index, query) {
  if (!query) return 1;
  let score = 0;
  if (index.name.startsWith(query)) score = 120;
  else if (index.name.includes(query)) score = 104;
  else if (index.short && index.short.includes(query)) score = 92;
  else if (index.tags.includes(query)) score = 78;
  else if (index.category.includes(query)) score = 66;
  else if (index.fields.includes(query)) score = 58;
  else if (index.organizer.includes(query)) score = 52;
  else if (index.intro.includes(query)) score = 34;
  else if (index.season.includes(query)) score = 24;
  return score;
}

function Highlight({ text, query }) {
  const source = String(text ?? '');
  const keyword = String(query || '').trim();
  if (!keyword) return source;
  const lowerSource = source.toLowerCase();
  const lowerKeyword = keyword.toLowerCase();
  const parts = [];
  let cursor = 0;
  let hit = lowerSource.indexOf(lowerKeyword);
  let guard = 0;
  while (hit !== -1 && guard < 12) {
    if (hit > cursor) parts.push(source.slice(cursor, hit));
    parts.push(<mark key={`${hit}-${guard}`}>{source.slice(hit, hit + keyword.length)}</mark>);
    cursor = hit + keyword.length;
    hit = lowerSource.indexOf(lowerKeyword, cursor);
    guard += 1;
  }
  if (cursor < source.length) parts.push(source.slice(cursor));
  return parts.length ? parts : source;
}

export default function CompetitionSearch({
  evaluations = [],
  favorites = [],
  focusToken = 0,
  categoryCounts = {},
  customCount = 0,
  onOpenCompetition,
  onNavigate,
}) {
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState('all');
  const [activeIndex, setActiveIndex] = useState(0);
  const inputRef = useRef(null);

  useEffect(() => {
    if (!focusToken) return;
    inputRef.current?.focus();
    inputRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }, [focusToken]);

  const indexed = useMemo(
    () => evaluations.map((item) => ({ item, index: buildIndex(item) })),
    [evaluations],
  );

  const total = evaluations.length;

  const scoredResults = useMemo(() => {
    const keyword = normalize(query.trim());
    return indexed
      .filter(({ item }) => category === 'all' || item.category === category)
      .map(({ item, index }) => ({
        item,
        relevance: scoreItem(index, keyword),
      }))
      .filter((row) => row.relevance > 0)
      .sort((a, b) => b.relevance - a.relevance || b.item.total - a.item.total);
  }, [indexed, query, category]);

  const isSearching = Boolean(query.trim()) || category !== 'all';
  const results = isSearching ? scoredResults.slice(0, RESULT_LIMIT) : [];
  const totalHits = scoredResults.length;

  useEffect(() => {
    setActiveIndex(0);
  }, [query, category]);

  const openItem = (item) => {
    onOpenCompetition?.(item);
  };

  const handleKeyDown = (event) => {
    if (event.key === 'ArrowDown') {
      event.preventDefault();
      if (!results.length) return;
      setActiveIndex((index) => (index + 1) % results.length);
    } else if (event.key === 'ArrowUp') {
      event.preventDefault();
      if (!results.length) return;
      setActiveIndex((index) => (index - 1 + results.length) % results.length);
    } else if (event.key === 'Enter') {
      const target = results[activeIndex]?.item || results[0]?.item;
      if (target) {
        event.preventDefault();
        openItem(target);
      }
    } else if (event.key === 'Escape') {
      if (query) setQuery('');
      else inputRef.current?.blur();
    }
  };

  const applyKeyword = (keyword) => {
    setQuery(keyword);
    inputRef.current?.focus();
  };

  return (
    <section className="panel workbench-search">
      <div className="workbench-search-head">
        <div className="workbench-search-copy">
          <span className="section-eyebrow">SEARCH · 已收录赛事库</span>
          <h2>搜索你想参加的竞赛</h2>
          <p>
            输入赛事名称、简称、主办方或能力关键词，即可在 {total} 项已收录赛事中快速定位
            {customCount > 0 ? `（含你添加的 ${customCount} 项）` : ''}。
          </p>
        </div>
        <div className="workbench-search-meta">
          <span className="search-count-pill">
            <Library size={13} />
            {total} 项已收录
          </span>
          <span className="search-kbd-hint">
            <kbd>Ctrl</kbd>
            <kbd>K</kbd>
          </span>
        </div>
      </div>

      <div className={`search-field ${query ? 'has-value' : ''}`}>
        <Search size={18} className="search-field-icon" />
        <input
          id="workbench-search-input"
          ref={inputRef}
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          onKeyDown={handleKeyDown}
          placeholder="试试「数学建模」「蓝桥杯」「机器人」「创新创业」…"
          aria-label="搜索已收录的竞赛"
        />
        {query ? (
          <button type="button" className="search-field-clear" onClick={() => setQuery('')} aria-label="清空搜索">
            <X size={15} />
          </button>
        ) : (
          <span className="search-field-tip">支持名称 / 简称 / 主办方 / 标签</span>
        )}
      </div>

      <div className="search-category-row">
        <button
          type="button"
          className={`search-chip ${category === 'all' ? 'is-active' : ''}`}
          onClick={() => setCategory('all')}
        >
          全部类别
          <span>{total}</span>
        </button>
        {CATEGORY_LIST.map((meta) => {
          const count = categoryCounts[meta.id] ?? evaluations.filter((item) => item.category === meta.id).length;
          if (!count) return null;
          return (
            <button
              type="button"
              key={meta.id}
              className={`search-chip ${category === meta.id ? 'is-active' : ''}`}
              onClick={() => setCategory(category === meta.id ? 'all' : meta.id)}
              style={category === meta.id ? { borderColor: meta.accent, color: meta.accent, background: meta.soft } : undefined}
            >
              <i style={{ background: meta.accent }} />
              {meta.short || meta.label}
            </button>
          );
        })}
      </div>

      {isSearching ? (
        <div className="search-results">
          <div className="search-results-head">
            <span>
              {totalHits ? `找到 ${totalHits} 项赛事` : '没有找到匹配的赛事'}
              {query ? ` · 关键词「${query.trim()}」` : ''}
            </span>
            {totalHits > RESULT_LIMIT && (
              <button type="button" className="text-link" onClick={() => onNavigate?.('directory')}>
                到竞赛库筛选全部
                <ArrowRight size={14} />
              </button>
            )}
          </div>

          {results.length ? (
            <>
              <ul className="search-hit-list">
                {results.map(({ item }, index) => (
                  <li key={item.id}>
                    <button
                      type="button"
                      className={`search-hit ${index === activeIndex ? 'is-active' : ''}`}
                      onMouseEnter={() => setActiveIndex(index)}
                      onClick={() => openItem(item)}
                      style={{ '--hit-accent': item.categoryMeta.accent, '--hit-soft': item.categoryMeta.soft }}
                    >
                      <span className="search-hit-icon">
                        <CategoryIcon category={item.category} size={19} />
                      </span>
                      <span className="search-hit-main">
                        <span className="search-hit-badges">
                          <em>{item.categoryMeta.label}</em>
                          {item.isCustom && <em className="is-custom">自定义</em>}
                          {favorites.includes(item.id) && <em className="is-favorite">已收藏</em>}
                        </span>
                        <strong><Highlight text={item.name} query={query} /></strong>
                        <small>
                          {item.short} · {item.organizer}
                        </small>
                      </span>
                      <span className="search-hit-side">
                        <span className="search-hit-score">R {Math.round(item.total)}</span>
                        <span className="search-hit-window">{item.season.split(' · ')[0]}</span>
                      </span>
                      <CornerDownLeft size={14} className="search-hit-enter" />
                    </button>
                  </li>
                ))}
              </ul>
              <p className="search-hint-line">
                <kbd>↑</kbd>
                <kbd>↓</kbd>
                选择 · <kbd>Enter</kbd> 打开匹配报告 · <kbd>Esc</kbd> 清空
              </p>
            </>
          ) : (
            <div className="search-empty">
              <span><Search size={20} /></span>
              <div>
                <strong>没有匹配的赛事</strong>
                <p>换个关键词再试，或直接在竞赛库中添加你发现的赛事，让它参与后续匹配。</p>
              </div>
              <button type="button" className="btn btn-outline btn-small" onClick={() => onNavigate?.('directory')}>
                去竞赛库
                <ArrowRight size={14} />
              </button>
            </div>
          )}
        </div>
      ) : (
        <div className="search-idle">
          <div className="search-idle-block">
            <span className="search-idle-label">
              <TrendingUp size={14} />
              热门搜索
            </span>
            <div className="search-keyword-row">
              {HOT_KEYWORDS.map((keyword) => (
                <button type="button" key={keyword} className="keyword-chip" onClick={() => applyKeyword(keyword)}>
                  {keyword}
                </button>
              ))}
            </div>
          </div>
          <div className="search-idle-divider" />
          <div className="search-idle-block">
            <span className="search-idle-label">
              <Sparkles size={14} />
              也可以直接按类别逛
            </span>
            <p className="search-idle-note">点击上方类别标签，工作台会立即列出该方向下与你画像匹配度最高的赛事。</p>
          </div>
        </div>
      )}
    </section>
  );
}
