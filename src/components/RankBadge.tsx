import { TIER_COLORS } from '@/types/tft';

interface RankBadgeProps {
  tier: string;
  rank: string;
  lp: number;
  wins: number;
  losses: number;
}

const TIER_ROMAN: Record<string, string> = {
  CHALLENGER: '챌린저',
  GRANDMASTER: '그랜드마스터',
  MASTER: '마스터',
  DIAMOND: '다이아몬드',
  EMERALD: '에메랄드',
  PLATINUM: '플래티넘',
  GOLD: '골드',
  SILVER: '실버',
  BRONZE: '브론즈',
  IRON: '아이언',
};

const RANK_LABELS: Record<string, string> = {
  I: '1', II: '2', III: '3', IV: '4',
};

export default function RankBadge({ tier, rank, lp, wins, losses }: RankBadgeProps) {
  const color = TIER_COLORS[tier] ?? '#888';
  const tierName = TIER_ROMAN[tier] ?? tier;
  const topTiers = ['CHALLENGER', 'GRANDMASTER', 'MASTER'];
  const isTopTier = topTiers.includes(tier);
  const winRate = Math.round((wins / (wins + losses || 1)) * 100);

  return (
    <div style={{
      display: 'flex',
      alignItems: 'center',
      gap: '16px',
      padding: '16px 20px',
      background: `linear-gradient(135deg, ${color}12 0%, transparent 60%)`,
      border: `1px solid ${color}33`,
      borderRadius: 'var(--radius-md)',
    }}>
      {/* 티어 아이콘 (텍스트 기반) */}
      <div style={{
        width: 52,
        height: 52,
        borderRadius: '50%',
        background: `radial-gradient(circle, ${color}22 0%, ${color}08 100%)`,
        border: `2px solid ${color}66`,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        fontSize: '11px',
        fontWeight: 700,
        color: color,
        letterSpacing: '-0.5px',
        boxShadow: `0 0 12px ${color}33`,
        flexShrink: 0,
        textAlign: 'center',
        lineHeight: 1.2,
      }}>
        {tier.slice(0, 3)}
      </div>

      {/* 티어 정보 */}
      <div style={{ flex: 1 }}>
        <div style={{ fontSize: '16px', fontWeight: 700, color }}>
          {tierName}{!isTopTier && ` ${RANK_LABELS[rank] ?? rank}`}
        </div>
        <div style={{ fontSize: '13px', color: 'var(--text-secondary)', marginTop: '2px' }}>
          {lp.toLocaleString()} LP
        </div>
        <div style={{ fontSize: '12px', color: 'var(--text-muted)', marginTop: '4px' }}>
          {wins}승 {losses}패{' '}
          <span style={{ color: winRate >= 50 ? 'var(--win)' : 'var(--loss)' }}>
            ({winRate}%)
          </span>
        </div>
      </div>
    </div>
  );
}

export function UnrankedBadge() {
  return (
    <div style={{
      padding: '14px 18px',
      background: 'var(--bg-glass)',
      border: '1px solid var(--border)',
      borderRadius: 'var(--radius-md)',
      display: 'flex',
      alignItems: 'center',
      gap: '12px',
    }}>
      <div style={{
        width: 40, height: 40,
        borderRadius: '50%',
        background: 'rgba(136,136,168,0.12)',
        border: '2px solid rgba(136,136,168,0.3)',
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        fontSize: '16px',
        flexShrink: 0,
      }}>
        ?
      </div>
      <div>
        <div style={{ fontSize: '14px', fontWeight: 700, color: 'var(--text-secondary)' }}>
          언랭크 / 조회 불가
        </div>
        <div style={{ fontSize: '11px', color: 'var(--text-muted)', marginTop: '2px' }}>
          챌린저·그마·마스터가 아닌 경우 Dev Key 제한으로<br />랭크 조회가 불가합니다
        </div>
      </div>
    </div>
  );
}
