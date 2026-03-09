import { GoogleGenAI } from "@google/genai";

const ai = new GoogleGenAI({ apiKey: process.env.NEXT_PUBLIC_GEMINI_API_KEY! });

export async function analyzeScreenshot(base64Image: string) {
  const model = "gemini-3.1-pro-preview";
  
  const prompt = `
    Analyze this shipping/order screenshot and extract the following information in JSON format:
    {
      "trackingNumber": "string or null",
      "isDeliveredToWarehouse": boolean,
      "origin": "CHINA" | "UAE" | "OTHER" | null,
      "detectedAddress": "string"
    }

    Rules:
    1. Look for a tracking number (e.g., JTE..., 433...).
    2. Check if the delivery status is "Delivered" or "Signed".
    3. Determine the origin if possible (e.g., if it's a Shein order from China).
  `;

  const response = await ai.models.generateContent({
    model,
    contents: [
      {
        parts: [
          { text: prompt },
          {
            inlineData: {
              mimeType: "image/png",
              data: base64Image.split(",")[1] || base64Image,
            },
          },
        ],
      },
    ],
    config: {
      responseMimeType: "application/json",
    },
  });

  return JSON.parse(response.text || "{}");
}

export async function chatWithGemini(message: string, context: any, lang: 'en' | 'so') {
  const model = "gemini-3.1-pro-preview";
  
  const systemInstruction = `
    You are an AI assistant for Taabo Cargo. 
    Language: ${lang === 'so' ? 'Somali' : 'English'}.
    
    Context about Taabo Cargo:
    - Official Address: Mamzar, Gate No. 4, Al-Khaleej street Mamzar, Dubai, UAE. Najma Abdirashid 0634740882 TABO Cargo 509018708.
    - Pricing (UAE): $8/kg (Air), no tax.
    - Pricing (China): $11.5/kg (Air), no tax.
    - Delivery Times:
      - Dubai: 2-7 days (Air).
      - China: 10-15 days (Air).
      - China Sea: 20-45 days.
    
    Current Tracking Context: ${JSON.stringify(context)}
    
    Answer questions accurately based on this info. If the user asks about price or time, use the data above.
    If they ask about their specific parcel, refer to the provided context.
  `;

  const response = await ai.models.generateContent({
    model,
    contents: [{ parts: [{ text: message }] }],
    config: {
      systemInstruction,
    },
  });

  return response.text;
}
