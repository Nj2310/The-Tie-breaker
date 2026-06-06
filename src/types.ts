export interface DecisionOption {
  id: string;
  name: string;
  description?: string;
}

export interface DecisionInput {
  topic: string;
  context?: string;
  options: DecisionOption[];
  framework: 'comprehensive' | 'pros_cons' | 'swot' | 'comparison';
  vibe: 'analyst' | 'devils_advocate' | 'maverick' | 'empathetic';
}

export interface Scorecard {
  factor: string;
  value: number; // 1 to 10
}

export interface OptionAnalysis {
  optionId: string;
  optionName: string;
  pros: string[];
  cons: string[];
  scorecard: Scorecard[];
}

export interface SWOTAnalysis {
  strengths: string[];
  weaknesses: string[];
  opportunities: string[];
  threats: string[];
}

export interface MatrixRow {
  criterion: string;
  ratings: Record<string, string>; // Maps optionId or Name to text explanation
}

export interface TradeOff {
  ifYouChoose: string;
  thenYouGain: string;
  butYouSacrifice: string;
}

export interface Recommendation {
  recommendedOptionName: string;
  confidence: number; // 0 to 100
  summaryReasoning: string;
  primaryDriver: string;
}

export interface DecisionAnalysis {
  analysisTitle: string;
  recommendation: Recommendation;
  optionsAnalysis: OptionAnalysis[];
  swot?: SWOTAnalysis;
  comparisonMatrix?: MatrixRow[];
  tradeOffs: TradeOff[];
  reflectiveQuestions: string[];
}

export interface SavedDecision {
  id: string;
  timestamp: string;
  input: DecisionInput;
  analysis: DecisionAnalysis;
}
