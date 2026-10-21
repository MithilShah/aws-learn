/**
 * Logic behind <StreamSorter>: a click-to-assign exercise where the reader
 * decides which approach fits a workload — Kinesis Data Streams (build custom
 * real-time consumers), Amazon Data Firehose (hands-off managed delivery to a
 * destination), or a plain batch job (no streaming at all). Pure functions, so
 * the browser script stays thin and the scoring is unit-tested.
 *
 * This mirrors lib/analytics-sorter and lib/storage-sorter; it is kept
 * separate so the other journeys' sorters are untouched.
 */

export type StreamId = 'streams' | 'firehose' | 'batch';

/** A workload the reader assigns to an approach. */
export interface StreamQuestion {
  id: string;
  /** The workload description. */
  prompt: string;
  /** The approach that fits it. */
  answer: StreamId;
  /** Why — shown after the reader assigns the question. */
  because: string;
}

/** The reader's current assignments: question id -> chosen approach (or none). */
export type Assignments = Record<string, StreamId | undefined>;

/** Whether a single assignment is correct. Unassigned is never correct. */
export function isCorrect(question: StreamQuestion, choice: StreamId | undefined): boolean {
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
export function score(questions: readonly StreamQuestion[], assignments: Assignments): Score {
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
