import { describe, expect, it } from 'vitest';
import { drills, getDrill } from '../src/lib/drills';
import {
  drillScoreText,
  optionLetter,
  resultText,
  scoreDrill,
  validateDrill,
  type Drill,
} from '../src/lib/scenario-drill';

const valid: Drill = {
  id: 't',
  questions: [
    {
      id: 'q1',
      prompt: 'Pick one.',
      options: [
        { id: 'a', text: 'A', explanation: 'Why A.' },
        { id: 'b', text: 'B', explanation: 'Why B.' },
      ],
      answer: 'b',
    },
  ],
};

const withQuestion = (patch: Partial<Drill['questions'][number]>): Drill => ({
  ...valid,
  questions: [{ ...valid.questions[0], ...patch }],
});

describe('validateDrill', () => {
  it('accepts a well-formed drill', () => {
    expect(validateDrill(valid)).toEqual([]);
  });

  it('rejects a drill with no questions', () => {
    expect(validateDrill({ id: 't', questions: [] })).toEqual(['t: has no questions']);
  });

  it('rejects an answer that is not one of the options', () => {
    expect(validateDrill(withQuestion({ answer: 'z' }))).toEqual(['t/q1: answer "z" is not one of its options']);
  });

  it('rejects too few or too many options', () => {
    const one = withQuestion({ options: [{ id: 'a', text: 'A', explanation: 'x' }], answer: 'a' });
    expect(validateDrill(one)[0]).toMatch(/needs 2-5 options, has 1/);
    const six = withQuestion({
      options: ['a', 'b', 'c', 'd', 'e', 'f'].map((id) => ({ id, text: id, explanation: 'x' })),
      answer: 'a',
    });
    expect(validateDrill(six)[0]).toMatch(/needs 2-5 options, has 6/);
  });

  it('rejects a missing explanation and duplicate option ids', () => {
    const bad = withQuestion({
      options: [
        { id: 'a', text: 'A', explanation: ' ' },
        { id: 'a', text: 'B', explanation: 'Why.' },
      ],
      answer: 'a',
    });
    expect(validateDrill(bad)).toEqual(['t/q1/a: empty explanation', 't/q1: duplicate option id "a"']);
  });

  it('rejects duplicate question ids', () => {
    const dup: Drill = { id: 't', questions: [valid.questions[0], valid.questions[0]] };
    expect(validateDrill(dup)).toContain('t/q1: duplicate question id');
  });
});

describe('optionLetter and resultText', () => {
  it('letters options A, B, C…', () => {
    expect([0, 1, 2, 4].map(optionLetter)).toEqual(['A', 'B', 'C', 'E']);
  });

  it('says whether the chosen letter is right, and names the right one if not', () => {
    expect(resultText('B', 'B')).toBe('You chose B. Correct.');
    expect(resultText('A', 'C')).toBe('You chose A. The correct answer is C.');
  });
});

describe('scoreDrill', () => {
  const key = { q1: 'a', q2: 'b', q3: 'c' };

  it('counts answered and correct, and finishes only when all are answered', () => {
    expect(scoreDrill(key, {})).toEqual({ correct: 0, answered: 0, total: 3, finished: false });
    expect(scoreDrill(key, { q1: 'a', q2: 'x' })).toEqual({ correct: 1, answered: 2, total: 3, finished: false });
    expect(scoreDrill(key, { q1: 'a', q2: 'b', q3: 'x' })).toEqual({ correct: 2, answered: 3, total: 3, finished: true });
  });

  it('ignores answers to questions that are not in the key', () => {
    expect(scoreDrill(key, { other: 'a' }).answered).toBe(0);
  });

  it('summarises progress, then the final score', () => {
    expect(drillScoreText({ correct: 1, answered: 2, total: 3, finished: false })).toBe('2 of 3 answered, 1 correct.');
    expect(drillScoreText({ correct: 2, answered: 3, total: 3, finished: true })).toBe('Finished: 2 of 3 correct.');
  });
});

describe('registered drills', () => {
  it('are all valid', () => {
    for (const d of drills) expect(validateDrill(d), d.id).toEqual([]);
  });

  it('have unique ids and can be looked up', () => {
    expect(new Set(drills.map((d) => d.id)).size).toBe(drills.length);
    for (const d of drills) expect(getDrill(d.id)).toBe(d);
    expect(getDrill('no-such-drill')).toBeUndefined();
  });
});
