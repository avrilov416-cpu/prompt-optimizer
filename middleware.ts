import { NextResponse } from 'next/server'
import type { NextRequest } from 'next/request'

// 단순 메모리 기반 카운팅 (서버리스 환경에서는 휘발될 수 있으나, 1차적인 연속 클릭 방어용으로 유효함)
const ipCache = new Map<string, { count: number; lastReset: number }>();

export function middleware(request: NextRequest) {
  // 최적화 API 경로(/api/optimize)에 대해서만 검문소 작동
  if (request.nextUrl.pathname.startsWith('/api/optimize')) {
    // Vercel 환경에서 접속자 IP 추출
    const ip = request.headers.get('x-forwarded-for') || request.ip || '127.0.0.1';
    const now = Date.now();
    const dayInMs = 24 * 60 * 60 * 1000;

    let userData = ipCache.get(ip);

    // 기록이 없거나 24시간이 지났으면 카운트 초기화
    if (!userData || now - userData.lastReset > dayInMs) {
      userData = { count: 0, lastReset: now };
    }

    // 일일 10회 제한 (초과 시 차단)
    if (userData.count >= 10) {
      return new NextResponse(
        JSON.stringify({ error: '일일 사용량을 초과했습니다. 내일 다시 시도해주세요.' }),
        { status: 429, headers: { 'content-type': 'application/json' } }
      );
    }

    // 정상 요청이면 카운트 1 증가
    userData.count++;
    ipCache.set(ip, userData);
  }

  return NextResponse.next();
}

// 미들웨어가 감시할 경로 설정
export const config = {
  matcher: '/api/:path*',
}