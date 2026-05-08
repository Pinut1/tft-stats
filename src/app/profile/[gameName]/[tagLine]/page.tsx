import type { Metadata } from 'next';
import Image from 'next/image';
import { notFound } from 'next/navigation';
import { RefreshCw } from 'lucide-react';
import MatchCard from '@/components/MatchCard';
import { getFullProfile, getMatchById } from '@/lib/riot-api';
import { getProfileIconUrl, getAugmentNameMap } from '@/lib/ddragon';
import { extractMatchSummary, getWinRate } from '@/lib/utils';

interface ProfilePageProps {
  params: Promise<{ gameName: string; tagLine: string }>;
}

export async function generateMetadata({ params }: ProfilePageProps): Promise<Metadata> {
  const { gameName, tagLine } = await params;
  const name = decodeURIComponent(gameName);
  const tag = decodeURIComponent(tagLine);
  return {
    title: `${name}#${tag} - 전적 검색`,
    description: `${name}#${tag}의 TFT 전적, 랭크, 덱 분석`,
  };
}

export default async function ProfilePage({ params }: ProfilePageProps) {
  const { gameName, tagLine } = await params;
  const decodedName = decodeURIComponent(gameName);
  const decodedTag = decodeURIComponent(tagLine);

  let profile;
  try {
    profile = await getFullProfile(decodedName, decodedTag, 'kr');
  } catch (err) {
    const msg = err instanceof Error ? err.message : '';
    if (msg === 'NOT_FOUND') notFound();
    if (msg === 'RATE_LIMIT') {
      return (
        <div className="container" style={{ paddingTop: 80, textAlign: 'center' }}>
          <div style={{ fontSize: 36, marginBottom: 16 }}>⏳</div>
          <h2 style={{ fontSize: 18, fontWeight: 700, marginBottom: 8 }}>API 요청 한도 초과</h2>
          <p style={{ color: 'var(--text-2)', marginBottom: 24 }}>잠시 후 다시 시도해주세요.</p>
          <a href={`/profile/${gameName}/${tagLine}`} className="tft-btn tft-btn-primary" style={{ textDecoration: 'none' }}>
            새로고침
          </a>
        </div>
      );
    }
    throw err;
  }

  const { account, summoner, league, matchIds } = profile;

  const [versionsRes, augNameMap] = await Promise.all([
    fetch('https://ddragon.leagueoflegends.com/api/versions.json', { next: { revalidate: 3600 } }),
    getAugmentNameMap(),
  ]);
  const versions: string[] = await versionsRes.json();
  const version = versions[0];
  const augmentNameMap = Object.fromEntries(augNameMap);

  const matchDetails = await Promise.allSettled(
    matchIds.slice(0, 20).map((id) => getMatchById(id, 'asia'))
  );

  const summaries = matchDetails
    .filter((r) => r.status === 'fulfilled')
    .map((r) => extractMatchSummary((r as PromiseFulfilledResult<any>).value, account.puuid))
    .filter(Boolean) as NonNullable<ReturnType<typeof extractMatchSummary>>[];

  const profileIconUrl = summoner
    ? getProfileIconUrl(summoner.profileIconId, version)
    : getProfileIconUrl(29, version);

  const top4 = summaries.filter((s) => s.placement <= 4).length;
  const wins = summaries.filter((s) => s.placement === 1).length;
  const avgPlacement = summaries.length
    ? (summaries.reduce((acc, s) => acc + s.placement, 0) / summaries.length).toFixed(2)
    : '-';
  const avgLevel = summaries.length
    ? (summaries.reduce((acc, s) => acc + s.level, 0) / summaries.length).toFixed(1)
    : '-';

  const placements = summaries.map((s) => s.placement).reverse();

  return (
    <div>
      {/* 프로필 헤더 strip */}
      <div style={{ borderBottom: '1px solid var(--border)', padding: '40px 0 0' }}>
        <div className="container">
          <div className="profile-header-grid" style={{ display: 'grid', gridTemplateColumns: 'auto 1fr auto', gap: 24, alignItems: 'center', marginBottom: 32 }}>
            <Image
              src={profileIconUrl}
              alt="프로필 아이콘"
              width={88} height={88}
              style={{ borderRadius: 8, border: '1px solid var(--border-strong)' }}
              unoptimized
            />
            <div>
              <div className="tft-mono" style={{ fontSize: 11, color: 'var(--text-3)', letterSpacing: '0.08em', marginBottom: 6 }}>
                SUMMONER · KR · LV.{summoner?.summonerLevel ?? '?'}
              </div>
              <h1 style={{ fontSize: 'clamp(24px, 5vw, 42px)', fontWeight: 800, letterSpacing: '-0.03em', lineHeight: 1.1, marginBottom: 10 }}>
                {account.gameName}
                <span style={{ color: 'var(--text-3)', fontWeight: 500, marginLeft: 8, fontSize: 'clamp(14px, 3vw, 22px)' }}>#{account.tagLine}</span>
              </h1>
              {league ? <RankInline league={league} /> : <span style={{ color: 'var(--text-3)', fontSize: 13 }}>Unranked</span>}
            </div>
            <a href={`/profile/${gameName}/${tagLine}`} className="tft-btn profile-header-refresh" style={{ textDecoration: 'none', display: 'inline-flex', alignItems: 'center', gap: 6 }}>
              <RefreshCw size={14} /> 새로고침
            </a>
          </div>

          {/* KPI 스트립 */}
          <div className="profile-kpi-grid" style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)' }}>
            {[
              { label: '평균 배치', value: avgPlacement, sub: `최근 ${summaries.length}게임`, color: undefined },
              { label: 'TOP 4', value: `${top4}/${summaries.length}`, sub: `${summaries.length ? Math.round(top4 / summaries.length * 100) : 0}%`, color: 'var(--success)' },
              { label: '1위', value: `${wins}/${summaries.length}`, sub: `${summaries.length ? Math.round(wins / summaries.length * 100) : 0}%`, color: 'var(--place-1)' },
              { label: '평균 레벨', value: avgLevel, sub: '', color: undefined },
            ].map((k, i) => (
              <div key={i} style={{
                padding: '24px 0',
                borderRight: i < 3 ? '1px solid var(--border)' : 'none',
                paddingLeft: i > 0 ? 24 : 0,
              }}>
                <div className="tft-h3" style={{ marginBottom: 8 }}>{k.label}</div>
                <div className="tft-mono tft-tabular" style={{ fontSize: 32, fontWeight: 700, lineHeight: 1, color: k.color ?? 'var(--text)', marginBottom: 6 }}>{k.value}</div>
                {k.sub && <div className="tft-mono" style={{ fontSize: 11, color: 'var(--text-3)' }}>{k.sub}</div>}
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="container" style={{ paddingTop: 32, paddingBottom: 60 }}>
        {/* 배치 추이 */}
        {placements.length > 1 && (
          <div className="tft-card" style={{ padding: '20px 24px', marginBottom: 32, background: 'var(--bg-elev-2)' }}>
            <div className="tft-h3" style={{ marginBottom: 12 }}>PLACEMENT · LAST {placements.length}</div>
            <PlacementChart placements={placements} />
          </div>
        )}

        {/* 전적 목록 */}
        <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', marginBottom: 14, paddingBottom: 10, borderBottom: '1px solid var(--border)' }}>
          <div>
            <h2 style={{ fontSize: 18, fontWeight: 700, letterSpacing: '-0.02em' }}>최근 게임</h2>
            <span className="tft-mono" style={{ fontSize: 11, color: 'var(--text-3)', display: 'block', marginTop: 2 }}>{summaries.length} matches</span>
          </div>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
          {summaries.length === 0 ? (
            <div style={{ padding: 40, textAlign: 'center', border: '1px solid var(--border)', borderRadius: 10, color: 'var(--text-3)' }}>
              최근 전적이 없습니다.
            </div>
          ) : (
            summaries.map((summary) => (
              <MatchCard
                key={summary.matchId}
                summary={summary}
                version={version}
                gameName={account.gameName}
                tagLine={account.tagLine}
                augmentNameMap={augmentNameMap}
              />
            ))
          )}
        </div>
      </div>
    </div>
  );
}

function RankInline({ league }: { league: any }) {
  const tierColors: Record<string, string> = {
    CHALLENGER: '#f0b73b', GRANDMASTER: '#cd4444', MASTER: '#9d48e0',
    DIAMOND: '#57a8e0', EMERALD: '#3ea97a', PLATINUM: '#4fbfbf',
    GOLD: '#c89b3c', SILVER: '#8c9cb0', BRONZE: '#8c5a28', IRON: '#6c706a',
  };
  const color = tierColors[league.tier] ?? 'var(--text-2)';
  const winRate = getWinRate(league.wins, league.losses);
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 13, color: 'var(--text-2)', flexWrap: 'wrap' }}>
      <span style={{ width: 8, height: 8, borderRadius: '50%', background: color, display: 'inline-block' }} />
      <span style={{ color, fontWeight: 600 }}>{league.tier} {league.rank}</span>
      <span className="tft-mono tft-tabular">· {league.leaguePoints} LP</span>
      <span className="tft-mono tft-tabular">· {league.wins}W {league.losses}L ({winRate}%)</span>
    </div>
  );
}

function PlacementChart({ placements }: { placements: number[] }) {
  const W = 600, H = 120;
  const PAD = { top: 14, bottom: 24, left: 24, right: 14 };
  const chartW = W - PAD.left - PAD.right;
  const chartH = H - PAD.top - PAD.bottom;
  const n = placements.length;
  const xStep = n > 1 ? chartW / (n - 1) : 0;
  const yPos = (pl: number) => PAD.top + ((pl - 1) / 7) * chartH;
  const xPos = (i: number) => PAD.left + i * xStep;
  const polyline = placements.map((pl, i) => `${xPos(i)},${yPos(pl)}`).join(' ');
  const avgPl = (placements.reduce((a, b) => a + b, 0) / placements.length).toFixed(2);

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', marginBottom: 8 }}>
        <span style={{ fontSize: 11, color: 'var(--text-3)' }}>← 오래된 순</span>
        <span className="tft-mono" style={{ fontSize: 11, color: 'var(--text-2)' }}>평균 {avgPl}위</span>
      </div>
      <svg viewBox={`0 0 ${W} ${H}`} style={{ width: '100%', height: 'auto', display: 'block' }} preserveAspectRatio="none">
        <rect x={PAD.left} y={PAD.top} width={chartW} height={((4 - 1) / 7) * chartH} fill="rgba(88,192,140,0.05)" />
        {[1, 4, 8].map((pl) => (
          <g key={pl}>
            <line x1={PAD.left} y1={yPos(pl)} x2={W - PAD.right} y2={yPos(pl)} stroke="var(--border)" strokeDasharray={pl === 4 ? '2 3' : ''} />
            <text x={PAD.left - 4} y={yPos(pl)} fontSize="9" fill="var(--text-3)" textAnchor="end" dominantBaseline="middle" fontFamily="JetBrains Mono, monospace">{pl}</text>
          </g>
        ))}
        <polyline points={polyline} fill="none" stroke="var(--accent)" strokeWidth="1.5" strokeLinejoin="round" strokeLinecap="round" />
        {placements.map((pl, i) => (
          <circle key={i} cx={xPos(i)} cy={yPos(pl)} r={placements.length > 15 ? 3 : 4}
            fill={pl === 1 ? 'var(--place-1)' : pl <= 4 ? 'var(--success)' : 'var(--danger)'}
            stroke="var(--bg-elev-2)" strokeWidth="1.5" />
        ))}
      </svg>
    </div>
  );
}
