/**
 * 메타 통계 집계 라이브러리
 *
 * 여러 매치 데이터를 받아서 특성/유닛/오그먼트/덱 통계를 계산합니다.
 *
 * 학습 포인트:
 * - Map<key, 누적데이터> 패턴으로 O(n) 집계
 * - 덱(Comp) 식별: 최고 티어 특성 조합을 "지문"으로 사용
 */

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
  count: number;  // 이 덱에서 등장한 횟수
  itemNames: string[]; // 자주 쓰이는 아이템 Top 3
}

export interface CompStat {
  compKey: string;           // "Trait1+Trait2" 식별자
  displayName: string;       // 사람이 읽을 수 있는 이름
  primaryTrait: string;      // 주요 특성 (raw 이름)
  secondaryTrait?: string;   // 부 특성 (raw 이름, 선택)
  gamesPlayed: number;
  avgPlacement: number;
  top4Rate: number;
  top1Rate: number;
  coreUnits: CompUnit[];     // 이 덱의 핵심 유닛 (최대 8개)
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

/**
 * 참가자의 덱 지문 생성
 *
 * 학습 포인트 - 덱 식별 알고리즘:
 * 1. style >= 2 (실버 이상) 특성만 후보
 * 2. style 내림차순 → num_units 내림차순 정렬
 * 3. 상위 1~2개 특성으로 "지문" 생성
 * 4. 같은 지문 = 같은 덱으로 간주
 */
function getCompFingerprint(
  traits: { name: string; style: number; num_units: number }[],
  resolveName: (id: string) => string = cleanTraitName
): {
  key: string;
  primary: string;
  secondary?: string;
  displayName: string;
} | null {
  // style 3+ (골드 이상) 특성만 사용
  const active = traits
    .filter((t) => t.style >= 3)
    .sort((a, b) => b.style - a.style || b.num_units - a.num_units);

  if (active.length === 0) return null;

  const primary = active[0];
  const secondary = active[1];

  const useSecondary = secondary && secondary.style >= 3;

  const key = useSecondary
    ? [primary.name, secondary.name].sort().join('+')
    : primary.name;

  const displayName = useSecondary
    ? `${resolveName(primary.name)} + ${resolveName(secondary.name)}`
    : resolveName(primary.name);

  return {
    key,
    primary: primary.name,
    secondary: useSecondary ? secondary?.name : undefined,
    displayName,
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

  // 덱(Comp): compKey → 누적 데이터 + 유닛 카운트
  const compMap = new Map<string, {
    displayName: string;
    primary: string;
    secondary?: string;
    count: number;
    placementSum: number;
    top4: number;
    top1: number;
    unitCounts: Map<string, { name: string; rarity: number; count: number; itemCounts: Map<string, number> }>;
  }>();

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
            name: unit.name || unit.character_id,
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

      // ── 덱(Comp) 집계 ──
      const fingerprint = getCompFingerprint(p.traits ?? [], resolveTraitName);
      if (fingerprint) {
        const existing = compMap.get(fingerprint.key);
        if (existing) {
          existing.count++; existing.placementSum += pl;
          if (isTop4) existing.top4++;
          if (isTop1) existing.top1++;
          // 이 덱에서 사용된 유닛 카운트 및 아이템
          for (const unit of (p.units ?? [])) {
            if (!unit.character_id) continue;
            let uc = existing.unitCounts.get(unit.character_id);
            if (!uc) {
              uc = { name: unit.name || unit.character_id, rarity: unit.rarity, count: 0, itemCounts: new Map() };
              existing.unitCounts.set(unit.character_id, uc);
            }
            uc.count++;
            for (const item of (unit.itemNames ?? [])) {
              if (item.startsWith('TFT_Item_')) { // 기본 아이템 필터링 (필요시)
                uc.itemCounts.set(item, (uc.itemCounts.get(item) || 0) + 1);
              } else {
                uc.itemCounts.set(item, (uc.itemCounts.get(item) || 0) + 1);
              }
            }
          }
        } else {
          const unitCounts = new Map<string, { name: string; rarity: number; count: number; itemCounts: Map<string, number> }>();
          for (const unit of (p.units ?? [])) {
            if (!unit.character_id) continue;
            const uc = { name: unit.name || unit.character_id, rarity: unit.rarity, count: 1, itemCounts: new Map() };
            for (const item of (unit.itemNames ?? [])) {
              uc.itemCounts.set(item, 1);
            }
            unitCounts.set(unit.character_id, uc);
          }
          compMap.set(fingerprint.key, {
            displayName: fingerprint.displayName,
            primary: fingerprint.primary,
            secondary: fingerprint.secondary,
            count: 1, placementSum: pl,
            top4: isTop4 ? 1 : 0, top1: isTop1 ? 1 : 0,
            unitCounts,
          });
        }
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

  // 덱: 최소 샘플 3개 이상, 평균 배치 오름차순
  const comps: CompStat[] = Array.from(compMap.entries())
    .filter(([, v]) => v.count >= 3)
    .map(([key, v]) => ({
      compKey: key,
      displayName: v.displayName,
      primaryTrait: v.primary,
      secondaryTrait: v.secondary,
      gamesPlayed: v.count,
      avgPlacement: +(v.placementSum / v.count).toFixed(2),
      top4Rate: +(v.top4 / v.count).toFixed(3),
      top1Rate: +(v.top1 / v.count).toFixed(3),
      // 등장 빈도 상위 8유닛
      coreUnits: Array.from(v.unitCounts.entries())
        .map(([cid, u]) => {
          const topItems = Array.from(u.itemCounts.entries())
            .sort((a, b) => b[1] - a[1])
            .slice(0, 3)
            .map(i => i[0]);
          return { characterId: cid, name: u.name, rarity: u.rarity, count: u.count, itemNames: topItems };
        })
        .sort((a, b) => b.count - a.count)
        .slice(0, 8),
    }))
    .sort((a, b) => a.avgPlacement - b.avgPlacement)
    .slice(0, 20); // 상위 20덱만

  return {
    totalGames, totalParticipants,
    lastUpdated: new Date().toISOString(),
    traits, units, augments, comps,
  };
}
