'use client';

import Link from 'next/link';
import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';

import { useAuthStore } from '@/features/auth/stores/useAuthStore';
import { AdMobDashboard, AdMobSkeleton } from '@/features/admob/Dashboard';
import type { AdMobReport, ReportDays } from '@/features/admob/report';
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

  return (
    <section className="w-full min-w-0 space-y-5 text-black" aria-labelledby="admob-report-title">
      <header className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 id="admob-report-title" className="text-title font-bold tracking-tight">
            앱 광고 실적
          </h1>
          <p className="text-surface-muted mt-1 max-w-prose text-sm">
            AdMob 네트워크 기준입니다. 확정 지급액이나 다른 광고 네트워크 수익은 포함하지 않아요.
          </p>
        </div>
        {user?.isAdmin && appCheckToken ? (
          <fieldset className="bg-surface-soft border-surface-border flex rounded-xl border p-1">
            <legend className="sr-only">조회 기간</legend>
            {([7, 30] as const).map((option) => (
              <label key={option} className="relative cursor-pointer">
                <input
                  type="radio"
                  name="admob-period"
                  className="peer sr-only"
                  checked={days === option}
                  onChange={() => setDays(option)}
                />
                <span className="text-surface-muted peer-checked:text-primary-gray peer-focus-visible:outline-primary flex min-h-11 items-center rounded-lg px-3 text-sm font-semibold peer-checked:bg-white peer-focus-visible:outline-2 hover:text-black">
                  최근 {option}일
                </span>
              </label>
            ))}
          </fieldset>
        ) : null}
      </header>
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
          {query.isPending ? <AdMobSkeleton /> : null}
          {query.isError ? (
            <div
              role="alert"
              className="border-surface-border bg-surface-soft space-y-3 rounded-xl border p-4"
            >
              <p>
                {query.error instanceof ApiError && query.error.status === 403
                  ? '광고 실적을 조회할 권한이 없습니다.'
                  : '광고 실적을 불러오지 못했습니다.'}
              </p>
              {query.error instanceof ApiError && query.error.status === 403 ? null : (
                <button
                  type="button"
                  onClick={() => void query.refetch()}
                  disabled={query.isFetching}
                  className="border-surface-border text-primary-gray focus-visible:outline-primary min-h-11 rounded-lg border bg-white px-3 text-sm font-semibold hover:underline focus-visible:outline-2 disabled:opacity-60"
                >
                  {query.isFetching ? '다시 불러오는 중' : '다시 시도'}
                </button>
              )}
            </div>
          ) : null}
          {report ? <AdMobDashboard report={report} /> : null}
        </>
      )}
    </section>
  );
}
