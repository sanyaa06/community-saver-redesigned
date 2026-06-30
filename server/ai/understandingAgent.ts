import { GoogleGenAI, Type } from '@google/genai';
import { IssueUnderstandingAgentResult } from '../db/fileDb';

// Initialize Gemini API client lazy load
let ai: GoogleGenAI | null = null;
if (process.env.GEMINI_API_KEY) {
  ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
} else {
  console.warn('GEMINI_API_KEY is missing in UnderstandingAgent. Running with smart fallback.');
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
      console.log(`[Understanding Agent] Attempting generation with model: ${model}`);
      const response = await ai.models.generateContent({
        model,
        contents: params.contents,
        config: params.config
      });
      return response;
    } catch (err: any) {
      lastError = err;
      console.warn(`[Understanding Agent] Failed for model ${model}:`, err.message || err);
    }
  }

  throw lastError || new Error('All fallback models failed.');
}

/**
 * Stage 2: Issue Understanding Agent
 * Evaluates contextual root causes, risks, impacted citizens, and infrastructure scope.
 */
export async function runUnderstandingAgent(
  title: string,
  description: string,
  issueType: string
): Promise<IssueUnderstandingAgentResult> {
  const prompt = `
    You are the Issue Understanding Agent, Stage 2 of the AI Civic Agent pipeline.
    Your task is to analyze a citizen-reported civic issue and provide an in-depth, explainable contextual analysis.

    Issue Details:
    - Title: "${title}"
    - Description: "${description}"
    - Classified Issue Type: "${issueType}"

    Please analyze the whole report contextually to determine:
    1. summary: A human-friendly high-level summary of what is reported.
    2. rootCause: The most likely underlying engineering or physical root cause (e.g. "Water main rupture leading to local washouts", "Heavy commercial trucking combined with asphalt fatigue").
    3. infrastructureAffected: Specific public infrastructure components impacted (e.g., "Main sewer main, roadway sub-base, visual safety signals").
    4. citizensAffected: Who is affected and how (e.g., "Commuters and surrounding school transit traffic").
    5. potentialRisks: Primary structural, legal, or health risks if unresolved (e.g., "Potential vehicle wheel damage or waterborne vector breeding").
    6. explanation: A natural language, narrative explanation that acts as an overview for city officials.

    Return a JSON object matching this schema:
    {
      "summary": string,
      "rootCause": string,
      "infrastructureAffected": string,
      "citizensAffected": string,
      "potentialRisks": string,
      "explanation": string
    }
  `;

  if (ai) {
    try {
      const response = await generateContentWithFallback({
        contents: [{ text: prompt }],
        config: {
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              summary: { type: Type.STRING },
              rootCause: { type: Type.STRING },
              infrastructureAffected: { type: Type.STRING },
              citizensAffected: { type: Type.STRING },
              potentialRisks: { type: Type.STRING },
              explanation: { type: Type.STRING }
            },
            required: ['summary', 'rootCause', 'infrastructureAffected', 'citizensAffected', 'potentialRisks', 'explanation']
          }
        }
      });

      if (response.text) {
        const result = JSON.parse(response.text.trim()) as IssueUnderstandingAgentResult;
        return result;
      }
    } catch (err) {
      console.error('[Understanding Agent] Gemini call failed, resorting to pattern-matching fallback:', err);
    }
  }

  // Smart Pattern-matching Fallback
  const lowerText = (title + ' ' + description).toLowerCase();
  let summary = `Report of ${issueType}: ${title}`;
  let rootCause = 'Environmental stress, normal utility aging cycle, or physical impact.';
  let infrastructureAffected = 'General local municipal assets and adjacent sidewalks.';
  let citizensAffected = 'Local residents, vehicle operators, and nearby pedestrians.';
  let potentialRisks = 'Escalating asset damage, localized safety hazards, or public accessibility barriers.';
  let explanation = `This appears to be a typical ${issueType.toLowerCase()} issue requiring swift civic field team investigation.`;

  if (issueType.toLowerCase().includes('pothole') || lowerText.includes('road') || lowerText.includes('asphalt')) {
    summary = 'Active road surface breakdown (Pothole/Fissure)';
    rootCause = 'Subsurface water penetration followed by repeated heavy vehicle traffic loads and asphalt erosion.';
    infrastructureAffected = 'Roadway asphalt base, surface leveling course, and local lane markings.';
    citizensAffected = 'Daily commuters, neighborhood school transit buses, and emergency response vehicles.';
    potentialRisks = 'High-speed vehicular tire puncture, swerving hazards, and dangerous bicyclist collisions.';
    explanation = 'This road surface failure is located on an active traffic corridor. Rapid repair of the asphalt layers is critical to eliminate active traffic swerving risk and protect private vehicle suspension structures.';
  } else if (issueType.toLowerCase().includes('water') || lowerText.includes('leak') || lowerText.includes('pipe')) {
    summary = 'Water distribution line leakage';
    rootCause = 'Corrosion or hydrostatic pressure shift in underground distribution pipes.';
    infrastructureAffected = 'Subsurface clean water distribution pipeline, lateral service lines, and street sub-grade.';
    citizensAffected = 'Surrounding households experiencing pressure drop, and commuters dealing with surface pooling.';
    potentialRisks = 'Sub-base soil erosion (sinkhole risk), massive clean water waste, and localized pavement collapse.';
    explanation = 'A pressurized sub-surface water release is actively eroding sub-grade soil. Isolate the pipeline sector promptly to avoid sinkhole formation and sub-base stability failures.';
  } else if (issueType.toLowerCase().includes('light') || lowerText.includes('lamp') || lowerText.includes('flicker')) {
    summary = 'Public lighting asset outage / flicker';
    rootCause = 'End-of-life photocell failure, luminaire bulb burnout, or underground electrical cable short-circuit.';
    infrastructureAffected = 'Overhead municipal light pole structure, LED bulb fixture, and local block distribution line.';
    citizensAffected = 'Late-night pedestrians, transit operators, and neighborhood home owners.';
    potentialRisks = 'Elevated night-time security risk, vehicle-pedestrian collision hazards, and property vulnerability.';
    explanation = 'Reduced visibility along this corridor directly impacts neighborhood safety metrics. Replacing the lamp or photocell is prioritized to restore pedestrian safety and traffic visibility.';
  } else if (issueType.toLowerCase().includes('garbage') || lowerText.includes('trash') || lowerText.includes('dump')) {
    summary = 'Unauthorized waste deposition (Illegal dumping)';
    rootCause = 'Illegal disposal of residential or commercial waste to bypass standard municipal disposal fees.';
    infrastructureAffected = 'Public walking paths, stormwater grates, and neighborhood visual aesthetic corridor.';
    citizensAffected = 'Nearby residents, local wildlife, and sanitary workers managing public block corridors.';
    potentialRisks = 'Rodent and vector infestation, unpleasant odors, storm drain blockage causing street flooding.';
    explanation = 'Illegal waste pile blocks the pedestrian sidewalk and presents sanitary concerns. Immediate sweep of the area with bulk loading loaders is recommended to maintain community sanitary standards.';
  }

  return {
    summary,
    rootCause,
    infrastructureAffected,
    citizensAffected,
    potentialRisks,
    explanation
  };
}
