import test from 'node:test';
import assert from 'node:assert/strict';
import {
  CACHED_PLAN_STORAGE_KEY,
  clearCachedPlan,
  loadCachedPlan,
  parseCachedPlan,
  saveCachedPlan,
  updateCachedPlanSelections,
  type StorageLike,
} from './planCache';
import {
  DEFAULT_HOUSEHOLD_PROFILE,
  buildFallbackRecommendations,
} from './airQualityLogic';

function createMemoryStorage(): StorageLike {
  const store = new Map<string, string>();
  return {
    getItem: (key) => store.get(key) ?? null,
    setItem: (key, value) => {
      store.set(key, value);
    },
    removeItem: (key) => {
      store.delete(key);
    },
  };
}

test('saveCachedPlan and loadCachedPlan round-trip a valid analyzed plan', () => {
  const storage = createMemoryStorage();
  const sample = buildFallbackRecommendations(
    'Delhi NCR',
    380,
    DEFAULT_HOUSEHOLD_PROFILE,
    'Kids school commute and road dust protection',
  );
  const selectedIds = sample.recommendations.slice(0, 3).map((r) => r.id);

  const saved = saveCachedPlan(
    {
      cachedAt: '2026-11-26T19:45:00.000Z',
      selectedCityId: 'delhi-ncr',
      customCityName: 'Kanpur',
      cityName: 'Delhi NCR',
      aqi: 380,
      profile: DEFAULT_HOUSEHOLD_PROFILE,
      scenarioPrompt: 'Kids school commute and road dust protection',
      plan: { ...sample, source: 'gemini' },
      selectedActionIds: selectedIds,
    },
    storage,
  );

  assert.ok(saved);
  const loaded = loadCachedPlan(storage);
  assert.ok(loaded);
  assert.equal(loaded.cityName, 'Delhi NCR');
  assert.equal(loaded.aqi, 380);
  assert.equal(loaded.plan.source, 'gemini');
  assert.equal(loaded.plan.recommendations.length, sample.recommendations.length);
  assert.deepEqual(loaded.selectedActionIds, selectedIds);
});

test('parseCachedPlan rejects malformed JSON or wrong schema versions safely', () => {
  assert.equal(parseCachedPlan(null), null);
  assert.equal(parseCachedPlan('{not-json'), null);
  assert.equal(parseCachedPlan(JSON.stringify({ version: 2 })), null);
  assert.equal(
    parseCachedPlan(
      JSON.stringify({
        version: 1,
        cityName: 'Lucknow',
        plan: { summaryHeadline: 'Hi', advisorNote: 'Note', recommendations: [] },
      }),
    ),
    null,
  );
});

test('updateCachedPlanSelections updates checklist IDs and filters invalid IDs', () => {
  const storage = createMemoryStorage();
  const sample = buildFallbackRecommendations(
    'Lucknow',
    310,
    DEFAULT_HOUSEHOLD_PROFILE,
    'Elderly morning walk check',
  );
  const firstId = sample.recommendations[0].id;
  const secondId = sample.recommendations[1].id;

  saveCachedPlan(
    {
      cachedAt: '2026-11-26T19:45:00.000Z',
      selectedCityId: 'lucknow',
      customCityName: 'Kanpur',
      cityName: 'Lucknow',
      aqi: 310,
      profile: DEFAULT_HOUSEHOLD_PROFILE,
      scenarioPrompt: 'Elderly morning walk check',
      plan: { ...sample, source: 'gemini' },
      selectedActionIds: [firstId],
    },
    storage,
  );

  const updated = updateCachedPlanSelections(
    [firstId, secondId, 'non-existent-id'],
    storage,
  );
  assert.ok(updated);
  assert.deepEqual(updated.selectedActionIds, [firstId, secondId]);

  const reloaded = loadCachedPlan(storage);
  assert.deepEqual(reloaded?.selectedActionIds, [firstId, secondId]);
});

test('clearCachedPlan removes the stored plan entry', () => {
  const storage = createMemoryStorage();
  const sample = buildFallbackRecommendations(
    'Bengaluru',
    85,
    DEFAULT_HOUSEHOLD_PROFILE,
    'Traffic corridor check',
  );

  saveCachedPlan(
    {
      cachedAt: '2026-11-26T19:45:00.000Z',
      selectedCityId: 'bengaluru',
      customCityName: 'Kanpur',
      cityName: 'Bengaluru',
      aqi: 85,
      profile: DEFAULT_HOUSEHOLD_PROFILE,
      scenarioPrompt: 'Traffic corridor check',
      plan: { ...sample, source: 'gemini' },
      selectedActionIds: [sample.recommendations[0].id],
    },
    storage,
  );

  assert.ok(storage.getItem(CACHED_PLAN_STORAGE_KEY));
  clearCachedPlan(storage);
  assert.equal(loadCachedPlan(storage), null);
});
