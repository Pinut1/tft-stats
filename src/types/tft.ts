// ──────────────────────────────
//  Riot API 응답 타입
// ──────────────────────────────

export interface RiotAccount {
  puuid: string;
  gameName: string;
  tagLine: string;
}

export interface TFTSummoner {
  id: string;
  accountId: string;
  puuid: string;
  profileIconId: number;
  revisionDate: number;
  summonerLevel: number;
}

export interface LeagueEntry {
  leagueId: string;
  summonerId: string;
  queueType: string;
  tier: string;
  rank: string;
  leaguePoints: number;
  wins: number;
  losses: number;
  hotStreak: boolean;
  veteran: boolean;
  freshBlood: boolean;
  inactive: boolean;
}

export interface TFTParticipant {
  augments: string[];
  gold_left: number;
  last_round: number;
  level: number;
  placement: number;
  players_eliminated: number;
  puuid: string;
  time_eliminated: number;
  total_damage_to_players: number;
  traits: TFTTrait[];
  units: TFTUnit[];
  riotIdGameName?: string;
  riotIdTagline?: string;
}

export interface TFTTrait {
  name: string;
  num_units: number;
  style: number; // 0=없음, 1=동, 2=은, 3=금, 4=크로마틱
  tier_current: number;
  tier_total: number;
}

export interface TFTUnit {
  character_id: string;
  chosen?: string;
  itemNames: string[];
  name: string;
  rarity: number;
  tier: number; // 별 개수
}

export interface TFTMatch {
  metadata: {
    data_version: string;
    match_id: string;
    participants: string[];
  };
  info: {
    game_datetime: number;
    game_length: number;
    game_variation?: string;
    game_version: string;
    participants: TFTParticipant[];
    queue_id: number;
    tft_game_type: string;
    tft_set_core_name: string;
    tft_set_number: number;
  };
}

// ──────────────────────────────
//  내부 가공 타입
// ──────────────────────────────

export interface SummonerProfile {
  account: RiotAccount;
  summoner: TFTSummoner;
  league: LeagueEntry | null;
}

export interface MatchSummary {
  matchId: string;
  placement: number;
  level: number;
  traits: TFTTrait[];
  units: TFTUnit[];
  augments: string[];
  gameLength: number;
  gameDatetime: number;
  queueId: number;
}

// ──────────────────────────────
//  Data Dragon 타입
// ──────────────────────────────

export interface DDragonVersion {
  version: string;
}

export interface DDragonChampion {
  id: string;
  name: string;
  image: { full: string };
  cost: number;
}

export interface DDragonTrait {
  id: string;
  name: string;
  image: { full: string };
}

export interface DDragonItem {
  id: string;
  name: string;
  image: { full: string };
}

// ──────────────────────────────
//  UI 유틸 타입
// ──────────────────────────────

export type Region = 'kr' | 'na' | 'euw' | 'eune' | 'jp';
export type RoutingRegion = 'asia' | 'americas' | 'europe';

export const REGION_MAP: Record<Region, RoutingRegion> = {
  kr: 'asia',
  na: 'americas',
  euw: 'europe',
  eune: 'europe',
  jp: 'asia',
};

export const TIER_ORDER = [
  'CHALLENGER', 'GRANDMASTER', 'MASTER',
  'DIAMOND', 'EMERALD', 'PLATINUM',
  'GOLD', 'SILVER', 'BRONZE', 'IRON',
];

export const TIER_COLORS: Record<string, string> = {
  CHALLENGER: '#f4c874',
  GRANDMASTER: '#cd4444',
  MASTER: '#9d48e0',
  DIAMOND: '#57a8e0',
  EMERALD: '#3ea97a',
  PLATINUM: '#4fbfbf',
  GOLD: '#c89b3c',
  SILVER: '#8c9cb0',
  BRONZE: '#8c5a28',
  IRON: '#6c706a',
};

export const PLACEMENT_COLORS: Record<number, string> = {
  1: '#FFD700',
  2: '#C0C0C0',
  3: '#CD7F32',
  4: '#7dd87d',
};

export const TRAIT_STYLE_COLORS: Record<number, string> = {
  0: '#555',
  1: '#cd7f32', // 동
  2: '#c0c0c0', // 은
  3: '#ffd700', // 금
  4: '#b267e6', // 크로마틱
};
