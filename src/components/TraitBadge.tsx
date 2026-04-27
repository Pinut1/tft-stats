'use client';

import { useState } from 'react';
import { TRAIT_STYLE_COLORS } from '@/types/tft';
import type { TFTTrait } from '@/types/tft';

interface TraitBadgeProps {
  trait: TFTTrait;
  version: string;
  size?: 'sm' | 'md';
}

export default function TraitBadge({ trait, version, size = 'md' }: TraitBadgeProps) {
  const color = TRAIT_STYLE_COLORS[trait.style] ?? '#555';
  const isSm = size === 'sm';
  const iconSize = isSm ? 14 : 18;
  const [imgFailed, setImgFailed] = useState(false);

  // 특성 표시명 (접두사 제거)
  const displayName = trait.name
    .replace(/^TFT\d+_/, '')
    .replace(/([a-z])([A-Z])/g, '$1 $2');

  const imgUrl = `https://ddragon.leagueoflegends.com/cdn/${version}/img/tft-trait/${trait.name}.png`;

  return (
    <div
      title={`${displayName} (${trait.num_units}/${trait.tier_total})`}
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: isSm ? '4px' : '6px',
        padding: isSm ? '3px 8px' : '4px 10px',
        borderRadius: '4px',
        background: `${color}18`,
        border: `1px solid ${color}55`,
        fontSize: isSm ? '11px' : '12px',
        color: color,
        fontWeight: 600,
        whiteSpace: 'nowrap',
      }}
    >
      {!imgFailed && (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={imgUrl}
          alt={displayName}
          width={iconSize}
          height={iconSize}
          style={{
            objectFit: 'contain',
            filter: `drop-shadow(0 0 3px ${color})`,
            flexShrink: 0,
          }}
          onError={() => setImgFailed(true)}
        />
      )}
      <span>{displayName}</span>
      <span style={{
        background: color,
        color: '#05050f',
        borderRadius: '3px',
        padding: '0 4px',
        fontSize: '10px',
        fontWeight: 700,
      }}>
        {trait.num_units}
      </span>
    </div>
  );
}
