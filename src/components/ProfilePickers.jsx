import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ChevronDown, GraduationCap, MapPin, Search, School, X } from 'lucide-react';
import { degreeCatalogMeta, findMajor, groupMajors, searchMajors } from '../data/majors';
import { UNIVERSITY_META, groupUniversities, searchUniversities } from '../data/universities';

function useOutsideClose(ref, open, close) {
  useEffect(() => {
    if (!open) return undefined;
    const onDown = (event) => {
      if (!ref.current || ref.current.contains(event.target)) return;
      close();
    };
    // 焦点移出（Tab 走开、窗口失焦）时收起，避免面板长期悬在页面上
    const onFocusOut = (event) => {
      if (!ref.current) return;
      const next = event.relatedTarget;
      if (next && ref.current.contains(next)) return;
      close();
    };
    document.addEventListener('mousedown', onDown);
    document.addEventListener('focusout', onFocusOut);
    return () => {
      document.removeEventListener('mousedown', onDown);
      document.removeEventListener('focusout', onFocusOut);
    };
  }, [open, close]);
}

/** 面板下方空间不足时向上展开，避免被窗口底部裁掉 */
function useFlipUp(ref, open) {
  const [up, setUp] = useState(false);
  useEffect(() => {
    if (!open || !ref.current) {
      setUp(false);
      return;
    }
    const rect = ref.current.getBoundingClientRect();
    const below = window.innerHeight - rect.bottom;
    const above = rect.top;
    setUp(below < 320 && above > below);
  }, [open, ref]);
  return up;
}

export function Highlight({ text, keyword }) {
  const word = String(keyword || '').trim();
  if (!word) return text;
  const index = text.toLowerCase().indexOf(word.toLowerCase());
  if (index < 0) return text;
  return (
    <>
      {text.slice(0, index)}
      <mark>{text.slice(index, index + word.length)}</mark>
      {text.slice(index + word.length)}
    </>
  );
}

export function MajorPicker({
  degree,
  value,
  onChange,
  id = 'major-picker',
  placeholder,
  disabled = false,
}) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState(value || '');
  const [active, setActive] = useState(0);
  // 本科有两条目录：普通本科 / 职业本科
  const [track, setTrack] = useState('benke');
  const rootRef = useRef(null);
  const inputRef = useRef(null);

  useEffect(() => {
    setQuery(value || '');
  }, [value]);

  useEffect(() => {
    setQuery('');
    setTrack('benke');
  }, [degree]);

  const close = () => {
    setOpen(false);
    setQuery(value || '');
  };
  useOutsideClose(rootRef, open, close);

  // 已选专业属于职业本科目录时，打开面板自动落到对应目录
  useEffect(() => {
    if (!open || !degree || !value) return;
    if (findMajor(degree, value, track)) return;
    if (findMajor(degree, value, 'zhiben')) setTrack('zhiben');
  }, [open, degree, value, track]);

  const up = useFlipUp(rootRef, open);
  const meta = useMemo(() => degreeCatalogMeta(degree, track), [degree, track]);
  const results = useMemo(
    () => (degree ? searchMajors(degree, query, 60, track) : []),
    [degree, query, track],
  );
  const buckets = useMemo(
    () => (degree ? groupMajors(degree, results, track) : []),
    [degree, results, track],
  );
  const flat = useMemo(() => buckets.flatMap((bucket) => bucket.majors), [buckets]);

  useEffect(() => {
    setActive(0);
  }, [query, degree]);

  const pick = (item) => {
    onChange?.(item.name);
    setQuery(item.name);
    setOpen(false);
  };

  const useCustom = () => {
    const word = query.trim();
    if (!word) return;
    onChange?.(word);
    setOpen(false);
  };

  const handleKeyDown = (event) => {
    if (event.key === 'ArrowDown') {
      event.preventDefault();
      if (!open) setOpen(true);
      setActive((index) => Math.min(index + 1, Math.max(flat.length - 1, 0)));
    } else if (event.key === 'ArrowUp') {
      event.preventDefault();
      setActive((index) => Math.max(index - 1, 0));
    } else if (event.key === 'Enter') {
      if (open && flat[active]) {
        event.preventDefault();
        pick(flat[active]);
      } else if (query.trim()) {
        event.preventDefault();
        useCustom();
      }
    } else if (event.key === 'Escape') {
      close();
    } else if (event.key === 'Tab') {
      setOpen(false);
    }
  };

  let cursor = -1;
  const canPick = !disabled && !!degree;

  return (
    <div className={`combo ${open ? 'is-open' : ''} ${up ? 'is-up' : ''} ${disabled ? 'is-disabled' : ''}`} ref={rootRef}>
      <div
        className="combo-control"
        onClick={() => {
          if (disabled) return;
          setOpen(true);
          inputRef.current?.focus();
        }}
      >
        <GraduationCap size={15} className="combo-icon" />
        <input
          id={id}
          ref={inputRef}
          value={query}
          disabled={disabled}
          placeholder={disabled ? '请先选择培养层次' : placeholder || '搜索或选择专业'}
          onChange={(event) => {
            setQuery(event.target.value);
            setOpen(true);
          }}
          onFocus={(event) => {
            if (disabled) return;
            setOpen(true);
            event.target.select();
          }}
          onKeyDown={handleKeyDown}
          autoComplete="off"
          spellCheck={false}
        />
        {!!query && !disabled && (
          <button
            type="button"
            className="combo-clear"
            aria-label="清除"
            onClick={(event) => {
              event.stopPropagation();
              onChange?.('');
              setQuery('');
              setOpen(true);
              inputRef.current?.focus();
            }}
          >
            <X size={13} />
          </button>
        )}
        <ChevronDown size={14} className="combo-arrow" />
      </div>

      {open && canPick && (
        <div className="combo-panel" role="listbox">
          <div className="combo-panel-head">
            <span>
              {meta.groupLabel} {meta.groups} · 专业类 {meta.categories} · 专业 {meta.majors}
            </span>
            <em>{query ? `${results.length} 条匹配` : '输入关键词缩小范围'}</em>
          </div>
          {meta.tracks.length > 1 && (
            <div className="combo-tabs" role="tablist">
              {meta.tracks.map((entry) => (
                <button
                  type="button"
                  key={entry.id}
                  role="tab"
                  aria-selected={track === entry.id}
                  className={`combo-tab ${track === entry.id ? 'is-on' : ''}`}
                  onClick={() => {
                    setTrack(entry.id);
                    setQuery('');
                    setActive(0);
                    inputRef.current?.focus();
                  }}
                >
                  {entry.label}
                  <span>{entry.count}</span>
                </button>
              ))}
            </div>
          )}
          <div className="combo-scroll">
            {buckets.map((bucket) => (
              <div className="combo-group" key={bucket.key}>
                <div className="combo-group-head">
                  <strong>{bucket.groupName}</strong>
                  <span>{bucket.categoryName}</span>
                </div>
                {bucket.majors.map((item) => {
                  cursor += 1;
                  const index = cursor;
                  return (
                    <button
                      type="button"
                      key={`${item.code}-${item.name}`}
                      role="option"
                      aria-selected={item.name === value}
                      className={`combo-option ${index === active ? 'is-active' : ''} ${item.name === value ? 'is-selected' : ''}`}
                      onMouseEnter={() => setActive(index)}
                      onClick={() => pick(item)}
                      title={item.note || `${item.group} · ${item.category}`}
                    >
                      <span className="combo-option-main">
                        <Highlight text={item.name} keyword={query} />
                      </span>
                      <span className="combo-option-code">{item.code}</span>
                    </button>
                  );
                })}
              </div>
            ))}
            {!results.length && (
              <>
                <div className="combo-empty">
                  <Search size={16} />
                  <span>没有匹配的专业，试试更短的关键词，或确认培养层次是否正确。</span>
                </div>
                {!!query.trim() && (
                  <button type="button" className="combo-custom" onClick={useCustom}>
                    <span>仍使用自定义专业「{query.trim()}」</span>
                  </button>
                )}
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

export function SchoolPicker({ value, onChange, id = 'school-picker', placeholder = '输入校名，如：南京邮电' }) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState(value || '');
  const [active, setActive] = useState(0);
  const rootRef = useRef(null);
  const inputRef = useRef(null);

  useEffect(() => {
    setQuery(value || '');
  }, [value]);

  const close = () => {
    setOpen(false);
    setQuery(value || '');
  };
  useOutsideClose(rootRef, open, close);

  const up = useFlipUp(rootRef, open);
  const results = useMemo(() => searchUniversities(query, 40), [query]);
  const buckets = useMemo(() => groupUniversities(results), [results]);
  const flat = useMemo(() => buckets.flatMap((bucket) => bucket.schools), [buckets]);

  useEffect(() => {
    setActive(0);
  }, [query]);

  const pick = (item) => {
    onChange?.(item.name);
    setQuery(item.name);
    setOpen(false);
  };

  const handleKeyDown = (event) => {
    if (event.key === 'ArrowDown') {
      event.preventDefault();
      if (!open) setOpen(true);
      setActive((index) => Math.min(index + 1, Math.max(flat.length - 1, 0)));
    } else if (event.key === 'ArrowUp') {
      event.preventDefault();
      setActive((index) => Math.max(index - 1, 0));
    } else if (event.key === 'Enter') {
      if (open && flat[active]) {
        event.preventDefault();
        pick(flat[active]);
      } else if (query.trim()) {
        event.preventDefault();
        onChange?.(query.trim());
        setOpen(false);
      }
    } else if (event.key === 'Escape') {
      close();
    } else if (event.key === 'Tab') {
      setOpen(false);
    }
  };

  let cursor = -1;

  return (
    <div className={`combo ${open ? 'is-open' : ''} ${up ? 'is-up' : ''}`} ref={rootRef}>
      <div
        className="combo-control"
        onClick={() => {
          setOpen(true);
          inputRef.current?.focus();
        }}
      >
        <School size={15} className="combo-icon" />
        <input
          id={id}
          ref={inputRef}
          value={query}
          placeholder={placeholder}
          onChange={(event) => {
            const next = event.target.value;
            setQuery(next);
            setOpen(true);
            onChange?.(next);
          }}
          onFocus={(event) => {
            setOpen(true);
            event.target.select();
          }}
          onKeyDown={handleKeyDown}
          autoComplete="off"
          spellCheck={false}
        />
        {!!query && (
          <button
            type="button"
            className="combo-clear"
            aria-label="清除"
            onClick={(event) => {
              event.stopPropagation();
              onChange?.('');
              setQuery('');
              setOpen(true);
              inputRef.current?.focus();
            }}
          >
            <X size={13} />
          </button>
        )}
        <ChevronDown size={14} className="combo-arrow" />
      </div>

      {open && (
        <div className="combo-panel" role="listbox">
          <div className="combo-panel-head">
            <span>
              31 个省市区 · {UNIVERSITY_META.total} 所高校（教育部 {UNIVERSITY_META.asOf} 名单）
            </span>
            <em>{query ? `${results.length} 条匹配` : '输入校名前几个字即可匹配'}</em>
          </div>
          <div className="combo-scroll">
            {buckets.map((bucket) => (
              <div className="combo-group" key={bucket.province}>
                <div className="combo-group-head">
                  <strong>{bucket.province}</strong>
                  <span>{bucket.schools.length} 所</span>
                </div>
                {bucket.schools.map((item) => {
                  cursor += 1;
                  const index = cursor;
                  return (
                    <button
                      type="button"
                      key={`${item.province}-${item.name}`}
                      role="option"
                      aria-selected={item.name === value}
                      className={`combo-option ${index === active ? 'is-active' : ''} ${item.name === value ? 'is-selected' : ''}`}
                      onMouseEnter={() => setActive(index)}
                      onClick={() => pick(item)}
                      title={`${item.city} · ${item.authority || '主管部门未标注'}${item.note ? ` · ${item.note}` : ''}`}
                    >
                      <span className="combo-option-main">
                        <Highlight text={item.name} keyword={query} />
                      </span>
                      <span className={`combo-level ${item.level === '本科' ? 'is-benke' : ''}`}>
                        {item.level === '本科' ? '本科' : '专科'}
                      </span>
                    </button>
                  );
                })}
              </div>
            ))}
            {!results.length && (
              <>
                <div className="combo-empty">
                  <MapPin size={16} />
                  <span>没有匹配的学校，可只输入校名前两三个字，或直接用键盘输入完整校名。</span>
                </div>
                {!!query.trim() && (
                  <button
                    type="button"
                    className="combo-custom"
                    onClick={() => {
                      onChange?.(query.trim());
                      setOpen(false);
                    }}
                  >
                    <span>仍使用「{query.trim()}」</span>
                  </button>
                )}
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

