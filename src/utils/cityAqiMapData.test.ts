import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildCitySpatialAqiOverlay,
  resolveCityCoordinates,
} from './cityAqiMapData';

test('resolveCityCoordinates resolves preset and arbitrary custom cities cleanly', () => {
  const delhi = resolveCityCoordinates('Delhi NCR');
  assert.equal(delhi.lat, 28.6139);
  assert.equal(delhi.lng, 77.209);

  const bengaluru = resolveCityCoordinates('Bengaluru');
  assert.equal(bengaluru.lat, 12.9716);

  const customA = resolveCityCoordinates('Varanasi');
  const customB = resolveCityCoordinates('Varanasi');
  assert.equal(customA.lat, customB.lat);
  assert.equal(customA.lng, customB.lng);
  assert.ok(Number.isFinite(customA.lat) && Number.isFinite(customA.lng));
});

test('buildCitySpatialAqiOverlay produces 4 neighborhood zones with severity colors', () => {
  const overlay = buildCitySpatialAqiOverlay('Lucknow', 300);
  assert.equal(overlay.zones.length, 4);
  assert.equal(overlay.baseSeverity, 'Severe');
  assert.ok(overlay.hotspotAqi >= overlay.baseAqi);
  assert.ok(overlay.cleanestZoneAqi <= overlay.baseAqi);

  const moderate = buildCitySpatialAqiOverlay('Bengaluru', 84);
  assert.equal(moderate.baseSeverity, 'Moderate');
  assert.equal(moderate.zones[0].strokeColor, '#0F766E');
});
