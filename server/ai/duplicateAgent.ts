import { GoogleGenAI, Type } from '@google/genai';
import { DuplicateDetectionAgentResult } from '../db/fileDb';

// Initialize Gemini API client lazy load
let ai: GoogleGenAI | null = null;
if (process.env.GEMINI_API_KEY) {
  ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
} else {
  console.warn('GEMINI_API_KEY is missing in DuplicateAgent. Running with smart proximity fallback.');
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
      console.log(`[Duplicate Agent] Attempting generation with model: ${model}`);
      const response = await ai.models.generateContent({
        model,
        contents: params.contents,
        config: params.config
      });
      return response;
    } catch (err: any) {
      lastError = err;
      console.warn(`[Duplicate Agent] Failed for model ${model}:`, err.message || err);
    }
  }

  throw lastError || new Error('All fallback models failed.');
}

/**
 * Stage 3: Duplicate Detection Agent
 * Evaluates semantic and spatial similarities with existing issues.
 */
export async function runDuplicateAgent(
  title: string,
  description: string,
  latitude: number,
  longitude: number,
  existingIssues: any[]
): Promise<DuplicateDetectionAgentResult> {
  
  // Format unresolved issues for Gemini context
  const activeUnresolved = existingIssues.filter(issue => issue.status !== 'RESOLVED' && issue.status !== 'COMMUNITY_VERIFIED');
  
  if (ai && activeUnresolved.length > 0) {
    try {
      const candidates = activeUnresolved.map(issue => ({
        id: issue.id,
        title: issue.title,
        description: issue.description,
        category: issue.category,
        latitude: issue.latitude,
        longitude: issue.longitude
      }));

      const prompt = `
        You are the Duplicate Detection Agent, Stage 3 of the AI Civic Agent pipeline.
        Your job is to determine if a newly submitted report is a duplicate of any existing unresolved reports.

        New Report Details:
        - Title: "${title}"
        - Description: "${description}"
        - Latitude: ${latitude}
        - Longitude: ${longitude}

        Existing Unresolved Candidates:
        ${JSON.stringify(candidates, null, 2)}

        Analyze proximity and semantic descriptions. Highly similar problems reported very close to each other (e.g., within 200m) should be marked as duplicates.
        
        Determine:
        1. duplicateProbability: A value from 0 to 100 representing probability that the new report is a duplicate of an existing one.
        2. masterIssue: The exact "id" of the existing issue if it's a duplicate (probability >= 75%), or null if it is a unique report.
        3. reasoning: A detailed explanation of why they are or are not duplicates (e.g. comparing semantic topics and distances).

        Return a JSON object matching this schema:
        {
          "duplicateProbability": number,
          "masterIssue": string | null,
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
              duplicateProbability: { type: Type.INTEGER },
              masterIssue: { type: Type.STRING, nullable: true },
              reasoning: { type: Type.STRING }
            },
            required: ['duplicateProbability', 'masterIssue', 'reasoning']
          }
        }
      });

      if (response.text) {
        const result = JSON.parse(response.text.trim()) as DuplicateDetectionAgentResult;
        // Safety validation to ensure master issue actually exists in our candidates
        if (result.masterIssue && !candidates.some(c => c.id === result.masterIssue)) {
          result.masterIssue = null;
        }
        return result;
      }
    } catch (err) {
      console.error('[Duplicate Agent] Gemini call failed, resorting to rule-based proximity fallback:', err);
    }
  }

  // Smart Proximity-based Fallback
  const tooClose = activeUnresolved.find(issue => {
    const dx = issue.latitude - latitude;
    const dy = issue.longitude - longitude;
    const distance = Math.sqrt(dx * dx + dy * dy);
    return distance < 0.0015; // roughly 150m
  });

  if (tooClose) {
    const lowerNew = (title + ' ' + description).toLowerCase();
    const lowerOld = (tooClose.title + ' ' + tooClose.description).toLowerCase();
    
    // Check if they share similar words to boost confidence
    const words = ['pothole', 'leak', 'light', 'garbage', 'trash', 'road', 'burst'];
    const matchedWords = words.filter(word => lowerNew.includes(word) && lowerOld.includes(word));
    const probability = matchedWords.length > 0 ? 92 : 75;

    return {
      duplicateProbability: probability,
      masterIssue: tooClose.id,
      reasoning: `Matched active unresolved report ${tooClose.id} ("${tooClose.title}") within 150 meters with matching characteristics (similarity score: ${probability}%).`
    };
  }

  return {
    duplicateProbability: 12,
    masterIssue: null,
    reasoning: `Proximity analysis confirms no active reports exist within immediate spatial threshold of these coordinates.`
  };
}
