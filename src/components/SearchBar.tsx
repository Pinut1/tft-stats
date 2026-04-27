'use client';

import { useState, useRef, KeyboardEvent } from 'react';
import { useRouter } from 'next/navigation';
import { Search } from 'lucide-react';

interface SearchBarProps {
  compact?: boolean;
  initialValue?: string;
}

const RECENT_KEY = 'tft_recent_searches';
const MAX_RECENT = 5;

export default function SearchBar({ compact = false, initialValue = '' }: SearchBarProps) {
  const router = useRouter();
  const [query, setQuery] = useState(initialValue);
  const [focused, setFocused] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  // 최근 검색 (localStorage)
  const getRecent = (): string[] => {
    try {
      return JSON.parse(localStorage.getItem(RECENT_KEY) ?? '[]');
    } catch {
      return [];
    }
  };

  const saveRecent = (value: string) => {
    const prev = getRecent().filter((r) => r !== value);
    localStorage.setItem(RECENT_KEY, JSON.stringify([value, ...prev].slice(0, MAX_RECENT)));
  };

  const handleSearch = (value?: string) => {
    const q = (value ?? query).trim();
    if (!q) return;

    // "닉네임#태그" 형식 파싱
    const hashIdx = q.lastIndexOf('#');
    let gameName: string;
    let tagLine: string;

    if (hashIdx > 0) {
      gameName = q.slice(0, hashIdx);
      tagLine = q.slice(hashIdx + 1);
    } else {
      gameName = q;
      tagLine = 'KR1';
    }

    saveRecent(q);
    router.push(`/profile/${encodeURIComponent(gameName)}/${encodeURIComponent(tagLine)}`);
  };

  const handleKey = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') handleSearch();
  };

  return (
    <div style={{ position: 'relative' }}>
      <div style={{
        display: 'flex',
        alignItems: 'center',
        gap: '8px',
        background: compact ? 'var(--bg-card)' : 'var(--bg-secondary)',
        border: `1px solid ${focused ? 'var(--gold)' : 'var(--border)'}`,
        borderRadius: compact ? 'var(--radius-sm)' : 'var(--radius-md)',
        padding: compact ? '6px 12px' : '12px 20px',
        transition: 'border-color 0.2s, box-shadow 0.2s',
        boxShadow: focused ? '0 0 0 2px rgba(200,155,60,0.15)' : 'none',
      }}>
        <Search
          size={compact ? 14 : 18}
          color={focused ? 'var(--gold)' : 'var(--text-muted)'}
          style={{ flexShrink: 0, transition: 'color 0.2s' }}
        />
        <input
          ref={inputRef}
          id="search-input"
          type="text"
          placeholder={compact ? '소환사 검색...' : '소환사명#태그 (예: Hide on bush#KR1)'}
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onKeyDown={handleKey}
          onFocus={() => setFocused(true)}
          onBlur={() => setTimeout(() => setFocused(false), 150)}
          style={{
            flex: 1,
            background: 'transparent',
            border: 'none',
            outline: 'none',
            color: 'var(--text-primary)',
            fontSize: compact ? '13px' : '15px',
            caretColor: 'var(--gold)',
          }}
        />
        {!compact && (
          <button
            className="btn-primary"
            onClick={() => handleSearch()}
            style={{ padding: '8px 20px', fontSize: '14px' }}
          >
            검색
          </button>
        )}
        {compact && query && (
          <button
            onClick={() => handleSearch()}
            style={{
              background: 'none',
              border: 'none',
              cursor: 'pointer',
              color: 'var(--gold)',
              padding: '2px',
              display: 'flex',
            }}
          >
            <Search size={14} />
          </button>
        )}
      </div>

      {/* 최근 검색 드롭다운 */}
      {focused && !query && !compact && (
        <RecentDropdown onSelect={(v) => { setQuery(v); handleSearch(v); }} />
      )}
    </div>
  );
}

function RecentDropdown({ onSelect }: { onSelect: (v: string) => void }) {
  const recent = (() => {
    try {
      return JSON.parse(localStorage.getItem(RECENT_KEY) ?? '[]') as string[];
    } catch {
      return [];
    }
  })();

  if (recent.length === 0) return null;

  return (
    <div style={{
      position: 'absolute',
      top: 'calc(100% + 6px)',
      left: 0, right: 0,
      background: 'var(--bg-card)',
      border: '1px solid var(--border)',
      borderRadius: 'var(--radius-md)',
      overflow: 'hidden',
      zIndex: 50,
    }}>
      <div style={{ padding: '8px 16px 4px', fontSize: '11px', color: 'var(--text-muted)', fontWeight: 600 }}>
        최근 검색
      </div>
      {recent.map((r) => (
        <button
          key={r}
          onClick={() => onSelect(r)}
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '10px',
            width: '100%',
            padding: '10px 16px',
            background: 'transparent',
            border: 'none',
            cursor: 'pointer',
            color: 'var(--text-secondary)',
            fontSize: '14px',
            textAlign: 'left',
            transition: 'background 0.15s',
          }}
          onMouseEnter={(e) => ((e.currentTarget as HTMLButtonElement).style.background = 'var(--bg-glass)')}
          onMouseLeave={(e) => ((e.currentTarget as HTMLButtonElement).style.background = 'transparent')}
        >
          <Search size={13} color="var(--text-muted)" />
          {r}
        </button>
      ))}
    </div>
  );
}
