import type {
  RiotAccount,
  TFTSummoner,
  LeagueEntry,
  TFTMatch,
  Region,
  RoutingRegion,
  REGION_MAP,
} from '@/types/tft';

// ──────────────────────────────
//  상수
// ──────────────────────────────

const regionRouting: Record<Region, RoutingRegion> = {
  kr: 'asia',
  na: 'americas',
  euw: 'europe',
  eune: 'europe',
  jp: 'asia',
};

const API_KEY = process.env.RIOT_API_KEY!;

// ──────────────────────────────
//  공통 fetch 래퍼
// ──────────────────────────────

async function riotFetch<T>(url: string, revalidate = 60): Promise<T> {
  const res = await fetch(url, {
    headers: { 'X-Riot-Token': API_KEY },
    next: { revalidate },
  });

  if (!res.ok) {
    let body = '';
    try { body = await res.text(); } catch {}
    console.error(`[Riot API] ${res.status} ${res.statusText}\nURL: ${url}\nBody: ${body}`);

    if (res.status === 401) throw new Error('UNAUTHORIZED');
    if (res.status === 403) throw new Error('FORBIDDEN');
    if (res.status === 404) throw new Error('NOT_FOUND');
    if (res.status === 429) throw new Error('RATE_LIMIT');
    throw new Error(`RIOT_API_ERROR_${res.status}`);
  }

  return res.json() as Promise<T>;
}

async function riotFetchSafe<T>(url: string, revalidate = 60): Promise<T | null> {
  try {
    return await riotFetch<T>(url, revalidate);
  } catch {
    return null;
  }
}

// ──────────────────────────────
//  Account API
// ──────────────────────────────

export async function getAccountByRiotId(
  gameName: string,
  tagLine: string,
  routing: RoutingRegion = 'asia'
): Promise<RiotAccount> {
  const url = `https://${routing}.api.riotgames.com/riot/account/v1/accounts/by-riot-id/${encodeURIComponent(gameName)}/${encodeURIComponent(tagLine)}`;
  return riotFetch<RiotAccount>(url);
}

// ──────────────────────────────
//  TFT Summoner API
// ──────────────────────────────

export async function getSummonerByPuuid(
  puuid: string,
  region: Region = 'kr'
): Promise<TFTSummoner> {
  const url = `https://${region}.api.riotgames.com/tft/summoner/v1/summoners/by-puuid/${puuid}`;
  return riotFetch<TFTSummoner>(url);
}

// ──────────────────────────────
//  TFT League API
//  Development Key 제한:
//  - tft-summoner-v1 은 RSO 전용 → summonerId 없음
//  - /entries/by-puuid/{puuid} 미지원 (400)
//  → 챌/그마/마스터 리스트(puuid 포함) 우선 검색
//    그 외 티어는 페이지 순회 (최대 2페이지, 비용 절감)
// ──────────────────────────────

interface LeagueListEntry {
  puuid?: string;
  summonerId?: string;
  leaguePoints: number;
  wins: number;
  losses: number;
  tier?: string;
  rank?: string;
  queueType?: string;
  veteran?: boolean;
  inactive?: boolean;
  freshBlood?: boolean;
  hotStreak?: boolean;
}

interface LeagueList {
  tier: string;
  entries: LeagueListEntry[];
}

/**
 * PUUID로 TFT 랭크 정보 조회 (dev key 호환)
 *
 * Dev key 제한:
 * - tft-summoner-v1 RSO 전용 → summonerId 없음
 * - /entries/by-puuid 미지원
 * - rate limit: 20 req/s, 100 req/2min
 *
 * 전략: 챌/그마/마스터 리스트(puuid 포함)에서 검색 (각 1회 요청)
 *       그 이하 티어는 전체 순회 불가 → null 반환 (UI에서 "언랭크" 표시)
 */
export async function getLeagueEntryByPuuid(
  puuid: string,
  region: Region = 'kr'
): Promise<LeagueEntry | null> {
  const base = `https://${region}.api.riotgames.com/tft/league/v1`;

  // 챌린저 → 그마 → 마스터 순으로 검색 (총 3회 요청)
  const topTiers = ['challenger', 'grandmaster', 'master'] as const;
  for (const tier of topTiers) {
    const data = await riotFetchSafe<LeagueList>(
      `${base}/${tier}?queue=RANKED_TFT`,
      300
    );
    if (data?.entries) {
      const found = data.entries.find((e) => e.puuid === puuid);
      if (found) {
        return {
          leagueId: data.tier ?? tier,
          summonerId: found.summonerId ?? '',
          queueType: 'RANKED_TFT',
          tier: tier.toUpperCase(),
          rank: 'I',
          leaguePoints: found.leaguePoints,
          wins: found.wins,
          losses: found.losses,
          hotStreak: found.hotStreak ?? false,
          veteran: found.veteran ?? false,
          freshBlood: found.freshBlood ?? false,
          inactive: found.inactive ?? false,
        };
      }
    }
  }

  // 다이아 이하는 dev key로 조회 불가 (summonerId 없어서 by-summoner 미사용,
  // by-puuid 엔드포인트 미지원, 전체 페이지 순회 시 rate limit 초과)
  return null;
}

// ──────────────────────────────
//  TFT Match API
// ──────────────────────────────

export async function getMatchIdsByPuuid(
  puuid: string,
  routing: RoutingRegion = 'asia',
  count = 20
): Promise<string[]> {
  const url = `https://${routing}.api.riotgames.com/tft/match/v1/matches/by-puuid/${puuid}/ids?count=${count}`;
  return riotFetch<string[]>(url);
}

export async function getMatchById(
  matchId: string,
  routing: RoutingRegion = 'asia'
): Promise<TFTMatch> {
  const url = `https://${routing}.api.riotgames.com/tft/match/v1/matches/${matchId}`;
  return riotFetch<TFTMatch>(url);
}

// ──────────────────────────────
//  Convenience helpers
// ──────────────────────────────

export async function getFullProfile(
  gameName: string,
  tagLine: string,
  region: Region = 'kr'
) {
  const routing = regionRouting[region];

  // 1. PUUID 조회
  const account = await getAccountByRiotId(gameName, tagLine, routing);

  // 2. 소환사 정보(레벨/아이콘) + 매치 목록 병렬 조회
  const [summonerResult, matchIdsResult] = await Promise.allSettled([
    getSummonerByPuuid(account.puuid, region),
    getMatchIdsByPuuid(account.puuid, routing, 20),
  ]);

  const summoner = summonerResult.status === 'fulfilled' ? summonerResult.value : null;
  const resolvedMatchIds = matchIdsResult.status === 'fulfilled' ? matchIdsResult.value : [];

  // 3. 랭크 조회 (PUUID 기반 순회 검색)
  let rankedEntry: LeagueEntry | null = null;
  try {
    rankedEntry = await getLeagueEntryByPuuid(account.puuid, region);
  } catch (e) {
    console.error('[League] 랭크 조회 실패:', e);
  }

  return { account, summoner, league: rankedEntry, matchIds: resolvedMatchIds };
}
