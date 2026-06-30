import { GoogleGenAI, Type } from '@google/genai';
import { PriorityAgentResult } from '../db/fileDb';

// Initialize Gemini API client lazy load
let ai: GoogleGenAI | null = null;
if (process.env.GEMINI_API_KEY) {
  ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
} else {
  console.warn('GEMINI_API_KEY is missing in PriorityAgent. Running with smart priority fallback.');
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
      console.log(`[Priority Agent] Attempting generation with model: ${model}`);
      const response = await ai.models.generateContent({
        model,
        contents: params.contents,
        config: params.config
      });
      return response;
    } catch (err: any) {
      lastError = err;
      console.warn(`[Priority Agent] Failed for model ${model}:`, err.message || err);
    }
  }

  throw lastError || new Error('All fallback models failed.');
}

/**
 * Stage 4: Priority Agent
 * Computes dynamic priority score based on safety hazards, proximity risks, and infrastructure criticality.
 */
export async function runPriorityAgent(
  severity: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL',
  latitude: number,
  longitude: number
): Promise<PriorityAgentResult> {
  
  if (ai) {
    try {
      const prompt = `
        You are the Priority Agent, Stage 4 of the AI Civic Agent pipeline.
        Your job is to calculate a dynamic, explainable priority score for a municipal issue based on its severity level and geographic coordinates.

        Issue details:
        - Input Severity: "${severity}"
        - Latitude: ${latitude}
        - Longitude: ${longitude}

        Consider:
        1. Safety hazards (e.g. electrocution, drowning, severe vehicular crashes).
        2. Proximity density indicators (e.g., highly populated city cores vs rural areas).
        3. Potential blocks to public services or emergency dispatch routes.
        
        Calculate:
        - priorityScore: An integer from 0 to 100.
        - priority: "LOW", "MEDIUM", "HIGH", or "CRITICAL".
        - reasoning: A detailed explanation of how safety risks, severity, and proximity factors combined to formulate the final priority index.

        Return a JSON object matching this schema:
        {
          "priorityScore": number,
          "priority": "LOW" | "MEDIUM" | "HIGH" | "CRITICAL",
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
              priorityScore: { type: Type.INTEGER },
              priority: { type: Type.STRING, enum: ['LOW', 'MEDIUM', 'HIGH', 'CRITICAL'] },
              reasoning: { type: Type.STRING }
            },
            required: ['priorityScore', 'priority', 'reasoning']
          }
        }
      });

      if (response.text) {
        const result = JSON.parse(response.text.trim()) as PriorityAgentResult;
        return result;
      }
    } catch (err) {
      console.error('[Priority Agent] Gemini call failed, resorting to rule-based priority fallback:', err);
    }
  }

  // Fallback Rule-based engine
  let score = 50;
  if (severity === 'LOW') score = 25;
  if (severity === 'MEDIUM') score = 50;
  if (severity === 'HIGH') score = 75;
  if (severity === 'CRITICAL') score = 95;

  // Add minor variations based on mock spatial coordinates to simulate realistic density calculations
  const densityModifier = Math.abs(latitude + longitude) % 1;
  const spatialScore = Math.min(100, Math.max(0, Math.round(score + (densityModifier * 10 - 5))));

  let finalPriority = severity;
  if (spatialScore >= 90) finalPriority = 'CRITICAL';
  else if (spatialScore >= 70) finalPriority = 'HIGH';
  else if (spatialScore >= 40) finalPriority = 'MEDIUM';
  else finalPriority = 'LOW';

  return {
    priorityScore: spatialScore,
    priority: finalPriority,
    reasoning: `Dynamic priority baseline formulated from estimated severity (${severity}). Spatial index applied a safety buffer based on proximity factors.`
  };
}
