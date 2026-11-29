/**
 * Makes <ScenarioDrill> interactive. Each option becomes a button; choosing one
 * answers the question (one answer per question, like the exam), marks the
 * chosen and correct options in text and color, reveals every option's
 * explanation, and updates the live score. "Start over" clears every answer.
 * Without this script the component shows the full answer key instead.
 *
 * The answer key is read from the server-rendered markup (data-answer), so the
 * script works for any drill without importing its data. Scoring is the pure
 * scoreDrill() from lib/scenario-drill.
 */
import { drillScoreText, resultText, scoreDrill, type DrillAnswers } from '../lib/scenario-drill';

function enhance(root: HTMLElement): void {
  const footer = root.querySelector<HTMLElement>('[data-drill-footer]');
  const scoreEl = root.querySelector<HTMLElement>('[data-drill-score]');
  const reset = root.querySelector<HTMLButtonElement>('[data-drill-reset]');
  if (!footer || !scoreEl || !reset) return;

  const answerKey: Record<string, string> = {};
  const answers: DrillAnswers = {};
  const questions = Array.from(root.querySelectorAll<HTMLElement>('[data-drill-q]'));

  const clearQuestion = (qEl: HTMLElement): void => {
    qEl.classList.remove('is-answered', 'is-correct', 'is-wrong');
    qEl.querySelectorAll('.drill-chosen-tag').forEach((t) => t.remove());
    qEl.querySelectorAll<HTMLElement>('[data-drill-option]').forEach((o) => o.classList.remove('is-chosen'));
    qEl.querySelectorAll<HTMLButtonElement>('.drill-choice').forEach((b) => {
      b.removeAttribute('aria-disabled');
      b.setAttribute('aria-pressed', 'false');
    });
    const result = qEl.querySelector<HTMLElement>('[data-drill-result]');
    if (result) {
      result.hidden = true;
      result.textContent = '';
    }
  };

  questions.forEach((qEl, qi) => {
    const qId = String(qi);
    const answer = qEl.dataset.answer ?? '';
    const answerLetter = qEl.dataset.answerLetter ?? '';
    answerKey[qId] = answer;
    const result = qEl.querySelector<HTMLElement>('[data-drill-result]');

    qEl.querySelectorAll<HTMLElement>('[data-drill-option]').forEach((optEl) => {
      const text = optEl.querySelector<HTMLElement>('[data-drill-text]');
      if (!text) return;
      // Turn the static option text into a button holding the same content.
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'drill-choice';
      btn.setAttribute('aria-pressed', 'false');
      while (text.firstChild) btn.appendChild(text.firstChild);
      text.replaceWith(btn);

      btn.addEventListener('click', () => {
        if (answers[qId] !== undefined) return; // one answer per question
        const choice = optEl.dataset.drillOption ?? '';
        answers[qId] = choice;
        optEl.classList.add('is-chosen');
        btn.setAttribute('aria-pressed', 'true');
        const tag = document.createElement('span');
        tag.className = 'drill-chosen-tag';
        tag.textContent = 'Your answer';
        btn.appendChild(tag);
        qEl.querySelectorAll<HTMLButtonElement>('.drill-choice').forEach((b) => b.setAttribute('aria-disabled', 'true'));

        const correct = choice === answer;
        qEl.classList.add('is-answered');
        qEl.classList.toggle('is-correct', correct);
        qEl.classList.toggle('is-wrong', !correct);
        if (result) {
          result.hidden = false;
          result.textContent = resultText(optEl.dataset.letter ?? '', answerLetter);
        }
        update(correct ? 'Correct.' : `Incorrect. The answer is ${answerLetter}.`);
      });
    });
  });

  function update(prefix: string): void {
    const s = scoreDrill(answerKey, answers);
    footer!.hidden = s.answered === 0;
    scoreEl!.textContent = s.answered === 0 ? '' : `${prefix} ${drillScoreText(s)}`.trim();
  }

  reset.addEventListener('click', () => {
    for (const k of Object.keys(answers)) delete answers[k];
    questions.forEach(clearQuestion);
    update('');
    questions[0]?.querySelector<HTMLButtonElement>('.drill-choice')?.focus();
  });

  root.classList.add('is-enhanced');
}

document.querySelectorAll<HTMLElement>('[data-scenario-drill]').forEach(enhance);
