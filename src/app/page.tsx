import type { Metadata } from 'next';
import SearchBar from '@/components/SearchBar';
import { Trophy, TrendingUp, Users, Zap } from 'lucide-react';

export const metadata: Metadata = {
  title: 'TFT Stats KR - 롤토체스 전적 검색 & 메타 분석',
  description: '롤토체스(TFT) 전적 검색, 메타 분석, 통계를 한눈에. 소환사 검색부터 덱 분석까지.',
};

const features = [
  {
    icon: <Trophy size={22} color="#C89B3C" />,
    title: '전적 검색',
    desc: '소환사명으로 최근 게임, 배치, 사용 덱, 오그먼트를 한눈에 확인',
  },
  {
    icon: <TrendingUp size={22} color="#7c4fc4" />,
    title: '메타 분석',
    desc: '현 패치 상위 덱 조합, 특성 성능, 챔피언 픽률 분석',
  },
  {
    icon: <Zap size={22} color="#0bc4c4" />,
    title: '오그먼트 통계',
    desc: '오그먼트별 선택률 및 배치 데이터 확인',
  },
  {
    icon: <Users size={22} color="#4caf82" />,
    title: '한국 서버',
    desc: '한국 서버 기준 실시간 데이터 제공',
  },
];

export default function HomePage() {
  return (
    <div style={{ minHeight: 'calc(100vh - 60px)', display: 'flex', flexDirection: 'column' }}>

      {/* 히어로 섹션 */}
      <section className="hero-section" style={{
        flex: 1,
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '80px 20px 60px',
        textAlign: 'center',
        position: 'relative',
      }}>
        {/* 배경 글로우 */}
        <div style={{
          position: 'absolute',
          top: '50%', left: '50%',
          transform: 'translate(-50%, -60%)',
          width: '600px', height: '400px',
          background: 'radial-gradient(ellipse, rgba(200,155,60,0.06) 0%, transparent 70%)',
          pointerEvents: 'none',
        }} />

        {/* 태그라인 */}
        <div style={{
          display: 'inline-flex',
          alignItems: 'center',
          gap: '8px',
          padding: '6px 16px',
          borderRadius: '9999px',
          background: 'rgba(200,155,60,0.08)',
          border: '1px solid rgba(200,155,60,0.25)',
          marginBottom: '28px',
          fontSize: '12px',
          color: 'var(--gold)',
          fontWeight: 600,
          letterSpacing: '1px',
        }}>
          ✦ 한국 서버 TFT 분석 플랫폼
        </div>

        {/* 메인 타이틀 */}
        <h1 style={{
          fontSize: 'clamp(36px, 6vw, 64px)',
          fontWeight: 800,
          lineHeight: 1.15,
          marginBottom: '20px',
          letterSpacing: '-1px',
        }}>
          <span className="gradient-text">롤토체스 통계</span>
          <br />
          <span style={{ color: 'var(--text-secondary)', fontWeight: 400, fontSize: '0.65em' }}>
            전적 · 메타 · 분석
          </span>
        </h1>

        <p className="hero-desc" style={{
          fontSize: '16px',
          color: 'var(--text-muted)',
          marginBottom: '48px',
          maxWidth: '480px',
          lineHeight: 1.7,
        }}>
          소환사 전적 검색부터 현 메타 덱 분석까지.<br />
          더 나은 TFT 플레이를 위한 데이터를 제공합니다.
        </p>

        {/* 검색창 */}
        <div style={{ width: '100%', maxWidth: '560px', animation: 'fadeInUp 0.5s ease-out 0.2s both' }}>
          <SearchBar />
          <p style={{ marginTop: '12px', fontSize: '12px', color: 'var(--text-muted)' }}>
            예: <span style={{ color: 'var(--gold)' }}>Hide on bush#KR1</span> · 태그 없이 입력 시 #KR1 자동 적용
          </p>
        </div>
      </section>

      {/* 기능 소개 */}
      <section className="container" style={{ paddingBottom: '80px' }}>
        <div style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
          gap: '16px',
        }}>
          {features.map((f, i) => (
            <div
              key={i}
              className="card"
              style={{
                padding: '24px',
                animation: `fadeInUp 0.4s ease-out ${0.1 * i + 0.3}s both`,
              }}
            >
              <div style={{
                width: '44px', height: '44px',
                borderRadius: 'var(--radius-sm)',
                background: 'var(--bg-secondary)',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                marginBottom: '14px',
              }}>
                {f.icon}
              </div>
              <h3 style={{ fontSize: '15px', fontWeight: 600, marginBottom: '8px', color: 'var(--text-primary)' }}>
                {f.title}
              </h3>
              <p style={{ fontSize: '13px', color: 'var(--text-muted)', lineHeight: 1.6 }}>
                {f.desc}
              </p>
            </div>
          ))}
        </div>
      </section>

    </div>
  );
}
