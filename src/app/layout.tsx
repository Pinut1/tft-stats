import type { Metadata } from 'next';
import './globals.css';
import Navbar from '@/components/Navbar';

export const metadata: Metadata = {
  title: {
    default: '롤토체스 통계 | TFT Stats KR',
    template: '%s | TFT Stats KR',
  },
  description: '롤토체스(TFT) 전적 검색, 메타 분석, 통계를 한눈에. 소환사 검색부터 덱 분석까지.',
  keywords: ['롤토체스', 'TFT', '전적검색', '메타분석', '팀파이트택틱스'],
  openGraph: {
    siteName: 'TFT Stats KR',
    locale: 'ko_KR',
    type: 'website',
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="ko" suppressHydrationWarning>
      <body>
        <Navbar />
        <main style={{ position: 'relative', zIndex: 1 }}>
          {children}
        </main>
        <footer className="site-footer" style={{
          textAlign: 'center',
          padding: '32px 20px',
          color: 'var(--text-muted)',
          fontSize: '12px',
          borderTop: '1px solid var(--border)',
          marginTop: '80px',
          position: 'relative',
          zIndex: 1,
        }}>
          <p>TFT Stats KR은 Riot Games와 공식 제휴 관계가 아닙니다.</p>
          <p style={{ marginTop: '4px' }}>
            데이터는 <a href="https://developer.riotgames.com/" target="_blank" rel="noreferrer"
              style={{ color: 'var(--gold)', textDecoration: 'none' }}>Riot Games API</a>를 통해 제공됩니다.
          </p>
        </footer>
      </body>
    </html>
  );
}
