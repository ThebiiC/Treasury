import { clip, startClip } from '../components/clip.js';
import { gownCard } from '../components/gown.js';
import { clientReviews } from '../components/reviews.js';
import { html } from '../lib/html.js';
import { state } from '../lib/state.js';
import { colours, gowns, occasions } from '../shared/catalogue.js';
import { reviews } from '../shared/reviews.js';
import { paths } from '../shared/routes.js';

const filterLink = (name, value) => `${paths.gowns}?${new URLSearchParams({ [name]: value })}`;

/** Colours with at least one gown, so no link leads to an empty rail. */
const availableColours = Object.entries(colours).filter(([name]) => gowns.some((gown) => gown.colour === name));

const hero = () => html`
  <section class="hero">
    <div class="hero-copy">
      <h1>Evening gowns to buy or rent</h1>
      <p>Mihlali Ndamase founded Treasury with her mother, a designer. Try your gown on with us in Sandton.</p>
      <a class="button button-green" href="${paths.gowns}">Explore gowns</a>
    </div>
    <figure class="frame"><img src="/assets/home.jpg" alt="Champagne crystal gown with feathers, worn in the Treasury salon"></figure>
  </section>`;

const onTheRail = () => html`
  <section class="section">
    <div class="section-head"><h2>On the rail</h2><a class="link" href="${paths.gowns}">See all gowns</a></div>
    <div class="rail">${gowns.slice(0, 4).map((gown) => gownCard(gown, state.mode))}</div>
  </section>`;

const rental = () => html`
  <section class="rental">
    <h2>Rent a gown for your event</h2>
    <div class="rental-copy">
      <p>Choose Rent on any gown, give us your event date and book a fitting. We confirm the deposit and terms before you pay.</p>
      <div class="rental-links">
        <a class="button button-cream" href="${paths.gowns}?mode=rent">See gowns to rent</a>
        <button class="link" data-dialog="rental-terms">View rental terms</button>
      </div>
    </div>
  </section>`;

const legacy = () => html`
  <section class="section legacy">
    <div class="legacy-copy">
      <h2>Founded by a mother and daughter</h2>
      <p>Mihlali founded Treasury with her mother, a designer. An eye for cut and handwork runs through everything on the rail.</p>
      <p>We source internationally, including textiles from Istanbul, then help you find the silhouette and drape that suit your body.</p>
    </div>
    <figure class="frame"><img src="/assets/hangers.jpg" alt="Close view of a crystal collar on a Treasury hanger"></figure>
  </section>`;

const finder = () => html`
  <section class="section finder">
    <div class="finder-occasions">
      <h2>Shop by occasion</h2>
      <ul>${occasions.map((occasion) => html`<li><a href="${filterLink('occasion', occasion)}">${occasion}</a></li>`)}</ul>
    </div>
    <div class="finder-colours">
      <h2>Shop by colour</h2>
      <ul>${availableColours.map(([name, value]) => html`
        <li><a href="${filterLink('colour', name)}" style="--tone:${value}">${name}</a></li>`)}</ul>
    </div>
  </section>`;

const story = () => html`
  <section class="story">
    <figure class="frame">${clip({ src: '/assets/salon.mp4', poster: '/assets/salon.jpg', label: 'Inside the Treasury salon: gowns on the rails, earrings, evening bags and the dressing room' })}</figure>
    <div class="story-copy">
      <h2>Dressed from head to toe</h2>
      <p>Gowns with the bags and earrings to finish them, chosen with you in our Sandton salon.</p>
      <a class="button button-cream" href="${paths.fitting}">Book a fitting</a>
    </div>
  </section>`;

const steps = () => html`
  <section class="section steps">
    <header><h2>Your fitting</h2><a class="button button-line" href="${paths.fitting}">Book a fitting</a></header>
    <ol>
      <li><span>01</span><h3>Choose a time</h3><p>Pick a date and time that suit you.</p></li>
      <li><span>02</span><h3>Try your gowns</h3><p>Visit us at The Marc to find your size and drape.</p></li>
      <li><span>03</span><h3>Buy or rent</h3><p>Collect your gown, or ask us about delivery.</p></li>
    </ol>
  </section>`;

export function homePage() {
  return {
    title: 'Evening gowns to buy or rent',
    content: html`${hero()}${onTheRail()}${rental()}${legacy()}${finder()}${story()}${clientReviews(reviews)}${steps()}`,
    mount: startClip,
  };
}
