'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import SearchBar from './SearchBar';

const navLinks = [
  { href: '/', label: '홈' },
  { href: '/meta', label: '메타 분석' },
];

export default function Navbar() {
  const pathname = usePathname();

  return (
    <nav style={{
      position: 'sticky',
      top: 0,
      zIndex: 100,
      backdropFilter: 'blur(16px)',
      WebkitBackdropFilter: 'blur(16px)',
      background: 'rgba(5,5,15,0.85)',
      borderBottom: '1px solid var(--border)',
    }}>
      <div className="container" style={{
        display: 'flex',
        alignItems: 'center',
        gap: '24px',
        height: '60px',
      }}>
        {/* 로고 */}
        <Link href="/" style={{ textDecoration: 'none', flexShrink: 0 }}>
          <span style={{
            fontFamily: "'Cinzel', serif",
            fontWeight: 700,
            fontSize: '18px',
            background: 'linear-gradient(135deg, #f4c874 0%, #C89B3C 60%)',
            WebkitBackgroundClip: 'text',
            WebkitTextFillColor: 'transparent',
            backgroundClip: 'text',
            letterSpacing: '1px',
          }}>
            TFT<span style={{
              WebkitTextFillColor: 'var(--text-secondary)',
              fontWeight: 400,
              fontSize: '14px',
              marginLeft: '4px',
            }}>Stats</span>
          </span>
        </Link>

        {/* 네비게이션 링크 */}
        <div style={{ display: 'flex', gap: '4px' }}>
          {navLinks.map(({ href, label }) => {
            const isActive = pathname === href;
            return (
              <Link
                key={href}
                href={href}
                style={{
                  padding: '6px 14px',
                  borderRadius: 'var(--radius-sm)',
                  fontSize: '13px',
                  fontWeight: isActive ? 600 : 400,
                  color: isActive ? 'var(--gold-light)' : 'var(--text-secondary)',
                  textDecoration: 'none',
                  background: isActive ? 'rgba(200,155,60,0.1)' : 'transparent',
                  transition: 'all 0.2s',
                }}
              >
                {label}
              </Link>
            );
          })}
        </div>

        {/* 검색 (소형) */}
        <div className="navbar-search" style={{ marginLeft: 'auto', width: '300px' }}>
          <SearchBar compact />
        </div>
      </div>
    </nav>
  );
}
