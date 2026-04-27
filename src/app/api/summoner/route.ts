import { NextRequest, NextResponse } from 'next/server';
import { getFullProfile } from '@/lib/riot-api';
import type { Region } from '@/types/tft';

/**
 * GET /api/summoner?gameName=xxx&tagLine=yyy&region=kr
 * 소환사 기본 정보 + 랭크 + 최근 매치 ID 목록
 */
export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const gameName = searchParams.get('gameName');
  const tagLine = searchParams.get('tagLine');
  const region = (searchParams.get('region') ?? 'kr') as Region;

  if (!gameName || !tagLine) {
    return NextResponse.json(
      { error: 'gameName과 tagLine이 필요합니다.' },
      { status: 400 }
    );
  }

  try {
    const data = await getFullProfile(gameName, tagLine, region);
    return NextResponse.json(data);
  } catch (err) {
    const message = err instanceof Error ? err.message : 'UNKNOWN';
    if (message === 'NOT_FOUND') {
      return NextResponse.json({ error: '소환사를 찾을 수 없습니다.' }, { status: 404 });
    }
    if (message === 'RATE_LIMIT') {
      return NextResponse.json({ error: 'API 요청 한도 초과. 잠시 후 다시 시도해주세요.' }, { status: 429 });
    }
    console.error('[summoner API error]', message);
    return NextResponse.json({ error: '서버 오류가 발생했습니다.' }, { status: 500 });
  }
}
