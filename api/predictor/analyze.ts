import { GoogleGenAI, Type } from '@google/genai';

interface BloodSummaryRow {
  bloodGroup: string;
  availableCount: number;
  totalCount: number;
}

interface CitySummaryRow {
  city: string;
  availableDonors: number;
  totalDonors: number;
  activeRequestUnits: number;
  activeRequestsCount: number;
}

interface PredictorRequestBody {
  bloodSummary?: BloodSummaryRow[];
  citySummary?: CitySummaryRow[];
  focusCity?: string;
  focusBloodGroup?: string;
  totalDonors?: number;
  activeRequests?: number;
}

interface VercelRequest {
  method?: string;
  body?: unknown;
}

interface VercelResponse {
  status: (code: number) => VercelResponse;
  json: (body: unknown) => void;
  setHeader?: (name: string, value: string) => void;
}

function formatGeminiError(err: unknown): { status: number; message: string } {
  const rawMsg = err instanceof Error ? err.message : String(err ?? 'Failed to run AI availability analysis.');
  let parsedMessage = rawMsg;

  try {
    const outer = JSON.parse(rawMsg) as { error?: { code?: number; message?: string; status?: string } | string };
    if (typeof outer?.error === 'object' && outer.error?.message) {
      parsedMessage = outer.error.message;
    } else if (typeof outer?.error === 'string') {
      const inner = JSON.parse(outer.error) as { error?: { message?: string } };
      parsedMessage = inner?.error?.message || outer.error;
    }
  } catch {
    // Keep rawMsg
  }

  if (rawMsg.includes('RESOURCE_EXHAUSTED') || rawMsg.includes('"code":429')) {
    return {
      status: 429,
      message: 'Gemini AI quota limit reached for availability analysis. Please check your plan or try again shortly.',
    };
  }
  if (rawMsg.includes('UNAVAILABLE') || rawMsg.includes('"code":503') || /high demand/i.test(parsedMessage)) {
    return {
      status: 503,
      message: 'Gemini AI is temporarily experiencing high demand. Live statistical alerts below remain active — please try AI analysis again in a moment.',
    };
  }
  if (rawMsg.includes('API_KEY_INVALID') || rawMsg.includes('API key not valid')) {
    return {
      status: 500,
      message: 'GEMINI_API_KEY is invalid. Please check your Vercel Environment Variables.',
    };
  }
  return { status: 500, message: parsedMessage || 'Failed to run AI availability analysis.' };
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'POST') {
    res.setHeader?.('Allow', 'POST');
    return res.status(405).json({ error: 'Method not allowed' });
  }

  try {
    const apiKey = process.env.GEMINI_API_KEY?.trim();
    if (!apiKey) {
      return res.status(503).json({
        error: 'GEMINI_API_KEY is not configured in Vercel Environment Variables. Add GEMINI_API_KEY in Project Settings → Environment Variables and redeploy.',
      });
    }

    const ai = new GoogleGenAI({ apiKey });
    const rawBody =
      typeof req.body === 'string'
        ? (JSON.parse(req.body || '{}') as PredictorRequestBody)
        : ((req.body ?? {}) as PredictorRequestBody);

    const bloodSummary = Array.isArray(rawBody.bloodSummary) ? rawBody.bloodSummary.slice(0, 16) : [];
    const citySummary = Array.isArray(rawBody.citySummary) ? rawBody.citySummary.slice(0, 30) : [];
    const focusCity = typeof rawBody.focusCity === 'string' ? rawBody.focusCity.slice(0, 60) : '';
    const focusBloodGroup = typeof rawBody.focusBloodGroup === 'string' ? rawBody.focusBloodGroup.slice(0, 10) : '';
    const totalDonors = typeof rawBody.totalDonors === 'number' ? rawBody.totalDonors : 0;
    const activeRequests = typeof rawBody.activeRequests === 'number' ? rawBody.activeRequests : 0;

    const prompt = `Analyze this anonymized blood donation network dataset for Sahyadri BloodLink and provide clear, practical operational insights.
Do NOT invent statistics or claim medical guarantees. Frame every insight as an estimated availability observation based solely on registered platform counts.

Summary Totals:
- Total Registered Donors: ${totalDonors}
- Active Emergency Requests: ${activeRequests}
- Focus Filter City: ${focusCity || 'All Cities'}
- Focus Filter Blood Group: ${focusBloodGroup || 'All Groups'}

Donor Availability by Blood Group:
${JSON.stringify(bloodSummary, null, 2)}

City Supply & Demand Breakdown:
${JSON.stringify(citySummary, null, 2)}

Provide:
1. A concise 1-2 sentence executive summary.
2. Up to 4 low-availability alerts highlighting blood groups and cities with tight donor ratios.
3. Up to 4 high-demand city observations comparing requested units vs available donors.
4. 3 to 5 practical suggestions for coordinators and families searching for donors (e.g., expanding city radius, checking compatible donor groups per medical guidance, contacting nearby regional hubs).`;

    const candidateModels = [
      { name: 'gemini-4-hydrogen', timeoutMs: 7500 },
      { name: 'gemini-3.5-flash-lite', timeoutMs: 12000 },
    ] as const;
    let responseText = '';
    let lastError: unknown = null;

    for (const candidate of candidateModels) {
      try {
        const response = await ai.models.generateContent({
          model: candidate.name,
          contents: prompt,
          config: {
            abortSignal: AbortSignal.timeout(candidate.timeoutMs),
            systemInstruction:
              'You are a healthcare blood-network availability analyst for Sahyadri BloodLink. Provide concise, sober, non-alarmist operational availability estimates based strictly on the supplied counts. Never claim medical certainty or guarantee blood availability.',
            responseMimeType: 'application/json',
            responseSchema: {
              type: Type.OBJECT,
              properties: {
                headlineSummary: {
                  type: Type.STRING,
                  description: 'Concise 1-2 sentence summary of estimated donor availability.',
                },
                lowAvailabilityAlerts: {
                  type: Type.ARRAY,
                  items: {
                    type: Type.OBJECT,
                    properties: {
                      bloodGroup: { type: Type.STRING },
                      city: { type: Type.STRING },
                      severity: { type: Type.STRING },
                      reason: { type: Type.STRING },
                      recommendation: { type: Type.STRING },
                    },
                    required: ['bloodGroup', 'city', 'severity', 'reason', 'recommendation'],
                  },
                },
                highDemandCities: {
                  type: Type.ARRAY,
                  items: {
                    type: Type.OBJECT,
                    properties: {
                      city: { type: Type.STRING },
                      riskLevel: { type: Type.STRING },
                      note: { type: Type.STRING },
                    },
                    required: ['city', 'riskLevel', 'note'],
                  },
                },
                smartSuggestions: {
                  type: Type.ARRAY,
                  items: { type: Type.STRING },
                },
                disclaimer: {
                  type: Type.STRING,
                },
              },
              required: [
                'headlineSummary',
                'lowAvailabilityAlerts',
                'highDemandCities',
                'smartSuggestions',
                'disclaimer',
              ],
            },
          },
        });

        responseText = (response.text ?? '').trim();
        if (responseText) {
          break;
        }
      } catch (modelErr: unknown) {
        lastError = modelErr;
        const msg = modelErr instanceof Error ? modelErr.message : String(modelErr ?? '');
        const errName = modelErr instanceof Error ? modelErr.name : '';
        const isTransient =
          msg.includes('503') ||
          msg.includes('UNAVAILABLE') ||
          msg.includes('429') ||
          errName === 'TimeoutError' ||
          errName === 'AbortError' ||
          /timeout|aborted/i.test(msg);
        if (!isTransient) {
          throw modelErr;
        }
      }
    }

    if (!responseText) {
      if (lastError) throw lastError;
      return res.status(502).json({ error: 'Empty response received from Gemini availability model.' });
    }

    const parsed = JSON.parse(responseText);
    return res.status(200).json(parsed);
  } catch (err: unknown) {
    console.error('Vercel Predictor AI analysis failed:', err);
    const formatted = formatGeminiError(err);
    return res.status(formatted.status).json({ error: formatted.message });
  }
}
