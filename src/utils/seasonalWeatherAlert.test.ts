import test from 'node:test';
import assert from 'node:assert/strict';
import { evaluateSeasonalHealthAlert } from './seasonalWeatherAlert';
import { DEFAULT_HOUSEHOLD_PROFILE } from './airQualityLogic';

test('evaluateSeasonalHealthAlert triggers severe inversion warning for Delhi NCR winter smog', () => {
  const alert = evaluateSeasonalHealthAlert(
    'Delhi NCR',
    380,
    DEFAULT_HOUSEHOLD_PROFILE,
  );

  assert.equal(alert.hasWarning, true);
  assert.equal(alert.severity, 'severe');
  assert.equal(alert.triggerType, 'temperature_inversion');
  assert.ok(alert.weather.windSpeedKmh <= 6);
  assert.ok(alert.weather.mixingHeightMeters <= 250);
  assert.ok(alert.title.includes('Delhi NCR'));
});

test('evaluateSeasonalHealthAlert clears warning when Bengaluru moderate dispersion is active', () => {
  const alert = evaluateSeasonalHealthAlert(
    'Bengaluru',
    84,
    DEFAULT_HOUSEHOLD_PROFILE,
  );

  assert.equal(alert.hasWarning, false);
  assert.equal(alert.severity, 'stable');
  assert.equal(alert.triggerType, 'stable');
  assert.ok(alert.weather.windSpeedKmh >= 10);
});

test('evaluateSeasonalHealthAlert triggers elevated warning for Lucknow poor/severe threshold', () => {
  const alert = evaluateSeasonalHealthAlert(
    'Lucknow',
    210,
    DEFAULT_HOUSEHOLD_PROFILE,
  );

  assert.equal(alert.hasWarning, true);
  assert.equal(alert.severity, 'elevated');
});
