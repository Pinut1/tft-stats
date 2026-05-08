'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { Search } from 'lucide-react';
import { useState, KeyboardEvent } from 'react';

const navLinks = [
  { href: '/', label: '홈' },
  { href: '/meta', label: '메타 분석' },
];

export default function Navbar() {
  const pathname = usePathname();
  const router = useRouter();
  const [query, setQuery] = useState('');

  const handleSearch = () => {
    const q = query.trim();
    if (!q) return;
    const hashIdx = q.lastIndexOf('#');
    const gameName = hashIdx > 0 ? q.slice(0, hashIdx) : q;
    const tagLine = hashIdx > 0 ? q.slice(hashIdx + 1) : 'KR1';
    router.push(`/profile/${encodeURIComponent(gameName)}/${encodeURIComponent(tagLine)}`);
    setQuery('');
  };

  const handleKey = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') handleSearch();
  };

  return (
    <nav className="tft-nav">
      <div className="container" style={{ display: 'flex', alignItems: 'center', gap: 0, height: '100%' }}>
        {/* 로고 */}
        <Link href="/" className="tft-logo" style={{ flexShrink: 0, marginRight: 16 }}>
          <span className="tft-logo-dot" />TFT<span style={{ color: 'var(--text-3)', fontWeight: 500, marginLeft: 4 }}>Stats</span>
        </Link>

        {/* 네비 링크 */}
        <div style={{ display: 'flex', gap: 2 }}>
          {navLinks.map(({ href, label }) => (
            <Link
              key={href}
              href={href}
              className={'tft-nav-link' + (pathname === href ? ' is-active' : '')}
            >
              {label}
            </Link>
          ))}
        </div>

        {/* 검색 */}
        <div className="hide-mobile" style={{ marginLeft: 'auto', width: 280, position: 'relative' }}>
          <Search size={14} style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-3)', pointerEvents: 'none' }} />
          <input
            className="tft-input"
            placeholder="소환사 검색"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={handleKey}
            style={{ paddingLeft: 30, height: 32, fontSize: 12, borderRadius: 6 }}
          />
        </div>
      </div>
    </nav>
  );
}
