
import { GoogleGenAI, Type } from "@google/genai";
import { PatientData, AssessmentResult, RiskLevel, RegionalStats } from "../types";

const getAI = () => new GoogleGenAI({ apiKey: process.env.API_KEY || '' });

const cleanJSON = (text: string) => {
  return text.replace(/```json/g, '').replace(/```/g, '').trim();
};

export const performRiskAssessment = async (
  data: PatientData, 
  regionalIntel: RegionalStats,
  useThinking: boolean = false
): Promise<AssessmentResult> => {
  const ai = getAI();
  // Primary model with reasoning capabilities
  const primaryModel = 'gemini-3-pro-preview';
  
  const textPrompt = `
    TASK: Provide a clinical-style early risk assessment for a frontline worker in ${data.region}.
    
    PATIENT PROFILE:
    - Age: ${data.age} | Gender: ${data.gender}
    - Reported/Detected Symptoms: ${data.symptoms.join(', ') || 'None reported'}
    - Vitals: Temp ${data.vitals.temperature}°C, Pulse ${data.vitals.pulse}bpm, O2 ${data.vitals.oxygen}%
    - Context/Narrative: ${data.narrative || 'N/A'}
    
    DATASET CONTEXT (Sourced from ${regionalIntel.source}):
    - Prevalent conditions: ${regionalIntel.prevalentConditions.join(', ')}
    - Active Outbreaks: ${regionalIntel.outbreakAlerts.join(', ') || 'None reported'}
    
    INSTRUCTIONS:
    1. Cross-reference data with regional dataset context.
    2. Determine RiskLevel: 'Low Risk', 'Medium Risk', or 'High Risk'.
    3. If the patient has no significant symptoms and vitals are stable, you MUST categorize them as 'Low Risk' and state clearly in the recommendation that they appear "Perfectly Healthy".
    4. Provide 'regionalContextNote' and 'recommendation'.
    5. Output exactly in JSON format.
  `;

  const contents: any[] = [{ text: textPrompt }];
  if (data.imageData) {
    contents.push({
      inlineData: {
        mimeType: 'image/jpeg',
        data: data.imageData.split(',')[1]
      }
    });
  }

  const schema = {
    type: Type.OBJECT,
    properties: {
      riskLevel: { type: Type.STRING },
      confidenceScore: { type: Type.NUMBER },
      likelyConditions: { type: Type.ARRAY, items: { type: Type.STRING } },
      recommendation: { type: Type.STRING },
      contributingFactors: { type: Type.ARRAY, items: { type: Type.STRING } },
      visualObservations: { type: Type.STRING },
      regionalContextNote: { type: Type.STRING },
      disclaimer: { type: Type.STRING }
    },
    required: ["riskLevel", "confidenceScore", "likelyConditions", "recommendation", "contributingFactors", "disclaimer"]
  };

  try {
    const response = await ai.models.generateContent({
      model: primaryModel,
      contents: { parts: contents },
      config: {
        responseMimeType: "application/json",
        thinkingConfig: useThinking ? { thinkingBudget: 2048 } : undefined, // Reduced budget for reliability
        responseSchema: schema
      }
    });

    const rawText = response.text || '{}';
    return JSON.parse(cleanJSON(rawText)) as AssessmentResult;

  } catch (error) {
    console.warn("Primary AI Assessment failed, attempting fallback...", error);
    
    // Fallback model - Faster, no thinking, higher reliability for formatting
    try {
      const fallbackResponse = await ai.models.generateContent({
        model: 'gemini-2.5-flash',
        contents: { parts: contents },
        config: {
          responseMimeType: "application/json",
          responseSchema: schema
        }
      });
      
      const rawText = fallbackResponse.text || '{}';
      return JSON.parse(cleanJSON(rawText)) as AssessmentResult;
    } catch (fallbackError) {
      console.error("Critical Failure in Risk Assessment", fallbackError);
      throw fallbackError;
    }
  }
};

export const analyzeFacialDistress = async (imageData: string): Promise<string[]> => {
  const ai = getAI();
  const prompt = `Analyze this patient's face for clinical distress or visual symptoms. 
  Check for: FEVER (redness, sweating), SHORTNESS OF BREATH (labored expression, flaring nostrils), SKIN RASH, BLURRED VISION (eye clouding), NAUSEA (pale/greenish tint), DIZZINESS, SEVERE HEADACHE (strained expression).
  
  Return ONLY a comma-separated list of symptoms from the following list that match the visual evidence: 
  Fever, Shortness of Breath, Chest Pain, Persistent Cough, Joint Pain, Skin Rash, Blurred Vision, Frequent Urination, Nausea, Night Sweats, Weight Loss, Dizziness, Severe Headache, Abdominal Pain.
  
  If the face looks normal, clear, and without distress, return "None".`;

  try {
    // Use Flash for faster vision processing
    const response = await ai.models.generateContent({
      model: 'gemini-3-flash-preview', 
      contents: {
        parts: [
          { inlineData: { data: imageData.split(',')[1], mimeType: 'image/jpeg' } },
          { text: prompt }
        ]
      }
    });

    const text = response.text || "";
    if (text.toLowerCase().includes('none') || text.trim() === "") return [];
    
    return text.split(',')
      .map(s => s.trim())
      .filter(s => s.length > 0);
  } catch (e) {
    console.error("Facial analysis failed", e);
    return []; // Fail gracefully with no symptoms detected
  }
};

export const chatWithAssistant = async (history: {role: string, parts: {text: string}[]}[], message: string) => {
  const ai = getAI();
  const response = await ai.models.generateContent({
    model: 'gemini-3-pro-preview',
    contents: [...history, { role: 'user', parts: [{ text: message }] }]
  });
  return response.text;
};

export const editMedicalImage = async (base64Image: string, prompt: string) => {
  const ai = getAI();
  const response = await ai.models.generateContent({
    model: 'gemini-2.5-flash-image',
    contents: {
      parts: [
        { inlineData: { data: base64Image.split(',')[1], mimeType: 'image/jpeg' } },
        { text: `As a clinical tool, refine this medical image: ${prompt}. Focus on clarity and diagnostic visibility.` }
      ]
    }
  });
  
  for (const part of response.candidates[0].content.parts) {
    if (part.inlineData) return `data:image/png;base64,${part.inlineData.data}`;
  }
  return null;
};

export const generateProgressionVideo = async (base64Image: string, prompt: string) => {
  const ai = getAI();
  let operation = await ai.models.generateVideos({
    model: 'veo-3.1-fast-generate-preview',
    prompt: `Animate this clinical image to show: ${prompt}. Use a clean, educational, and ethical medical visualization style.`,
    image: {
      imageBytes: base64Image.split(',')[1],
      mimeType: 'image/jpeg',
    },
    config: {
      numberOfVideos: 1,
      resolution: '720p',
      aspectRatio: '16:9'
    }
  });

  while (!operation.done) {
    await new Promise(resolve => setTimeout(resolve, 10000));
    operation = await ai.operations.getVideosOperation({ operation: operation });
  }

  const downloadLink = operation.response?.generatedVideos?.[0]?.video?.uri;
  const response = await fetch(`${downloadLink}&key=${process.env.API_KEY}`);
  const blob = await response.blob();
  return URL.createObjectURL(blob);
};

export const findNearbyProviders = async (lat: number, lng: number) => {
  const ai = getAI();
  
  try {
    // Attempt 1: Google Maps Grounding (Gemini 2.5 Flash)
    // This requires specific API Permissions on the project.
    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: 'Locate 4-5 general practitioners, clinics, or hospitals nearby. For each, provide the Name and a very brief status summary (e.g. "Open", "High Rating").',
      config: {
        tools: [{ googleMaps: {} }],
        toolConfig: {
          retrievalConfig: {
            latLng: { latitude: lat, longitude: lng }
          }
        }
      }
    });
    
    const chunks = response.candidates?.[0]?.groundingMetadata?.groundingChunks || [];
    const text = response.text;
    
    return { text, chunks, type: 'maps' };

  } catch (error) {
    console.warn("Maps grounding failed (likely permission denied), falling back to Search Grounding.", error);
    
    // Attempt 2: Google Search Grounding (Gemini 3 Flash Preview)
    // This is a robust fallback if Maps API is not enabled.
    try {
      const response = await ai.models.generateContent({
        model: 'gemini-3-flash-preview',
        contents: `Find 4-5 general practitioners, clinics, or hospitals near latitude ${lat}, longitude ${lng}. Provide Name and status.`,
        config: {
          tools: [{ googleSearch: {} }]
        }
      });
      
      const chunks = response.candidates?.[0]?.groundingMetadata?.groundingChunks || [];
      const text = response.text;
      
      return { text, chunks, type: 'web' };
    } catch (fallbackError) {
      console.error("Provider lookup failed completely", fallbackError);
      throw new Error("Unable to retrieve provider data. Please try a different region or check connection.");
    }
  }
};
