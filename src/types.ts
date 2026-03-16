export interface Question {
  id: string;
  exam: string;
  year: number;
  subject: string;

  question_en: string;
  question_as: string;

  options_en: string[];
  options_as: string[];

  correct_index: number;

  explanation_en: string;
  explanation_as: string;

  // 🔹 Metadata Fields
  verified: boolean;
  source: string;
  type: "PYQ";       // keeps it strict
  set: string;
}