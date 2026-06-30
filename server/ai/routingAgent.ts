import { GoogleGenAI, Type } from '@google/genai';
import { DepartmentRoutingAgentResult } from '../db/fileDb';

// Initialize Gemini API client lazy load
let ai: GoogleGenAI | null = null;
if (process.env.GEMINI_API_KEY) {
  ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
} else {
  console.warn('GEMINI_API_KEY is missing in RoutingAgent. Running with smart routing fallback.');
}

// Fallback models mechanism
async function generateContentWithFallback(params: {
  contents: any;
  config?: any;
}): Promise<any> {
  if (!ai) {
    throw new Error('Gemini API is not initialized.');
  }

  const models = ['gemini-3.5-flash', 'gemini-3.1-flash-lite', 'gemini-flash-latest'];
  let lastError: any = null;

  for (const model of models) {
    try {
      console.log(`[Routing Agent] Attempting generation with model: ${model}`);
      const response = await ai.models.generateContent({
        model,
        contents: params.contents,
        config: params.config
      });
      return response;
    } catch (err: any) {
      lastError = err;
      console.warn(`[Routing Agent] Failed for model ${model}:`, err.message || err);
    }
  }

  throw lastError || new Error('All fallback models failed.');
}

/**
 * Stage 5: Department Routing Agent
 * Determines routing, SLA, ward, and department assignment.
 */
export async function runRoutingAgent(
  category: string,
  severity: string
): Promise<DepartmentRoutingAgentResult> {
  
  if (ai) {
    try {
      const prompt = `
        You are the Department Routing Agent, Stage 5 of the AI Civic Agent pipeline.
        Your job is to route a reported issue to the correct municipal department, designate the city ward/district, assign a specific field service team, determine the SLA resolution timeline, and explain your choices.

        Issue Details:
        - Category: "${category}"
        - Severity: "${severity}"

        Please output:
        1. department: One of "Roads Department", "Water Department", "Sanitation Department", "Electricity Department", "Parks Department", or "General Municipal Department".
        2. ward: A realistic local city ward/district name (e.g., "Ward 4 (Downtown Core)", "Ward 7 (Heights District)", "Ward 12 (Parkside)").
        3. suggestedTeam: A specific division crew (e.g. "Rapid Asphalt Crew C", "Emergency Hydraulics Division 2", "Tree Canopy Squad 4").
        4. expectedSLA: SLA timeline matching severity (e.g., Critical should be 6-12 hours, High should be 24-48 hours, Medium should be 72 hours, Low should be 5-7 days).
        5. reasoning: Explanatory justification of why this department, crew, and SLA were appointed.

        Return a JSON object matching this schema:
        {
          "department": string,
          "ward": string,
          "suggestedTeam": string,
          "expectedSLA": string,
          "reasoning": string
        }
      `;

      const response = await generateContentWithFallback({
        contents: [{ text: prompt }],
        config: {
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              department: { type: Type.STRING },
              ward: { type: Type.STRING },
              suggestedTeam: { type: Type.STRING },
              expectedSLA: { type: Type.STRING },
              reasoning: { type: Type.STRING }
            },
            required: ['department', 'ward', 'suggestedTeam', 'expectedSLA', 'reasoning']
          }
        }
      });

      if (response.text) {
        const result = JSON.parse(response.text.trim()) as DepartmentRoutingAgentResult;
        return result;
      }
    } catch (err) {
      console.error('[Routing Agent] Gemini call failed, resorting to rule-based routing fallback:', err);
    }
  }

  // Fallback Rule-based engine
  let department = 'General Municipal Department';
  let suggestedTeam = 'Division Crew B';
  let expectedSLA = '72 hours';
  const ward = 'Ward 9 (Civic Center)';

  const catLower = category.toLowerCase();
  if (catLower.includes('road') || catLower.includes('pavement') || catLower.includes('pothole')) {
    department = 'Roads Department';
    suggestedTeam = 'Rapid Asphalt Patch Crew';
    expectedSLA = severity === 'CRITICAL' ? '12 hours' : severity === 'HIGH' ? '24 hours' : '48 hours';
  } else if (catLower.includes('water') || catLower.includes('utility') || catLower.includes('leak')) {
    department = 'Water Department';
    suggestedTeam = 'Emergency Main Hydraulics Team';
    expectedSLA = severity === 'CRITICAL' ? '6 hours' : severity === 'HIGH' ? '12 hours' : '24 hours';
  } else if (catLower.includes('electricity') || catLower.includes('light')) {
    department = 'Electricity Department';
    suggestedTeam = 'Substation Line Repair Division';
    expectedSLA = severity === 'CRITICAL' ? '12 hours' : severity === 'HIGH' ? '24 hours' : '48 hours';
  } else if (catLower.includes('sanitation') || catLower.includes('waste') || catLower.includes('garbage')) {
    department = 'Sanitation Department';
    suggestedTeam = 'Bulk Waste & Sweep Division';
    expectedSLA = '24 hours';
  } else if (catLower.includes('park') || catLower.includes('tree') || catLower.includes('playground')) {
    department = 'Parks Department';
    suggestedTeam = 'Arboriculture Maintenance Squad';
    expectedSLA = '5 days';
  }

  return {
    department,
    ward,
    suggestedTeam,
    expectedSLA,
    reasoning: `Routed to ${department} (${suggestedTeam}) based on category matching. Expected SLA set to ${expectedSLA} based on ${severity} severity.`
  };
}
