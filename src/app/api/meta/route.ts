import { NextResponse } from 'next/server';
import { runMetaPipeline } from '@/lib/meta-pipeline';

export async function GET() {
  try {
    const stats = await runMetaPipeline();
    if (!stats) {
      return NextResponse.json({ error: '데이터 수집 실패' }, { status: 503 });
    }
    return NextResponse.json(stats);
  } catch (err) {
    console.error('[/api/meta]', err);
    return NextResponse.json({ error: '내부 오류' }, { status: 500 });
  }
}

