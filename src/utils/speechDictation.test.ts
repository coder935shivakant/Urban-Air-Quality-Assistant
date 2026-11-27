import test from 'node:test';
import assert from 'node:assert/strict';
import {
  extractTranscriptSegments,
  mapSpeechErrorToMessage,
  mergeTranscript,
} from './speechDictation';

test('mergeTranscript appends finalized and interim speech cleanly onto existing prompt text', () => {
  assert.equal(mergeTranscript('', 'We have two kids', 'near a road'), 'We have two kids near a road');
  assert.equal(
    mergeTranscript('AQI is 380.', 'My mother has asthma', ''),
    'AQI is 380. My mother has asthma',
  );
  assert.equal(mergeTranscript('Existing note', '', ''), 'Existing note');
});

test('extractTranscriptSegments separates final and interim results', () => {
  const result = extractTranscriptSegments({
    resultIndex: 0,
    results: {
      length: 2,
      0: { isFinal: true, length: 1, 0: { transcript: 'We live in Delhi NCR' } },
      1: { isFinal: false, length: 1, 0: { transcript: 'and have two children' } },
    },
  });

  assert.equal(result.finalText, 'We live in Delhi NCR');
  assert.equal(result.interimText, 'and have two children');
});

test('mapSpeechErrorToMessage returns clear human guidance for permissions and mic errors', () => {
  assert.match(mapSpeechErrorToMessage('not-allowed'), /Microphone access was denied/);
  assert.match(mapSpeechErrorToMessage('no-speech'), /No speech was detected/);
  assert.match(mapSpeechErrorToMessage('audio-capture'), /No microphone was found/);
  assert.equal(mapSpeechErrorToMessage('aborted'), '');
});
