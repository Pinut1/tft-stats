import { getSupabaseClient } from './supabase';
import type { MetaStats } from './meta-stats';

/**
 * Supabase meta_cache에서 최신 집계 결과를 읽어옴.
 * 데이터 수집/집계는 GitHub Actions (scripts/collect.ts) 가 담당.
 */
export async function runMetaPipeline(): Promise<MetaStats | null> {
  try {
    const supabase = getSupabaseClient();

    const { data, error } = await supabase
      .from('meta_cache')
      .select('data, computed_at')
      .order('computed_at', { ascending: false })
      .limit(1)
      .single();

    if (error || !data) return null;
    return data.data as MetaStats;
  } catch (e) {
    console.error('[meta-pipeline] Supabase 읽기 실패:', e);
    return null;
  }
}
