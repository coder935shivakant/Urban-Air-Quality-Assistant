import { useCallback, useEffect, useRef, useState } from 'react';
import {
  extractTranscriptSegments,
  getSpeechRecognitionConstructor,
  mapSpeechErrorToMessage,
  mergeTranscript,
  type SpeechRecognitionInstance,
} from '../utils/speechDictation';

interface UseSpeechDictationOptions {
  currentText: string;
  onTextChange: (nextText: string) => void;
  language: string;
}

export function useSpeechDictation({
  currentText,
  onTextChange,
  language,
}: UseSpeechDictationOptions) {
  const [isSupported] = useState<boolean>(
    () => getSpeechRecognitionConstructor() !== null,
  );
  const [isListening, setIsListening] = useState<boolean>(false);
  const [interimTranscript, setInterimTranscript] = useState<string>('');
  const [speechError, setSpeechError] = useState<string | null>(null);

  const recognitionRef = useRef<SpeechRecognitionInstance | null>(null);
  const baseTextRef = useRef<string>(currentText);
  const latestTextRef = useRef<string>(currentText);
  const onTextChangeRef = useRef(onTextChange);

  useEffect(() => {
    latestTextRef.current = currentText;
  }, [currentText]);

  useEffect(() => {
    onTextChangeRef.current = onTextChange;
  }, [onTextChange]);

  const stopListening = useCallback(() => {
    if (recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch {
        // Ignore stop errors if already stopped
      }
    }
    setIsListening(false);
    setInterimTranscript('');
  }, []);

  const startListening = useCallback(() => {
    const RecognitionCtor = getSpeechRecognitionConstructor();
    if (!RecognitionCtor) {
      setSpeechError(
        'Voice input is not supported in this browser. Try Chrome, Edge, or Safari, or type your scenario below.',
      );
      return;
    }

    if (recognitionRef.current) {
      try {
        recognitionRef.current.abort();
      } catch {
        // Ignore abort errors
      }
      recognitionRef.current = null;
    }

    setSpeechError(null);
    baseTextRef.current = latestTextRef.current;

    const recognition = new RecognitionCtor();
    recognition.continuous = true;
    recognition.interimResults = true;
    recognition.lang = language;

    recognition.onstart = () => {
      setIsListening(true);
      setSpeechError(null);
    };

    recognition.onresult = (event) => {
      const { finalText, interimText } = extractTranscriptSegments(event);
      setInterimTranscript(interimText);
      const merged = mergeTranscript(baseTextRef.current, finalText, interimText);
      onTextChangeRef.current(merged);
    };

    recognition.onerror = (event) => {
      const friendly = mapSpeechErrorToMessage(event.error);
      if (friendly) {
        setSpeechError(friendly);
      }
      setIsListening(false);
      setInterimTranscript('');
    };

    recognition.onend = () => {
      setIsListening(false);
      setInterimTranscript('');
      recognitionRef.current = null;
    };

    recognitionRef.current = recognition;

    try {
      recognition.start();
    } catch {
      setSpeechError(
        'Unable to start voice dictation. Check microphone permissions and try again.',
      );
      setIsListening(false);
      recognitionRef.current = null;
    }
  }, [language]);

  const toggleListening = useCallback(() => {
    if (isListening) {
      stopListening();
    } else {
      startListening();
    }
  }, [isListening, startListening, stopListening]);

  useEffect(() => {
    return () => {
      if (recognitionRef.current) {
        try {
          recognitionRef.current.abort();
        } catch {
          // Cleanup on unmount
        }
        recognitionRef.current = null;
      }
    };
  }, []);

  return {
    isSupported,
    isListening,
    interimTranscript,
    speechError,
    clearSpeechError: () => setSpeechError(null),
    startListening,
    stopListening,
    toggleListening,
  };
}
