const MICROS_PER_UNIT = BigInt(1_000_000);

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
  }[];
}

export function aggregateReport(rows: AdMobReport['rows']) {
  const totals = {
    ANDROID: { impressions: BigInt(0), earnings: BigInt(0) },
    IOS: { impressions: BigInt(0), earnings: BigInt(0) },
  };
  for (const row of rows) {
    totals[row.platform].impressions += BigInt(row.impressions);
    totals[row.platform].earnings += BigInt(row.estimatedEarningsMicros);
  }
  return totals;
}

export function formatMicros(micros: bigint, currency: string) {
  const absolute = micros < BigInt(0) ? -micros : micros;
  const whole = (absolute / MICROS_PER_UNIT).toLocaleString('ko-KR');
  const decimal = (absolute % MICROS_PER_UNIT).toString().padStart(6, '0').replace(/0+$/, '');
  return `${micros < BigInt(0) ? '-' : ''}${whole}${decimal ? `.${decimal}` : ''} ${currency}`;
}
