/**
 * Logic behind <AnalyticsSorter>: a click-to-assign exercise where the reader
 * decides which AWS analytics service — Amazon Athena, Amazon Redshift or
 * Amazon EMR — fits each workload. Pure functions, so the browser script
 * stays thin and the scoring is unit-tested.
 *
 * This mirrors lib/service-sorter and lib/storage-sorter but for the analytics
 * comparison; it is kept separate so the Config and S3 journeys' sorters are
 * untouched. The answers follow the "When should I use Athena?" guidance.
 */

export type AnalyticsId = 'athena' | 'redshift' | 'emr';

/** A workload the reader assigns to an analytics service. */
export interface AnalyticsQuestion {
  id: string;
  /** The workload description, e.g. "A one-off SQL query over logs in S3." */
  prompt: string;
  /** The service that fits it. */
  answer: AnalyticsId;
  /** Why — shown after the reader assigns the question. */
  because: string;
}

/** The reader's current assignments: question id -> chosen service (or none). */
export type Assignments = Record<string, AnalyticsId | undefined>;

/** Whether a single assignment is correct. Unassigned is never correct. */
export function isCorrect(question: AnalyticsQuestion, choice: AnalyticsId | undefined): boolean {
  return choice !== undefined && choice === question.answer;
}

export interface Score {
  correct: number;
  answered: number;
  total: number;
  /** True only when every question is assigned and every assignment is right. */
  allCorrect: boolean;
}

/** Score a set of assignments against the questions. */
export function score(questions: readonly AnalyticsQuestion[], assignments: Assignments): Score {
  let correct = 0;
  let answered = 0;
  for (const q of questions) {
    const choice = assignments[q.id];
    if (choice !== undefined) answered++;
    if (isCorrect(q, choice)) correct++;
  }
  return {
    correct,
    answered,
    total: questions.length,
    allCorrect: correct === questions.length,
  };
}

/** Short "N of M correct" summary for the UI and the live region. */
export function scoreText({ correct, total }: Score): string {
  return `${correct} of ${total} correct`;
}
