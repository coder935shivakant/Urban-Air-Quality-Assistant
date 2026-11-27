import 'dotenv/config';
import express from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI, Type } from '@google/genai';
import type { HouseholdProfile, RecommendationItem } from './src/types/airQuality';
import { clampAqi, getSeverityFromAqi } from './src/utils/airQualityLogic';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);

function getGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    return null;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

interface AnalyzeRequestBody {
  cityName?: string;
  aqi?: number;
  profile?: HouseholdProfile;
  scenarioPrompt?: string;
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '1mb' }));

  app.get('/api/health', (_req, res) => {
    const hasGeminiKey = Boolean(
      process.env.GEMINI_API_KEY &&
        process.env.GEMINI_API_KEY.trim() !== '' &&
        process.env.GEMINI_API_KEY !== 'MY_GEMINI_API_KEY',
    );
    res.json({ status: 'ok', geminiConfigured: hasGeminiKey });
  });

  app.post('/api/analyze', async (req, res) => {
    const body = (req.body || {}) as AnalyzeRequestBody;
    const cityName = typeof body.cityName === 'string' && body.cityName.trim()
      ? body.cityName.trim().slice(0, 80)
      : 'Delhi NCR';
    const aqi = clampAqi(Number(body.aqi ?? 380));
    const severity = getSeverityFromAqi(aqi);
    const scenarioPrompt =
      typeof body.scenarioPrompt === 'string' && body.scenarioPrompt.trim()
        ? body.scenarioPrompt.trim().slice(0, 800)
        : `Family living in ${cityName} navigating ${severity} winter smog at AQI ${aqi}.`;

    const profile = body.profile;
    if (!profile || typeof profile.familySize !== 'number') {
      res.status(400).json({ error: 'Household profile is required.' });
      return;
    }

    const ai = getGeminiClient();
    if (!ai) {
      res.status(503).json({
        error:
          'GEMINI_API_KEY is not configured in Secrets. You can load the deterministic sample action plan for demo use.',
        code: 'MISSING_API_KEY',
      });
      return;
    }

    const systemInstruction = `You are ClearBreath, an evidence-grounded urban air quality and environmental health advisor for families facing winter smog and urban PM2.5 pollution.
Produce practical, calm, trustworthy, non-alarmist guidance tailored strictly to the user's location, AQI severity, household vulnerabilities, home ventilation, cooking/heating setup, commute mode, and budget preference.
Rules:
1. Return 8 recommendations total: 3 in "routines" (Low-Emission Daily Routines), 3 in "iaq_hacks" (Indoor Air Quality Hacks), and 2 in "sustainable" (Sustainable Alternatives).
2. In at least one "iaq_hacks" item, include a clear, polite "mythNote" explaining the houseplants caveat (houseplants look pleasant but cannot measurably clean indoor PM2.5 like mechanical MERV-13/HEPA filtration or source control).
3. Every recommendation must include plain-language "whyItWorks", realistic "personalExposureImpact", integer "pm25ReductionPct" (5 to 42), "communityEmissionImpact", numeric "co2SavedKgPerDay" (0.1 to 4.0), "noxReductionLevel" ("Low" | "Moderate" | "High"), "effort" ("Low" | "Medium" | "High"), and "cost" ("Low" | "Medium" | "High").
4. Support everyday clean-air habits; do not claim to replace medical diagnosis or clinical care.`;

    const promptText = JSON.stringify({
      location: cityName,
      aqi,
      smogSeverity: severity,
      householdProfile: profile,
      userQuestionOrScenario: scenarioPrompt,
    });

    try {
      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: `Generate a structured urban air quality family action plan for this context:\n${promptText}`,
        config: {
          systemInstruction,
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              summaryHeadline: {
                type: Type.STRING,
                description: 'Concise 1-line summary headline referencing the city and AQI severity.',
              },
              advisorNote: {
                type: Type.STRING,
                description: '2-sentence plain-language overview tailored to household vulnerabilities and setup.',
              },
              recommendations: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    id: { type: Type.STRING },
                    category: {
                      type: Type.STRING,
                      description: 'Must be one of: routines, iaq_hacks, sustainable',
                    },
                    title: { type: Type.STRING },
                    summary: { type: Type.STRING },
                    timeframe: { type: Type.STRING },
                    whyItWorks: { type: Type.STRING },
                    personalExposureImpact: { type: Type.STRING },
                    pm25ReductionPct: { type: Type.INTEGER },
                    communityEmissionImpact: { type: Type.STRING },
                    co2SavedKgPerDay: { type: Type.NUMBER },
                    noxReductionLevel: {
                      type: Type.STRING,
                      description: 'Low, Moderate, or High',
                    },
                    effort: {
                      type: Type.STRING,
                      description: 'Low, Medium, or High',
                    },
                    cost: {
                      type: Type.STRING,
                      description: 'Low, Medium, or High',
                    },
                    mythNote: { type: Type.STRING },
                    priorityForVulnerable: { type: Type.BOOLEAN },
                  },
                  required: [
                    'id',
                    'category',
                    'title',
                    'summary',
                    'timeframe',
                    'whyItWorks',
                    'personalExposureImpact',
                    'pm25ReductionPct',
                    'communityEmissionImpact',
                    'co2SavedKgPerDay',
                    'noxReductionLevel',
                    'effort',
                    'cost',
                    'priorityForVulnerable',
                  ],
                },
              },
            },
            required: ['summaryHeadline', 'advisorNote', 'recommendations'],
          },
        },
      });

      const rawText = (response.text ?? '').trim();
      if (!rawText) {
        res.status(502).json({
          error: 'Gemini returned an empty response. Please try again or load the sample plan.',
          code: 'EMPTY_RESPONSE',
        });
        return;
      }

      const parsed = JSON.parse(rawText) as {
        summaryHeadline: string;
        advisorNote: string;
        recommendations: RecommendationItem[];
      };

      const normalizedRecs: RecommendationItem[] = (parsed.recommendations || []).map((rec, idx) => {
        const validCategories = ['routines', 'iaq_hacks', 'sustainable'] as const;
        const category = validCategories.includes(rec.category)
          ? rec.category
          : idx < 3
            ? 'routines'
            : idx < 6
              ? 'iaq_hacks'
              : 'sustainable';
        const validLevels = ['Low', 'Medium', 'High'] as const;
        const validNox = ['Low', 'Moderate', 'High'] as const;
        return {
          ...rec,
          id: rec.id || `ai-rec-${idx + 1}`,
          category,
          pm25ReductionPct: Math.max(4, Math.min(45, Math.round(Number(rec.pm25ReductionPct) || 15))),
          co2SavedKgPerDay: Math.max(0.1, Math.min(5, Number(rec.co2SavedKgPerDay) || 0.5)),
          effort: validLevels.includes(rec.effort) ? rec.effort : 'Low',
          cost: validLevels.includes(rec.cost) ? rec.cost : 'Low',
          noxReductionLevel: validNox.includes(rec.noxReductionLevel)
            ? rec.noxReductionLevel
            : 'Moderate',
        };
      });

      res.json({
        summaryHeadline: parsed.summaryHeadline,
        advisorNote: parsed.advisorNote,
        source: 'gemini',
        recommendations: normalizedRecs,
      });
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Unexpected Gemini API error';
      console.error('[/api/analyze] Gemini error:', message);
      res.status(502).json({
        error: `AI analysis failed (${message}). You can retry or load the deterministic sample plan.`,
        code: 'UPSTREAM_GEMINI_ERROR',
      });
    }
  });

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      const indexFile = path.join(distDir, 'index.html');
      if (fs.existsSync(indexFile)) {
        res.sendFile(indexFile);
      } else {
        res.status(404).send('Build output not found. Run npm run build first.');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`ClearBreath server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
