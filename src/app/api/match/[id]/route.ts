import { NextRequest, NextResponse } from 'next/server';
import { getMatchById } from '@/lib/riot-api';
import type { RoutingRegion } from '@/types/tft';

/**
 * GET /api/match/[id]?routing=asia
 * 매치 상세 정보
 */
export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const { searchParams } = new URL(req.url);
  const routing = (searchParams.get('routing') ?? 'asia') as RoutingRegion;

  try {
    const match = await getMatchById(id, routing);
    return NextResponse.json(match);
  } catch (err) {
    const message = err instanceof Error ? err.message : 'UNKNOWN';
    if (message === 'NOT_FOUND') {
      return NextResponse.json({ error: '매치를 찾을 수 없습니다.' }, { status: 404 });
    }
    console.error('[match API error]', message);
    return NextResponse.json({ error: '서버 오류가 발생했습니다.' }, { status: 500 });
  }
}
