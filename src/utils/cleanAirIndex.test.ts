import test from 'node:test';
import assert from 'node:assert/strict';
import { calculateCleanAirIndex } from './cleanAirIndex';
import {
  DEFAULT_HOUSEHOLD_PROFILE,
  buildFallbackRecommendations,
  calculateImpactScore,
} from './airQualityLogic';

test('calculateCleanAirIndex returns 0 when no actions are selected', () => {
  const sample = buildFallbackRecommendations(
    'Delhi NCR',
    380,
    DEFAULT_HOUSEHOLD_PROFILE,
    'Kids school commute',
  );
  const impact = calculateImpactScore(
    sample.recommendations,
    [],
    380,
    DEFAULT_HOUSEHOLD_PROFILE,
  );
  const index = calculateCleanAirIndex(impact);

  assert.equal(index.score, 0);
  assert.equal(index.tierLabel, 'No Actions Active');
  assert.equal(index.exposureComponent, 0);
  assert.equal(index.coverageComponent, 0);
});

test('calculateCleanAirIndex increases monotonically as more actions are selected', () => {
  const sample = buildFallbackRecommendations(
    'Delhi NCR',
    380,
    DEFAULT_HOUSEHOLD_PROFILE,
    'Kids school commute',
  );
  const oneImpact = calculateImpactScore(
    sample.recommendations,
    [sample.recommendations[0].id],
    380,
    DEFAULT_HOUSEHOLD_PROFILE,
  );
  const fourImpact = calculateImpactScore(
    sample.recommendations,
    sample.recommendations.slice(0, 4).map((r) => r.id),
    380,
    DEFAULT_HOUSEHOLD_PROFILE,
  );
  const allImpact = calculateImpactScore(
    sample.recommendations,
    sample.recommendations.map((r) => r.id),
    380,
    DEFAULT_HOUSEHOLD_PROFILE,
  );

  const oneIndex = calculateCleanAirIndex(oneImpact);
  const fourIndex = calculateCleanAirIndex(fourImpact);
  const allIndex = calculateCleanAirIndex(allImpact);

  assert.ok(oneIndex.score > 0);
  assert.ok(fourIndex.score > oneIndex.score);
  assert.ok(allIndex.score > fourIndex.score);
  assert.ok(allIndex.score <= 100);
  assert.equal(allIndex.tierLabel, 'Peak Clean-Air Plan');
});
