import type {
  AqiAlertItem,
  AlertBadgeState,
  CityPreset,
  HouseholdProfile,
  ImpactSummary,
  RecommendationItem,
  SamplePromptPreset,
  SmogSeverity,
} from '../types/airQuality';

export const CITY_PRESETS: CityPreset[] = [
  {
    id: 'delhi-ncr',
    name: 'Delhi NCR',
    region: 'Indo-Gangetic Plain',
    defaultAqi: 380,
    winterPattern: 'Dense morning thermal inversion trapping PM2.5 near street level until 13:00',
  },
  {
    id: 'lucknow',
    name: 'Lucknow',
    region: 'Uttar Pradesh',
    defaultAqi: 295,
    winterPattern: 'Evening haze buildup from stagnant winds, road dust, and local biomass smoke',
  },
  {
    id: 'bengaluru',
    name: 'Bengaluru',
    region: 'Karnataka',
    defaultAqi: 84,
    winterPattern: 'Elevated arterial traffic corridors during peak hours with cleaner afternoon dispersion',
  },
];

export const DEFAULT_HOUSEHOLD_PROFILE: HouseholdProfile = {
  familySize: 4,
  hasKids: true,
  hasElderly: false,
  hasPets: false,
  hasRespiratorySensitivity: true,
  commuteMode: 'car',
  workMode: 'hybrid',
  homeVentilation: 'road_facing_open',
  cookingHeating: 'lpg_gas',
  budgetPreference: 'diy_low_cost',
};

export const SAMPLE_SCENARIOS: SamplePromptPreset[] = [
  {
    id: 'kids-busy-road',
    label: 'Two kids near busy road (AQI 380)',
    cityId: 'delhi-ncr',
    aqi: 380,
    prompt:
      'We have two school-going kids, live near a busy main road, and AQI is 380 today. How do we keep indoor air safe on a modest budget without adding traffic emissions?',
  },
  {
    id: 'elderly-asthma-smog',
    label: 'Elderly parent with asthma (AQI 430)',
    cityId: 'delhi-ncr',
    aqi: 430,
    prompt:
      'My 72-year-old mother has mild asthma and our apartment gets smoky every evening. What immediate routine and indoor fixes matter most when AQI crosses 400?',
  },
  {
    id: 'commuter-lucknow',
    label: 'Daily commute & evening cooking (AQI 295)',
    cityId: 'lucknow',
    aqi: 295,
    prompt:
      'We commute 14 km daily by car and cook with an open gas stove in a small flat. Which swaps cut both our indoor PM2.5 exposure and neighborhood emissions?',
  },
  {
    id: 'moderate-prevention',
    label: 'Moderate corridor prevention (AQI 84)',
    cityId: 'bengaluru',
    aqi: 84,
    prompt:
      'Air quality is moderate today at 84, but mornings feel dusty near our school route. What low-effort habits keep our exposure low and prevent winter spikes?',
  },
];

export function clampAqi(value: number): number {
  if (!Number.isFinite(value)) return 150;
  return Math.max(15, Math.min(500, Math.round(value)));
}

export function getSeverityFromAqi(aqi: number): SmogSeverity {
  const safeAqi = clampAqi(aqi);
  if (safeAqi <= 100) return 'Moderate';
  if (safeAqi <= 250) return 'Poor';
  if (safeAqi <= 400) return 'Severe';
  return 'Hazardous';
}

export function getDefaultAqiForSeverity(severity: SmogSeverity): number {
  switch (severity) {
    case 'Moderate':
      return 84;
    case 'Poor':
      return 195;
    case 'Severe':
      return 355;
    case 'Hazardous':
      return 435;
  }
}

export function estimatePm25FromAqi(aqi: number): number {
  const safeAqi = clampAqi(aqi);
  if (safeAqi <= 100) return Math.round(safeAqi * 0.45);
  if (safeAqi <= 250) return Math.round(45 + (safeAqi - 100) * 0.65);
  if (safeAqi <= 400) return Math.round(142 + (safeAqi - 250) * 0.95);
  return Math.round(285 + (safeAqi - 400) * 1.45);
}

export function calculateAlertState(
  cityName: string,
  rawAqi: number,
  profile: HouseholdProfile,
): AlertBadgeState {
  const aqi = clampAqi(rawAqi);
  const severity = getSeverityFromAqi(aqi);
  const estimatedPm25 = estimatePm25FromAqi(aqi);
  const hasVulnerableMembers =
    profile.hasKids || profile.hasElderly || profile.hasRespiratorySensitivity;

  const alerts: AqiAlertItem[] = [];

  if (severity === 'Hazardous') {
    alerts.push({
      id: 'aqi-hazardous-emergency',
      severity: 'emergency',
      title: `Hazardous winter smog in ${cityName}`,
      message: `AQI ${aqi} (~${estimatedPm25} µg/m³ PM2.5) poses acute respiratory and cardiovascular stress for all residents, even healthy adults.`,
      thresholdLabel: 'AQI 401–500 · Hazardous',
      immediateAction:
        'Cancel outdoor exercise, seal window gaps with damp cloths or weatherstripping, and run HEPA or DIY box-fan filtration continuously.',
    });
  } else if (severity === 'Severe') {
    alerts.push({
      id: 'aqi-severe-critical',
      severity: 'critical',
      title: `Severe smog alert in ${cityName}`,
      message: `AQI ${aqi} (~${estimatedPm25} µg/m³ PM2.5) exceeds safe outdoor thresholds by over 8x during morning and evening inversions.`,
      thresholdLabel: 'AQI 251–400 · Severe',
      immediateAction:
        'Move walks and errands to 13:00–15:30 only if essential; use well-fitted N95/FFP2 masks outdoors.',
    });
  } else if (severity === 'Poor') {
    alerts.push({
      id: 'aqi-poor-warning',
      severity: 'warning',
      title: `Poor air quality advisory for ${cityName}`,
      message: `AQI ${aqi} (~${estimatedPm25} µg/m³ PM2.5) can irritate airways during prolonged outdoor exertion or rush-hour commuting.`,
      thresholdLabel: 'AQI 101–250 · Poor',
      immediateAction:
        'Avoid main-road jogging, keep exhaust fans running while cooking, and prioritize public transit over solo driving.',
    });
  } else {
    alerts.push({
      id: 'aqi-moderate-advisory',
      severity: 'advisory',
      title: `Moderate conditions in ${cityName}`,
      message: `AQI ${aqi} (~${estimatedPm25} µg/m³ PM2.5) allows normal outdoor routines, though roadside corridors remain elevated at peak hours.`,
      thresholdLabel: 'AQI ≤ 100 · Moderate',
      immediateAction:
        'Cross-ventilate bedrooms mid-afternoon and keep low-emission transit habits active to prevent evening accumulation.',
    });
  }

  if (hasVulnerableMembers && aqi >= 150) {
    const groups: string[] = [];
    if (profile.hasKids) groups.push('children');
    if (profile.hasElderly) groups.push('elderly adults');
    if (profile.hasRespiratorySensitivity) groups.push('asthma/respiratory-sensitive members');

    alerts.push({
      id: 'vulnerable-household-alert',
      severity: aqi >= 300 ? 'emergency' : 'critical',
      title: 'Vulnerable household protection triggered',
      message: `Because your profile includes ${groups.join(', ')}, indoor PM2.5 spikes carry higher risk at AQI ${aqi}.`,
      thresholdLabel: 'Household Risk · High Priority',
      immediateAction:
        'Create one clean-air bedroom zone with sealed windows, damp-mopped floors, and dedicated air filtration.',
    });
  }

  if (profile.homeVentilation === 'road_facing_open' && aqi >= 200) {
    alerts.push({
      id: 'roadside-infiltration-alert',
      severity: aqi >= 350 ? 'critical' : 'warning',
      title: 'Roadside particle infiltration risk',
      message:
        'Road-facing windows allow ultrafine brake, tire, and diesel exhaust particles to double indoor PM2.5 during morning rush hour.',
      thresholdLabel: 'Ventilation Exposure · Road-Facing',
      immediateAction:
        'Keep street-side windows latched between 06:30–11:00 and 17:30–22:30; ventilate briefly from the quietest side at midday.',
    });
  }

  if (
    (profile.cookingHeating === 'lpg_gas' || profile.cookingHeating === 'biomass_wood') &&
    aqi >= 200
  ) {
    alerts.push({
      id: 'indoor-combustion-alert',
      severity: profile.cookingHeating === 'biomass_wood' ? 'emergency' : 'warning',
      title: 'Indoor combustion trap warning',
      message:
        profile.cookingHeating === 'biomass_wood'
          ? 'Solid-fuel or wood heating indoors releases extreme PM2.5 and CO when winter windows stay shut.'
          : 'Unvented gas cooking elevates indoor NO2 and ultrafine particles when homes are sealed against outdoor smog.',
      thresholdLabel: 'Indoor Source · Combustion',
      immediateAction:
        'Run kitchen chimney/exhaust continuously during cooking, use lids on pots, or shift simmering dishes to electric/induction.',
    });
  }

  if (profile.workMode === 'outdoor_field' && aqi >= 200) {
    alerts.push({
      id: 'outdoor-work-exposure',
      severity: aqi >= 350 ? 'critical' : 'warning',
      title: 'Outdoor workday exposure alert',
      message: `Extended outdoor shifts at AQI ${aqi} require active respiratory barrier protection and post-shift saline/shower hygiene.`,
      thresholdLabel: 'Lifestyle Exposure · Outdoor Work',
      immediateAction:
        'Wear a snug N95 mask without an exhalation valve failure and take hydration breaks indoors whenever possible.',
    });
  }

  const isHazardous = aqi >= 301 || (hasVulnerableMembers && aqi >= 251);
  const isElevated = aqi > 100;

  let badgeLabel = 'Moderate';
  if (severity === 'Hazardous') {
    badgeLabel = `Hazardous · ${alerts.length} Alerts`;
  } else if (severity === 'Severe') {
    badgeLabel = `Severe Warning · ${alerts.length} Alerts`;
  } else if (severity === 'Poor') {
    badgeLabel = `Poor Air · ${alerts.length} ${alerts.length === 1 ? 'Alert' : 'Alerts'}`;
  } else {
    badgeLabel = `Moderate · ${alerts.length} Advisory`;
  }

  return {
    aqi,
    severity,
    badgeLabel,
    alertCount: alerts.length,
    isHazardous,
    isElevated,
    estimatedPm25,
    alerts,
  };
}

export function calculateImpactScore(
  items: RecommendationItem[],
  selectedIds: string[],
  rawOutdoorAqi: number,
  profile: HouseholdProfile,
): ImpactSummary {
  const outdoorAqi = clampAqi(rawOutdoorAqi);
  const selectedSet = new Set(selectedIds);
  const selectedItems = items.filter((item) => selectedSet.has(item.id));

  // Multiplicative diminishing returns model for PM2.5 exposure reduction (caps realistically around 74%)
  let remainingExposureFraction = 1;
  let totalCo2Saved = 0;

  for (const item of selectedItems) {
    const stepReduction = Math.min(0.45, Math.max(0, item.pm25ReductionPct / 100));
    remainingExposureFraction *= 1 - stepReduction * 0.85;
    totalCo2Saved += Math.max(0, item.co2SavedKgPerDay);
  }

  // Slight multiplier for larger households on shared emission swaps
  const householdScale = Math.max(1, Math.min(2, 0.85 + profile.familySize * 0.08));
  const scaledCo2 = Number((totalCo2Saved * householdScale).toFixed(1));
  const pm25ExposureReductionPct = Math.min(
    74,
    Math.round((1 - remainingExposureFraction) * 100),
  );

  const effectiveIndoorAqi = Math.max(
    18,
    Math.round(outdoorAqi * (1 - pm25ExposureReductionPct / 100) * 0.88),
  );

  let respiratoryProtectionLabel = 'Baseline indoor exposure';
  if (pm25ExposureReductionPct >= 50) {
    respiratoryProtectionLabel = 'Strong clean-air buffer';
  } else if (pm25ExposureReductionPct >= 30) {
    respiratoryProtectionLabel = 'Meaningful PM2.5 relief';
  } else if (pm25ExposureReductionPct >= 10) {
    respiratoryProtectionLabel = 'Modest exposure trim';
  }

  let communityImpactLabel = 'No emission swaps active';
  if (scaledCo2 >= 4.5) {
    communityImpactLabel = 'High neighborhood smog reduction';
  } else if (scaledCo2 >= 2.0) {
    communityImpactLabel = 'Steady daily emission savings';
  } else if (scaledCo2 > 0) {
    communityImpactLabel = 'Light local emission trim';
  }

  return {
    activeCount: selectedItems.length,
    totalCount: items.length,
    pm25ExposureReductionPct,
    effectiveIndoorAqi,
    co2SavedKgDaily: scaledCo2,
    weeklyCo2SavedKg: Number((scaledCo2 * 7).toFixed(1)),
    respiratoryProtectionLabel,
    communityImpactLabel,
  };
}

export function buildFallbackRecommendations(
  cityName: string,
  rawAqi: number,
  profile: HouseholdProfile,
  scenarioPrompt: string,
): {
  summaryHeadline: string;
  advisorNote: string;
  recommendations: RecommendationItem[];
} {
  const aqi = clampAqi(rawAqi);
  const severity = getSeverityFromAqi(aqi);
  const isHighSmog = aqi >= 251;

  const vulnerableNotes: string[] = [];
  if (profile.hasKids) vulnerableNotes.push('children');
  if (profile.hasElderly) vulnerableNotes.push('elderly adults');
  if (profile.hasRespiratorySensitivity) vulnerableNotes.push('respiratory-sensitive members');

  const groupPhrase =
    vulnerableNotes.length > 0 ? vulnerableNotes.join(', ') : `your ${profile.familySize}-person household`;

  const roadContext =
    profile.homeVentilation === 'road_facing_open' ||
    scenarioPrompt.toLowerCase().includes('busy road')
      ? 'near an arterial road'
      : 'in your neighborhood';

  const summaryHeadline = isHighSmog
    ? `${severity} winter smog action plan for ${cityName} (AQI ${aqi})`
    : `Preventive clean-air plan for ${cityName} (AQI ${aqi})`;

  const advisorNote = `Tailored for ${groupPhrase} ${roadContext}. Priority is placed on sealing peak-hour infiltration, running low-cost HEPA/MERV-13 indoor filtration, and replacing high-NOx errands with low-emission alternatives.`;

  const recommendations: RecommendationItem[] = [
    {
      id: 'routine-midday-window',
      category: 'routines',
      title: 'Shift errands & brief walks to the 13:00–15:30 dispersion window',
      summary:
        'Avoid morning (06:30–10:30) and evening (18:00–22:00) thermal inversions when cold air traps vehicle exhaust and dust within breathing height.',
      timeframe: 'Daily · 13:00–15:30',
      whyItWorks:
        'Solar warming briefly raises the planetary boundary layer in early afternoon, diluting ground-level PM2.5 concentrations by 25–45% compared to dawn.',
      personalExposureImpact: `Cuts inhaled PM2.5 dose during essential outings by up to 35% for ${groupPhrase}.`,
      pm25ReductionPct: 18,
      communityEmissionImpact:
        'Reduces cold-start stop-and-go traffic idling during peak morning congestion.',
      co2SavedKgPerDay: 0.6,
      noxReductionLevel: 'Moderate',
      effort: 'Low',
      cost: 'Low',
      priorityForVulnerable: true,
    },
    {
      id: 'routine-school-mask-buffer',
      category: 'routines',
      title:
        profile.hasKids
          ? 'Pre-fit N95/KF94 masks for school transit & swap outdoor play indoors'
          : 'Use well-sealed N95/FFP2 protection on arterial corridors',
      summary:
        profile.hasKids
          ? 'Keep child-sized snug-fitting respirator masks by the front door for drop-off zones and shift evening sports to indoor stretching or reading.'
          : 'Wear a properly pinched nose-bridge N95 respirator whenever walking or waiting along busy roads above AQI 200.',
      timeframe: 'Morning & afternoon commute',
      whyItWorks:
        'Cloth and loose surgical masks leak 40–70% of fine 2.5-micron smog particles around the cheeks; electrostatic melt-blown N95/KF94 media captures >94% when sealed.',
      personalExposureImpact:
        'Lowers airway particle deposition during transit by 80–90% while wearing, reducing overnight coughing.',
      pm25ReductionPct: 24,
      communityEmissionImpact:
        'Supports confident walking/metro connections instead of idling pickup cars at school gates.',
      co2SavedKgPerDay: 0.9,
      noxReductionLevel: 'Moderate',
      effort: 'Low',
      cost: 'Low',
      priorityForVulnerable: true,
    },
    {
      id: 'routine-wet-dust-hygiene',
      category: 'routines',
      title: 'Replace dry sweeping with damp microfiber mopping & shoe-free entry',
      summary:
        'Leave outdoor footwear in a closed entryway tray and wipe floors with a damp cloth once daily instead of using a dry broom.',
      timeframe: 'Once daily · Evening',
      whyItWorks:
        'Settled road dust carries heavy metals and tire wear particles. Dry sweeping resuspends settled PM10 and PM2.5 right back into child and pet breathing zones.',
      personalExposureImpact:
        'Prevents indoor particle resuspension spikes by ~20–30% inside bedrooms and living areas.',
      pm25ReductionPct: 14,
      communityEmissionImpact:
        'Eliminates reliance on disposable chemical floor sprays and heavy vacuum electricity peaks.',
      co2SavedKgPerDay: 0.2,
      noxReductionLevel: 'Low',
      effort: 'Low',
      cost: 'Low',
      priorityForVulnerable: profile.hasKids || profile.hasPets,
    },
    {
      id: 'iaq-corsi-rosenthal-diy',
      category: 'iaq_hacks',
      title:
        profile.budgetPreference === 'hepa_ready'
          ? 'Run True-HEPA purifier on medium-high in the primary clean-air bedroom'
          : 'Build a budget box-fan + MERV-13 filter cube (DIY clean-air zone)',
      summary:
        profile.budgetPreference === 'hepa_ready'
          ? 'Position a properly sized True-HEPA purifier (no ionizer/ozone mode) 30 cm from walls in the room where vulnerable members sleep.'
          : 'Tape a MERV-13 (or HEPA replacement) panel tightly onto the intake side of a standard box/pedestal fan to achieve high clean-air delivery at 1/4th the cost.',
      timeframe: 'Continuous · Night & peak smog',
      whyItWorks:
        'Mechanical pleated filtration physically traps 85–95% of airborne PM2.5 per air pass without generating lung-irritating ozone.',
      personalExposureImpact:
        'Lowers indoor bedroom PM2.5 by 45–65% within 45 minutes when doors and window gaps are sealed.',
      pm25ReductionPct: 38,
      communityEmissionImpact:
        'Uses ~45–60W (less than a ceiling fan), avoiding high-wattage HVAC energy draw across the local grid.',
      co2SavedKgPerDay: 0.4,
      noxReductionLevel: 'Low',
      effort: profile.budgetPreference === 'hepa_ready' ? 'Low' : 'Medium',
      cost: profile.budgetPreference === 'hepa_ready' ? 'High' : 'Low',
      mythNote:
        'Houseplants caveat: Potted indoor plants bring welcome calm, but studies show you would need hundreds per room to measurably scrub PM2.5—rely on mechanical filtration and source control instead.',
      priorityForVulnerable: true,
    },
    {
      id: 'iaq-window-seal-ventilation',
      category: 'iaq_hacks',
      title: 'Seal road-facing window drafts & cross-ventilate only at midday',
      summary:
        'Apply foam weatherstripping (or rolled damp towels in severe spikes) along street-facing window frames, then open opposite windows for 15 minutes at 14:00.',
      timeframe: '14:00–14:15 brief purge',
      whyItWorks:
        'Sealing frames cuts passive infiltration of diesel soot, while a short midday purge clears accumulated indoor CO2 and cooking moisture when outdoor air is cleanest.',
      personalExposureImpact:
        'Reduces indoor baseline PM2.5 intrusion from nearby road traffic by 25–35%.',
      pm25ReductionPct: 22,
      communityEmissionImpact:
        'Improves thermal insulation, cutting winter space-heater electricity demand.',
      co2SavedKgPerDay: 0.7,
      noxReductionLevel: 'Low',
      effort: 'Low',
      cost: 'Low',
      priorityForVulnerable: profile.homeVentilation === 'road_facing_open',
    },
    {
      id: 'iaq-kitchen-combustion-control',
      category: 'iaq_hacks',
      title: 'Contain indoor cooking smoke with covered pots, exhaust hood & induction',
      summary:
        'Always turn on the kitchen exhaust on high 2 minutes before lighting a burner, cover simmering pots, and avoid burning incense, candles, or mosquito coils.',
      timeframe: 'Every meal prep',
      whyItWorks:
        'Indoor frying, gas flames, and incense sticks temporarily spike indoor PM2.5 above 300 µg/m³ and emit nitrogen dioxide (NO2) that stays trapped in winter.',
      personalExposureImpact:
        'Prevents post-cooking indoor PM2.5 and NO2 surges by 50–70% inside closed apartments.',
      pm25ReductionPct: 26,
      communityEmissionImpact:
        'Shifting slow-simmer dishes to electric kettle/induction cuts household fossil gas use.',
      co2SavedKgPerDay: 0.8,
      noxReductionLevel: 'High',
      effort: 'Low',
      cost: 'Low',
      priorityForVulnerable: true,
    },
    {
      id: 'sustainable-commute-swap',
      category: 'sustainable',
      title:
        profile.commuteMode === 'car' || profile.commuteMode === 'two_wheeler'
          ? 'Batch errands & swap 2 solo motor trips for metro, bus, or neighbor carpool'
          : 'Bundle neighborhood deliveries & advocate for school no-idling zones',
      summary:
        profile.commuteMode === 'car' || profile.commuteMode === 'two_wheeler'
          ? 'Combine grocery/school runs into one trip and coordinate a 2-family school carpool or rail/bus hop twice a week.'
          : 'Combine household errands into single walks/transit loops and ask local school pickup lanes to enforce engine-off waiting.',
      timeframe: 'Weekly routine · Peak hours',
      whyItWorks:
        'Cold winter engines emit 3–4x more PM2.5 and NOx in the first 5 km before catalytic converters warm up. Fewer cold starts directly curb street-level smog.',
      personalExposureImpact:
        'Reduces driver and child cabin exposure to concentrated exhaust plumes in idling traffic queues.',
      pm25ReductionPct: 10,
      communityEmissionImpact:
        'Removes ~2.4 kg CO2 and substantial urban NOx/brake-dust emissions per replaced round-trip.',
      co2SavedKgPerDay: 2.4,
      noxReductionLevel: 'High',
      effort: 'Medium',
      cost: 'Low',
      priorityForVulnerable: false,
    },
    {
      id: 'sustainable-clean-heating-waste',
      category: 'sustainable',
      title: 'Switch from open coils/biomass to layered insulation & report leaf burning',
      summary:
        'Use thermal curtains, draft stoppers, and warm indoor layers instead of high-draw heaters or solid fuel; use civic helplines to report neighborhood trash/leaf fires.',
      timeframe: 'Evening & community action',
      whyItWorks:
        'Local open burning of winter leaves and municipal waste is one of the fastest preventable triggers of evening PM2.5 spikes across residential blocks.',
      personalExposureImpact:
        'Protects your entire block from sudden smoke plumes entering vents during sleep hours.',
      pm25ReductionPct: 12,
      communityEmissionImpact:
        'Prevents toxic dioxin/black-carbon smoke and trims winter peak fossil electricity generation.',
      co2SavedKgPerDay: 1.6,
      noxReductionLevel: 'High',
      effort: 'Medium',
      cost: 'Low',
      priorityForVulnerable: profile.cookingHeating === 'biomass_wood',
    },
  ];

  return {
    summaryHeadline,
    advisorNote,
    recommendations,
  };
}

export function formatFamilyActionPlanText(
  cityName: string,
  rawAqi: number,
  profile: HouseholdProfile,
  items: RecommendationItem[],
  selectedIds: string[],
  impact: ImpactSummary,
): string {
  const aqi = clampAqi(rawAqi);
  const severity = getSeverityFromAqi(aqi);
  const selectedSet = new Set(selectedIds);
  const activeItems = items.filter((item) => selectedSet.has(item.id));

  const lines: string[] = [
    `CLEARBREATH FAMILY ACTION PLAN — ${cityName.toUpperCase()}`,
    `Conditions: AQI ${aqi} (${severity}) · Household Size: ${profile.familySize}`,
    `Estimated Impact: -${impact.pm25ExposureReductionPct}% Indoor PM2.5 Exposure (Est. Indoor AQI ~${impact.effectiveIndoorAqi}) · ${impact.co2SavedKgDaily} kg CO2/day saved`,
    '',
    'Selected Daily Actions:',
  ];

  if (activeItems.length === 0) {
    lines.push('- No actions toggled yet. Enable routines in the simulator to build your checklist.');
  } else {
    activeItems.forEach((item, idx) => {
      lines.push(
        `${idx + 1}. ${item.title} [${item.timeframe}]`,
      );
      lines.push(`   Personal Impact: ${item.personalExposureImpact}`);
      lines.push(`   Community Impact: ${item.communityEmissionImpact}`);
    });
  }

  lines.push('');
  lines.push(
    'Note: Guidance supports everyday clean-air habits and does not replace medical advice from a clinician.',
  );

  return lines.join('\n');
}
