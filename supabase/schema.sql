-- Supabase 대시보드 > SQL Editor 에서 실행하세요

-- 수집된 경기 참가자 데이터 (원본)
CREATE TABLE IF NOT EXISTS participants (
  match_id      TEXT    NOT NULL,
  puuid         TEXT    NOT NULL,
  placement     INT     NOT NULL,
  level         INT,
  traits        JSONB   NOT NULL DEFAULT '[]',
  units         JSONB   NOT NULL DEFAULT '[]',
  augments      JSONB   NOT NULL DEFAULT '[]',
  game_datetime BIGINT  NOT NULL,
  patch_version TEXT,
  PRIMARY KEY (match_id, puuid)
);

CREATE INDEX IF NOT EXISTS idx_participants_datetime
  ON participants (game_datetime DESC);

-- 사전 계산된 메타 통계 캐시
CREATE TABLE IF NOT EXISTS meta_cache (
  id          SERIAL      PRIMARY KEY,
  computed_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  data        JSONB       NOT NULL
);

-- 공개 읽기 허용 (Next.js anon key로 읽기 가능)
ALTER TABLE participants ENABLE ROW LEVEL SECURITY;
ALTER TABLE meta_cache   ENABLE ROW LEVEL SECURITY;

CREATE POLICY "public read participants" ON participants FOR SELECT USING (true);
CREATE POLICY "public read meta_cache"  ON meta_cache   FOR SELECT USING (true);
-- INSERT/UPDATE는 service_role key (GitHub Actions) 에서만 가능
