
export enum Gender {
  MALE = 'Male',
  FEMALE = 'Female',
  OTHER = 'Other'
}

export enum RiskLevel {
  LOW = 'Low Risk',
  MEDIUM = 'Medium Risk',
  HIGH = 'High Risk'
}

export interface RegionalStats {
  prevalentConditions: string[];
  outbreakAlerts: string[];
  lastUpdated: string;
  source: string;
}

export interface PatientCase {
  id: string;
  timestamp: Date;
  data: PatientData;
  assessment?: AssessmentResult;
  status: 'pending' | 'reviewed' | 'consulting';
}

export interface PatientData {
  age: number;
  gender: Gender;
  region: string;
  language: string;
  symptoms: string[];
  duration: string;
  narrative?: string;
  vitals: {
    temperature: number;
    pulse: number;
    oxygen: number;
    fatigue: boolean;
    cough: boolean;
    headache: boolean;
  };
  imageData?: string; // base64 string
}

export interface AssessmentResult {
  riskLevel: RiskLevel;
  confidenceScore: number;
  likelyConditions: string[];
  recommendation: string;
  contributingFactors: string[];
  visualObservations?: string;
  regionalContextNote?: string;
  disclaimer: string;
  thinkingProcess?: string;
}

export interface ChatMessage {
  role: 'user' | 'model';
  text: string;
}

export const SYMPTOMS_LIST = [
  "Fever", "Shortness of Breath", "Chest Pain", "Persistent Cough", 
  "Joint Pain", "Skin Rash", "Blurred Vision", "Frequent Urination",
  "Nausea", "Night Sweats", "Weight Loss", "Dizziness", "Severe Headache", "Abdominal Pain"
];
