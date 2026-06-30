import { GoogleGenAI, Type } from '@google/genai';
import { CommunityVerificationAgentResult } from '../db/fileDb';

// Initialize Gemini API client lazy load
let ai: GoogleGenAI | null = null;
if (process.env.GEMINI_API_KEY) {
  ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
} else {
  console.warn('GEMINI_API_KEY is missing in CommunityAgent. Running with consensus formula fallback.');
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
      console.log(`[Community Agent] Attempting generation with model: ${model}`);
      const response = await ai.models.generateContent({
        model,
        contents: params.contents,
        config: params.config
      });
      return response;
    } catch (err: any) {
      lastError = err;
      console.warn(`[Community Agent] Failed for model ${model}:`, err.message || err);
    }
  }

  throw lastError || new Error('All fallback models failed.');
}

/**
 * Stage 6: Community Verification Agent
 * Computes consensus weights and updates verification status and confidence.
 */
export async function runCommunityAgent(
  upvotesCount: number,
  downvotesCount: number
): Promise<CommunityVerificationAgentResult> {
  
  if (ai) {
    try {
      const prompt = `
        You are the Community Verification Agent, Stage 6 of the AI Civic Agent pipeline.
        Your job is to calculate civic verification confidence, set the consensus status, and explain the verification reasoning based on upvotes and downvotes.

        Community Signals:
        - Upvotes (Community Affirmation/Verifications): ${upvotesCount}
        - Downvotes (Community Rejections/Flags): ${downvotesCount}

        Guidelines:
        - More upvotes increase the AI verification confidence and can elevate the status to "VERIFIED" (usually >= 3 upvotes).
        - Downvotes indicate "fake report", "already resolved", or "incorrect location" and heavily penalize verification confidence.
        
        Determine:
        1. verifiedCount: The upvotes count.
        2. rejectedCount: The downvotes count.
        3. aiVerificationConfidence: A value from 0 to 100 representing verification integrity.
        4. status: Must be "VERIFIED" if consensus is high, or "PENDING" if more data or votes are needed.
        5. reasoning: Explanatory justification of consensus confidence.

        Return a JSON object matching this schema:
        {
          "verifiedCount": number,
          "rejectedCount": number,
          "aiVerificationConfidence": number,
          "status": "VERIFIED" | "PENDING",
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
              verifiedCount: { type: Type.INTEGER },
              rejectedCount: { type: Type.INTEGER },
              aiVerificationConfidence: { type: Type.INTEGER },
              status: { type: Type.STRING, enum: ['VERIFIED', 'PENDING'] },
              reasoning: { type: Type.STRING }
            },
            required: ['verifiedCount', 'rejectedCount', 'aiVerificationConfidence', 'status', 'reasoning']
          }
        }
      });

      if (response.text) {
        const result = JSON.parse(response.text.trim()) as CommunityVerificationAgentResult;
        return result;
      }
    } catch (err) {
      console.error('[Community Agent] Gemini call failed, resorting to rule-based consensus fallback:', err);
    }
  }

  // Fallback pattern
  const confidence = Math.min(100, Math.max(0, 60 + upvotesCount * 10 - downvotesCount * 15));
  const status = upvotesCount >= 3 && downvotesCount === 0 ? 'VERIFIED' : 'PENDING';

  return {
    verifiedCount: upvotesCount,
    rejectedCount: downvotesCount,
    aiVerificationConfidence: confidence,
    status,
    reasoning: `Consensus calculated from ${upvotesCount} validations and ${downvotesCount} rejections. Status is marked as ${status} with consensus confidence score of ${confidence}%.`
  };
}
