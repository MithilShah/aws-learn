/**
 * Makes <AnalyticsSorter> interactive: each workload gets three buttons
 * (Amazon Athena, Amazon Redshift, Amazon EMR). Choosing one marks the
 * workload right or wrong, reveals the explanation, and updates the running
 * score. Without this script the component shows a full answer key instead.
 *
 * Scoring is the pure score() from lib/analytics-sorter, so the buttons and
 * the tally always agree.
 */
import { score, scoreText, type Assignments, type AnalyticsId } from '../lib/analytics-sorter';
import { questions } from '../lib/analytics-sorter-data';

function enhance(root: HTMLElement): void {
  const scoreEl = root.querySelector<HTMLElement>('[data-sorter-score]');
  if (!scoreEl) return;
  const assignments: Assignments = {};

  const qEls = Array.from(root.querySelectorAll<HTMLElement>('[data-sorter-q]'));
  qEls.forEach((qEl, index) => {
    const question = questions[index];
    if (!question) return;
    const choices = qEl.querySelector<HTMLElement>('[data-sorter-choices]');
    const buttons = Array.from(qEl.querySelectorAll<HTMLButtonElement>('[data-sorter-choice]'));
    if (!choices) return;
    choices.hidden = false;

    buttons.forEach((btn) => {
      btn.addEventListener('click', () => {
        const choice = btn.dataset.sorterChoice as AnalyticsId;
        assignments[question.id] = choice;
        buttons.forEach((b) => b.setAttribute('aria-pressed', String(b === btn)));

        const correct = choice === question.answer;
        qEl.classList.add('is-answered');
        qEl.classList.toggle('is-correct', correct);
        qEl.classList.toggle('is-wrong', !correct);
        update();
      });
    });
  });

  function update(): void {
    const s = score(questions, assignments);
    scoreEl!.hidden = false;
    scoreEl!.textContent = s.allCorrect
      ? `${scoreText(s)} — every workload placed correctly.`
      : scoreText(s);
  }

  root.classList.add('is-enhanced');
}

document.querySelectorAll<HTMLElement>('[data-analytics-sorter]').forEach(enhance);
