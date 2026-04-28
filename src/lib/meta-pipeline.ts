/**
 * 메타 파이프라인
 *
 * 학습 포인트 - Next.js 캐싱 전략:
 * - unstable_cache 대신 각 fetch 호출에 next: { revalidate } 적용
 * - 이렇게 하면 개별 Riot API 응답이 1시간 캐시됨
 * - 페이지 최초 로드: 15~20초 (실제 API 호출)
 * - 이후 로드: <1초 (캐시된 응답으로 집계만 실행)
 */

import { aggregateMetaStats } from './meta-stats';
import { getLatestVersion, getTraitData, getAugmentNameMap } from './ddragon';
import type { TFTMatch } from '@/types/tft';

const REGION = 'kr';
const ROUTING = 'asia';

// ──────────────────────────────
//  fetch 헬퍼 - revalidate 적용
// ──────────────────────────────

async function riotGet<T>(url: string, revalidate = 3600): Promise<T | null> {
  try {
    const res = await fetch(url, {
      headers: { 'X-Riot-Token': process.env.RIOT_API_KEY! },
      next: { revalidate }, // 이 URL의 응답을 1시간 캐시
    });
    if (!res.ok) {
      console.warn(`[Riot] ${res.status} ${url.slice(0, 80)}`);
      return null;
    }
    return res.json() as Promise<T>;
  } catch (e) {
    console.warn(`[Riot] fetch error: ${e}`);
    return null;
  }
}

// ──────────────────────────────
//  파이프라인 단계
// ──────────────────────────────

async function getTopTierPuuids(): Promise<string[]> {
  // 챌린저 / 그마 / 마스터: 리그 전체 목록 한 번에 가져옴
  const [challenger, grandmaster, master] = await Promise.all([
    riotGet<{ entries: { puuid?: string; leaguePoints: number }[] }>(
      `https://${REGION}.api.riotgames.com/tft/league/v1/challenger?queue=RANKED_TFT`
    ),
    riotGet<{ entries: { puuid?: string; leaguePoints: number }[] }>(
      `https://${REGION}.api.riotgames.com/tft/league/v1/grandmaster?queue=RANKED_TFT`
    ),
    riotGet<{ entries: { puuid?: string; leaguePoints: number }[] }>(
      `https://${REGION}.api.riotgames.com/tft/league/v1/master?queue=RANKED_TFT`
    ),
  ]);

  // 다이아 I 1페이지 (puuid 없음 → summonerId만 있어서 별도 변환 불필요, puuid 필드 있는 경우만 사용)
  const diamond1 = await riotGet<{ puuid?: string; leaguePoints: number }[]>(
    `https://${REGION}.api.riotgames.com/tft/league/v1/entries/DIAMOND/I?queue=RANKED_TFT&page=1`
  );

  const puuids = new Set<string>();

  for (const league of [challenger, grandmaster, master]) {
    for (const e of league?.entries ?? []) {
      if (e.puuid) puuids.add(e.puuid);
    }
  }
  for (const e of diamond1 ?? []) {
    if (e.puuid) puuids.add(e.puuid);
  }

  return Array.from(puuids);
}

async function getMatchIds(puuids: string[], matchesPerPlayer = 8): Promise<string[]> {
  // 병렬 요청으로 속도 개선 (각 응답은 개별 캐시됨)
  const results = await Promise.allSettled(
    puuids.map((puuid) =>
      riotGet<string[]>(
        `https://${ROUTING}.api.riotgames.com/tft/match/v1/matches/by-puuid/${puuid}/ids?count=${matchesPerPlayer}`
      )
    )
  );

  const allIds = new Set<string>();
  for (const r of results) {
    if (r.status === 'fulfilled' && r.value) {
      r.value.forEach((id) => allIds.add(id));
    }
  }
  return Array.from(allIds);
}

async function fetchMatches(matchIds: string[]): Promise<TFTMatch[]> {
  // 10개씩 병렬 처리
  const results: TFTMatch[] = [];
  const CHUNK = 10;
  for (let i = 0; i < matchIds.length; i += CHUNK) {
    const chunk = matchIds.slice(i, i + CHUNK);
    const settled = await Promise.allSettled(
      chunk.map((id) =>
        riotGet<TFTMatch>(`https://${ROUTING}.api.riotgames.com/tft/match/v1/matches/${id}`)
      )
    );
    for (const r of settled) {
      if (r.status === 'fulfilled' && r.value) results.push(r.value);
    }
  }
  return results;
}

// ──────────────────────────────
//  메인 파이프라인 (캐시 없음 - fetch 레벨에서 캐시)
// ──────────────────────────────

export async function runMetaPipeline() {
  console.log('[Meta] 파이프라인 시작');
  const t0 = Date.now();

  const puuids = await getTopTierPuuids();
  console.log(`[Meta] PUUID ${puuids.length}개 (챌린저+그마+마스터+다이아I)`);
  if (puuids.length === 0) return null;

  const matchIds = (await getMatchIds(puuids, 3)).slice(0, 150);
  console.log(`[Meta] 매치 ID ${matchIds.length}개`);
  if (matchIds.length === 0) return null;

  const matches = await fetchMatches(matchIds);
  console.log(`[Meta] 매치 ${matches.length}개 수집`);

  // 한국어 이름 맵 병렬 조회 (fetch 캐시로 중복 요청 없음)
  const [version, augmentNames] = await Promise.all([
    getLatestVersion(),
    getAugmentNameMap(),
  ]);
  const traitData = await getTraitData(version);
  const traitNames = new Map(Object.entries(traitData).map(([k, v]) => [k, v.name]));

  const stats = aggregateMetaStats(matches, { traits: traitNames, augments: augmentNames });
  console.log(`[Meta] 완료: ${stats.totalGames}게임, ${((Date.now() - t0) / 1000).toFixed(1)}s`);

  return stats;
}
