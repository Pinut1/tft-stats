import type { TFTMatch } from '@/types/tft';

// ──────────────────────────────
//  집계 결과 타입
// ──────────────────────────────

export interface TraitStat {
  traitName: string;
  displayName: string;
  gamesPlayed: number;
  avgPlacement: number;
  top4Rate: number;
  top1Rate: number;
}

export interface UnitStat {
  characterId: string;
  name: string;
  rarity: number;
  gamesPlayed: number;
  avgPlacement: number;
  top4Rate: number;
  top1Rate: number;
  avgItems: number;
}

export interface AugmentStat {
  augmentId: string;
  displayName: string;
  gamesPlayed: number;
  avgPlacement: number;
  top4Rate: number;
  top1Rate: number;
}

export interface CompUnit {
  characterId: string;
  name: string;
  rarity: number;
  count: number;
  itemNames: string[];
}

export interface CompStat {
  compKey: string;
  displayName: string;
  gamesPlayed: number;
  avgPlacement: number;
  top4Rate: number;
  top1Rate: number;
  coreUnits: CompUnit[];
}

export interface MetaStats {
  totalGames: number;
  totalParticipants: number;
  lastUpdated: string;
  traits: TraitStat[];
  units: UnitStat[];
  augments: AugmentStat[];
  comps: CompStat[];
}

// ──────────────────────────────
//  이름 정규화 헬퍼
// ──────────────────────────────

function cleanTraitName(raw: string): string {
  return raw
    .replace(/^TFT\d+_/, '')
    .replace(/([a-z])([A-Z])/g, '$1 $2');
}

function cleanAugmentName(raw: string): string {
  return raw
    .replace(/^TFT\d+_Augment_/, '')
    .replace(/([a-z])([A-Z])/g, '$1 $2')
    .replace(/(\d+)$/, (n) => ['', ' I', ' II', ' III'][parseInt(n)] ?? n);
}

function cleanUnitName(id: string): string {
  return id.replace(/^TFT\d+_/, '').replace(/([a-z])([A-Z])/g, '$1 $2');
}

// ──────────────────────────────
//  유닛 기반 클러스터링
// ──────────────────────────────

interface PlayerEntry {
  unitSet: Set<string>;
  units: { character_id: string; name: string; rarity: number; itemNames: string[] }[];
  placement: number;
}

// Jaccard 유사도: 두 유닛 집합의 겹침 비율
function jaccard(a: Set<string>, b: Set<string>): number {
  let intersection = 0;
  for (const id of a) if (b.has(id)) intersection++;
  const union = a.size + b.size - intersection;
  return union === 0 ? 0 : intersection / union;
}

const CLUSTER_THRESHOLD = 0.42;

/**
 * 그리디 클러스터링:
 * - 각 플레이어를 가장 유사한 기존 클러스터에 배정
 * - 유사도가 threshold 미만이면 새 클러스터 생성
 * - 클러스터 centroid는 멤버의 40% 이상이 쓴 유닛으로 갱신
 */
function clusterPlayers(entries: PlayerEntry[]): PlayerEntry[][] {
  // 상위권(1~4등) 게임을 먼저 처리해 클러스터가 강한 덱 중심으로 형성되게 함
  const sorted = [...entries].sort((a, b) => a.placement - b.placement);

  const clusters: PlayerEntry[][] = [];
  const centroids: Set<string>[] = [];

  for (const entry of sorted) {
    let bestIdx = -1;
    let bestSim = CLUSTER_THRESHOLD;

    for (let i = 0; i < centroids.length; i++) {
      const sim = jaccard(entry.unitSet, centroids[i]);
      if (sim > bestSim) { bestSim = sim; bestIdx = i; }
    }

    if (bestIdx === -1) {
      clusters.push([entry]);
      centroids.push(new Set(entry.unitSet));
    } else {
      clusters[bestIdx].push(entry);
      // centroid 갱신: 클러스터 내 40% 이상 등장한 유닛만 유지
      const freq = new Map<string, number>();
      for (const p of clusters[bestIdx]) {
        for (const u of p.unitSet) freq.set(u, (freq.get(u) || 0) + 1);
      }
      const minFreq = clusters[bestIdx].length * 0.4;
      const newCentroid = new Set<string>(
        [...freq.entries()].filter(([, f]) => f >= minFreq).map(([u]) => u)
      );
      if (newCentroid.size >= 3) centroids[bestIdx] = newCentroid;
    }
  }

  return clusters;
}

/** 클러스터를 CompStat으로 변환 */
function clusterToComp(cluster: PlayerEntry[]): CompStat {
  let placementSum = 0;
  let top4 = 0;
  let top1 = 0;

  // 유닛별 등장 횟수 및 아이템
  const unitFreq = new Map<string, {
    name: string; rarity: number; count: number; itemCounts: Map<string, number>;
  }>();

  for (const entry of cluster) {
    const pl = entry.placement;
    placementSum += pl;
    if (pl <= 4) top4++;
    if (pl === 1) top1++;

    for (const u of entry.units) {
      if (!u.character_id) continue;
      let uc = unitFreq.get(u.character_id);
      if (!uc) {
        uc = { name: u.name || cleanUnitName(u.character_id), rarity: u.rarity, count: 0, itemCounts: new Map() };
        unitFreq.set(u.character_id, uc);
      }
      uc.count++;
      for (const item of (u.itemNames ?? [])) {
        uc.itemCounts.set(item, (uc.itemCounts.get(item) || 0) + 1);
      }
    }
  }

  const count = cluster.length;

  // 핵심 유닛: 등장 빈도 상위 8개
  const coreUnits: CompUnit[] = Array.from(unitFreq.entries())
    .map(([cid, u]) => ({
      characterId: cid,
      name: u.name,
      rarity: u.rarity,
      count: u.count,
      itemNames: Array.from(u.itemCounts.entries())
        .sort((a, b) => b[1] - a[1])
        .slice(0, 3)
        .map(([item]) => item),
    }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 8);

  // 덱 이름: 고비용 유닛 우선, 등장 빈도 상위 3개
  const nameUnits = Array.from(unitFreq.values())
    .filter(u => u.count >= count * 0.4)  // 40% 이상 등장한 유닛만
    .sort((a, b) => b.rarity - a.rarity || b.count - a.count)
    .slice(0, 3);

  const displayName = nameUnits.length > 0
    ? nameUnits.map(u => u.name).join(' + ')
    : coreUnits.slice(0, 2).map(u => u.name).join(' + ') || 'Unknown';

  // compKey: 핵심 유닛 ID를 정렬해서 고유 식별자 생성
  const compKey = coreUnits
    .slice(0, 4)
    .map(u => u.characterId)
    .sort()
    .join('|');

  return {
    compKey,
    displayName,
    gamesPlayed: count,
    avgPlacement: +(placementSum / count).toFixed(2),
    top4Rate: +(top4 / count).toFixed(3),
    top1Rate: +(top1 / count).toFixed(3),
    coreUnits,
  };
}

// ──────────────────────────────
//  핵심 집계 함수
// ──────────────────────────────

export function aggregateMetaStats(
  matches: TFTMatch[],
  nameMaps: {
    traits?: Map<string, string>;
    augments?: Map<string, string>;
  } = {}
): MetaStats {
  const resolveTraitName = (id: string) => nameMaps.traits?.get(id) ?? cleanTraitName(id);
  const resolveAugmentName = (id: string) => nameMaps.augments?.get(id) ?? cleanAugmentName(id);

  const traitMap = new Map<string, {
    displayName: string; count: number; placementSum: number; top4: number; top1: number;
  }>();

  const unitMap = new Map<string, {
    name: string; rarity: number; count: number;
    placementSum: number; top4: number; top1: number; itemSum: number;
  }>();

  const augMap = new Map<string, {
    displayName: string; count: number; placementSum: number; top4: number; top1: number;
  }>();

  // 클러스터링용 플레이어 목록
  const playerEntries: PlayerEntry[] = [];

  let totalGames = 0;
  let totalParticipants = 0;

  for (const match of matches) {
    if (match.info.queue_id !== 1100) continue;
    totalGames++;

    for (const p of match.info.participants) {
      totalParticipants++;
      const pl = p.placement;
      const isTop4 = pl <= 4;
      const isTop1 = pl === 1;

      // ── 특성 집계 ──
      for (const trait of (p.traits ?? [])) {
        if (trait.style <= 0) continue;
        const existing = traitMap.get(trait.name);
        if (existing) {
          existing.count++; existing.placementSum += pl;
          if (isTop4) existing.top4++;
          if (isTop1) existing.top1++;
        } else {
          traitMap.set(trait.name, {
            displayName: resolveTraitName(trait.name),
            count: 1, placementSum: pl,
            top4: isTop4 ? 1 : 0, top1: isTop1 ? 1 : 0,
          });
        }
      }

      // ── 유닛 집계 ──
      for (const unit of (p.units ?? [])) {
        if (!unit.character_id) continue;
        const existing = unitMap.get(unit.character_id);
        const items = unit.itemNames?.length ?? 0;
        if (existing) {
          existing.count++; existing.placementSum += pl;
          if (isTop4) existing.top4++;
          if (isTop1) existing.top1++;
          existing.itemSum += items;
        } else {
          unitMap.set(unit.character_id, {
            name: unit.name || cleanUnitName(unit.character_id),
            rarity: unit.rarity, count: 1, placementSum: pl,
            top4: isTop4 ? 1 : 0, top1: isTop1 ? 1 : 0, itemSum: items,
          });
        }
      }

      // ── 오그먼트 집계 ──
      for (const aug of (p.augments ?? [])) {
        const existing = augMap.get(aug);
        if (existing) {
          existing.count++; existing.placementSum += pl;
          if (isTop4) existing.top4++;
          if (isTop1) existing.top1++;
        } else {
          augMap.set(aug, {
            displayName: resolveAugmentName(aug),
            count: 1, placementSum: pl,
            top4: isTop4 ? 1 : 0, top1: isTop1 ? 1 : 0,
          });
        }
      }

      // ── 덱 클러스터링용 엔트리 수집 ──
      const unitSet = new Set(
        (p.units ?? []).map(u => u.character_id).filter(Boolean)
      );
      if (unitSet.size >= 4) {
        playerEntries.push({
          unitSet,
          units: (p.units ?? []).map(u => ({
            character_id: u.character_id,
            name: u.name || cleanUnitName(u.character_id),
            rarity: u.rarity,
            itemNames: u.itemNames ?? [],
          })),
          placement: pl,
        });
      }
    }
  }

  // ── Map → 배열 변환 + 정렬 ──

  const MIN_SAMPLES = Math.max(3, Math.floor(totalGames * 0.03));

  const traits: TraitStat[] = Array.from(traitMap.entries())
    .filter(([, v]) => v.count >= MIN_SAMPLES)
    .map(([key, v]) => ({
      traitName: key, displayName: v.displayName,
      gamesPlayed: v.count,
      avgPlacement: +(v.placementSum / v.count).toFixed(2),
      top4Rate: +(v.top4 / v.count).toFixed(3),
      top1Rate: +(v.top1 / v.count).toFixed(3),
    }))
    .sort((a, b) => a.avgPlacement - b.avgPlacement);

  const units: UnitStat[] = Array.from(unitMap.entries())
    .filter(([, v]) => v.count >= MIN_SAMPLES)
    .map(([key, v]) => ({
      characterId: key, name: v.name, rarity: v.rarity,
      gamesPlayed: v.count,
      avgPlacement: +(v.placementSum / v.count).toFixed(2),
      top4Rate: +(v.top4 / v.count).toFixed(3),
      top1Rate: +(v.top1 / v.count).toFixed(3),
      avgItems: +(v.itemSum / v.count).toFixed(1),
    }))
    .sort((a, b) => a.avgPlacement - b.avgPlacement);

  const augments: AugmentStat[] = Array.from(augMap.entries())
    .filter(([, v]) => v.count >= MIN_SAMPLES)
    .map(([key, v]) => ({
      augmentId: key, displayName: v.displayName,
      gamesPlayed: v.count,
      avgPlacement: +(v.placementSum / v.count).toFixed(2),
      top4Rate: +(v.top4 / v.count).toFixed(3),
      top1Rate: +(v.top1 / v.count).toFixed(3),
    }))
    .sort((a, b) => a.avgPlacement - b.avgPlacement);

  // ── 유닛 기반 클러스터링 → 덱 통계 ──
  const clusters = clusterPlayers(playerEntries);

  const comps: CompStat[] = clusters
    .filter(c => c.length >= 3)
    .map(clusterToComp)
    .sort((a, b) => a.avgPlacement - b.avgPlacement)
    .slice(0, 20);

  return {
    totalGames, totalParticipants,
    lastUpdated: new Date().toISOString(),
    traits, units, augments, comps,
  };
}
