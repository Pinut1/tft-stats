import type { Metadata } from 'next';
import type { MetaStats, TraitStat, UnitStat, AugmentStat, CompStat } from '@/lib/meta-stats';
import { runMetaPipeline } from '@/lib/meta-pipeline';
import UnitIcon from '@/components/UnitIcon';
import { Filter } from 'lucide-react';

export const metadata: Metadata = {
  title: '메타 분석 | TFT Stats KR',
  description: '챌린저 데이터 기반 현재 TFT 메타 분석 - 상위 특성, 유닛, 오그먼트 통계',
};

export const dynamic = 'force-dynamic';

async function getDDragonVersion(): Promise<string> {
  const res = await fetch('https://ddragon.leagueoflegends.com/api/versions.json', { next: { revalidate: 3600 } });
  const versions: string[] = await res.json();
  return versions[0];
}

function getTier(avg: number): 'S' | 'A' | 'B' | 'C' {
  if (avg <= 3.2) return 'S';
  if (avg <= 3.8) return 'A';
  if (avg <= 4.4) return 'B';
  return 'C';
}

const TIER_GROUPS = [
  { tier: 'S' as const, label: 'S · 메타 정의', sub: '≤ 3.20' },
  { tier: 'A' as const, label: 'A · 강력',       sub: '3.21 — 3.80' },
  { tier: 'B' as const, label: 'B · 무난',        sub: '3.81 — 4.40' },
  { tier: 'C' as const, label: 'C · 약세',        sub: '≥ 4.41' },
];

export default async function MetaPage() {
  const [stats, version] = await Promise.all([runMetaPipeline(), getDDragonVersion()]);

  const lastUpdated = stats?.lastUpdated
    ? new Date(stats.lastUpdated).toLocaleString('ko-KR', { timeZone: 'Asia/Seoul', hour: '2-digit', minute: '2-digit' })
    : null;

  return (
    <div>
      {/* 헤더 */}
      <div style={{ padding: '48px 0 0', borderBottom: '1px solid var(--border)' }}>
        <div className="container">
          <div style={{ display: 'flex', alignItems: 'baseline', gap: 12, marginBottom: 6 }}>
            <h1 style={{ fontSize: 36, fontWeight: 800, letterSpacing: '-0.03em', color: 'var(--text)' }}>메타</h1>
          </div>
          <div className="tft-mono" style={{ fontSize: 11, color: 'var(--text-3)', letterSpacing: '0.06em', marginBottom: 24 }}>
            {stats
              ? `CHALLENGER · ${stats.totalGames}GAMES · UPDATED ${lastUpdated} KST`
              : 'CHALLENGER · 데이터 수집 중...'}
          </div>

          {/* 탭 + 필터 */}
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap' }}>
            <div style={{ display: 'flex', gap: 0, borderBottom: '1px solid var(--border)', marginBottom: -1 }}>
              {['덱', '특성', '유닛', '오그먼트'].map((t, i) => (
                <button key={t} className="tft-btn" style={{
                  border: 'none', borderRadius: 0, background: 'transparent',
                  color: i === 0 ? 'var(--text)' : 'var(--text-3)',
                  fontWeight: i === 0 ? 600 : 400,
                  padding: '10px 16px',
                  borderBottom: i === 0 ? '2px solid var(--accent)' : '2px solid transparent',
                }}>{t}</button>
              ))}
            </div>
            <div style={{ display: 'flex', gap: 6, paddingBottom: 1 }}>
              <button className="tft-btn" style={{ fontSize: 12 }}><Filter size={12} /> 필터</button>
              <button className="tft-btn" style={{ fontSize: 12 }}>정렬: 평균 배치 ↓</button>
            </div>
          </div>
        </div>
      </div>

      {/* 컨텐츠 */}
      <div className="container" style={{ paddingTop: 28, paddingBottom: 60 }}>
        {!stats ? (
          <LoadingState />
        ) : (
          <>
            {TIER_GROUPS.map((g) => {
              const items = stats.comps.filter((c) => getTier(c.avgPlacement) === g.tier);
              if (items.length === 0) return null;
              return (
                <TierGroup key={g.tier} tier={g.tier} label={g.label} sub={g.sub} comps={items} version={version} />
              );
            })}

            {/* 특성 테이블 */}
            <section style={{ marginTop: 48 }}>
              <SectionHeader title="특성 통계" count={stats.traits.length} />
              <DataTable
                headers={['특성', '게임수', 'TOP4', '1위', '평균 배치']}
                rows={stats.traits.slice(0, 20).map((t, i) => ({
                  key: t.traitName,
                  cells: [
                    <RankCell rank={i + 1} name={t.displayName} />,
                    <Mono>{t.gamesPlayed.toLocaleString()}</Mono>,
                    <Pct value={t.top4Rate} color="var(--success)" />,
                    <Pct value={t.top1Rate} color="var(--accent)" />,
                    <AvgCell avg={t.avgPlacement} />,
                  ],
                }))}
              />
            </section>

            {/* 유닛 테이블 */}
            <section style={{ marginTop: 48 }}>
              <SectionHeader title="유닛 통계" count={stats.units.length} />
              <DataTable
                headers={['유닛', '게임수', 'TOP4', '1위', '평균 배치']}
                rows={stats.units.slice(0, 20).map((u, i) => ({
                  key: u.characterId,
                  cells: [
                    <RankCell rank={i + 1} name={u.name || u.characterId.replace(/^TFT\d+_/, '')} />,
                    <Mono>{u.gamesPlayed.toLocaleString()}</Mono>,
                    <Pct value={u.top4Rate} color="var(--success)" />,
                    <Pct value={u.top1Rate} color="var(--accent)" />,
                    <AvgCell avg={u.avgPlacement} />,
                  ],
                }))}
              />
            </section>

            {/* 오그먼트 테이블 */}
            <section style={{ marginTop: 48 }}>
              <SectionHeader title="오그먼트 통계" count={stats.augments.length} />
              <DataTable
                headers={['오그먼트', '게임수', 'TOP4', '1위', '평균 배치']}
                rows={stats.augments.slice(0, 20).map((a, i) => ({
                  key: a.augmentId,
                  cells: [
                    <RankCell rank={i + 1} name={a.displayName} />,
                    <Mono>{a.gamesPlayed.toLocaleString()}</Mono>,
                    <Pct value={a.top4Rate} color="var(--success)" />,
                    <Pct value={a.top1Rate} color="var(--accent)" />,
                    <AvgCell avg={a.avgPlacement} />,
                  ],
                }))}
              />
            </section>
          </>
        )}
      </div>
    </div>
  );
}

// ── 티어 그룹 ──
function TierGroup({ tier, label, sub, comps, version }: {
  tier: 'S' | 'A' | 'B' | 'C'; label: string; sub: string; comps: CompStat[]; version: string;
}) {
  return (
    <div style={{ marginBottom: 32 }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 14, paddingBottom: 10, borderBottom: '1px solid var(--border)' }}>
        <span className={`tft-tier tft-tier-${tier}`} style={{ width: 28, height: 28, fontSize: 13 }}>{tier}</span>
        <div>
          <div style={{ fontSize: 14, fontWeight: 600, color: 'var(--text)' }}>{label}</div>
          <div className="tft-mono" style={{ fontSize: 11, color: 'var(--text-3)' }}>avg placement {sub}</div>
        </div>
        <div style={{ flex: 1 }} />
        <span className="tft-mono" style={{ fontSize: 11, color: 'var(--text-3)' }}>{comps.length}개 덱</span>
      </div>
      <div className="comp-grid" style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: 12 }}>
        {comps.map((c) => <CompCard key={c.compKey} comp={c} version={version} />)}
      </div>
    </div>
  );
}

// ── 덱 카드 ──
function CompCard({ comp: c, version }: { comp: CompStat; version: string }) {
  const avgColor = c.avgPlacement <= 3.5 ? 'var(--success)' : c.avgPlacement >= 5 ? 'var(--danger)' : 'var(--text)';
  return (
    <div className="tft-card" style={{ padding: 16, display: 'flex', flexDirection: 'column', gap: 12 }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
        <span className={`tft-tier tft-tier-${getTier(c.avgPlacement)}`}>{getTier(c.avgPlacement)}</span>
        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ fontSize: 14, fontWeight: 600, color: 'var(--text)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{c.displayName}</div>
          <div className="tft-mono" style={{ fontSize: 11, color: 'var(--text-3)', marginTop: 2 }}>{c.gamesPlayed}게임</div>
        </div>
        <div style={{ textAlign: 'right' }}>
          <div className="tft-mono tft-tabular" style={{ fontSize: 22, fontWeight: 700, color: avgColor, lineHeight: 1 }}>{c.avgPlacement.toFixed(2)}</div>
          <div className="tft-h3" style={{ marginTop: 4 }}>평균 배치</div>
        </div>
      </div>

      {/* 유닛 */}
      <div style={{ display: 'flex', gap: 3, flexWrap: 'wrap' }}>
        {c.coreUnits.map((u) => (
          <UnitIcon
            key={u.characterId}
            unit={{ character_id: u.characterId, name: u.name, rarity: u.rarity, tier: 1, itemNames: u.itemNames || [] }}
            version={version}
            size={30}
          />
        ))}
      </div>

      {/* 통계 바 */}
      <div style={{ display: 'flex', gap: 14, paddingTop: 4, borderTop: '1px solid var(--border)' }}>
        <StatBar label="TOP4" value={c.top4Rate} colorClass="success" />
        <StatBar label="1위" value={c.top1Rate} colorClass="accent" />
      </div>
    </div>
  );
}

function StatBar({ label, value, colorClass }: { label: string; value: number; colorClass: 'success' | 'accent' }) {
  const color = colorClass === 'success' ? 'var(--success)' : 'var(--accent)';
  return (
    <div style={{ flex: 1 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 10, color: 'var(--text-3)', marginBottom: 4, marginTop: 8 }}>
        <span>{label}</span>
        <span className="tft-mono" style={{ color, fontWeight: 600 }}>{(value * 100).toFixed(1)}%</span>
      </div>
      <div className={`tft-bar${colorClass === 'success' ? ' success' : ''}`}>
        <span style={{ width: `${Math.min(value * 100, 100)}%`, background: color }} />
      </div>
    </div>
  );
}

// ── 공통 UI ──
function SectionHeader({ title, count }: { title: string; count: number }) {
  return (
    <div style={{ display: 'flex', alignItems: 'baseline', gap: 10, marginBottom: 14, paddingBottom: 10, borderBottom: '1px solid var(--border)' }}>
      <h2 style={{ fontSize: 18, fontWeight: 700, letterSpacing: '-0.02em' }}>{title}</h2>
      <span className="tft-mono" style={{ fontSize: 11, color: 'var(--text-3)' }}>{count}개</span>
    </div>
  );
}

function DataTable({ headers, rows }: { headers: string[]; rows: { key: string; cells: React.ReactNode[] }[] }) {
  return (
    <div style={{ overflowX: 'auto' }}>
      <table className="tft-table" style={{ minWidth: 480 }}>
        <thead>
          <tr>{headers.map((h) => <th key={h}>{h}</th>)}</tr>
        </thead>
        <tbody>
          {rows.map(({ key, cells }) => (
            <tr key={key}>
              {cells.map((cell, i) => <td key={i}>{cell}</td>)}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function RankCell({ rank, name }: { rank: number; name: string }) {
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
      <span className="tft-mono" style={{ width: 20, fontSize: 11, color: 'var(--text-3)', textAlign: 'right' }}>{rank}</span>
      <span style={{ fontWeight: 600 }}>{name}</span>
    </div>
  );
}

function Mono({ children }: { children: React.ReactNode }) {
  return <span className="tft-mono tft-tabular" style={{ color: 'var(--text-2)' }}>{children}</span>;
}

function Pct({ value, color }: { value: number; color: string }) {
  return <span className="tft-mono tft-tabular" style={{ color, fontWeight: 600 }}>{(value * 100).toFixed(1)}%</span>;
}

function AvgCell({ avg }: { avg: number }) {
  const color = avg <= 3.5 ? 'var(--success)' : avg >= 5.5 ? 'var(--danger)' : 'var(--text)';
  return <span className="tft-mono tft-tabular" style={{ fontSize: 14, fontWeight: 700, color }}>{avg.toFixed(2)}</span>;
}

function LoadingState() {
  return (
    <div style={{ padding: '80px 40px', textAlign: 'center', border: '1px solid var(--border)', borderRadius: 10 }}>
      <div className="spinner" style={{ margin: '0 auto 16px' }} />
      <div style={{ fontSize: 15, fontWeight: 600, marginBottom: 8 }}>메타 데이터 수집 중</div>
      <div style={{ fontSize: 13, color: 'var(--text-2)', marginBottom: 24 }}>챌린저 매치 데이터를 분석하고 있습니다.</div>
      <a href="/api/meta" target="_blank" className="tft-btn tft-btn-primary" style={{ textDecoration: 'none', display: 'inline-flex' }}>
        파이프라인 실행 →
      </a>
    </div>
  );
}
