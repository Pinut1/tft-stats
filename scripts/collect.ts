/**
 * 메타 데이터 수집 스크립트 (GitHub Actions에서 실행)
 *
 * 실행: npx tsx scripts/collect.ts
 * 환경변수: RIOT_API_KEY, SUPABASE_URL, SUPABASE_SERVICE_KEY
 */

import { createClient } from '@supabase/supabase-js';
import { aggregateMetaStats } from '../src/lib/meta-stats.js';

// ──────────────────────────────
//  설정
// ──────────────────────────────

const REGION  = 'kr';
const ROUTING = 'asia';
const RIOT_API_KEY        = process.env.RIOT_API_KEY!;
const SUPABASE_URL        = process.env.SUPABASE_URL!;
const SUPABASE_SERVICE_KEY = process.env.SUPABASE_SERVICE_KEY!;

const MAX_PLAYERS        = 600;   // 상위 600명
const MATCHES_PER_PLAYER = 3;     // 1인당 최근 3판
const MAX_NEW_MATCHES    = 150;   // 회당 신규 최대 150판
const STATS_WINDOW_DAYS  = 7;

// dev key: 100 req / 2min = 0.83 req/s → 배치 10개 * 12s 간격
const BATCH_SIZE_IDS     = 10;
const BATCH_DELAY_IDS    = 12000;  // 12s
const BATCH_SIZE_MATCHES = 10;
const BATCH_DELAY_MATCHES = 12000; // 12s

const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_KEY);

// ──────────────────────────────
//  Riot API 헬퍼
// ──────────────────────────────

async function sleep(ms: number) {
  return new Promise((r) => setTimeout(r, ms));
}

async function riotGet<T>(url: string, retries = 2): Promise<T | null> {
  for (let i = 0; i < retries; i++) {
    try {
      const res = await fetch(url, { headers: { 'X-Riot-Token': RIOT_API_KEY } });

      if (res.status === 429) {
        const wait = parseInt(res.headers.get('Retry-After') || '12') * 1000;
        console.log(`  Rate limited — waiting ${wait / 1000}s`);
        await sleep(wait);
        continue;
      }
      if (!res.ok) {
        console.warn(`  [${res.status}] ${url.slice(0, 80)}`);
        return null;
      }
      return res.json() as Promise<T>;
    } catch (e) {
      console.warn(`  fetch error: ${e}`);
      if (i < retries - 1) await sleep(2000);
    }
  }
  return null;
}

// 배치 요청: 100/2min rate limit 준수
async function batchGet<T>(urls: string[], batchSize: number, delayMs: number): Promise<(T | null)[]> {
  const results: (T | null)[] = [];
  for (let i = 0; i < urls.length; i += batchSize) {
    const batch = urls.slice(i, i + batchSize);
    const settled = await Promise.allSettled(batch.map((u) => riotGet<T>(u)));
    for (const r of settled) {
      results.push(r.status === 'fulfilled' ? r.value : null);
    }
    if (i + batchSize < urls.length) {
      const elapsed = Math.round((i + batchSize) / urls.length * 100);
      console.log(`    ${i + batchSize}/${urls.length} (${elapsed}%) — ${delayMs / 1000}s 대기 중...`);
      await sleep(delayMs);
    }
  }
  return results;
}

// ──────────────────────────────
//  DDragon 이름 맵
// ──────────────────────────────

async function getNameMaps() {
  const versionsRes = await fetch('https://ddragon.leagueoflegends.com/api/versions.json');
  const versions: string[] = await versionsRes.json();
  const version = versions[0];

  const [traitRes, augRes] = await Promise.all([
    fetch(`https://ddragon.leagueoflegends.com/cdn/${version}/data/ko_KR/tft-trait.json`),
    fetch(`https://ddragon.leagueoflegends.com/cdn/${version}/data/ko_KR/tft-augments.json`),
  ]);

  const traitJson = await traitRes.json();
  const augJson = await augRes.json();

  const traits = new Map<string, string>();
  for (const [id, v] of Object.entries<{ name: string }>(traitJson.data ?? {})) {
    traits.set(id, v.name);
  }
  const augments = new Map<string, string>();
  for (const [id, v] of Object.entries<{ name: string }>(augJson.data ?? {})) {
    augments.set(id, v.name);
  }
  return { traits, augments };
}

// ──────────────────────────────
//  상위 600명 PUUID 수집
// ──────────────────────────────

async function getTopTierPuuids(): Promise<string[]> {
  console.log(`  챌린저/그마 상위 ${MAX_PLAYERS}명 PUUID 수집 중...`);

  const [challenger, grandmaster] = await Promise.all([
    riotGet<{ entries: { puuid?: string; leaguePoints: number }[] }>(
      `https://${REGION}.api.riotgames.com/tft/league/v1/challenger?queue=RANKED_TFT`
    ),
    riotGet<{ entries: { puuid?: string; leaguePoints: number }[] }>(
      `https://${REGION}.api.riotgames.com/tft/league/v1/grandmaster?queue=RANKED_TFT`
    ),
  ]);

  // LP 내림차순 정렬 후 상위 MAX_PLAYERS명
  const allEntries = [
    ...(challenger?.entries ?? []),
    ...(grandmaster?.entries ?? []),
  ].sort((a, b) => b.leaguePoints - a.leaguePoints);

  const puuids = Array.from(
    new Set(allEntries.filter((e) => e.puuid).map((e) => e.puuid!))
  ).slice(0, MAX_PLAYERS);

  console.log(`  → ${puuids.length}명`);
  return puuids;
}

// ──────────────────────────────
//  신규 매치 ID 추출
// ──────────────────────────────

async function getNewMatchIds(puuids: string[]): Promise<string[]> {
  console.log(`  매치 ID 수집 중 (1인당 ${MATCHES_PER_PLAYER}판)...`);

  const urls = puuids.map(
    (p) => `https://${ROUTING}.api.riotgames.com/tft/match/v1/matches/by-puuid/${p}/ids?count=${MATCHES_PER_PLAYER}`
  );
  const results = await batchGet<string[]>(urls, BATCH_SIZE_IDS, BATCH_DELAY_IDS);

  const allIds = new Set<string>();
  for (const r of results) if (r) r.forEach((id) => allIds.add(id));
  console.log(`  → 전체 매치 ID ${allIds.size}개`);

  // 이미 저장된 매치 제외
  const idArray = Array.from(allIds);
  const { data: existing } = await supabase
    .from('participants')
    .select('match_id')
    .in('match_id', idArray.slice(0, 1000));

  const existingSet = new Set((existing ?? []).map((r: { match_id: string }) => r.match_id));
  const newIds = idArray.filter((id) => !existingSet.has(id)).slice(0, MAX_NEW_MATCHES);

  console.log(`  → 신규 ${newIds.length}개 (기존 ${existingSet.size}개 스킵)`);
  return newIds;
}

// ──────────────────────────────
//  매치 상세 수집 및 DB 저장
// ──────────────────────────────

interface RiotMatch {
  metadata: { match_id: string };
  info: {
    queue_id: number;
    game_datetime: number;
    game_version: string;
    participants: {
      puuid: string;
      placement: number;
      level: number;
      traits: unknown[];
      units: unknown[];
      augments: string[];
    }[];
  };
}

async function fetchAndStoreMatches(matchIds: string[]): Promise<RiotMatch[]> {
  console.log(`  매치 상세 ${matchIds.length}개 수집 중...`);

  const urls = matchIds.map(
    (id) => `https://${ROUTING}.api.riotgames.com/tft/match/v1/matches/${id}`
  );
  const results = await batchGet<RiotMatch>(urls, BATCH_SIZE_MATCHES, BATCH_DELAY_MATCHES);
  const matches = results.filter((r): r is RiotMatch => r !== null && r.info.queue_id === 1100);

  const rows = matches.flatMap((m) =>
    m.info.participants.map((p) => ({
      match_id: m.metadata.match_id,
      puuid: p.puuid,
      placement: p.placement,
      level: p.level,
      traits: p.traits ?? [],
      units: p.units ?? [],
      augments: p.augments ?? [],
      game_datetime: m.info.game_datetime,
      patch_version: m.info.game_version?.split(' ')[0] ?? null,
    }))
  );

  if (rows.length > 0) {
    const { error } = await supabase
      .from('participants')
      .upsert(rows, { onConflict: 'match_id,puuid' });
    if (error) console.error('  DB 저장 오류:', error.message);
    else console.log(`  → ${rows.length}개 참가자 저장 완료`);
  }

  return matches;
}

// ──────────────────────────────
//  메타 집계 및 캐시 갱신
// ──────────────────────────────

async function updateMetaCache(nameMaps: { traits: Map<string, string>; augments: Map<string, string> }) {
  console.log(`  최근 ${STATS_WINDOW_DAYS}일 데이터 집계 중...`);

  const since = Date.now() - STATS_WINDOW_DAYS * 24 * 60 * 60 * 1000;
  const { data: rows, error } = await supabase
    .from('participants')
    .select('match_id, puuid, placement, level, traits, units, augments, game_datetime')
    .gte('game_datetime', since)
    .order('game_datetime', { ascending: false })
    .limit(100000);

  if (error || !rows || rows.length === 0) {
    console.warn('  집계할 데이터 없음');
    return;
  }

  const matchMap = new Map<string, typeof rows>();
  for (const r of rows) {
    const arr = matchMap.get(r.match_id) ?? [];
    arr.push(r);
    matchMap.set(r.match_id, arr);
  }

  const fakeMatches = Array.from(matchMap.values()).map((participants) => ({
    metadata: { data_version: '5', match_id: participants[0].match_id, participants: [] as string[] },
    info: {
      queue_id: 1100 as const,
      game_datetime: participants[0].game_datetime,
      game_length: 0,
      game_version: '',
      tft_game_type: 'standard',
      tft_set_core_name: '',
      tft_set_number: 0,
      participants: participants.map((p) => ({
        puuid: p.puuid,
        placement: p.placement,
        level: p.level ?? 8,
        traits: p.traits as never,
        units: p.units as never,
        augments: p.augments as never,
        gold_left: 0, last_round: 0, players_eliminated: 0,
        time_eliminated: 0, total_damage_to_players: 0,
      })),
    },
  }));

  const stats = aggregateMetaStats(fakeMatches, nameMaps);
  console.log(`  → ${stats.totalGames}게임, ${stats.comps.length}덱 집계 완료`);

  await supabase.from('meta_cache').insert({ data: stats });

  // 오래된 캐시 3개 초과분 삭제
  const { data: old } = await supabase
    .from('meta_cache')
    .select('id')
    .order('computed_at', { ascending: false })
    .range(3, 9999);
  if (old && old.length > 0) {
    await supabase.from('meta_cache').delete().in('id', old.map((r: { id: number }) => r.id));
  }
  console.log('  meta_cache 갱신 완료');
}

// ──────────────────────────────
//  메인
// ──────────────────────────────

async function main() {
  console.log(`[collect] 시작 — ${new Date().toISOString()}`);
  console.log(`  설정: 상위 ${MAX_PLAYERS}명 / 1인 ${MATCHES_PER_PLAYER}판 / 신규 최대 ${MAX_NEW_MATCHES}판`);

  if (!RIOT_API_KEY || !SUPABASE_URL || !SUPABASE_SERVICE_KEY) {
    console.error('환경변수 누락');
    process.exit(1);
  }

  const t0 = Date.now();

  const [puuids, nameMaps] = await Promise.all([
    getTopTierPuuids(),
    getNameMaps(),
  ]);

  const newMatchIds = await getNewMatchIds(puuids);

  if (newMatchIds.length > 0) {
    await fetchAndStoreMatches(newMatchIds);
  } else {
    console.log('  신규 매치 없음 — 집계만 진행');
  }

  await updateMetaCache(nameMaps);

  const elapsed = ((Date.now() - t0) / 1000).toFixed(1);
  console.log(`[collect] 완료 — ${elapsed}s`);
}

main().catch((e) => { console.error(e); process.exit(1); });
