export type AtsPriority = 'high' | 'medium' | 'low';

export type AtsGrade = 'A+' | 'A' | 'A-' | 'B+' | 'B' | 'B-' | 'C+' | 'C' | 'C-' | 'D' | 'F';

export interface AtsSuggestion {
  priority: AtsPriority;
  category: string;
  message: string;
}

export interface AtsReport {
  score: number;          // 0-100
  grade: AtsGrade;
  summary: string;
  matched_keywords: string[];
  missing_keywords: string[];
  suggestions: AtsSuggestion[];
}
