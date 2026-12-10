import {GoogleGenAI} from '@google/genai';

// Read the Gemini API key from the environment variables.
const GEMINI_API_KEY = process.env.GEMINI_API_KEY;

// Create the Gemini client that will make AI requests.
const ai = new GoogleGenAI({apiKey: GEMINI_API_KEY});

// Send text to Gemini and return the generated answer.
export async function analyzeContent(content) {
  const response = await ai.models.generateContent({
    model: 'gemini-3.5-flash-lite',
    contents: content
  });
  console.log(response.text);

return response.text;
}
