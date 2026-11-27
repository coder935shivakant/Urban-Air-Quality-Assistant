import test from 'node:test';
import assert from 'node:assert/strict';
import {
  DEFAULT_HOUSEHOLD_PROFILE,
  buildFallbackRecommendations,
  calculateAlertState,
  calculateImpactScore,
  formatFamilyActionPlanText,
  getSeverityFromAqi,
} from './airQualityLogic';

test('getSeverityFromAqi maps AQI thresholds accurately', () => {
  assert.equal(getSeverityFromAqi(65), 'Moderate');
  assert.equal(getSeverityFromAqi(100), 'Moderate');
  assert.equal(getSeverityFromAqi(185), 'Poor');
  assert.equal(getSeverityFromAqi(380), 'Severe');
  assert.equal(getSeverityFromAqi(440), 'Hazardous');
});

test('calculateAlertState calculates dynamic alert badge for hazardous and moderate conditions', () => {
  const hazardous = calculateAlertState('Delhi NCR', 425, DEFAULT_HOUSEHOLD_PROFILE);
  assert.equal(hazardous.severity, 'Hazardous');
  assert.equal(hazardous.isHazardous, true);
  assert.ok(hazardous.alertCount >= 3);
  assert.match(hazardous.badgeLabel, /Hazardous/);

  const moderate = calculateAlertState('Bengaluru', 75, DEFAULT_HOUSEHOLD_PROFILE);
  assert.equal(moderate.severity, 'Moderate');
  assert.equal(moderate.isHazardous, false);
  assert.equal(moderate.alertCount, 1);
  assert.match(moderate.badgeLabel, /Moderate/);
});

test('calculateImpactScore updates dynamically when actions are toggled', () => {
  const plan = buildFallbackRecommendations(
    'Delhi NCR',
    380,
    DEFAULT_HOUSEHOLD_PROFILE,
    'Two kids near busy road',
  );
  const none = calculateImpactScore(plan.recommendations, [], 380, DEFAULT_HOUSEHOLD_PROFILE);
  assert.equal(none.activeCount, 0);
  assert.equal(none.pm25ExposureReductionPct, 0);
  assert.equal(none.co2SavedKgDaily, 0);

  const firstThreeIds = plan.recommendations.slice(0, 3).map((item) => item.id);
  const partial = calculateImpactScore(
    plan.recommendations,
    firstThreeIds,
    380,
    DEFAULT_HOUSEHOLD_PROFILE,
  );
  assert.equal(partial.activeCount, 3);
  assert.ok(partial.pm25ExposureReductionPct > 25);
  assert.ok(partial.effectiveIndoorAqi < 380);
  assert.ok(partial.co2SavedKgDaily > 0);
});

test('formatFamilyActionPlanText includes selected actions and disclaimer', () => {
  const plan = buildFallbackRecommendations('Lucknow', 295, DEFAULT_HOUSEHOLD_PROFILE, '');
  const selected = [plan.recommendations[0].id];
  const impact = calculateImpactScore(plan.recommendations, selected, 295, DEFAULT_HOUSEHOLD_PROFILE);
  const summary = formatFamilyActionPlanText(
    'Lucknow',
    295,
    DEFAULT_HOUSEHOLD_PROFILE,
    plan.recommendations,
    selected,
    impact,
  );
  assert.match(summary, /LUCKNOW/);
  assert.match(summary, /AQI 295/);
  assert.match(summary, /does not replace medical advice/);
});
