'use client';

import { useState, KeyboardEvent } from 'react';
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

  const getRecent = (): string[] => {
    try { return JSON.parse(localStorage.getItem(RECENT_KEY) ?? '[]'); }
    catch { return []; }
  };

  const saveRecent = (value: string) => {
    const prev = getRecent().filter((r) => r !== value);
    localStorage.setItem(RECENT_KEY, JSON.stringify([value, ...prev].slice(0, MAX_RECENT)));
  };

  const handleSearch = (value?: string) => {
    const q = (value ?? query).trim();
    if (!q) return;
    const hashIdx = q.lastIndexOf('#');
    const gameName = hashIdx > 0 ? q.slice(0, hashIdx) : q;
    const tagLine = hashIdx > 0 ? q.slice(hashIdx + 1) : 'KR1';
    saveRecent(q);
    router.push(`/profile/${encodeURIComponent(gameName)}/${encodeURIComponent(tagLine)}`);
  };

  const handleKey = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') handleSearch();
  };

  if (compact) {
    return (
      <div style={{ position: 'relative' }}>
        <Search size={13} style={{ position: 'absolute', left: 9, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-3)', pointerEvents: 'none' }} />
        <input
          className="tft-input"
          placeholder="소환사 검색..."
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onKeyDown={handleKey}
          style={{ paddingLeft: 28, height: 32, fontSize: 12 }}
        />
      </div>
    );
  }

  const recent = focused && !query ? getRecent() : [];

  return (
    <div style={{ position: 'relative', maxWidth: 480 }}>
      <div style={{ position: 'relative' }}>
        <Search size={16} style={{ position: 'absolute', left: 14, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-3)', pointerEvents: 'none' }} />
        <input
          className="tft-input"
          placeholder="소환사명#태그"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onKeyDown={handleKey}
          onFocus={() => setFocused(true)}
          onBlur={() => setTimeout(() => setFocused(false), 150)}
          style={{ paddingLeft: 38, paddingRight: 80, height: 46, fontSize: 14, borderRadius: 8, borderColor: 'var(--border-strong)' }}
        />
        <button
          className="tft-btn tft-btn-primary"
          onClick={() => handleSearch()}
          style={{ position: 'absolute', right: 5, top: 5, height: 36, padding: '0 14px', fontSize: 13 }}
        >
          검색
        </button>
      </div>

      {recent.length > 0 && (
        <div style={{
          position: 'absolute', top: 'calc(100% + 4px)', left: 0, right: 0,
          background: 'var(--bg-elev-2)',
          border: '1px solid var(--border-strong)',
          borderRadius: 8, overflow: 'hidden', zIndex: 50,
        }}>
          <div className="tft-h3" style={{ padding: '8px 14px 4px' }}>최근 검색</div>
          {recent.map((r) => (
            <button
              key={r}
              onClick={() => handleSearch(r)}
              style={{
                display: 'flex', alignItems: 'center', gap: 8,
                width: '100%', padding: '10px 14px',
                background: 'transparent', border: 'none', cursor: 'pointer',
                color: 'var(--text-2)', fontSize: 13, textAlign: 'left',
                transition: 'background 120ms',
              }}
              onMouseEnter={(e) => { (e.currentTarget as HTMLButtonElement).style.background = 'var(--bg-hover)'; }}
              onMouseLeave={(e) => { (e.currentTarget as HTMLButtonElement).style.background = 'transparent'; }}
            >
              <Search size={12} color="var(--text-3)" />
              {r}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
