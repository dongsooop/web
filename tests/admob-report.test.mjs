import assert from 'node:assert/strict';
import { test } from 'node:test';
import { aggregateReport, formatMetric, dateRange } from '../src/features/admob/report.ts';

const base = {
  date: '2026-12-01',
  platform: 'ANDROID',
  impressions: '100',
  estimatedEarningsMicros: '1500000',
  clicks: '10',
  adRequests: '300',
  matchedRequests: '200',
};
const varied = {
  ...base,
  impressions: '3',
  clicks: '3',
  adRequests: '4',
  matchedRequests: '3',
  estimatedEarningsMicros: '100',
};
const zero = { ...base, impressions: '0', clicks: '0', adRequests: '0', matchedRequests: '0' };
test('aggregated rates use summed numerators and denominators with exact rounding', () => {
  const values = aggregateReport([base, varied]);
  assert.equal(formatMetric('ctr', values.ctr, 'KRW'), '12.62%');
  assert.equal(formatMetric('matchRate', values.matchRate, 'KRW'), '66.78%');
  assert.equal(formatMetric('showRate', values.showRate, 'KRW'), '50.74%');
  assert.equal(formatMetric('ecpm', values.ecpm, 'KRW'), '14.564078 KRW');
});
test('nulls, absent values, and zeros remain distinct across scopes', () => {
  assert.equal(aggregateReport([{ ...base, clicks: null }, varied]).ctr, 'partial');
  assert.equal(aggregateReport([{ ...base, adRequests: undefined }]).matchRate, null);
  assert.equal(aggregateReport([zero]).clicks, 0n);
  assert.equal(aggregateReport([zero]).ctr, null);
  assert.equal(aggregateReport([]).impressions, null);
});
test('exact integers over Number.MAX_SAFE_INTEGER round-trip and sum', () => {
  const values = aggregateReport([
    { ...base, impressions: '9007199254740993' },
    { ...base, impressions: '2' },
  ]);
  assert.equal(values.impressions, 9007199254740995n);
  assert.equal(formatMetric('impressions', values.impressions, 'KRW'), '9,007,199,254,740,995');
});
test('calendar date range crosses month, skips malformed input, and bounds length', () => {
  assert.deepEqual(dateRange('2026-11-30', '2026-12-02'), [
    '2026-11-30',
    '2026-12-01',
    '2026-12-02',
  ]);
  assert.equal(dateRange('2026-11-30', '2027-12-02').length, 30);
  assert.deepEqual(dateRange('invalid', '2026-12-02'), []);
});

test('partially missing counts keep valid totals hidden without suppressing other metrics', () => {
  const partial = aggregateReport([base, { ...varied, clicks: null }]);
  assert.equal(partial.clicks, 'partial');
  assert.equal(partial.ctr, 'partial');
  assert.equal(partial.impressions, 103n);
  const legacy = aggregateReport([
    { ...base, clicks: undefined },
    { ...varied, clicks: undefined },
  ]);
  assert.equal(legacy.clicks, null);
  assert.equal(legacy.ctr, null);
  const zeros = aggregateReport([zero, { ...zero, clicks: null }]);
  assert.equal(zeros.clicks, 'partial');
  assert.equal(zeros.ctr, null);
});
