/**
 * Data Dragon 유틸리티
 * TFT 챔피언/특성/아이템 이미지 URL 및 정적 데이터를 가져옵니다.
 */

const DDRAGON_BASE = 'https://ddragon.leagueoflegends.com';

// ──────────────────────────────
//  버전 조회 (최신 패치)
// ──────────────────────────────

let _cachedVersion: string | null = null;

export async function getLatestVersion(): Promise<string> {
  if (_cachedVersion) return _cachedVersion;

  const res = await fetch(`${DDRAGON_BASE}/api/versions.json`, {
    next: { revalidate: 3600 }, // 1시간 캐시
  });
  const versions: string[] = await res.json();
  _cachedVersion = versions[0];
  return _cachedVersion;
}

// ──────────────────────────────
//  이미지 URL 헬퍼
// ──────────────────────────────

export function getChampionImageUrl(characterId: string, version: string): string {
  // TFT 챔피언 이미지는 DDragon tft-champion 경로 사용
  // characterId 예: "TFT14_Annie", "TFT14_Veigar"
  return `${DDRAGON_BASE}/cdn/${version}/img/tft-champion/${characterId}.png`;
}

export function getChampionTileUrl(characterId: string, version: string): string {
  // 타일 이미지 (정사각형 초상화) - 경로 패턴이 다름
  return `${DDRAGON_BASE}/cdn/${version}/img/tft-champion/${characterId}.png`;
}

export function getTraitImageUrl(traitName: string, version: string): string {
  // trait name은 "TFT14_Akademia" 형식
  return `${DDRAGON_BASE}/cdn/${version}/img/tft-trait/${traitName}.png`;
}

export function getItemImageUrl(itemName: string, version: string): string {
  return `${DDRAGON_BASE}/cdn/${version}/img/tft-item/${itemName}.png`;
}

export function getProfileIconUrl(iconId: number, version: string): string {
  return `${DDRAGON_BASE}/cdn/${version}/img/profileicon/${iconId}.png`;
}

// ──────────────────────────────
//  정적 JSON 데이터 (서버에서만 호출)
// ──────────────────────────────

export interface ChampionData {
  [key: string]: {
    id: string;
    name: string;
    cost: number;
    image: { full: string };
  };
}

export interface TraitData {
  [key: string]: {
    id: string;
    name: string;
    image: { full: string };
  };
}

export interface ItemData {
  [key: string]: {
    id: string;
    name: string;
    image: { full: string };
    description?: string;
  };
}

export async function getChampionData(version: string): Promise<ChampionData> {
  const res = await fetch(
    `${DDRAGON_BASE}/cdn/${version}/data/ko_KR/tft-champion.json`,
    { next: { revalidate: 3600 } }
  );
  const json = await res.json();
  return json.data as ChampionData;
}

export async function getTraitData(version: string): Promise<TraitData> {
  const res = await fetch(
    `${DDRAGON_BASE}/cdn/${version}/data/ko_KR/tft-trait.json`,
    { next: { revalidate: 3600 } }
  );
  const json = await res.json();
  return json.data as TraitData;
}

export async function getItemData(version: string): Promise<ItemData> {
  const res = await fetch(
    `${DDRAGON_BASE}/cdn/${version}/data/ko_KR/tft-item.json`,
    { next: { revalidate: 3600 } }
  );
  const json = await res.json();
  return json.data as ItemData;
}

// ──────────────────────────────
//  오그먼트 이름 한글화 (간단 매핑)
// ──────────────────────────────

export function formatAugmentName(augmentId: string): string {
  // "TFT14_Augment_HealthBoost1" -> "Health Boost I" 형태로 정리
  return augmentId
    .replace(/^TFT\d+_Augment_/, '')
    .replace(/([a-z])([A-Z])/g, '$1 $2')
    .replace(/(\d+)$/, (n) => ['', 'I', 'II', 'III'][parseInt(n)] ?? n);
}

// ──────────────────────────────
//  배치 아이콘 헬퍼
// ──────────────────────────────

export function getPlacementLabel(placement: number): string {
  const labels: Record<number, string> = {
    1: '🥇 1등',
    2: '🥈 2등',
    3: '🥉 3등',
    4: '4등',
    5: '5등',
    6: '6등',
    7: '7등',
    8: '8등',
  };
  return labels[placement] ?? `${placement}등`;
}

export function isWin(placement: number): boolean {
  return placement <= 4;
}

// ──────────────────────────────
//  CDragon 한국어 이름 맵
// ──────────────────────────────

export async function getAugmentNameMap(): Promise<Map<string, string>> {
  try {
    const res = await fetch(
      'https://raw.communitydragon.org/latest/cdragon/tft/ko_kr.json',
      { next: { revalidate: 3600 } }
    );
    if (!res.ok) return new Map();
    const data = await res.json() as {
      items?: Array<{ apiName?: string; name?: string }>;
    };
    const map = new Map<string, string>();
    for (const item of (data.items ?? [])) {
      if (item.apiName && item.name) map.set(item.apiName, item.name);
    }
    return map;
  } catch {
    return new Map();
  }
}
