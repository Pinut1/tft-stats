import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import Image from 'next/image';
import Link from 'next/link';
import { getMatchById } from '@/lib/riot-api';
import { formatAugmentName, getAugmentNameMap } from '@/lib/ddragon';
import { formatTimeAgo, formatGameLength } from '@/lib/utils';
import UnitIcon from '@/components/UnitIcon';
import TraitBadge from '@/components/TraitBadge';
import type { TFTParticipant } from '@/types/tft';
import { ArrowLeft } from 'lucide-react';

interface MatchPageProps {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ gameName?: string; tagLine?: string }>;
}

export const metadata: Metadata = {
  title: '매치 상세',
};

const PLACEMENT_COLORS: Record<number, string> = {
  1: '#FFD700', 2: '#C0C0C0', 3: '#CD7F32', 4: '#7dd87d',
};

export default async function MatchPage({ params, searchParams }: MatchPageProps) {
  const { id } = await params;
  const { gameName, tagLine } = await searchParams;

  let match;
  try {
    match = await getMatchById(id, 'asia');
  } catch {
    notFound();
  }

  const [res, augNameMap] = await Promise.all([
    fetch('https://ddragon.leagueoflegends.com/api/versions.json', { next: { revalidate: 3600 } }),
    getAugmentNameMap(),
  ]);
  const versions: string[] = await res.json();
  const version = versions[0];

  const participants = [...match.info.participants].sort(
    (a, b) => a.placement - b.placement
  );

  const gameDate = formatTimeAgo(match.info.game_datetime);
  const gameLen = formatGameLength(match.info.game_length);

  return (
    <div className="container" style={{ paddingTop: '32px', paddingBottom: '60px' }}>

      {/* 뒤로가기 */}
      {gameName && tagLine && (
        <Link
          href={`/profile/${encodeURIComponent(gameName)}/${encodeURIComponent(tagLine)}`}
          style={{
            display: 'inline-flex', alignItems: 'center', gap: '6px',
            color: 'var(--text-muted)', textDecoration: 'none',
            fontSize: '13px', marginBottom: '24px',
            transition: 'color 0.2s',
          }}
        >
          <ArrowLeft size={14} />
          {gameName}#{tagLine} 전적으로 돌아가기
        </Link>
      )}

      {/* 매치 헤더 */}
      <div className="glass" style={{ padding: '20px 24px', marginBottom: '24px' }}>
        <h1 style={{ fontSize: '18px', fontWeight: 700, marginBottom: '8px' }}>
          매치 상세
        </h1>
        <div style={{ display: 'flex', gap: '16px', fontSize: '13px', color: 'var(--text-muted)' }}>
          <span>🕐 {gameDate}</span>
          <span>⏱ {gameLen}</span>
          <span>🎮 세트 {match.info.tft_set_number}</span>
        </div>
      </div>

      {/* 참가자 목록 */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
        {participants.map((p: TFTParticipant, pIdx: number) => {
          const isWin = p.placement <= 4;
          const placementColor = PLACEMENT_COLORS[p.placement] ?? 'var(--text-secondary)';
          const activeTraits = (p.traits ?? [])
            .filter((t) => t.num_units > 0)
            .sort((a, b) => b.style - a.style)
            .slice(0, 4);
          const augments = p.augments ?? [];
          const units = (p.units ?? []).sort((a, b) => b.tier - a.tier || b.rarity - a.rarity);

          return (
            <div
              key={`${p.puuid}-${pIdx}`}
              className="card"
              style={{
                padding: '16px',
                borderLeft: `3px solid ${isWin ? 'var(--win)' : 'var(--loss)'}`,
              }}
            >
              <div style={{ display: 'flex', gap: '16px', alignItems: 'flex-start', flexWrap: 'wrap' }}>

                {/* 배치 */}
                <div style={{ textAlign: 'center', minWidth: '48px' }}>
                  <div style={{ fontSize: '28px', fontWeight: 800, color: placementColor, lineHeight: 1 }}>
                    {p.placement}
                  </div>
                  <div style={{ fontSize: '11px', color: 'var(--text-muted)' }}>Lv.{p.level}</div>
                </div>

                {/* 소환사명 + 특성 */}
                <div style={{ flex: '1 1 180px' }}>
                  <div style={{ fontWeight: 600, fontSize: '14px', marginBottom: '8px' }}>
                    {p.riotIdGameName
                      ? `${p.riotIdGameName}#${p.riotIdTagline}`
                      : p.puuid.slice(0, 12) + '...'}
                  </div>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: '4px', marginBottom: '6px' }}>
                    {activeTraits.map((t, i) => (
                      <TraitBadge key={i} trait={t} version={version} size="sm" />
                    ))}
                  </div>
                  {/* 오그먼트 */}
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: '4px' }}>
                  {augments.map((aug, i) => (
                      <span key={i} style={{
                        fontSize: '10px', padding: '2px 6px',
                        borderRadius: '3px',
                        background: 'rgba(124,79,196,0.15)',
                        border: '1px solid rgba(124,79,196,0.3)',
                        color: 'var(--purple-light)',
                      }}>
                        {augNameMap.get(aug) ?? formatAugmentName(aug)}
                      </span>
                    ))}
                  </div>
                </div>

                {/* 유닛 */}
                <div className="match-detail-units" style={{ display: 'flex', flexWrap: 'wrap', gap: '4px', flex: '2 1 280px' }}>
                  {units.map((unit, i) => (
                    <UnitIcon key={i} unit={unit} version={version} size={46} />
                  ))}
                </div>

                {/* 통계 */}
                <div className="match-detail-stats" style={{
                  display: 'flex', flexDirection: 'column', gap: '4px',
                  textAlign: 'right', minWidth: '80px',
                }}>
                  <StatMini label="골드 남음" value={`${p.gold_left}g`} />
                  <StatMini label="처치" value={`${p.players_eliminated}`} />
                  <StatMini label="라운드" value={`${p.last_round}`} />
                </div>

              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function StatMini({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <div style={{ fontSize: '12px', fontWeight: 600, color: 'var(--text-primary)' }}>{value}</div>
      <div style={{ fontSize: '10px', color: 'var(--text-muted)' }}>{label}</div>
    </div>
  );
}
