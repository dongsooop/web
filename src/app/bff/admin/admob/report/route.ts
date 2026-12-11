import { NextRequest, NextResponse } from 'next/server';

import { extractAuthContext } from '@/features/auth/server/auth.context';
import { applyAuthResult, createSessionExpiredResponse } from '@/features/auth/server/auth.route';
import { ApiError } from '@/lib/api/apiError';
import { serverFetchAuth } from '@/lib/api/serverFetchAuth';

const noStore = { 'Cache-Control': 'private, no-store' };

export async function GET(request: NextRequest) {
  const { accessToken, refreshToken, appCheckToken } = extractAuthContext(request);
  if (!accessToken || !appCheckToken) {
    return NextResponse.json(
      { message: '로그인이 필요합니다.' },
      { status: 401, headers: noStore },
    );
  }

  const days = request.nextUrl.searchParams.get('days') ?? '7';
  if (days !== '7' && days !== '30') {
    return NextResponse.json(
      { message: '지원하지 않는 조회 기간입니다.' },
      { status: 400, headers: noStore },
    );
  }

  const webAccessKey = process.env.ADMOB_WEB_ACCESS_KEY;
  if (!webAccessKey || webAccessKey.length < 32) {
    return NextResponse.json(
      { message: '광고 실적을 이용할 수 없습니다.' },
      { status: 503, headers: noStore },
    );
  }

  try {
    // Never forward the browser's value for this header; only the Next server can add it.
    const result = await serverFetchAuth(`/admin/admob/report?days=${days}`, {
      accessToken,
      refreshToken,
      appCheckToken,
      acceptRedirect: true,
      headers: { 'X-AdMob-Web-Key': webAccessKey },
    });

    if (result.response.status === 401) {
      const response = createSessionExpiredResponse();
      response.headers.set('Cache-Control', noStore['Cache-Control']);
      return response;
    }

    if (result.response.status !== 200) {
      return NextResponse.json(
        { message: '광고 실적을 이용할 수 없습니다.' },
        { status: 503, headers: noStore },
      );
    }

    const response = NextResponse.json(await result.response.json(), { headers: noStore });
    applyAuthResult(response, result);
    return response;
  } catch (error) {
    if (error instanceof ApiError && error.status === 403) {
      return NextResponse.json(
        { message: '관리자만 볼 수 있는 페이지입니다.' },
        { status: 403, headers: noStore },
      );
    }
    return NextResponse.json(
      { message: '광고 실적을 불러오지 못했습니다.' },
      { status: 503, headers: noStore },
    );
  }
}
