'use client';

import Link from 'next/link';
import UnitIcon from './UnitIcon';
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
  const queueLabel = QUEUE_LABELS[queueId] ?? '게임';
  const queueColor = placement === 1 ? 'var(--place-1)' : isWin ? 'var(--success)' : 'var(--danger)';

  return (
    <Link
      href={`/match/${matchId}?gameName=${encodeURIComponent(gameName)}&tagLine=${encodeURIComponent(tagLine)}`}
      style={{ textDecoration: 'none', display: 'block' }}
    >
      <div className="tft-card" style={{
        padding: '14px 16px',
        display: 'grid',
        gridTemplateColumns: '56px 1fr auto 110px',
        gap: 16,
        alignItems: 'center',
        cursor: 'pointer',
      }}>

        {/* 배치 + 레벨 */}
        <div style={{ textAlign: 'center' }}>
          <span className="tft-place" data-p={placement} style={{ fontSize: 28, lineHeight: 1 }}>
            {placement}<span style={{ fontSize: 11, color: 'var(--text-3)' }}>위</span>
          </span>
          <div className="tft-mono" style={{ fontSize: 10, color: 'var(--text-3)', marginTop: 4 }}>Lv.{level}</div>
        </div>

        {/* 특성 + 오그먼트 */}
        <div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4, marginBottom: 6 }}>
            {traits.map((t, i) => (
              <span key={i} className="tft-chip" style={i === 0 ? { color: 'var(--accent-text)', borderColor: 'var(--accent-soft)' } : {}}>
                {t.name.replace(/^TFT\d+_/, '')} {t.num_units}
              </span>
            ))}
          </div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4 }}>
            {augments.map((aug, i) => (
              <span key={i} style={{
                fontSize: 10, padding: '2px 6px', borderRadius: 3,
                background: 'rgba(124,79,196,0.10)', border: '1px solid rgba(124,79,196,0.25)', color: '#a97fe0',
              }}>
                {augmentNameMap?.[aug] ?? formatAugmentName(aug)}
              </span>
            ))}
          </div>
        </div>

        {/* 유닛 */}
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4, alignItems: 'center', maxWidth: 380 }}>
          {units.slice(0, 8).map((unit, i) => (
            <UnitIcon key={i} unit={unit} version={version} size={36} />
          ))}
        </div>

        {/* 큐 + 시간 */}
        <div style={{ textAlign: 'right' }}>
          <div style={{ fontSize: 11, fontWeight: 600, color: queueColor, marginBottom: 2 }}>{queueLabel}</div>
          <div className="tft-mono" style={{ fontSize: 11, color: 'var(--text-3)' }}>{formatGameLength(gameLength)}</div>
          <div style={{ fontSize: 11, color: 'var(--text-3)', marginTop: 2 }}>{formatTimeAgo(gameDatetime)}</div>
        </div>

      </div>
    </Link>
  );
}
