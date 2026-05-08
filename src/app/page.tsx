import type { Metadata } from 'next';
import Link from 'next/link';
import { Trophy, TrendingUp, Zap, ArrowRight } from 'lucide-react';
import SearchBar from '@/components/SearchBar';

export const metadata: Metadata = {
  title: 'TFT Stats KR - 롤토체스 전적 검색 & 메타 분석',
  description: '롤토체스(TFT) 전적 검색, 메타 분석, 통계를 한눈에. 소환사 검색부터 덱 분석까지.',
};

const PREVIEW_COMPS = [
  { tier: 'S', name: '아카데미 카서스', avg: '3.04', top4: '72%' },
  { tier: 'S', name: '요들 리롤', avg: '3.18', top4: '68%' },
  { tier: 'A', name: '8 차원술사 신드라', avg: '3.61', top4: '61%' },
  { tier: 'A', name: '바이올렛 스카웃', avg: '3.74', top4: '59%' },
];

export default function HomePage() {
  return (
    <div style={{ background: 'var(--bg)', minHeight: 'calc(100vh - 56px)' }}>
      <div className="container" style={{ padding: '90px 24px 60px' }}>
        <div className="home-grid" style={{ display: 'grid', gridTemplateColumns: '1.2fr 1fr', gap: 60, alignItems: 'center' }}>

          {/* 좌측 Hero */}
          <div>
            <div className="tft-mono" style={{ display: 'inline-flex', alignItems: 'center', gap: 8, fontSize: 11, color: 'var(--text-2)', marginBottom: 24, fontWeight: 500, letterSpacing: '0.06em' }}>
              <span style={{ width: 6, height: 6, borderRadius: '50%', background: 'var(--accent)', boxShadow: '0 0 8px var(--accent)', display: 'inline-block' }} />
              KR · LIVE
            </div>

            <h1 style={{ fontSize: 64, fontWeight: 800, lineHeight: 1.02, letterSpacing: '-0.04em', marginBottom: 20, color: 'var(--text)' }}>
              롤토체스를<br />
              <span style={{ color: 'var(--text-3)' }}>숫자로</span><br />
              읽는 법.
            </h1>

            <p style={{ fontSize: 15, color: 'var(--text-2)', lineHeight: 1.6, marginBottom: 32, maxWidth: 420 }}>
              과부하 없이. 광고 없이. 챌린저 매치만으로 학습한 정직한 메타 데이터.
            </p>

            <SearchBar />

            <div className="tft-mono" style={{ fontSize: 11, color: 'var(--text-3)', marginTop: 10 }}>
              예시 → Hide on bush#KR1
            </div>

            {/* 기능 카드 */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 10, marginTop: 48 }}>
              {[
                { icon: <Trophy size={16} />, title: '전적 검색', desc: '최근 게임, 배치, 사용 덱' },
                { icon: <TrendingUp size={16} />, title: '메타 분석', desc: '상위 덱·특성 통계' },
                { icon: <Zap size={16} />, title: '오그먼트', desc: '선택률·성과 데이터' },
              ].map((f, i) => (
                <div key={i} className="tft-card" style={{ padding: '18px 20px' }}>
                  <div style={{ width: 32, height: 32, borderRadius: 8, background: 'var(--accent-soft)', color: 'var(--accent-text)', display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: 12 }}>
                    {f.icon}
                  </div>
                  <div style={{ fontSize: 14, fontWeight: 600, marginBottom: 4, color: 'var(--text)' }}>{f.title}</div>
                  <div style={{ fontSize: 12, color: 'var(--text-2)', lineHeight: 1.5 }}>{f.desc}</div>
                </div>
              ))}
            </div>
          </div>

          {/* 우측 메타 프리뷰 */}
          <div className="tft-card hide-mobile" style={{ padding: 0, overflow: 'hidden', background: 'var(--bg-elev-2)' }}>
            <div style={{ padding: '14px 18px', borderBottom: '1px solid var(--border)', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <span className="tft-mono" style={{ fontSize: 11, color: 'var(--text-3)', letterSpacing: '0.08em' }}>현 메타 · S-TIER</span>
              <span className="tft-chip" style={{ color: 'var(--accent)', borderColor: 'var(--accent-soft)', background: 'var(--accent-soft)' }}>실시간</span>
            </div>
            {PREVIEW_COMPS.map((c, i) => (
              <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 14, padding: '14px 18px', borderBottom: i < PREVIEW_COMPS.length - 1 ? '1px solid var(--border)' : 'none' }}>
                <span className={`tft-tier tft-tier-${c.tier}`}>{c.tier}</span>
                <div style={{ flex: 1, fontSize: 13, fontWeight: 600, color: 'var(--text)' }}>{c.name}</div>
                <div className="tft-mono tft-tabular" style={{ fontSize: 13, fontWeight: 700, color: 'var(--text)' }}>{c.avg}</div>
                <div className="tft-mono" style={{ fontSize: 11, color: 'var(--success)' }}>{c.top4}</div>
              </div>
            ))}
            <div style={{ padding: '12px 18px', textAlign: 'center', borderTop: '1px solid var(--border)' }}>
              <Link href="/meta" className="tft-link" style={{ fontSize: 12, display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                전체 메타 보기 <ArrowRight size={12} />
              </Link>
            </div>
          </div>

        </div>
      </div>
    </div>
  );
}
