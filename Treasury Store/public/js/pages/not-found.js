import { html } from '../lib/html.js';
import { paths } from '../shared/routes.js';

export function notFoundPage() {
  return {
    title: 'Page not found',
    content: html`
      <section class="message">
        <h1>This page is not here</h1>
        <p>The address may have changed, or the gown may no longer be in the store.</p>
        <a class="button button-green" href="${paths.gowns}">Explore gowns</a>
      </section>`,
  };
}
