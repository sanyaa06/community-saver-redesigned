import { GoogleGenAI, Type } from '@google/genai';
import { NotificationAgentResult } from '../db/fileDb';

// Initialize Gemini API client lazy load
let ai: GoogleGenAI | null = null;
if (process.env.GEMINI_API_KEY) {
  ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
} else {
  console.warn('GEMINI_API_KEY is missing in NotificationAgent. Running with alert templates fallback.');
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
      console.log(`[Notification Agent] Attempting generation with model: ${model}`);
      const response = await ai.models.generateContent({
        model,
        contents: params.contents,
        config: params.config
      });
      return response;
    } catch (err: any) {
      lastError = err;
      console.warn(`[Notification Agent] Failed for model ${model}:`, err.message || err);
    }
  }

  throw lastError || new Error('All fallback models failed.');
}

/**
 * Stage 7: Notification Agent
 * Formulates natural language notifications for citizens, engineers, and supervisors.
 */
export async function runNotificationAgent(
  title: string,
  department: string,
  severity: string,
  ward: string
): Promise<NotificationAgentResult> {
  
  if (ai) {
    try {
      const prompt = `
        You are the Notification Agent, Stage 7 of the AI Civic Agent pipeline.
        Your job is to draft three context-aware notifications in natural language:
        1. An alert for surrounding Citizens in the area (SMS / App Push channel).
        2. A work task dispatch message for the Assigned Field Engineer (Field Service Dispatch Terminal channel).
        3. An executive operational update for the Department Supervisor (Supervisor Hub E-Mail channel).

        Issue Details:
        - Title: "${title}"
        - Suggested Department: "${department}"
        - Severity: "${severity}"
        - Ward: "${ward}"

        Please generate messages that reflect the severity and professional tone required for each audience.

        Return a JSON object matching this schema:
        {
          "notificationsSent": [
            {
              "recipient": string,
              "message": string,
              "channel": string
            }
          ]
        }
      `;

      const response = await generateContentWithFallback({
        contents: [{ text: prompt }],
        config: {
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              notificationsSent: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    recipient: { type: Type.STRING },
                    message: { type: Type.STRING },
                    channel: { type: Type.STRING }
                  },
                  required: ['recipient', 'message', 'channel']
                }
              }
            },
            required: ['notificationsSent']
          }
        }
      });

      if (response.text) {
        const result = JSON.parse(response.text.trim()) as NotificationAgentResult;
        return result;
      }
    } catch (err) {
      console.error('[Notification Agent] Gemini call failed, resorting to rule-based alerts:', err);
    }
  }

  // Fallback Alert Engine
  return {
    notificationsSent: [
      {
        recipient: 'Nearby Citizens',
        message: `📢 Neighbor Alert: A new "${severity}" severity issue regarding "${title}" has been registered in ${ward}. Crews are currently coordinating response.`,
        channel: 'SMS / App Push'
      },
      {
        recipient: 'Assigned Engineer',
        message: `🛠️ Dispatch: Please inspect and resolve "${title}" in ${ward} in compliance with ${department} SLA guidelines.`,
        channel: 'Field Service Dispatch Terminal'
      },
      {
        recipient: 'Department Supervisor',
        message: `📈 Operational Notice: High severity issue regarding "${title}" has been logged in ${ward} and routed to ${department}.`,
        channel: 'Supervisor Hub E-Mail'
      }
    ]
  };
}
