'use client';

import Link from 'next/link';
import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';

import { useAuthStore } from '@/features/auth/stores/useAuthStore';
import {
  aggregateReport,
  formatMicros,
  platforms,
  type AdMobReport,
  type ReportDays,
} from '@/features/admob/report';
import { ApiError } from '@/lib/api/apiError';
import { clientRequestAuth } from '@/lib/api/clientRequestAuth';
import { useAppCheckStore } from '@/store/useAppCheckStore';

export default function AdMobReportPage() {
  const user = useAuthStore((state) => state.user);
  const isReady = useAuthStore((state) => state.isReady);
  const appCheckInitialized = useAppCheckStore((state) => state.isInitialized);
  const appCheckToken = useAppCheckStore((state) => state.token);
  const [days, setDays] = useState<ReportDays>(7);

  const query = useQuery({
    queryKey: ['admin-admob-report', user?.id, days],
    enabled: isReady && user?.isAdmin === true && !!appCheckToken,
    queryFn: ({ signal }) =>
      clientRequestAuth<AdMobReport>(`/bff/admin/admob/report?days=${days}`, {
        cache: 'no-store',
        signal,
      }),
    retry: false,
    gcTime: 0,
  });

  const report = !query.isError ? query.data : undefined;
  const totals = report ? aggregateReport(report.rows) : undefined;

  return (
    <section className="home-card space-y-4" aria-labelledby="admob-report-title">
      <h1 id="admob-report-title" className="text-heading font-bold">
        앱 광고 실적
      </h1>
      {appCheckInitialized && !appCheckToken ? (
        <p role="alert">웹 인증을 완료하지 못했습니다. 페이지를 새로고침해 주세요.</p>
      ) : !isReady ? (
        <p role="status">로그인 상태를 확인하는 중입니다.</p>
      ) : !user ? (
        <Link href="/sign-in">로그인</Link>
      ) : !user.isAdmin ? (
        <p role="alert">관리자만 볼 수 있는 페이지입니다.</p>
      ) : (
        <>
          <p>
            AdMob 네트워크 추정 수익입니다. 확정 지급액이나 타 광고 네트워크 수익은 포함하지
            않습니다.
          </p>
          <label className="flex items-center gap-3">
            조회 기간
            <select
              className="border-surface-border rounded border p-2"
              value={days}
              onChange={(event) => setDays(event.target.value === '30' ? 30 : 7)}
            >
              <option value={7}>최근 7일</option>
              <option value={30}>최근 30일</option>
            </select>
          </label>
          {query.isPending ? <p role="status">광고 실적을 불러오는 중입니다.</p> : null}
          {query.isError ? (
            <div role="alert">
              <p>
                {query.error instanceof ApiError && query.error.status === 403
                  ? '광고 실적을 조회할 권한이 없습니다.'
                  : '광고 실적을 불러오지 못했습니다.'}
              </p>
              {query.error instanceof ApiError && query.error.status === 403 ? null : (
                <button type="button" onClick={() => void query.refetch()} className="underline">
                  다시 시도
                </button>
              )}
            </div>
          ) : null}
          {report && totals ? (
            <div className="space-y-2">
              <p>
                {report.startDate} ~ {report.endDate} ({report.timeZone} 기준)
              </p>
              <p>
                마지막 동기화:{' '}
                {new Date(report.lastSyncedAt).toLocaleString('ko-KR', { timeZone: 'Asia/Seoul' })}{' '}
                (한국 시간)
              </p>
              {report.stale ? (
                <p role="status">갱신에 실패해 이전 동기화 결과를 보여드려요.</p>
              ) : null}
              {report.upstreamWarning ? (
                <p role="status">
                  AdMob이 이 보고서에 경고를 표시했습니다. 실적이 지연되거나 일부 다를 수 있어요.
                </p>
              ) : null}
              {report.rows.length === 0 ? (
                <p>이 기간에 반환된 광고 실적이 없어요.</p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left">
                    <thead>
                      <tr>
                        <th scope="col" className="p-2">
                          플랫폼
                        </th>
                        <th scope="col" className="p-2">
                          노출수
                        </th>
                        <th scope="col" className="p-2">
                          추정 수익
                        </th>
                      </tr>
                    </thead>
                    <tbody>
                      {platforms.map((platform) => {
                        const hasRows = report.rows.some((row) => row.platform === platform);
                        return (
                          <tr key={platform} className="border-surface-border border-t">
                            <th scope="row" className="p-2">
                              {platform === 'ANDROID' ? 'Android' : 'iOS'}
                            </th>
                            <td className="p-2">
                              {hasRows
                                ? totals[platform].impressions.toLocaleString('ko-KR')
                                : '데이터 없음'}
                            </td>
                            <td className="p-2">
                              {hasRows
                                ? formatMicros(totals[platform].earnings, report.currencyCode)
                                : '데이터 없음'}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          ) : null}
        </>
      )}
    </section>
  );
}
