import { Question } from "../types";

export function searchQuestions(
  questions: Question[],
  keyword: string,
  exam?: string,
  year?: number,
  limit: number = 5
): Question[] {

  const normalizedQuery = keyword
    .toLowerCase()
    .replace(/[^\w\s\u0980-\u09FF]/g, "")
    .trim();

  const tokens = normalizedQuery.split(/\s+/);

  const results = questions
    .map((q) => {

      // Hard filters first
      if (exam && q.exam.toLowerCase() !== exam.toLowerCase()) {
        return null;
      }

      if (year && q.year !== year) {
        return null;
      }

      let score = 0;

      const questionEn = q.question_en.toLowerCase();
      const questionAs = q.question_as?.toLowerCase() || "";
      const subject = q.subject.toLowerCase();

      const optionsEn = q.options_en.map(o => o.toLowerCase());
      const optionsAs = q.options_as?.map(o => o.toLowerCase()) || [];

      // Exact phrase boost
      if (questionEn.includes(normalizedQuery)) score += 10;
      if (questionAs.includes(normalizedQuery)) score += 10;

      for (const token of tokens) {

        // Question match
        if (questionEn.includes(token)) score += 3;
        if (questionAs.includes(token)) score += 3;

        // Subject boost
        if (subject.includes(token)) score += 6;

        // Option match
        if (optionsEn.some(opt => opt.includes(token))) score += 2;
        if (optionsAs.some(opt => opt.includes(token))) score += 2;
      }

      return score > 0 ? { question: q, score } : null;
    })
    .filter(Boolean)
    .sort((a, b) => (b!.score - a!.score))
    .slice(0, limit)
    .map(item => item!.question);

  return results;
}