import test from 'node:test';
import assert from 'node:assert/strict';
import { buildSevenDayAqiTrend } from './airQualityTrends';

test('buildSevenDayAqiTrend returns 7 days ending on Today with matching current AQI', () => {
  const trend = buildSevenDayAqiTrend('Delhi NCR', 380);
  assert.equal(trend.points.length, 7);
  assert.equal(trend.points[6].dayLabel, 'Today');
  assert.equal(trend.points[6].aqi, 380);
  assert.equal(trend.points[6].severity, 'Severe');
  assert.ok(trend.sevenDayAvg > 100);
  assert.ok(trend.peakDay.aqi >= 380);
});

test('buildSevenDayAqiTrend reacts deterministically to custom cities and moderate AQI', () => {
  const kanpurA = buildSevenDayAqiTrend('Kanpur', 260);
  const kanpurB = buildSevenDayAqiTrend('Kanpur', 260);
  assert.deepEqual(kanpurA.points, kanpurB.points);

  const blr = buildSevenDayAqiTrend('Bengaluru', 84);
  assert.equal(blr.points[6].aqi, 84);
  assert.equal(blr.points[6].severity, 'Moderate');
});
