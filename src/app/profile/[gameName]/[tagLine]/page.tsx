import type { Metadata } from 'next';
import Image from 'next/image';
import { notFound } from 'next/navigation';
import RankBadge, { UnrankedBadge } from '@/components/RankBadge';
import MatchCard from '@/components/MatchCard';
import { getFullProfile, getMatchById } from '@/lib/riot-api';
import { getProfileIconUrl, getAugmentNameMap } from '@/lib/ddragon';
import { extractMatchSummary } from '@/lib/utils';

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
        <div className="container" style={{ paddingTop: '80px', textAlign: 'center' }}>
          <div style={{ fontSize: '40px', marginBottom: '16px' }}>⏳</div>
          <h2 style={{ fontSize: '20px', fontWeight: 700, marginBottom: '8px' }}>
            API 요청 한도 초과
          </h2>
          <p style={{ color: 'var(--text-muted)', marginBottom: '24px' }}>
            잠시 후 다시 시도해주세요. (Riot 개발 키 분당 제한)
          </p>
          <a href={`/profile/${gameName}/${tagLine}`} style={{
            padding: '10px 24px', background: 'var(--gold)', color: '#05050f',
            borderRadius: '8px', fontWeight: 700, textDecoration: 'none',
          }}>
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

  // 배치 그래프용 데이터 (최신 → 오래된 순으로 뒤집기)
  const placements = summaries.map((s) => s.placement).reverse();

  return (
    <div className="container" style={{ paddingTop: '40px', paddingBottom: '60px' }}>

      {/* 프로필 헤더 */}
      <div className="profile-header" style={{
        display: 'flex',
        gap: '24px',
        alignItems: 'flex-start',
        marginBottom: '32px',
        flexWrap: 'wrap',
      }}>
        {/* 프로필 아이콘 */}
        <div style={{ position: 'relative', flexShrink: 0 }}>
          <div style={{
            width: 88, height: 88,
            borderRadius: '50%',
            overflow: 'hidden',
            border: '2px solid var(--gold)',
            boxShadow: '0 0 20px rgba(200,155,60,0.3)',
          }}>
            <Image
              src={profileIconUrl}
              alt="프로필 아이콘"
              width={88} height={88}
              style={{ objectFit: 'cover' }}
              unoptimized
            />
          </div>
          <div style={{
            position: 'absolute', bottom: -6, left: '50%',
            transform: 'translateX(-50%)',
            background: 'var(--bg-secondary)',
            border: '1px solid var(--border)',
            borderRadius: '9999px',
            padding: '1px 10px',
            fontSize: '11px',
            color: 'var(--text-muted)',
            whiteSpace: 'nowrap',
          }}>
            Lv.{summoner?.summonerLevel ?? '?'}
          </div>
        </div>

        {/* 소환사 이름 + 랭크 */}
        <div style={{ flex: 1, minWidth: 0 }}>
          <h1 style={{
            fontSize: '28px',
            fontWeight: 800,
            marginBottom: '4px',
            letterSpacing: '-0.5px',
          }}>
            {account.gameName}
            <span style={{ color: 'var(--text-muted)', fontWeight: 400, fontSize: '18px' }}>
              #{account.tagLine}
            </span>
          </h1>

          <div style={{ marginTop: '16px', maxWidth: '360px' }}>
            {league ? (
              <RankBadge
                tier={league.tier}
                rank={league.rank}
                lp={league.leaguePoints}
                wins={league.wins}
                losses={league.losses}
              />
            ) : (
              <UnrankedBadge />
            )}
          </div>
        </div>

        {/* 최근 20게임 통계 */}
        <div className="glass profile-stats-box" style={{ padding: '16px 24px' }}>
          <div style={{ fontSize: '11px', color: 'var(--text-muted)', marginBottom: '12px', fontWeight: 600 }}>
            최근 {summaries.length}게임
          </div>
          <div className="profile-stats-inner" style={{ display: 'flex', gap: '24px' }}>
            <Stat label="평균 배치" value={avgPlacement} />
            <Stat label="TOP 4" value={`${top4}회`} color="var(--win)" />
            <Stat label="1위" value={`${wins}회`} color="#FFD700" />
          </div>
        </div>
      </div>

      {/* 배치 추이 그래프 */}
      {placements.length > 1 && (
        <section style={{ marginBottom: '32px' }}>
          <h2 style={{ fontSize: '15px', fontWeight: 600, color: 'var(--text-secondary)', marginBottom: '12px' }}>
            배치 추이
          </h2>
          <PlacementChart placements={placements} />
        </section>
      )}

      {/* 전적 목록 */}
      <section>
        <h2 style={{ fontSize: '15px', fontWeight: 600, color: 'var(--text-secondary)', marginBottom: '12px' }}>
          최근 게임
        </h2>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
          {summaries.length === 0 ? (
            <div style={{
              padding: '40px',
              textAlign: 'center',
              color: 'var(--text-muted)',
              background: 'var(--bg-card)',
              borderRadius: 'var(--radius-md)',
              border: '1px solid var(--border)',
            }}>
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
      </section>
    </div>
  );
}

// ──────────────────────────────
//  배치 추이 SVG 그래프
// ──────────────────────────────

function PlacementChart({ placements }: { placements: number[] }) {
  const W = 600;
  const H = 120;
  const PAD = { top: 16, bottom: 28, left: 28, right: 16 };
  const chartW = W - PAD.left - PAD.right;
  const chartH = H - PAD.top - PAD.bottom;

  const n = placements.length;
  const xStep = n > 1 ? chartW / (n - 1) : 0;

  // Y축: 1위(위) ~ 8위(아래) 반전
  const yPos = (pl: number) => PAD.top + ((pl - 1) / 7) * chartH;
  const xPos = (i: number) => PAD.left + i * xStep;

  const polyline = placements.map((pl, i) => `${xPos(i)},${yPos(pl)}`).join(' ');

  const getColor = (pl: number) =>
    pl === 1 ? '#FFD700' : pl <= 4 ? '#7dd87d' : '#e57373';

  const avgPl = placements.reduce((a, b) => a + b, 0) / placements.length;

  return (
    <div className="glass" style={{ borderRadius: 'var(--radius-md)', padding: '16px', overflow: 'hidden' }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '8px' }}>
        <span style={{ fontSize: '11px', color: 'var(--text-muted)' }}>
          오래된 순 →
        </span>
        <span style={{ fontSize: '11px', color: 'var(--text-muted)' }}>
          평균 {avgPl.toFixed(2)}위
        </span>
      </div>
      <svg
        viewBox={`0 0 ${W} ${H}`}
        style={{ width: '100%', height: 'auto', display: 'block' }}
        preserveAspectRatio="none"
      >
        {/* Y축 격자선 (1,4,8위) */}
        {[1, 4, 8].map((pl) => (
          <g key={pl}>
            <line
              x1={PAD.left} y1={yPos(pl)}
              x2={W - PAD.right} y2={yPos(pl)}
              stroke="rgba(255,255,255,0.06)"
              strokeWidth="1"
            />
            <text
              x={PAD.left - 6} y={yPos(pl)}
              textAnchor="end"
              dominantBaseline="middle"
              fontSize="10"
              fill="rgba(255,255,255,0.3)"
            >
              {pl}
            </text>
          </g>
        ))}

        {/* TOP4 영역 하이라이트 */}
        <rect
          x={PAD.left} y={PAD.top}
          width={chartW} height={((4 - 1) / 7) * chartH}
          fill="rgba(125,216,125,0.04)"
        />

        {/* 꺾은선 */}
        <polyline
          points={polyline}
          fill="none"
          stroke="rgba(200,155,60,0.6)"
          strokeWidth="1.5"
          strokeLinejoin="round"
          strokeLinecap="round"
        />

        {/* 데이터 포인트 */}
        {placements.map((pl, i) => (
          <circle
            key={i}
            cx={xPos(i)} cy={yPos(pl)}
            r={placements.length > 15 ? 3 : 4}
            fill={getColor(pl)}
            stroke="var(--bg-primary)"
            strokeWidth="1.5"
          />
        ))}
      </svg>

      {/* 범례 */}
      <div style={{ display: 'flex', gap: '16px', marginTop: '8px', justifyContent: 'center' }}>
        {[{ color: '#FFD700', label: '1위' }, { color: '#7dd87d', label: 'TOP4' }, { color: '#e57373', label: '5~8위' }].map(({ color, label }) => (
          <div key={label} style={{ display: 'flex', alignItems: 'center', gap: '4px', fontSize: '11px', color: 'var(--text-muted)' }}>
            <span style={{ width: 8, height: 8, borderRadius: '50%', background: color, display: 'inline-block' }} />
            {label}
          </div>
        ))}
      </div>
    </div>
  );
}

function Stat({ label, value, color }: { label: string; value: string | number; color?: string }) {
  return (
    <div style={{ textAlign: 'center' }}>
      <div style={{ fontSize: '20px', fontWeight: 700, color: color ?? 'var(--text-primary)' }}>
        {value}
      </div>
      <div style={{ fontSize: '11px', color: 'var(--text-muted)', marginTop: '2px' }}>
        {label}
      </div>
    </div>
  );
}
