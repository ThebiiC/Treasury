import { html } from '../lib/html.js';

const button = (value, label, selected) =>
  html`<button type="button" data-value="${value}" aria-pressed="${String(value) === String(selected)}">${label}</button>`;

/** A switch between a few options. options is a list of [value, label]. */
export function toggle({ name, label, options, value }) {
  const index = options.findIndex(([option]) => option === value);
  return html`<div class="toggle" role="group" aria-label="${label}" data-control="${name}" style="--count:${options.length};--index:${index}">
    <span class="toggle-line"></span>${options.map(([option, text]) => button(option, text, value))}
  </div>`;
}

/** A row of choices, such as sizes. options is a list of values or [value, label] pairs. */
export function choices({ name, label, options, value }) {
  return html`<div class="choices" role="group" aria-label="${label}" data-control="${name}">
    ${options.map((option) => (Array.isArray(option) ? button(...option, value) : button(option, option, value)))}
  </div>`;
}

export const buyOrRent = (mode) =>
  toggle({ name: 'mode', label: 'Buy or rent', options: [['buy', 'Buy'], ['rent', 'Rent']], value: mode });

/** Calls onChange with the chosen value whenever a toggle or row of choices is used. */
export function onChoose(root, name, onChange) {
  const control = root.querySelector(`[data-control="${name}"]`);
  control.addEventListener('click', (event) => {
    const chosen = event.target.closest('button');
    if (!chosen) return;
    const buttons = [...control.querySelectorAll('button')];
    buttons.forEach((item) => item.setAttribute('aria-pressed', item === chosen));
    control.style.setProperty('--index', buttons.indexOf(chosen));
    control.dataset.used = '';
    onChange(chosen.dataset.value);
  });
}
