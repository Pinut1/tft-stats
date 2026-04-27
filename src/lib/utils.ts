import { clsx, type ClassValue } from 'clsx';
import type { TFTMatch, MatchSummary } from '@/types/tft';

// ──────────────────────────────
//  클래스 유틸
// ──────────────────────────────
export function cn(...inputs: ClassValue[]) {
  return clsx(inputs);
}

// ──────────────────────────────
//  게임 시간 포맷
// ──────────────────────────────
export function formatGameLength(seconds: number): string {
  const m = Math.floor(seconds / 60);
  const s = Math.floor(seconds % 60);
  return `${m}분 ${s.toString().padStart(2, '0')}초`;
}

// ──────────────────────────────
//  날짜 포맷
// ──────────────────────────────
export function formatTimeAgo(timestamp: number): string {
  const now = Date.now();
  const diff = now - timestamp;
  const minutes = Math.floor(diff / 60000);
  const hours = Math.floor(diff / 3600000);
  const days = Math.floor(diff / 86400000);

  if (minutes < 1) return '방금 전';
  if (minutes < 60) return `${minutes}분 전`;
  if (hours < 24) return `${hours}시간 전`;
  if (days < 7) return `${days}일 전`;

  return new Date(timestamp).toLocaleDateString('ko-KR', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
}

// ──────────────────────────────
//  매치 → MatchSummary 변환
// ──────────────────────────────
export function extractMatchSummary(
  match: TFTMatch,
  puuid: string
): MatchSummary | null {
  const participant = match.info.participants.find((p) => p.puuid === puuid);
  if (!participant) return null;

  // 활성화된 특성만 (num_units > 0)
  const activeTraits = participant.traits
    .filter((t) => t.num_units > 0)
    .sort((a, b) => b.style - a.style || b.num_units - a.num_units);

  return {
    matchId: match.metadata.match_id,
    placement: participant.placement,
    level: participant.level,
    traits: activeTraits.slice(0, 5), // 상위 5개
    units: participant.units.sort((a, b) => b.tier - a.tier || b.rarity - a.rarity),
    augments: participant.augments,
    gameLength: match.info.game_length,
    gameDatetime: match.info.game_datetime,
    queueId: match.info.queue_id,
  };
}

// ──────────────────────────────
//  랭크 헬퍼
// ──────────────────────────────
export function getRankDisplayName(tier: string, rank: string): string {
  const topTiers = ['CHALLENGER', 'GRANDMASTER', 'MASTER'];
  if (topTiers.includes(tier)) return tier;
  const rankMap: Record<string, string> = {
    I: '1',
    II: '2',
    III: '3',
    IV: '4',
  };
  return `${tier} ${rankMap[rank] ?? rank}`;
}

export function getWinRate(wins: number, losses: number): number {
  const total = wins + losses;
  if (total === 0) return 0;
  return Math.round((wins / total) * 100);
}

// ──────────────────────────────
//  코스트(색상) 헬퍼
// ──────────────────────────────
export const COST_COLORS: Record<number, string> = {
  1: '#808080',
  2: '#1db954',
  3: '#5b93d3',
  4: '#c440c0',
  5: '#f4c874',
};

export function getCostColor(cost: number): string {
  return COST_COLORS[cost] ?? '#808080';
}
