import type { Metadata } from 'next';
import type { MetaStats, TraitStat, UnitStat, AugmentStat, CompStat } from '@/lib/meta-stats';
import { runMetaPipeline } from '@/lib/meta-pipeline';
import UnitIcon from '@/components/UnitIcon';

export const metadata: Metadata = {
  title: '메타 분석 | TFT Stats KR',
  description: '챌린저 데이터 기반 현재 TFT 메타 분석 - 상위 특성, 유닛, 오그먼트 통계',
};

// 빌드 타임에 API 쿼터를 소진하지 않도록 동적 렌더링
// fetch 레벨 캐시(revalidate: 3600)로 실제 API 호출은 1시간에 1회만 발생
export const dynamic = 'force-dynamic';

// ──────────────────────────────
//  데이터 패칭
// ──────────────────────────────

async function getDDragonVersion(): Promise<string> {
  const res = await fetch('https://ddragon.leagueoflegends.com/api/versions.json', {
    next: { revalidate: 3600 },
  });
  const versions: string[] = await res.json();
  return versions[0];
}

// ──────────────────────────────
//  메인 페이지
// ──────────────────────────────

export default async function MetaPage() {
  const [stats, version] = await Promise.all([
    runMetaPipeline(),
    getDDragonVersion(),
  ]);

  const lastUpdated = stats?.lastUpdated
    ? new Date(stats.lastUpdated).toLocaleString('ko-KR', { timeZone: 'Asia/Seoul' })
    : null;

  return (
    <div className="container" style={{ paddingTop: '32px', paddingBottom: '60px' }}>

      {/* 헤더 */}
      <div style={{ marginBottom: '32px' }}>
        <div style={{
          display: 'inline-flex', alignItems: 'center', gap: '8px',
          padding: '4px 12px', borderRadius: '9999px',
          background: 'rgba(200,155,60,0.12)', border: '1px solid rgba(200,155,60,0.3)',
          fontSize: '12px', color: 'var(--gold)', fontWeight: 600,
          marginBottom: '16px',
        }}>
          ✦ 챌린저/그랜드마스터 기반 메타
        </div>
        <h1 style={{ fontSize: '28px', fontWeight: 800, marginBottom: '8px' }}>
          메타 분석
        </h1>
        {stats ? (
          <p style={{ fontSize: '13px', color: 'var(--text-muted)' }}>
            챌린저 {stats.totalGames}게임 ({stats.totalParticipants.toLocaleString()}명) 분석 기준 ·{' '}
            {lastUpdated} 업데이트
          </p>
        ) : (
          <p style={{ fontSize: '13px', color: 'var(--text-muted)' }}>
            ※ 데이터 수집 중입니다. 잠시 후 새로고침 해주세요.
          </p>
        )}
      </div>

      {!stats ? (
        <LoadingState />
      ) : (
        <>
          {/* 탭 섹션들 */}
          <Section title="🏆 상위 특성 (평균 배치 순)" subtitle={`${stats.traits.length}개 특성 분석`}>
            <TraitTable traits={stats.traits.slice(0, 15)} totalGames={stats.totalGames} />
          </Section>

          <Section title="🃏 인기 덱 (평균 배치 순)" subtitle={`${stats.comps.length}개 덱 분석`}>
            <CompGrid comps={stats.comps.slice(0, 12)} version={version} />
          </Section>

          <Section title="⚔️ 상위 유닛 (평균 배치 순)" subtitle={`${stats.units.length}개 유닛 분석`}>
            <UnitGrid units={stats.units.slice(0, 20)} version={version} />
          </Section>

          <Section title="💠 상위 오그먼트 (평균 배치 순)" subtitle={`${stats.augments.length}개 오그먼트 분석`}>
            <AugmentTable augments={stats.augments.slice(0, 15)} totalGames={stats.totalGames} />
          </Section>
        </>
      )}
    </div>
  );
}

// ──────────────────────────────
//  섹션 공통 래퍼
// ──────────────────────────────

function Section({ title, subtitle, children }: {
  title: string; subtitle?: string; children: React.ReactNode;
}) {
  return (
    <section style={{ marginBottom: '48px' }}>
      <div style={{ display: 'flex', alignItems: 'baseline', gap: '12px', marginBottom: '16px' }}>
        <h2 style={{ fontSize: '18px', fontWeight: 700 }}>{title}</h2>
        {subtitle && (
          <span style={{ fontSize: '12px', color: 'var(--text-muted)' }}>{subtitle}</span>
        )}
      </div>
      {children}
    </section>
  );
}

// ──────────────────────────────
//  특성 테이블
// ──────────────────────────────

function TraitTable({ traits, totalGames }: { traits: TraitStat[]; totalGames: number }) {
  return (
    <div className="table-scroll-wrap">
    <div className="glass" style={{ borderRadius: 'var(--radius-md)', minWidth: '480px' }}>
      {/* 헤더 */}
      <div style={{
        display: 'grid',
        gridTemplateColumns: '1fr 80px 90px 80px 80px',
        padding: '10px 16px',
        background: 'var(--bg-secondary)',
        fontSize: '11px', color: 'var(--text-muted)', fontWeight: 600,
        borderBottom: '1px solid var(--border)',
      }}>
        <span>특성</span>
        <span style={{ textAlign: 'right' }}>게임 수</span>
        <span style={{ textAlign: 'right' }}>픽률</span>
        <span style={{ textAlign: 'right' }}>TOP4</span>
        <span style={{ textAlign: 'right' }}>평균 배치</span>
      </div>

      {traits.map((t, i) => {
        const pickRate = (t.gamesPlayed / (totalGames * 8) * 100).toFixed(1);
        const top4Pct = (t.top4Rate * 100).toFixed(1);
        const avgColor = t.avgPlacement <= 3.5 ? '#7dd87d' : t.avgPlacement >= 5.5 ? '#e57373' : 'var(--text-primary)';

        return (
          <div key={t.traitName} className="meta-row" style={{
            display: 'grid',
            gridTemplateColumns: '1fr 80px 90px 80px 80px',
            padding: '12px 16px',
            borderBottom: i < traits.length - 1 ? '1px solid var(--border)' : 'none',
          }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
              <span style={{
                minWidth: '20px', height: '20px', borderRadius: '3px',
                background: 'rgba(200,155,60,0.15)',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                fontSize: '11px', color: 'var(--gold)', fontWeight: 700,
              }}>
                {i + 1}
              </span>
              <span style={{ fontWeight: 600, fontSize: '14px' }}>{t.displayName}</span>
            </div>
            <span style={{ textAlign: 'right', fontSize: '13px', color: 'var(--text-secondary)' }}>
              {t.gamesPlayed.toLocaleString()}
            </span>
            <span style={{ textAlign: 'right', fontSize: '13px', color: 'var(--text-secondary)' }}>
              {pickRate}%
            </span>
            <span style={{
              textAlign: 'right', fontSize: '13px', fontWeight: 600,
              color: t.top4Rate >= 0.55 ? 'var(--win)' : 'var(--text-secondary)',
            }}>
              {top4Pct}%
            </span>
            <span style={{ textAlign: 'right', fontSize: '14px', fontWeight: 700, color: avgColor }}>
              {t.avgPlacement.toFixed(2)}
            </span>
          </div>
        );
      })}
    </div>
    </div>
  );
}

// ──────────────────────────────
//  인기 덱 그리드 (MetaTFT 스타일)
// ──────────────────────────────

const TIER_LABELS: Record<string, { label: string; color: string; bg: string }> = {
  S: { label: 'S', color: '#FFD700', bg: 'rgba(255,215,0,0.12)' },
  A: { label: 'A', color: '#4caf82', bg: 'rgba(76,175,130,0.12)' },
  B: { label: 'B', color: '#57a8e0', bg: 'rgba(87,168,224,0.12)' },
  C: { label: 'C', color: '#8888a8', bg: 'rgba(136,136,168,0.10)' },
};

function getTier(avgPlacement: number): keyof typeof TIER_LABELS {
  if (avgPlacement <= 3.2) return 'S';
  if (avgPlacement <= 3.8) return 'A';
  if (avgPlacement <= 4.4) return 'B';
  return 'C';
}

function CompGrid({ comps, version }: { comps: CompStat[]; version: string }) {
  return (
    <div className="comp-grid" style={{
      display: 'grid',
      gridTemplateColumns: 'repeat(auto-fill, minmax(320px, 1fr))',
      gap: '12px',
    }}>
      {comps.map((comp, i) => {
        const tier = getTier(comp.avgPlacement);
        const { color, bg } = TIER_LABELS[tier];
        const avgColor = comp.avgPlacement <= 3.5 ? '#7dd87d'
          : comp.avgPlacement >= 5.0 ? '#e57373' : 'var(--text-primary)';

        return (
          <div key={comp.compKey} className="card" style={{ padding: '16px' }}>
            {/* 헤더: 티어 + 덱 이름 */}
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '12px' }}>
              <span style={{
                width: 28, height: 28, borderRadius: '6px',
                background: bg, border: `1px solid ${color}55`,
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                fontSize: '13px', fontWeight: 800, color,
                flexShrink: 0,
              }}>
                {tier}
              </span>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ fontWeight: 700, fontSize: '14px', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                  {comp.displayName}
                </div>
                <div style={{ fontSize: '11px', color: 'var(--text-muted)' }}>
                  {comp.gamesPlayed}게임 분석
                </div>
              </div>
              {/* 평균 배치 */}
              <div style={{ textAlign: 'right', flexShrink: 0 }}>
                <div style={{ fontSize: '20px', fontWeight: 800, color: avgColor, lineHeight: 1 }}>
                  {comp.avgPlacement.toFixed(2)}
                </div>
                <div style={{ fontSize: '10px', color: 'var(--text-muted)' }}>평균 배치</div>
              </div>
            </div>

            {/* 핵심 유닛 아이콘 */}
            <div style={{ display: 'flex', gap: '4px', flexWrap: 'wrap', marginBottom: '10px' }}>
              {comp.coreUnits.map((u) => (
                <UnitIcon
                  key={u.characterId}
                  unit={{ character_id: u.characterId, name: u.name, rarity: u.rarity, tier: 1, itemNames: u.itemNames || [] }}
                  version={version}
                  size={40}
                />
              ))}
            </div>

            {/* 통계 바 */}
            <div style={{ display: 'flex', gap: '12px' }}>
              <StatBar label="TOP4" value={comp.top4Rate} color="var(--win)" />
              <StatBar label="1위" value={comp.top1Rate} color="var(--gold)" />
            </div>
          </div>
        );
      })}
    </div>
  );
}

function StatBar({ label, value, color }: { label: string; value: number; color: string }) {
  const pct = (value * 100).toFixed(1);
  return (
    <div style={{ flex: 1 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '10px', color: 'var(--text-muted)', marginBottom: '3px' }}>
        <span>{label}</span>
        <span style={{ color, fontWeight: 700 }}>{pct}%</span>
      </div>
      <div style={{ height: 4, background: 'var(--bg-secondary)', borderRadius: 2 }}>
        <div style={{
          height: '100%', width: `${Math.min(value * 100, 100)}%`,
          background: color, borderRadius: 2,
          transition: 'width 0.5s ease',
        }} />
      </div>
    </div>
  );
}

// ──────────────────────────────
//  유닛 그리드
// ──────────────────────────────

function UnitGrid({ units, version }: { units: UnitStat[]; version: string }) {
  return (
    <div style={{
      display: 'grid',
      gridTemplateColumns: 'repeat(auto-fill, minmax(100px, 1fr))',
      gap: '12px',
    }}>
      {units.map((u, i) => {
        const avgColor = u.avgPlacement <= 3.5 ? '#7dd87d' : u.avgPlacement >= 5.5 ? '#e57373' : 'var(--text-primary)';
        return (
          <div key={u.characterId} className="card" style={{ padding: '12px 8px', textAlign: 'center' }}>
            <div style={{ position: 'relative', display: 'inline-block', marginBottom: '8px' }}>
              <span style={{
                position: 'absolute', top: -6, left: -6, zIndex: 1,
                width: 18, height: 18, borderRadius: '50%',
                background: 'var(--bg-secondary)',
                border: '1px solid var(--border)',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                fontSize: '10px', fontWeight: 700, color: 'var(--gold)',
              }}>
                {i + 1}
              </span>
              <UnitIcon
                unit={{ character_id: u.characterId, name: u.name, rarity: u.rarity, tier: 1, itemNames: [] }}
                version={version}
                size={52}
              />
            </div>
            <div style={{ fontSize: '11px', fontWeight: 600, marginBottom: '4px', color: 'var(--text-secondary)' }}>
              {u.name || u.characterId.replace(/^TFT\d+_/, '')}
            </div>
            <div style={{ fontSize: '14px', fontWeight: 800, color: avgColor }}>
              {u.avgPlacement.toFixed(2)}
            </div>
            <div style={{ fontSize: '10px', color: 'var(--text-muted)' }}>
              TOP4 {(u.top4Rate * 100).toFixed(0)}%
            </div>
          </div>
        );
      })}
    </div>
  );
}

// ──────────────────────────────
//  오그먼트 테이블
// ──────────────────────────────

function AugmentTable({ augments, totalGames }: { augments: AugmentStat[]; totalGames: number }) {
  return (
    <div className="table-scroll-wrap">
    <div className="glass" style={{ borderRadius: 'var(--radius-md)', minWidth: '480px' }}>
      <div style={{
        display: 'grid',
        gridTemplateColumns: '1fr 80px 90px 80px 80px',
        padding: '10px 16px',
        background: 'var(--bg-secondary)',
        fontSize: '11px', color: 'var(--text-muted)', fontWeight: 600,
        borderBottom: '1px solid var(--border)',
      }}>
        <span>오그먼트</span>
        <span style={{ textAlign: 'right' }}>게임 수</span>
        <span style={{ textAlign: 'right' }}>픽률</span>
        <span style={{ textAlign: 'right' }}>TOP4</span>
        <span style={{ textAlign: 'right' }}>평균 배치</span>
      </div>

      {augments.map((a, i) => {
        const pickRate = (a.gamesPlayed / (totalGames * 8) * 100).toFixed(1);
        const top4Pct = (a.top4Rate * 100).toFixed(1);
        const avgColor = a.avgPlacement <= 3.5 ? '#7dd87d' : a.avgPlacement >= 5.5 ? '#e57373' : 'var(--text-primary)';

        return (
          <div key={a.augmentId} style={{
            display: 'grid',
            gridTemplateColumns: '1fr 80px 90px 80px 80px',
            padding: '12px 16px',
            borderBottom: i < augments.length - 1 ? '1px solid var(--border)' : 'none',
          }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
              <span style={{
                minWidth: '20px', height: '20px', borderRadius: '3px',
                background: 'rgba(124,79,196,0.15)',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                fontSize: '11px', color: 'var(--purple-light)', fontWeight: 700,
              }}>
                {i + 1}
              </span>
              <span style={{ fontWeight: 600, fontSize: '13px' }}>{a.displayName}</span>
            </div>
            <span style={{ textAlign: 'right', fontSize: '13px', color: 'var(--text-secondary)' }}>
              {a.gamesPlayed.toLocaleString()}
            </span>
            <span style={{ textAlign: 'right', fontSize: '13px', color: 'var(--text-secondary)' }}>
              {pickRate}%
            </span>
            <span style={{
              textAlign: 'right', fontSize: '13px', fontWeight: 600,
              color: a.top4Rate >= 0.55 ? 'var(--win)' : 'var(--text-secondary)',
            }}>
              {top4Pct}%
            </span>
            <span style={{ textAlign: 'right', fontSize: '14px', fontWeight: 700, color: avgColor }}>
              {a.avgPlacement.toFixed(2)}
            </span>
          </div>
        );
      })}
    </div>
    </div>
  );
}

// ──────────────────────────────
//  로딩 상태
// ──────────────────────────────

function LoadingState() {
  return (
    <div style={{
      padding: '80px 40px',
      textAlign: 'center',
      background: 'var(--bg-card)',
      borderRadius: 'var(--radius-md)',
      border: '1px solid var(--border)',
    }}>
      <div style={{ fontSize: '40px', marginBottom: '16px' }}>⏳</div>
      <div style={{ fontSize: '16px', fontWeight: 600, marginBottom: '8px' }}>
        메타 데이터 수집 중
      </div>
      <div style={{ fontSize: '13px', color: 'var(--text-muted)', marginBottom: '24px' }}>
        챌린저 매치 데이터를 분석하고 있습니다. 1~2분 소요될 수 있습니다.
      </div>
      <a
        href="/api/meta"
        target="_blank"
        style={{
          display: 'inline-block',
          padding: '10px 24px',
          background: 'var(--gold)',
          color: '#05050f',
          borderRadius: '8px',
          fontWeight: 700,
          fontSize: '14px',
          textDecoration: 'none',
        }}
      >
        파이프라인 실행 →
      </a>
      <p style={{ fontSize: '12px', color: 'var(--text-muted)', marginTop: '12px' }}>
        위 버튼으로 수동 실행 후 새로고침하세요
      </p>
    </div>
  );
}
