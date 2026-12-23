import { html } from '../lib/html.js';
import { formatDate, formatMonth, localDate, monthDates } from '../shared/slots.js';

const arrow = (step, label, path) => html`
  <button type="button" data-step="${step}" aria-label="${label}"><svg viewBox="0 0 16 16" aria-hidden="true"><path d="${path}"/></svg></button>`;

export const monthCalendar = (label) => html`
  <div class="month" role="group" aria-label="${label}" data-month>
    <div class="month-head">
      <span data-month-name aria-live="polite"></span>
      ${arrow(-1, 'Previous month', 'M10 3L5 8l5 5')}
      ${arrow(1, 'Next month', 'M6 3l5 5-5 5')}
    </div>
    <div class="month-days" aria-hidden="true">${['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((day) => html`<span>${day}</span>`)}</div>
    <div class="month-dates" data-dates></div>
  </div>`;

/**
 * Runs a month calendar between two dates (YYYY-MM-DD).
 * describe(date) returns { note, count, full } for a day that can be chosen, or null.
 * Returns { select }, which marks a date and shows its month. select(null) clears the choice.
 */
export function startMonthCalendar(root, { first, last, describe, onPick }) {
  const name = root.querySelector('[data-month-name]');
  const dates = root.querySelector('[data-dates]');
  const steps = [...root.querySelectorAll('[data-step]')];
  let month = first.slice(0, 7);
  let selected = null;

  function dayButton(date) {
    const details = date >= first && date <= last ? describe(date) : null;
    const isToday = date === localDate();
    const label = [formatDate(date), isToday && 'today', details?.note].filter(Boolean).join(', ');
    return html`<button type="button" data-date="${date}" aria-label="${label}" aria-pressed="${String(date === selected)}"
      class="${[details?.full && 'is-full', isToday && 'is-today'].filter(Boolean).join(' ')}" ${!details && html`disabled`}>${Number(date.slice(8))}${details?.count && html`<i>${details.count}</i>`}</button>`;
  }

  function draw() {
    const { blanks, days } = monthDates(month);
    name.textContent = formatMonth(month);
    dates.innerHTML = html`${Array.from({ length: blanks }, () => html`<span></span>`)}${days.map(dayButton)}`;
    steps[0].disabled = month <= first.slice(0, 7);
    steps[1].disabled = month >= last.slice(0, 7);
  }

  function select(date) {
    selected = date;
    if (date) month = date.slice(0, 7);
    draw();
  }

  steps.forEach((button) => button.addEventListener('click', () => {
    const [year, number] = month.split('-').map(Number);
    month = new Date(Date.UTC(year, number - 1 + Number(button.dataset.step))).toISOString().slice(0, 7);
    draw();
  }));
  dates.addEventListener('click', (event) => {
    const chosen = event.target.closest('[data-date]');
    if (!chosen) return;
    selected = chosen.dataset.date;
    dates.querySelectorAll('button').forEach((button) => button.setAttribute('aria-pressed', button === chosen));
    onPick(selected);
  });

  draw();
  return { select };
}
