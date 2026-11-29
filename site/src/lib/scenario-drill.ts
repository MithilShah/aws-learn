/**
 * Logic behind <ScenarioDrill>: exam-style scenario questions. Each question
 * has a short scenario, two to five options, exactly one correct option, and
 * an explanation for every option (why it's right, or why it's wrong). Pure
 * functions, so the browser script stays thin and the rules are unit-tested.
 *
 * Question sets live in lib/drills/ and are looked up by id, so any journey can
 * reuse the component with its own questions.
 */

export interface DrillOption {
  /** Stable id, unique within the question. */
  id: string;
  /** The option as the reader sees it. */
  text: string;
  /** Why this option is right or wrong. Shown after the reader answers. */
  explanation: string;
}

export interface DrillQuestion {
  /** Stable id, unique within the drill. */
  id: string;
  /** The scenario and the question being asked. */
  prompt: string;
  options: DrillOption[];
  /** The id of the one correct option. */
  answer: string;
}

export interface Drill {
  /** Lookup id used in MDX: <ScenarioDrill drill="…" />. */
  id: string;
  questions: DrillQuestion[];
}

export const MIN_OPTIONS = 2;
export const MAX_OPTIONS = 5;

/** Problems with a drill, as readable messages. An empty list means it's valid. */
export function validateDrill(drill: Drill): string[] {
  const errors: string[] = [];
  if (drill.questions.length === 0) errors.push(`${drill.id}: has no questions`);
  const qIds = new Set<string>();
  for (const q of drill.questions) {
    const where = `${drill.id}/${q.id}`;
    if (qIds.has(q.id)) errors.push(`${where}: duplicate question id`);
    qIds.add(q.id);
    if (!q.prompt.trim()) errors.push(`${where}: empty prompt`);
    if (q.options.length < MIN_OPTIONS || q.options.length > MAX_OPTIONS) {
      errors.push(`${where}: needs ${MIN_OPTIONS}-${MAX_OPTIONS} options, has ${q.options.length}`);
    }
    const oIds = new Set<string>();
    for (const o of q.options) {
      if (oIds.has(o.id)) errors.push(`${where}: duplicate option id "${o.id}"`);
      oIds.add(o.id);
      if (!o.text.trim()) errors.push(`${where}/${o.id}: empty text`);
      if (!o.explanation.trim()) errors.push(`${where}/${o.id}: empty explanation`);
    }
    if (!oIds.has(q.answer)) errors.push(`${where}: answer "${q.answer}" is not one of its options`);
  }
  return errors;
}

/** The letter shown before an option: 0 -> "A", 1 -> "B", … */
export function optionLetter(index: number): string {
  return String.fromCharCode(65 + index);
}

/** The reader's answers: question id -> chosen option id (or none yet). */
export type DrillAnswers = Record<string, string | undefined>;

export interface DrillScore {
  correct: number;
  answered: number;
  total: number;
  /** True once every question is answered. */
  finished: boolean;
}

/** Score answers against the correct option ids (question id -> answer id). */
export function scoreDrill(answerKey: Record<string, string>, answers: DrillAnswers): DrillScore {
  const ids = Object.keys(answerKey);
  let correct = 0;
  let answered = 0;
  for (const id of ids) {
    const choice = answers[id];
    if (choice === undefined) continue;
    answered++;
    if (choice === answerKey[id]) correct++;
  }
  return { correct, answered, total: ids.length, finished: answered === ids.length };
}

/** Summary for the live region, e.g. "2 of 3 answered, 1 correct." */
export function drillScoreText({ correct, answered, total, finished }: DrillScore): string {
  return finished
    ? `Finished: ${correct} of ${total} correct.`
    : `${answered} of ${total} answered, ${correct} correct.`;
}

/** The per-question result line shown after the reader answers. */
export function resultText(chosenLetter: string, correctLetter: string): string {
  return chosenLetter === correctLetter
    ? `You chose ${chosenLetter}. Correct.`
    : `You chose ${chosenLetter}. The correct answer is ${correctLetter}.`;
}
