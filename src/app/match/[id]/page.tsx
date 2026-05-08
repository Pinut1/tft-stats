import type { Metadata } from 'next';
import Link from 'next/link';
import { ChevronLeft } from 'lucide-react';
import { getMatchById } from '@/lib/riot-api';
import { getAugmentNameMap } from '@/lib/ddragon';
import { formatTimeAgo, formatGameLength } from '@/lib/utils';
import UnitIcon from '@/components/UnitIcon';
import type { TFTParticipant } from '@/types/tft';

export const metadata: Metadata = { title: '매치 상세' };

interface MatchPageProps {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ gameName?: string; tagLine?: string }>;
}

export default async function MatchPage({ params, searchParams }: MatchPageProps) {
  const { id } = await params;
  const { gameName, tagLine } = await searchParams;

  let match;
  let errorMsg: string | null = null;

  try {
    match = await getMatchById(id, 'asia');
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'UNKNOWN';
    if (msg === 'NOT_FOUND') errorMsg = '매치를 찾을 수 없습니다.';
    else if (msg === 'RATE_LIMIT') errorMsg = 'API 요청 한도 초과. 잠시 후 다시 시도해주세요.';
    else errorMsg = `오류가 발생했습니다. (${msg})`;
  }

  if (errorMsg || !match) {
    return (
      <div className="container" style={{ paddingTop: 80, textAlign: 'center' }}>
        <div style={{ fontSize: 32, marginBottom: 16 }}>⚠️</div>
        <h2 style={{ fontSize: 18, fontWeight: 700, marginBottom: 8 }}>{errorMsg ?? '알 수 없는 오류'}</h2>
        {gameName && tagLine && (
          <Link href={`/profile/${encodeURIComponent(gameName)}/${encodeURIComponent(tagLine)}`}
            className="tft-btn" style={{ display: 'inline-flex', textDecoration: 'none', marginTop: 20 }}>
            ← 전적으로 돌아가기
          </Link>
        )}
      </div>
    );
  }

  const [versionsRes, augNameMap] = await Promise.all([
    fetch('https://ddragon.leagueoflegends.com/api/versions.json', { next: { revalidate: 3600 } }),
    getAugmentNameMap(),
  ]);
  const versions: string[] = await versionsRes.json();
  const version = versions[0];
  const augments = Object.fromEntries(augNameMap);

  const participants: TFTParticipant[] = [...(match.info.participants ?? [])].sort((a, b) => a.placement - b.placement);
  const me = gameName ? participants.find((p) => p.riotIdGameName === gameName) : null;
  const others = me ? participants.filter((p) => p !== me) : participants;

  const QUEUE_LABELS: Record<number, string> = { 1100: '랭크', 1090: '일반', 1130: '하이퍼롤', 1160: '더블업' };
  const queueLabel = QUEUE_LABELS[match.info.queue_id] ?? '게임';

  return (
    <div className="container" style={{ paddingTop: 40, paddingBottom: 60 }}>
      {/* 브레드크럼 */}
      <div className="tft-mono" style={{ fontSize: 12, color: 'var(--text-3)', marginBottom: 14, display: 'flex', alignItems: 'center', gap: 6 }}>
        {gameName && tagLine && (
          <>
            <Link href={`/profile/${encodeURIComponent(gameName)}/${encodeURIComponent(tagLine)}`}
              className="tft-link" style={{ color: 'var(--text-3)', display: 'inline-flex', alignItems: 'center', gap: 4 }}>
              <ChevronLeft size={12} />{gameName}#{tagLine}
            </Link>
            <span>›</span>
          </>
        )}
        <span style={{ color: 'var(--text-2)' }}>match/{id.split('_')[1] ?? id}</span>
      </div>

      {/* 헤더 */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr auto', gap: 24, marginBottom: 36, alignItems: 'flex-end' }}>
        <div>
          <h1 style={{ fontSize: 36, fontWeight: 800, letterSpacing: '-0.03em', margin: '0 0 8px' }}>
            {queueLabel} 게임 <span style={{ color: 'var(--text-3)' }}>· {formatGameLength(match.info.game_length)}</span>
          </h1>
          <div className="tft-mono" style={{ fontSize: 11, color: 'var(--text-3)', letterSpacing: '0.06em' }}>
            {id} · SET {match.info.tft_set_number} · {formatTimeAgo(match.info.game_datetime).toUpperCase()}
          </div>
        </div>
        {me && (
          <div style={{ display: 'flex', gap: 24, padding: '16px 24px', border: '1px solid var(--border-strong)', borderRadius: 8 }}>
            <div style={{ textAlign: 'center' }}>
              <div className="tft-h3" style={{ marginBottom: 4 }}>RESULT</div>
              <span className="tft-place" data-p={me.placement} style={{ fontSize: 28, fontWeight: 800, lineHeight: 1 }}>
                {me.placement}<span style={{ fontSize: 14, color: 'var(--text-3)' }}>위</span>
              </span>
            </div>
          </div>
        )}
      </div>

      {/* 내 보드 강조 */}
      {me && (
        <div style={{ padding: '24px 28px', background: 'var(--bg-elev-2)', border: '1px solid var(--border-strong)', borderRadius: 12, marginBottom: 24 }}>
          <div className="tft-mono" style={{ fontSize: 11, color: 'var(--accent)', letterSpacing: '0.08em', marginBottom: 10 }}>★ 내 보드</div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 16, flexWrap: 'wrap' }}>
            <div style={{ fontSize: 18, fontWeight: 700 }}>{me.riotIdGameName}</div>
            <span className="tft-chip">Lv.{me.level}</span>
            {(me.traits ?? []).filter(t => t.style > 0).slice(0, 4).map((t, i) => (
              <span key={i} className="tft-chip">{t.name.replace(/^TFT\d+_/, '')} {t.num_units}</span>
            ))}
            <div style={{ flex: 1 }} />
            <div style={{ display: 'flex', gap: 4, flexWrap: 'wrap' }}>
              {(me.augments ?? []).map((aug, i) => (
                <span key={i} style={{ fontSize: 11, padding: '4px 10px', borderRadius: 4, border: '1px solid rgba(194,240,76,0.25)', color: 'var(--accent)', background: 'var(--accent-soft)' }}>
                  {augments[aug] ?? aug.replace(/^TFT\d+_Augment_/, '').replace(/([a-z])([A-Z])/g, '$1 $2')}
                </span>
              ))}
            </div>
          </div>
          <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
            {[...(me.units ?? [])].sort((a, b) => b.tier - a.tier || b.rarity - a.rarity).map((u, i) => (
              <UnitIcon key={i} unit={u} version={version} size={56} />
            ))}
          </div>
        </div>
      )}

      {/* 플레이어 목록 */}
      <div className="tft-h3" style={{ marginBottom: 12 }}>
        {me ? `다른 플레이어 (${others.length})` : `전체 플레이어 (${participants.length})`}
      </div>

      <div className="tft-card" style={{ padding: 0, overflow: 'hidden' }}>
        {(me ? others : participants).map((pa, i, arr) => (
          <div key={pa.puuid}
            className="match-participant-row"
            style={{
              display: 'grid',
              gridTemplateColumns: '48px minmax(0, 180px) 1fr 120px',
              gap: 12,
              alignItems: 'center',
              padding: '12px 16px',
              borderBottom: i < arr.length - 1 ? '1px solid var(--border)' : 'none',
              transition: 'background 120ms',
            }}
          >
            <span className="tft-place" data-p={pa.placement} style={{ fontSize: 22, textAlign: 'center' }}>{pa.placement}</span>
            <div style={{ minWidth: 0 }}>
              <div style={{ fontSize: 13, fontWeight: 600, color: 'var(--text)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                {pa.riotIdGameName ?? '???'}
                <span style={{ color: 'var(--text-3)', fontWeight: 400 }}>#{pa.riotIdTagline ?? ''}</span>
              </div>
              <div className="tft-mono" style={{ fontSize: 10, color: 'var(--text-3)', marginTop: 2 }}>Lv.{pa.level}</div>
            </div>
            <div className="match-participant-units" style={{ display: 'flex', gap: 3, flexWrap: 'wrap', alignItems: 'center' }}>
              {[...(pa.units ?? [])].sort((a, b) => b.tier - a.tier || b.rarity - a.rarity).slice(0, 8).map((u, j) => (
                <UnitIcon key={j} unit={u} version={version} size={28} />
              ))}
            </div>
            <div className="match-participant-augs" style={{ display: 'flex', flexWrap: 'wrap', gap: 3 }}>
              {(pa.augments ?? []).slice(0, 3).map((aug, j) => (
                <span key={j} style={{ fontSize: 9, padding: '2px 5px', borderRadius: 3, background: 'rgba(124,79,196,0.10)', color: '#a97fe0', border: '1px solid rgba(124,79,196,0.2)' }}>
                  {(augments[aug] ?? aug.replace(/^TFT\d+_Augment_/, '')).slice(0, 12)}
                </span>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
