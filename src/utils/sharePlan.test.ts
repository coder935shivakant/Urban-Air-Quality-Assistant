import test from 'node:test';
import assert from 'node:assert/strict';
import {
  DEFAULT_HOUSEHOLD_PROFILE,
  buildFallbackRecommendations,
  calculateImpactScore,
} from './airQualityLogic';
import {
  buildShareUrl,
  createSharedPlanPayload,
  decodeSharedPlanPayload,
  encodeSharedPlanPayload,
  formatSocialPostCaption,
} from './sharePlan';

test('sharePlan encodes and decodes payload round-trip cleanly', () => {
  const plan = buildFallbackRecommendations('Delhi NCR', 380, DEFAULT_HOUSEHOLD_PROFILE, '');
  const selectedIds = plan.recommendations.slice(0, 4).map((r) => r.id);
  const impact = calculateImpactScore(
    plan.recommendations,
    selectedIds,
    380,
    DEFAULT_HOUSEHOLD_PROFILE,
  );

  const payload = createSharedPlanPayload({
    cityName: 'Delhi NCR',
    aqi: 380,
    profile: DEFAULT_HOUSEHOLD_PROFILE,
    items: plan.recommendations,
    selectedIds,
    impact,
    nonce: 'demo1',
    createdAt: '2026-11-26',
  });

  const encoded = encodeSharedPlanPayload(payload);
  const decoded = decodeSharedPlanPayload(encoded);

  assert.ok(decoded);
  assert.equal(decoded.city, 'Delhi NCR');
  assert.equal(decoded.aqi, 380);
  assert.equal(decoded.severity, 'Severe');
  assert.equal(decoded.actions.length, 4);
  assert.equal(decoded.pm25DropPct, impact.pm25ExposureReductionPct);
  assert.match(decoded.planCode, /^CB-[A-Z0-9]{6}$/);
});

test('decodeSharedPlanPayload returns null for malformed tokens', () => {
  assert.equal(decodeSharedPlanPayload(''), null);
  assert.equal(decodeSharedPlanPayload('not-valid-base64!!!'), null);
});

test('buildShareUrl and formatSocialPostCaption include unique link and impact metrics', () => {
  const plan = buildFallbackRecommendations('Lucknow', 295, DEFAULT_HOUSEHOLD_PROFILE, '');
  const selectedIds = plan.recommendations.slice(0, 3).map((r) => r.id);
  const impact = calculateImpactScore(
    plan.recommendations,
    selectedIds,
    295,
    DEFAULT_HOUSEHOLD_PROFILE,
  );

  const payload = createSharedPlanPayload({
    cityName: 'Lucknow',
    aqi: 295,
    profile: DEFAULT_HOUSEHOLD_PROFILE,
    items: plan.recommendations,
    selectedIds,
    impact,
    nonce: 'lk-2',
    createdAt: '2026-11-26',
  });

  const url = buildShareUrl('https://clearbreath.example', '/', payload);
  assert.ok(url.startsWith('https://clearbreath.example/?plan='));

  const caption = formatSocialPostCaption(payload, url);
  assert.match(caption, /Lucknow/);
  assert.match(caption, /AQI 295/);
  assert.match(caption, /indoor PM2\.5 exposure/);
  assert.ok(caption.includes(url));
});
