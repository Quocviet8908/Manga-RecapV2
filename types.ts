export type ModelId = 'gemini-2.5-flash' | 'gemini-3-pro-preview';

export interface Character {
  id: string;
  name: string; // e.g. "Boy A", "Teacher", "Yuichi"
  description: string; // e.g. "Black hair, glasses, school uniform"
  role?: string; // e.g. "Protagonist", "Extra"
  gender?: 'Male' | 'Female' | 'Unknown'; // Inferred gender for pronouns
  customName?: string; // User-defined official name
}

export interface PanelData {
  panelIndex: number;
  extractedText: string;
  translatedText: string;
  visualDescription: string;
  speaker: string; // specific speaker identification
}

export interface PageAnalysis {
  id: string;
  fileName: string;
  imageBase64: string;
  panels: PanelData[];
  pageCommentary?: string; // Whole-page summary
  detectedCharacters?: Character[]; // Structured list of characters found in this page
  status: 'pending' | 'analyzing' | 'done' | 'error';
  retryCount: number; // Track automatic retries (max 3)
  
  // Script generation fields
  script?: string;
  scriptStatus?: 'idle' | 'generating' | 'done' | 'error';
}

export interface ScriptResultData {
  pageId: string;
  script: string;
}

export interface ProjectState {
  pages: PageAnalysis[];
}