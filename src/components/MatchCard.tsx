'use client';

import Link from 'next/link';
import UnitIcon from './UnitIcon';
import TraitBadge from './TraitBadge';
import { formatTimeAgo, formatGameLength } from '@/lib/utils';
import { formatAugmentName } from '@/lib/ddragon';
import type { MatchSummary } from '@/types/tft';

interface MatchCardProps {
  summary: MatchSummary;
  version: string;
  gameName: string;
  tagLine: string;
  augmentNameMap?: Record<string, string>;
}

const QUEUE_LABELS: Record<number, string> = {
  1100: '랭크',
  1090: '일반',
  1130: '하이퍼롤',
  1160: '더블업',
};

export default function MatchCard({ summary, version, gameName, tagLine, augmentNameMap }: MatchCardProps) {
  const { placement, level, traits = [], units = [], augments = [], gameLength, gameDatetime, queueId, matchId } = summary;
  const isWin = placement <= 4;
  const placementColor =
    placement === 1 ? '#FFD700' :
    placement === 2 ? '#C0C0C0' :
    placement === 3 ? '#CD7F32' :
    placement <= 4 ? '#7dd87d' : 'var(--text-secondary)';

  const queueLabel = QUEUE_LABELS[queueId] ?? '게임';

  return (
    <Link
      href={`/match/${matchId}?gameName=${encodeURIComponent(gameName)}&tagLine=${encodeURIComponent(tagLine)}`}
      style={{ textDecoration: 'none', display: 'block' }}
    >
      <div className="card" style={{
        padding: '14px 16px',
        borderLeft: `3px solid ${isWin ? 'var(--win)' : 'var(--loss)'}`,
        cursor: 'pointer',
        transition: 'all 0.2s',
      }}>
        <div style={{ display: 'flex', gap: '16px', alignItems: 'center', flexWrap: 'wrap' }}>

          {/* 배치 */}
          <div style={{ textAlign: 'center', minWidth: '52px' }}>
            <div style={{
              fontSize: '26px',
              fontWeight: 800,
              color: placementColor,
              lineHeight: 1,
            }}>
              {placement}
              <span style={{ fontSize: '12px', color: 'var(--text-muted)' }}>위</span>
            </div>
            <div style={{ fontSize: '11px', color: 'var(--text-muted)', marginTop: '4px' }}>
              Lv.{level}
            </div>
          </div>

          {/* 특성 + 오그먼트 */}
          <div style={{ flex: '1 1 200px', minWidth: 0 }}>
            {/* 특성 */}
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '4px', marginBottom: '6px' }}>
              {traits.map((t, i) => (
                <TraitBadge key={i} trait={t} version={version} size="sm" />
              ))}
            </div>
            {/* 오그먼트 */}
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '4px' }}>
              {augments.map((aug, i) => (
                <span
                  key={i}
                  style={{
                    fontSize: '10px',
                    padding: '2px 6px',
                    borderRadius: '3px',
                    background: 'rgba(124,79,196,0.15)',
                    border: '1px solid rgba(124,79,196,0.3)',
                    color: 'var(--purple-light)',
                    whiteSpace: 'nowrap',
                  }}
                >
                  {augmentNameMap?.[aug] ?? formatAugmentName(aug)}
                </span>
              ))}
            </div>
          </div>

          {/* 유닛 */}
          <div className="match-card-units" style={{
            display: 'flex',
            flexWrap: 'wrap',
            gap: '4px',
            flex: '2 1 300px',
            justifyContent: 'flex-start',
          }}>
            {units.slice(0, 8).map((unit, i) => (
              <UnitIcon key={i} unit={unit} version={version} size={44} />
            ))}
          </div>

          {/* 시간 정보 */}
          <div style={{ textAlign: 'right', minWidth: '80px' }}>
            <div style={{
              fontSize: '11px',
              color: isWin ? 'var(--win)' : 'var(--loss)',
              fontWeight: 600,
              marginBottom: '4px',
            }}>
              {queueLabel}
            </div>
            <div style={{ fontSize: '11px', color: 'var(--text-muted)' }}>
              {formatGameLength(gameLength)}
            </div>
            <div style={{ fontSize: '11px', color: 'var(--text-muted)', marginTop: '2px' }}>
              {formatTimeAgo(gameDatetime)}
            </div>
          </div>

        </div>
      </div>
    </Link>
  );
}

// 스켈레톤 로딩
export function MatchCardSkeleton() {
  return (
    <div style={{
      height: '90px',
      borderRadius: 'var(--radius-md)',
      borderLeft: '3px solid var(--border)',
    }} className="skeleton" />
  );
}
