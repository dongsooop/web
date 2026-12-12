const MICROS_PER_UNIT = BigInt(1_000_000);
const ZERO = BigInt(0);

export const platforms = ['ANDROID', 'IOS'] as const;
export type Platform = (typeof platforms)[number];
export type ReportDays = 7 | 30;

export interface AdMobReport {
  startDate: string;
  endDate: string;
  timeZone: string;
  currencyCode: string;
  lastSyncedAt: string;
  stale: boolean;
  upstreamWarning: boolean;
  rows: {
    date: string;
    platform: Platform;
    impressions: string;
    estimatedEarningsMicros: string;
    adRequests?: string | null;
    matchedRequests?: string | null;
    clicks?: string | null;
  }[];
}

export type ReportRow = AdMobReport['rows'][number];

const rawMetrics = [
  'estimatedEarningsMicros',
  'impressions',
  'adRequests',
  'matchedRequests',
  'clicks',
] as const;
type RawMetric = (typeof rawMetrics)[number];

export const metrics = {
  estimatedEarningsMicros: {
    label: '추정 수익',
    description: 'AdMob 네트워크가 집계한 수익 추정치입니다.',
  },
  impressions: { label: '노출수', description: '광고가 화면에 표시된 횟수입니다.' },
  ecpm: { label: 'eCPM', description: '노출 1,000회당 추정 수익입니다.' },
  clicks: { label: '클릭수', description: '광고가 클릭된 횟수입니다.' },
  ctr: { label: '클릭률', description: '노출 대비 클릭 비율입니다.' },
  adRequests: { label: '광고 요청', description: '앱이 AdMob에 광고를 요청한 횟수입니다.' },
  matchedRequests: { label: '매칭된 요청', description: '광고가 반환된 요청 횟수입니다.' },
  matchRate: { label: '매칭률', description: '요청 중 광고가 반환된 비율입니다.' },
  showRate: { label: '게재율', description: '매칭된 요청 대비 실제 광고 노출 비율입니다.' },
} as const;

export type Metric = keyof typeof metrics;
export const metricKeys = Object.keys(metrics) as Metric[];

export function platformLabel(platform: Platform) {
  return platform === 'ANDROID' ? 'Android' : 'iOS';
}

// A partial aggregate is not a valid period total. Keep it distinct from no data.
export type MetricResult = bigint | 'partial' | null;

function sum(rows: ReportRow[], metric: RawMetric): MetricResult {
  let valid = 0;
  let result = ZERO;
  for (const row of rows) {
    const value = row[metric];
    if (value == null || !/^-?\d+$/.test(value)) continue;
    valid++;
    result += BigInt(value);
  }
  return !valid ? null : valid < rows.length ? 'partial' : result;
}

function ratio(
  numerator: MetricResult,
  denominator: MetricResult,
  multiplier: number,
): MetricResult {
  if (numerator === null || denominator === null || denominator === ZERO) return null;
  if (numerator === 'partial' || denominator === 'partial') return 'partial';
  if (denominator < ZERO) return null;
  const scaled = numerator * BigInt(multiplier);
  const absolute = scaled < ZERO ? -scaled : scaled;
  const rounded = (absolute + denominator / BigInt(2)) / denominator;
  return scaled < ZERO ? -rounded : rounded;
}

export function aggregateReport(rows: ReportRow[]): Record<Metric, MetricResult> {
  const [estimatedEarningsMicros, impressions, adRequests, matchedRequests, clicks] =
    rawMetrics.map((metric) => sum(rows, metric));
  return {
    estimatedEarningsMicros,
    impressions,
    adRequests,
    matchedRequests,
    clicks,
    ecpm: ratio(estimatedEarningsMicros, impressions, 1000),
    // e.g. 1234 basis points -> 12.34%
    ctr: ratio(clicks, impressions, 10_000),
    matchRate: ratio(matchedRequests, adRequests, 10_000),
    showRate: ratio(impressions, matchedRequests, 10_000),
  };
}

function formatDecimal(amount: bigint, unit: bigint, places: number) {
  const absolute = amount < ZERO ? -amount : amount;
  const whole = (absolute / unit).toLocaleString('ko-KR');
  const fraction = (absolute % unit).toString().padStart(places, '0').replace(/0+$/, '');
  return `${amount < ZERO ? '-' : ''}${whole}${fraction ? `.${fraction}` : ''}`;
}

export function formatMetric(metric: Metric, value: bigint, currency: string) {
  if (metric === 'estimatedEarningsMicros' || metric === 'ecpm') {
    return `${formatDecimal(value, MICROS_PER_UNIT, 6)} ${currency}`;
  }
  if (metric === 'ctr' || metric === 'matchRate' || metric === 'showRate') {
    return `${formatDecimal(value, BigInt(100), 2)}%`;
  }
  return value.toLocaleString('ko-KR');
}

export function dateRange(start: string, end: string) {
  const dates: string[] = [];
  const date = new Date(`${start}T12:00:00Z`);
  // The largest selectable period is 30 days. Never let malformed input hang the page.
  while (!Number.isNaN(date.valueOf()) && dates.length < 30) {
    const day = date.toISOString().slice(0, 10);
    if (day > end) break;
    dates.push(day);
    date.setUTCDate(date.getUTCDate() + 1);
  }
  return dates;
}
