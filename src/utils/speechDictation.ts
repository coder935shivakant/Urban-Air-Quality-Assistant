export interface SpeechRecognitionAlternativeLike {
  transcript: string;
  confidence?: number;
}

export interface SpeechRecognitionResultLike {
  isFinal: boolean;
  length: number;
  [index: number]: SpeechRecognitionAlternativeLike;
}

export interface SpeechRecognitionResultListLike {
  length: number;
  [index: number]: SpeechRecognitionResultLike;
}

export interface SpeechRecognitionEventLike {
  resultIndex: number;
  results: SpeechRecognitionResultListLike;
}

export interface SpeechRecognitionErrorEventLike {
  error: string;
  message?: string;
}

export interface SpeechRecognitionInstance {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  onstart: (() => void) | null;
  onend: (() => void) | null;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  onerror: ((event: SpeechRecognitionErrorEventLike) => void) | null;
  start: () => void;
  stop: () => void;
  abort: () => void;
}

export type SpeechRecognitionConstructor = new () => SpeechRecognitionInstance;

export interface SpeechLanguageOption {
  code: string;
  label: string;
}

export const SPEECH_LANGUAGES: SpeechLanguageOption[] = [
  { code: 'en-IN', label: 'English (India)' },
  { code: 'en-US', label: 'English (US)' },
  { code: 'hi-IN', label: 'Hindi (हिन्दी)' },
];

export function getSpeechRecognitionConstructor(): SpeechRecognitionConstructor | null {
  if (typeof window === 'undefined') return null;
  const win = window as unknown as {
    SpeechRecognition?: SpeechRecognitionConstructor;
    webkitSpeechRecognition?: SpeechRecognitionConstructor;
  };
  return win.SpeechRecognition ?? win.webkitSpeechRecognition ?? null;
}

export function mergeTranscript(
  baseText: string,
  finalizedSegment: string,
  interimSegment: string,
): string {
  const spoken = [finalizedSegment.trim(), interimSegment.trim()]
    .filter(Boolean)
    .join(' ')
    .trim();

  if (!spoken) return baseText;

  const trimmedBase = baseText.trimEnd();
  if (!trimmedBase) return spoken;

  return `${trimmedBase} ${spoken}`;
}

export function extractTranscriptSegments(event: SpeechRecognitionEventLike): {
  finalText: string;
  interimText: string;
} {
  let finalText = '';
  let interimText = '';

  for (let i = 0; i < event.results.length; i += 1) {
    const result = event.results[i];
    const alternative = result[0];
    if (!alternative || !alternative.transcript) continue;
    if (result.isFinal) {
      finalText += `${alternative.transcript} `;
    } else {
      interimText += `${alternative.transcript} `;
    }
  }

  return {
    finalText: finalText.trim(),
    interimText: interimText.trim(),
  };
}

export function mapSpeechErrorToMessage(errorCode: string): string {
  switch (errorCode) {
    case 'not-allowed':
    case 'service-not-allowed':
      return 'Microphone access was denied. Enable microphone permission in your browser settings to dictate your scenario.';
    case 'no-speech':
      return 'No speech was detected. Check your microphone and try speaking again.';
    case 'audio-capture':
      return 'No microphone was found on this device. Connect a mic or type your scenario below.';
    case 'network':
      return 'Speech recognition requires an active internet connection in this browser.';
    case 'aborted':
      return '';
    default:
      return 'Voice dictation stopped unexpectedly. You can try again or type your scenario directly.';
  }
}
