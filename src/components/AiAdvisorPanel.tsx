import React, { useState } from 'react';
import {
  Loader2,
  Send,
  AlertCircle,
  Mic,
  MicOff,
  WifiOff,
  RotateCcw,
  BookmarkCheck,
} from 'lucide-react';
import type { SamplePromptPreset } from '../types/airQuality';
import { SAMPLE_SCENARIOS } from '../utils/airQualityLogic';
import { SPEECH_LANGUAGES } from '../utils/speechDictation';
import { useSpeechDictation } from '../hooks/useSpeechDictation';
import {
  formatCachedTimestamp,
  type CachedAnalyzedPlan,
} from '../utils/planCache';

interface AiAdvisorPanelProps {
  cityName: string;
  aqi: number;
  scenarioPrompt: string;
  onChangePrompt: (value: string) => void;
  onSelectPreset: (preset: SamplePromptPreset) => void;
  onAnalyze: (e: React.FormEvent) => void;
  onLoadSampleFallback: () => void;
  isAnalyzing: boolean;
  apiError: string | null;
  planHeadline: string;
  advisorNote: string;
  planSource: 'gemini' | 'sample';
  isOffline: boolean;
  cachedPlan: CachedAnalyzedPlan | null;
  isViewingCachedPlan: boolean;
  onRestoreCachedPlan: () => void;
  onClearCachedPlan: () => void;
  onOpenFamilyPlan: () => void;
}

export const AiAdvisorPanel: React.FC<AiAdvisorPanelProps> = ({
  cityName,
  aqi,
  scenarioPrompt,
  onChangePrompt,
  onSelectPreset,
  onAnalyze,
  onLoadSampleFallback,
  isAnalyzing,
  apiError,
  planHeadline,
  advisorNote,
  planSource,
  isOffline,
  cachedPlan,
  isViewingCachedPlan,
  onRestoreCachedPlan,
  onClearCachedPlan,
  onOpenFamilyPlan,
}) => {
  const [speechLang, setSpeechLang] = useState<string>('en-IN');

  const {
    isSupported,
    isListening,
    interimTranscript,
    speechError,
    clearSpeechError,
    stopListening,
    toggleListening,
  } = useSpeechDictation({
    currentText: scenarioPrompt,
    onTextChange: onChangePrompt,
    language: speechLang,
  });

  const activeLanguageLabel =
    SPEECH_LANGUAGES.find((lang) => lang.code === speechLang)?.label ??
    speechLang;

  return (
    <section
      id="advisor"
      aria-label="AI Air Quality Analyzer and Advisor"
      className="rounded-2xl border border-slate-200 bg-white p-6"
    >
      <div className="max-w-2xl">
        <p className="text-xs font-medium text-slate-500">
          Personalized Guidance · {cityName} · AQI{' '}
          <span className="font-mono tabular-nums">{aqi}</span>
        </p>
        <h1
          className="mt-1.5 font-display text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl"
          style={{ textWrap: 'balance' }}
        >
          Protect indoor air and cut neighborhood smog emissions today
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-slate-600">
          Describe your household situation or pick a winter smog scenario below to
          generate routines, indoor air hacks, and low-emission swaps with transparent
          health and community impact estimates.
        </p>
      </div>

      <form
        onSubmit={(e) => {
          if (isListening) stopListening();
          onAnalyze(e);
        }}
        className="mt-5 space-y-4"
      >
        <div>
          <div className="flex flex-wrap items-center justify-between gap-2 mb-1.5">
            <label
              htmlFor="scenario-prompt-input"
              className="block text-xs font-semibold text-slate-700"
            >
              Your household scenario or question
            </label>

            <div className="flex items-center gap-2">
              <label htmlFor="voice-lang-select" className="sr-only">
                Voice dictation language
              </label>
              <select
                id="voice-lang-select"
                value={speechLang}
                onChange={(e) => setSpeechLang(e.target.value)}
                disabled={isListening}
                className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 disabled:opacity-60 focus:border-teal-700 focus:outline-none"
              >
                {SPEECH_LANGUAGES.map((lang) => (
                  <option key={lang.code} value={lang.code}>
                    {lang.label}
                  </option>
                ))}
              </select>

              <button
                type="button"
                data-testid="voice-dictation-button"
                onClick={toggleListening}
                aria-pressed={isListening}
                aria-label={
                  isListening
                    ? 'Stop voice dictation'
                    : 'Speak household context using microphone'
                }
                className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700 ${
                  isListening
                    ? 'border-red-700 bg-red-700 text-white hover:bg-red-800'
                    : 'border-slate-300 bg-white text-slate-800 hover:bg-slate-50'
                }`}
              >
                {isListening ? (
                  <>
                    <MicOff className="h-3.5 w-3.5" aria-hidden="true" />
                    Stop Dictation
                  </>
                ) : (
                  <>
                    <Mic className="h-3.5 w-3.5 text-teal-700" aria-hidden="true" />
                    Speak Context
                  </>
                )}
              </button>
            </div>
          </div>

          <textarea
            id="scenario-prompt-input"
            rows={4}
            value={scenarioPrompt}
            onChange={(e) => onChangePrompt(e.target.value)}
            placeholder="Example: We have two kids, live near a busy road, and AQI is 380 today. How should we manage school commutes and indoor air?"
            className="w-full rounded-xl border border-slate-300 bg-slate-50/50 px-4 py-3 text-sm leading-relaxed text-slate-900 placeholder:text-slate-400 focus:border-teal-700 focus:bg-white focus:outline-none focus:ring-2 focus:ring-teal-700/15"
          />

          {isListening && (
            <p
              role="status"
              aria-live="polite"
              data-testid="voice-listening-status"
              className="mt-1.5 text-xs font-medium text-teal-800"
            >
              Listening ({activeLanguageLabel}) — speak your household context and air quality concerns.
              {interimTranscript ? ` Hearing: "${interimTranscript}"` : ''}
            </p>
          )}

          {speechError && (
            <div
              role="status"
              aria-live="polite"
              data-testid="voice-error-status"
              className="mt-2 flex items-center justify-between gap-3 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-950"
            >
              <span>{speechError}</span>
              <button
                type="button"
                onClick={clearSpeechError}
                className="font-semibold text-amber-900 hover:underline whitespace-nowrap shrink-0 cursor-pointer"
              >
                Dismiss
              </button>
            </div>
          )}

          {!isSupported && !speechError && (
            <p className="mt-1.5 text-xs text-slate-500">
              Voice dictation requires browser SpeechRecognition support; you can type your scenario above.
            </p>
          )}
        </div>

        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-xs font-medium text-slate-500 mr-1">
              Test scenarios:
            </span>
            {SAMPLE_SCENARIOS.map((preset) => (
              <button
                key={preset.id}
                type="button"
                onClick={() => {
                  if (isListening) stopListening();
                  onSelectPreset(preset);
                }}
                className="rounded-md border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-medium text-slate-700 hover:border-slate-300 hover:bg-slate-100 transition-colors whitespace-nowrap cursor-pointer"
              >
                {preset.label}
              </button>
            ))}
          </div>

          <button
            type="submit"
            disabled={isAnalyzing}
            className="inline-flex items-center justify-center gap-2 rounded-lg bg-teal-700 px-5 py-2.5 text-sm font-semibold text-white hover:bg-teal-800 disabled:opacity-60 transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700"
          >
            {isAnalyzing ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                Analyzing...
              </>
            ) : (
              <>
                <Send className="h-4 w-4" aria-hidden="true" />
                Analyze Scenario
              </>
            )}
          </button>
        </div>
      </form>

      {isOffline && (
        <div
          role="status"
          data-testid="offline-cache-banner"
          className="mt-4 flex flex-col gap-3 rounded-xl border border-slate-300 bg-slate-100 px-4 py-3 text-slate-900 sm:flex-row sm:items-center sm:justify-between"
        >
          <div className="flex items-start gap-2.5">
            <WifiOff
              className="mt-0.5 h-4 w-4 shrink-0 text-slate-700"
              aria-hidden="true"
            />
            <p className="text-xs leading-relaxed">
              {cachedPlan
                ? isViewingCachedPlan
                  ? `Offline mode: viewing your saved ${cachedPlan.cityName} Family Clean Air Plan (${formatCachedTimestamp(cachedPlan.cachedAt)}).`
                  : `Offline mode: live AI analysis is paused, but your saved ${cachedPlan.cityName} plan (${formatCachedTimestamp(cachedPlan.cachedAt)}) is available.`
                : 'Offline mode: live AI analysis requires a connection. Baseline routines remain available.'}
            </p>
          </div>
          {cachedPlan && (
            <div className="flex items-center gap-2 shrink-0">
              {isViewingCachedPlan ? (
                <button
                  type="button"
                  onClick={onOpenFamilyPlan}
                  className="rounded-lg bg-teal-700 px-3 py-1.5 text-xs font-semibold text-white hover:bg-teal-800 transition-colors whitespace-nowrap cursor-pointer"
                >
                  Open Family Clean Air Plan
                </button>
              ) : (
                <button
                  type="button"
                  onClick={onRestoreCachedPlan}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-teal-700 px-3 py-1.5 text-xs font-semibold text-white hover:bg-teal-800 transition-colors whitespace-nowrap cursor-pointer"
                >
                  <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                  Restore Saved Plan
                </button>
              )}
            </div>
          )}
        </div>
      )}

      {apiError && (
        <div
          role="status"
          data-testid="api-error-banner"
          className="mt-4 flex flex-col gap-3 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-amber-950 sm:flex-row sm:items-center sm:justify-between"
        >
          <div className="flex items-start gap-2.5">
            <AlertCircle
              className="mt-0.5 h-4 w-4 shrink-0 text-amber-700"
              aria-hidden="true"
            />
            <p className="text-xs leading-relaxed">{apiError}</p>
          </div>
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            {cachedPlan && !isViewingCachedPlan && (
              <button
                type="button"
                onClick={onRestoreCachedPlan}
                className="inline-flex items-center gap-1.5 rounded-lg bg-amber-900 px-3 py-1.5 text-xs font-semibold text-white hover:bg-amber-950 transition-colors whitespace-nowrap cursor-pointer"
              >
                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                Restore Saved Plan
              </button>
            )}
            <button
              type="button"
              onClick={onLoadSampleFallback}
              className="rounded-lg border border-amber-300 bg-white px-3 py-1.5 text-xs font-semibold text-amber-950 hover:bg-amber-100 transition-colors whitespace-nowrap cursor-pointer"
            >
              Refresh Sample Plan
            </button>
          </div>
        </div>
      )}

      <div className="mt-5 border-t border-slate-200 pt-4">
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
          <div className="flex flex-wrap items-center gap-2">
            <span>
              {planSource === 'gemini'
                ? isOffline && isViewingCachedPlan
                  ? 'Saved AI guidance (Offline cache)'
                  : 'Live AI guidance (Gemini)'
                : 'Sample baseline guidance'}
            </span>
            <span aria-hidden="true">·</span>
            <span>{cityName}</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono tabular-nums">AQI {aqi}</span>
          </div>

          {cachedPlan && (
            <div
              data-testid="cached-plan-status"
              className="flex flex-wrap items-center gap-2 text-xs"
            >
              {isViewingCachedPlan ? (
                <>
                  <span className="inline-flex items-center gap-1 text-teal-800 font-medium">
                    <BookmarkCheck className="h-3.5 w-3.5" aria-hidden="true" />
                    Saved offline · {formatCachedTimestamp(cachedPlan.cachedAt)}
                  </span>
                  <button
                    type="button"
                    onClick={onClearCachedPlan}
                    className="font-medium text-slate-500 hover:text-slate-900 hover:underline cursor-pointer"
                  >
                    Clear saved
                  </button>
                </>
              ) : (
                <button
                  type="button"
                  onClick={onRestoreCachedPlan}
                  className="inline-flex items-center gap-1 font-medium text-teal-800 hover:underline cursor-pointer"
                >
                  <RotateCcw className="h-3 w-3" aria-hidden="true" />
                  Restore last saved plan ({cachedPlan.cityName})
                </button>
              )}
            </div>
          )}
        </div>
        <h2 className="mt-1 font-display text-base font-semibold text-slate-900">
          {planHeadline}
        </h2>
        <p className="mt-1 text-sm leading-relaxed text-slate-600">{advisorNote}</p>
      </div>
    </section>
  );
};
