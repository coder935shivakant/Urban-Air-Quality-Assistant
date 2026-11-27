import React, { useEffect, useMemo, useState } from 'react';
import { TopNav } from './components/TopNav';
import { ContextBar } from './components/ContextBar';
import { AiAdvisorPanel } from './components/AiAdvisorPanel';
import { RecommendationCard } from './components/RecommendationCard';
import { ImpactSimulatorSidebar } from './components/ImpactSimulatorSidebar';
import { HouseholdProfileModal } from './components/HouseholdProfileModal';
import {
  ActionPlanModal,
  type ActionPlanModalTab,
} from './components/ActionPlanModal';
import { SharedPlanBanner } from './components/SharedPlanBanner';
import type {
  AdvisorPlanResponse,
  HouseholdProfile,
  RecommendationCategory,
  SamplePromptPreset,
} from './types/airQuality';
import {
  CITY_PRESETS,
  DEFAULT_HOUSEHOLD_PROFILE,
  SAMPLE_SCENARIOS,
  buildFallbackRecommendations,
  calculateAlertState,
  calculateImpactScore,
  clampAqi,
  formatFamilyActionPlanText,
  getSeverityFromAqi,
} from './utils/airQualityLogic';
import {
  decodeSharedPlanPayload,
  type SharedPlanPayload,
} from './utils/sharePlan';
import {
  clearCachedPlan,
  loadCachedPlan,
  saveCachedPlan,
  updateCachedPlanSelections,
  type CachedAnalyzedPlan,
} from './utils/planCache';
import { evaluateSeasonalHealthAlert } from './utils/seasonalWeatherAlert';

type CategoryFilter = 'all' | RecommendationCategory;

const CATEGORY_TABS: { id: CategoryFilter; label: string }[] = [
  { id: 'all', label: 'All' },
  { id: 'routines', label: 'Daily Routines' },
  { id: 'iaq_hacks', label: 'Indoor Hacks' },
  { id: 'sustainable', label: 'Sustainable' },
];

export default function App() {
  const initialSharedPlan = useMemo<SharedPlanPayload | null>(() => {
    if (typeof window === 'undefined') return null;
    const token = new URLSearchParams(window.location.search).get('plan');
    return token ? decodeSharedPlanPayload(token) : null;
  }, []);

  const [sharedPlan, setSharedPlan] = useState<SharedPlanPayload | null>(
    initialSharedPlan,
  );

  const initialCachedPlan = useMemo<CachedAnalyzedPlan | null>(
    () => loadCachedPlan(),
    [],
  );

  const [cachedPlan, setCachedPlan] = useState<CachedAnalyzedPlan | null>(
    initialCachedPlan,
  );

  const initialPresetMatch = useMemo(() => {
    if (!initialSharedPlan) return null;
    return (
      CITY_PRESETS.find(
        (c) => c.name.toLowerCase() === initialSharedPlan.city.toLowerCase(),
      ) ?? null
    );
  }, [initialSharedPlan]);

  const [selectedCityId, setSelectedCityId] = useState<string>(() => {
    if (initialSharedPlan) {
      return initialPresetMatch ? initialPresetMatch.id : 'custom';
    }
    return initialCachedPlan ? initialCachedPlan.selectedCityId : 'delhi-ncr';
  });
  const [customCityName, setCustomCityName] = useState<string>(() => {
    if (initialSharedPlan) {
      return !initialPresetMatch ? initialSharedPlan.city : 'Kanpur';
    }
    return initialCachedPlan ? initialCachedPlan.customCityName : 'Kanpur';
  });
  const [aqi, setAqi] = useState<number>(() => {
    if (initialSharedPlan) return initialSharedPlan.aqi;
    return initialCachedPlan ? initialCachedPlan.aqi : 380;
  });
  const [profile, setProfile] = useState<HouseholdProfile>(() => {
    if (initialSharedPlan) {
      return { ...DEFAULT_HOUSEHOLD_PROFILE, familySize: initialSharedPlan.familySize };
    }
    return initialCachedPlan
      ? initialCachedPlan.profile
      : DEFAULT_HOUSEHOLD_PROFILE;
  });
  const [scenarioPrompt, setScenarioPrompt] = useState<string>(() => {
    if (!initialSharedPlan && initialCachedPlan) {
      return initialCachedPlan.scenarioPrompt;
    }
    return SAMPLE_SCENARIOS[0].prompt;
  });

  const activeCityName = useMemo(() => {
    if (selectedCityId === 'custom') {
      return customCityName.trim() || 'Custom City';
    }
    return (
      CITY_PRESETS.find((city) => city.id === selectedCityId)?.name ??
      'Delhi NCR'
    );
  }, [selectedCityId, customCityName]);

  const initialSample = useMemo(
    () =>
      buildFallbackRecommendations(
        initialSharedPlan ? initialSharedPlan.city : 'Delhi NCR',
        initialSharedPlan ? initialSharedPlan.aqi : 380,
        initialSharedPlan
          ? {
              ...DEFAULT_HOUSEHOLD_PROFILE,
              familySize: initialSharedPlan.familySize,
            }
          : DEFAULT_HOUSEHOLD_PROFILE,
        SAMPLE_SCENARIOS[0].prompt,
      ),
    [initialSharedPlan],
  );

  const [plan, setPlan] = useState<AdvisorPlanResponse>(() => {
    if (!initialSharedPlan && initialCachedPlan) {
      return initialCachedPlan.plan;
    }
    return {
      ...initialSample,
      source: 'sample',
    };
  });
  const [selectedActionIds, setSelectedActionIds] = useState<string[]>(() => {
    if (!initialSharedPlan && initialCachedPlan) {
      return initialCachedPlan.selectedActionIds;
    }
    return initialSample.recommendations.slice(0, 4).map((item) => item.id);
  });
  const [isViewingCachedPlan, setIsViewingCachedPlan] = useState<boolean>(
    () => !initialSharedPlan && Boolean(initialCachedPlan),
  );
  const [isOffline, setIsOffline] = useState<boolean>(() =>
    typeof navigator !== 'undefined' ? !navigator.onLine : false,
  );
  const [activeCategory, setActiveCategory] = useState<CategoryFilter>('all');
  const [dismissedAlertIds, setDismissedAlertIds] = useState<string[]>([]);
  const [isProfileOpen, setIsProfileOpen] = useState<boolean>(false);
  const [isActionPlanOpen, setIsActionPlanOpen] = useState<boolean>(false);
  const [actionPlanTab, setActionPlanTab] = useState<ActionPlanModalTab>('share');
  const [isAnalyzing, setIsAnalyzing] = useState<boolean>(false);
  const [apiError, setApiError] = useState<string | null>(null);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const handleOnline = () => setIsOffline(false);
    const handleOffline = () => setIsOffline(true);
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  const alertState = useMemo(
    () => calculateAlertState(activeCityName, aqi, profile),
    [activeCityName, aqi, profile],
  );

  const seasonalAlert = useMemo(
    () => evaluateSeasonalHealthAlert(activeCityName, aqi, profile),
    [activeCityName, aqi, profile],
  );

  const impact = useMemo(
    () =>
      calculateImpactScore(
        plan.recommendations,
        selectedActionIds,
        aqi,
        profile,
      ),
    [plan.recommendations, selectedActionIds, aqi, profile],
  );

  const filteredRecommendations = useMemo(() => {
    if (activeCategory === 'all') return plan.recommendations;
    return plan.recommendations.filter(
      (item) => item.category === activeCategory,
    );
  }, [plan.recommendations, activeCategory]);

  const actionPlanText = useMemo(
    () =>
      formatFamilyActionPlanText(
        activeCityName,
        aqi,
        profile,
        plan.recommendations,
        selectedActionIds,
        impact,
      ),
    [
      activeCityName,
      aqi,
      profile,
      plan.recommendations,
      selectedActionIds,
      impact,
    ],
  );

  const applySamplePlan = (
    targetCity: string,
    targetAqi: number,
    targetProfile: HouseholdProfile,
    targetPrompt: string,
  ) => {
    const sample = buildFallbackRecommendations(
      targetCity,
      targetAqi,
      targetProfile,
      targetPrompt,
    );
    setPlan({ ...sample, source: 'sample' });
    setSelectedActionIds(
      sample.recommendations
        .filter((item) => item.priorityForVulnerable)
        .slice(0, 4)
        .map((item) => item.id),
    );
    setIsViewingCachedPlan(false);
  };

  const handleSelectCityPreset = (cityId: string) => {
    setSelectedCityId(cityId);
    setDismissedAlertIds([]);
    if (cityId !== 'custom') {
      const preset = CITY_PRESETS.find((c) => c.id === cityId);
      if (preset) {
        setAqi(preset.defaultAqi);
        applySamplePlan(preset.name, preset.defaultAqi, profile, scenarioPrompt);
      }
    } else {
      const name = customCityName.trim() || 'Custom City';
      applySamplePlan(name, aqi, profile, scenarioPrompt);
    }
  };

  const handleChangeCustomCity = (name: string) => {
    setCustomCityName(name);
    setDismissedAlertIds([]);
  };

  const handleChangeAqi = (nextRawAqi: number) => {
    const nextAqi = clampAqi(nextRawAqi);
    const prevSeverity = getSeverityFromAqi(aqi);
    const nextSeverity = getSeverityFromAqi(nextAqi);
    setAqi(nextAqi);
    if (nextSeverity !== prevSeverity) {
      setDismissedAlertIds([]);
    }
  };

  const handleSaveProfile = (updated: HouseholdProfile) => {
    setProfile(updated);
    setDismissedAlertIds([]);
    applySamplePlan(activeCityName, aqi, updated, scenarioPrompt);
  };

  const handleSelectPreset = (preset: SamplePromptPreset) => {
    setSelectedCityId(preset.cityId);
    setAqi(preset.aqi);
    setScenarioPrompt(preset.prompt);
    setDismissedAlertIds([]);
    setApiError(null);
    const presetCity =
      CITY_PRESETS.find((c) => c.id === preset.cityId)?.name ?? activeCityName;
    applySamplePlan(presetCity, preset.aqi, profile, preset.prompt);
  };

  const handleRestoreCachedPlan = () => {
    const saved = cachedPlan ?? loadCachedPlan();
    if (!saved) return;
    setSelectedCityId(saved.selectedCityId);
    setCustomCityName(saved.customCityName);
    setAqi(saved.aqi);
    setProfile(saved.profile);
    setScenarioPrompt(saved.scenarioPrompt);
    setPlan(saved.plan);
    setSelectedActionIds(saved.selectedActionIds);
    setCachedPlan(saved);
    setIsViewingCachedPlan(true);
    setApiError(null);
    setDismissedAlertIds([]);
  };

  const handleClearCachedPlan = () => {
    clearCachedPlan();
    setCachedPlan(null);
    setIsViewingCachedPlan(false);
  };

  const handleAnalyze = async (e: React.FormEvent) => {
    e.preventDefault();
    if (typeof navigator !== 'undefined' && !navigator.onLine) {
      setIsOffline(true);
      setApiError(
        cachedPlan
          ? 'You are currently offline. Restore your last saved Family Clean Air Plan or review baseline routines below.'
          : 'You are currently offline. Live AI analysis needs a network connection; baseline routines remain available below.',
      );
      return;
    }

    setIsAnalyzing(true);
    setApiError(null);

    try {
      const response = await fetch('/api/analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          cityName: activeCityName,
          aqi,
          profile,
          scenarioPrompt,
        }),
      });

      const data = await response.json();
      if (!response.ok) {
        setApiError(
          data?.error ||
            'Unable to reach AI advisor endpoint. You can restore your saved plan or load the sample plan below.',
        );
        return;
      }

      const nextRecs = Array.isArray(data.recommendations)
        ? data.recommendations
        : [];
      const nextPlan: AdvisorPlanResponse = {
        summaryHeadline: data.summaryHeadline,
        advisorNote: data.advisorNote,
        source: 'gemini',
        recommendations: nextRecs,
      };
      const nextSelectedIds = nextRecs
        .slice(0, 4)
        .map((item: { id: string }) => item.id);

      setPlan(nextPlan);
      setSelectedActionIds(nextSelectedIds);

      const saved = saveCachedPlan({
        cachedAt: new Date().toISOString(),
        selectedCityId,
        customCityName,
        cityName: activeCityName,
        aqi,
        profile,
        scenarioPrompt,
        plan: nextPlan,
        selectedActionIds: nextSelectedIds,
      });
      if (saved) {
        setCachedPlan(saved);
        setIsViewingCachedPlan(true);
      }
    } catch {
      setApiError(
        cachedPlan
          ? 'Network error while connecting to the AI advisor service. You can restore your saved offline plan or refresh the sample plan below.'
          : 'Network error while connecting to the AI advisor service. You can refresh the deterministic sample plan below.',
      );
    } finally {
      setIsAnalyzing(false);
    }
  };

  const syncSelectedIdsWithCache = (nextSelectedIds: string[]) => {
    if (!isViewingCachedPlan) return;
    const updated = updateCachedPlanSelections(nextSelectedIds);
    if (updated) {
      setCachedPlan(updated);
    }
  };

  const handleToggleAction = (id: string) => {
    setSelectedActionIds((prev) => {
      const next = prev.includes(id)
        ? prev.filter((item) => item !== id)
        : [...prev, id];
      syncSelectedIdsWithCache(next);
      return next;
    });
  };

  const handleJumpToProtection = () => {
    setActiveCategory('iaq_hacks');
    const target = document.getElementById('recommendations');
    if (target) {
      target.scrollIntoView({ behavior: 'smooth' });
    }
  };

  const handleDismissSharedPlan = () => {
    setSharedPlan(null);
    if (typeof window !== 'undefined') {
      const url = new URL(window.location.href);
      url.searchParams.delete('plan');
      window.history.replaceState({}, '', url.pathname + url.search);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex flex-col">
      <TopNav
        seasonalAlert={seasonalAlert}
        onOpenProfile={() => setIsProfileOpen(true)}
        onJumpToProtection={handleJumpToProtection}
      />

      <ContextBar
        selectedCityId={selectedCityId}
        customCityName={customCityName}
        activeCityName={activeCityName}
        aqi={aqi}
        profile={profile}
        alertState={alertState}
        dismissedAlertIds={dismissedAlertIds}
        onSelectCityPreset={handleSelectCityPreset}
        onChangeCustomCity={handleChangeCustomCity}
        onChangeAqi={handleChangeAqi}
        onOpenProfile={() => setIsProfileOpen(true)}
        onDismissAlert={(id) =>
          setDismissedAlertIds((prev) =>
            prev.includes(id) ? prev : [...prev, id],
          )
        }
        onRestoreAlerts={() => setDismissedAlertIds([])}
        onJumpToProtection={handleJumpToProtection}
      />

      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-8 sm:px-6 lg:px-8">
        {sharedPlan && (
          <SharedPlanBanner
            sharedPlan={sharedPlan}
            onCustomizePlan={handleDismissSharedPlan}
          />
        )}
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 items-start">
          {/* Primary Column: AI Analyzer + Structured Recommendations */}
          <div className="space-y-6 lg:col-span-8">
            <AiAdvisorPanel
              cityName={activeCityName}
              aqi={aqi}
              scenarioPrompt={scenarioPrompt}
              onChangePrompt={setScenarioPrompt}
              onSelectPreset={handleSelectPreset}
              onAnalyze={handleAnalyze}
              onLoadSampleFallback={() => {
                setApiError(null);
                applySamplePlan(activeCityName, aqi, profile, scenarioPrompt);
              }}
              isAnalyzing={isAnalyzing}
              apiError={apiError}
              planHeadline={plan.summaryHeadline}
              advisorNote={plan.advisorNote}
              planSource={plan.source}
              isOffline={isOffline}
              cachedPlan={cachedPlan}
              isViewingCachedPlan={isViewingCachedPlan}
              onRestoreCachedPlan={handleRestoreCachedPlan}
              onClearCachedPlan={handleClearCachedPlan}
              onOpenFamilyPlan={() => {
                setActionPlanTab('share');
                setIsActionPlanOpen(true);
              }}
            />

            <section
              id="recommendations"
              aria-label="Actionable clean-air recommendations"
              className="space-y-4"
            >
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <h2 className="font-display text-lg font-semibold text-slate-900">
                  Personalized Action Guide
                </h2>

                <div
                  role="tablist"
                  aria-label="Recommendation categories"
                  className="flex flex-wrap items-center gap-1 rounded-lg bg-slate-200/70 p-1"
                >
                  {CATEGORY_TABS.map((tab) => {
                    const active = activeCategory === tab.id;
                    const count =
                      tab.id === 'all'
                        ? plan.recommendations.length
                        : plan.recommendations.filter(
                            (r) => r.category === tab.id,
                          ).length;
                    return (
                      <button
                        key={tab.id}
                        type="button"
                        role="tab"
                        aria-selected={active}
                        onClick={() => setActiveCategory(tab.id)}
                        className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                          active
                            ? 'bg-white text-slate-900 shadow-xs'
                            : 'text-slate-600 hover:text-slate-900'
                        }`}
                      >
                        {tab.label} ({count})
                      </button>
                    );
                  })}
                </div>
              </div>

              {isAnalyzing ? (
                <div
                  aria-busy="true"
                  aria-label="Generating recommendations"
                  className="space-y-4"
                >
                  {[1, 2, 3].map((skeleton) => (
                    <div
                      key={skeleton}
                      className="rounded-xl border border-slate-200 bg-white p-5 space-y-3 animate-pulse"
                    >
                      <div className="h-3 w-48 rounded bg-slate-200" />
                      <div className="h-5 w-3/4 rounded bg-slate-200" />
                      <div className="h-4 w-full rounded bg-slate-100" />
                      <div className="h-4 w-5/6 rounded bg-slate-100" />
                    </div>
                  ))}
                </div>
              ) : (
                <div className="space-y-4">
                  {filteredRecommendations.map((item) => (
                    <RecommendationCard
                      key={item.id}
                      item={item}
                      isSelected={selectedActionIds.includes(item.id)}
                      onToggle={handleToggleAction}
                    />
                  ))}
                </div>
              )}
            </section>
          </div>

          {/* Secondary Column: Interactive Impact Simulator */}
          <div className="lg:col-span-4">
            <ImpactSimulatorSidebar
              cityName={activeCityName}
              outdoorAqi={aqi}
              items={plan.recommendations}
              selectedIds={selectedActionIds}
              impact={impact}
              onToggleItem={handleToggleAction}
              onSelectAll={() => {
                const nextIds = plan.recommendations.map((item) => item.id);
                setSelectedActionIds(nextIds);
                syncSelectedIdsWithCache(nextIds);
              }}
              onClearAll={() => {
                setSelectedActionIds([]);
                syncSelectedIdsWithCache([]);
              }}
              onOpenActionPlan={() => {
                setActionPlanTab('text');
                setIsActionPlanOpen(true);
              }}
              onSharePlan={() => {
                setActionPlanTab('share');
                setIsActionPlanOpen(true);
              }}
            />
          </div>
        </div>
      </main>

      <footer className="border-t border-slate-200 bg-white">
        <div className="mx-auto flex max-w-7xl flex-col gap-2 px-4 py-6 text-xs text-slate-500 sm:flex-row sm:items-center sm:justify-between sm:px-6 lg:px-8">
          <p className="max-w-3xl leading-relaxed">
            Health & Medical Disclaimer: ClearBreath provides everyday
            air-quality and emission-reduction guidance for educational and
            planning purposes. It does not replace medical advice—consult a
            clinician if anyone experiences wheezing, shortness of breath, or
            chest discomfort.
          </p>
          <p className="font-medium text-slate-600 whitespace-nowrap shrink-0">
            ClearBreath · Urban Air Quality Assistant
          </p>
        </div>
      </footer>

      <HouseholdProfileModal
        isOpen={isProfileOpen}
        profile={profile}
        onClose={() => setIsProfileOpen(false)}
        onSave={handleSaveProfile}
      />

      <ActionPlanModal
        isOpen={isActionPlanOpen}
        initialTab={actionPlanTab}
        planText={actionPlanText}
        cityName={activeCityName}
        aqi={aqi}
        profile={profile}
        items={plan.recommendations}
        selectedIds={selectedActionIds}
        impact={impact}
        isOffline={isOffline}
        cachedAt={isViewingCachedPlan && cachedPlan ? cachedPlan.cachedAt : null}
        onClose={() => setIsActionPlanOpen(false)}
      />
    </div>
  );
}
