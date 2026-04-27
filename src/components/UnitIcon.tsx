'use client';

import { getCostColor } from '@/lib/utils';
import type { TFTUnit } from '@/types/tft';

interface UnitIconProps {
  unit: TFTUnit;
  version: string;
  size?: number;
}

/**
 * character_id (예: "TFT14_Annie")에서 URL 후보 목록 생성
 * CommunityDragon을 1순위로 → DDragon 폴백
 */
function getChampUrls(charId: string, version: string): string[] {
  const lower = charId.toLowerCase(); // "tft17_kayn"
  // 세트 번호 추출: "TFT17_Kayn" → 17
  const setMatch = charId.match(/^TFT(\d+)_/i);
  const setNum = setMatch?.[1] ?? '14';
  // 챔피언 이름만 추출: "TFT17_Kayn" → "kayn"
  const nameLower = lower.replace(/^tft\d+_/, '');

  return [
    // 1순위: CommunityDragon (세트 번호 포함)
    `https://raw.communitydragon.org/latest/game/assets/characters/${lower}/hud/${lower}_square.tft_set${setNum}.png`,
    // 2순위: CommunityDragon pbe 브랜치
    `https://raw.communitydragon.org/pbe/game/assets/characters/${lower}/hud/${lower}_square.tft_set${setNum}.png`,
    // 3순위: 세트 번호 없는 경로 (일부 특수 유닛)
    `https://raw.communitydragon.org/latest/game/assets/characters/${lower}/hud/${lower}_square.png`,
    // 4순위: 챔피언 이름만 사용 (레거시 유닛)
    `https://raw.communitydragon.org/latest/game/assets/characters/${nameLower}/hud/${nameLower}_square.png`,
    // 5순위: DDragon
    `https://ddragon.leagueoflegends.com/cdn/${version}/img/tft-champion/${charId}.png`,
  ];
}

function getItemUrls(itemName: string, version: string): string[] {
  return [
    `https://ddragon.leagueoflegends.com/cdn/${version}/img/tft-item/${itemName}.png`,
    `https://raw.communitydragon.org/latest/game/assets/maps/particles/tft/item_icons/standard/${itemName.toLowerCase()}.tft_set14.png`,
  ];
}

// DOM 기반 fallback: React state 없이 img.src를 순차 교체
function makeFallbackHandler(urls: string[], fallbackText: string) {
  let idx = 0;
  return function onError(e: React.SyntheticEvent<HTMLImageElement>) {
    idx++;
    if (idx < urls.length) {
      e.currentTarget.src = urls[idx];
    } else {
      // 모든 URL 실패 → 텍스트 fallback
      const parent = e.currentTarget.parentElement;
      if (parent) {
        e.currentTarget.style.display = 'none';
        const div = document.createElement('div');
        div.style.cssText =
          'width:100%;height:100%;display:flex;align-items:center;justify-content:center;' +
          'font-size:10px;color:var(--text-muted);font-weight:600;background:var(--bg-secondary);';
        div.textContent = fallbackText;
        parent.appendChild(div);
      }
    }
  };
}

export default function UnitIcon({ unit, version, size = 48 }: UnitIconProps) {
  const borderColor = getCostColor(unit.rarity + 1);
  const charId = unit.character_id ?? '';
  const urls = getChampUrls(charId, version);
  const displayName = (unit.name || charId).slice(0, 3);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '4px' }}>
      {/* 챔피언 아이콘 */}
      <div style={{
        position: 'relative',
        width: size,
        height: size,
        borderRadius: '4px',
        border: `2px solid ${borderColor}`,
        overflow: 'hidden',
        boxShadow: `0 0 8px ${borderColor}44`,
        flexShrink: 0,
        background: 'var(--bg-secondary)',
      }}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={urls[0]}
          alt={unit.name || charId}
          style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
          onError={makeFallbackHandler(urls, displayName)}
        />

        {/* 별 등급 */}
        {unit.tier > 0 && (
          <div style={{
            position: 'absolute',
            bottom: 0,
            left: 0, right: 0,
            textAlign: 'center',
            fontSize: '9px',
            lineHeight: '14px',
            background: 'rgba(0,0,0,0.7)',
            color: '#FFD700',
            pointerEvents: 'none',
          }}>
            {'★'.repeat(Math.min(unit.tier, 3))}
          </div>
        )}
      </div>

      {/* 아이템 아이콘 */}
      {unit.itemNames && unit.itemNames.length > 0 && (
        <div style={{ display: 'flex', gap: '2px' }}>
          {unit.itemNames.slice(0, 3).map((item, i) => (
            <ItemMiniIcon key={i} itemName={item} version={version} />
          ))}
        </div>
      )}
    </div>
  );
}

function ItemMiniIcon({ itemName, version }: { itemName: string; version: string }) {
  const urls = getItemUrls(itemName, version);
  return (
    <div style={{
      width: 16, height: 16,
      borderRadius: '2px',
      overflow: 'hidden',
      border: '1px solid rgba(255,255,255,0.15)',
      background: 'var(--bg-secondary)',
    }}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={urls[0]}
        alt={itemName}
        style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
        onError={makeFallbackHandler(urls, '')}
      />
    </div>
  );
}
