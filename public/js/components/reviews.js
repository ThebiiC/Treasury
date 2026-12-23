import { html } from '../lib/html.js';

export const clientReviews = (reviews) => reviews.length > 0 && html`
  <section class="section reviews">
    <h2>From our clients</h2>
    <div class="review-list">${reviews.slice(0, 3).map(({ quote, name, occasion }) => html`
      <figure><blockquote>${quote}</blockquote><figcaption>${[name, occasion].filter(Boolean).join(', ')}</figcaption></figure>`)}</div>
  </section>`;
