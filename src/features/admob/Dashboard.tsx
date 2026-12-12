import { useState } from 'react';

import { Skeleton } from '@/components/ui/Skeleton';

import {
  aggregateReport,
  dateRange,
  formatMetric,
  metricKeys,
  metrics,
  platformLabel,
  platforms,
  type AdMobReport,
  type Metric,
  type MetricResult,
  type Platform,
} from './report';

const zero = BigInt(0);
const summary: Metric[] = ['estimatedEarningsMicros', 'impressions', 'ecpm', 'ctr'];
const platformKeys: Metric[] = [
  'estimatedEarningsMicros',
  'impressions',
  'ecpm',
  'matchRate',
  'showRate',
];
const control =
  'border-surface-border bg-white text-black min-h-11 rounded-lg border px-3 text-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary';
const wash = 'border-surface-border bg-surface-soft rounded-xl border';
const panel = 'border-surface-border rounded-xl border bg-white';

function MetricValue({
  metric,
  value,
  currency,
}: {
  metric: Metric;
  value: MetricResult;
  currency: string;
}) {
  if (value === 'partial') return <span className="text-surface-muted">일부 누락</span>;
  if (value === null)
    return (
      <span className="text-surface-muted">
        <span aria-hidden>—</span>
        <span className="sr-only">데이터 없음</span>
      </span>
    );
  return <>{formatMetric(metric, value, currency)}</>;
}

export function AdMobSkeleton() {
  return (
    <div role="status" className="space-y-5">
      <span className="sr-only">광고 실적을 불러오는 중입니다.</span>
      <div aria-hidden className={`${wash} grid grid-cols-2 gap-4 p-4 sm:grid-cols-4`}>
        {summary.map((key) => (
          <div key={key} className="space-y-3">
            <Skeleton className="h-3 w-16 rounded" />
            <Skeleton className="h-6 w-3/4 rounded" />
          </div>
        ))}
      </div>
      <Skeleton className={`${wash} h-56`} />
    </div>
  );
}

function Trend({ report }: { report: AdMobReport }) {
  const [metric, setMetric] = useState<Metric>('estimatedEarningsMicros');
  const [selectedDay, setSelectedDay] = useState<string | null>(null);
  const days = dateRange(report.startDate, report.endDate).map((day) => ({
    day,
    value: aggregateReport(report.rows.filter((row) => row.date === day))[metric],
  }));
  const values = days.flatMap(({ value }) => (typeof value === 'bigint' ? [value] : []));
  const hasPartialDay = days.some(({ value }) => value === 'partial');
  const low = values.reduce((min, value) => (value < min ? value : min), zero);
  const high = values.reduce((max, value) => (value > max ? value : max), zero);
  const span = high - low || BigInt(1);
  const percent = (value: bigint) => Number((value * BigInt(10_000)) / span) / 100;
  const baseline = percent(-low);
  const active =
    days.find(({ day }) => day === selectedDay) ??
    [...days].reverse().find(({ value }) => typeof value === 'bigint');
  const dateLabel = (value: string) => value.slice(5).replace('-', '.');

  return (
    <section className={`${panel} min-w-0 p-4 sm:p-5`} aria-labelledby="admob-trend">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 id="admob-trend" className="font-semibold">
          일별 추이
        </h2>
        <label>
          <span className="sr-only">그래프 지표</span>
          <select
            className={control}
            value={metric}
            onChange={(event) => setMetric(event.target.value as Metric)}
          >
            {metricKeys.map((key) => (
              <option key={key} value={key}>
                {metrics[key].label}
              </option>
            ))}
          </select>
        </label>
      </div>
      {!values.length ? (
        <p className="text-surface-muted mt-6 mb-4 text-sm">
          {hasPartialDay
            ? '일부 값이 누락돼 이 지표의 일별 추이를 계산할 수 없어요.'
            : '이 지표는 선택한 기간에 표시할 데이터가 없어요.'}
        </p>
      ) : (
        <figure className="mt-3 space-y-2.5" aria-label={`일별 ${metrics[metric].label} 그래프`}>
          <figcaption
            aria-live="polite"
            className="text-surface-muted flex min-h-6 flex-wrap items-baseline gap-x-2 text-xs tabular-nums"
          >
            {active ? (
              <>
                <span>{dateLabel(active.day)}</span>
                <strong className="text-sm text-black">
                  <MetricValue
                    metric={metric}
                    value={active.value}
                    currency={report.currencyCode}
                  />
                </strong>
              </>
            ) : null}
          </figcaption>
          <div className="flex min-w-0 gap-2">
            <div
              aria-hidden
              className="text-surface-muted flex max-w-25 flex-col justify-between overflow-hidden py-1 text-right text-[11px] break-all tabular-nums"
            >
              <span>{formatMetric(metric, high, report.currencyCode)}</span>
              {low !== high ? <span>{formatMetric(metric, low, report.currencyCode)}</span> : null}
            </div>
            <div className="min-w-0 flex-1">
              <div className="border-surface-border relative flex h-28 min-w-0 items-stretch border-y sm:h-36">
                <div
                  aria-hidden
                  className="border-surface-border pointer-events-none absolute inset-x-0 border-t"
                  style={{ bottom: `${baseline}%` }}
                />
                {days.map(({ day, value }) => {
                  const plotted = typeof value === 'bigint' ? value : null;
                  const height = plotted === null ? 0 : Math.abs(percent(plotted));
                  const bar =
                    plotted === null
                      ? 'bg-transparent'
                      : day === active?.day
                        ? 'bg-primary-gray'
                        : 'bg-sky-700';
                  return (
                    <div
                      key={day}
                      onPointerEnter={() => setSelectedDay(day)}
                      className="relative h-full min-w-0 flex-1 px-px sm:px-0.5"
                      aria-hidden
                    >
                      <span
                        className={`absolute inset-x-px rounded-t-sm sm:inset-x-0.5 ${bar}`}
                        style={{
                          height: plotted === zero ? 1 : `${height}%`,
                          bottom: `${plotted !== null && plotted < zero ? baseline - height : baseline}%`,
                        }}
                      />
                    </div>
                  );
                })}
              </div>
              <div
                aria-hidden
                className="text-surface-muted mt-1.5 flex justify-between text-[11px] tabular-nums"
              >
                <span>{dateLabel(days[0].day)}</span>
                <span>{dateLabel(days[days.length - 1].day)}</span>
              </div>
            </div>
          </div>
          <label className="text-surface-muted flex flex-wrap items-center gap-2 text-xs">
            날짜별 값 확인
            <select
              className={`${control} text-xs`}
              value={active?.day ?? ''}
              onChange={(event) => setSelectedDay(event.target.value)}
            >
              {days.map(({ day }) => (
                <option key={day} value={day}>
                  {dateLabel(day)}
                </option>
              ))}
            </select>
          </label>
        </figure>
      )}
    </section>
  );
}

function PlatformComparison({ report }: { report: AdMobReport }) {
  const totals = platforms.map((platform) =>
    aggregateReport(report.rows.filter((row) => row.platform === platform)),
  );
  return (
    <section className={`${panel} min-w-0 p-4 sm:p-5`} aria-labelledby="admob-platforms">
      <h2 id="admob-platforms" className="mb-3 font-semibold">
        플랫폼 비교
      </h2>
      <table className="w-full text-sm tabular-nums">
        <thead className="text-surface-muted text-xs">
          <tr>
            <th scope="col" className="pb-2 text-left font-medium">
              지표
            </th>
            {platforms.map((platform) => (
              <th key={platform} scope="col" className="pb-2 pl-2 text-right font-semibold">
                {platformLabel(platform)}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {platformKeys.map((metric) => (
            <tr key={metric} className="border-surface-border border-t">
              <th scope="row" className="py-2 text-left font-medium">
                {metrics[metric].label}
              </th>
              {platforms.map((platform, index) => (
                <td
                  key={platform}
                  className="py-2 pl-2 text-right [overflow-wrap:anywhere] break-words"
                >
                  <MetricValue
                    metric={metric}
                    value={totals[index][metric]}
                    currency={report.currencyCode}
                  />
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  );
}

function Details({ report }: { report: AdMobReport }) {
  const [platform, setPlatform] = useState<Platform | 'ALL'>('ALL');
  const rows = report.rows.filter((row) => platform === 'ALL' || platform === row.platform);
  const dates = [...new Set(rows.map(({ date }) => date))].sort((a, b) => b.localeCompare(a));
  const groups = dates.flatMap((date) =>
    platforms.flatMap((key) => {
      const group = rows.filter((row) => row.date === date && row.platform === key);
      return group.length ? [{ date, platform: key, totals: aggregateReport(group) }] : [];
    }),
  );
  const totals = aggregateReport(rows);

  return (
    <section className={`${panel} min-w-0 overflow-hidden`} aria-labelledby="admob-detail">
      <div className="flex flex-wrap items-center justify-between gap-2 p-4 sm:p-5">
        <div>
          <h2 id="admob-detail" className="font-semibold">
            일별 상세
          </h2>
          <p className="text-surface-muted mt-1 text-xs">
            플랫폼별로 필터링하고 표를 가로로 스크롤해 모든 지표를 보세요.
          </p>
        </div>
        <label>
          <span className="sr-only">표에서 볼 플랫폼</span>
          <select
            value={platform}
            className={control}
            onChange={(event) => setPlatform(event.target.value as Platform | 'ALL')}
          >
            <option value="ALL">모든 플랫폼</option>
            {platforms.map((key) => (
              <option key={key} value={key}>
                {platformLabel(key)}
              </option>
            ))}
          </select>
        </label>
      </div>
      {groups.length ? (
        <div
          tabIndex={0}
          role="region"
          aria-label="일별 상세 데이터 표"
          className="focus-visible:outline-primary relative max-h-96 overflow-auto focus-visible:outline-2 focus-visible:-outline-offset-2"
        >
          <table className="w-full text-sm whitespace-nowrap tabular-nums">
            <thead className="bg-surface-soft text-surface-muted sticky top-0 text-xs">
              <tr>
                <th scope="col" className="px-4 py-2.5 text-left">
                  날짜
                </th>
                <th scope="col" className="px-3 py-2.5 text-left">
                  플랫폼
                </th>
                {metricKeys.map((metric) => (
                  <th key={metric} scope="col" className="px-3 py-2.5 text-right">
                    {metrics[metric].label}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              <tr className="bg-primary-5 text-primary-gray font-semibold">
                <th scope="row" colSpan={2} className="px-4 py-2.5 text-left">
                  기간 합계 · 비율
                </th>
                {metricKeys.map((metric) => (
                  <td key={metric} className="px-3 py-2.5 text-right">
                    <MetricValue
                      metric={metric}
                      value={totals[metric]}
                      currency={report.currencyCode}
                    />
                  </td>
                ))}
              </tr>
              {groups.map((row) => (
                <tr key={`${row.date}-${row.platform}`} className="border-surface-border border-t">
                  <th scope="row" className="px-4 py-2.5 text-left font-medium">
                    <time dateTime={row.date}>{row.date}</time>
                  </th>
                  <td className="px-3 py-2.5">{platformLabel(row.platform)}</td>
                  {metricKeys.map((metric) => (
                    <td key={metric} className="px-3 py-2.5 text-right">
                      <MetricValue
                        metric={metric}
                        value={row.totals[metric]}
                        currency={report.currencyCode}
                      />
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <p className="text-surface-muted px-4 pb-5 text-sm">
          이 플랫폼은 선택한 기간에 반환된 실적이 없어요.
        </p>
      )}
    </section>
  );
}

export function AdMobDashboard({ report }: { report: AdMobReport }) {
  const total = aggregateReport(report.rows);
  return (
    <div className="min-w-0 space-y-5">
      <div className="text-surface-muted flex flex-wrap justify-between gap-x-4 gap-y-1 text-xs">
        <p>
          <span className="font-semibold text-black tabular-nums">
            {report.startDate} ~ {report.endDate}
          </span>{' '}
          · {report.timeZone} 기준
        </p>
        <p>
          마지막 동기화{' '}
          <time dateTime={report.lastSyncedAt}>
            {new Date(report.lastSyncedAt).toLocaleString('ko-KR', { timeZone: 'Asia/Seoul' })}
          </time>{' '}
          (한국 시간)
        </p>
      </div>
      {report.stale || report.upstreamWarning ? (
        <div role="status" className="bg-surface-cream rounded-xl px-4 py-3 text-sm">
          {report.stale ? <p>갱신에 실패해 이전 동기화 결과를 보여드려요.</p> : null}
          {report.upstreamWarning ? (
            <p>AdMob 응답에 경고가 있어 일부 지표가 지연되거나 누락될 수 있어요.</p>
          ) : null}
        </div>
      ) : null}
      {!report.rows.length ? (
        <div className={`${wash} p-5 text-sm`}>
          <p className="font-semibold">이 기간에 반환된 광고 실적이 없어요.</p>
          <p className="text-surface-muted mt-1">다른 조회 기간을 선택해 보세요.</p>
        </div>
      ) : (
        <>
          <dl
            aria-label="기간 전체 광고 실적"
            className={`${wash} grid grid-cols-2 gap-x-4 gap-y-4 px-4 py-4 sm:grid-cols-4 sm:gap-x-5 sm:p-5`}
          >
            {summary.map((metric) => (
              <div key={metric} className="min-w-0">
                <dt className="text-surface-muted text-xs font-medium">{metrics[metric].label}</dt>
                <dd className="mt-1 text-lg leading-snug font-bold tracking-tight [overflow-wrap:anywhere] tabular-nums">
                  <MetricValue
                    metric={metric}
                    value={total[metric]}
                    currency={report.currencyCode}
                  />
                </dd>
              </div>
            ))}
          </dl>
          <div className="grid min-w-0 gap-5 lg:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)]">
            <Trend key={report.startDate} report={report} />
            <PlatformComparison report={report} />
          </div>
          <Details report={report} />
          <details className={`${wash} px-4 text-sm`}>
            <summary className="focus-visible:outline-primary cursor-pointer py-3 font-semibold focus-visible:outline-2">
              지표 계산 기준
            </summary>
            <p className="text-surface-muted mb-3 text-xs">
              —는 값이 없거나 분모가 0인 경우입니다. 일부 누락은 불완전한 합계 대신 표시합니다.
              비율은 건수 합계를 기준으로 계산합니다.
            </p>
            <dl className="grid gap-x-6 gap-y-3 pb-4 sm:grid-cols-2">
              {metricKeys.map((metric) => (
                <div key={metric}>
                  <dt className="font-semibold">{metrics[metric].label}</dt>
                  <dd className="text-surface-muted text-xs">{metrics[metric].description}</dd>
                </div>
              ))}
            </dl>
          </details>
        </>
      )}
    </div>
  );
}
