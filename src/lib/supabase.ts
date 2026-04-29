import 'server-only';
import { createClient } from '@supabase/supabase-js';

// Next.js 서버 컴포넌트에서 읽기용 (anon key)
export function getSupabaseClient() {
  return createClient(
    process.env.SUPABASE_URL!,
    process.env.SUPABASE_ANON_KEY!,
  );
}

// 스크립트/서버 전용 쓰기용 (service role key)
export function getSupabaseAdmin() {
  return createClient(
    process.env.SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_KEY!,
  );
}
